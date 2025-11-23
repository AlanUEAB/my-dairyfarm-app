import React from 'react';

export default function ForgotPasswordInfo() {
  return (
    <div className="page" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f6f8fa' }}>
      <div style={{ maxWidth: 420, width: '100%', background: '#fff', borderRadius: 12, boxShadow: '0 2px 16px #e5e7eb', padding: 32, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
        <h2 style={{ marginBottom: 8, color: '#2563eb' }}>Forgot Password?</h2>
        <div style={{ margin: '18px 0 28px 0', color: '#374151', fontSize: 17, lineHeight: 1.6 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Shopkeepers &amp; Farmers</div>
          <div style={{ background: '#f1f5f9', borderRadius: 8, padding: '12px 16px', marginBottom: 12, fontSize: 15 }}>
            If you have forgotten your password, please contact your <span style={{ color: '#2563eb', fontWeight: 500 }}>manager</span>.<br />
            <span style={{ color: '#6b7280', fontSize: 14 }}>Only managers can reset and provide new passwords for shopkeepers and farmers for security reasons.</span>
          </div>
        </div>
        <div style={{ margin: '32px 0 0 0', borderTop: '1px solid #e5e7eb', paddingTop: 18 }}>
          <div style={{ fontWeight: 600, marginBottom: 8, color: '#374151' }}>Are you a Manager?</div>
          <a href="/manager-forgot-password" className="primary-btn" style={{ padding: '10px 22px', borderRadius: 6, fontSize: 16, background: '#2563eb', color: '#fff', textDecoration: 'none', display: 'inline-block', marginTop: 4 }}>
            Reset your password here
          </a>
        </div>
      </div>
    </div>
  );
}
