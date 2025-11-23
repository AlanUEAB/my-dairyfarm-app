import React, { useEffect, useState, useMemo } from 'react';
import ChangePasswordForm from '../components/ChangePasswordForm';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import './farmer-milk-records.css';

export default function FarmerMilkRecords() {
    // Add missing state for aggregation
    const [aggregation, setAggregation] = useState('day');

    // Stub for renderTrendChart to prevent errors
    const renderTrendChart = () => {
      return null; // Replace with actual chart logic if needed
    };
  const [records, setRecords] = useState([]);
  const [farmerDetails, setFarmerDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({
    totalLiters: 0,
    totalAmount: 0
  });
  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem('user') || 'null');

  useEffect(() => {
    const loadData = async () => {
      try {
        // Example API call to fetch farmer details and records
        const farmerRes = await api.get('/farmer/details');
        setFarmerDetails(farmerRes.data);
        const recordsRes = await api.get('/farmer/milk-records');
        setRecords(recordsRes.data);
        // Calculate totals
        let totalLiters = 0;
        let totalAmount = 0;
        recordsRes.data.forEach(record => {
          const liters = (record.firstCollection?.amount || 0) + (record.secondCollection?.amount || 0);
          totalLiters += liters;
          totalAmount += liters * (record.ratePerLiter || 0);
        });
        setTotals({ totalLiters, totalAmount });
      } catch (err) {
        // Handle error (optional: set error state)
        console.error('Failed to load farmer data', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);
  const downloadPDF = () => {
    const doc = new jsPDF();
    // Add collection times
    if (farmerDetails?.collectionTimes) {
      doc.text('Collection Times:', 14, 37);
      farmerDetails.collectionTimes.forEach((time, index) => {
        const timeText = `${index === 0 ? '1st' : '2nd'} Collection: ${time.charAt(0).toUpperCase() + time.slice(1)}`;
        doc.text(timeText, 14, 43 + (index * 6));
      });
    }
    // Add summary
    doc.setFontSize(14);
    doc.text('Delivery Summary', 14, 60);
    doc.setFontSize(12);
    doc.text(`Total Liters Delivered: ${totals.totalLiters.toFixed(1)} L`, 14, 67);
    doc.text(`Total Amount: KSH ${totals.totalAmount.toFixed(2)}`, 14, 73);
    // Create table with actual data from records
    const tableData = records.map(record => {
      const firstAmount = record.firstCollection?.amount || 0;
      const secondAmount = record.secondCollection?.amount || 0;
      const totalAmount = firstAmount + secondAmount;
      return [
        new Date(record.date).toLocaleDateString(),
        firstAmount ? firstAmount.toFixed(1) : '-',
        secondAmount ? secondAmount.toFixed(1) : '-',
        totalAmount.toFixed(1),
        record.ratePerLiter?.toFixed(2) || '-',
        (totalAmount * (record.ratePerLiter || 0)).toFixed(2),
        record.recordedBy?.name || '-'
      ];
    });
    doc.autoTable({
      startY: 80,
      head: [['Date', '1st Collection', '2nd Collection', 'Total (L)', 'Rate/L', 'Amount (KSH)', 'Recorded By']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [44, 62, 80] },
      styles: { fontSize: 10 }
    });
    doc.save(`milk-records-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const downloadCSV = () => {
    const headers = ['Date', '1st Collection (L)', '2nd Collection (L)', 'Total Liters', 'Rate per Liter', 'Daily Amount (KSH)', 'Recorded By', 'Record Time'];
    const csvData = records.map(record => {
      const firstAmount = record.firstCollection?.amount || 0;
      const secondAmount = record.secondCollection?.amount || 0;
      const totalAmount = firstAmount + secondAmount;
      return [
        new Date(record.date).toLocaleDateString(),
        firstAmount ? firstAmount.toFixed(1) : '',
        secondAmount ? secondAmount.toFixed(1) : '',
        totalAmount.toFixed(1),
        record.ratePerLiter?.toFixed(2) || '',
        (totalAmount * (record.ratePerLiter || 0)).toFixed(2),
        record.recordedBy?.name || '',
        record.firstCollection ? new Date(record.firstCollection.recordedAt).toLocaleString() : ''
      ];
    });

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `milk-records-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return <div className="loading">Loading your records...</div>;
  }

  return (
    <>
      <div className="page milk-records">
        <div className="records-header">
          <div className="header-top">
            <h2>My Milk Records</h2>
            <div className="download-buttons">
              <button onClick={downloadPDF} className="download-btn pdf">
                <span className="icon">📄</span> Download PDF
              </button>
              <button onClick={downloadCSV} className="download-btn csv">
                <span className="icon">📊</span> Download CSV
              </button>
            </div>
          </div>
          {farmerDetails && (
            <div className="collection-times">
              {farmerDetails.collectionTimes.map((time, index) => (
                <div key={time} className="time-slot">
                  <span className="label">{index === 0 ? '1st' : '2nd'} Collection:</span>
                  <span className="time">{time.charAt(0).toUpperCase() + time.slice(1)}</span>
                  {time === 'morning' && <small>(5 AM - 9 AM)</small>}
                  {time === 'afternoon' && <small>(12 PM - 3 PM)</small>}
                  {time === 'evening' && <small>(5 PM - 7 PM)</small>}
                </div>
              ))}
              {/* Payment details display */}
              <div className="payment-details">
                <h4>Payment Preference</h4>
                <p><strong>Method:</strong> {farmerDetails.paymentMethod ? farmerDetails.paymentMethod.toUpperCase() : 'CASH'}</p>
                {farmerDetails.paymentMethod === 'mpesa' && (
                  <p><strong>MPESA number:</strong> {farmerDetails.mpesaNumber || 'Not provided'}</p>
                )}
                {farmerDetails.paymentMethod === 'bank' && (
                  <p><strong>Bank account:</strong> {farmerDetails.bankAccountNumber || 'Not provided'}</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Trend chart and aggregation controls */}
        <div style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: '0.9rem', color: '#4a5568' }}>
              Aggregate by:{' '}
              <select value={aggregation} onChange={e => setAggregation(e.target.value)} style={{ marginLeft: 8 }}>
                <option value="day">Day</option>
                <option value="week">Week</option>
                <option value="month">Month</option>
              </select>
            </label>
          </div>

          {renderTrendChart()}
        </div>

        <div className="record-table">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                {farmerDetails?.collectionTimes.map((time, index) => (
                  <th key={time}>
                    {index === 0 ? '1st' : '2nd'} Collection<br/>
                    <small className="collection-time">
                      {time.charAt(0).toUpperCase() + time.slice(1)}
                      {time === 'morning' && ' (5 AM - 9 AM)'}
                      {time === 'afternoon' && ' (12 PM - 3 PM)'}
                      {time === 'evening' && ' (5 PM - 7 PM)'}
                    </small>
                  </th>
                ))}
                <th>Daily Total (L)</th>
                <th>Current Rate/L (KSH)</th>
                <th>Daily Amount (KSH)</th>
                <th>Recorded By</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr>
                  <td colSpan="7" className="no-records">
                    No milk records found. Records will appear here after they are recorded and verified by both you and the shopkeeper.
                  </td>
                </tr>
              ) : 
                records.map(record => (
                  <tr key={record._id}>
                    <td>{new Date(record.date).toLocaleDateString('en-GB')}</td>
                    {farmerDetails?.collectionTimes.map((time, index) => (
                      <td key={time} className="amount">
                        {index === 0 ? (
                          record.firstCollection ? 
                            <div className="collection-entry">
                              <span className="recorded">{record.firstCollection.amount.toFixed(1)} L</span>
                              <small>{new Date(record.firstCollection.recordedAt).toLocaleTimeString()}</small>
                            </div> : 
                            <span className="not-recorded">Not yet recorded</span>
                        ) : (
                          record.secondCollection ? 
                            <div className="collection-entry">
                              <span className="recorded">{record.secondCollection.amount.toFixed(1)} L</span>
                              <small>{new Date(record.secondCollection.recordedAt).toLocaleTimeString()}</small>
                            </div> : 
                            <span className="not-recorded">Not yet recorded</span>
                        )}
                      </td>
                    ))}
                    <td className="total">
                      {((record.firstCollection?.amount || 0) + (record.secondCollection?.amount || 0)).toFixed(1)} L
                    </td>
                    <td className="rate">
                      {record.ratePerLiter ? record.ratePerLiter.toFixed(2) : '0.00'}
                    </td>
                    <td className="amount-total">
                      {(((record.firstCollection?.amount || 0) + (record.secondCollection?.amount || 0)) * (record.ratePerLiter || 0)).toFixed(2)}
                    </td>
                    <td className="recorder">
                      {record.recordedBy ? record.recordedBy.name : 'System'}
                    </td>
                  </tr>
                ))}
            </tbody>
            {records.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan="3" className="summary-label">Total for displayed period:</td>
                  <td className="total">
                    {records.reduce((sum, record) => 
                      sum + (record.firstCollection?.amount || 0) + (record.secondCollection?.amount || 0), 0
                    ).toFixed(1)} L
                  </td>
                  <td></td>
                  <td className="amount-total">
                    {records.reduce((sum, record) => 
                      sum + ((record.firstCollection?.amount || 0) + (record.secondCollection?.amount || 0)) * (record.ratePerLiter || 0), 0
                    ).toFixed(2)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </>
  );
}
