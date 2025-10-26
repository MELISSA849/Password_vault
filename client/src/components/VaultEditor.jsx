import React, { useState, useEffect, useMemo } from 'react';
import { ready, deriveKey, toBase64, fromBase64, encryptBlob, decryptBlob } from '../crypto';
import { toast } from 'react-toastify';
import { v4 as uuidv4 } from 'uuid';
import MasterKeyModal from './MasterKeyModal';
import PasswordEditModal from './PasswordEditModal';

function PasswordRow({ item, index, onChange, onDelete, onGenerate, onRequestMasterKey, onEditPassword }) {
  const [showPassword, setShowPassword] = useState(false);
  const [decryptedPassword, setDecryptedPassword] = useState(null);
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      toast.success(`${type} copied to clipboard`);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Failed to copy to clipboard');
    }
  };

  const handleShowPassword = async () => {
    if (showPassword && decryptedPassword) {
      // Hide password
      setShowPassword(false);
      setDecryptedPassword(null);
    } else {
      // Request master key to show password
      const success = await onRequestMasterKey(item.name);
      if (success) {
        setDecryptedPassword(item.pass);
        setShowPassword(true);
        // Auto-hide after 30 seconds for security
        setTimeout(() => {
          setShowPassword(false);
          setDecryptedPassword(null);
        }, 30000);
      }
    }
  };

  // Generate encrypted display format (base64-like appearance)
  const generateEncryptedDisplay = (password) => {
    if (!password) return '';
    // Create a consistent fake encrypted string based on password length
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let encrypted = '';
    for (let i = 0; i < Math.max(16, password.length); i++) {
      encrypted += chars[Math.floor(Math.random() * chars.length)];
    }
    return encrypted + '...';
  };

  const displayPassword = showPassword && decryptedPassword 
    ? decryptedPassword 
    : (item.pass ? generateEncryptedDisplay(item.pass) : '');
  
  const canCopyPassword = showPassword && decryptedPassword;

  return (
    <div className="item">
      <div>
        <input
          value={item.name}
          onChange={e => onChange(index, { ...item, name: e.target.value })}
          placeholder="Service name (e.g., Gmail)"
        />
        <select
          value={item.category || 'Uncategorized'}
          onChange={e => onChange(index, { ...item, category: e.target.value })}
        >
          <option value="Personal">Personal</option>
          <option value="Work">Work</option>
          <option value="Social">Social</option>
          <option value="Finance">Finance</option>
          <option value="Shopping">Shopping</option>
          <option value="Uncategorized">Uncategorized</option>
        </select>
      </div>
      
      <div>
        <input
          value={item.user}
          onChange={e => onChange(index, { ...item, user: e.target.value })}
          placeholder="Username or email"
        />
        <button 
          type="button" 
          className="small" 
          onClick={() => copyToClipboard(item.user, 'Username')}
          disabled={!item.user}
        >
          {copied === 'Username' ? '✓' : '📋'}
        </button>
      </div>
      
      <div>
        <input
          value={displayPassword}
          onChange={e => {
            if (!showPassword) {
              onChange(index, { ...item, pass: e.target.value });
            }
          }}
          type="text"
          placeholder="Password"
          readOnly={showPassword}
          className={showPassword ? 'decrypted-password' : 'encrypted-password'}
        />
        <button 
          type="button" 
          className="small" 
          onClick={handleShowPassword}
          title={showPassword ? 'Hide password' : 'Show password (requires master key)'}
        >
          {showPassword ? '🙈' : '🔐'}
        </button>
        <button 
          type="button" 
          className="small" 
          onClick={() => copyToClipboard(canCopyPassword ? decryptedPassword : displayPassword, 'Password')}
          disabled={!item.pass}
          title={canCopyPassword ? 'Copy actual password' : 'Copy encrypted format'}
        >
          {copied === 'Password' ? '✓' : '📋'}
        </button>
        <button 
          type="button" 
          className="small" 
          onClick={() => onEditPassword(index, item.name, item.pass)}
          title="Edit password"
        >
          ✏️
        </button>
        <button type="button" className="small success" onClick={() => onGenerate(index)}>
          🎲
        </button>
        <button 
          type="button" 
          className="small danger" 
          onClick={() => {
            if (window.confirm('Are you sure you want to delete this item?')) {
              onDelete(index);
            }
          }}
        >
          🗑️
        </button>
      </div>
    </div>
  );
}

