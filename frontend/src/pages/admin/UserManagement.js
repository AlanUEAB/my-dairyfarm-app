import React, { useState, useEffect } from 'react';
import api from '../../api';

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.adminGetUsers();
      const data = res && res.data ? res.data : [];
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async (id) => {
    if (!window.confirm('Deactivate this user?')) return;
    try {
      await api.adminDeleteUser(id);
      setUsers(prev => prev.filter(u => u._id !== id));
    } catch (err) {
      console.error(err);
      alert('Failed to deactivate user');
    }
  };

  const filtered = users.filter(u => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (u.username || '').toLowerCase().includes(s)
      || (u.fullName || '').toLowerCase().includes(s)
      || (u.email || '').toLowerCase().includes(s)
      || (u.role || '').toLowerCase().includes(s)
      || (u.shop && u.shop.name && u.shop.name.toLowerCase().includes(s));
  });

  return (
    <div style={{ padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>User Management</h2>
        <div>
          <input
            placeholder="Search by username, name, email, role or shop"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ padding: '0.5rem', minWidth: '320px', borderRadius: 4, border: '1px solid #ccc' }}
          />
        </div>
      </div>

      {loading ? (
        <div>Loading users...</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
            <thead>
              <tr style={{ textAlign: 'left', background: '#f4f6f8' }}>
                <th style={{ padding: '8px' }}>Username</th>
                <th style={{ padding: '8px' }}>Full Name</th>
                <th style={{ padding: '8px' }}>Email</th>
                <th style={{ padding: '8px' }}>Role</th>
                <th style={{ padding: '8px' }}>Status</th>
                <th style={{ padding: '8px' }}>Shop</th>
                <th style={{ padding: '8px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(user => (
                <tr key={user._id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '8px' }}>{user.username}</td>
                  <td style={{ padding: '8px' }}>{user.fullName || '-'}</td>
                  <td style={{ padding: '8px' }}>{user.email || '-'}</td>
                  <td style={{ padding: '8px' }}>{user.role}</td>
                  <td style={{ padding: '8px' }}>{user.isActive ? <span style={{ color: 'green' }}>Active</span> : <span style={{ color: 'orange' }}>Inactive</span>}</td>
                  <td style={{ padding: '8px' }}>{user.shop ? user.shop.name : '-'}</td>
                  <td style={{ padding: '8px' }}>
                    <button onClick={() => alert(JSON.stringify(user, null, 2))} style={{ marginRight: 8 }}>View</button>
                    {user.isActive && <button onClick={() => handleDeactivate(user._id)} style={{ background: '#e74c3c', color: '#fff' }}>Deactivate</button>}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: '12px', textAlign: 'center', color: '#666' }}>No users found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default UserManagement;