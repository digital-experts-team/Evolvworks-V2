import { useState, useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { RefreshCw, Database } from 'lucide-react';
import dashboardData from '../evolvwork_dashboard_data.json';

export const TopBar = () => {
  const location = useLocation();
  const params = useParams<{ accountId?: string; contactId?: string }>();

  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsAgo((prev) => (prev >= 59 ? 0 : prev + 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const getAccountName = (id: string | undefined): string => {
    if (!id) return '';
    const allAccounts = [...dashboardData.acquisition, ...dashboardData.retention];
    const acc = allAccounts.find((a) => a.id === id);
    return acc ? acc.name : id;
  };

  const routeLabels: Record<string, string> = {
    '/signals':   'Signal Feed',
    '/pipeline':  'Business Unit Alignment',
    '/sequences': 'Sequences',
    '/contacts':  'Contacts',
  };

  const renderBreadcrumbs = () => {
    const path = location.pathname;

    if (path === '/') {
      return (
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Command Center</span>
        </div>
      );
    }

    const crumbs: React.ReactNode[] = [
      <Link key="home" to="/"
        className="text-[11px] font-semibold text-gray-400 hover:text-navy transition-colors">
        EvolvWork
      </Link>
    ];

    const sep = (key: string) => (
      <svg key={key} className="h-3 w-3 text-gray-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
      </svg>
    );

    // Exact known routes
    const matched = Object.entries(routeLabels).find(([k]) => path.startsWith(k));
    if (matched) {
      crumbs.push(sep('s1'));
      crumbs.push(
        <span key="current" className="text-[11px] font-bold text-navy">{matched[1]}</span>
      );
    } else if (path.startsWith('/accounts/') || path.startsWith('/acquisition/')) {
      crumbs.push(sep('s1'));
      crumbs.push(
        <Link key="pipeline-link" to="/pipeline"
          className="text-[11px] font-semibold text-gray-400 hover:text-navy transition-colors">
          Business Unit Alignment
        </Link>
      );
      crumbs.push(sep('s2'));
      crumbs.push(
        <span key="acct-name" className="text-[11px] font-bold text-navy truncate max-w-[180px]">
          {getAccountName(params.accountId)}
        </span>
      );
    } else if (path.startsWith('/contacts/') && params.contactId) {
      crumbs.push(sep('s1'));
      crumbs.push(
        <Link key="contacts-link" to="/contacts"
          className="text-[11px] font-semibold text-gray-400 hover:text-navy transition-colors">
          Contacts
        </Link>
      );
      crumbs.push(sep('s2'));
      crumbs.push(
        <span key="contact-name" className="text-[11px] font-bold text-navy">
          Contact Record
        </span>
      );
    }

    return (
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 flex-wrap">
        {crumbs}
      </nav>
    );
  };

  return (
    <header
      className="w-full bg-white border-b px-5 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2"
      style={{ borderColor: '#dde4f4', boxShadow: '0 1px 0 #edf1fb' }}
    >
      {/* Left: Breadcrumbs */}
      <div>{renderBreadcrumbs()}</div>

      {/* Right: Status cluster */}
      <div className="flex items-center gap-3 self-end md:self-auto">

        {/* Live indicator pill */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border"
          style={{ background: '#f8faff', borderColor: '#dde4f4' }}
          id="live-indicator-container"
        >
          {/* Animated dot */}
          <div className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </div>

          <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-700">Live</span>

          <div className="h-3 w-px bg-gray-200" />

          <div className="flex items-center gap-1 text-gray-500">
            <RefreshCw className="h-3 w-3 shrink-0" />
            <span className="text-[10px] font-semibold tabular-nums" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
              Synced {secondsAgo}s ago
            </span>
          </div>
        </div>

        {/* PoC badge */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border"
          style={{ background: '#f8faff', borderColor: '#dde4f4' }}>
          <Database className="h-3 w-3 text-gray-400 shrink-0" />
          <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
            Proof of Concept · Demo Data
          </span>
        </div>
      </div>
    </header>
  );
};
