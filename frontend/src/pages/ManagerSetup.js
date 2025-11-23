import React, { useState, useEffect } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';

export default function ManagerSetup() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [telephone, setTelephone] = useState('0712345678');
  const [idNumber, setIdNumber] = useState('12345678');
  const [shops, setShops] = useState([]);
  const [shop, setShop] = useState('');
  const [notificationMethod, setNotificationMethod] = useState('email');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Try to load available shops so setup can assign manager to a shop
    const loadShops = async () => {
      try {
        const res = await api.get('/shops/dropdown/all');
        if (res && res.data && res.data.data) setShops(res.data.data);
      } catch (e) {
        console.warn('Could not load shops list', e.message || e);
      }
    };
    loadShops();
  }, []);

  const splitName = (name) => {
    const parts = (name || '').trim().split(/\s+/);
    return {
      firstName: parts[0] || '',
      middleName: parts.length > 2 ? parts.slice(1, -1).join(' ') : '',
      lastName: parts.length > 1 ? parts.slice(-1)[0] : ''
    };
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!fullName || !username || !password || !confirm) {
      setError('Please fill all required fields');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    const { firstName, middleName, lastName } = splitName(fullName);
    if (!firstName || !lastName) {
      setError('Please enter your full name (first and last name)');
      return;
    }
    if (!shop) {
      setError('No shop selected. Please create a shop first from Admin, or contact the system administrator.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        firstName,
        middleName,
        lastName,
        username,
        password,
        email,
        telephone,
        idNumber,
        shop,
        notificationMethod
      };
      const res = await api.post('/auth/register-manager', payload);
      if (res && res.data && res.data.success) {
        // After successful creation navigate to manager login
        navigate('/manager-login');
      } else {
        setError(res?.data?.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <h1>DairyFarm - System Setup</h1>
      <h2>Create the Master Manager Account</h2>

      <form className="form" onSubmit={submit}>
        <label>Full Name</label>
        <input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Enter your full name" required />

        <label>Email Address</label>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" />

        <label>Create Username</label>
        <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Choose a username" required />

        <label>Create Password</label>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Create a strong password" required />

        <label>Confirm Password</label>
        <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Re-enter password" required />

        <details style={{ marginTop: 12 }}>
          <summary>Advanced (required by backend)</summary>
          <label>Telephone (Kenya)</label>
          <input value={telephone} onChange={e => setTelephone(e.target.value)} placeholder="e.g. 0712345678" />

          <label>ID Number</label>
          <input value={idNumber} onChange={e => setIdNumber(e.target.value)} />

          <label>Assign Shop</label>
          <select value={shop} onChange={e => setShop(e.target.value)}>
            <option value="">Select a shop</option>
            {shops.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>

          <label>Notification Method</label>
          <div>
            <label><input type="radio" name="notif" value="email" checked={notificationMethod==='email'} onChange={() => setNotificationMethod('email')} /> Email</label>
            <label style={{ marginLeft: 12 }}><input type="radio" name="notif" value="sms" checked={notificationMethod==='sms'} onChange={() => setNotificationMethod('sms')} /> SMS</label>
          </div>
        </details>

        <button type="submit" className="primary-btn" disabled={loading}>{loading ? 'Creating...' : 'Create Manager Account & Continue'}</button>
        {error && <div className="error-message" style={{ marginTop: 12 }}>{error}</div>}
      </form>
    </div>
  );
}
