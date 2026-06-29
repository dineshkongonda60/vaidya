import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Vaidya | Smart Doctor & Patient Health Portal',
  description: 'Manage appointments, clinical reports, and medical notes securely. Connect patients and healthcare providers in real-time.',
  keywords: 'healthcare portal, patient dashboard, doctor dashboard, book appointment, clinical reports, vaidya',
  authors: [{ name: 'Vaidya Health' }],
  metadataBase: new URL('https://vaidya-health.vercel.app'),
  openGraph: {
    title: 'Vaidya | Unified Doctor & Patient Portal',
    description: 'Book medical slots instantly, upload and share reports securely, and access clinical timelines.',
    url: 'https://vaidya-health.vercel.app',
    siteName: 'Vaidya',
    type: 'website',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=1200&h=630&auto=format&fit=crop',
        width: 1200,
        height: 630,
        alt: 'Vaidya Medical Platform Portal',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vaidya | Unified Doctor & Patient Portal',
    description: 'Book medical slots instantly, upload and share reports securely, and access clinical timelines.',
    images: ['https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=1200&h=630&auto=format&fit=crop'],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0f766e',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* OpenGraph/LinkedIn Meta Tags (Next.js compiles static metadata, but custom viewport/theme-color properties are handled above) */}
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="en_US" />
      </head>
      <body>
        <div className="app-container">
          <Header />
          <main className="main-content" role="main">
            {children}
          </main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
