
import json
import os
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy import create_engine, Column, Integer, String, Boolean, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session, relationship
from passlib.context import CryptContext
from jose import JWTError, jwt
from typing import List, Optional
from datetime import datetime, timedelta

# --- Configuration ---
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
SECRET_KEY = os.getenv("SECRET_KEY", "your-super-secret-key")  # Load from environment variable
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# --- Database Setup ---
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# --- Security ---
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# --- Database Models ---
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(String, default="user")  # Add role field
    progress = relationship("UserProgress", back_populates="user")

class UserProgress(Base):
    __tablename__ = "user_progress"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    topic_id = Column(String, index=True)
    completed = Column(Boolean, default=False)
    user = relationship("User", back_populates="progress")

class RoadmapModuleDB(Base):
    __tablename__ = "roadmap_modules"
    id = Column(String, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(String)
    resources = Column(String) # Will store JSON string of list of RoadmapResource
    project = Column(String)   # Will store JSON string of RoadmapProject
    books = Column(String)     # Will store JSON string of list of RoadmapBook

Base.metadata.create_all(bind=engine)

# --- Pydantic Models (for API request/response) ---
class UserCreate(BaseModel):
    username: str
    password: str

class UserInDB(BaseModel):
    id: int
    username: str
    role: str
    class Config:
        orm_mode = True

class UserRoleUpdate(BaseModel):
    role: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

class ProgressUpdate(BaseModel):
    topic_id: str
    completed: bool

class UserProgressOut(BaseModel):
    topic_id: str
    completed: bool

class UserWithProgress(BaseModel):
    user: UserInDB
    progress: dict[str, bool]

class RoadmapResource(BaseModel):
    type: str
    title: str
    url: str

class RoadmapProject(BaseModel):
    title: str
    notebook_path: str

class RoadmapBook(BaseModel):
    title: str
    url: str

class RoadmapModule(BaseModel):
    id: str
    title: str
    description: str
    resources: List[RoadmapResource]
    project: Optional[RoadmapProject] = None
    books: List[RoadmapBook]

class RoadmapModuleCreate(BaseModel):
    id: str
    title: str
    description: str
    resources: List[RoadmapResource]
    project: Optional[RoadmapProject] = None
    books: List[RoadmapBook]

class RoadmapModuleUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    resources: Optional[List[RoadmapResource]] = None
    project: Optional[RoadmapProject] = None
    books: Optional[List[RoadmapBook]] = None

# --- Dependency ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- Utility Functions ---
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_user(db: Session, username: str):
    return db.query(User).filter(User.username == username).first()

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        token_data = TokenData(username=username)
    except JWTError:
        raise credentials_exception
    user = get_user(db, username=token_data.username)
    if user is None:
        raise credentials_exception
    return user

def get_current_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="The user doesn't have enough privileges")
    return current_user

