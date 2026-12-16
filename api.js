import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach JWT token to requests if present in localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mediqueue_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

// Auth Services
export const authService = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  getDemoAccounts: () => api.get('/auth/demo-accounts')
};

// Hospital & Doctor Discovery Services
export const hospitalService = {
  getHospitals: () => api.get('/hospitals'),
  getDepartments: (hospitalId) => api.get('/hospitals/departments', { params: { hospitalId } }),
  searchDoctors: (params) => api.get('/hospitals/doctors/search', { params }),
  getDoctorById: (id) => api.get(`/hospitals/doctors/${id}`)
};

// Appointment Services
export const appointmentService = {
  createAppointment: (data) => api.post('/appointments', data),
  getMyAppointments: () => api.get('/appointments/my'),
  getAppointmentById: (id) => api.get(`/appointments/${id}`),
  rescheduleAppointment: (id, data) => api.put(`/appointments/${id}/reschedule`, data),
  cancelAppointment: (id) => api.delete(`/appointments/${id}/cancel`),
  bookMultipleAppointments: (data) => api.post('/appointments/batch-book', data)
};

// Live Queue Services
export const queueService = {
  getDoctorQueue: (doctorId, date) => api.get(`/queues/doctor/${doctorId}`, { params: { date } }),
  simulateAdvance: (doctorId, date) => api.post(`/queues/doctor/${doctorId}/simulate-advance`, { date }),
  getMyQueueStatus: (appointmentId) => api.get(`/queues/status/${appointmentId}`)
};

// Doctor Management Services
export const doctorService = {
  getProfile: () => api.get('/doctors/profile'),
  getTodayAppointments: (date) => api.get('/doctors/appointments/today', { params: { date } }),
  getLiveQueue: (date) => api.get('/doctors/queue/live', { params: { date } }),
  callNextPatient: (date) => api.post('/doctors/queue/call-next', { date }),
  markCompleted: (date) => api.post('/doctors/queue/complete', { date }),
  markSkipped: (data) => api.post('/doctors/queue/skip', data),
  updateStatus: (status) => api.put('/doctors/status', { status })
};

// Admin Services
export const adminService = {
  getStats: () => api.get('/admin/stats'),
  getQueues: (date) => api.get('/admin/queues', { params: { date } }),
  addPatient: (data) => api.post('/admin/queues/add-patient', data),
  removePatient: (data) => api.post('/admin/queues/remove-patient', data),
  updateWaitTimeConfig: (data) => api.put('/admin/queues/wait-time-config', data)
};

// Medical Report & AI Extraction Services
export const reportService = {
  uploadReport: (formData) => api.post('/reports/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  analyzeSampleReport: (sampleId) => api.post('/reports/upload', { sampleId }),
  getSampleReports: () => api.get('/reports/samples'),
  getMyReports: () => api.get('/reports/my-reports')
};

// Autonomous Graftcode MCP Agent Services
const AGENT_BASE_URL = import.meta.env.VITE_AGENT_URL || 'http://localhost:5050/api/agent';

export const agentService = {
  getHealth: () => axios.get(`${AGENT_BASE_URL}/health`),
  getTools: () => axios.get(`${AGENT_BASE_URL}/tools`),
  runGoal: (payload) => axios.post(`${AGENT_BASE_URL}/run`, payload)
};

export default api;
