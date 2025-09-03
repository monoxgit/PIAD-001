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

export interface RoadmapBook {
  title: string;
  url: string;
}

export interface RoadmapModule {
  id: string;
  title: string;
  description: string;
  resources: RoadmapResource[];
  project: RoadmapProject;
  books: RoadmapBook[];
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

const getAdminProgress = () => {
  return axios.get<any[]>(`${API_URL}/admin/progress`, { headers: authHeader() });
};

// New functions for module management
const getAllModules = () => {
  return axios.get<RoadmapModule[]>(`${API_URL}/modules`, { headers: authHeader() });
};

const createModule = (module: RoadmapModule) => {
  return axios.post<RoadmapModule>(`${API_URL}/modules`, module, { headers: authHeader() });
};

const deleteModule = (moduleId: string) => {
  return axios.delete(`${API_URL}/modules/${moduleId}`, { headers: authHeader() });
};


const roadmapService = {
  getRoadmap,
  getProgress,
  updateProgress,
  getAdminProgress,
  getAllModules, // Add new functions to the exported object
  createModule,
  deleteModule,
};

export default roadmapService;
