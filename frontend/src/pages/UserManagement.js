import React, { useEffect, useState } from 'react';
import api from '../api';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminGetUsers();
      // Only show farmers and shopkeepers
      setUsers((res.data || []).filter(u => u.role === 'farmer' || u.role === 'shopkeeper'));
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const deactivate = async (id) => {
    if (!window.confirm('Deactivate this user?')) return;
    try {
      await api.adminDeleteUser(id);
      setUsers((prev) => prev.filter(u => u._id !== id));
    } catch (err) {
      console.error(err);
      alert(err.message || 'Failed to deactivate user');
    }
  };

  return (
    <div>
      <h2>User Management</h2>
      {loading && <p>Loading users…</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {!loading && !error && (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: 8 }}>Username</th>
              <th style={{ textAlign: 'left', padding: 8 }}>Role</th>
              <th style={{ textAlign: 'left', padding: 8 }}>Active</th>
              <th style={{ padding: 8 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u._id}>
                <td style={{ padding: 8 }}>{u.username}</td>
                <td style={{ padding: 8 }}>{u.role}</td>
                <td style={{ padding: 8 }}>{u.isActive ? 'Yes' : 'No'}</td>
                <td style={{ padding: 8 }}>
                  {u.isActive && <button onClick={() => deactivate(u._id)}>Deactivate</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default UserManagement;
