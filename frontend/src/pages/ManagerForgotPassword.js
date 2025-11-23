import React, { useState } from 'react';
import api from '../api';

export default function ManagerForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      // Call backend endpoint for manager password reset (new endpoint)
      await api.post('/reset/manager/forgot-password', { email });
      setMessage('If your email is registered as a manager, you will receive password reset instructions.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send reset instructions.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <h2>Manager Password Reset</h2>
      <form onSubmit={handleSubmit} className="form-card" style={{ maxWidth: 400, margin: '0 auto' }}>
        <label htmlFor="email">Manager Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
          placeholder="Enter your manager email"
        />
        <button className="primary-btn" type="submit" disabled={loading}>
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
        {message && <div className="success-message">{message}</div>}
        {error && <div className="error-message">{error}</div>}
      </form>
    </div>
  );
}
