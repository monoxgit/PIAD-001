import axios from 'axios';
import authHeader from './authHeader';

const API_URL = '/api';

export interface RoadmapResource {
  type: string;
  title: string;
  url: string;
}

export interface RoadmapProject {
  title: string;
  notebook_path: string;
}

export interface RoadmapModule {
  id: string;
  title: string;
  description: string;
  resources: RoadmapResource[];
  project: RoadmapProject;
}

export interface UserProgress {
    [key: string]: boolean;
}

const getRoadmap = () => {
  return axios.get<RoadmapModule[]>(`${API_URL}/roadmap`, { headers: authHeader() });
};

const getProgress = () => {
    return axios.get<UserProgress>(`${API_URL}/progress`, { headers: authHeader() });
}

const updateProgress = (topicId: string, completed: boolean) => {
    return axios.post(`${API_URL}/progress`, { topic_id: topicId, completed }, { headers: authHeader() });
}

const roadmapService = {
  getRoadmap,
  getProgress,
  updateProgress
};

export default roadmapService;
