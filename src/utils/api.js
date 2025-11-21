import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const userInfo = localStorage.getItem('userInfo');
    if (userInfo) {
      const { token } = JSON.parse(userInfo);
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Pet APIs
export const getPets = (params) => api.get('/pets', { params });
export const getPetById = (id) => api.get(`/pets/${id}`);
export const createPet = (petData) => api.post('/pets', petData);
export const updatePet = (id, petData) => api.put(`/pets/${id}`, petData);
export const deletePet = (id) => api.delete(`/pets/${id}`);
export const getPetStats = () => api.get('/pets/stats/overview');

// Application APIs
export const createApplication = (applicationData) => api.post('/applications', applicationData);
export const getMyApplications = (params) => api.get('/applications/my-applications', { params });
export const getAllApplications = (params) => api.get('/applications', { params });
export const getApplicationById = (id) => api.get(`/applications/${id}`);
export const updateApplicationStatus = (id, statusData) => api.put(`/applications/${id}/status`, statusData);
export const deleteApplication = (id) => api.delete(`/applications/${id}`);
export const getApplicationStats = () => api.get('/applications/stats/overview');

export default api;

