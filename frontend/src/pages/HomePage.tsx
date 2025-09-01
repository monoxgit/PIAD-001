import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import roadmapService, { RoadmapModule as RoadmapModuleType, UserProgress } from '../services/roadmapService';
import RoadmapModule from '../components/RoadmapModule';
import { Link } from 'react-router-dom';

const HomePage: React.FC = () => {
  const { user } = useAuth();
  const [roadmap, setRoadmap] = useState<RoadmapModuleType[]>([]);
  const [progress, setProgress] = useState<UserProgress>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      Promise.all([
        roadmapService.getRoadmap(),
        roadmapService.getProgress()
      ]).then(([roadmapRes, progressRes]) => {
        setRoadmap(roadmapRes.data);
        setProgress(progressRes.data);
        setLoading(false);
      }).catch(err => {
        console.error("Failed to fetch data", err);
        setLoading(false);
      });
    }
  }, [user]);

  const handleProgressChange = (topicId: string, completed: boolean) => {
    roadmapService.updateProgress(topicId, completed).then(() => {
        setProgress(prev => ({...prev, [topicId]: completed}));
    });
  }

  if (!user) {
    return (
        <div className="p-5 mb-4 bg-light rounded-3">
            <div className="container-fluid py-5">
                <h1 className="display-5 fw-bold">Welcome to the Data Analysis Roadmap</h1>
                <p className="col-md-8 fs-4">Your personalized journey to becoming a data analyst starts here. Please log in to track your progress.</p>
                <Link className="btn btn-primary btn-lg" to="/login">Login</Link>
            </div>
        </div>
    );
  }

  if (loading) {
    return <div className="d-flex justify-content-center"><div className="spinner-border" role="status"><span className="visually-hidden">Loading...</span></div></div>;
  }

  return (
    <div>
      <h2>Your Roadmap</h2>
      <div className="accordion" id="roadmapAccordion">
        {roadmap.map((module) => (
          <RoadmapModule 
            key={module.id} 
            module={module} 
            progress={progress} 
            onProgressChange={handleProgressChange} 
          />
        ))}
      </div>
    </div>
  );
};

export default HomePage;