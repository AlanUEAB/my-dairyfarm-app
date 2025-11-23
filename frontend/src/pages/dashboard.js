import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import SuggestionForm from '../components/SuggestionForm';
import ChangePasswordForm from '../components/ChangePasswordForm';

export default function Dashboard() {
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showSuggestionForm, setShowSuggestionForm] = useState(false);
  const [mySuggestions, setMySuggestions] = useState([]);
  const [mySLoading, setMySLoading] = useState(false);
  const [pendingSuggestions, setPendingSuggestions] = useState(null);
  const [todaysDeliveries, setTodaysDeliveries] = useState(null);
  const [totalFarmers, setTotalFarmers] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem('user') || 'null');

  useEffect(() => {
    // Example: fetch stats for shopkeeper
    if (user && user.role === 'shopkeeper') {
      setStatsLoading(true);
      // ...fetch stats logic here
      setStatsLoading(false);
    }
    // Example: fetch pending suggestions for manager
    if (user && user.role === 'manager') {
      // ...fetch pending suggestions logic here
    }
    // Fetch farmer's own suggestions
    if (user && user.role === 'farmer') {
      setMySLoading(true);
      api.get('/suggestions/mine')
        .then(res => setMySuggestions(res.data || []))
        .finally(() => setMySLoading(false));
    }
  }, [user]);

  return (
    <div className="page">
      <div className="dashboard-banner">
        <h2>Dashboard</h2>
        {user ? (
          <div className="user-info">
            <span>Welcome, {user.name || user.username || user.email}</span>
            <small style={{ display: 'block', fontSize: '1rem', color: '#6c757d', marginTop: '0.5rem' }}>
              {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
            </small>
            {user.role === 'shopkeeper' && (
              <small style={{ display: 'block', fontSize: '0.95rem', color: '#495057', marginTop: '6px' }}>
                Shop: {user.shopName || 'Not assigned'}
              </small>
            )}
          </div>
        ) : (
          <div>Please log in to see your dashboard.</div>
        )}
      </div>
      <div className="dashboard-grid">
        {/* Farmer Interface */}
        {user && user.role === 'farmer' && (
          <React.Fragment>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">🥛</div>
                <h3>My Milk Records</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/milk/records')}>View</button></div>
            </div>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">💰</div>
                <h3>My Payments</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/payments')}>View</button></div>
            </div>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">💬</div>
                <h3>Suggestions & Complaints</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => setShowSuggestionForm(v => !v)}>{showSuggestionForm ? 'Hide Form' : 'Submit'}</button></div>
            </div>
            {showSuggestionForm && (
              <div style={{ marginTop: '1rem' }}>
                <SuggestionForm />
              </div>
            )}
            <div className="card">
              <div className="card-top">
                <div className="card-icon">🔒</div>
                <h3>Change Password</h3>
              </div>
              <div className="card-actions">
                <button className="primary-btn" onClick={() => setShowChangePassword(v => !v)}>
                  {showChangePassword ? 'Hide Form' : 'Change Password'}
                </button>
              </div>
            </div>
            {showChangePassword && (
              <div style={{ marginTop: '1rem' }}>
                <ChangePasswordForm />
              </div>
            )}
          </React.Fragment>
        )}
        {/* Shopkeeper Interface */}
        {user && user.role === 'shopkeeper' && (
          <React.Fragment>
            {/* Enter Milk Data */}
            <div className="card">
              <div className="card-top">
                <div className="card-icon">🥛</div>
                <h3>Enter Milk Data</h3>
                <div style={{ fontSize: '13px', color: '#6c757d' }}>Record milk delivered by each farmer</div>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/milk/record')}>Open</button></div>
            </div>
            {/* Approve Milk & Send */}
            <div className="card">
              <div className="card-top">
                <div className="card-icon">✅</div>
                <h3>Approve Milk & Send</h3>
                <div style={{ fontSize: '13px', color: '#6c757d' }}>Approve totals and forward to manager for payment</div>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/milk/recorded')}>Open</button></div>
            </div>
            {/* Suggestions & Complaints */}
            <div className="card">
              <div className="card-top">
                <div className="card-icon">💬</div>
                <h3>Suggestions & Complaints</h3>
                <div style={{ fontSize: '13px', color: '#6c757d' }}>Make a complaint or suggestion</div>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => setShowSuggestionForm(v => !v)}>{showSuggestionForm ? 'Hide Form' : 'Open'}</button></div>
            </div>
            {showSuggestionForm && (
              <div style={{ marginTop: '1rem' }}>
                <SuggestionForm />
              </div>
            )}
            {/* Reports */}
            <div className="card">
              <div className="card-top">
                <div className="card-icon">📊</div>
                <h3>Milk Reports</h3>
                <div style={{ fontSize: '13px', color: '#6c757d' }}>Generate milk data reports only</div>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/reports?type=milk')}>Open</button></div>
            </div>
            {/* Farmers List */}
            <div className="card">
              <div className="card-top">
                <div className="card-icon">🧑‍🌾</div>
                <h3>Farmers List</h3>
                <div style={{ fontSize: '13px', color: '#6c757d' }}>View farmers assigned to this shop</div>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/farmers')}>Open</button></div>
            </div>
            {/* Change Password */}
            <div className="card">
              <div className="card-top">
                <div className="card-icon">🔒</div>
                <h3>Change Password</h3>
              </div>
              <div className="card-actions">
                <button className="primary-btn" onClick={() => setShowChangePassword(v => !v)}>
                  {showChangePassword ? 'Hide Form' : 'Change Password'}
                </button>
              </div>
            </div>
            {showChangePassword && (
              <div style={{ marginTop: '1rem' }}>
                <ChangePasswordForm />
              </div>
            )}
          </React.Fragment>
        )}
        {/* Manager Interface */}
        {user && user.role === 'manager' && (
          <React.Fragment>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">✍️</div>
                <h3>Record Milk</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/milk/record')}>Record</button></div>
            </div>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">💰</div>
                <h3>Manage Payments</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/payments')}>Manage</button></div>
            </div>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">🧑‍🤝‍🧑</div>
                <h3>Manage Farmers</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/farmers')}>Manage</button></div>
            </div>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">✉️</div>
                <h3>Suggestions / Complaints</h3>
              </div>
              <div style={{ padding: '0 12px 12px' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{pendingSuggestions === null ? '…' : pendingSuggestions}</div>
                <div style={{ color: '#6c757d', marginTop: 6 }}>Pending items</div>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/admin/suggestions')}>Open</button></div>
            </div>
          </React.Fragment>
        )}
      </div>
    </div>
  );
}