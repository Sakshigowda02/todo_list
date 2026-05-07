import axios from 'axios';

// Create Axios instance with base URL
const API = axios.create({
  baseURL: 'http://localhost:5000/api',
});

// Interceptor to include JWT token in every request
API.interceptors.request.use(
  (config) => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user && user.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default API;
