import React, { useEffect, useState } from 'react';
import api from '../api';
import './milk-records.css';

export default function ShopkeeperMilkRecords() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/milk/recorded');
      setRecords(res.data || []);
    } catch (err) {
      console.error('Error loading recorded milk:', err);
      setError(err.message || 'Failed to load records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (id) => {
    try {
      await api.approveRecord(id);
      load();
    } catch (err) {
      console.error('Approve error', err);
      setError(err.message || 'Failed to approve');
    }
  };

  const handleSend = async (id) => {
    try {
      await api.sendRecordToManager(id);
      load();
    } catch (err) {
      console.error('Send error', err);
      setError(err.message || 'Failed to send to manager');
    }
  };

  return (
    <div className="page">
      <h2>My Recorded Deliveries — Approve & Send to Manager</h2>
      {loading && <div>Loading...</div>}
      {error && <div className="error-message">{error}</div>}
      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Farmer</th>
            <th>Session</th>
            <th>Volume (L)</th>
            <th>Price/L</th>
            <th>Total</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r._id}>
              <td>{new Date(r.date).toLocaleString()}</td>
              <td>{r.farmerId ? `${r.farmerId.firstName || ''} ${r.farmerId.lastName || ''}` : '—'}</td>
              <td>{r.session}</td>
              <td>{r.volume}</td>
              <td>{r.pricePerLiter ?? r.recordedPricePerLiter ?? '—'}</td>
              <td>{(r.volume || 0) * (r.pricePerLiter || r.recordedPricePerLiter || 0)}</td>
              <td>{r.status}</td>
              <td>
                {r.status === 'draft' && (
                  <>
                    <button className="btn" onClick={() => handleApprove(r._id)}>Approve</button>
                    <button className="btn" onClick={() => handleSend(r._id)}>Send to manager</button>
                  </>
                )}
                {r.status === 'approved_by_shopkeeper' && (
                  <button className="btn" onClick={() => handleSend(r._id)}>Send to manager</button>
                )}
                {r.status === 'sent_to_manager' && <span>Sent</span>}
                {r.status === 'paid' && <span>Paid</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