# --- FastAPI App Initialization ---
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Allows the React app to connect
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- API Endpoints ---
@app.post("/token", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = get_user(db, form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/users/register", response_model=UserInDB)
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    hashed_password = get_password_hash(user.password)
    # First user is admin
    is_first_user = db.query(User).count() == 0
    role = "admin" if is_first_user else "user"
    db_user = User(username=user.username, hashed_password=hashed_password, role=role)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.get("/users/me", response_model=UserInDB)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

@app.get("/admin/users", response_model=List[UserInDB])
def get_all_users(current_user: User = Depends(get_current_admin_user), db: Session = Depends(get_db)):
    users = db.query(User).all()
    return users

@app.put("/admin/users/{user_id}/role", response_model=UserInDB)
def update_user_role(user_id: int, user_role_update: UserRoleUpdate, current_user: User = Depends(get_current_admin_user), db: Session = Depends(get_db)):
    user_to_update = db.query(User).filter(User.id == user_id).first()
    if not user_to_update:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user_role_update.role not in ["user", "admin"]:
        raise HTTPException(status_code=400, detail="Invalid role. Role must be 'user' or 'admin'.")

    user_to_update.role = user_role_update.role
    db.commit()
    db.refresh(user_to_update)
    return user_to_update

@app.get("/roadmap", response_model=List[RoadmapModule])
def get_roadmap(db: Session = Depends(get_db)):
    modules_db = db.query(RoadmapModuleDB).all()
    modules_out = []
    for module_db in modules_db:
        modules_out.append(RoadmapModule(
            id=module_db.id,
            title=module_db.title,
            description=module_db.description,
            resources=json.loads(module_db.resources) if module_db.resources else [],
            project=json.loads(module_db.project) if module_db.project else None,
            books=json.loads(module_db.books) if module_db.books else []
        ))
    return modules_out

@app.post("/modules", response_model=RoadmapModule, status_code=status.HTTP_201_CREATED)
def create_module(module: RoadmapModuleCreate, current_user: User = Depends(get_current_admin_user), db: Session = Depends(get_db)):
    db_module = db.query(RoadmapModuleDB).filter(RoadmapModuleDB.id == module.id).first()
    if db_module:
        raise HTTPException(status_code=400, detail="Module with this ID already exists")
    
    db_module = RoadmapModuleDB(
        id=module.id,
        title=module.title,
        description=module.description,
        resources=json.dumps([r.dict() for r in module.resources]),
        project=json.dumps(module.project.dict()),
        books=json.dumps([b.dict() for b in module.books])
    )
    db.add(db_module)
    db.commit()
    db.refresh(db_module)
    return RoadmapModule(
        id=db_module.id,
        title=db_module.title,
        description=db_module.description,
        resources=json.loads(db_module.resources),
        project=json.loads(db_module.project),
        books=json.loads(db_module.books)
    )

@app.get("/modules", response_model=List[RoadmapModule])
def get_all_modules(db: Session = Depends(get_db)):
    modules_db = db.query(RoadmapModuleDB).all()
    modules_out = []
    for module_db in modules_db:
        modules_out.append(RoadmapModule(
            id=module_db.id,
            title=module_db.title,
            description=module_db.description,
            resources=json.loads(module_db.resources) if module_db.resources else [],
            project=json.loads(module_db.project) if module_db.project else None,
            books=json.loads(module_db.books) if module_db.books else []
        ))
    return modules_out

@app.get("/modules/{module_id}", response_model=RoadmapModule)
def get_module_by_id(module_id: str, db: Session = Depends(get_db)):
    module_db = db.query(RoadmapModuleDB).filter(RoadmapModuleDB.id == module_id).first()
    if not module_db:
        raise HTTPException(status_code=404, detail="Module not found")
    return RoadmapModule(
        id=module_db.id,
        title=module_db.title,
        description=module_db.description,
        resources=json.loads(module_db.resources) if module_db.resources else [],
        project=json.loads(module_db.project) if module_db.project else None,
        books=json.loads(module_db.books) if module_db.books else []
    )

@app.put("/modules/{module_id}", response_model=RoadmapModule)
def update_module(module_id: str, module: RoadmapModuleUpdate, current_user: User = Depends(get_current_admin_user), db: Session = Depends(get_db)):
    db_module = db.query(RoadmapModuleDB).filter(RoadmapModuleDB.id == module_id).first()
    if not db_module:
        raise HTTPException(status_code=404, detail="Module not found")
    
    if module.title is not None: db_module.title = module.title
    if module.description is not None: db_module.description = module.description
    if module.resources is not None: db_module.resources = json.dumps([r.dict() for r in module.resources])
    if module.project is not None: db_module.project = json.dumps(module.project.dict())
    if module.books is not None: db_module.books = json.dumps([b.dict() for b in module.books])
    
    db.commit()
    db.refresh(db_module)
    return RoadmapModule(
        id=db_module.id,
        title=db_module.title,
        description=db_module.description,
        resources=json.loads(db_module.resources) if db_module.resources else [],
        project=json.loads(db_module.project) if db_module.project else None,
        books=json.loads(db_module.books) if db_module.books else []
    )

@app.delete("/modules/{module_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_module(module_id: str, current_user: User = Depends(get_current_admin_user), db: Session = Depends(get_db)):
    db_module = db.query(RoadmapModuleDB).filter(RoadmapModuleDB.id == module_id).first()
    if not db_module:
        raise HTTPException(status_code=404, detail="Module not found")
    
    db.delete(db_module)
    db.commit()
    return

@app.get("/progress")
def get_user_progress(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    progress = db.query(UserProgress).filter(UserProgress.user_id == current_user.id).all()
    return {p.topic_id: p.completed for p in progress}

@app.post("/progress")
def update_user_progress(progress_update: ProgressUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Check if progress for this topic already exists
    db_progress = db.query(UserProgress).filter(
        UserProgress.user_id == current_user.id,
        UserProgress.topic_id == progress_update.topic_id
    ).first()

    if db_progress:
        # Update existing progress
        db_progress.completed = progress_update.completed
    else:
        # Create new progress entry
        db_progress = UserProgress(
            user_id=current_user.id,
            topic_id=progress_update.topic_id,
            completed=progress_update.completed
        )
        db.add(db_progress)
    
    db.commit()
    db.refresh(db_progress)
    return {"status": "success", "topic_id": db_progress.topic_id, "completed": db_progress.completed}

@app.get("/admin/progress", response_model=List[UserWithProgress])
def get_all_users_progress(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    users = db.query(User).offset(skip).limit(limit).all()
    progress_data = []
    for user in users:
        progress = db.query(UserProgress).filter(UserProgress.user_id == user.id).all()
        progress_data.append({
            "user": user,
            "progress": {p.topic_id: p.completed for p in progress}
        })
    return progress_data

@app.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: int, current_user: User = Depends(get_current_admin_user), db: Session = Depends(get_db)):
    # Ensure the user exists
    user_to_delete = db.query(User).filter(User.id == user_id).first()
    if not user_to_delete:
        raise HTTPException(status_code=404, detail="User not found")

    # Prevent admin from deleting themselves
    if user_to_delete.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")

    # Delete user's progress first (due to foreign key constraint)
    db.query(UserProgress).filter(UserProgress.user_id == user_id).delete()
    db.delete(user_to_delete)
    db.commit()
    return

@app.get("/")
def read_root():
    return {"message": "Welcome to the Data Analysis Roadmap API"}




