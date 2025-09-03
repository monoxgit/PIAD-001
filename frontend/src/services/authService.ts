import axios from 'axios';
import authHeader from './authHeader';

const API_URL = '/api'; // Using the proxy

// The backend returns a token in a specific format
interface TokenResponse {
  access_token: string;
  token_type: string;
}

// The frontend needs to send username and password in a specific format for OAuth2
const login = async (username: string, password: string) => {
  const params = new URLSearchParams();
  params.append('username', username);
  params.append('password', password);

  const response = await axios.post<TokenResponse>(`${API_URL}/token`, params, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });

  if (response.data.access_token) {
    localStorage.setItem('token', JSON.stringify(response.data));
    // After login, get user details
    const user = await getUser();
    localStorage.setItem('user', JSON.stringify(user));
  }
};

const register = (username: string, password: string) => {
  return axios.post(`${API_URL}/users/register`, {
    username,
    password,
  });
};

const logout = () => {
  localStorage.removeItem('user');
  localStorage.removeItem('token');
};

const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  if (userStr) return JSON.parse(userStr);
  return null;
};

const getUser = async () => {
    const response = await axios.get(`${API_URL}/users/me`, { headers: authHeader() });
    return response.data;
}

const authService = {
  register,
  login,
  logout,
  getCurrentUser,
  getUser,
};

export default authService;