export default function VaultEditor({ token, apiBase, passphrase, onLogout }) {
  const [vault, setVault] = useState({ items: [] });
  const [salt, setSalt] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [masterKeyModal, setMasterKeyModal] = useState({ isOpen: false, itemName: '', resolve: null });
  const [passwordEditModal, setPasswordEditModal] = useState({ isOpen: false, itemIndex: -1, itemName: '', currentPassword: '' });

  // Load and decrypt vault
  useEffect(() => {
    (async () => {
      setLoading(true);
      await ready();
      try {
        const res = await fetch(apiBase + '/api/vault', {
          headers: { Authorization: 'Bearer ' + token },
        });
        
        if (!res.ok) {
          throw new Error('Failed to fetch vault data');
        }
        
        const j = await res.json();

        if (j.blob) {
          const blob = JSON.parse(j.blob);
          let savedSalt = blob.salt;

          if (typeof savedSalt === 'string') savedSalt = await fromBase64(savedSalt);
          if (!(savedSalt instanceof Uint8Array)) throw new Error('Vault salt invalid format');

          setSalt(savedSalt);

          const { key } = await deriveKey(passphrase, savedSalt);
          const ct = await fromBase64(blob.ct);
          const nonce = await fromBase64(blob.nonce);
          const pt = await decryptBlob(key, ct, nonce);
          setVault(pt);
          toast.success('Vault loaded successfully');
        } else {
          // New vault
          setVault({ items: [] });
          toast.info('Welcome! Your vault is ready.');
        }
      } catch (e) {
        console.error('Load error:', e);
        toast.error('Failed to load vault: ' + e.message);
      } finally {
        setLoaded(true);
        setLoading(false);
      }
    })();
  }, [apiBase, passphrase, token]);

  // Filter displayed items
  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return (vault.items || []).filter(it => {
      if (category !== 'All' && (it.category || 'Uncategorized') !== category) return false;
      if (!q) return true;
      return (
        (it.name || '').toLowerCase().includes(q) ||
        (it.user || '').toLowerCase().includes(q)
      );
    });
  }, [vault, query, category]);

  function onChangeItem(i, newItem) {
    const copy = { ...vault, items: [...vault.items] };
    copy.items[i] = newItem;
    setVault(copy);
  }

  function onDelete(i) {
    const copy = { ...vault, items: vault.items.filter((_, idx) => idx !== i) };
    setVault(copy);
  }

  function addItem() {
    const copy = {
      ...vault,
      items: [
        ...(vault.items || []),
        { id: uuidv4(), name: 'New', user: '', pass: '', category: 'Uncategorized' },
      ],
    };
    setVault(copy);
  }

  async function save() {
    if (loading) return;
    
    try {
      setLoading(true);
      
      if (!passphrase || passphrase.trim() === '') {
        toast.error('Passphrase is required for encryption');
        return;
      }

      await ready();

      let saltToSave;
      if (!salt) {
        const { salt: newSalt } = await deriveKey(passphrase, null);
        saltToSave = newSalt;
        setSalt(newSalt);
      } else if (typeof salt === 'string') {
        saltToSave = await fromBase64(salt);
      } else if (salt instanceof Uint8Array) {
        saltToSave = salt;
      } else {
        throw new Error('Invalid salt format during save');
      }

      const { key } = await deriveKey(passphrase, saltToSave);
      const { ct, nonce } = await encryptBlob(key, vault);

      const blob = {
        salt: await toBase64(saltToSave),
        ct: await toBase64(ct),
        nonce: await toBase64(nonce),
      };

      const res = await fetch(apiBase + '/api/vault', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({ blob: JSON.stringify(blob), meta: { ui: 'v2', timestamp: Date.now() } }),
      });

      if (res.ok) {
        toast.success('✅ Vault saved successfully');
      } else {
        const errorData = await res.json();
        toast.error('Save failed: ' + (errorData.error || 'Unknown error'));
      }
    } catch (e) {
      console.error('Save error:', e);
      toast.error('Save failed: ' + e.message);
    } finally {
      setLoading(false);
    }
  }

  function exportVault() {
    const data = JSON.stringify(vault);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vault_export.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.info('Export started');
  }

  async function importVault(e) {
    const f = e.target.files[0];
    if (!f) return;
    const text = await f.text();
    try {
      const parsed = JSON.parse(text);

      if (parsed.salt && parsed.ct && parsed.nonce) {
        let importSalt = parsed.salt;
        if (typeof importSalt === 'string') importSalt = await fromBase64(importSalt);
        setSalt(importSalt);
        toast.success('Encrypted vault blob imported. Please reload to decrypt.');
      } else {
        setSalt(null);
        setVault(parsed);
        toast.success('Imported plaintext vault');
      }
    } catch (err) {
      toast.error('Invalid file format');
    }
  }

  function generatePassword(i, length = 16) {
    // Ensure we have at least one character from each category for strong passwords
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
    
    // Start with one character from each category
    let password = '';
    password += lowercase[Math.floor(Math.random() * lowercase.length)];
    password += uppercase[Math.floor(Math.random() * uppercase.length)];
    password += numbers[Math.floor(Math.random() * numbers.length)];
    password += symbols[Math.floor(Math.random() * symbols.length)];
    
    // Fill the rest randomly
    const allChars = lowercase + uppercase + numbers + symbols;
    for (let k = 4; k < length; k++) {
      password += allChars[Math.floor(Math.random() * allChars.length)];
    }
    
    // Shuffle the password to avoid predictable patterns
    const shuffled = password.split('').sort(() => Math.random() - 0.5).join('');
    
    onChangeItem(i, { ...vault.items[i], pass: shuffled });
    toast.success('🎲 Strong password generated!');
  }

  function logout() {
    if (window.confirm('Are you sure you want to logout?')) {
      setVault({ items: [] });
      toast.info('Logged out successfully');
      onLogout();
    }
  }

  const handleMasterKeyRequest = (itemName) => {
    return new Promise((resolve) => {
      setMasterKeyModal({
        isOpen: true,
        itemName,
        resolve
      });
    });
  };

  const handleMasterKeyVerify = async (enteredKey) => {
    try {
      // Verify that the entered key matches the vault passphrase
      if (enteredKey === passphrase) {
        masterKeyModal.resolve(true);
        return true;
      } else {
        masterKeyModal.resolve(false);
        return false;
      }
    } catch (error) {
      console.error('Master key verification error:', error);
      masterKeyModal.resolve(false);
      return false;
    }
  };

  const closeMasterKeyModal = () => {
    if (masterKeyModal.resolve) {
      masterKeyModal.resolve(false);
    }
    setMasterKeyModal({ isOpen: false, itemName: '', resolve: null });
  };

  const handleEditPassword = (itemIndex, itemName, currentPassword) => {
    setPasswordEditModal({
      isOpen: true,
      itemIndex,
      itemName,
      currentPassword
    });
  };

  const handleSavePassword = (newPassword) => {
    const { itemIndex } = passwordEditModal;
    if (itemIndex >= 0 && itemIndex < vault.items.length) {
      onChangeItem(itemIndex, { ...vault.items[itemIndex], pass: newPassword });
      toast.success('Password updated successfully!');
    }
    setPasswordEditModal({ isOpen: false, itemIndex: -1, itemName: '', currentPassword: '' });
  };

  const closePasswordEditModal = () => {
    setPasswordEditModal({ isOpen: false, itemIndex: -1, itemName: '', currentPassword: '' });
  };

  if (!loaded) {
    return (
      <div className="vault card">
        <div className="centered">
          <div className="spinner"></div>
          <p>Loading your vault...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`vault card ${loading ? 'loading' : ''}`}>
      <div className="toolbar">
        <div>
          <button onClick={addItem} disabled={loading}>
            ➕ Add Item
          </button>
          <button onClick={save} disabled={loading} className="success">
            {loading ? <div className="spinner"></div> : '💾'} Save
          </button>
          <button onClick={exportVault} disabled={loading}>
            📤 Export
          </button>
          <label className="import-btn">
            📥 Import
            <input type="file" onChange={importVault} accept=".json" />
          </label>
        </div>
        <div className="search-controls">
          <input
            placeholder="🔍 Search passwords..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="search-input"
          />
          <select 
            value={category} 
            onChange={e => setCategory(e.target.value)}
            className="category-select"
          >
            <option value="All">📂 All Categories</option>
            {Array.from(new Set((vault.items || []).map(it => it.category || 'Uncategorized'))).map(c => (
              <option key={c} value={c}>
                {c === 'Personal' && '👤'} 
                {c === 'Work' && '💼'} 
                {c === 'Social' && '📱'} 
                {c === 'Finance' && '💳'} 
                {c === 'Shopping' && '🛒'} 
                {c === 'Uncategorized' && '📁'} 
                {c}
              </option>
            ))}
          </select>
          <button className="danger logout-btn" onClick={logout}>
            🚪 Logout
          </button>
        </div>
      </div>
      
      <div className="vault-stats">
        <div className="stats-content">
          <span className="stats-count">
            <strong>{filtered.length}</strong> of <strong>{vault.items?.length || 0}</strong> passwords
          </span>
          {query && <span className="stats-filter">matching "{query}"</span>}
          {category !== 'All' && <span className="stats-category">in {category}</span>}
        </div>
      </div>

      <div className="items">
        {filtered.length === 0 ? (
          <div className="centered" style={{padding: '3rem'}}>
            <p>🔍 No passwords found.</p>
            {query || category !== 'All' ? (
              <button 
                onClick={() => { setQuery(''); setCategory('All'); }}
                className="muted"
              >
                Clear filters
              </button>
            ) : (
              <button onClick={addItem}>Add your first password</button>
            )}
          </div>
        ) : (
          filtered.map((it, idx) => {
            const actualIndex = vault.items.findIndex(item => item.id === it.id);
            return (
              <PasswordRow
                key={it.id || idx}
                item={it}
                index={actualIndex}
                onChange={onChangeItem}
                onDelete={onDelete}
                onGenerate={generatePassword}
                onRequestMasterKey={handleMasterKeyRequest}
                onEditPassword={handleEditPassword}
              />
            );
          })
        )}
      </div>

      <MasterKeyModal
        isOpen={masterKeyModal.isOpen}
        onClose={closeMasterKeyModal}
        onVerify={handleMasterKeyVerify}
        itemName={masterKeyModal.itemName}
      />

      <PasswordEditModal
        isOpen={passwordEditModal.isOpen}
        onClose={closePasswordEditModal}
        onSave={handleSavePassword}
        currentPassword={passwordEditModal.currentPassword}
        itemName={passwordEditModal.itemName}
      />
    </div>
  );
}