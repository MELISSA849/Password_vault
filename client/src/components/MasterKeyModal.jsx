import React, { useState } from 'react';
import { toast } from 'react-toastify';

export default function MasterKeyModal({ isOpen, onClose, onVerify, itemName }) {
  const [masterKey, setMasterKey] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!masterKey.trim()) {
      toast.error('Please enter your master key');
      return;
    }

    setLoading(true);
    try {
      const success = await onVerify(masterKey);
      if (success) {
        setMasterKey('');
        onClose();
      } else {
        toast.error('Invalid master key');
        setMasterKey('');
      }
    } catch (error) {
      toast.error('Failed to verify master key');
      setMasterKey('');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setMasterKey('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>🔐 Master Key Required</h3>
          <button className="modal-close" onClick={handleClose}>✕</button>
        </div>
        
        <div className="modal-body">
          <p>Enter your master key to view the password for:</p>
          <p className="item-name"><strong>{itemName}</strong></p>
          
          <form onSubmit={handleSubmit}>
            <input
              type="password"
              value={masterKey}
              onChange={(e) => setMasterKey(e.target.value)}
              placeholder="Enter your master key"
              autoFocus
              disabled={loading}
            />
            
            <div className="modal-actions">
              <button type="button" onClick={handleClose} className="muted">
                Cancel
              </button>
              <button type="submit" disabled={loading || !masterKey.trim()}>
                {loading ? <div className="spinner"></div> : '🔓'} Unlock
              </button>
            </div>
          </form>
        </div>
        
        <div className="modal-footer">
          <p className="help-text">
            ⚠️ This is your vault master key, not your login password
          </p>
        </div>
      </div>
    </div>
  );
}