import React, { useEffect, useState } from 'react';
import roadmapService, { RoadmapModule as RoadmapModuleType } from '../services/roadmapService';
import { useAuth } from '../contexts/AuthContext';

const AdminRoadmapManagement: React.FC = () => {
  const { user } = useAuth();
  const [modules, setModules] = useState<RoadmapModuleType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newModule, setNewModule] = useState<RoadmapModuleType>({
    id: '',
    title: '',
    description: '',
    resources: [],
    project: { title: '', notebook_path: '' },
    books: [],
  });

  useEffect(() => {
    if (user && user.role === 'admin') {
      roadmapService.getAllModules().then(res => {
        setModules(res.data);
        setLoading(false);
      }).catch(err => {
        console.error("Failed to fetch modules", err);
        setError("Failed to load modules. Please try again.");
        setLoading(false);
      });
    } else if (!user) {
      setError("You must be logged in to access this page.");
      setLoading(false);
    } else {
      setError("You do not have administrative privileges.");
      setLoading(false);
    }
  }, [user]);

  const handleAddModule = () => {
    // Basic validation
    if (!newModule.id || !newModule.title || !newModule.description) {
      alert("Please fill in all required fields (ID, Title, Description).");
      return;
    }

    roadmapService.createModule(newModule).then(res => {
      setModules(prev => [...prev, res.data]);
      setNewModule({
        id: '',
        title: '',
        description: '',
        resources: [],
        project: { title: '', notebook_path: '' },
        books: [],
      });
    }).catch(err => {
      console.error("Failed to add module", err);
      alert("Failed to add module: " + (err.response?.data?.detail || err.message));
    });
  };

  const handleDeleteModule = (moduleId: string) => {
    if (window.confirm("Are you sure you want to delete this module?")) {
      roadmapService.deleteModule(moduleId).then(() => {
        setModules(prev => prev.filter(m => m.id !== moduleId));
      }).catch(err => {
        console.error("Failed to delete module", err);
        alert("Failed to delete module: " + (err.response?.data?.detail || err.message));
      });
    }
  };

  if (loading) {
    return <div className="d-flex justify-content-center"><div className="spinner-border" role="status"><span className="visually-hidden">Loading...</span></div></div>;
  }

  if (error) {
    return <div className="alert alert-danger" role="alert">{error}</div>;
  }

  return (
    <div>
      <h2>Manage Roadmap Modules</h2>

      <div className="mb-4 p-3 border rounded">
        <h3>Add New Module</h3>
        <div className="mb-3">
          <label htmlFor="newModuleId" className="form-label">Module ID</label>
          <input type="text" className="form-control" id="newModuleId" value={newModule.id} onChange={e => setNewModule({ ...newModule, id: e.target.value })} />
        </div>
        <div className="mb-3">
          <label htmlFor="newModuleTitle" className="form-label">Title</label>
          <input type="text" className="form-control" id="newModuleTitle" value={newModule.title} onChange={e => setNewModule({ ...newModule, title: e.target.value })} />
        </div>
        <div className="mb-3">
          <label htmlFor="newModuleDescription" className="form-label">Description</label>
          <textarea className="form-control" id="newModuleDescription" value={newModule.description} onChange={e => setNewModule({ ...newModule, description: e.target.value })}></textarea>
        </div>
        {/* Simplified resources and project for MVP - could be expanded with more inputs */}
        <button className="btn btn-primary" onClick={handleAddModule}>Add Module</button>
      </div>

      <h3>Existing Modules</h3>
      <ul className="list-group">
        {modules.map(module => (
          <li key={module.id} className="list-group-item d-flex justify-content-between align-items-center">
            {module.title}
            <div>
              {/* Edit functionality could be added here */}
              <button className="btn btn-danger btn-sm" onClick={() => handleDeleteModule(module.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AdminRoadmapManagement;
