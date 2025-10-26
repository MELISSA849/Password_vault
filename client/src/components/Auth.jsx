import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';

export default function Auth({ onToken, apiBase }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [usernameStatus, setUsernameStatus] = useState({ checking: false, available: null, message: '' });
  
  // Debounced username availability check
  const checkUsernameAvailability = useCallback(
    async (usernameToCheck) => {
      if (!usernameToCheck || usernameToCheck.length < 3 || mode === 'login') {
        setUsernameStatus({ checking: false, available: null, message: '' });
        return;
      }

      setUsernameStatus({ checking: true, available: null, message: 'Checking availability...' });

      try {
        const res = await fetch(`${apiBase}/api/auth/check-username/${encodeURIComponent(usernameToCheck)}`);
        const data = await res.json();

        setUsernameStatus({
          checking: false,
          available: data.available,
          message: data.message || (data.available ? 'Username is available!' : 'Username is taken'),
          suggestion: data.suggestion
        });
      } catch (error) {
        setUsernameStatus({
          checking: false,
          available: null,
          message: 'Unable to check availability'
        });
      }
    },
    [apiBase, mode]
  );

  // Debounce username checking
  useEffect(() => {
    if (mode === 'register' && username.trim()) {
      const timer = setTimeout(() => {
        checkUsernameAvailability(username.trim().toLowerCase());
      }, 500);

      return () => clearTimeout(timer);
    } else {
      setUsernameStatus({ checking: false, available: null, message: '' });
    }
  }, [username, mode, checkUsernameAvailability]);

  async function submit(e) {
    e.preventDefault();
    
    // Prevent registration if username is not available
    if (mode === 'register' && usernameStatus.available === false) {
      toast.error('Please choose a different username');
      return;
    }

    const url = apiBase + (mode === 'login' ? '/api/auth/login' : '/api/auth/register');
    
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      });
      
      const j = await res.json();
      
      if (res.ok) {
        toast.success(j.message || (mode === 'login' ? 'Logged in successfully!' : 'Account created successfully!'));
        onToken(j.token);
      } else {
        toast.error(j.error || 'Error');
        
        // Show suggestion if provided
        if (j.suggestion) {
          setTimeout(() => {
            toast.info(`Suggestion: ${j.suggestion}`);
          }, 1000);
        }
      }
    } catch (err) {
      toast.error('Network error');
    }
  }

  function handleUsernameChange(e) {
    const newUsername = e.target.value;
    setUsername(newUsername);
  }
  
  return (
    <div className='auth card'>
      <h2>{mode === 'login' ? '🔐 Login' : '👤 Create Account'}</h2>
      <form onSubmit={submit}>
        <div className="input-group">
          <input 
            placeholder={mode === 'login' ? 'Username' : 'Choose a username'} 
            value={username} 
            onChange={handleUsernameChange}
            className={`${mode === 'register' ? (usernameStatus.available === true ? 'input-success' : usernameStatus.available === false ? 'input-error' : '') : ''}`}
            required
          />
          {mode === 'register' && username.length >= 3 && (
            <div className={`username-status ${usernameStatus.available === true ? 'status-success' : usernameStatus.available === false ? 'status-error' : 'status-checking'}`}>
              {usernameStatus.checking ? (
                <span>🔍 {usernameStatus.message}</span>
              ) : usernameStatus.available === true ? (
                <span>✅ {usernameStatus.message}</span>
              ) : usernameStatus.available === false ? (
                <span>❌ {usernameStatus.message}{usernameStatus.suggestion && <><br />💡 Try: <strong>{usernameStatus.suggestion}</strong></>}</span>
              ) : null}
            </div>
          )}
        </div>
        
        <input 
          placeholder={mode === 'login' ? 'Password' : 'Create a strong password (8+ characters)'} 
          type='password' 
          value={password} 
          onChange={e => setPassword(e.target.value)}
          minLength={mode === 'register' ? 8 : undefined}
          required
        />
        
        {mode === 'register' && (
          <div className="help-text">
            <p>📝 Username requirements:</p>
            <ul>
              <li>3-30 characters long</li>
              <li>Letters, numbers, and underscores only</li>
              <li>Must be unique (case-insensitive)</li>
            </ul>
          </div>
        )}
        
        <div className='auth-actions'>
          <button 
            type='submit'
            disabled={mode === 'register' && (usernameStatus.checking || usernameStatus.available === false)}
          >
            {mode === 'login' ? '🚪 Login' : '🎉 Create Account'}
          </button>
          <button 
            type='button' 
            className='muted' 
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setUsernameStatus({ checking: false, available: null, message: '' });
            }}
          >
            {mode === 'login' ? 'Need an account?' : 'Already have an account?'}
          </button>
        </div>
      </form>
    </div>
  );
}
