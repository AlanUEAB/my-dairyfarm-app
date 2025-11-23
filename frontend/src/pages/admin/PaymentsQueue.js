import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import PaymentReferenceModal from '../../components/PaymentReferenceModal';
import './admin-payment-management.css';

// PaymentsQueue shows approved MPESA/Bank payments waiting for processing
export default function PaymentsQueue() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [compact, setCompact] = useState(false);
  const [filters, setFilters] = useState({
    shopId: '',
    startDate: '',
    endDate: ''
  });
  const [modalState, setModalState] = useState({
    isOpen: false,
    paymentId: null,
    paymentMethod: '',
    defaultReference: '',
    action: null
  });
  const [shops, setShops] = useState([]);

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (payments.length > 0) {
      if (selectAll) {
        setSelected(new Set(payments.map(p => p._id)));
      } else {
        setSelected(new Set());
      }
    }
  }, [selectAll, payments]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [paymentsRes, shopsRes] = await Promise.all([
        api.adminGetPaymentQueue(filters),
        api.adminGetShops()
      ]);
      
      setPayments(paymentsRes.data || []);
      setShops(shopsRes.data || []);
    } catch (error) {
      console.error('Error loading payment queue:', error);
      alert(error.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Mark a single payment as initiated (admin notifies bank / records transaction)
  const handleInitiatePayment = async (paymentId) => {
    const payment = payments.find(p => p._id === paymentId);
    if (!payment) return;

    setModalState({
      isOpen: true,
      paymentId,
      paymentMethod: payment.paymentMethod || 'mpesa',
      defaultReference: '',
      action: 'initiate'
    });
  };

  // Confirm payment after bank notifies admin that funds were transferred to farmer
  const handleConfirmPayment = async (paymentId) => {
    const payment = payments.find(p => p._id === paymentId);
    if (!payment) return;

    setModalState({
      isOpen: true,
      paymentId,
      paymentMethod: payment.paymentMethod,
      defaultReference: payment.transactionReference || '',
      action: 'confirm'
    });
  };

  // Handle modal submission
  const handleModalSubmit = async (reference) => {
    const { paymentId, action, paymentMethod } = modalState;
    
    try {
      setProcessing(true);
      if (action === 'initiate') {
        // use adminInitiatePayment helper
        await api.adminInitiatePayment(paymentId, { method: paymentMethod, transactionReference: reference });
        // update status to initiated on the backend if endpoint doesn't do that
        await api.adminUpdatePaymentStatus(paymentId, 'initiated', { transactionReference: reference, method: paymentMethod });
        alert('Payment initiation recorded. Await bank confirmation.');
      } else {
        // mark payment as paid on backend
        await api.adminUpdatePaymentStatus(paymentId, 'paid', { transactionReference: reference });
        alert('Payment confirmed and marked as paid. Manager will be notified.');
      }
      await loadData();
    } catch (err) {
      console.error(`Error ${action}ing payment:`, err);
      alert(err?.response?.data?.message || err?.message || `Failed to ${action} payment`);
    } finally {
      setProcessing(false);
      setModalState(prev => ({ ...prev, isOpen: false }));
    }
  };

  const handleBulkPayments = () => {
    navigate('/admin/payments/bulk');
  };

  const handleViewHistory = () => {
    navigate('/admin/payments/history');
  };

  const handleRefresh = () => loadData();

  const toggleSelectAll = () => {
    setSelectAll(!selectAll);
  };

  const toggleSelect = (paymentId) => {
    const newSelected = new Set(selected);
    if (newSelected.has(paymentId)) {
      newSelected.delete(paymentId);
    } else {
      newSelected.add(paymentId);
    }
    setSelected(newSelected);
    setSelectAll(newSelected.size === payments.length);
  };

  const handlePaymentAction = async (paymentId, action) => {
    const payment = payments.find(p => p._id === paymentId);
    if (!payment) return;

    if (action === 'initiate') {
      setModalState({
        isOpen: true,
        paymentId,
        paymentMethod: payment.paymentMethod,
        defaultReference: payment.transactionReference || '',
        action: 'initiate'
      });
    }
  };

  const processBulkPayments = async () => {
    if (selected.size === 0) return;

    const reference = window.prompt('Enter transaction reference for bulk payments');
    if (reference === null) return;

    try {
      setProcessing(true);
      const selectedPayments = payments.filter(p => selected.has(p._id));
      await Promise.all(selectedPayments.map(payment => 
        api.post(`/payments/${payment._id}/initiate`, {
          method: payment.paymentMethod,
          transactionReference: reference
        })
      ));
      setSelected(new Set());
      setSelectAll(false);
      await loadData();
      alert('Bulk payments processed successfully');
    } catch (err) {
      console.error('Error processing bulk payments:', err);
      alert(err?.response?.data?.message || err?.message || 'Failed to process bulk payments');
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString();
    } catch (e) {
      return '';
    }
  };

  const formatCurrency = (amount) => `KSH ${Number(amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const getSelectedPaymentsSummary = () => {
    return payments.filter(p => selected.has(p._id));
  };

  return (
    <div className="page payment-queue">
      <div className="page-header">
        <h2>Farmers Ready for Payment</h2>
        <div className="header-subtitle">Select farmers to process their payments from approved milk records</div>
      </div>

      {/* Selected farmers summary */}
      {selected.size > 0 && (
        <div className="selected-summary">
          <h3>Selected Farmers: {selected.size}</h3>
          <div className="selected-total">
            <strong>Total Amount to Pay:</strong> {formatCurrency(
              getSelectedPaymentsSummary().reduce((sum, p) => sum + (p.totalAmount || 0), 0)
            )}
          </div>
        </div>
      )}

      <div className="filters">
        <div className="filter-top">
          <label className="select-all-label">
            <input
              type="checkbox"
              checked={selectAll}
              onChange={toggleSelectAll}
              disabled={payments.length === 0 || processing}
            />
            <span>Select all farmers</span>
          </label>
          <button 
            className="btn btn-secondary"
            onClick={() => setCompact(c => !c)}
            disabled={processing}
          >
            {compact ? 'Show All Details' : 'Compact View'}
          </button>
        </div>
        
        <div className="filter-controls">
          <select 
            name="shopId" 
            value={filters.shopId} 
            onChange={handleFilterChange}
            className="filter-select"
            disabled={processing}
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
            disabled={processing}
          />

          <input
            type="date"
            name="endDate"
            value={filters.endDate}
            onChange={handleFilterChange}
            className="filter-date"
            disabled={processing}
          />

          <button
            onClick={handleRefresh}
            disabled={loading || processing}
            className="refresh-btn"
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        <div className="action-controls">
          <button
            onClick={processBulkPayments}
            disabled={selected.size === 0 || processing}
            className="process-selected-btn"
          >
            {processing ? 'Processing...' : `Process ${selected.size} Farmer${selected.size !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>

      <PaymentReferenceModal 
        isOpen={modalState.isOpen}
        onClose={() => setModalState(prev => ({ ...prev, isOpen: false }))}
        onSubmit={handleModalSubmit}
        paymentMethod={modalState.paymentMethod}
        defaultReference={modalState.defaultReference}
        title={modalState.action === 'initiate' ? 'Enter Payment Reference' : 'Confirm Payment Reference'}
      />

      {/* Farmer Payment List */}
      <div className="farmer-payment-list">
        <div className="farmer-list-header">
          <div className="col-checkbox">✓</div>
          <div className="col-name">Farmer Name</div>
          <div className="col-amount">Total Amount</div>
          <div className="col-method">Payment Method</div>
          <div className="col-account">Account / Phone</div>
          <div className="col-actions">Action</div>
        </div>

        {loading && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading farmers...</p>
          </div>
        )}

        {!loading && payments.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>No farmers ready for payment</p>
            <small>Approved milk records from shopkeepers will appear here</small>
          </div>
        )}

        {!loading && payments.length > 0 && payments.map((payment) => {
          const shop = shops.find(s => s._id === payment.shopId);
          const farmerName = `${payment.farmerId?.firstName || ''} ${payment.farmerId?.lastName || ''}`.trim();
          const farmerPhone = payment.farmerId?.telephone || payment.farmerPhone || 'N/A';
          const farmerAccount = payment.farmerId?.bankAccount || payment.farmerBankAccount || 'N/A';
          const contactInfo = payment.paymentMethod?.toLowerCase() === 'mpesa' 
            ? `📱 ${farmerPhone}`
            : payment.paymentMethod?.toLowerCase() === 'bank'
            ? `🏦 ${farmerAccount}`
            : farmerPhone;

          return (
            <div key={payment._id} className="farmer-payment-row">
              <div className="col-checkbox">
                <input
                  type="checkbox"
                  checked={selected.has(payment._id)}
                  onChange={() => toggleSelect(payment._id)}
                  disabled={processing}
                  className="farmer-checkbox"
                />
              </div>
              
              <div className="col-name">
                <strong>{farmerName}</strong>
                <small className="shop-info">{shop?.name}</small>
              </div>
              
              <div className="col-amount">
                <span className="amount-value">
                  {formatCurrency(payment.totalAmount)}
                </span>
              </div>
              
              <div className="col-method">
                <span className={`method-badge ${payment.paymentMethod?.toLowerCase() || 'unknown'}`}>
                  {payment.paymentMethod || 'N/A'}
                </span>
              </div>
              
              <div className="col-account">
                <span className="account-info">{contactInfo}</span>
              </div>
              
              <div className="col-actions">
                <button
                  className="action-btn approve"
                  onClick={() => handlePaymentAction(payment._id, 'initiate')}
                  disabled={processing || selected.has(payment._id)}
                  title="Approve and process this payment"
                >
                  Approve
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
