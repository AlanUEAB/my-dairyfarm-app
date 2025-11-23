import React, { useState, useEffect, useContext } from 'react';
import { Navigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import api from '../api';
import ShopSelector from '../components/ShopSelector';
import './payment-confirmations.css';

const AdminPayments = () => {
  const { user } = useContext(AuthContext);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedShop, setSelectedShop] = useState('');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: ''
  });

  // Redirect if not admin
  if (!user || user.role !== 'manager') {
    return <Navigate to="/login" replace />;
  }

  // Load payments that need processing
  const loadPayments = async () => {
    try {
      setLoading(true);
      setError(null);
      const queryParams = {
        ...(selectedShop && { shopId: selectedShop }),
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate })
      };
      const response = await api.adminGetPaymentQueue(queryParams);
      setPayments(response.data);
    } catch (err) {
      setError(err.message || 'Error loading payments');
      console.error('Error loading payment queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, [selectedShop, filters.startDate, filters.endDate]);

  const handleShopChange = (shopId) => {
    setSelectedShop(shopId);
  };

  const handleDateFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="admin-payments-container">
      <div className="admin-payments-header">
        <h1>Payment Processing Queue</h1>
        <p>Manage approved payments waiting for MPESA/Bank transfer</p>
      </div>

      <div className="admin-payments-filters">
        <div className="filter-group">
          <ShopSelector 
            value={selectedShop}
            onChange={handleShopChange}
            placeholder="Filter by Shop"
            className="shop-filter"
          />
        </div>
        <div className="filter-group">
          <input
            type="date"
            name="startDate"
            value={filters.startDate}
            onChange={handleDateFilterChange}
            className="date-filter"
          />
          <span>to</span>
          <input
            type="date"
            name="endDate"
            value={filters.endDate}
            onChange={handleDateFilterChange}
            className="date-filter"
          />
        </div>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-spinner">Loading payments...</div>
      ) : (
        <div className="payments-table-container">
          <table className="payments-table">
            <thead>
              <tr>
                <th>Shop</th>
                <th>Farmer</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Period</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan="7" className="no-data">
                    No payments found for processing
                  </td>
                </tr>
              ) : (
                payments.map(payment => (
                  <tr key={payment._id}>
                    <td>{payment.shopId?.name || 'N/A'}</td>
                    <td>
                      {payment.farmerId ? (
                        <>
                          <div>{payment.farmerId.firstName} {payment.farmerId.lastName}</div>
                          <small>{payment.farmerId.phoneNumber}</small>
                        </>
                      ) : 'N/A'}
                    </td>
                    <td className="amount">
                      KES {payment.totalAmount.toLocaleString()}
                    </td>
                    <td>{payment.paymentMethod.toUpperCase()}</td>
                    <td>
                      {new Date(payment.periodStart).toLocaleDateString()} - 
                      {new Date(payment.periodEnd).toLocaleDateString()}
                    </td>
                    <td>
                      <span className={`status-badge ${payment.status}`}>
                        {payment.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="button process-button"
                        onClick={() => {/* TODO: Handle payment processing */}}
                      >
                        Process Payment
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminPayments;