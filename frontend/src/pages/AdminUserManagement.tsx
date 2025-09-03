import React, { useEffect, useState } from 'react';
import axios from 'axios';
import authHeader from '../services/authHeader';
import { useAuth } from '../contexts/AuthContext';

interface User {
  id: number;
  username: string;
  role: string;
}

const AdminUserManagement: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [newRole, setNewRole] = useState<string>('');

  const fetchUsers = () => {
    if (user && user.role === 'admin') {
      axios.get<User[]>('/api/admin/users', { headers: authHeader() }).then(res => {
        setUsers(res.data);
        setLoading(false);
      }).catch(err => {
        console.error("Failed to fetch users", err);
        setError("Failed to load users. Please try again.");
        setLoading(false);
      });
    } else if (!user) {
      setError("You must be logged in to access this page.");
      setLoading(false);
    } else {
      setError("You do not have administrative privileges.");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [user]);

  const handleDeleteUser = (userId: number) => {
    if (window.confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      axios.delete(`/api/users/${userId}`, { headers: authHeader() }).then(() => {
        setUsers(prevUsers => prevUsers.filter(u => u.id !== userId));
      }).catch(err => {
        console.error("Failed to delete user", err);
        alert("Failed to delete user: " + (err.response?.data?.detail || err.message));
      });
    }
  };

  const handleUpdateUserRole = (userId: number) => {
    if (!newRole) {
      alert("Please select a role.");
      return;
    }
    axios.put(`/api/admin/users/${userId}/role`, { role: newRole }, { headers: authHeader() }).then(res => {
      setUsers(prevUsers => prevUsers.map(u => u.id === userId ? { ...u, role: res.data.role } : u));
      setEditingUserId(null);
      setNewRole('');
    }).catch(err => {
      console.error("Failed to update user role", err);
      alert("Failed to update user role: " + (err.response?.data?.detail || err.message));
    });
  };

  if (loading) {
    return <div className="d-flex justify-content-center"><div className="spinner-border" role="status"><span className="visually-hidden">Loading...</span></div></div>;
  }

  if (error) {
    return <div className="alert alert-danger" role="alert">{error}</div>;
  }

  return (
    <div>
      <h2>Manage Users</h2>
      <table className="table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Username</th>
            <th>Role</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map(u => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.username}</td>
              <td>
                {editingUserId === u.id ? (
                  <select
                    className="form-select form-select-sm"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                ) : (
                  u.role
                )}
              </td>
              <td>
                {user?.id !== u.id && ( // Prevent admin from deleting themselves
                  <>
                    {editingUserId === u.id ? (
                      <>
                        <button className="btn btn-success btn-sm me-2" onClick={() => handleUpdateUserRole(u.id)}>
                          Save
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => { setEditingUserId(null); setNewRole(''); }}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button className="btn btn-info btn-sm me-2" onClick={() => { setEditingUserId(u.id); setNewRole(u.role); }}>
                          Edit Role
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteUser(u.id)}>
                          Delete
                        </button>
                      </>
                    )}
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AdminUserManagement;
