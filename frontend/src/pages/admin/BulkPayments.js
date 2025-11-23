import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import ConfirmModal from '../../components/ConfirmModal';
import './admin-payment-management.css';

export default function BulkPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [filters, setFilters] = useState({
    shopId: '',
    startDate: '',
    endDate: ''
  });
  const [shops, setShops] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const navigate = useNavigate();

  // Load payments and shops
  useEffect(() => {
    const loadData = async () => {
      try {
        const [paymentsRes, shopsRes] = await Promise.all([
          api.adminGetPaymentQueue(filters),
          api.adminGetShops()
        ]);
        
        setPayments(paymentsRes.data || []);
        setShops(shopsRes.data || []);
        setError(null);
      } catch (err) {
        console.error('Error loading payments:', err);
        setError(err.message || 'Failed to load payments');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [filters]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const toggleSelect = (id) => {
    setSelected(prev => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      setSelectAll(false);
      return s;
    });
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelected(new Set());
      setSelectAll(false);
      return;
    }
    const ids = payments.map(p => p._id);
    setSelected(new Set(ids));
    setSelectAll(true);
  };

  const handleProcessBulk = () => {
    if (selected.size === 0) {
      alert('Please select payments to process');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmBulk = async () => {
    const reference = window.prompt('Enter transaction reference to apply to all selected payments');
    if (!reference) return;

    try {
      setProcessing(true);
      const selectedPayments = payments.filter(p => selected.has(p._id));
      await Promise.all(selectedPayments.map(payment => 
        api.post(`/payments/${payment._id}/initiate`, { 
          method: payment.paymentMethod,
          transactionReference: reference 
        })
      ));
      alert(`Successfully processed ${selected.size} payments`);
      setSelected(new Set());
      setSelectAll(false);
      const res = await api.adminGetPaymentQueue(filters);
      setPayments(res.data || []);
    } catch (err) {
      console.error('Error processing payments:', err);
      alert(err.response?.data?.message || err.message || 'Failed to process payments');
    } finally {
      setProcessing(false);
      setConfirmOpen(false);
    }
  };

  const calculateTotal = () => {
    return payments
      .filter(p => selected.has(p._id))
      .reduce((sum, p) => sum + (p.totalAmount || 0), 0);
  };

  if (loading) {
    return <div className="loading">Loading payments...</div>;
  }

  if (error) {
    return (
      <div className="error-container">
        <h3>Error</h3>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="page bulk-payments">
      <div className="page-header">
        <h2>Bulk Payment Processing</h2>
        <div className="actions">
          <button 
            onClick={() => navigate('/admin/payments/queue')}
            className="action-btn history"
          >
            Back to Queue
          </button>
        </div>
      </div>

      <div className="filters">
        <select 
          name="shopId" 
          value={filters.shopId} 
          onChange={handleFilterChange}
          className="filter-select"
        >
          <option value="">All Shops</option>
          {shops.map(shop => (
            <option key={shop._id} value={shop._id}>{shop.name}</option>
          ))}
        </select>

        <input
          type="date"
          name="startDate"
          value={filters.startDate}
          onChange={handleFilterChange}
          className="filter-date"
          placeholder="Start Date"
        />

        <input
          type="date"
          name="endDate"
          value={filters.endDate}
          onChange={handleFilterChange}
          className="filter-date"
          placeholder="End Date"
        />
      </div>

      {payments.length === 0 ? (
        <div className="no-payments">
          <div className="no-data-icon">📋</div>
          <h3>No Payments Available</h3>
          <p>There are no payments matching your filters.</p>
        </div>
      ) : (
        <>
          <div className="bulk-header">
            <div className="selection-info">
              <label className="select-all">
                <input 
                  type="checkbox" 
                  checked={selectAll}
                  onChange={toggleSelectAll}
                /> Select All
              </label>
              <span className="selected-count">
                {selected.size} payments selected
              </span>
              <span className="selected-total">
                Total: KSH {calculateTotal().toFixed(2)}
              </span>
            </div>
            <button
              onClick={handleProcessBulk}
              disabled={selected.size === 0 || processing}
              className="process-btn"
            >
              {processing ? 'Processing...' : `Process ${selected.size} Payments`}
            </button>
          </div>

          <div className="payments-table">
            <table>
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={selectAll}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th>Payment ID</th>
                  <th>Shop</th>
                  <th>Farmer</th>
                  <th>Amount (KSH)</th>
                  <th>Method</th>
                  <th>Period</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(payment => {
                  const shop = shops.find(s => s._id === payment.shopId);
                  return (
                    <tr key={payment._id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selected.has(payment._id)}
                          onChange={() => toggleSelect(payment._id)}
                        />
                      </td>
                      <td>{payment._id}</td>
                      <td>{shop?.name || 'Unknown Shop'}</td>
                      <td>
                        {payment.farmerId?.firstName} {payment.farmerId?.lastName}
                      </td>
                      <td className="amount">
                        {payment.totalAmount.toFixed(2)}
                      </td>
                      <td className="payment-method">
                        <span className={`method ${payment.paymentMethod?.toLowerCase()}`}>
                          {payment.paymentMethod}
                        </span>
                      </td>
                      <td>
                        {new Date(payment.periodStart).toLocaleDateString()} - 
                        {new Date(payment.periodEnd).toLocaleDateString()}
                      </td>
                      <td className="status">
                        <span className={`status-badge ${payment.status.toLowerCase()}`}>
                          {payment.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmModal
        open={confirmOpen}
        title={`Process ${selected.size} Payments`}
        description={`You are about to process ${selected.size} payments totaling KSH ${calculateTotal().toFixed(2)}. This action cannot be undone.`}
        confirmLabel="Process All"
        cancelLabel="Cancel"
        onConfirm={handleConfirmBulk}
        onCancel={() => setConfirmOpen(false)}
        loading={processing}
      />
    </div>
  );
}