import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import ConfirmModal from '../../components/ConfirmModal';
import './admin-payment-management.css';

function AdminPaymentManagement() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [compact, setCompact] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmPayload, setConfirmPayload] = useState({});

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await api.adminGetPaymentQueue();
      setPayments(res.data || []);
    } catch (error) {
      console.error('Error fetching payment queue:', error);
      alert(error.response?.data?.message || error.message || 'Failed to fetch payments');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessTransfer = async (payment) => {
    if (processing) return;
    const method = payment.paymentMethod || payment.method || 'mpesa';
    // open confirmation modal which will ask for reference and confirm
    setConfirmPayload({ type: 'single', payment, method });
    setConfirmOpen(true);
  };

  const handleRefresh = () => fetchPayments();

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString();
    } catch (e) {
      return '';
    }
  };

  const formatCurrency = (amount) => `KSH ${Number(amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // selection helpers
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

  const openBulkConfirm = () => {
    if (selected.size === 0) return;
    const selectedPayments = payments.filter(p => selected.has(p._id));
    setConfirmPayload({ type: 'bulk', payments: selectedPayments });
    setConfirmOpen(true);
  };

  const performConfirmedAction = async (payload) => {
    // payload will contain either single (payment, method, reference) or bulk payments with provided reference
    try {
      setProcessing(true);
      if (payload.type === 'single') {
        const { payment, method, reference } = payload;
        await api.post(`/payments/${payment._id}/initiate`, { method, transactionReference: reference });
      } else if (payload.type === 'bulk') {
        const { payments: pList, reference } = payload;
        // call initiate for each payment in parallel
        await Promise.all(pList.map(p => api.post(`/payments/${p._id}/initiate`, { method: p.paymentMethod || 'mpesa', transactionReference: reference })));
      }
      setConfirmOpen(false);
      setSelected(new Set());
      setSelectAll(false);
      await fetchPayments();
      alert('Payment(s) processed successfully.');
    } catch (err) {
      console.error('Bulk/single processing error:', err);
      alert(err?.response?.data?.message || err?.message || 'Error processing payments');
    } finally {
      setProcessing(false);
    }
  };

  const handleModalConfirm = async () => {
    // modal will ask for transaction reference via prompt inside modal; keep it small and prompt here
    if (confirmPayload.type === 'single') {
      const reference = window.prompt('Enter transaction reference (e.g., MPESA confirmation code)');
      if (reference === null) return; // cancelled
      await performConfirmedAction({ type: 'single', payment: confirmPayload.payment, method: confirmPayload.method, reference });
    } else if (confirmPayload.type === 'bulk') {
      const reference = window.prompt('Enter transaction reference to apply to selected payments (same ref for all)');
      if (reference === null) return;
      await performConfirmedAction({ type: 'bulk', payments: confirmPayload.payments, reference });
    }
  };

  const handleModalCancel = () => {
    setConfirmOpen(false);
  };

  return (
    <div className="p-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-white p-6 rounded-lg shadow-sm mb-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Payment Processing Queue</h2>
          <p className="text-gray-600 mt-2">Process approved payments waiting for MPESA/Bank transfer</p>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h3 className="text-sm text-gray-600">Approved payments ready for processing</h3>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={selectAll} onChange={toggleSelectAll} /> Select all
            </label>
            <button className="btn btn-secondary" onClick={() => setCompact(c => !c)}>{compact ? 'Expanded' : 'Compact'}</button>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={openBulkConfirm} disabled={selected.size === 0 || processing} className="inline-flex items-center px-3 py-2 bg-green-600 text-white rounded disabled:opacity-60">Process Selected ({selected.size})</button>
            <button onClick={handleRefresh} disabled={loading} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50">{loading ? 'Refreshing...' : 'Refresh Queue'}</button>
          </div>
        </div>
      </div>

      {/* Cards grid */}
      <div className="mt-8">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center space-y-4">
              <svg className="animate-spin h-8 w-8 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              <span className="text-gray-600">Loading payments...</span>
            </div>
          </div>
        ) : payments.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <div className="flex flex-col items-center space-y-4">
              <svg className="h-12 w-12 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="text-lg font-medium text-gray-900">No Payments Found</h3>
              <p className="text-gray-500">There are no payments waiting for processing at this time.</p>
            </div>
          </div>
        ) : (
          <div className={`admin-cards-grid ${compact ? 'compact-grid' : ''}`}>
            {payments.map(payment => (
              <div key={payment._id} className={`admin-card fade-in-up ${compact ? 'compact' : ''}`}>
                <div className="card-wrapper">
                  <input className="card-checkbox" type="checkbox" checked={selected.has(payment._id)} onChange={() => toggleSelect(payment._id)} />
                  <div className="card-header">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">{payment.shopId?.name}</h3>
                      {!compact && <p className="text-sm text-gray-500">{payment.shopId?.location}</p>}
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">{payment.paymentMethod?.toUpperCase()}</span>
                  </div>

                  <div className="card-body">
                    {compact ? (
                      <div className="compact-row">
                        <div>
                          <div className="text-sm font-medium">{payment.farmerId?.firstName} {payment.farmerId?.lastName}</div>
                          <div className="text-xs text-gray-500">{payment.farmerId?.phoneNumber}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-mono">{formatCurrency(payment.totalAmount)}</div>
                          <button onClick={() => handleProcessTransfer(payment)} disabled={processing} className="inline-flex items-center px-3 py-1 mt-2 bg-blue-600 text-white rounded text-sm">{processing ? '...' : 'Process'}</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <div className="flex items-center space-x-2 text-gray-600">
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span className="text-sm font-medium">Farmer Details</span>
                          </div>
                          <p className="mt-1 text-sm text-gray-900">{payment.farmerId?.firstName} {payment.farmerId?.lastName}</p>
                          <p className="text-sm text-gray-500">{payment.farmerId?.phoneNumber}</p>
                        </div>

                        <div>
                          <div className="flex items-center space-x-2 text-gray-600">
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="text-sm font-medium">Payment Amount</span>
                          </div>
                          <p className="mt-1 text-lg font-mono font-medium text-gray-900">{formatCurrency(payment.totalAmount)}</p>
                          {payment.totalLiters && (<p className="text-sm text-gray-500">{payment.totalLiters.toFixed(1)} liters @ {payment.ratePerLiter}/= per liter</p>)}
                        </div>

                        <div>
                          <div className="flex items-center space-x-2 text-gray-600">
                            <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span className="text-sm font-medium">Payment Period</span>
                          </div>
                          <p className="mt-1 text-sm text-gray-900">{formatDate(payment.periodStart)} to {formatDate(payment.periodEnd)}</p>
                        </div>

                        <div className="mt-2">
                          <button onClick={() => handleProcessTransfer(payment)} disabled={processing} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none">{processing ? 'Processing...' : 'Process Payment'}</button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal open={confirmOpen} title={confirmPayload.type === 'bulk' ? `Process ${confirmPayload.payments?.length || 0} payments` : 'Process payment'} description={confirmPayload.type === 'bulk' ? `You are about to process ${confirmPayload.payments?.length || 0} payments.` : `You are about to process payment for ${confirmPayload.payment?.farmerId?.firstName || ''} ${confirmPayload.payment?.farmerId?.lastName || ''}.`} confirmLabel="Proceed" cancelLabel="Cancel" onConfirm={handleModalConfirm} onCancel={handleModalCancel} loading={processing} />
    </div>
  );
}

export default AdminPaymentManagement;