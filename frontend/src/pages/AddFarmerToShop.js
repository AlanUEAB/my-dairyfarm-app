import React, { useState, useEffect } from 'react';
import api from '../api';

export default function AddFarmerToShop() {
  const [username, setUsername] = useState('');
  const [farmer, setFarmer] = useState(null);
  const [farmerShops, setFarmerShops] = useState([]);
  const [allShops, setAllShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch all shops for dropdown
    api.adminGetShops().then(res => setAllShops(res.data || []));
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setFarmer(null);
    setFarmerShops([]);
    setSelectedShop('');
    setLoading(true);
    try {
      const res = await api.adminGetUsers();
      const found = (res.data || []).find(u => u.username === username && u.role === 'farmer');
      if (!found) throw new Error('Farmer not found');
      setFarmer(found);
      // Fetch shops for this farmer
      const shopRes = await api.getFarmerShops(found._id);
      setFarmerShops(shopRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to find farmer');
    } finally {
      setLoading(false);
    }
  };

  const handleAddShop = async () => {
    if (!selectedShop || !farmer) return;
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await api.addShopToFarmer(farmer._id, { shopId: selectedShop });
      setMessage('Farmer added to shop successfully!');
      // Refresh shops
      const shopRes = await api.getFarmerShops(farmer._id);
      setFarmerShops(shopRes.data || []);
      setSelectedShop('');
    } catch (err) {
      setError(err.message || 'Failed to add farmer to shop');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page" style={{ maxWidth: 500, margin: '0 auto' }}>
      <h2>Assign Existing Farmer to Another Shop</h2>
      <div style={{ marginBottom: 16, color: '#555', fontSize: '1rem' }}>
        Select an existing farmer by searching their username, then choose a shop to assign them to. This allows a farmer to deliver milk to multiple shops.
      </div>
      <form onSubmit={handleSearch} style={{ marginBottom: 24 }}>
        <label htmlFor="farmer-search">Search Farmer <span style={{ color: 'red' }}>(required)</span></label>
        <input id="farmer-search" value={username} onChange={e => setUsername(e.target.value)} required placeholder="Enter farmer username" />
        <button type="submit" disabled={loading}>Search Farmer</button>
      </form>
      {error && <div className="error-message">{error}</div>}
      {farmer && (
        <div style={{ marginBottom: 24 }}>
          <div><strong>Name:</strong> {farmer.fullName || farmer.username}</div>
          <div><strong>Current Shops:</strong> {farmerShops.length ? farmerShops.map(s => s.name).join(', ') : 'None'}</div>
          <div style={{ marginTop: 16 }}>
            <label htmlFor="shop-select">Select Shop <span style={{ color: 'red' }}>(required)</span></label>
            <select id="shop-select" value={selectedShop} onChange={e => setSelectedShop(e.target.value)}>
              <option value="">-- Select a shop --</option>
              {allShops
                .filter(shop => !farmerShops.some(fs => fs._id === shop._id))
                .map(shop => (
                  <option key={shop._id} value={shop._id}>{shop.name}</option>
                ))}
            </select>
            <button onClick={handleAddShop} disabled={loading || !selectedShop}>Add Farmer to Shop</button>
          </div>
        </div>
      )}
      {message && <div className="success-message">{message}</div>}
    </div>
  );
}
