import React, { useState } from 'react';
import api from '../api';

export default function SuggestionForm({ onSubmitted }) {
  const user = JSON.parse(sessionStorage.getItem('user') || 'null');
  const [type, setType] = useState('suggestion');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState(user?.role === 'manager' ? 'manager' : 'shopkeeper');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      // Do not send priority from the frontend; backend will apply default if needed
  const payload = { type, subject, message };
  // allow farmers to choose target (shopkeeper or manager)
  if (user?.role === 'farmer' || user?.role === 'shopkeeper' || user?.role === 'manager') payload.target = target;
  const res = await api.submitSuggestion(payload);
      setLoading(false);
      setSubject(''); setMessage('');
      if (onSubmitted) onSubmitted(res.data);
      alert('Suggestion submitted');
    } catch (err) {
      setLoading(false);
      // Prefer server-provided message when available
      const serverMessage = err?.body?.message || err?.message;
      console.error('SuggestionForm submit error', err);
      setError(serverMessage || 'Submission failed');
    }
  }

  // If shopkeeper and no shop assigned, prevent submitting and show message instead of form
  if (user?.role === 'shopkeeper' && !user?.shopId) {
    return (
      <div style={{ padding: 12, background: '#fff3cd', border: '1px solid #ffeeba', borderRadius: 6 }}>
        <strong>Cannot submit:</strong> You have no shop assigned. Contact an administrator to assign a shop.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="suggestion-form">
      <div>
        <label>Type</label>
        <select value={type} onChange={e => setType(e.target.value)}>
          <option value="suggestion">Suggestion</option>
          <option value="complaint">Complaint</option>
        </select>
      </div>
      <div>
        <label>Subject</label>
        <input value={subject} onChange={e => setSubject(e.target.value)} required maxLength={200} />
      </div>
      <div>
        <label>Message</label>
        <textarea value={message} onChange={e => setMessage(e.target.value)} required minLength={10} maxLength={2000} />
      </div>
      <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
        {user?.role === 'farmer' && (
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="radio" name="target" value="shopkeeper" checked={target === 'shopkeeper'} onChange={() => setTarget('shopkeeper')} /> Send to shopkeeper
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="radio" name="target" value="manager" checked={target === 'manager'} onChange={() => setTarget('manager')} /> Send directly to manager
            </label>
          </div>
        )}
        <button type="submit" disabled={loading}>{loading ? 'Sending...' : 'Send'}</button>
      </div>
      {error && <div className="error">{error}</div>}
    </form>
  );
}
