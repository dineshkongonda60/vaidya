'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FaUpload, FaShareAlt, FaEye, FaDownload, FaFileAlt, FaTimes, FaSpinner, FaSearch } from 'react-icons/fa';
import Notification from '@/components/Notification';

export default function PatientReports() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  
  // Data states
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  
  // Upload form states
  const [reportTitle, setReportTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileBase64, setFileBase64] = useState('');
  const [fileType, setFileType] = useState(''); // 'image' or 'pdf'

  // Viewer states
  const [viewingReport, setViewingReport] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('vaidya_user');
    const storedRole = localStorage.getItem('vaidya_role');

    if (!storedUser || storedRole !== 'patient') {
      router.replace('/login');
      return;
    }

    const patientObj = JSON.parse(storedUser);
    setUser(patientObj);
    fetchReports(patientObj.id);
  }, [router]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  const fetchReports = async (patientId) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports?patient_id=${patientId}`);
      const data = await res.json();
      if (res.ok) {
        setReports(data.reports || []);
      }
    } catch (err) {
      showNotification('Could not retrieve reports list.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Convert uploaded file to base64
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Check size limit (keep small for local storage/base64 limits, max 1.5MB)
    if (file.size > 1500000) {
      showNotification('File exceeds 1.5MB. Please choose a smaller document/image.', 'error');
      e.target.value = null;
      return;
    }

    setSelectedFile(file);
    
    // Determine file type
    if (file.type.startsWith('image/')) {
      setFileType('image');
    } else if (file.type === 'application/pdf') {
      setFileType('pdf');
    } else {
      setFileType('pdf'); // fallback to doc
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFileBase64(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!reportTitle || !fileBase64) {
      showNotification('Please enter a report title and attach a document.', 'error');
      return;
    }

    setUploadLoading(true);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: user.id,
          title: reportTitle,
          content: fileBase64,
          uploadedBy: 'patient',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showNotification(data.error || 'Failed to upload report', 'error');
        setUploadLoading(false);
        return;
      }

      showNotification('Medical report uploaded successfully!', 'success');
      setReportTitle('');
      setSelectedFile(null);
      setFileBase64('');
      
      // Reset file input
      const fileInput = document.getElementById('report-file-input');
      if (fileInput) fileInput.value = '';

      fetchReports(user.id);
    } catch (err) {
      showNotification('Upload connection error.', 'error');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleShareReport = (report) => {
    // Generate a clean mock sharing URL
    const shareUrl = `${window.location.origin}/share/report/${report.id}`;
    navigator.clipboard.writeText(shareUrl);
    showNotification('Report reference link copied to clipboard!', 'success');
  };

  const handleDownload = (report) => {
    const link = document.createElement('a');
    link.href = report.content;
    link.download = report.title.toLowerCase().replace(/\s+/g, '_') + (report.content.includes('pdf') ? '.pdf' : '.jpg');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification('Download started.', 'success');
  };

  // Filter reports by search query
  const filteredReports = reports.filter((r) =>
    r.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading || !user) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Retrieving medical charts...</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Medical Reports & Records</h1>
        <p>Upload and view your diagnostic reports, lab results, and clinical prescriptions.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '2rem', alignItems: 'start' }}>
        
        {/* Left Column: Upload Form */}
        <section aria-label="Upload New Record">
          <div className="card">
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FaUpload /> Upload Document
            </h2>
            <form onSubmit={handleUploadSubmit}>
              
              <div className="form-group">
                <label className="form-label">Report Title</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Complete Blood Count, Dental X-Ray"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Attach File (PDF or Image, max 1.5MB)</label>
                <input
                  id="report-file-input"
                  type="file"
                  accept="image/*,application/pdf"
                  className="form-control"
                  onChange={handleFileChange}
                  style={{ padding: '0.5rem' }}
                  required
                />
              </div>

              {selectedFile && (
                <div style={{ fontSize: '0.8rem', color: 'var(--primary)', marginBottom: '1rem', fontWeight: 600 }}>
                  Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                </div>
              )}

              <button
                type="submit"
                disabled={uploadLoading || !fileBase64}
                className="btn btn-primary"
                style={{ width: '100%', gap: '0.5rem' }}
              >
                {uploadLoading ? (
                  <>
                    <FaSpinner style={{ animation: 'spin 1s linear infinite' }} /> Storing Record...
                  </>
                ) : (
                  <>
                    <FaUpload /> Save to Health Vault
                  </>
                )}
              </button>

            </form>
          </div>
        </section>

        {/* Right Column: Reports List */}
        <section aria-label="Medical Vault Records">
          
          {/* Search bar */}
          <div className="form-group" style={{ marginBottom: '1.5rem', position: 'relative' }}>
            <FaSearch style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              placeholder="Search reports by title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
            />
          </div>

          {filteredReports.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem', borderStyle: 'dashed' }}>
              <FaFileAlt size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem', opacity: 0.5 }} />
              <p>No medical reports found.</p>
            </div>
          ) : (
            <div className="list-group">
              {filteredReports.map((report) => {
                const isPdf = report.content.includes('application/pdf');
                return (
                  <div key={report.id} className="list-item" style={{ flexWrap: 'wrap', gap: '1rem' }}>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: 'var(--radius-md)', backgroundColor: isPdf ? 'rgba(239, 68, 68, 0.1)' : 'var(--primary-light)', color: isPdf ? 'var(--danger)' : 'var(--primary)' }}>
                        <FaFileAlt size={20} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{report.title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Uploaded: {new Date(report.upload_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} by {report.uploaded_by === 'doctor' ? 'Clinical Staff' : 'You'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.4rem', marginLeft: 'auto' }}>
                      <button
                        onClick={() => setViewingReport(report)}
                        className="btn btn-outline"
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', gap: '0.3rem' }}
                        aria-label={`View report: ${report.title}`}
                      >
                        <FaEye /> View
                      </button>
                      <button
                        onClick={() => handleDownload(report)}
                        className="btn btn-outline"
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', gap: '0.3rem' }}
                        aria-label={`Download report: ${report.title}`}
                      >
                        <FaDownload /> Download
                      </button>
                      <button
                        onClick={() => handleShareReport(report)}
                        className="btn btn-outline"
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', gap: '0.3rem' }}
                        aria-label={`Share report: ${report.title}`}
                      >
                        <FaShareAlt /> Share
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

      </div>

      {/* In-App Report Viewer Modal */}
      {viewingReport && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="viewer-title">
          <div className="modal-content report-viewer-modal">
            <div className="modal-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 id="viewer-title" style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                  Document Viewer: {viewingReport.title}
                </h3>
                <button
                  onClick={() => setViewingReport(null)}
                  style={{ color: 'var(--text-muted)', padding: '0.25rem' }}
                  aria-label="Close viewer"
                >
                  <FaTimes size={20} />
                </button>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Ref ID: {viewingReport.id} | Date Saved: {new Date(viewingReport.upload_date).toLocaleString()}
              </div>

              {/* View Content */}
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
                      <FaFileAlt size={48} style={{ marginBottom: '1rem' }} />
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
                    <FaFileAlt size={48} style={{ marginBottom: '1rem' }} />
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
                  onClick={() => handleShareReport(viewingReport)}
                  className="btn btn-outline"
                  style={{ gap: '0.5rem' }}
                >
                  <FaShareAlt /> Share Document Reference
                </button>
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
      
      <style jsx global>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
