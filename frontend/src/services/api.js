import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_URL,
});

// Интерсептор для добавления токена
api.interceptors.request.use(config => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const authAPI = {
    register: (email, password) => api.post('/auth/register', { email, password }),
    login: (email, password) => api.post('/auth/login', { email, password }),
};

export const checklistAPI = {
    save: (trip_params, items) => api.post('/checklist', { trip_params, items }),
    getUserChecklists: () => api.get('/checklist'),
    getChecklistById: (id) => api.get(`/checklist/${id}`),
    updateItems: (id, items) => api.put(`/checklist/${id}/items`, { items }),
    deleteChecklist: (id) => api.delete(`/checklist/${id}`),
};

export const weatherAPI = {
    get: (city, date) => {
        const params = date ? { date } : {};
        return api.get(`/weather/${city}`, { params });
    },
    getGeo: (city) => api.get(`/weather/geo/${city}`),
};

export default api;