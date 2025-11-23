import React, { useEffect, useState, useContext } from 'react';
import api from '../api';
import './payments.css';
import './error-styles.css';
import AuthContext from '../context/AuthContext';
import PaymentGenerationModal from '../components/PaymentGenerationModal';

// Constants
const PAYMENT_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  CONFIRMED: 'confirmed',
  REJECTED: 'rejected'
};

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedPayments, setSelectedPayments] = useState(new Set());
  const auth = useContext(AuthContext);
  
  const isFarmer = auth.user?.role === 'farmer';
  const isShopkeeper = auth.user?.role === 'shopkeeper';
  const isManager = auth.user?.role === 'manager';

  // Shopkeeper notifications state (derived from payments)
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!auth.isAuthenticated || !auth.token || !auth.user?.role) {
        throw new Error('Authentication required');
      }
      
      // If the user is a farmer, ensure they have a farmer profile
      if (isFarmer) {
        try {
          await api.get('/farmers/me');
        } catch (err) {
          // If farmer profile not found, show a helpful message
          if (err.status === 404 || (err.body && err.body.message && err.body.message.includes('Farmer profile not found'))) {
            throw new Error('No farmer profile found for your account. Please ask your manager to register your farmer profile.');
          }
          throw err;
        }
      }
      
      const response = await api.get('/payments');
      
      if (!response?.success || !Array.isArray(response?.data)) {
        throw new Error('Invalid API response');
      }
      
      const validPayments = response.data.filter(payment => 
        payment && 
        payment._id && 
        payment.farmerId && 
        // support older/newer backend fields
        (typeof payment.amount === 'number' || typeof payment.totalAmount === 'number')
      );
      
      setPayments(validPayments);

      // If shopkeeper, compute notifications for manager-confirmed mpesa/bank payments
      if (auth.user?.role === 'shopkeeper') {
        const notifs = (validPayments || []).filter(p => {
          const method = (p.paymentMethod || p.method || '').toLowerCase();
          return p.managerNotified && !p.managerAcknowledged && p.status === PAYMENT_STATUS.CONFIRMED && (method === 'mpesa' || method === 'bank');
        });
        setNotifications(notifs);
      }
    } catch (err) {
      const errorMessage = err.message === 'Failed to fetch' 
        ? 'Unable to connect to the server. Please check your internet connection.'
        : err.message || 'An unexpected error occurred';
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePayment = async (farmerId, periodStart, periodEnd) => {
    try {
      setLoading(true);
      await api.post('/payments/generate', {
        farmerId,
        periodStart,
        periodEnd
      });
      await loadPayments();
    } catch (err) {
      setError(err.message || 'Failed to generate payment');
    } finally {
      setLoading(false);
    }
  };

  const handleInitiatePayment = async (paymentId, method, transactionReference) => {
    try {
      setLoading(true);
      await api.post(`/payments/${paymentId}/initiate`, {
        method,
        transactionReference
      });
      await loadPayments();
    } catch (err) {
      setError(err.message || 'Failed to initiate payment');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPayment = async (payment) => {
    try {
      setLoading(true);

      let body = undefined;
      // If payment method is mpesa or bank and no transaction reference exists,
      // prompt the farmer to enter one (manager may have omitted it).
      if ((payment.method === 'mpesa' || payment.method === 'bank') && !payment.transactionReference) {
        const ref = window.prompt('Enter transaction reference provided for this payment (required for MPESA/Bank):');
        if (!ref) {
          setError('Transaction reference is required to confirm this payment');
          return;
        }
        body = { transactionReference: ref };
      }

      await api.post(`/payments/${payment._id}/confirm`, body);
      await loadPayments();
    } catch (err) {
      setError(err.body?.message || err.message || 'Failed to confirm payment');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatAmount = (amount) => {
    return amount.toLocaleString('en-US', {
      style: 'currency',
      currency: 'KES'
    });
  };

  const formatStatus = (status) => {
    if (!status && status !== 0) return '-';
    const s = String(status || '');
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  // Handler for selecting/deselecting payments
  const handleSelectPayment = (paymentId) => {
    const newSelected = new Set(selectedPayments);
    if (newSelected.has(paymentId)) {
      newSelected.delete(paymentId);
    } else {
      newSelected.add(paymentId);
    }
    setSelectedPayments(newSelected);
  };

  // Handler for selecting all visible payments
  const handleSelectAllPayments = () => {
    if (selectedPayments.size === payments.length) {
      setSelectedPayments(new Set());
    } else {
      setSelectedPayments(new Set(payments.map(p => p._id)));
    }
  };

  // Get selected payments data
  const getSelectedPaymentsSummary = () => {
    return payments.filter(p => selectedPayments.has(p._id));
  };

  // Aggregates used by farmer/manager/admin notecards
  const totalDue = (payments || []).filter(p => p.status !== PAYMENT_STATUS.CONFIRMED).reduce((s,p) => s + (p.totalAmount || p.amount || 0), 0);
  const awaitingAdminSum = (payments || []).filter(p => p.status === PAYMENT_STATUS.APPROVED && ['mpesa','bank'].includes(((p.paymentMethod || p.method) || '').toString().toLowerCase())).reduce((s,p) => s + (p.totalAmount || p.amount || 0), 0);
  const totalPaid = (payments || []).filter(p => p.status === PAYMENT_STATUS.CONFIRMED).reduce((s,p) => s + (p.totalAmount || p.amount || 0), 0);
  const farmersOwed = new Set((payments || []).filter(p => p.status !== PAYMENT_STATUS.CONFIRMED).map(p => p.farmerId?._id || p.farmerId)).size;

  if (loading) {
    return (
      <div className="page">
        <div className="loading">Loading payments...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="error-container">
          <div className="error-message">
            <h3>Error Loading Payments</h3>
            <p>{error}</p>
            <button 
              className="primary-btn"
              onClick={() => {
                setError(null);
                loadPayments();
              }}
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h2>{isFarmer ? 'My Payments' : 'Payments Management'}</h2>

      {/* Manager notification banner for admin-confirmed mpesa/bank transfers */}
      {isManager && notifications.length > 0 && (
        <div className="notification-banner">
          <strong>{notifications.length}</strong> payment(s) have been processed by the admin for bank/MPESA transfers.
          <div className="notification-actions">
            <button
              className="secondary-btn"
              onClick={async () => {
                // Dismiss all notifications
                try {
                  await Promise.all(notifications.map(n => api.post(`/payments/${n._id}/manager-ack`)));
                  await loadPayments();
                } catch (err) {
                  console.error('Failed to acknowledge notifications', err);
                  alert('Failed to dismiss notifications');
                }
              }}
            >
              Dismiss All
            </button>
          </div>
          <div className="notification-list">
            {notifications.slice(0,5).map(n => (
              <div key={n._id} className="notification-item">
                <div>
                  {n.farmerId.firstName} {n.farmerId.lastName} — {formatAmount(n.totalAmount || n.amount)} — {(n.paymentMethod || n.method).toUpperCase()}
                </div>
                <div>
                  <button className="link" onClick={async () => { try { await api.post(`/payments/${n._id}/manager-ack`); await loadPayments(); } catch (e) { console.error(e); alert('Failed to dismiss'); } }}>Dismiss</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {isFarmer ? (
        <div className="farmer-payments">
          {/* Notecard: totals and approval summary for farmers */}
          <div className="payment-notecard">
            <div className="notecard-row">
              <div className="notecard-label">Total Due</div>
              <div className="notecard-value">{formatAmount((payments || []).filter(p => p.status !== PAYMENT_STATUS.CONFIRMED).reduce((s,p) => s + (p.totalAmount || p.amount || 0), 0))}</div>
            </div>
            <div className="notecard-row">
              <div className="notecard-label">Next Expected</div>
              <div className="notecard-value">{(() => {
                const next = (payments || []).find(p => p.status === PAYMENT_STATUS.PENDING) || (payments || [])[0];
                return next ? formatAmount(next.totalAmount || next.amount || 0) : '-';
              })()}</div>
            </div>
            <div className="notecard-row">
              <div className="notecard-label">Approval Status</div>
              <div className="notecard-value">{(() => {
                if ((payments || []).some(p => p.status === PAYMENT_STATUS.APPROVED)) return 'Some approved (awaiting transfer)';
                if ((payments || []).some(p => p.status === PAYMENT_STATUS.PENDING)) return 'Pending';
                return 'All paid';
              })()}</div>
            </div>
          </div>
          <div className="payment-summary">
            <div className="summary-card">
              <h4>Pending Payments</h4>
              <p className="count">
                {payments.filter(p => p.status === PAYMENT_STATUS.PENDING).length}
              </p>
            </div>
            <div className="summary-card">
              <h4>Ready for Collection</h4>
              <p className="count">
                {payments.filter(p => p.status === PAYMENT_STATUS.APPROVED).length}
              </p>
            </div>
            <div className="summary-card">
              <h4>Collected</h4>
              <p className="count">
                {payments.filter(p => p.status === PAYMENT_STATUS.CONFIRMED).length}
              </p>
            </div>
          </div>

          <div className="payment-list">
            <h3>Your Payments</h3>
            {payments.length === 0 ? (
              <p>No payments found.</p>
            ) : (
              <table className="payments-table">
                <thead>
                  <tr>
                      <th>Period</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Reference</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                  {payments.map(payment => (
                    <tr key={payment._id} className={`payment-row ${payment.status}`}>
                      <td>{formatDate(payment.periodStart)} - {formatDate(payment.periodEnd)}</td>
                      <td>{formatAmount(payment.amount || payment.totalAmount)}</td>
                      <td>{(payment.paymentMethod || payment.method) ? (payment.paymentMethod || payment.method).toUpperCase() : '-'}</td>
                      <td>{payment.transactionReference || ((payment.paymentMethod || payment.method) === 'cash' ? 'Cash' : '-')}</td>
                        <td>
                          <span className={`status-badge ${payment.status}`}>
                            {formatStatus(payment.status)}
                          </span>
                        </td>
                        <td>
                          {payment.status === PAYMENT_STATUS.APPROVED && (
                            <button
                              className="action-btn confirm"
                              onClick={() => handleConfirmPayment(payment)}
                            >
                              Confirm Receipt
                            </button>
                          )}
                          {payment.status === PAYMENT_STATUS.CONFIRMED && (
                            <div className="text-small text-muted">Received via {(payment.paymentMethod || payment.method) ? (payment.paymentMethod || payment.method).toUpperCase() : 'N/A'}</div>
                          )}
                        </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (isManager) ? (
        <div className="manager-payments">
          {/* Manager aggregate notecard */}
          <div className="manager-notecard">
            <div className="notecard-row">
              <div className="notecard-label">Total Due (shop)</div>
              <div className="notecard-value">{formatAmount(totalDue)}</div>
            </div>
            <div className="notecard-row">
              <div className="notecard-label">Awaiting Admin (MPESA/Bank)</div>
              <div className="notecard-value">{formatAmount(awaitingAdminSum)}</div>
            </div>
            <div className="notecard-row">
              <div className="notecard-label">Total Paid</div>
              <div className="notecard-value">{formatAmount(totalPaid)}</div>
            </div>
            <div className="notecard-row">
              <div className="notecard-label">Farmers Owed</div>
              <div className="notecard-value">{farmersOwed}</div>
            </div>
          </div>

          {/* Selected farmers summary */}
          {selectedPayments.size > 0 && (
            <div className="selected-summary">
              <h3>Ready for Payment ({selectedPayments.size} selected)</h3>
              <div className="selected-total">
                Total Amount: {formatAmount(
                  getSelectedPaymentsSummary().reduce((sum, p) => sum + (p.totalAmount || p.amount || 0), 0)
                )}
              </div>
            </div>
          )}

          <button 
            className="primary-btn generate-btn"
            onClick={() => setShowGenerateModal(true)}
          >
            Generate Payment
          </button>
          
          {showGenerateModal && (
            <PaymentGenerationModal
              onClose={() => setShowGenerateModal(false)}
              onGenerate={async (farmerId, start, end) => {
                try {
                  await handleGeneratePayment(farmerId, start, end);
                  setShowGenerateModal(false);
                } catch (err) {
                  console.error('Failed to generate payment:', err);
                }
              }}
            />
          )}

          <div className="payment-list">
            <div className="farmer-payment-list">
              <div className="farmer-list-header">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={selectedPayments.size === payments.length && payments.length > 0}
                    onChange={handleSelectAllPayments}
                    disabled={payments.length === 0}
                  />
                  <span>Farmer Name</span>
                </label>
                <div className="farmer-amount">Total Amount</div>
                <div className="farmer-method">Payment Method</div>
                <div className="farmer-account">Account/Phone</div>
                <div className="farmer-status">Status</div>
                <div className="farmer-actions">Actions</div>
              </div>

              {payments.map(payment => (
                <div key={payment._id} className={`farmer-payment-row ${payment.status}`}>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={selectedPayments.has(payment._id)}
                      onChange={() => handleSelectPayment(payment._id)}
                    />
                    <span className="farmer-name">
                      {payment.farmerId.firstName} {payment.farmerId.lastName}
                    </span>
                  </label>
                  <div className="farmer-amount">
                    {formatAmount(payment.totalAmount || payment.amount)}
                  </div>
                  <div className="farmer-method">
                    {(payment.paymentMethod || payment.method) ? (payment.paymentMethod || payment.method).toUpperCase() : '-'}
                  </div>
                  <div className="farmer-account">
                    {payment.accountNumber || payment.phoneNumber || '-'}
                  </div>
                  <div className="farmer-status">
                    <span className={`status-badge ${payment.status}`}>
                      {formatStatus(payment.status)}
                    </span>
                  </div>
                  <div className="farmer-actions">
                    {/* Manager actions */}
                    {isManager && payment.status === PAYMENT_STATUS.PENDING && (
                      <button
                        className="action-btn approve"
                        onClick={async () => {
                          const method = window.prompt('Enter payment method (cash/mpesa/bank):');
                          if (!method) return;
                          const chosen = method.toLowerCase();
                          if (!['cash','mpesa','bank'].includes(chosen)) {
                            alert('Invalid method');
                            return;
                          }
                          try {
                            await api.post(`/payments/${payment._id}/approve`, { method: chosen });
                            await loadPayments();
                          } catch (err) {
                            console.error(err);
                            alert('Failed to approve payment');
                          }
                        }}
                      >
                        Approve
                      </button>
                    )}

                    {/* Manager confirm cash payments */}
                    {isManager && payment.status === PAYMENT_STATUS.APPROVED && (payment.paymentMethod === 'cash' || payment.method === 'cash') && (
                      <button
                        className="action-btn confirm"
                        onClick={async () => {
                          if (!window.confirm('Confirm you have paid this farmer in cash?')) return;
                          try {
                            await api.post(`/payments/${payment._id}/manager-confirm`);
                            await loadPayments();
                          } catch (err) {
                            console.error(err);
                            alert('Failed to confirm cash payment');
                          }
                        }}
                      >
                        Confirm Cash
                      </button>
                    )}

                    {/* Manager actions */}
                    {isManager && payment.status === PAYMENT_STATUS.APPROVED && (payment.paymentMethod === 'mpesa' || payment.paymentMethod === 'bank' || payment.method === 'mpesa' || payment.method === 'bank') && (
                      <button
                        className="action-btn initiate"
                        onClick={async () => {
                          const tx = window.prompt('Enter transaction reference for this transfer:');
                          if (!tx) return alert('Transaction reference required');
                          try {
                            await handleInitiatePayment(payment._id, (payment.paymentMethod || payment.method), tx);
                          } catch (err) {
                            console.error(err);
                            alert('Failed to initiate transfer');
                          }
                        }}
                      >
                        Initiate Transfer
                      </button>
                    )}

                    {/* Common info for manager/admin when waiting */}
                    {((isManager && payment.status === PAYMENT_STATUS.PENDING) || (isManager && payment.status === PAYMENT_STATUS.APPROVED && payment.paymentMethod && payment.paymentMethod !== 'cash' )) && (
                      <div className="text-small text-muted">{isManager ? 'Awaiting admin' : ''}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}