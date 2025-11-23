import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import './payment-confirmations.css';

export default function PaymentConfirmations() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalPending: 0,
    totalConfirmed: 0,
    totalAmount: 0
  });
  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem('user') || 'null');

  useEffect(() => {
    const loadPayments = async () => {
      try {
        // Get all payments for the current farmer, including confirmed ones
        const res = await api.get(`/payments/farmer/${user.id}`);
        // Sort by date, most recent first
        const sortedPayments = (res.data || []).sort((a, b) => 
          new Date(b.date || b.periodEnd) - new Date(a.date || a.periodEnd)
        );
        setPayments(sortedPayments);

        // Calculate payment statistics
        const stats = sortedPayments.reduce((acc, payment) => {
          acc.totalAmount += payment.totalAmount;
          if (payment.status === 'Pending') {
            acc.totalPending += payment.totalAmount;
          } else if (payment.status === 'Confirmed') {
            acc.totalConfirmed += payment.totalAmount;
          }
          return acc;
        }, {
          totalPending: 0,
          totalConfirmed: 0,
          totalAmount: 0
        });
        setStats(stats);
      } catch (err) {
        console.error('Error loading payments:', err);
      } finally {
        setLoading(false);
      }
    };

    if (user && user.role === 'farmer') {
      loadPayments();
    } else {
      navigate('/dashboard');
    }
  }, [user, navigate]);

    const downloadPDF = () => {
    const doc = new jsPDF();
    
    // Add header
    doc.setFontSize(20);
    doc.text('Payment History', 14, 15);
    
    // Add farmer details
    doc.setFontSize(12);
    doc.text(`Farmer Name: ${user.name}`, 14, 25);
    doc.text(`Report Generated: ${new Date().toLocaleDateString()}`, 14, 31);
    
    // Add summary
    doc.setFontSize(14);
    doc.text('Payment Summary', 14, 40);
    doc.setFontSize(12);
    doc.text(`Total Amount: KSH ${stats.totalAmount.toFixed(2)}`, 14, 47);
    doc.text(`Confirmed Payments: KSH ${stats.totalConfirmed.toFixed(2)}`, 14, 53);
    doc.text(`Pending Payments: KSH ${stats.totalPending.toFixed(2)}`, 14, 59);

    // Create table
    const tableData = payments.map(payment => [
      `${new Date(payment.periodStart).toLocaleDateString()} - ${new Date(payment.periodEnd).toLocaleDateString()}`,
      payment.totalLiters.toFixed(1),
      payment.ratePerLiter.toFixed(2),
      payment.totalAmount.toFixed(2),
      payment.paymentMethod || 'Not Specified',
      payment.status
    ]);

    doc.autoTable({
      startY: 70,
      head: [['Period', 'Total Liters', 'Rate/L', 'Amount (KSH)', 'Method', 'Status']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [44, 62, 80] },
      styles: { fontSize: 10 }
    });

    doc.save(`payment-history-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const downloadCSV = () => {
    const headers = ['Period Start', 'Period End', 'Total Liters', 'Rate/L', 'Amount (KSH)', 'Payment Method', 'Status', 'Transaction Reference'];
    const csvData = payments.map(payment => [
      new Date(payment.periodStart).toLocaleDateString(),
      new Date(payment.periodEnd).toLocaleDateString(),
      payment.totalLiters.toFixed(1),
      payment.ratePerLiter.toFixed(2),
      payment.totalAmount.toFixed(2),
      payment.paymentMethod || 'Not Specified',
      payment.status,
      payment.transactionReference || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `payment-history-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirm = async (paymentId) => {
    if (!window.confirm('Are you sure you want to confirm receipt of this payment?')) {
      return;
    }
    
    try {
      await api.post(`/payments/${paymentId}/confirm`);
      // Refresh the list after confirmation
      const res = await api.get(`/payments/farmer/${user.id}`);
      const sortedPayments = (res.data || []).sort((a, b) => 
        new Date(b.date || b.periodEnd) - new Date(a.date || a.periodEnd)
      );
      setPayments(sortedPayments);
    } catch (err) {
      console.error('Error confirming payment:', err);
      alert('Failed to confirm payment. Please try again.');
    }
  };  if (loading) {
    return <div className="loading">Loading payment confirmations...</div>;
  }

  const hasPendingPayments = payments.some(p => p.status === 'Pending');

  return (
    <div className="page payment-confirmations">
      <div className="page-header">
        <h2>Payment Confirmations</h2>
        <div className="download-buttons">
          <button onClick={downloadPDF} className="download-btn pdf">
            <span className="icon">📄</span> Download PDF
          </button>
          <button onClick={downloadCSV} className="download-btn csv">
            <span className="icon">📊</span> Download CSV
          </button>
        </div>
      </div>

      <div className="payment-stats">
        <div className="stat-card">
          <h3>Total Payments</h3>
          <p className="amount">KSH {stats.totalAmount.toFixed(2)}</p>
        </div>
        <div className="stat-card pending">
          <h3>Pending Payments</h3>
          <p className="amount">KSH {stats.totalPending.toFixed(2)}</p>
        </div>
        <div className="stat-card confirmed">
          <h3>Confirmed Payments</h3>
          <p className="amount">KSH {stats.totalConfirmed.toFixed(2)}</p>
        </div>
      </div>

      {payments.length === 0 ? (
        <div className="no-payments">
          <div className="no-data-icon">📋</div>
          <h3>No Payment Records Found</h3>
          <p>Once milk deliveries are recorded and payments are processed, they will appear here.</p>
        </div>
      ) : !hasPendingPayments ? (
        <div className="no-payments">No pending payments to confirm. All payments are up to date.</div>
      ) : (
        <div className="payments-table">
          <table>
            <thead>
              <tr>
                <th>Period</th>
                <th>Total Liters</th>
                <th>Rate/L</th>
                <th>Amount (KSH)</th>
                <th>Payment Method</th>
                <th>Transaction/Reference</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(payment => (
                <tr key={payment._id}>
                  <td>{new Date(payment.periodStart).toLocaleDateString()} - {new Date(payment.periodEnd).toLocaleDateString()}</td>
                  <td>{payment.totalLiters.toFixed(1)}</td>
                  <td>{payment.ratePerLiter.toFixed(2)}</td>
                  <td>{payment.totalAmount.toFixed(2)}</td>
                  <td className="payment-method">
                    <span className={`method ${payment.paymentMethod?.toLowerCase()}`}>
                      {payment.paymentMethod || 'Not Specified'}
                    </span>
                  </td>
                  <td className="reference">
                    {payment.transactionReference || '-'}
                  </td>
                  <td className="status">
                    <span className={`status-badge ${payment.status.toLowerCase()}`}>
                      {payment.status}
                    </span>
                  </td>
                  <td>
                    {payment.status === 'Pending' && (
                      <button 
                        className="confirm-btn"
                        onClick={() => handleConfirm(payment._id)}
                      >
                        Confirm Receipt
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}