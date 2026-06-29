'use client';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="footer-wrap" role="contentinfo">
      <div className="container">
        <p style={{ marginBottom: '0.5rem' }}>
          &copy; {currentYear} <strong>Vaidya</strong> Health Portal. All rights reserved.
        </p>
        <p style={{ fontSize: '0.75rem', opacity: 0.8 }}>
          Designed with premium accessibility and security standards.
        </p>
      </div>
    </footer>
  );
}
