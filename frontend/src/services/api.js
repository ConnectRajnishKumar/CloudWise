import axios from 'axios';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export async function getHealth() {
  const { data } = await apiClient.get('/health');
  return data;
}

export async function getConfig() {
  const { data } = await apiClient.get('/api/config');
  return data.data;
}

export async function estimateWorkload(payload) {
  const { data } = await apiClient.post('/api/estimate', payload);
  return data.data;
}

export async function runSimulation(payload) {
  const { data } = await apiClient.post('/api/simulate', payload);
  return data.data;
}

export async function getScenarios() {
  const { data } = await apiClient.get('/api/scenarios');
  return data.data;
}

export async function getScenarioById(id) {
  const { data } = await apiClient.get(`/api/scenarios/${id}`);
  return data.data;
}

export async function createScenario(payload) {
  const { data } = await apiClient.post('/api/scenarios', payload);
  return data.data;
}

export async function updateScenario(id, payload) {
  const { data } = await apiClient.put(`/api/scenarios/${id}`, payload);
  return data.data;
}

export async function deleteScenario(id) {
  const { data } = await apiClient.delete(`/api/scenarios/${id}`);
  return data;
}

export async function compareScenarios(id1, id2) {
  const { data } = await apiClient.get(`/api/scenarios/compare/${id1}/${id2}`);
  return data.data;
}
