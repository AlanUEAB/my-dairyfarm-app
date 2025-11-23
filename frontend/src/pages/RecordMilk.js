import React, { useState, useEffect } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';
import './record-milk.css';

export default function RecordMilk() {
  const [farmerId, setFarmerId] = useState('');
  const [farmerName, setFarmerName] = useState('');
  const [session, setSession] = useState('morning');
  const [volume, setVolume] = useState('');
  const [price, setPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const navigate = useNavigate();

  // Load farmer details when selected
  useEffect(() => {
    const loadFarmerDetails = async () => {
      if (!farmerId) return;
      
      try {
        const res = await api.get(`/farmers/${farmerId}`);
        setSelectedFarmer(res.data);
        setFarmerName(res.data.name);
        // Auto-populate price from farmer's registered price per liter
        if (res.data.pricePerLiter) {
          setPrice(res.data.pricePerLiter.toString());
        } else if (res.data.ratePerLiter) {
          setPrice(res.data.ratePerLiter.toString());
        }
      } catch (err) {
        console.error('Error loading farmer details:', err);
        setError('Could not load farmer details');
      }
    };

    if (farmerId) {
      loadFarmerDetails();
    }
  }, [farmerId]);

  // Search farmers
  const searchFarmers = async (term) => {
    if (!term) {
      setSearchResults([]);
      return;
    }

    try {
      const res = await api.get(`/farmers/search?term=${encodeURIComponent(term)}`);
      setSearchResults(res.data || []);
    } catch (err) {
      console.error('Error searching farmers:', err);
    }
  };

  const handleFarmerSelect = (farmer) => {
    setFarmerId(farmer._id);
    setFarmerName(farmer.name);
    setSearchTerm('');
    setSearchResults([]);
    setSelectedFarmer(farmer);
    // Auto-populate with farmer's registered price per liter
    if (farmer.pricePerLiter) {
      setPrice(farmer.pricePerLiter.toString());
    } else if (farmer.ratePerLiter) {
      setPrice(farmer.ratePerLiter.toString());
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!selectedFarmer) {
      setError('Please select a farmer first');
      return;
    }

    setLoading(true);
    try {
      const user = JSON.parse(sessionStorage.getItem('user') || 'null');
      const recordedBy = user?.id || user?._id || null;
      
      const data = {
        farmerId,
        session,
        volume: parseFloat(volume),
        pricePerLiter: parseFloat(price),
        recordedBy,
        shopId: selectedFarmer.shopId, // Use farmer's registered shop
        shopName: selectedFarmer.shopName // Include shop name for reference
      };

      await api.post('/milk/record', data);
      navigate('/milk');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record milk delivery');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page record-milk">
      <h2>Record Milk Delivery</h2>
      
      <form className="form" onSubmit={submit}>
        <div className="form-group">
          <label>Search Farmer</label>
          <div className="search-container">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                searchFarmers(e.target.value);
              }}
              placeholder="Search by name or ID"
              className="search-input"
            />
            {searchResults.length > 0 && (
              <div className="search-results">
                {searchResults.map(farmer => (
                  <div 
                    key={farmer._id}
                    className="search-result-item"
                    onClick={() => handleFarmerSelect(farmer)}
                  >
                    <span>{farmer.name}</span>
                    <small>{farmer.shopName}</small>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {selectedFarmer && (
          <div className="selected-farmer">
            <strong>{selectedFarmer.name}</strong>
            <span>Shop: {selectedFarmer.shopName}</span>
          </div>
        )}

        <div className="form-group">
          <label>Session</label>
          <select value={session} onChange={e => setSession(e.target.value)}>
            <option value="morning">Morning (5 AM - 9 AM)</option>
            <option value="afternoon">Afternoon (12 PM - 3 PM)</option>
            <option value="evening">Evening (5 PM - 7 PM)</option>
          </select>
        </div>

        <div className="form-group">
          <label>Volume (L)</label>
          <input
            type="number"
            step="0.1"
            min="0"
            value={volume}
            onChange={e => setVolume(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Price per Liter (KSH) - Auto-populated from farmer registration</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={price}
            onChange={e => setPrice(e.target.value)}
            readOnly={!!selectedFarmer}
            placeholder="Price will appear when farmer is selected"
          />
          {selectedFarmer && price && <small>Fixed price set by manager: KSH {price}/L</small>}
        </div>

        {selectedFarmer && (
          <div className="delivery-summary">
            <h4>Delivery Summary</h4>
            <div className="summary-item">
              <span>Farmer:</span>
              <span>{selectedFarmer.name}</span>
            </div>
            <div className="summary-item">
              <span>Shop:</span>
              <span>{selectedFarmer.shopName}</span>
            </div>
            <div className="summary-item">
              <span>Total Amount:</span>
              <span>KSH {(parseFloat(volume || 0) * parseFloat(price || 0)).toFixed(2)}</span>
            </div>
          </div>
        )}

        <button 
          type="submit" 
          className="submit-btn"
          disabled={loading || !selectedFarmer}
        >
          {loading ? 'Recording...' : 'Record Delivery'}
        </button>

        {error && <div className="error-message">{error}</div>}
      </form>
    </div>
  );
}
