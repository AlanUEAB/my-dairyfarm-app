import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import AuthContext from '../context/AuthContext';
import './payments.css';
import PaymentReferenceModal from '../components/PaymentGenerationModal';

export default function PaymentProcessing() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  // Load approved payments that need to be processed
  useEffect(() => {
    const loadPayments = async () => {
      try {
        const res = await api.get('/payments/approved');
        const sortedPayments = res.data.sort((a, b) => 
          new Date(b.approvedAt) - new Date(a.approvedAt)
        );
        setPayments(sortedPayments);
      } catch (err) {
        console.error('Error loading payments:', err);
      } finally {
        setLoading(false);
      }
    };
    loadPayments();
  }, []);

  const handleInitiatePayment = (payment) => {
    setSelectedPayment(payment);
    setShowModal(true);
  };

  const handleProcessPayment = async (paymentDetails) => {
    try {
      await api.post(`/payments/${selectedPayment._id}/initiate`, {
        paymentMethod: paymentDetails.method,
        transactionReference: paymentDetails.reference,
        notes: paymentDetails.notes
      });
      
      // Refresh the payments list
      const res = await api.get('/payments/approved');
      const sortedPayments = res.data.sort((a, b) => 
        new Date(b.approvedAt) - new Date(a.approvedAt)
      );
      setPayments(sortedPayments);
      setShowModal(false);
      setSelectedPayment(null);
    } catch (err) {
      console.error('Error processing payment:', err);
      alert('Error processing payment. Please try again.');
    }
  };

  if (!user || user.role !== 'manager') {
    return navigate('/login');
  }

  if (loading) {
    return <div className="loading">Loading payments...</div>;
  }

  return (
    <div className="payments-container">
      <h1>Payment Processing</h1>
      <div className="payments-status-bar">
        <span>Total Approved Payments: {payments.length}</span>
        <span>Total Amount: KES {payments.reduce((sum, p) => sum + p.totalAmount, 0).toFixed(2)}</span>
      </div>

      <table className="payments-table">
        <thead>
          <tr>
            <th>Farmer Name</th>
            <th>Period</th>
            <th>Amount (KES)</th>
            <th>Status</th>
            <th>Approved Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {payments.map(payment => (
            <tr key={payment._id}>
              <td>{payment.farmerName}</td>
              <td>{new Date(payment.periodStart).toLocaleDateString()} - {new Date(payment.periodEnd).toLocaleDateString()}</td>
              <td>{payment.totalAmount.toFixed(2)}</td>
              <td>{payment.status}</td>
              <td>{new Date(payment.approvedAt).toLocaleString()}</td>
              <td>
                <button 
                  className="process-button"
                  onClick={() => handleInitiatePayment(payment)}
                >
                  Process Payment
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {showModal && (
        <PaymentReferenceModal
          payment={selectedPayment}
          onSubmit={handleProcessPayment}
          onClose={() => {
            setShowModal(false);
            setSelectedPayment(null);
          }}
        />
      )}
    </div>
  );
}