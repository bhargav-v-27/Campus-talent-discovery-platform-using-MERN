import React, { useState } from 'react';
import axios from 'axios';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { KeyRound, Eye, EyeOff } from 'lucide-react';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) return setError('Passwords do not match.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');

    setLoading(true);
    try {
      await axios.post(`http://localhost:5000/api/auth/reset-password/${token}`, { password });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="auth-page">
        <div className="auth-card glass-panel" style={{ textAlign: 'center', maxWidth: '420px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🎉</div>
          <h1 style={{ color: '#10b981' }}>Password Reset!</h1>
          <p style={{ color: 'var(--text-muted)' }}>Your password has been updated successfully.</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Redirecting to login in 3 seconds...</p>
          <Link to="/login" className="btn-primary" style={{ display: 'inline-block', marginTop: '16px', textDecoration: 'none', color: '#fff' }}>
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card glass-panel" style={{ maxWidth: '440px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <KeyRound size={22} color="#fff" />
          </div>
          <h1 style={{ margin: 0, fontSize: '1.8rem' }}>Reset Password</h1>
        </div>
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
          Enter your new password below.
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            New Password
            <div style={{ position: 'relative' }}>
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                required
                style={{ paddingRight: '44px' }}
              />
              <button
                type="button"
                onClick={() => setShowPw(p => !p)}
                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <label>
            Confirm Password
            <input
              type={showPw ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repeat new password"
              required
            />
          </label>

          {/* Password strength indicator */}
          {password && (
            <div>
              <div style={{ display: 'flex', gap: '4px', marginTop: '-8px' }}>
                {[1,2,3,4].map(i => (
                  <div key={i} style={{ flex: 1, height: '4px', borderRadius: '2px', background: password.length >= i * 3 ? (password.length >= 10 ? '#10b981' : password.length >= 6 ? '#f59e0b' : '#ef4444') : 'rgba(255,255,255,0.1)' }} />
                ))}
              </div>
              <p style={{ fontSize: '0.78rem', color: password.length >= 10 ? '#10b981' : password.length >= 6 ? '#f59e0b' : '#ef4444', margin: '4px 0 0 0' }}>
                {password.length >= 10 ? 'Strong password' : password.length >= 6 ? 'Moderate password' : 'Weak — use 6+ characters'}
              </p>
            </div>
          )}

          {error && (
            <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '8px', padding: '12px 16px', color: '#ef4444', fontSize: '0.9rem' }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>

        <p className="auth-note" style={{ marginTop: '16px' }}>
          <Link to="/login">← Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPassword;
