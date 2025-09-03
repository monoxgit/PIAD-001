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
  const [error, setError] = useState<string | null>(null); // New error state

  useEffect(() => {
    if (user) {
      Promise.all([
        roadmapService.getRoadmap(),
        roadmapService.getProgress()
      ]).then(([roadmapRes, progressRes]) => {
        console.log("Fetched roadmap:", roadmapRes.data);
        console.log("Fetched progress:", progressRes.data);
        setRoadmap(roadmapRes.data);
        setProgress(progressRes.data);
        setLoading(false);
      }).catch(err => {
        console.error("Failed to fetch data", err);
        setError("Failed to load roadmap data. Please try again later."); // Set error message
        setLoading(false);
      });
    }
  }, [user]);

  const handleProgressChange = (topicId: string, completed: boolean) => {
    console.log(`Updating progress for ${topicId} to ${completed}`);
    roadmapService.updateProgress(topicId, completed).then(() => {
        setProgress(prev => {
            const newProgress = {...prev, [topicId]: completed};
            console.log("New progress state:", newProgress);
            return newProgress;
        });
    }).catch(err => { // Add error handling for progress updates
        console.error("Failed to update progress", err);
        alert("Failed to update progress. Please try again."); // Simple alert for now
    });
  }

  const completedModules = roadmap.filter(module => {
    // Check if all resources for this module are completed
    const allResourcesCompleted = module.resources.every(resource => progress[`${module.id}-${resource.title}`]);

    // Check if the project for this module is completed
    const projectCompleted = progress[`${module.id}-project`];

    // A module is considered completed if all its resources AND its project are completed
    return allResourcesCompleted && projectCompleted;
  }).length;
  const totalModules = roadmap.length;
  const progressPercentage = totalModules > 0 ? (completedModules / totalModules) * 100 : 0;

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

  if (error) { // Display error message if there's an error
    return <div className="alert alert-danger" role="alert">{error}</div>;
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center">
        <h2>Your Roadmap</h2>
        <p className="lead mb-0">{completedModules} of {totalModules} modules completed</p>
      </div>

      <div className="progress my-4">
        <div
          className="progress-bar"
          role="progressbar"
          style={{ width: `${progressPercentage}%` }}
          aria-valuenow={progressPercentage}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {Math.round(progressPercentage)}%
        </div>
      </div>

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