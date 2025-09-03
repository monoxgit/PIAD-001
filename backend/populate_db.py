import json
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from main import Base, RoadmapModuleDB, RoadmapResource, RoadmapProject, SQLALCHEMY_DATABASE_URL

# Database setup
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def populate_roadmap_modules():
    db = next(get_db())
    
    # Create tables if they don't exist
    Base.metadata.create_all(bind=engine)

    with open("data.json", "r") as f:
        data = json.load(f)

    for module_data in data:
        # Check if module already exists to prevent duplicates
        existing_module = db.query(RoadmapModuleDB).filter(RoadmapModuleDB.id == module_data["id"]).first()
        if existing_module:
            print(f"Module {module_data['id']} already exists. Skipping.")
            continue

        # Convert resources, project and books to JSON strings
        resources_json = json.dumps(module_data.get("resources", []))
        project_json = json.dumps(module_data.get("project", {}))
        books_json = json.dumps(module_data.get("books", []))

        db_module = RoadmapModuleDB(
            id=module_data["id"],
            title=module_data["title"],
            description=module_data["description"],
            resources=resources_json,
            project=project_json,
            books=books_json
        )
        db.add(db_module)
        print(f"Added module: {module_data['title']}")
    
    db.commit()
    db.close()

if __name__ == "__main__":
    populate_roadmap_modules()
