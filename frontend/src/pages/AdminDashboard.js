import React, { useContext } from 'react';
import ChangePasswordForm from '../components/ChangePasswordForm';
import { Link, Navigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import '../styles.css';

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  
  // Redirect if not admin
  if (!user || user.role !== 'manager') {
    return <Navigate to="/login" replace />;
  }

  const adminFeatures = [
    { 
      path: '/admin/register-manager',
      title: 'Register Shopkeeper',
      description: 'Add new shopkeepers to the system',
      color: '#3498db',
      return (
        <>
          {user && user.role === 'manager' && <ChangePasswordForm />}
          <div style={{ 
            padding: '2rem',
            backgroundColor: '#f5f6fa',
            minHeight: 'calc(100vh - 64px)'
          }}>
            <div style={{
              maxWidth: '1200px',
              margin: '0 auto'
            }}>
              <div style={{
                backgroundColor: 'white',
                padding: '2rem',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                marginBottom: '2rem'
              }}>
                <div style={{
                  marginBottom: '1.5rem',
                  backgroundColor: '#f8f9fa',
                  padding: '1.5rem',
                  borderRadius: '8px'
                }}>
                  {/* ...existing code... */}
                </div>
              </div>
              {/* ...existing code... */}
            </div>
          </div>
        </>
      );
    { 
      path: '/admin/reports',
      title: 'Reports',
      description: 'View and generate system reports',
      color: '#9b59b6',
      icon: '📊'
    }
  ];

  return (
    <div style={{ 
      padding: '2rem',
      backgroundColor: '#f5f6fa',
      minHeight: 'calc(100vh - 64px)'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto'
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '2rem',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          marginBottom: '2rem'
        }}>
          <div style={{
            marginBottom: '1.5rem',
            backgroundColor: '#f8f9fa',
            padding: '1.5rem',
            borderRadius: '8px'
          }}>
            <h2 style={{
              margin: '0',
              color: '#2c3e50',
              fontSize: '1.5rem',
              fontWeight: '500'
            }}>
              Welcome, {user.username || user.name || 'Admin'}
            </h2>
            <small style={{
              display: 'block',
              fontSize: '1rem',
              color: '#6c757d',
              marginTop: '0.5rem'
            }}>
              System Administrator
            </small>
          </div>
          
          <h1 style={{ 
            margin: '0', 
            color: '#2c3e50',
            fontSize: '2rem',
            fontWeight: 'bold'
          }}>Admin Control Panel</h1>
          <p style={{ 
            margin: '0.5rem 0 0', 
            color: '#7f8c8d',
            fontSize: '1.1rem'
          }}>
            Manage your dairy farm system. Select a feature below to get started.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '1.5rem'
        }}>
          {adminFeatures.map((feature, index) => (
            <Link 
              key={index}
              to={feature.path}
              style={{
                textDecoration: 'none',
                color: 'inherit'
              }}
            >
              <div 
                style={{
                  backgroundColor: 'white',
                  borderRadius: '8px',
                  padding: '1.5rem',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                  border: `2px solid ${feature.color}`,
                  transition: 'all 0.3s ease',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.1)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
                }}
              >
                <div style={{ 
                  fontSize: '2.5rem',
                  color: feature.color
                }}>
                  {feature.icon}
                </div>
                <div>
                  <h3 style={{ 
                    margin: '0',
                    color: feature.color,
                    fontSize: '1.25rem',
                    fontWeight: 'bold'
                  }}>
                    {feature.title}
                  </h3>
                  <p style={{
                    margin: '0.5rem 0 0',
                    color: '#7f8c8d',
                    fontSize: '0.9rem'
                  }}>
                    {feature.description}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;