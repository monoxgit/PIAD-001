import React, { useEffect, useState } from 'react';
import roadmapService, { RoadmapModule } from '../services/roadmapService';
import { Link } from 'react-router-dom'; // Import Link

const AdminDashboard: React.FC = () => {
  const [progressData, setProgressData] = useState<any[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapModule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = () => {
      Promise.all([
        roadmapService.getAdminProgress(),
        roadmapService.getRoadmap()
      ]).then(([progressRes, roadmapRes]) => {
        setProgressData(progressRes.data);
        setRoadmap(roadmapRes.data);
        setLoading(false);
      }).catch(err => {
        console.error("Failed to fetch admin data", err);
        setLoading(false);
      });
    };

    fetchData(); // Initial fetch
    const intervalId = setInterval(fetchData, 5000); // Fetch every 5 seconds

    return () => clearInterval(intervalId); // Cleanup on unmount
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h2>Admin Dashboard</h2>

      <div className="row mb-4">
        <div className="col-md-4">
          <div className="card">
            <div className="card-body">
              <h5 className="card-title">Roadmap Management</h5>
              <p className="card-text">Add, edit, or delete roadmap modules.</p>
              <Link to="/admin/roadmap-management" className="btn btn-primary">Go to Management</Link>
            </div>
          </div>
        </div>
        {/* Add more admin sections here, e.g., User Management */}
        <div className="col-md-4">
          <div className="card">
            <div className="card-body">
              <h5 className="card-title">User Management</h5>
              <p className="card-text">View and manage user accounts.</p>
              <Link to="/admin/user-management" className="btn btn-primary">Go to Management</Link>
            </div>
          </div>
        </div>
      </div>

      <h3>User Progress Overview</h3>
      <table className="table">
        <thead>
          <tr>
            <th>User</th>
            <th>Progress</th>
          </tr>
        </thead>
        <tbody>
          {progressData.map(data => {
            const completedModules = roadmap.filter(module => {
              const allResourcesCompleted = module.resources.every(resource => data.progress[`${module.id}-${resource.title}`]);
              const projectCompleted = data.progress[`${module.id}-project`];
              return allResourcesCompleted && projectCompleted;
            }).length;
            const totalModules = roadmap.length;
            const percentage = totalModules > 0 ? (completedModules / totalModules) * 100 : 0;

            return (
              <tr key={data.user.username}>
                <td>{data.user.username}</td>
                <td>
                  <div className="progress">
                    <div
                      className="progress-bar"
                      role="progressbar"
                      style={{ width: `${percentage}%` }}
                      aria-valuenow={percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      {percentage.toFixed(0)}% ({completedModules} of {totalModules})
                    </div>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default AdminDashboard;
