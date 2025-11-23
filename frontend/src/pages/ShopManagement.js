import React, { useEffect, useState } from 'react';
import api from '../api';

const ShopManagement = () => {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchShops = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminGetShops();
      setShops(res.data || []);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to fetch shops');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchShops(); }, []);

  const removeShop = async (id) => {
    if (!window.confirm('Delete this shop? This action is permanent.')) return;
    try {
      await api.adminDeleteShop(id);
      setShops((prev) => prev.filter(s => s._id !== id));
    } catch (err) {
      console.error(err);
      alert(err.message || 'Failed to delete shop');
    }
  };

  return (
    <div>
      <h2>Shop Management</h2>
      {loading && <p>Loading shops…</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {!loading && !error && (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: 8 }}>Name</th>
              <th style={{ textAlign: 'left', padding: 8 }}>Location</th>
              <th style={{ textAlign: 'left', padding: 8 }}>Manager</th>
              <th style={{ padding: 8 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shops.map(s => (
              <tr key={s._id}>
                <td style={{ padding: 8 }}>{s.name}</td>
                <td style={{ padding: 8 }}>{s.location}</td>
                <td style={{ padding: 8 }}>{s.managerName}</td>
                <td style={{ padding: 8 }}>
                  <button onClick={() => removeShop(s._id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default ShopManagement;
