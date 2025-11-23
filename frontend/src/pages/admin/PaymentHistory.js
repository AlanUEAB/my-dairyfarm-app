import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import './admin-payment-management.css';

export default function PaymentHistory() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    shopId: '',
    startDate: '',
    endDate: '',
    status: '',
    method: ''
  });
  const [shops, setShops] = useState([]);
  const [stats, setStats] = useState({
    totalAmount: 0,
    totalPayments: 0,
    byMethod: {},
    byStatus: {}
  });
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [paymentsRes, shopsRes] = await Promise.all([
        api.get('/admin/payments', { params: filters }),
        api.adminGetShops()
      ]);

      const paymentsData = paymentsRes.data || [];
      setPayments(paymentsData);
      setShops(shopsRes.data || []);

      // Calculate statistics
      const stats = paymentsData.reduce((acc, payment) => {
        acc.totalAmount += payment.totalAmount || 0;
        acc.totalPayments += 1;
        
        // Group by method
        acc.byMethod[payment.paymentMethod] = (acc.byMethod[payment.paymentMethod] || 0) + (payment.totalAmount || 0);
        
        // Group by status
        acc.byStatus[payment.status] = (acc.byStatus[payment.status] || 0) + (payment.totalAmount || 0);
        
        return acc;
      }, {
        totalAmount: 0,
        totalPayments: 0,
        byMethod: {},
        byStatus: {}
      });

      setStats(stats);
      setError(null);
    } catch (err) {
      console.error('Error loading payment history:', err);
      setError(err.message || 'Failed to load payment history');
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

  const downloadPDF = () => {
    const doc = new jsPDF();
    
    // Add header
    doc.setFontSize(20);
    doc.text('Payment History Report', 14, 15);
    
    // Add report metadata
    doc.setFontSize(12);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 25);
    
    // Add summary
    doc.setFontSize(14);
    doc.text('Payment Summary', 14, 35);
    doc.setFontSize(12);
    doc.text(`Total Payments: ${stats.totalPayments}`, 14, 45);
    doc.text(`Total Amount: KSH ${stats.totalAmount.toFixed(2)}`, 14, 52);

    // Add method breakdown
    doc.text('By Payment Method:', 14, 62);
    let yOffset = 69;
    Object.entries(stats.byMethod).forEach(([method, amount]) => {
      doc.text(`${method}: KSH ${amount.toFixed(2)}`, 20, yOffset);
      yOffset += 7;
    });

    // Add status breakdown
    doc.text('By Status:', 14, yOffset + 10);
    yOffset += 17;
    Object.entries(stats.byStatus).forEach(([status, amount]) => {
      doc.text(`${status}: KSH ${amount.toFixed(2)}`, 20, yOffset);
      yOffset += 7;
    });

    // Create table
    const tableData = payments.map(payment => [
      new Date(payment.periodEnd).toLocaleDateString(),
      payment.farmerId?.firstName + ' ' + payment.farmerId?.lastName,
      payment.shopId?.name || 'Unknown Shop',
      payment.totalAmount.toFixed(2),
      payment.paymentMethod,
      payment.status,
      payment.transactionReference || '-'
    ]);

    doc.autoTable({
      startY: yOffset + 10,
      head: [['Date', 'Farmer', 'Shop', 'Amount (KSH)', 'Method', 'Status', 'Reference']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [44, 62, 80] },
      styles: { fontSize: 8 },
      columnStyles: {
        3: { halign: 'right' }
      }
    });

    doc.save(`payment-history-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const downloadCSV = () => {
    const headers = ['Date', 'Farmer', 'Shop', 'Amount (KSH)', 'Method', 'Status', 'Reference', 'Period'];
    const csvData = payments.map(payment => [
      new Date(payment.periodEnd).toLocaleDateString(),
      payment.farmerId?.firstName + ' ' + payment.farmerId?.lastName,
      payment.shopId?.name,
      payment.totalAmount.toFixed(2),
      payment.paymentMethod,
      payment.status,
      payment.transactionReference || '',
      `${new Date(payment.periodStart).toLocaleDateString()} - ${new Date(payment.periodEnd).toLocaleDateString()}`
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

  if (loading) {
    return <div className="loading">Loading payment history...</div>;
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
    <div className="page payment-history">
      <div className="page-header">
        <h2>Payment History</h2>
        <div className="actions">
          <button onClick={downloadPDF} className="action-btn">
            Download PDF
          </button>
          <button onClick={downloadCSV} className="action-btn">
            Download CSV
          </button>
          <button 
            onClick={() => navigate('/admin/payments/queue')}
            className="action-btn"
          >
            Back to Queue
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card total">
          <h3>Total Payments</h3>
          <div className="stat-value">{stats.totalPayments}</div>
        </div>
        <div className="stat-card amount">
          <h3>Total Amount</h3>
          <div className="stat-value">KSH {stats.totalAmount.toFixed(2)}</div>
        </div>
        <div className="stat-card method">
          <h3>By Method</h3>
          <div className="stat-breakdown">
            {Object.entries(stats.byMethod).map(([method, amount]) => (
              <div key={method} className="breakdown-item">
                <span className="label">{method}</span>
                <span className="value">KSH {amount.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="stat-card status">
          <h3>By Status</h3>
          <div className="stat-breakdown">
            {Object.entries(stats.byStatus).map(([status, amount]) => (
              <div key={status} className="breakdown-item">
                <span className="label">{status}</span>
                <span className="value">KSH {amount.toFixed(2)}</span>
              </div>
            ))}
          </div>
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

        <select
          name="status"
          value={filters.status}
          onChange={handleFilterChange}
          className="filter-select"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="confirmed">Confirmed</option>
        </select>

        <select
          name="method"
          value={filters.method}
          onChange={handleFilterChange}
          className="filter-select"
        >
          <option value="">All Methods</option>
          <option value="mpesa">MPESA</option>
          <option value="bank">Bank</option>
          <option value="cash">Cash</option>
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
          <h3>No Payment History</h3>
          <p>No payments found matching your filter criteria.</p>
        </div>
      ) : (
        <div className="payments-table">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Farmer</th>
                <th>Shop</th>
                <th>Amount (KSH)</th>
                <th>Method</th>
                <th>Period</th>
                <th>Status</th>
                <th>Reference</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(payment => {
                const shop = shops.find(s => s._id === payment.shopId);
                return (
                  <tr key={payment._id}>
                    <td>{new Date(payment.periodEnd).toLocaleDateString()}</td>
                    <td>
                      {payment.farmerId?.firstName} {payment.farmerId?.lastName}
                    </td>
                    <td>{shop?.name || 'Unknown Shop'}</td>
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
                    <td>{payment.transactionReference || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}