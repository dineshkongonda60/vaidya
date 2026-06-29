'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FaCalendarPlus, FaCalendarAlt, FaFileMedical, FaClock, FaEdit, FaTimesCircle, FaPlus } from 'react-icons/fa';
import Notification from '@/components/Notification';

export default function PatientDashboard() {
  const router = useRouter();
  
  // Session states
  const [user, setUser] = useState(null);
  
  // Data states
  const [appointments, setAppointments] = useState([]);
  const [reportsCount, setReportsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  // Modal states
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [modalMode, setModalMode] = useState('book'); // 'book' or 'reschedule'
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  
  // Booking Form states
  const [bookingDate, setBookingDate] = useState('');
  const [bookedSlots, setBookedSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [bookingSubmitLoading, setBookingSubmitLoading] = useState(false);

  // Load patient data
  useEffect(() => {
    const storedUser = localStorage.getItem('vaidya_user');
    const storedRole = localStorage.getItem('vaidya_role');

    if (!storedUser || storedRole !== 'patient') {
      router.replace('/login');
      return;
    }

    const patientObj = JSON.parse(storedUser);
    setUser(patientObj);
    fetchDashboardData(patientObj.id);
  }, [router]);

  // Fetch taken slots when date changes
  useEffect(() => {
    if (bookingDate) {
      fetchBookedSlots(bookingDate);
    }
  }, [bookingDate]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  const fetchDashboardData = async (patientId) => {
    setLoading(true);
    try {
      // 1. Fetch appointments
      const resApts = await fetch(`/api/appointments?patient_id=${patientId}`);
      const dataApts = await resApts.json();
      
      // 2. Fetch reports
      const resReports = await fetch(`/api/reports?patient_id=${patientId}`);
      const dataReports = await resReports.json();

      if (resApts.ok && resReports.ok) {
        setAppointments(dataApts.appointments || []);
        setReportsCount((dataReports.reports || []).length);
      }
    } catch (err) {
      showNotification('Failed to retrieve dashboard records.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchBookedSlots = async (date) => {
    try {
      const res = await fetch(`/api/appointments?date=${date}`);
      const data = await res.json();
      if (res.ok) {
        setBookedSlots(data.bookedSlots || []);
      }
    } catch (err) {
      showNotification('Could not retrieve available time slots.', 'error');
    }
  };

  // Generate 15-minute time slots
  // Morning: 11:00 AM to 2:00 PM (11:00 to 13:45)
  // Afternoon: 3:30 PM to 6:00 PM (15:30 to 17:45)
  const getSlotsList = () => {
    const slots = [];
    
    // Morning Slots
    for (let hour = 11; hour < 14; hour++) {
      for (let min = 0; min < 60; min += 15) {
        const time24 = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
        const time12 = `${hour > 12 ? hour - 12 : hour}:${min.toString().padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
        slots.push({ time24, time12 });
      }
    }
    
    // Afternoon Slots
    // 15:30, 15:45
    slots.push({ time24: '15:30', time12: '3:30 PM' });
    slots.push({ time24: '15:45', time12: '3:45 PM' });
    
    // 16:00 to 17:45
    for (let hour = 16; hour < 18; hour++) {
      for (let min = 0; min < 60; min += 15) {
        const time24 = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
        const time12 = `${hour - 12}:${min.toString().padStart(2, '0')} PM`;
        slots.push({ time24, time12 });
      }
    }

    return slots;
  };

  const handleOpenBooking = () => {
    setModalMode('book');
    setSelectedAppointment(null);
    setBookingDate(new Date().toISOString().split('T')[0]); // Default to today
    setSelectedSlot('');
    setShowBookingModal(true);
  };

  const handleOpenReschedule = (appointment) => {
    setModalMode('reschedule');
    setSelectedAppointment(appointment);
    setBookingDate(appointment.date);
    setSelectedSlot(appointment.slot);
    setShowBookingModal(true);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!bookingDate || !selectedSlot) {
      showNotification('Please select a date and an available slot.', 'error');
      return;
    }

    setBookingSubmitLoading(true);

    if (modalMode === 'book') {
      try {
        const res = await fetch('/api/appointments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            patientId: user.id,
            date: bookingDate,
            slot: selectedSlot,
          }),
        });

        const data = await res.json();
        
        if (!res.ok) {
          showNotification(data.error || 'Failed to book appointment', 'error');
          setBookingSubmitLoading(false);
          return;
        }

        showNotification('Appointment booked successfully!', 'success');
        setShowBookingModal(false);
        fetchDashboardData(user.id);
      } catch (err) {
        showNotification('Failed to submit booking.', 'error');
      } finally {
        setBookingSubmitLoading(false);
      }
    } else {
      // Reschedule Mode
      try {
        const res = await fetch('/api/appointments', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            appointmentId: selectedAppointment.id,
            newDate: bookingDate,
            newSlot: selectedSlot,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          showNotification(data.error || 'Failed to reschedule appointment', 'error');
          setBookingSubmitLoading(false);
          return;
        }

        showNotification('Appointment rescheduled successfully!', 'success');
        setShowBookingModal(false);
        fetchDashboardData(user.id);
      } catch (err) {
        showNotification('Failed to submit changes.', 'error');
      } finally {
        setBookingSubmitLoading(false);
      }
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;

    try {
      const res = await fetch('/api/appointments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentId,
          status: 'cancelled',
        }),
      });

      if (res.ok) {
        showNotification('Appointment cancelled.', 'success');
        fetchDashboardData(user.id);
      } else {
        showNotification('Could not cancel appointment.', 'error');
      }
    } catch (err) {
      showNotification('Cancellation error.', 'error');
    }
  };

  // Date helpers
  const todayStr = new Date().toISOString().split('T')[0];
  const upcomingApts = appointments.filter(
    (a) => a.status === 'upcoming' && a.date >= todayStr
  );
  const pastApts = appointments.filter(
    (a) => a.status !== 'cancelled' && (a.date < todayStr || a.status === 'completed')
  );

  const formatSlot12 = (slot24) => {
    const [hourStr, minStr] = slot24.split(':');
    const hour = parseInt(hourStr);
    return `${hour > 12 ? hour - 12 : hour}:${minStr} ${hour >= 12 ? 'PM' : 'AM'}`;
  };

  if (loading || !user) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Retrieving dashboard data...</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      
      {/* Dashboard Top Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>
            Welcome, {user.first_name || 'Valued'} {user.last_name || 'Patient'}
          </h1>
          <p>Access your medical appointments and upload history.</p>
        </div>
        <button onClick={handleOpenBooking} className="btn btn-primary" style={{ gap: '0.5rem' }}>
          <FaPlus /> Book New Appointment
        </button>
      </div>

      {/* Analytics Cards */}
      <div className="dashboard-grid">
        
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '50px', height: '50px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
            <FaCalendarPlus size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.1 }}>{upcomingApts.length}</h2>
            <p style={{ fontSize: '0.85rem', fontWeight: 500 }}>Upcoming Bookings</p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '50px', height: '50px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--secondary)' }}>
            <FaCalendarAlt size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.1 }}>{pastApts.length}</h2>
            <p style={{ fontSize: '0.85rem', fontWeight: 500 }}>Past Appointments</p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '50px', height: '50px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)' }}>
            <FaFileMedical size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.1 }}>{reportsCount}</h2>
            <p style={{ fontSize: '0.85rem', fontWeight: 500 }}>Uploaded Reports</p>
          </div>
        </div>

      </div>

      {/* Main Lists Section */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem', marginTop: '2rem' }}>
        
        {/* Left Column: Upcoming appointments */}
        <section aria-label="Upcoming Appointments">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Upcoming Schedule</h2>
          </div>

          {upcomingApts.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem', borderStyle: 'dashed' }}>
              <FaCalendarAlt size={40} style={{ color: 'var(--text-muted)', marginBottom: '1rem', opacity: 0.5 }} />
              <p style={{ marginBottom: '1rem' }}>No upcoming bookings scheduled.</p>
              <button onClick={handleOpenBooking} className="btn btn-outline" style={{ fontSize: '0.85rem' }}>
                Schedule your first visit
              </button>
            </div>
          ) : (
            <div className="list-group">
              {upcomingApts.map((apt) => (
                <div key={apt.id} className="list-item">
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                      <FaClock />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                        {new Date(apt.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        Slot: {formatSlot12(apt.slot)}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => handleOpenReschedule(apt)}
                      className="btn btn-outline"
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', gap: '0.3rem' }}
                      aria-label={`Reschedule appointment on ${apt.date}`}
                    >
                      <FaEdit /> Reschedule
                    </button>
                    <button
                      onClick={() => handleCancelAppointment(apt.id)}
                      className="btn btn-outline"
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', gap: '0.3rem', color: 'var(--danger)', borderColor: 'var(--border)' }}
                      aria-label={`Cancel appointment on ${apt.date}`}
                    >
                      <FaTimesCircle /> Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Past History */}
        <section aria-label="Visit History">
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem' }}>Visit History</h2>
          
          {pastApts.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
              <p style={{ fontSize: '0.85rem' }}>No past visits on record.</p>
            </div>
          ) : (
            <div className="list-group">
              {pastApts.map((apt) => (
                <div key={apt.id} className="list-item" style={{ opacity: 0.85 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                      {new Date(apt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Completed slot: {formatSlot12(apt.slot)}
                    </div>
                  </div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--secondary)' }}>
                    Completed
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>

      {/* Booking / Rescheduling Modal */}
      {showBookingModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal-content">
            <div className="modal-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 id="modal-title" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                  {modalMode === 'book' ? 'Schedule Appointment' : 'Reschedule Appointment'}
                </h3>
                <button
                  onClick={() => setShowBookingModal(false)}
                  style={{ color: 'var(--text-muted)', padding: '0.25rem' }}
                  aria-label="Close modal"
                >
                  <FaTimesCircle size={20} />
                </button>
              </div>

              <form onSubmit={handleBookingSubmit}>
                
                {/* Select Date */}
                <div className="form-group">
                  <label className="form-label">Choose Appointment Date</label>
                  <input
                    type="date"
                    className="form-control"
                    min={new Date().toISOString().split('T')[0]} // Cannot book past dates
                    value={bookingDate}
                    onChange={(e) => {
                      setBookingDate(e.target.value);
                      setSelectedSlot(''); // Clear selected slot when date changes
                    }}
                    required
                  />
                </div>

                {/* Slots Selector */}
                {bookingDate && (
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Select Available Time Slot (15-min intervals)</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                        Strikethrough slots are booked
                      </span>
                    </label>
                    
                    <div className="slots-grid">
                      {getSlotsList().map(({ time24, time12 }) => {
                        const isTaken = bookedSlots.includes(time24);
                        const isCurrentSlot = selectedSlot === time24;
                        return (
                          <button
                            key={time24}
                            type="button"
                            disabled={isTaken}
                            className={`slot-btn ${isCurrentSlot ? 'selected' : ''}`}
                            onClick={() => setSelectedSlot(time24)}
                            aria-label={`Time slot ${time12}`}
                            aria-selected={isCurrentSlot}
                          >
                            {time12}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={bookingSubmitLoading || !selectedSlot}
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '1rem' }}
                >
                  {bookingSubmitLoading
                    ? 'Saving Appointment...'
                    : modalMode === 'book'
                    ? 'Confirm Booking'
                    : 'Update Appointment'}
                </button>

              </form>
            </div>
          </div>
        </div>
      )}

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
