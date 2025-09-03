import React from 'react';
import { RoadmapModule as RoadmapModuleType, UserProgress } from '../services/roadmapService';

interface RoadmapModuleProps {
  module: RoadmapModuleType;
  progress: UserProgress;
  onProgressChange: (topicId: string, completed: boolean) => void;
}

const getYoutubeVideoId = (url: string): string | null => {
  const regex = new RegExp('(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)(\\u005Ba-zA-Z0-9_-]{11})');
  const match = url.match(regex);
  return match ? match[1] : null;
};

const RoadmapModule: React.FC<RoadmapModuleProps> = ({ module, progress, onProgressChange }) => {

  const isResourceCompleted = (resourceTitle: string) => {
    return progress[`${module.id}-${resourceTitle}`] || false;
  }

  const isProjectCompleted = () => {
    return progress[`${module.id}-project`] || false;
  }

  return (
    <div className="accordion-item">
      <h2 className="accordion-header" id={`heading-${module.id}`}>
        <button className="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target={`#collapse-${module.id}`} aria-expanded="false" aria-controls={`collapse-${module.id}`}>
          {module.title}
        </button>
      </h2>
      <div id={`collapse-${module.id}`} className="accordion-collapse collapse" aria-labelledby={`heading-${module.id}`}>
        <div className="accordion-body">
          <p>{module.description}</p>
          <h5>Learning Resources</h5>
          <ul className="list-group mb-3">
            {module.resources.map((resource, index) => {
                const youtubeId = getYoutubeVideoId(resource.url);
                return (
                    <li key={index} className="list-group-item">
                        <div className="d-flex justify-content-between align-items-center">
                            <div>
                                <input 
                                    className="form-check-input me-2" 
                                    type="checkbox" 
                                    id={`${module.id}-${resource.title}`}
                                    checked={isResourceCompleted(resource.title)}
                                    onChange={(e) => onProgressChange(`${module.id}-${resource.title}`, e.target.checked)}
                                />
                                <label htmlFor={`${module.id}-${resource.title}`}>{resource.title}</label>
                            </div>
                        </div>
                        {youtubeId ? (
                            <div className="ratio ratio-16x9 mt-2">
                                <iframe
                                    src={`https://www.youtube.com/embed/${youtubeId}`}
                                    title={resource.title}
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                ></iframe>
                            </div>
                        ) : (
                            <a href={resource.url} target="_blank" rel="noopener noreferrer" className="mt-2 d-block">{resource.title}</a>
                        )}
                    </li>
                );
            })}
          </ul>
          <h5>Project</h5>
          <div className="list-group-item d-flex justify-content-between align-items-center">
            <div>
                <input 
                    className="form-check-input me-2" 
                    type="checkbox" 
                    id={`${module.id}-project`}
                    checked={isProjectCompleted()}
                    onChange={(e) => onProgressChange(`${module.id}-project`, e.target.checked)}
                />
                <a href={`/${module.project.notebook_path}`} download>{module.project.title}</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoadmapModule;
