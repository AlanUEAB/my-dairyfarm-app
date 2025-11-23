import React, { useEffect, useState } from 'react';
import api from '../api';
import './milk-records.css';

export default function MilkRecords(){
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [farmerId, setFarmerId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [farmers, setFarmers] = useState([]);
  const user = JSON.parse(sessionStorage.getItem('user') || 'null');
  const [agreedPrice, setAgreedPrice] = useState(null);
  const [summary, setSummary] = useState(null);
  const [selectedFarmer, setSelectedFarmer] = useState(null);

  const searchFarmers = async (query) => {
    try {
      const res = await api.get(`/farmers/search?q=${encodeURIComponent(query)}`);
      setFarmers(res.data || []);
    } catch (err) {
      console.error('Error searching farmers:', err);
    }
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    if (value.length >= 2) {
      searchFarmers(value);
    } else {
      setFarmers([]);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      let res;
      if (user && user.role === 'farmer') {
        res = await api.get('/milk/me');
        setAgreedPrice(res.summary?.agreedPricePerLiter ?? null);
        setRecords(res.data || []);
        setSummary(res.summary || null);
      } else {
        if (!farmerId) { 
          setRecords([]); 
          setSummary(null); 
          return; 
        }
        res = await api.get(`/milk?farmerId=${encodeURIComponent(farmerId)}`);
        setRecords(res.data || []);
        setSummary(res.summary || null);
      }
    } catch(err) {
      console.error(err);
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => {
    if (user?.role === 'farmer') {
      load();
    }
  }, []);

  const hasSummaryData = summary && (summary.totalVolume || summary.totalAmount);

  return (
    <div className="page">
      <h2>Milk Records</h2>
      {user?.role === 'farmer' && (
        <div className="farmer-info">
          <h3>My Milk Records</h3>
        </div>
      )}
      {user?.role !== 'farmer' && (
        <div className="farmer-search">
          <div className="search-container">
            <input
              type="text"
              placeholder="Search farmer by name..."
              value={searchTerm}
              onChange={handleSearch}
              className="search-input"
            />
            {farmers.length > 0 && searchTerm.length >= 2 && (
              <div className="search-results">
                {farmers.map(farmer => (
                  <div
                    key={farmer._id}
                    className="farmer-item"
                    onClick={() => {
                      setSelectedFarmer(farmer);
                      setFarmerId(farmer._id);
                      setFarmers([]);
                      setSearchTerm(`${farmer.firstName} ${farmer.lastName} (${farmer.farmerId})`);
                      load();
                    }}
                  >
                    <div className="farmer-name">
                      {farmer.firstName} {farmer.lastName}
                    </div>
                    <div className="farmer-id">ID: {farmer.farmerId}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button 
            className="load-button" 
            onClick={load}
            disabled={!selectedFarmer}>
            Load Records
          </button>
        </div>
      )}
      {loading && <div>Loading...</div>}
      {hasSummaryData && (
        <div className="summary-section">
          <h3>Summary</h3>
          <p>Total Volume: {Number(summary?.totalVolume || 0).toFixed(1)} L</p>
          <p>Total Amount: KES {Number(summary?.totalAmount || 0).toFixed(2)}</p>
          {summary?.byShop && (
            <div className="shop-summaries">
              <h4>By Shop:</h4>
              {Object.entries(summary.byShop).map(([shopId, shopData]) => (
                <div key={shopId} className="shop-summary">
                  <h5>{shopData?.shopName || 'Unknown Shop'}</h5>
                  <p>Volume: {Number(shopData?.totalVolume || 0).toFixed(1)} L</p>
                  <p>Amount: KES {Number(shopData?.totalAmount || 0).toFixed(2)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Session</th>
            <th>Volume (L)</th>
            <th>Recorded price</th>
            <th>Agreed price</th>
            <th>Expected payment</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r=> (
            <tr key={r._id}>
              <td>{new Date(r.date).toLocaleString()}</td>
              <td>{r.session}</td>
              <td>{r.volume}</td>
              <td>{r.recordedPricePerLiter ?? r.pricePerLiter ?? '—'}</td>
              <td>{(r.agreedPricePerLiter ?? agreedPrice ?? '—')}</td>
              <td>{typeof r.expectedPayment !== 'undefined' ? r.expectedPayment : ((r.volume||0) * (agreedPrice||0))}</td>
              <td>{r.totalAmount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
