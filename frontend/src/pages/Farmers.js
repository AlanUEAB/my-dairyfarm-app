import React, { useEffect, useState } from 'react';
import api from '../api';
import './farmers.css';

export default function Farmers(){
  const [farmers, setFarmers] = useState([]);
  const [filteredFarmers, setFilteredFarmers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showSuspendConfirm, setShowSuspendConfirm] = useState(false);

  const load = async () => {
    setLoading(true); setError(null);
    try{
      const res = await api.get('/farmers');
      // Check if response has the expected structure
      if (res.success === false) {
        throw new Error(res.message || 'Failed to load farmers');
      }
      // The API returns { success: true, data: [...] }
      setFarmers(res.data?.data || []);
      
      // Log successful response for debugging
      console.log('Farmers loaded:', res);
    }catch(err){
      const errorMessage = err.body?.message || err.response?.message || err.message;
      setError(errorMessage);
      // Log the full error for debugging
      // eslint-disable-next-line no-console
      console.error('Failed to load farmers:', err);
    }
    setLoading(false);
  };

  useEffect(()=>{ load(); },[]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredFarmers(farmers);
      return;
    }
    
    const query = searchQuery.toLowerCase();
    const filtered = farmers.filter(farmer => 
      farmer.fullName.toLowerCase().includes(query) ||
      farmer.farmerId.toLowerCase().includes(query) ||
      farmer.phoneNumber.toLowerCase().includes(query)
    );
    setFilteredFarmers(filtered);
  }, [searchQuery, farmers]);

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
  };

  const confirmAction = (farmer, verb) => {
    setSelectedFarmer(farmer);
    if (verb === 'delete') {
      setShowDeleteConfirm(true);
    } else {
      setShowSuspendConfirm(true);
    }
  };

  const handleConfirm = async () => {
    if (!selectedFarmer) return;
    
    try {
      const id = selectedFarmer._id;
      if (showDeleteConfirm) {
        await api.delete(`/farmers/${id}`);
      } else if (showSuspendConfirm) {
        if (selectedFarmer.status === 'suspended') {
          await api.patch(`/farmers/${id}/unsuspend`);
        } else {
          await api.patch(`/farmers/${id}/suspend`);
        }
      }
      setShowDeleteConfirm(false);
      setShowSuspendConfirm(false);
      setSelectedFarmer(null);
      await load();
    } catch (err) {
      setError(err.body?.message || err.message);
    }
  };

  const handleCancel = () => {
    setShowDeleteConfirm(false);
    setShowSuspendConfirm(false);
    setSelectedFarmer(null);
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2>Farmers</h2>
        <div className="search-container">
          <input
            type="text"
            placeholder="Search by name, ID or phone number..."
            value={searchQuery}
            onChange={handleSearch}
            className="search-input"
          />
        </div>
      </div>
      
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      
      {!loading && farmers.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-content">
            <span className="empty-icon">👥</span>
            <h3>No Farmers Registered</h3>
            <p>There are no farmers registered in the system yet.</p>
          </div>
        </div>
      )}

      {!loading && farmers.length > 0 && filteredFarmers.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-content">
            <span className="empty-icon">🔍</span>
            <h3>No Results Found</h3>
            <p>No farmers match your search for "{searchQuery}"</p>
          </div>
        </div>
      )}

      {!loading && filteredFarmers.length > 0 && (
        <div className="farmer-cards">
          {filteredFarmers.map(f => (
            <div key={f._id} className="farmer-card">
              <div className="card-header">
                <div className="farmer-id">ID: {f.farmerId}</div>
                <div className={`status-badge ${f.status}`}>{f.status}</div>
              </div>
              <div className="card-body">
                <h3 className="farmer-name">{f.fullName}</h3>
                <div className="farmer-details">
                  <p><strong>Phone:</strong> {f.phoneNumber}</p>
                  <p><strong>Payment:</strong> {(f.paymentMethod || 'cash').toUpperCase()}{f.paymentMethod === 'mpesa' && f.mpesaNumber ? ` — ${f.mpesaNumber}` : ''}{f.paymentMethod === 'bank' && f.bankAccountNumber ? ` — ${f.bankAccountNumber}` : ''}</p>
                  <p><strong>Rate:</strong> KES {f.pricePerLiter}/L</p>
                </div>
              </div>
              <div className="card-actions">
                {f.status !== 'suspended' && (
                  <button 
                    className="suspend-btn"
                    onClick={() => confirmAction(f, 'suspend')}
                  >
                    🚫 Suspend Account
                  </button>
                )}
                {f.status === 'suspended' && (
                  <button 
                    className="unsuspend-btn"
                    onClick={() => confirmAction(f, 'suspend')}
                  >
                    ✅ Reactivate Account
                  </button>
                )}
                {f.status !== 'deleted' && (
                  <button 
                    className="delete-btn"
                    onClick={() => confirmAction(f, 'delete')}
                  >
                    🗑️ Delete Account
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Modals */}
      {showDeleteConfirm && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Confirm Delete</h3>
            <p>Are you sure you want to delete {selectedFarmer?.fullName}'s account? This is a soft delete.</p>
            <div className="modal-actions">
              <button onClick={handleCancel} className="cancel-btn">Cancel</button>
              <button onClick={handleConfirm} className="confirm-btn delete">Delete Account</button>
            </div>
          </div>
        </div>
      )}

      {showSuspendConfirm && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Confirm {selectedFarmer?.status === 'suspended' ? 'Reactivation' : 'Suspension'}</h3>
            <p>Are you sure you want to {selectedFarmer?.status === 'suspended' ? 'reactivate' : 'suspend'} {selectedFarmer?.fullName}'s account?</p>
            <div className="modal-actions">
              <button onClick={handleCancel} className="cancel-btn">Cancel</button>
              <button onClick={handleConfirm} className="confirm-btn suspend">
                {selectedFarmer?.status === 'suspended' ? 'Reactivate' : 'Suspend'} Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
