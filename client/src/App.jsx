import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Auth from './components/Auth';
import VaultEditor from './components/VaultEditor';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

function PassphraseInput({ onPassphrase }) {
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!passphrase.trim()) {
      setError('Passphrase is required');
      return;
    }
    if (passphrase.length < 8) {
      setError('Passphrase must be at least 8 characters');
      return;
    }
    onPassphrase(passphrase);
  }

  return (
    <div className='centered'>
      <div className='card' style={{maxWidth: '400px'}}>
        <h3>🔐 Enter Vault Passphrase</h3>
        <form onSubmit={handleSubmit}>
          <input 
            type='password' 
            placeholder='Enter your passphrase'
            value={passphrase}
            onChange={e => {
              setPassphrase(e.target.value);
              setError('');
            }}
            autoFocus
          />
          {error && <p className='error'>{error}</p>}
          <button type='submit'>Unlock Vault</button>
        </form>
        <p className='help-text'>
          This passphrase encrypts your vault locally. Make sure it's strong and memorable.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [passphrase, setPassphrase] = useState('');
  
  function onToken(t) {
    localStorage.setItem('token', t);
    setToken(t);
  }

  function onLogout() {
    localStorage.removeItem('token');
    setToken(null);
    setPassphrase('');
  }
  
  return (
    <ErrorBoundary>
      <Router>
        <div className="app">
          <Routes>
            <Route 
              path="/login" 
              element={
                !token ? (
                  <Auth onToken={onToken} apiBase={API_BASE} />
                ) : (
                  <Navigate to="/" replace />
                )
              } 
            />
            <Route 
              path="/" 
              element={
                !token ? (
                  <Navigate to="/login" replace />
                ) : !passphrase ? (
                  <PassphraseInput onPassphrase={setPassphrase} />
                ) : (
                  <VaultEditor 
                    token={token} 
                    apiBase={API_BASE} 
                    passphrase={passphrase}
                    onLogout={onLogout}
                  />
                )
              } 
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastContainer 
            position='top-right' 
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme='dark'
          />
        </div>
      </Router>
    </ErrorBoundary>
  );
}
