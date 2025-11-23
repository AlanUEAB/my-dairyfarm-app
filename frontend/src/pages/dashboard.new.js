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
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/milk/my-records')}>View</button></div>
            </div>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">💰</div>
                <h3>My Payments</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/payments/my')}>View</button></div>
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
            <div className="card">
              <div className="card-top">
                <div className="card-icon">✍️</div>
                <h3>Record Milk</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/milk/record')}>Record</button></div>
            </div>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">➕</div>
                <h3>Register Farmer</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/farmers/register')}>Register</button></div>
            </div>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">📊</div>
                <h3>Milk Reports</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/reports?type=milk')}>Open</button></div>
            </div>
            <div className="card">
              <div className="card-top">
                <div className="card-icon">💰</div>
                <h3>Payment Reports</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/reports?type=payments')}>Open</button></div>
            </div>
          </React.Fragment>
        )}
        {/* Manager Interface */}
        {user && user.role === 'manager' && (
          <React.Fragment>
            {/* Payment Management Summary Card */}
                        {/* Farmers Ready for Payment - Compact View */}
                        <div className="card payment-compact-view" style={{ marginTop: 24 }}>
                          <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 8 }}>Farmers Ready for Payment</h3>
                          <div style={{ fontSize: '0.95rem', color: '#495057', marginBottom: 8 }}>
                            Select farmers to process their payments from approved milk records
                          </div>
                          <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                            <select style={{ padding: '4px 8px', borderRadius: 6 }}>
                              <option>All Shops</option>
                              {/* TODO: Populate with shop list dynamically */}
                            </select>
                            <input type="date" style={{ padding: '4px 8px', borderRadius: 6 }} />
                            <input type="date" style={{ padding: '4px 8px', borderRadius: 6 }} />
                            <button className="primary-btn" style={{ padding: '4px 16px' }}>Refresh</button>
                          </div>
                          <div style={{ marginBottom: 8, fontSize: '0.95rem', color: '#495057' }}>
                            <button className="primary-btn" disabled style={{ marginRight: 8 }}>Process 0 Farmers</button>
                            <span style={{ color: 'green', fontWeight: 600, fontSize: '1.1rem' }}>✓</span>
                          </div>
                          <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
                              <thead>
                                <tr style={{ background: '#f8f9fa' }}>
                                  <th style={{ padding: '8px', borderBottom: '1px solid #dee2e6' }}>Farmer Name</th>
                                  <th style={{ padding: '8px', borderBottom: '1px solid #dee2e6' }}>Total Amount</th>
                                  <th style={{ padding: '8px', borderBottom: '1px solid #dee2e6' }}>Payment Method</th>
                                  <th style={{ padding: '8px', borderBottom: '1px solid #dee2e6' }}>Account / Phone</th>
                                  <th style={{ padding: '8px', borderBottom: '1px solid #dee2e6' }}>Action</th>
                                </tr>
                              </thead>
                              <tbody>
                                {/* TODO: Map over farmers ready for payment */}
                                <tr>
                                  <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: '#6c757d' }}>
                                    <span role="img" aria-label="clipboard">📋</span><br />
                                    No farmers ready for payment<br />
                                    <span style={{ fontSize: '0.95rem' }}>Approved milk records from shopkeepers will appear here</span>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
            <div className="card payment-summary-card">
              <div className="card-top">
                <div className="card-icon">💰</div>
                <h3>Payment Management</h3>
              </div>
              <div className="payment-stats" style={{ margin: '16px 0' }}>
                <div style={{ fontSize: '1.2rem', marginBottom: 8 }}>
                  <span role="img" aria-label="balance">💰</span> <b>Available Balance:</b> $10,000
                </div>
                <div style={{ fontSize: '1.2rem', marginBottom: 8 }}>
                  <span role="img" aria-label="to-pay">📋</span> <b>Total to Pay Farmers:</b> $2,500
                </div>
                <div style={{ fontSize: '1.2rem', marginBottom: 8 }}>
                  <span role="img" aria-label="safe">✅</span> <b>Safe to Spend:</b> $7,500
                </div>
              </div>
              <div className="payment-explanation" style={{ fontSize: '1rem', color: '#495057', marginBottom: 12 }}>
                <div><b>How Payment is Calculated:</b></div>
                <div style={{ margin: '4px 0 8px 0' }}>
                  <code>Milk Liters × Fixed Price = Farmer's Payment</code>
                </div>
                <div><b>How Money is Sent:</b></div>
                <ul style={{ margin: '4px 0 8px 16px', paddingLeft: 0 }}>
                  <li><b>MPesa/Bank:</b> Sent automatically to the farmer's registered number/account. Deducted from Available Balance.</li>
                  <li><b>Cash:</b> Shopkeeper receives cash to pay farmers. Also deducted from Available Balance.</li>
                </ul>
                <div><b>After Payment:</b></div>
                <div style={{ margin: '4px 0 0 0' }}>
                  Dashboard updates instantly to show new balances.
                </div>
              </div>
            </div>
            {/* Other Manager Cards */}
            <div className="card">
              <div className="card-top">
                <div className="card-icon">✍️</div>
                <h3>Record Milk</h3>
              </div>
              <div className="card-actions"><button className="primary-btn" onClick={() => navigate('/milk/record')}>Record</button></div>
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
