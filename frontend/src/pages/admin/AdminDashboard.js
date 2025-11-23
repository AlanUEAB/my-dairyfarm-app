import React, { useContext, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';
import api from '../../api';
import './admin.css';

const AdminDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Debug log to verify auth context when AdminDashboard renders
  try {
    // eslint-disable-next-line no-console
    console.log('AdminDashboard AuthContext user:', user);
  } catch (e) {
    // ignore
  }

  // Redirect if not admin
  if (!user || user.role !== 'manager') {
    return <Navigate to="/login" replace />;
  }

  const handleDeleteAccount = async () => {
    setDeleteError(null);
    setDeleteLoading(true);
    try {
      // Call backend to delete the current manager's account
      const res = await api.post('/auth/delete-account', {});
      if (res && res.data && res.data.success) {
        // Clear session and redirect to login
        if (logout) logout();
        sessionStorage.clear();
        alert('Your account has been deleted successfully.');
        navigate('/login', { replace: true });
      } else {
        setDeleteError(res?.data?.message || 'Failed to delete account');
      }
    } catch (err) {
      setDeleteError(err.response?.data?.message || err.message || 'Failed to delete account');
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
  };

  const adminFeatures = [
    {
      path: '/admin/unified-registration',
      title: 'User & Shop Registration',
      description: 'Register farmers, shopkeepers & shops in one place',
      color: '#3498db',
      icon: '�'
    },
    {
      path: '/admin/payments',
      title: 'Payment Management',
      description: 'Handle farmer payments and records',
      color: '#e74c3c',
      icon: '💰'
    },
    {
      path: '/admin/users',
      title: 'Manage User Accounts',
      description: 'Suspend, delete, or view active/inactive users (farmers, shopkeepers)',
      color: '#f39c12',
      icon: '👥'
    },
    {
      path: '/admin/reports',
      title: 'Reports',
      description: 'View and generate reports',
      color: '#9b59b6',
      icon: '📊'
    },
    {
      path: '/admin/suggestions',
      title: 'Suggestions & Complaints',
      description: 'View and manage suggestions and complaints from farmers and managers',
      color: '#8e44ad',
      icon: '✉️'
    }
  ];

  return (
    <div className="admin-dashboard">
      <div className="admin-container">
        <div className="admin-header">
          <h1 className="admin-title">Welcome, Manager!</h1>
        </div>

        <div className="feature-grid">
          {adminFeatures.map((feature, index) => (
            <Link 
              key={index}
              to={feature.path}
              className="feature-card"
              style={{ borderColor: feature.color }}
            >
              <div className="feature-icon" style={{ color: feature.color }}>
                {feature.icon}
              </div>
              <div>
                <h3 className="feature-title" style={{ color: feature.color }}>
                  {feature.title}
                </h3>
                <p className="feature-description">
                  {feature.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Account Actions Section */}
      <div style={{ maxWidth: '1200px', margin: '2rem auto', padding: '0 1rem' }}>
        <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <h3 style={{ marginTop: 0, marginBottom: '1rem', color: '#2c3e50' }}>Account Actions</h3>
          <button
            onClick={() => setShowDeleteModal(true)}
            style={{
              padding: '10px 16px',
              backgroundColor: '#dc3545',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500'
            }}
            onMouseOver={e => e.target.style.backgroundColor = '#c82333'}
            onMouseOut={e => e.target.style.backgroundColor = '#dc3545'}
          >
            Delete My Account
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#fff',
            padding: '2rem',
            borderRadius: '8px',
            maxWidth: '400px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.15)'
          }}>
            <h3 style={{ marginTop: 0, marginBottom: '1rem', color: '#2c3e50' }}>Delete Account</h3>
            <p style={{ color: '#555', marginBottom: '1rem', lineHeight: '1.5' }}>
              Are you sure you want to delete your account? This action cannot be undone.
            </p>
            {deleteError && (
              <div style={{
                backgroundColor: '#f8d7da',
                color: '#721c24',
                padding: '0.75rem',
                borderRadius: '4px',
                marginBottom: '1rem',
                fontSize: '14px'
              }}>
                {deleteError}
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={deleteLoading}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#6c757d',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: deleteLoading ? 'not-allowed' : 'pointer',
                  fontSize: '14px'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#dc3545',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: deleteLoading ? 'not-allowed' : 'pointer',
                  fontSize: '14px',
                  opacity: deleteLoading ? 0.6 : 1
                }}
              >
                {deleteLoading ? 'Deleting...' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;