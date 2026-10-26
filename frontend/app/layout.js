import { Suspense } from 'react';
import './globals.css';
import Sidebar from '@/components/layout/Sidebar';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata = {
  title: 'ProspectAI — Conversation Intelligence & Prospect Memory',
  description: 'Multi-channel conversation intelligence system that creates and continuously updates evidence-backed memory for every prospect.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <div className="app-layout">
            <Suspense fallback={<aside className="sidebar" />}>
              <Sidebar />
            </Suspense>
            <main className="app-content">
              {children}
            </main>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
