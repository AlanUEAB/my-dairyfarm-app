import React from 'react';
import { Link } from 'react-router-dom';

function ManagerRegistration() {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 20 }}>
      <h2>Create Manager Account</h2>
      <p>This admin page now links to the public manager account creation form. Managers should create their own account using the public flow.</p>
      <p>
        <Link to="/register-manager" className="btn btn-primary">Open Manager Account Creation</Link>
      </p>
      <p style={{ marginTop: 12, color: '#666' }}>If you need an admin-only creation flow, tell me and I will add a separate form.</p>
    </div>
  );
}

export default ManagerRegistration;
