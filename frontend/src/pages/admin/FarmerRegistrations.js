import React, { useEffect, useState } from 'react';
import api from '../../api';
import './admin.css';

export default function FarmerRegistrations(){
  const [regs, setRegs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState({ open: false, data: null });

  const load = async () => {
    setLoading(true); setError(null);
    try{
      const res = await api.get('/admin/farmer-registrations');
      setRegs(res.data || []);
    }catch(err){
      setError(err.body?.message || err.message || 'Failed to load');
    }finally{ setLoading(false); }
  };

  useEffect(()=>{ load(); }, []);

  const handleApprove = async (id) => {
    if (!window.confirm('Approve this registration and generate credentials?')) return;
    try{
      const res = await api.put(`/admin/farmer-registrations/${id}/approve`);
      if (res && res.data && res.data.success) {
        // show credentials modal
        setModal({ open: true, data: res.data.data });
        // refresh list
        await load();
      } else {
        alert('Unexpected response from server');
      }
    }catch(err){
      alert(err.body?.message || err.message || 'Failed to approve');
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Optional rejection reason (will be emailed to manager if configured)');
    if (reason === null) return; // cancelled
    try{
      const res = await api.put(`/admin/farmer-registrations/${id}/reject`, { reason });
      if (res && res.data && res.data.success) {
        alert('Registration rejected');
        await load();
      }
    }catch(err){
      alert(err.body?.message || err.message || 'Failed to reject');
    }
  };

  return (
    <div className="admin-page">
      <h2>Pending Farmer Registrations</h2>
      {loading && <p>Loading...</p>}
      {error && <div className="error">{error}</div>}
      {!loading && regs.length === 0 && <p>No pending registrations.</p>}
      <div className="registrations-list">
        {regs.map(r => (
          <div className="reg-card" key={r._id}>
            <div>
              <strong>{r.firstName} {r.middleName} {r.lastName}</strong>
              <div>Farmer ID: {r.farmerId}</div>
              <div>Phone: {r.phoneNumber}</div>
              <div>Manager: {r.managerId?.name || r.managerId?.username}</div>
              <div>Shop: {r.shopDetails?.name || r.shopId || '—'}</div>
            </div>
            <div className="reg-actions">
              <button className="btn-small approve" onClick={() => handleApprove(r._id)}>Approve</button>
              <button className="btn-small" onClick={() => handleReject(r._id)}>Reject</button>
            </div>
          </div>
        ))}
      </div>

      {modal.open && (
        <div className="modal-backdrop" onClick={() => setModal({ open: false, data: null })}>
          <div className="modal" onClick={(e)=>e.stopPropagation()}>
            <h3>Generated credentials</h3>
            <p><strong>Username:</strong> {modal.data.user?.username}</p>
            <p><strong>Password:</strong> {modal.data.generatedPassword}</p>
            <p className="helper-text">These credentials were also emailed to the manager if email is configured. Copy and share them with the farmer (secure channel).</p>
            <div style={{ textAlign: 'right' }}>
              <button className="primary-btn" onClick={() => setModal({ open: false, data: null })}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
