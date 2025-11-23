import React, { useEffect, useState } from 'react';
import api from '../api';
import { useLocation } from 'react-router-dom';
import './reports.css';

export default function Reports(){
  const user = JSON.parse(sessionStorage.getItem('user') || 'null');
  
  // Main report type selection
  const [reportType, setReportType] = useState('milk'); // 'milk', 'payments', 'users'
  
  // Time period selection
  const [timePeriod, setTimePeriod] = useState('last30'); // 'last7', 'last30', 'thisMonth', 'custom'
  const [customStartDate, setCustomStartDate] = useState(() => new Date(new Date().setDate(new Date().getDate()-30)).toISOString().slice(0,10));
  const [customEndDate, setCustomEndDate] = useState(() => new Date().toISOString().slice(0,10));
  
  // Filters
  const [selectedFarmerId, setSelectedFarmerId] = useState('');
  const [selectedShopkeeperId, setSelectedShopkeeperId] = useState('');
  const [selectedShopId, setSelectedShopId] = useState('');
  const [farmerQuery, setFarmerQuery] = useState('');
  const [shopkeeperQuery, setShopkeeperQuery] = useState('');
  const [shopQuery, setShopQuery] = useState('');
  
  // Dropdowns
  const [farmers, setFarmers] = useState([]);
  const [shopkeepers, setShopkeepers] = useState([]);
  const [shops, setShops] = useState([]);
  
  // Report data
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState([]);
  const [reportSummary, setReportSummary] = useState(null);
  
  const [milkMetrics, setMilkMetrics] = useState({
    totalVolume: 0,
    totalAmount: 0
  });
  const [paymentMetrics, setPaymentMetrics] = useState({
    totalPayments: 0,
    totalAmount: 0
  });
  const [userMetrics, setUserMetrics] = useState({
    totalUsers: 0,
    activeUsers: 0
  });
  
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const typeParam = params.get('type');

  
  // Calculate date range based on period selection
  const getDateRange = () => {
    const today = new Date();
    let startDate;
    
    if (timePeriod === 'last7') {
      startDate = new Date(today.setDate(today.getDate() - 7));
    } else if (timePeriod === 'last30') {
      startDate = new Date(today.setDate(today.getDate() - 30));
    } else if (timePeriod === 'thisMonth') {
      startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (timePeriod === 'custom') {
      startDate = new Date(customStartDate);
    }
    
    const from = startDate.toISOString().slice(0, 10);
    const to = new Date().toISOString().slice(0, 10);
    return { from, to };
  };
  
  // Search farmers
  const searchFarmers = async (q) => {
    if (!q || q.length < 2) return setFarmers([]);
    try {
      const res = await api.get(`/farmers/search?q=${encodeURIComponent(q)}`);
      setFarmers(res.data || []);
    } catch (err) {
      console.error('Search error', err);
    }
  };
  
  // Search shopkeepers
  const searchShopkeepers = async (q) => {
    if (!q || q.length < 2) return setShopkeepers([]);
    try {
      const res = await api.get(`/shops/search/shopkeepers?q=${encodeURIComponent(q)}`);
      setShopkeepers(res.data || []);
    } catch (err) {
      console.error('Search error', err);
    }
  };
  
  // Search shops
  const searchShops = async (q) => {
    if (!q || q.length < 2) return setShops([]);
    try {
      const res = await api.get(`/shops/search/shops?q=${encodeURIComponent(q)}`);
      setShops(res.data || []);
    } catch (err) {
      console.error('Search error', err);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => { if (farmerQuery.length >= 2) searchFarmers(farmerQuery); }, 300);
    return () => clearTimeout(t);
  }, [farmerQuery]);

  useEffect(() => {
    const t = setTimeout(() => { if (shopkeeperQuery.length >= 2) searchShopkeepers(shopkeeperQuery); }, 300);
    return () => clearTimeout(t);
  }, [shopkeeperQuery]);

  useEffect(() => {
    const t = setTimeout(() => { if (shopQuery.length >= 2) searchShops(shopQuery); }, 300);
    return () => clearTimeout(t);
  }, [shopQuery]);

  const generateReport = async () => {
    setLoading(true);
    try {
      const { from, to } = getDateRange();
      const queryParams = new URLSearchParams();
      queryParams.append('from', from);
      queryParams.append('to', to);
      if (selectedFarmerId) queryParams.append('farmerId', selectedFarmerId);
      if (selectedShopId) queryParams.append('shopId', selectedShopId);
      // ...existing fetch logic...
      setLoading(false);
    } catch (err) {
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    // PDF download logic
    alert('PDF download feature will be implemented');
  };

  const downloadExcel = () => {
    // Excel download logic
    alert('Excel download feature will be implemented');
  };

  const printReport = () => {
    window.print();
  };

  return (
    <div className="page reports-page">
      {/* Page Header */}
      <div className="page-header">
        <h1>Reports Dashboard</h1>
        <p className="subtitle">Generate and view reports for milk data, payments, and users</p>
      </div>

      {/* Step 1: Large Category Buttons (Shopkeeper: Only Milk Data, Manager: All) */}
      <section className="category-section">
        <h2>Select Report Type</h2>
        <div className="category-buttons">
          {user && user.role === 'shopkeeper' ? (
            <button className={`category-btn active`}>
              <div className="btn-icon">🥛</div>
              <div className="btn-title">Milk Data</div>
              <div className="btn-desc">Volume, records, and metrics</div>
            </button>
          ) : (
            <>
              <button className={`category-btn${reportType === 'milk' ? ' active' : ''}`} onClick={() => setReportType('milk')}>
                <div className="btn-icon">🥛</div>
                <div className="btn-title">Milk Data</div>
                <div className="btn-desc">Volume, records, and metrics</div>
              </button>
              <button className={`category-btn${reportType === 'payments' ? ' active' : ''}`} onClick={() => setReportType('payments')}>
                <div className="btn-icon">💰</div>
                <div className="btn-title">Payments</div>
                <div className="btn-desc">Payment records and status</div>
              </button>
              <button className={`category-btn${reportType === 'users' ? ' active' : ''}`} onClick={() => setReportType('users')}>
                <div className="btn-icon">👥</div>
                <div className="btn-title">Users</div>
                <div className="btn-desc">User accounts and activity</div>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Step 2: Time Period Selection */}
      <section className="filters-section">
        <h2>Choose Time Period</h2>
        <div className="time-period-buttons">
          <button 
            className={`time-btn ${timePeriod === 'last7' ? 'active' : ''}`}
            onClick={() => setTimePeriod('last7')}
          >
            Last 7 Days
          </button>
          <button 
            className={`time-btn ${timePeriod === 'last30' ? 'active' : ''}`}
            onClick={() => setTimePeriod('last30')}
          >
            Last 30 Days
          </button>
          <button 
            className={`time-btn ${timePeriod === 'thisMonth' ? 'active' : ''}`}
            onClick={() => setTimePeriod('thisMonth')}
          >
            This Month
          </button>
          <button 
            className={`time-btn ${timePeriod === 'custom' ? 'active' : ''}`}
            onClick={() => setTimePeriod('custom')}
          >
            Custom Range
          </button>
        </div>

        {timePeriod === 'custom' && (
          <div className="custom-date-range">
            <div className="date-input-group">
              <label>Start Date</label>
              <input 
                type="date" 
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
              />
            </div>
            <div className="date-input-group">
              <label>End Date</label>
              <input 
                type="date" 
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
              />
            </div>
          </div>
        )}
      </section>

      {/* Step 3: Filters */}
      <section className="filters-section">
        <h2>Filter by (Optional)</h2>
        <div className="filter-controls">
          <div className="filter-group">
            <label>Specific Farmer</label>
            <input 
              type="text"
              placeholder="Search farmer by name or ID"
              value={farmerQuery}
              onChange={(e) => {
                setFarmerQuery(e.target.value);
                setSelectedFarmerId('');
              }}
            />
            {farmers.length > 0 && (
              <div className="dropdown-results">
                {farmers.map(f => (
                  <div 
                    key={f._id} 
                    className="dropdown-item"
                    onClick={() => {
                      setSelectedFarmerId(f._id);
                      setFarmerQuery(`${f.firstName} ${f.lastName}`);
                      setFarmers([]);
                    }}
                  >
                    <div className="item-name">{f.firstName} {f.lastName}</div>
                    <div className="item-meta">ID: {f.farmerId}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="filter-group">
            <label>Specific Shopkeeper</label>
            <input 
              type="text"
              placeholder="Search shopkeeper by name"
              value={shopkeeperQuery}
              onChange={(e) => {
                setShopkeeperQuery(e.target.value);
                setSelectedShopkeeperId('');
              }}
            />
            {shopkeepers.length > 0 && (
              <div className="dropdown-results">
                {shopkeepers.map(s => (
                  <div 
                    key={s._id} 
                    className="dropdown-item"
                    onClick={() => {
                      setSelectedShopkeeperId(s._id);
                      setShopkeeperQuery(s.name);
                      setShopkeepers([]);
                    }}
                  >
                    <div className="item-name">{s.name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="filter-group">
            <label>Specific Shop</label>
            <input 
              type="text"
              placeholder="Search shop by name"
              value={shopQuery}
              onChange={(e) => {
                setShopQuery(e.target.value);
                setSelectedShopId('');
              }}
            />
            {shops.length > 0 && (
              <div className="dropdown-results">
                {shops.map(s => (
                  <div 
                    key={s._id} 
                    className="dropdown-item"
                    onClick={() => {
                      setSelectedShopId(s._id);
                      setShopQuery(s.name);
                      setShops([]);
                    }}
                  >
                    <div className="item-name">{s.name}</div>
                    <div className="item-meta">{s.location}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Generate Button */}
      <section className="generate-section">
        <button 
          className="generate-btn"
          onClick={generateReport}
          disabled={loading}
        >
          {loading ? 'Generating Report...' : '📊 Generate Report'}
        </button>
      </section>

      {/* Report Output */}
      {reportData.length > 0 && (
        <>
          {/* Summary Section */}
          <section className="summary-section">
            <h2>Report Summary</h2>
            <div className="summary-cards">
              {reportType === 'milk' && (
                <>
                  <div className="summary-card">
                    <div className="card-label">Total Volume</div>
                    <div className="card-value">{milkMetrics.totalVolume.toFixed(1)} L</div>
                  </div>
                  <div className="summary-card">
                    <div className="card-label">Total Amount</div>
                    <div className="card-value">KES {milkMetrics.totalAmount.toLocaleString()}</div>
                  </div>
                </>
              )}
              {reportType === 'payments' && (
                <>
                  <div className="summary-card">
                    <div className="card-label">Total Payments</div>
                    <div className="card-value">{paymentMetrics.totalPayments}</div>
                  </div>
                  <div className="summary-card">
                    <div className="card-label">Total Amount</div>
                    <div className="card-value">KES {paymentMetrics.totalAmount.toLocaleString()}</div>
                  </div>
                </>
              )}
              {reportType === 'users' && (
                <>
                  <div className="summary-card">
                    <div className="card-label">Total Users</div>
                    <div className="card-value">{userMetrics.totalUsers}</div>
                  </div>
                  <div className="summary-card">
                    <div className="card-label">Active Users</div>
                    <div className="card-value">{userMetrics.activeUsers}</div>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Data Table */}
          <section className="table-section">
            <h2>Report Details</h2>
            <div className="table-container">
              {reportType === 'milk' && (
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Farmer Name</th>
                      <th>Shopkeeper</th>
                      <th>Volume (L)</th>
                      <th>Amount (KES)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map((item, idx) => (
                      <tr key={idx}>
                        <td>{new Date(item.date).toLocaleDateString()}</td>
                        <td>{item.farmerName}</td>
                        <td>{item.shopkeeperName}</td>
                        <td>{item.volume?.toFixed(1)}</td>
                        <td>{item.amount?.toLocaleString()}</td>
                      </tr>
                    ))}
                    <tr className="totals-row">
                      <td colSpan="3"><strong>Totals</strong></td>
                      <td><strong>{milkMetrics.totalVolume.toFixed(1)} L</strong></td>
                      <td><strong>KES {milkMetrics.totalAmount.toLocaleString()}</strong></td>
                    </tr>
                  </tbody>
                </table>
              )}
              
              {reportType === 'payments' && (
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Farmer Name</th>
                      <th>Amount (KES)</th>
                      <th>Method</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map((item, idx) => (
                      <tr key={idx}>
                        <td>{new Date(item.date).toLocaleDateString()}</td>
                        <td>{item.farmerName}</td>
                        <td>{item.amount?.toLocaleString()}</td>
                        <td><span className={`method-badge ${item.method?.toLowerCase()}`}>{item.method}</span></td>
                        <td><span className={`status-badge ${item.status?.toLowerCase()}`}>{item.status}</span></td>
                      </tr>
                    ))}
                    <tr className="totals-row">
                      <td colSpan="2"><strong>Total Payments</strong></td>
                      <td><strong>KES {paymentMetrics.totalAmount.toLocaleString()}</strong></td>
                      <td colSpan="2"></td>
                    </tr>
                  </tbody>
                </table>
              )}

              {reportType === 'users' && (
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.name}</td>
                        <td>{item.email}</td>
                        <td>{item.role}</td>
                        <td><span className={`status-badge ${item.active ? 'active' : 'inactive'}`}>{item.active ? 'Active' : 'Inactive'}</span></td>
                        <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {/* Action Buttons */}
          <section className="actions-section">
            <h2>Export Report</h2>
            <div className="action-buttons">
              <button className="action-btn print-btn" onClick={printReport}>
                🖨️ Print Report
              </button>
              <button className="action-btn download-btn" onClick={downloadPDF}>
                📄 Download as PDF
              </button>
              <button className="action-btn export-btn" onClick={downloadExcel}>
                📊 Export to Excel
              </button>
            </div>
          </section>
        </>
      )}

      {/* Empty State */}
      {!loading && reportData.length === 0 && (
        <section className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No Report Generated Yet</h3>
          <p>Select a report type, choose a time period, and click "Generate Report" to view data.</p>
        </section>
      )}
    </div>
  );
}
