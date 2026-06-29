'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FaUserMd, FaUsers, FaCalendarCheck, FaFolder, FaSearch, FaUserCircle, FaClock } from 'react-icons/fa';
import Notification from '@/components/Notification';

export default function DoctorDashboard() {
  const router = useRouter();
  
  // Data states
  const [metrics, setMetrics] = useState({ totalPatients: 0, todaysBookingsCount: 0, totalReports: 0 });
  const [todaysBookings, setTodaysBookings] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  // Search states
  const [patientSearchQuery, setPatientSearchQuery] = useState('');
  const [bookingSearchQuery, setBookingSearchQuery] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('curalink_user');
    const storedRole = localStorage.getItem('curalink_role');

    if (!storedUser || storedRole !== 'doctor') {
      router.replace('/login');
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    fetchDoctorDashboard(todayStr);
  }, [router]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  const fetchDoctorDashboard = async (dateStr) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/doctor/dashboard?date=${dateStr}`);
      const data = await res.json();
      if (res.ok) {
        setMetrics(data.metrics || { totalPatients: 0, todaysBookingsCount: 0, totalReports: 0 });
        setTodaysBookings(data.todaysBookings || []);
        setPatients(data.patients || []);
      } else {
        showNotification(data.error || 'Failed to retrieve dashboard records.', 'error');
      }
    } catch (err) {
      showNotification('Dashboard fetch failure.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const formatSlot12 = (slot24) => {
    const [hourStr, minStr] = slot24.split(':');
    const hour = parseInt(hourStr);
    return `${hour > 12 ? hour - 12 : hour}:${minStr} ${hour >= 12 ? 'PM' : 'AM'}`;
  };

  // Filter bookings
  const filteredBookings = todaysBookings.filter((b) =>
    b.patient_name.toLowerCase().includes(bookingSearchQuery.toLowerCase())
  );

  // Filter patient directory
  const filteredPatients = patients.filter((p) => {
    const name = `${p.first_name || ''} ${p.last_name || ''}`.toLowerCase();
    const email = (p.email || '').toLowerCase();
    const term = patientSearchQuery.toLowerCase();
    return name.includes(term) || email.includes(term);
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Retrieving dashboard data...</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      
      {/* Top Banner */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Clinical Administration Dashboard</h1>
        <p>Overview of clinic bookings, patient charts, and medical document uploads.</p>
      </div>

      {/* Metrics Cards */}
      <div className="dashboard-grid">
        
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '50px', height: '50px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
            <FaUsers size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.1 }}>{metrics.totalPatients}</h2>
            <p style={{ fontSize: '0.85rem', fontWeight: 500 }}>Total Registered Patients</p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '50px', height: '50px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--secondary)' }}>
            <FaCalendarCheck size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.1 }}>{metrics.todaysBookingsCount}</h2>
            <p style={{ fontSize: '0.85rem', fontWeight: 500 }}>Bookings Scheduled Today</p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '50px', height: '50px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)' }}>
            <FaFolder size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.1 }}>{metrics.totalReports}</h2>
            <p style={{ fontSize: '0.85rem', fontWeight: 500 }}>Clinical Documents Vault</p>
          </div>
        </div>

      </div>

      {/* Main Dual-Column Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: '2rem', marginTop: '2rem' }}>
        
        {/* Left Column: Today's Bookings */}
        <section aria-label="Today's Appointments">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Today's Bookings</h2>
            
            {/* Quick search bookings */}
            <div style={{ position: 'relative', width: '200px' }}>
              <FaSearch style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.8rem' }} />
              <input
                type="text"
                className="form-control"
                placeholder="Search today's visits..."
                value={bookingSearchQuery}
                onChange={(e) => setBookingSearchQuery(e.target.value)}
                style={{ padding: '0.4rem 0.5rem 0.4rem 2rem', fontSize: '0.8rem', borderRadius: 'var(--radius-sm)' }}
              />
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem', borderStyle: 'dashed' }}>
              <p>No bookings scheduled for today.</p>
            </div>
          ) : (
            <div className="list-group">
              {filteredBookings.map((booking) => (
                <Link
                  key={booking.id}
                  href={`/doctor/patient/${booking.patient_id}`}
                  className="list-item"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {booking.patient_photo ? (
                      <img
                        src={booking.patient_photo}
                        alt=""
                        style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                    ) : (
                      <FaUserCircle size={40} style={{ color: 'var(--primary)' }} />
                    )}
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text)' }}>
                        {booking.patient_name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        WhatsApp: {booking.patient_phone || 'None'}
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, color: 'var(--primary)', fontSize: '0.85rem' }}>
                    <FaClock /> {formatSlot12(booking.slot)}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Patients Directory */}
        <section aria-label="Patients Directory">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Patient Directory</h2>
            
            {/* Search patients */}
            <div style={{ position: 'relative', width: '200px' }}>
              <FaSearch style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.8rem' }} />
              <input
                type="text"
                className="form-control"
                placeholder="Search patient name..."
                value={patientSearchQuery}
                onChange={(e) => setPatientSearchQuery(e.target.value)}
                style={{ padding: '0.4rem 0.5rem 0.4rem 2rem', fontSize: '0.8rem', borderRadius: 'var(--radius-sm)' }}
              />
            </div>
          </div>

          {filteredPatients.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
              <p>No registered patients found.</p>
            </div>
          ) : (
            <div className="list-group" style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {filteredPatients.map((p) => {
                const displayName = `${p.first_name || ''} ${p.last_name || ''}`.trim() || p.email;
                return (
                  <Link
                    key={p.id}
                    href={`/doctor/patient/${p.id}`}
                    className="list-item"
                    style={{ padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {p.photo ? (
                        <img
                          src={p.photo}
                          alt=""
                          style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
                        />
                      ) : (
                        <FaUserCircle size={32} style={{ color: 'var(--primary)' }} />
                      )}
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text)' }}>
                          {displayName}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {p.email}
                        </div>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)' }}>
                      View Chart &rarr;
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

      </div>

      {/* Floating Notifications */}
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
