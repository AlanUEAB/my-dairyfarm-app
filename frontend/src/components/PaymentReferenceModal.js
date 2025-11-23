import React, { useState } from 'react';
import './modal.css';

export default function PaymentReferenceModal({ 
  isOpen, 
  onClose, 
  onSubmit, 
  paymentMethod = 'mpesa',
  defaultReference = '',
  title = 'Enter Payment Reference'
}) {
  const [reference, setReference] = useState(defaultReference);
  
  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(reference);
    setReference('');
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>{title}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>
              Enter {paymentMethod.toUpperCase()} reference number:
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder={`e.g., ${paymentMethod === 'mpesa' ? 'QJR2POBH6M' : 'TXN123456789'}`}
              className="form-input"
              autoFocus
              required
            />
            <div className="helper-text">
              {paymentMethod === 'mpesa' ? (
                <>
                  <p><strong>MPESA Reference Examples:</strong></p>
                  <ul>
                    <li>QJR2POBH6M - Regular MPESA transaction</li>
                    <li>PGL7XNWK4Y - Business payment</li>
                    <li>RJK5MNTQ8S - Pay bill transaction</li>
                  </ul>
                  <p>* Usually a 10-character code sent via SMS</p>
                </>
              ) : (
                <>
                  <p><strong>Bank Reference Examples:</strong></p>
                  <ul>
                    <li>TXN123456789 - Standard bank transfer</li>
                    <li>RFTXYZ789012 - Real-time transfer</li>
                    <li>BPAY456789XY - Bill payment</li>
                  </ul>
                  <p>* Check your bank statement or transfer confirmation</p>
                </>
              )}
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!reference.trim()}>
              Submit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}