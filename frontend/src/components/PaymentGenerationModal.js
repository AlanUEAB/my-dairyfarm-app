import React, { useState, useEffect } from 'react';
import api from '../api';
import './modal.css';

export default function PaymentGenerationModal({ onClose, onGenerate }) {
  const [farmers, setFarmers] = useState([]);
  const [selectedFarmer, setSelectedFarmer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');

  useEffect(() => {
    loadFarmers();
    // Set default dates to current month
    const today = new Date();
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    setPeriodStart(firstOfMonth.toISOString().split('T')[0]);
    setPeriodEnd(today.toISOString().split('T')[0]);
  }, []);

  const loadFarmers = async () => {
    try {
      const res = await api.get('/farmers');
      setFarmers(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedFarmer) {
      setError('Please select a farmer');
      return;
    }
    onGenerate(selectedFarmer, periodStart, periodEnd);
  };

  if (loading) return <div className="modal">Loading farmers...</div>;

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3>Generate Payment</h3>
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Farmer</label>
            <select 
              value={selectedFarmer} 
              onChange={(e) => setSelectedFarmer(e.target.value)}
              required
            >
              <option value="">Select a farmer...</option>
              {farmers.map(farmer => (
                <option key={farmer._id} value={farmer._id}>
                  {farmer.firstName} {farmer.lastName} ({farmer.farmerId})
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label>Period Start</label>
            <input 
              type="date" 
              value={periodStart} 
              onChange={(e) => setPeriodStart(e.target.value)}
              required 
            />
          </div>
          
          <div className="form-group">
            <label>Period End</label>
            <input 
              type="date" 
              value={periodEnd} 
              onChange={(e) => setPeriodEnd(e.target.value)}
              required 
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              Generate Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}