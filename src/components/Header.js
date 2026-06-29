'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { FaUserCircle, FaSignOutAlt, FaBars, FaTimes, FaStethoscope } from 'react-icons/fa';

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    // Load session info on mount
    const storedUser = localStorage.getItem('vaidya_user');
    const storedRole = localStorage.getItem('vaidya_role');
    if (storedUser && storedRole) {
      setUser(JSON.parse(storedUser));
      setRole(storedRole);
    }
  }, [pathname]); // Reload when path changes

  const handleLogout = () => {
    localStorage.removeItem('vaidya_user');
    localStorage.removeItem('vaidya_role');
    setUser(null);
    setRole(null);
    setMenuOpen(false);
    router.push('/login');
  };

  const isActive = (path) => {
    return pathname === path ? 'active' : '';
  };

  return (
    <header className="header-wrap" role="banner">
      <div className="container header-container">
        <Link href="/" className="logo" aria-label="Vaidya Home">
          <FaStethoscope aria-hidden="true" /> Vai<span>dya</span>
        </Link>

        {user && (
          <>
            <button
              className="menu-btn"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <FaTimes /> : <FaBars />}
            </button>

            <nav className={`nav-links ${menuOpen ? 'open' : ''}`} role="navigation">
              {role === 'patient' && (
                <>
                  <Link
                    href="/patient/dashboard"
                    className={`nav-link ${isActive('/patient/dashboard')}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/patient/reports"
                    className={`nav-link ${isActive('/patient/reports')}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    Reports
                  </Link>
                  <Link
                    href="/patient/profile"
                    className={`nav-link ${isActive('/patient/profile')}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    Profile
                  </Link>
                </>
              )}

              {role === 'doctor' && (
                <>
                  <Link
                    href="/doctor/dashboard"
                    className={`nav-link ${isActive('/doctor/dashboard')}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                </>
              )}

              <div className="user-profile-nav" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginLeft: 'auto' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  {role === 'doctor' ? 'Dr. Admin' : `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email}
                </span>
                {user.photo ? (
                  <img
                    src={user.photo}
                    alt="Profile Avatar"
                    style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <FaUserCircle size={28} className="user-avatar" style={{ color: 'var(--primary)' }} />
                )}
                <button
                  onClick={handleLogout}
                  className="btn btn-outline"
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', gap: '0.3rem' }}
                  aria-label="Logout"
                >
                  <FaSignOutAlt /> Logout
                </button>
              </div>
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
