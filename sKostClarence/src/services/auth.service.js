// services/auth.service.js
import axios from 'axios';

const API_URL = 'https://clarenceapi.smartkos.com/api/auth';

class AuthService {
  async login(email, password) {
    try {
      console.log('Attempting login with:', { email, password }); // Debug log
      
      const response = await axios.post(`${API_URL}/login`, {
        email,
        password
      });
      
      console.log('Login response:', response.data); // Debug log
      
      // Simpan user data ke localStorage
      if (response.data.user) {
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      
      return response.data.user;
    } catch (error) {
      console.error('Login error details:', error.response || error); // Debug log
      throw error;
    }
  }

  logout() {
    localStorage.removeItem('user');
  }

  getCurrentUser() {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      return JSON.parse(userStr);
    }
    return null;
  }
}

export default new AuthService();