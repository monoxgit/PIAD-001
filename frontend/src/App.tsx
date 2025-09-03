import React from 'react';
import AdminDashboard from './pages/AdminDashboard';
import AdminRoute from './components/AdminRoute';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import Header from './components/Header';
import AdminRoadmapManagement from './pages/AdminRoadmapManagement';
import AdminUserManagement from './pages/AdminUserManagement'; // Import the new component

function App() {
  return (
    <Router>
      <Header />
      <div className="container mt-4">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/roadmap-management" element={<AdminRoute><AdminRoadmapManagement /></AdminRoute>} /> {/* New route */}
          <Route path="/admin/user-management" element={<AdminRoute><AdminUserManagement /></AdminRoute>} /> {/* New route for user management */}
        </Routes>
      </div>
    </Router>
  );
}

export default App;