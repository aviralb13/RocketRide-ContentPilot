import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:3001', timeout: 90000 });


export const generateContent   = (d)   => api.post('/api/posts/generate', d);
export const pollStatus        = (id)  => api.get(`/api/posts/generate/${id}/status`);
export const getPosts          = (p)   => api.get('/api/posts', { params: p });
export const getPost           = (id)  => api.get(`/api/posts/${id}`);
export const updatePost        = (id, d) => api.patch(`/api/posts/${id}`, d);
export const schedulePost      = (id, at) => api.post(`/api/posts/${id}/schedule`, { scheduled_at: at });
export const publishPost       = (id)  => api.post(`/api/posts/${id}/publish`);
export const deletePost        = (id)  => api.delete(`/api/posts/${id}`);
export const getPipelineStatus = ()    => api.get('/api/pipeline/status');
export const getPipelineDefinition = () => api.get('/api/pipeline/definition');
export const getPipelineRuns   = ()    => api.get('/api/pipeline/runs');
