import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { LandingPage } from './pages/LandingPage';
import { SignalsPage } from './pages/SignalsPage';
import { BUAlignmentPage } from './pages/BUAlignmentPage';
import { PipelinePage } from './pages/PipelinePage';
import { SequencesPage } from './pages/SequencesPage';
import { ContactsPage } from './pages/ContactsPage';
import { ContactDetail } from './pages/ContactDetail';
import { AccountDetail } from './pages/AccountDetail';
import { AcquisitionGrid } from './pages/AcquisitionGrid';
import { RetentionGrid } from './pages/RetentionGrid';

const ToastNotification = () => {
  const [toast, setToast] = useState<{ message: string; duration: number } | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleToast = (e: Event) => {
      const customEvent = e as CustomEvent;
      setToast({
        message: customEvent.detail.message,
        duration: customEvent.detail.duration || 3000
      });
      setVisible(true);
    };
    window.addEventListener('show-toast', handleToast);
    return () => window.removeEventListener('show-toast', handleToast);
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(() => setToast(null), 300);
      }, toast.duration);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (!toast) return null;

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border border-white/10 transition-all duration-300 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
      }`}
      style={{
        background: 'linear-gradient(135deg, #141c50 0%, #0f1539 100%)',
        boxShadow: '0 8px 32px rgba(13,18,50,0.45), 0 1px 0 rgba(255,255,255,0.06) inset',
        minWidth: '220px',
        maxWidth: '360px',
      }}
    >
      {/* Accent dot */}
      <div className="h-2 w-2 rounded-full bg-[#38e8ff] shrink-0 animate-pulse"
        style={{ boxShadow: '0 0 8px rgba(56,232,255,0.8)' }} />
      <span className="text-[11px] font-bold uppercase tracking-wider text-white/90 leading-tight">
        {toast.message}
      </span>
    </div>
  );
};

function App() {
  return (
    <Router>
      <div className="flex flex-col md:flex-row min-h-screen bg-page-bg text-gray-800">
        {/* Persistent Left Sidebar */}
        <Sidebar />
        
        {/* Right Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Sync & Breadcrumbs Bar */}
          <TopBar />
          
          {/* Main Content Area */}
          <div className="flex-1 flex flex-col overflow-y-auto">
            <Routes>
              {/* Home - KPI Dashboard */}
              <Route path="/" element={<LandingPage />} />
              
              {/* Signals Activity Feed */}
              <Route path="/signals" element={<SignalsPage />} />
              
              {/* Dedicated BU Alignment Matrix */}
              <Route path="/pipeline" element={<BUAlignmentPage />} />
              <Route path="/bu-alignment" element={<BUAlignmentPage />} />
              
              {/* Contact Kanban Pipeline Board */}
              <Route path="/kanban" element={<PipelinePage />} />
              
              {/* Human Review Safety Gate Inbox */}
              <Route path="/sequences" element={<SequencesPage />} />
              <Route path="/review" element={<SequencesPage />} />
              
              {/* Contacts List */}
              <Route path="/contacts" element={<ContactsPage />} />
              
              {/* Contact Detail View */}
              <Route path="/contacts/:contactId" element={<ContactDetail />} />
              
              {/* Account Details View */}
              <Route path="/accounts/:accountId" element={<AccountDetail />} />
              
              {/* Fallback routes for backwards compatibility */}
              <Route path="/acquisition" element={<AcquisitionGrid />} />
              <Route path="/retention" element={<RetentionGrid />} />
              <Route path="/acquisition/:accountId" element={<AccountDetail />} />
              <Route path="/retention/:accountId" element={<AccountDetail />} />
            </Routes>
          </div>
        </div>
      </div>
      
      {/* Toast Overlay */}
      <ToastNotification />
    </Router>
  );
}

export default App;
