import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api';
import ConfirmModal from '../../components/ConfirmModal';
import './admin-payment-management.css';

export default function PaymentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    loadPayment();
  }, [id]);

  const loadPayment = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/payments/${id}`);
      setPayment(res.data);
      setError(null);
    } catch (err) {
      console.error('Error loading payment:', err);
      setError(err.message || 'Failed to load payment details');
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async () => {
    setConfirmOpen(true);
  };

  const handleConfirmProcess = async () => {
    const reference = window.prompt('Enter transaction reference (e.g., MPESA confirmation code)');
    if (!reference) return;

    try {
      setProcessing(true);
      await api.post(`/payments/${id}/initiate`, { 
        method: payment.paymentMethod,
        transactionReference: reference
      });
      alert('Payment processed successfully');
      navigate('/admin/payments/queue');
    } catch (err) {
      console.error('Error processing payment:', err);
      alert(err?.response?.data?.message || err.message || 'Failed to process payment');
    } finally {
      setProcessing(false);
      setConfirmOpen(false);
    }
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString();
    } catch (e) {
      return '';
    }
  };

  if (loading) {
    return <div className="loading">Loading payment details...</div>;
  }

  if (error) {
    return (
      <div className="error-container">
        <h3>Error</h3>
        <p>{error}</p>
        <button onClick={loadPayment}>Retry</button>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="error-container">
        <h3>Payment Not Found</h3>
        <p>The requested payment could not be found.</p>
        <button onClick={() => navigate('/admin/payments/queue')}>
          Return to Queue
        </button>
      </div>
    );
  }

  return (
    <div className="page payment-detail">
      <div className="page-header">
        <h2>Payment Details</h2>
        <div className="actions">
          <button 
            onClick={() => navigate('/admin/payments/queue')}
            className="action-btn history"
          >
            Back to Queue
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-card payment-info">
          <h3>Payment Information</h3>
          <div className="info-grid">
            <div className="info-item">
              <label>Payment ID</label>
              <span>{payment._id}</span>
            </div>
            <div className="info-item">
              <label>Status</label>
              <span className={`status-badge ${payment.status.toLowerCase()}`}>
                {payment.status}
              </span>
            </div>
            <div className="info-item">
              <label>Amount</label>
              <span className="amount">
                KSH {payment.totalAmount?.toFixed(2)}
              </span>
            </div>
            <div className="info-item">
              <label>Payment Method</label>
              <span className={`method ${payment.paymentMethod?.toLowerCase()}`}>
                {payment.paymentMethod}
              </span>
            </div>
            <div className="info-item">
              <label>Period</label>
              <span>
                {formatDate(payment.periodStart)} - {formatDate(payment.periodEnd)}
              </span>
            </div>
          </div>
        </div>

        <div className="detail-card farmer-info">
          <h3>Farmer Information</h3>
          <div className="info-grid">
            <div className="info-item">
              <label>Name</label>
              <span>
                {payment.farmerId?.firstName} {payment.farmerId?.lastName}
              </span>
            </div>
            <div className="info-item">
              <label>Phone</label>
              <span>{payment.farmerId?.phoneNumber}</span>
            </div>
            <div className="info-item">
              <label>Email</label>
              <span>{payment.farmerId?.email || 'Not provided'}</span>
            </div>
          </div>
        </div>

        <div className="detail-card milk-info">
          <h3>Milk Records</h3>
          <div className="info-grid">
            <div className="info-item">
              <label>Total Liters</label>
              <span>{payment.totalLiters?.toFixed(1)} L</span>
            </div>
            <div className="info-item">
              <label>Rate per Liter</label>
              <span>KSH {payment.ratePerLiter?.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {payment.status === 'approved' && (
          <div className="detail-card actions-card">
            <h3>Actions</h3>
            <button
              onClick={handleProcess}
              disabled={processing}
              className="process-btn full-width"
            >
              {processing ? 'Processing...' : 'Process Payment'}
            </button>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Process Payment"
        description={`You are about to process payment of KSH ${payment?.totalAmount?.toFixed(2)} for ${payment?.farmerId?.firstName} ${payment?.farmerId?.lastName}. This action cannot be undone.`}
        confirmLabel="Process"
        cancelLabel="Cancel"
        onConfirm={handleConfirmProcess}
        onCancel={() => setConfirmOpen(false)}
        loading={processing}
      />
    </div>
  );
}