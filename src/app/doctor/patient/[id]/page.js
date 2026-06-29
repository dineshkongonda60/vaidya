'use client';

import { useState, useEffect, use } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { FaUserCircle, FaFileMedical, FaStickyNote, FaCalendarAlt, FaHistory, FaArrowLeft, FaPlus, FaEye, FaDownload, FaTimesCircle, FaSpinner } from 'react-icons/fa';
import Notification from '@/components/Notification';

export default function DoctorPatientDetail({ params }) {
  const router = useRouter();
  const { id: patientId } = useParams(); // useParams hook is extremely stable in Client Components

  // Data states
  const [patient, setPatient] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [reports, setReports] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  // Note Form state
  const [noteText, setNoteText] = useState('');
  const [noteSubmitting, setNoteSubmitting] = useState(false);

  // Report Form state
  const [reportTitle, setReportTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileBase64, setFileBase64] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  // Report Viewer State
  const [viewingReport, setViewingReport] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('curalink_user');
    const storedRole = localStorage.getItem('curalink_role');

    if (!storedUser || storedRole !== 'doctor') {
      router.replace('/login');
      return;
    }

    if (patientId) {
      fetchPatientRecord(patientId);
    }
  }, [patientId, router]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  const fetchPatientRecord = async (id) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/doctor/patient?patient_id=${id}`);
      const data = await res.json();
      
      if (res.ok) {
        setPatient(data.patient);
        setAppointments(data.appointments || []);
        setReports(data.reports || []);
        setNotes(data.notes || []);
      } else {
        showNotification(data.error || 'Failed to fetch patient records.', 'error');
      }
    } catch (err) {
      showNotification('Connection failure retrieving medical history.', 'error');
    } finally {
      setLoading(false);
    }
  };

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

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;

    setNoteSubmitting(true);
    try {
      const res = await fetch('/api/doctor/patient', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId,
          noteText: noteText.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showNotification('Clinical note appended.', 'success');
        setNoteText('');
        // Refresh patient timeline
        fetchPatientRecord(patientId);
      } else {
        showNotification(data.error || 'Failed to save note', 'error');
      }
    } catch (err) {
      showNotification('Failed to save clinical note.', 'error');
    } finally {
      setNoteSubmitting(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 1500000) {
      showNotification('File exceeds 1.5MB limit. Please choose a smaller file.', 'error');
      e.target.value = null;
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setFileBase64(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportTitle || !fileBase64) {
      showNotification('Please enter a document title and select a file.', 'error');
      return;
    }

    setReportSubmitting(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId,
          title: reportTitle,
          content: fileBase64,
          uploadedBy: 'doctor',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showNotification('Clinical report uploaded successfully.', 'success');
        setReportTitle('');
        setSelectedFile(null);
        setFileBase64('');
        const fileInput = document.getElementById('dr-file-input');
        if (fileInput) fileInput.value = '';
        
        fetchPatientRecord(patientId);
      } else {
        showNotification(data.error || 'Failed to save report', 'error');
      }
    } catch (err) {
      showNotification('Failed to upload diagnostic report.', 'error');
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleDownload = (report) => {
    const link = document.createElement('a');
    link.href = report.content;
    link.download = report.title.toLowerCase().replace(/\s+/g, '_') + (report.content.includes('pdf') ? '.pdf' : '.jpg');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Compile timeline events sorted in reverse chronological order
  const getTimelineItems = () => {
    const items = [];
    
    // Add appointments
    appointments.forEach((apt) => {
      items.push({
        id: apt.id,
        type: 'appointment',
        date: apt.date,
        time: apt.slot,
        title: `Scheduled Consultation: Slot ${apt.slot}`,
        description: `Status: ${apt.status.toUpperCase()}`,
        rawDate: new Date(`${apt.date}T${apt.slot}`),
        markerClass: 'timeline-marker',
      });
    });

    // Add reports
    reports.forEach((rep) => {
      items.push({
        id: rep.id,
        type: 'report',
        date: rep.upload_date.split('T')[0],
        title: `Document Upload: ${rep.title}`,
        description: `Source: Uploaded by ${rep.uploaded_by === 'doctor' ? 'Clinical Staff' : 'Patient'}`,
        rawDate: new Date(rep.upload_date),
        markerClass: 'timeline-marker report',
        reportData: rep,
      });
    });

    // Add notes
    notes.forEach((note) => {
      items.push({
        id: note.id,
        type: 'note',
        date: note.created_at.split('T')[0],
        title: `Clinical Note`,
        description: note.note_text,
        rawDate: new Date(note.created_at),
        markerClass: 'timeline-marker note',
      });
    });

    // Sort by timestamp descending
    return items.sort((a, b) => b.rawDate - a.rawDate);
  };

  const timelineItems = getTimelineItems();

  if (loading || !patient) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Retrieving patient chart...</p>
      </div>
    );
  }

  const age = calculateAge(patient.dob);

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      
      {/* Back to dashboard */}
      <button
        onClick={() => router.push('/doctor/dashboard')}
        className="btn btn-outline"
        style={{ marginBottom: '1.5rem', gap: '0.4rem', padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
      >
        <FaArrowLeft /> Back to Directory
      </button>

      {/* Patient Profile Card (Responsive Summary) */}
      <div className="card" style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '2.5rem' }}>
        {patient.photo ? (
          <img
            src={patient.photo}
            alt={`${patient.first_name} ${patient.last_name}`}
            style={{ width: '90px', height: '90px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)' }}
          />
        ) : (
          <FaUserCircle size={90} style={{ color: 'var(--primary)' }} />
        )}
        
        <div style={{ flex: 1, minWidth: '250px' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.25rem' }}>
            {patient.first_name} {patient.last_name}
          </h1>
          <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>Patient ID: {patient.id} | Email: {patient.email}</p>
          
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.85rem', fontWeight: 600 }}>
            <div>Gender: <span style={{ color: 'var(--primary)' }}>{patient.gender}</span></div>
            {age && <div>Age: <span style={{ color: 'var(--primary)' }}>{age} years old</span></div>}
            <div>WhatsApp: <span style={{ color: 'var(--primary)' }}>{patient.phone || 'Not Shared'}</span></div>
          </div>
        </div>
      </div>

      {/* Inputs Column & History Timeline Column */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '2rem' }}>
        
        {/* Left Column: Clinician Inputs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Add Medical Notes */}
          <section className="card" aria-label="Append Clinical Note">
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FaStickyNote /> Add Clinical Notes
            </h2>
            <form onSubmit={handleNoteSubmit}>
              <div className="form-group">
                <textarea
                  className="form-control"
                  rows={4}
                  placeholder="Record symptoms, observations, diagnosis, or follow-up plans..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  style={{ resize: 'vertical' }}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={noteSubmitting || !noteText.trim()}
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                {noteSubmitting ? 'Saving Note...' : 'Save Clinical Note'}
              </button>
            </form>
          </section>

          {/* Upload reports */}
          <section className="card" aria-label="Upload Lab Record">
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FaFileMedical /> Upload Laboratory Report
            </h2>
            <form onSubmit={handleReportSubmit}>
              
              <div className="form-group">
                <label className="form-label">Document Title</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Lipids Panel, MRI Results"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Select File (PDF or Image, max 1.5MB)</label>
                <input
                  id="dr-file-input"
                  type="file"
                  accept="image/*,application/pdf"
                  className="form-control"
                  onChange={handleFileChange}
                  style={{ padding: '0.5rem' }}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={reportSubmitting || !fileBase64}
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                {reportSubmitting ? 'Uploading Document...' : 'Upload Diagnostic File'}
              </button>

            </form>
          </section>

        </div>

        {/* Right Column: Interactive Medical Timeline */}
        <section aria-label="Medical Record Timeline">
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <FaHistory /> Patient Medical Timeline
          </h2>

          {timelineItems.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem', borderStyle: 'dashed' }}>
              <p>No records found on the patient's medical timeline.</p>
            </div>
          ) : (
            <div className="timeline">
              {timelineItems.map((item) => (
                <div key={item.id} className="timeline-item">
                  <div className={item.markerClass}></div>
                  
                  <div className="timeline-content">
                    <div className="timeline-date">
                      {new Date(item.rawDate).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: item.type !== 'note' ? '2-digit' : undefined,
                        minute: item.type !== 'note' ? '2-digit' : undefined,
                      })}
                    </div>
                    
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.25rem', color: 'var(--text)' }}>
                      {item.title}
                    </h3>
                    
                    <p style={{ fontSize: '0.85rem', color: 'var(--text)', whiteSpace: 'pre-wrap', marginBottom: item.type === 'report' ? '0.75rem' : 0 }}>
                      {item.description}
                    </p>

                    {item.type === 'report' && (
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => setViewingReport(item.reportData)}
                          className="btn btn-outline"
                          style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', gap: '0.25rem' }}
                        >
                          <FaEye /> Open Document
                        </button>
                        <button
                          onClick={() => handleDownload(item.reportData)}
                          className="btn btn-outline"
                          style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', gap: '0.25rem' }}
                        >
                          <FaDownload /> Download
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>

      {/* Document Viewer Modal */}
      {viewingReport && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="dr-viewer-title">
          <div className="modal-content report-viewer-modal">
            <div className="modal-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 id="dr-viewer-title" style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                  Medical Record: {viewingReport.title}
                </h3>
                <button
                  onClick={() => setViewingReport(null)}
                  style={{ color: 'var(--text-muted)', padding: '0.25rem' }}
                  aria-label="Close viewer"
                >
                  <FaTimesCircle size={20} />
                </button>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Document ID: {viewingReport.id} | Saved: {new Date(viewingReport.upload_date).toLocaleString()}
              </div>

              <div className="report-file-container">
                {viewingReport.content.startsWith('data:image/') ? (
                  <img
                    src={viewingReport.content}
                    alt={viewingReport.title}
                    className="report-image-view"
                  />
                ) : viewingReport.content.startsWith('data:application/pdf') ? (
                  <object
                    data={viewingReport.content}
                    type="application/pdf"
                    width="100%"
                    height="500px"
                  >
                    <div className="report-pdf-placeholder">
                      <FaFileMedical size={48} style={{ marginBottom: '1rem' }} />
                      <p style={{ marginBottom: '1rem' }}>PDF Embedded Viewer is not supported by your browser.</p>
                      <button
                        onClick={() => handleDownload(viewingReport)}
                        className="btn btn-secondary"
                        style={{ fontSize: '0.85rem' }}
                      >
                        <FaDownload /> Download PDF to View
                      </button>
                    </div>
                  </object>
                ) : (
                  <div className="report-pdf-placeholder">
                    <FaFileMedical size={48} style={{ marginBottom: '1rem' }} />
                    <p style={{ marginBottom: '1rem' }}>Unknown document format.</p>
                    <button
                      onClick={() => handleDownload(viewingReport)}
                      className="btn btn-secondary"
                      style={{ fontSize: '0.85rem' }}
                    >
                      <FaDownload /> Download File
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  onClick={() => handleDownload(viewingReport)}
                  className="btn btn-secondary"
                  style={{ gap: '0.5rem' }}
                >
                  <FaDownload /> Download Copy
                </button>
              </div>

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
