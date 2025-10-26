import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';

export default function PasswordEditModal({ isOpen, onClose, onSave, currentPassword, itemName }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNewPassword(currentPassword || '');
      setConfirmPassword(currentPassword || '');
    }
  }, [isOpen, currentPassword]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!newPassword.trim()) {
      toast.error('Password cannot be empty');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    
    onSave(newPassword);
    handleClose();
  };

  const handleClose = () => {
    setNewPassword('');
    setConfirmPassword('');
    setShowPasswords(false);
    onClose();
  };

  const generatePassword = () => {
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
    
    let password = '';
    password += lowercase[Math.floor(Math.random() * lowercase.length)];
    password += uppercase[Math.floor(Math.random() * uppercase.length)];
    password += numbers[Math.floor(Math.random() * numbers.length)];
    password += symbols[Math.floor(Math.random() * symbols.length)];
    
    const allChars = lowercase + uppercase + numbers + symbols;
    for (let i = 4; i < 16; i++) {
      password += allChars[Math.floor(Math.random() * allChars.length)];
    }
    
    const shuffled = password.split('').sort(() => Math.random() - 0.5).join('');
    setNewPassword(shuffled);
    setConfirmPassword(shuffled);
    toast.success('🎲 Strong password generated!');
  };

  const passwordsMatch = newPassword === confirmPassword;
  const isValid = newPassword.trim() && passwordsMatch;

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content password-edit-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>✏️ Edit Password</h3>
          <button className="modal-close" onClick={handleClose}>✕</button>
        </div>
        
        <div className="modal-body">
          <p>Editing password for: <strong>{itemName}</strong></p>
          
          <form onSubmit={handleSubmit}>
            <div className="password-field-group">
              <label>New Password:</label>
              <div className="password-input-wrapper">
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className={`password-edit-input ${!passwordsMatch && confirmPassword ? 'password-mismatch' : ''}`}
                  autoFocus
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPasswords(!showPasswords)}
                >
                  {showPasswords ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <div className="password-field-group">
              <label>Confirm Password:</label>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className={`password-edit-input ${!passwordsMatch && confirmPassword ? 'password-mismatch' : passwordsMatch && confirmPassword ? 'password-match' : ''}`}
              />
            </div>

            {confirmPassword && !passwordsMatch && (
              <div className="password-error">
                ❌ Passwords do not match
              </div>
            )}

            {confirmPassword && passwordsMatch && (
              <div className="password-success">
                ✅ Passwords match
              </div>
            )}

            <div className="password-strength">
              <p>Password strength: 
                <span className={`strength-indicator ${
                  newPassword.length < 8 ? 'weak' : 
                  newPassword.length < 12 ? 'medium' : 'strong'
                }`}>
                  {newPassword.length < 8 ? ' Weak' : 
                   newPassword.length < 12 ? ' Medium' : ' Strong'}
                </span>
              </p>
            </div>

            <div className="modal-actions">
              <button 
                type="button" 
                onClick={generatePassword}
                className="small success"
              >
                🎲 Generate Strong Password
              </button>
              <button type="button" onClick={handleClose} className="muted">
                Cancel
              </button>
              <button type="submit" disabled={!isValid}>
                💾 Save Password
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}