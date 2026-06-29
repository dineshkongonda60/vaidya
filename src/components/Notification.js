'use client';

import { useEffect } from 'react';
import { FaCheckCircle, FaExclamationCircle, FaTimes } from 'react-icons/fa';

export default function Notification({ message, type = 'success', onClose, duration = 4000 }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const borderColors = {
    success: 'var(--secondary)',
    error: 'var(--danger)',
    warning: 'var(--warning)',
  };

  return (
    <div
      className="alert-toast"
      style={{ borderLeftColor: borderColors[type] || 'var(--secondary)' }}
      role="alert"
    >
      {type === 'success' && <FaCheckCircle style={{ color: 'var(--secondary)', flexShrink: 0 }} />}
      {(type === 'error' || type === 'warning') && (
        <FaExclamationCircle style={{ color: type === 'error' ? 'var(--danger)' : 'var(--warning)', flexShrink: 0 }} />
      )}
      <div style={{ flex: 1, fontSize: '0.9rem', fontWeight: 500 }}>
        {message}
      </div>
      <button
        onClick={onClose}
        style={{ color: 'var(--text-muted)', display: 'flex', padding: '0.2rem' }}
        aria-label="Close notification"
      >
        <FaTimes size={14} />
      </button>
    </div>
  );
}
