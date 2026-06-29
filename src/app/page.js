'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FaHeartbeat, FaUserMd, FaUserAstronaut, FaSpinner } from 'react-icons/fa';

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check login status in localStorage
    const storedUser = localStorage.getItem('curalink_user');
    const storedRole = localStorage.getItem('curalink_role');

    if (storedUser && storedRole) {
      if (storedRole === 'doctor') {
        router.replace('/doctor/dashboard');
      } else if (storedRole === 'patient') {
        // If patient is logged in, check if onboarded
        try {
          const userObj = JSON.parse(storedUser);
          if (userObj.onboarded) {
            router.replace('/patient/dashboard');
          } else {
            router.replace('/patient/profile');
          }
        } catch (e) {
          router.replace('/login');
        }
      }
    } else {
      router.replace('/login');
    }
  }, [router]);

  return (
    <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: '60vh', flexDirection: 'column', gap: '1.5rem' }}>
      <FaHeartbeat size={64} style={{ color: 'var(--primary)', animation: 'pulse 1.5s infinite' }} />
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-muted)' }}>
        <FaSpinner style={{ animation: 'spin 1s linear infinite', marginRight: '0.5rem' }} /> Loading Vaidya...
      </h1>
      <style jsx global>{`
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
