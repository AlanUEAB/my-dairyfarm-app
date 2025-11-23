import React, { useEffect, useState } from 'react';
import api from '../api';
import './reports.css';

export default function ShopkeeperReports() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [totalVolume, setTotalVolume] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [recordCount, setRecordCount] = useState(0);
  const [timePeriod, setTimePeriod] = useState('last30');
  const [customStartDate, setCustomStartDate] = useState(() => 
    new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().slice(0, 10)
  );
  const [customEndDate, setCustomEndDate] = useState(() => 
    new Date().toISOString().slice(0, 10)
  );

  const getDateRange = () => {
    const today = new Date();
    let startDate;
    
    if (timePeriod === 'last7') {
      startDate = new Date(today.setDate(today.getDate() - 7));
    } else if (timePeriod === 'last30') {
      startDate = new Date(today.setDate(today.getDate() - 30));
    } else if (timePeriod === 'thisMonth') {
      startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (timePeriod === 'custom') {
      startDate = new Date(customStartDate);
    }
    
    const from = startDate.toISOString().slice(0, 10);
    const to = new Date().toISOString().slice(0, 10);
    return { from, to };
  };;

  const generateReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const { from, to } = getDateRange();
      const queryParams = new URLSearchParams();
      queryParams.append('from', from);
      queryParams.append('to', to);
      
      const res = await api.get(`/reports/milk?${queryParams.toString()}`);
      const data = res.data || [];
      
      const volume = data.reduce((sum, item) => sum + (item.volume || 0), 0);
      const amount = data.reduce((sum, item) => sum + (item.amount || 0), 0);
      
      setTotalVolume(volume);
      setTotalAmount(amount);
      setRecordCount(data.length);
    } catch (err) {
      console.error('Generate report error', err);
      setError(err.message || 'Error generating report');
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    alert('PDF download feature will be implemented');
  };

  const downloadExcel = () => {
    alert('Excel download feature will be implemented');
  };

  const printReport = () => {
    window.print();
  };

  return (
    <div className="page reports-page">
      {/* Page Header */}
      <div className="page-header">
        <h1>Milk Data Report</h1>
        <p className="subtitle">View total milk volume delivered by all farmers in your shop</p>
      </div>

      {/* Time Period Selection */}
      <section className="filters-section">
        <h2>Choose Time Period</h2>
        <div className="time-period-buttons">
          <button 
            className={`time-btn ${timePeriod === 'last7' ? 'active' : ''}`}
            onClick={() => setTimePeriod('last7')}
          >
            Last 7 Days
          </button>
          <button 
            className={`time-btn ${timePeriod === 'last30' ? 'active' : ''}`}
            onClick={() => setTimePeriod('last30')}
          >
            Last 30 Days
          </button>
          <button 
            className={`time-btn ${timePeriod === 'thisMonth' ? 'active' : ''}`}
            onClick={() => setTimePeriod('thisMonth')}
          >
            This Month
          </button>
          <button 
            className={`time-btn ${timePeriod === 'custom' ? 'active' : ''}`}
            onClick={() => setTimePeriod('custom')}
          >
            Custom Range
          </button>
        </div>

        {timePeriod === 'custom' && (
          <div className="custom-date-range">
            <div className="date-input-group">
              <label>Start Date</label>
              <input 
                type="date" 
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
              />
            </div>
            <div className="date-input-group">
              <label>End Date</label>
              <input 
                type="date" 
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
              />
            </div>
          </div>
        )}
      </section>

      {/* Generate Button */}
      <section className="generate-section">
        <button 
          className="generate-btn"
          onClick={generateReport}
          disabled={loading}
        >
          {loading ? 'Generating Report...' : '📊 Generate Report'}
        </button>
      </section>

      {error && (
        <section className="error-section">
          <div className="error-message">{error}</div>
        </section>
      )}

      {/* Report Output */}
      {recordCount > 0 && (
        <>
          {/* Summary Section */}
          <section className="summary-section">
            <h2>Report Summary</h2>
            <div className="summary-cards">
              <div className="summary-card">
                <div className="card-label">Total Volume</div>
                <div className="card-value">{totalVolume.toFixed(1)} L</div>
              </div>
              <div className="summary-card">
                <div className="card-label">Total Amount</div>
                <div className="card-value">KES {totalAmount.toLocaleString()}</div>
              </div>
              <div className="summary-card">
                <div className="card-label">Records Count</div>
                <div className="card-value">{recordCount}</div>
              </div>
            </div>
          </section>

          {/* Action Buttons */}
          <section className="actions-section">
            <h2>Export Report</h2>
            <div className="action-buttons">
              <button className="action-btn print-btn" onClick={printReport}>
                🖨️ Print Report
              </button>
              <button className="action-btn download-btn" onClick={downloadPDF}>
                📄 Download as PDF
              </button>
              <button className="action-btn export-btn" onClick={downloadExcel}>
                📊 Export to Excel
              </button>
            </div>
          </section>
        </>
      )}

      {/* Empty State */}
      {!loading && recordCount === 0 && !error && (
        <section className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No Report Generated Yet</h3>
          <p>Choose a time period and click "Generate Report" to view your milk data summary.</p>
        </section>
      )}
    </div>
  );
}
