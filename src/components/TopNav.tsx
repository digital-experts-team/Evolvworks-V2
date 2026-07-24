import { useState, useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import dashboardData from '../evolvwork_dashboard_data.json';

export const TopNav = () => {
  const location = useLocation();
  const params = useParams();
  
  // Fake live sync timer
  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsAgo((prev) => (prev >= 59 ? 0 : prev + 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Find account name from ID for breadcrumbs
  const getAccountName = (id: string | undefined): string => {
    if (!id) return '';
    const allAccounts = [...dashboardData.acquisition, ...dashboardData.retention];
    const acc = allAccounts.find(a => a.id === id);
    return acc ? acc.name : id;
  };

  // Generate breadcrumbs based on current pathname
  const renderBreadcrumbs = () => {
    const path = location.pathname;
    
    // Base segment
    const segments = [
      <Link key="home" to="/" className="text-gray-500 hover:text-navy transition-colors font-medium">
        EvolvWork
      </Link>
    ];

    if (path === '/') {
      return (
        <div className="flex items-center space-x-1.5 text-xs text-gray-400">
          <span className="font-semibold text-navy">Dashboard Home</span>
        </div>
      );
    }

    if (path.startsWith('/acquisition')) {
      segments.push(
        <span key="sep-1" className="text-gray-300">/</span>
      );
      
      const isDetail = params.accountId;
      if (isDetail) {
        segments.push(
          <Link key="acq-list" to="/acquisition" className="text-gray-500 hover:text-acq-blue transition-colors font-medium">
            Acquisition System
          </Link>
        );
        segments.push(
          <span key="sep-2" className="text-gray-300">/</span>
        );
        segments.push(
          <span key="acq-detail" className="font-semibold text-navy truncate max-w-[200px] md:max-w-xs">
            {getAccountName(params.accountId)}
          </span>
        );
      } else {
        segments.push(
          <span key="acq-list" className="font-semibold text-navy">
            Acquisition System
          </span>
        );
      }
    } else if (path.startsWith('/retention')) {
      segments.push(
        <span key="sep-1" className="text-gray-300">/</span>
      );
      
      const isDetail = params.accountId;
      if (isDetail) {
        segments.push(
          <Link key="ret-list" to="/retention" className="text-gray-500 hover:text-ret-teal transition-colors font-medium">
            Retention System
          </Link>
        );
        segments.push(
          <span key="sep-2" className="text-gray-300">/</span>
        );
        segments.push(
          <span key="ret-detail" className="font-semibold text-navy truncate max-w-[200px] md:max-w-xs">
            {getAccountName(params.accountId)}
          </span>
        );
      } else {
        segments.push(
          <span key="ret-list" className="font-semibold text-navy">
            Retention System
          </span>
        );
      }
    }

    return (
      <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs md:text-sm">
        {segments}
      </nav>
    );
  };

  return (
    <header className="w-full flex flex-col border-b border-card-border bg-white shadow-xs">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-4">
        {/* Left Brand Area */}
        <div className="flex items-center space-x-3">
          <Link to="/" className="flex flex-col select-none" id="nav-brand-link">
            <div className="flex items-baseline space-x-0.5">
              <span className="text-lg font-bold text-navy tracking-tight">EvolvWork</span>
              <span className="h-1.5 w-1.5 rounded-full bg-success-mint inline-block" />
            </div>
            <span className="text-[10px] uppercase font-semibold tracking-wider text-gray-400 -mt-1">
              GTM Intelligence
            </span>
          </Link>
        </div>

        {/* Right Live Indicator */}
        <div className="flex items-center space-x-3 bg-gray-50 px-3 py-1.5 rounded-md border border-gray-100" id="live-indicator-container">
          <div className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success-mint opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-success-mint"></span>
          </div>
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Live</span>
          <div className="h-3 w-[1px] bg-gray-200" />
          <span className="text-xs font-mono text-gray-600">
            Synced {secondsAgo}s ago
          </span>
        </div>
      </div>

      {/* Breadcrumb Area */}
      <div className="bg-gray-50/70 border-t border-gray-100 px-6 py-2.5 flex items-center justify-between">
        {renderBreadcrumbs()}
        <span className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase hidden sm:inline">
          ⚙️ Proof of Concept (Pre-loaded Demo Data)
        </span>
      </div>
    </header>
  );
};
