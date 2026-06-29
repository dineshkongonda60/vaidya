'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FaUserMd, FaUserCheck, FaGoogle, FaEnvelope, FaLock, FaStethoscope, FaArrowLeft, FaUndo } from 'react-icons/fa';
import Notification from '@/components/Notification';

export default function Login() {
  const router = useRouter();
  
  // Navigation states
  const [activeTab, setActiveTab] = useState('patient'); // 'patient' or 'doctor'
  const [mode, setMode] = useState('login'); // 'login', 'register', or 'reset'
  
  // Form input states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Doctor/Admin credentials
  const [doctorUsername, setDoctorUsername] = useState('');
  const [doctorPassword, setDoctorPassword] = useState('');

  // Status & notifications
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  // Clear states when toggling tabs
  useEffect(() => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setDoctorUsername('');
    setDoctorPassword('');
    setMode('login');
  }, [activeTab]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  const handlePatientSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (mode === 'login') {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        
        const data = await res.json();
        
        if (!res.ok) {
          showNotification(data.error || 'Invalid credentials', 'error');
          setLoading(false);
          return;
        }

        // Store session
        localStorage.setItem('vaidya_user', JSON.stringify(data.user));
        localStorage.setItem('vaidya_role', 'patient');
        
        showNotification('Login successful!', 'success');
        
        // Redirect to profile if not onboarded, else dashboard
        setTimeout(() => {
          if (data.user.onboarded) {
            router.push('/patient/dashboard');
          } else {
            router.push('/patient/profile');
          }
        }, 800);
      } catch (err) {
        showNotification('Something went wrong. Please try again.', 'error');
        setLoading(false);
      }
    } else if (mode === 'register') {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        
        const data = await res.json();

        if (res.status === 409) {
          // Email already registered, prompt for password reset
          showNotification('This email is already registered. Please login or reset your password.', 'warning');
          setMode('reset');
          setLoading(false);
          return;
        }

        if (!res.ok) {
          showNotification(data.error || 'Registration failed', 'error');
          setLoading(false);
          return;
        }

        // Auto login on successful registration
        localStorage.setItem('vaidya_user', JSON.stringify(data.user));
        localStorage.setItem('vaidya_role', 'patient');
        
        showNotification('Account created successfully!', 'success');
        
        setTimeout(() => {
          router.push('/patient/profile'); // Force onboarding profile details
        }, 1000);
      } catch (err) {
        showNotification('Something went wrong during registration.', 'error');
        setLoading(false);
      }
    } else if (mode === 'reset') {
      if (password !== confirmPassword) {
        showNotification('Passwords do not match.', 'error');
        setLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/auth/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();

        if (!res.ok) {
          showNotification(data.error || 'Password reset failed', 'error');
          setLoading(false);
          return;
        }

        showNotification('Password updated successfully. You can now login!', 'success');
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setLoading(false);
      } catch (err) {
        showNotification('Error resetting password.', 'error');
        setLoading(false);
      }
    }
  };

  const handleDoctorSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: doctorUsername, password: doctorPassword }),
      });
      
      const data = await res.json();

      if (!res.ok) {
        showNotification(data.error || 'Invalid credentials', 'error');
        setLoading(false);
        return;
      }

      localStorage.setItem('vaidya_user', JSON.stringify(data.user));
      localStorage.setItem('vaidya_role', 'doctor');

      showNotification('Doctor logged in!', 'success');

      setTimeout(() => {
        router.push('/doctor/dashboard');
      }, 800);
    } catch (err) {
      showNotification('Authentication error.', 'error');
      setLoading(false);
    }
  };

  const handleGoogleSignUp = () => {
    showNotification('Google Sign-In is simulated. Generating random credentials...', 'success');
    // Simulate standard registration with a mock google account
    setLoading(true);
    const mockEmail = `user.${Math.floor(Math.random() * 10000)}@gmail.com`;
    const mockPassword = 'GoogleUserPassword123';
    
    setTimeout(async () => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: mockEmail, password: mockPassword }),
        });
        const data = await res.json();
        
        localStorage.setItem('vaidya_user', JSON.stringify(data.user));
        localStorage.setItem('vaidya_role', 'patient');
        showNotification(`Signed up with Google: ${mockEmail}`, 'success');
        router.push('/patient/profile');
      } catch (err) {
        setLoading(false);
      }
    }, 1000);
  };

  return (
    <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', padding: '2rem 0' }}>
      <div className="card" style={{ width: '100%', maxWidth: '420px', padding: '2rem' }}>
        
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '60px', height: '60px', borderRadius: '50%', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', marginBottom: '0.75rem' }}>
            <FaStethoscope size={32} />
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>
            Vai<span style={{ color: 'var(--secondary)' }}>dya</span>
          </h1>
          <p style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>Smart Medical Portal</p>
        </div>

        {/* Form Selector Tabs */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1.5rem', backgroundColor: 'var(--background)', padding: '0.25rem', borderRadius: 'var(--radius-md)' }}>
          <button
            onClick={() => setActiveTab('patient')}
            style={{
              padding: '0.5rem 0',
              fontWeight: 600,
              fontSize: '0.85rem',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: activeTab === 'patient' ? 'var(--surface)' : 'transparent',
              color: activeTab === 'patient' ? 'var(--primary)' : 'var(--text-muted)',
              boxShadow: activeTab === 'patient' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            Patient Portal
          </button>
          <button
            onClick={() => setActiveTab('doctor')}
            style={{
              padding: '0.5rem 0',
              fontWeight: 600,
              fontSize: '0.85rem',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: activeTab === 'doctor' ? 'var(--surface)' : 'transparent',
              color: activeTab === 'doctor' ? 'var(--primary)' : 'var(--text-muted)',
              boxShadow: activeTab === 'doctor' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            Clinical Staff
          </button>
        </div>

        {activeTab === 'patient' ? (
          /* Patient Forms */
          <form onSubmit={handlePatientSubmit}>
            {mode === 'login' && (
              <>
                <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FaUserCheck size={16} /> Patient Login
                </h2>
                
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div style={{ position: 'relative' }}>
                    <FaEnvelope style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.9rem' }} />
                    <input
                      type="email"
                      className="form-control"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{ paddingLeft: '2.5rem' }}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div style={{ position: 'relative' }}>
                    <FaLock style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.9rem' }} />
                    <input
                      type="password"
                      className="form-control"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{ paddingLeft: '2.5rem' }}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '0.5rem' }}
                >
                  {loading ? 'Logging In...' : 'Log In'}
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginTop: '1rem' }}>
                  <button type="button" onClick={() => setMode('reset')} style={{ color: 'var(--primary)', fontWeight: 600 }}>
                    Forgot password?
                  </button>
                  <button type="button" onClick={() => setMode('register')} style={{ color: 'var(--primary)', fontWeight: 600 }}>
                    Register new account
                  </button>
                </div>

                {/* Google Sign-in Alternative */}
                <div style={{ margin: '1.5rem 0', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ height: '1px', flex: 1, backgroundColor: 'var(--border)' }}></span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>or</span>
                  <span style={{ height: '1px', flex: 1, backgroundColor: 'var(--border)' }}></span>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignUp}
                  className="btn btn-outline"
                  style={{ width: '100%', gap: '0.75rem', fontWeight: 600 }}
                >
                  <FaGoogle style={{ color: '#ea4335' }} /> Continue with Google
                </button>
              </>
            )}

            {mode === 'register' && (
              <>
                <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Patient Registration</h2>
                
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-secondary"
                  style={{ width: '100%', marginTop: '0.5rem' }}
                >
                  {loading ? 'Creating Account...' : 'Sign Up'}
                </button>

                <div style={{ textAlign: 'center', fontSize: '0.8rem', marginTop: '1rem' }}>
                  Already have an account?{' '}
                  <button type="button" onClick={() => setMode('login')} style={{ color: 'var(--primary)', fontWeight: 600 }}>
                    Log In
                  </button>
                </div>
              </>
            )}

            {mode === 'reset' && (
              <>
                <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FaUndo size={14} /> Reset Password
                </h2>
                <p style={{ fontSize: '0.8rem', marginBottom: '1.25rem' }}>Enter your email and your new desired password.</p>

                <div className="form-group">
                  <label className="form-label">Registered Email</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '0.5rem' }}
                >
                  {loading ? 'Resetting Password...' : 'Save New Password'}
                </button>

                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="btn btn-outline"
                  style={{ width: '100%', marginTop: '0.5rem', gap: '0.5rem' }}
                >
                  <FaArrowLeft size={12} /> Back to Login
                </button>
              </>
            )}
          </form>
        ) : (
          /* Doctor/Staff Form */
          <form onSubmit={handleDoctorSubmit}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FaUserMd /> Clinician Login
            </h2>
            <p style={{ fontSize: '0.8rem', marginBottom: '1.25rem' }}>Direct clinician access using default admin credentials.</p>

            <div className="form-group">
              <label className="form-label">Staff Username</label>
              <input
                type="text"
                className="form-control"
                placeholder="Admin"
                value={doctorUsername}
                onChange={(e) => setDoctorUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Clinical Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="Admin"
                value={doctorPassword}
                onChange={(e) => setDoctorPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              {loading ? 'Authenticating...' : 'Access Staff Portal'}
            </button>
          </form>
        )}
      </div>

      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}
    </div>
  );
}
