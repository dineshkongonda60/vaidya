'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FaUser, FaSave, FaUserCircle, FaSpinner, FaCalendar, FaPhone, FaVenusMars } from 'react-icons/fa';
import Notification from '@/components/Notification';

export default function PatientProfile() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  
  // Profile form states
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [phone, setPhone] = useState('');
  const [photoBase64, setPhotoBase64] = useState('');
  
  // Status states
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('curalink_user');
    const storedRole = localStorage.getItem('curalink_role');

    if (!storedUser || storedRole !== 'patient') {
      router.replace('/login');
      return;
    }

    const patientObj = JSON.parse(storedUser);
    setUser(patientObj);
    
    // Set initial values
    setFirstName(patientObj.first_name || '');
    setLastName(patientObj.last_name || '');
    setDob(patientObj.dob || '');
    setGender(patientObj.gender || '');
    setPhone(patientObj.phone || '');
    setPhotoBase64(patientObj.photo || '');
    
    setLoading(false);
  }, [router]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  // Age calculation helper
  const calculateAge = (dobString) => {
    if (!dobString) return null;
    const birthDate = new Date(dobString);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // Convert profile avatar to base64
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 800000) {
      showNotification('Avatar photo exceeds 800KB. Please choose a smaller image.', 'error');
      e.target.value = null;
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoBase64(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!firstName || !lastName || !dob || !gender || !phone) {
      showNotification('All onboarding profile details are required.', 'error');
      return;
    }

    setSaveLoading(true);

    try {
      const res = await fetch('/api/patient/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: user.id,
          first_name: firstName,
          last_name: lastName,
          dob,
          gender,
          phone,
          photo: photoBase64,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showNotification(data.error || 'Failed to update profile', 'error');
        setSaveLoading(false);
        return;
      }

      // Update localStorage session
      localStorage.setItem('curalink_user', JSON.stringify(data.patient));
      setUser(data.patient);
      
      showNotification('Profile updated successfully!', 'success');
      
      // Redirect to dashboard if they were not onboarded previously
      setTimeout(() => {
        router.push('/patient/dashboard');
      }, 800);
    } catch (err) {
      showNotification('Network save error.', 'error');
    } finally {
      setSaveLoading(false);
    }
  };

  const age = calculateAge(dob);

  if (loading || !user) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Retrieving profile...</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      
      <div className="onboarding-container card" style={{ padding: '2.5rem' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>
            {user.onboarded ? 'Edit Profile Details' : 'Complete Registration Onboarding'}
          </h1>
          <p style={{ fontSize: '0.85rem' }}>
            {user.onboarded
              ? 'Update your personal details and contact card.'
              : 'Please fill in your clinical onboarding details to access the CuraLink system.'}
          </p>
        </div>

        <form onSubmit={handleProfileSubmit}>
          
          {/* Photo Uploader */}
          <div className="photo-uploader">
            {photoBase64 ? (
              <img
                src={photoBase64}
                alt="Profile Avatar Preview"
                className="photo-preview"
              />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100px', height: '100px', borderRadius: '50%', backgroundColor: 'var(--background)', border: '2px dashed var(--border)', color: 'var(--text-muted)' }}>
                <FaUserCircle size={48} />
              </div>
            )}
            
            <div style={{ textAlign: 'center' }}>
              <label htmlFor="photo-file" className="btn btn-outline" style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                Upload Patient Photo
              </label>
              <input
                id="photo-file"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                style={{ display: 'none' }}
              />
              <p style={{ fontSize: '0.7rem', marginTop: '0.25rem' }}>Max size: 800KB</p>
            </div>
          </div>

          {/* Name Row */}
          <div className="form-control-row">
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="Jane"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="Doe"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </div>
          </div>

          {/* DOB & Gender Row */}
          <div className="form-control-row">
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                <FaCalendar size={12} /> Date of Birth
              </label>
              <input
                type="date"
                className="form-control"
                max={new Date().toISOString().split('T')[0]} // DOB cannot be in the future
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                <FaVenusMars size={12} /> Gender
              </label>
              <select
                className="form-control"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                required
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
          </div>

          {/* Calculated Age Banner */}
          {age !== null && (
            <div style={{ margin: '0.5rem 0 1.25rem 0', padding: '0.6rem 1rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontSize: '0.85rem', fontWeight: 700 }}>
              Calculated Age: {age} years old
            </div>
          )}

          {/* Phone Number */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
              <FaPhone size={12} /> WhatsApp Phone Number
            </label>
            <input
              type="tel"
              className="form-control"
              placeholder="+1 (555) 000-0000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={saveLoading}
            className="btn btn-secondary"
            style={{ width: '100%', marginTop: '1rem', gap: '0.5rem' }}
          >
            {saveLoading ? (
              <>
                <FaSpinner style={{ animation: 'spin 1s linear infinite' }} /> Saving Profile...
              </>
            ) : (
              <>
                <FaSave /> Save Profile & Onboard
              </>
            )}
          </button>

        </form>
      </div>

      {/* Floating Notifications */}
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}
      
      <style jsx global>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
