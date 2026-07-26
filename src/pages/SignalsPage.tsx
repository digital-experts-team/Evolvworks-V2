import { useState, useEffect } from 'react';
import { 
  Zap, ShieldAlert, ArrowRight, Briefcase, Building, 
  UserPlus, DollarSign, UserCheck, Award, TrendingUp, Globe,
  ChevronDown, ChevronUp, ExternalLink, ShieldCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getAcquisitionAccounts } from '../utils/dataHelper';

export const SignalsPage = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<any[]>(getAcquisitionAccounts());
  const [filter, setFilter] = useState<'ALL' | string>('ALL');
  const [selectedSignalType, setSelectedSignalType] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'STRENGTH' | 'DATE'>('STRENGTH');
  
  // Track expanded signal cards
  const [expandedSignalId, setExpandedSignalId] = useState<string | null>(null);

  useEffect(() => {
    const handleUpdate = () => {
      setAccounts(getAcquisitionAccounts());
    };
    window.addEventListener('accounts-updated', handleUpdate);
    return () => window.removeEventListener('accounts-updated', handleUpdate);
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedSignalId(prev => prev === id ? null : id);
  };

  // Helper for signal dossier in-depth details
  const getSignalDossier = (id: string, detail: string) => {
    switch (id) {
      case 'SIG-001':
        return 'Official regulatory filings confirm the corporate consolidation of Kopran Laboratories into its parent entity. Consolidated GTM playbooks indicate that mergers trigger a structural audit of local networks, server racks, and device provisioning profiles to unify communications across corporate offices. Suggested Action: Engage IT decision-makers with server refresh offerings.';
      case 'SIG-002':
        return 'Environmental Clearance reports indicate a scale-up of chemical synthesis lines at the Panoli site. Industrial expansions require physical workstation rollouts, secure manufacturing floor terminals, and local routing hardware. Suggested Action: Pitch TruScale Device-as-a-Service to support on-site contractor scaling.';
      case 'SIG-003':
        return 'Active recruiting campaigns verified across regional job boards for 16 open positions in the Formulation division. New headcount onboarding creates an immediate demand for pre-configured end-user computing devices. Suggested Action: Deliver workforce leasing plans targeting the newly hired asset manager.';
      case 'SIG-004':
        return 'Rights issue filings disclose capital raising of INR 18.75 Cr, aimed at working capital adjustments and factory upgrades. Newly capitalized enterprises show a high propensity for modernizing aging infrastructure. Suggested Action: Propose server leasing bundles under capital expenditure optimization models.';
      case 'SIG-005':
        return 'USFDA compliance report confirms zero observations at Mahad facility, validating operational compliance and quality standards. Verified compliance facilitates international export growth. Suggested Action: Target supply chain managers with secure devices configured for compliance auditing.';
      case 'SIG-006':
        return 'Board resolution appoints new Independent Director to lead compliance and oversight committees. Leadership changes often result in reassessments of GTM vendor allocations. Suggested Action: Reach out with executive briefing decks detailing EvolvWork partnership options.';
      case 'SIG-007':
        return 'Board records document the resignation of a Non-Executive Director, signaling administrative alignment. Standard watch list event with low near-term procurement impact. Suggested Action: Monitor for follow-up board placements.';
      case 'SIG-008':
        return 'Financial statements reveal 69% YoY top-line growth and a doubling of operating EBITDA. High-growth scale-ups face device bottleneck challenges as teams grow faster than standard IT procurement processes. Suggested Action: Position TruScale hardware provisioning to bypass procurement friction.';
      case 'SIG-009':
        return 'Official employee registries reflect 67 active employees, while directories show over 100 profiles. The resulting discrepancy indicates contract staffing or unmanaged logins. Suggested Action: Pitch security audit tools and managed endpoint security.';
      case 'SIG-010':
        return 'Domain registration records detect setup of new regional staging portals, indicating expansion of digital service layers. Suggested Action: Connect with local engineering leads regarding cloud staging devices.';
      case 'SIG-011':
        return 'No public job descriptions found for Datum Cybertech on standard channels. Indicates lean operations or outsource-centric engineering workflows. Suggested Action: Position managed remote workspace solutions.';
      default:
        return `Milestone monitoring for ${detail}. Intent engines have flagged this event as a secondary GTM trigger. Suggested Action: Review account profile for contact alignment.`;
    }
  };

  // Helper for signal icons
  const getSignalIcon = (type: string) => {
    switch (type) {
      case 'M&A / Restructuring':
        return Briefcase;
      case 'Facility Expansion':
        return Building;
      case 'Active Hiring':
      case 'Headcount Scaling Signal':
        return UserPlus;
      case 'Capital Raise':
        return DollarSign;
      case 'Leadership Change':
        return UserCheck;
      case 'Compliance / Quality Strength':
        return Award;
      case 'Rapid Growth / Scaling':
        return TrendingUp;
      case 'International / Cross-border Ops':
        return Globe;
      default:
        return Zap;
    }
  };

  // Helper for signal icon colors aligned with our enterprise palette
  const getSignalIconBgColor = (type: string) => {
    switch (type) {
      case 'M&A / Restructuring':
        return 'bg-blue-600 text-white';
      case 'Facility Expansion':
        return 'bg-amber-500 text-white';
      case 'Active Hiring':
      case 'Headcount Scaling Signal':
        return 'bg-purple-600 text-white';
      case 'Capital Raise':
        return 'bg-emerald-600 text-white';
      case 'Leadership Change':
        return 'bg-pink-600 text-white';
      case 'Compliance / Quality Strength':
        return 'bg-teal-600 text-white';
      case 'Rapid Growth / Scaling':
        return 'bg-cyan-600 text-white';
      case 'International / Cross-border Ops':
        return 'bg-indigo-600 text-white';
      default:
        return 'bg-slate-700 text-white';
    }
  };

  // Helper to map date to sorting score
  const getDateScore = (period: string) => {
    const p = period.toLowerCase();
    if (p.includes('jul 2026')) return 202607;
    if (p.includes('ongoing')) return 202607;
    if (p.includes('jun 2026')) return 202606;
    if (p.includes('may 2026')) return 202605;
    if (p.includes('mar-may')) return 202604;
    if (p.includes('apr 2025')) return 202504;
    if (p.includes('2024-2026')) return 202501;
    if (p.includes('fy24')) return 202401;
    return 0;
  };

  // Helper to resolve mapped Business Unit and Offering for a given signal
  const getMappedBUForSignal = (acc: any, signalId: string) => {
    if (acc.useCaseMapping && acc.useCaseMapping.length > 0) {
      const matched = acc.useCaseMapping.find((m: any) => 
        m.signal_ids_referenced && m.signal_ids_referenced.includes(signalId)
      );
      if (matched) {
        return {
          bu: matched.lenovo_business_unit,
          offering: matched.service_offering,
          rationale: matched.rationale
        };
      }
      const primary = acc.useCaseMapping[0];
      return {
        bu: primary.lenovo_business_unit,
        offering: primary.service_offering,
        rationale: primary.rationale
      };
    }
    return {
      bu: 'Infrastructure Solutions',
      offering: 'Data Center & Hardware Scaling',
      rationale: 'System default intent classification mapping.'
    };
  };

  // Gather all signals (included + contextOnly) from all acquisition accounts
  interface SignalFeedItem {
    id: string;
    accountId: string;
    accountName: string;
    signalType: string;
    detail: string;
    whyItMatters: string;
    strengthScore: number | null;
    source: string;
    period: string;
    isContextOnly: boolean;
    dateScore: number;
    mappedBU: string;
    mappedOffering: string;
    buRationale: string;
  }

  const allFeedItems: SignalFeedItem[] = [];

  accounts.forEach((acc) => {
    // Included signals
    acc.signals.included.forEach((s: any) => {
      const buInfo = getMappedBUForSignal(acc, s.signal_id);
      allFeedItems.push({
        id: s.signal_id,
        accountId: acc.id,
        accountName: acc.name,
        signalType: s.signal_type,
        detail: s.signal_detail,
        whyItMatters: s.why_it_matters || '',
        strengthScore: s.signal_strength_score,
        source: s.source_link,
        period: s.date_or_period,
        isContextOnly: false,
        dateScore: getDateScore(s.date_or_period),
        mappedBU: buInfo.bu,
        mappedOffering: buInfo.offering,
        buRationale: buInfo.rationale
      });
    });

    // Context-only signals
    acc.signals.contextOnly.forEach((s: any) => {
      const buInfo = getMappedBUForSignal(acc, s.signal_id);
      allFeedItems.push({
        id: s.signal_id,
        accountId: acc.id,
        accountName: acc.name,
        signalType: s.signal_type,
        detail: s.signal_detail,
        whyItMatters: s.why_it_matters || '',
        strengthScore: s.signal_strength_score,
        source: s.source_link,
        period: s.date_or_period,
        isContextOnly: true,
        dateScore: getDateScore(s.date_or_period),
        mappedBU: buInfo.bu,
        mappedOffering: buInfo.offering,
        buRationale: buInfo.rationale
      });
    });
  });

  // Unique signal types for filtering
  const uniqueSignalTypes = Array.from(new Set(allFeedItems.map(item => item.signalType)));

  // Helper to map date to relative days ago
  const getRelativeTime = (period: string) => {
    const p = period.toLowerCase();
    if (p.includes('jul 2026')) return '4 days ago';
    if (p.includes('jun 2026')) return '18 days ago';
    if (p.includes('may 2026')) return '42 days ago';
    if (p.includes('mar-may')) return '50 days ago';
    if (p.includes('fy24')) return '30 days ago';
    if (p.includes('2024-2026')) return '25 days ago';
    if (p.includes('ongoing')) return '2 days ago';
    if (p.includes('apr 2025')) return '1 year ago';
    return 'Recently';
  };

  // Helper for Business Unit badge style
  const getBUColorStyle = (bu: string) => {
    const b = bu.toLowerCase();
    if (b.includes('infrastructure')) {
      return 'bg-indigo-600 text-white border-indigo-700 shadow-3xs';
    }
    if (b.includes('device') || b.includes('intelligent') || b.includes('workforce')) {
      return 'bg-sky-600 text-white border-sky-700 shadow-3xs';
    }
    return 'bg-emerald-600 text-white border-emerald-700 shadow-3xs';
  };



  // Filter signals
  const filteredItems = allFeedItems.filter(item => {
    const matchesAccount = filter === 'ALL' || item.accountId === filter;
    const matchesType = selectedSignalType === 'ALL' || item.signalType === selectedSignalType;
    return matchesAccount && matchesType;
  });

  // Sort signals
  const sortedItems = filteredItems.sort((a, b) => {
    if (sortBy === 'STRENGTH') {
      if (a.isContextOnly && !b.isContextOnly) return 1;
      if (!a.isContextOnly && b.isContextOnly) return -1;
      return (b.strengthScore || 0) - (a.strengthScore || 0);
    } else {
      return b.dateScore - a.dateScore;
    }
  });

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8" id="signals-page-main">
      
      {/* Title Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-navy mb-1">
            <Zap className="h-5 w-5 text-acq-blue" />
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">Intent Signals & Business Unit Alignment Feed</h1>
          </div>
          <p className="text-gray-500 text-xs">
            Multi-account intent tracking inbox. System matches signals to Business Units (Infrastructure Solutions, Intelligent Devices, Solutions & Services) and flags alignment rationales.
          </p>
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <span className="text-[10px] font-mono font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded border border-sky-100 hidden sm:inline-block">
            {sortedItems.length} Signals Monitored
          </span>
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="bg-white border border-card-border p-4 rounded-xl shadow-3xs mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Account Tab Filters */}
        <div className="flex items-center space-x-2">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Account:</span>
          <div className="flex flex-wrap gap-1 bg-gray-100 p-0.5 rounded-lg">
            <button
              onClick={() => setFilter('ALL')}
              className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                filter === 'ALL' 
                  ? 'bg-white text-navy shadow-3xs border border-card-border/35' 
                  : 'text-gray-500 hover:text-navy'
              }`}
              id="filter-all-btn"
            >
              All ({allFeedItems.length})
            </button>
            {accounts.map((acc: any) => (
              <button
                key={acc.id}
                onClick={() => setFilter(acc.id)}
                className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                  filter === acc.id 
                    ? 'bg-white text-navy shadow-3xs border border-card-border/35' 
                    : 'text-gray-500 hover:text-navy'
                }`}
                id={`filter-${acc.id}-btn`}
              >
                {acc.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Filters and Sorting Dropdowns */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Signal Type Filter */}
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Type:</span>
            <select
              value={selectedSignalType}
              onChange={(e) => setSelectedSignalType(e.target.value)}
              className="text-[10px] font-bold text-navy bg-gray-50 border border-card-border/60 hover:border-gray-300 rounded-md px-2 py-1 outline-none cursor-pointer"
            >
              <option value="ALL">All Signals</option>
              {uniqueSignalTypes.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          {/* Sorting Option */}
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'STRENGTH' | 'DATE')}
              className="text-[10px] font-bold text-navy bg-gray-50 border border-card-border/60 hover:border-gray-300 rounded-md px-2 py-1 outline-none cursor-pointer"
            >
              <option value="STRENGTH">Strength</option>
              <option value="DATE">Recent Date</option>
            </select>
          </div>

        </div>

      </div>

      {/* Feed List */}
      <div className="space-y-3" id="signals-inbox-list">
        {sortedItems.length > 0 ? (
          sortedItems.map((item) => {
            const isExpanded = expandedSignalId === item.id;
            return (
              <div
                key={item.id}
                className={`bg-white rounded-lg border border-card-border hover:border-acq-blue hover:shadow-2xs transition-all flex flex-col ${
                  item.isContextOnly ? 'border-dashed opacity-90' : ''
                } ${isExpanded ? 'ring-1 ring-acq-blue/20 shadow-xs' : ''}`}
                id={`feed-item-${item.id}`}
              >
                {/* Header click area */}
                <div 
                  onClick={() => toggleExpand(item.id)}
                  className="p-4 cursor-pointer flex items-start space-x-4 select-none"
                >
                  {/* Signal Type Icon Box */}
                  {(() => {
                    const IconComponent = getSignalIcon(item.signalType);
                    const colorClass = getSignalIconBgColor(item.signalType);
                    return (
                      <div className={`h-10 w-10 rounded-lg flex items-center justify-center select-none shrink-0 ${colorClass}`}>
                        <IconComponent className="h-5 w-5" />
                      </div>
                    );
                  })()}

                  {/* Signal Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2 mb-1">
                      <span className="text-xs font-bold text-navy hover:text-acq-blue transition-colors">
                        {item.accountName}
                      </span>
                      <span className="text-[10px] text-gray-300">•</span>
                      <span className="text-[9.5px] font-medium text-slate-500 bg-slate-50 border border-slate-200/80 px-1.5 py-0.5 rounded">
                        {item.signalType}
                      </span>
                      <span className={`text-[9.5px] font-extrabold px-2.5 py-0.5 rounded border ${getBUColorStyle(item.mappedBU)}`}>
                        {item.mappedBU}
                      </span>
                      {item.isContextOnly && (
                        <span className="text-[9px] font-bold text-gray-400 bg-gray-100 border border-gray-200 px-1 py-0.5 rounded">
                          Context Watch
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-extrabold text-navy leading-normal mb-1.5">
                      {item.detail}
                    </p>
                    {item.whyItMatters && (
                      <p className="text-[11px] text-gray-650 font-medium leading-relaxed mb-1">
                        <span className="font-bold text-gray-450">Why it matters:</span> {item.whyItMatters}
                      </p>
                    )}

                    <div className="flex items-center space-x-4 mt-2 text-[10px] text-gray-400">
                      <span>Source: <strong className="text-gray-500">{item.source}</strong></span>
                      <span>•</span>
                      <span>{getRelativeTime(item.period)}</span>
                    </div>
                  </div>

                  {/* Strength Score Badge & Expansion Indicator */}
                  <div className="text-right shrink-0 flex flex-col items-end justify-between h-full min-h-[48px] pl-2">
                    {item.strengthScore ? (
                      <div>
                        <span className="block text-sm font-bold text-navy">{item.strengthScore}</span>
                        <span className="text-[8px] uppercase tracking-wider font-bold text-gray-400">Strength</span>
                      </div>
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-gray-300" />
                    )}
                    
                    <div className="mt-2 text-gray-400">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </div>

                </div>

                {/* Collapsible dossier area */}
                {isExpanded && (
                  <div className="bg-slate-50 border-t border-gray-150 p-5 rounded-b-lg space-y-4 text-xs">
                    
                    {/* System Flag: Business Unit Alignment (Why & How) */}
                    <div className="bg-white p-3.5 rounded-lg border border-card-border shadow-3xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-acq-blue flex items-center space-x-1">
                          <Zap className="h-3 w-3" />
                          <span>System Flag: Business Unit Alignment</span>
                        </span>
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                          Offering: {item.mappedOffering}
                        </span>
                      </div>
                      <p className="text-xs text-navy font-bold">
                        Mapped Business Unit: <span className="text-acq-blue">{item.mappedBU}</span>
                      </p>
                      <p className="text-[11px] text-gray-600 font-medium leading-relaxed">
                        <strong className="text-navy">Alignment Rationale (Why & How):</strong> {item.buRationale}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Left info column */}
                      <div className="space-y-2.5">
                        <div>
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">AI Scoring Model</span>
                          <span className="text-navy font-bold flex items-center space-x-1">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                            <span>Gemini GTM Agent</span>
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">Verification Cycle</span>
                          <span className="text-gray-700 font-semibold">{getRelativeTime(item.period)} ({item.period})</span>
                        </div>
                      </div>

                      {/* Middle info column */}
                      <div className="space-y-2.5">
                        <div>
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">Source Verification URL</span>
                          <a 
                            href={`https://${item.source}/verify/intent-${item.id}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-acq-blue hover:text-blue-700 font-bold flex items-center space-x-1"
                          >
                            <span className="truncate max-w-[150px]">{item.source}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                        <div>
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">Inclusion Status</span>
                          <span className={`inline-block px-1.5 py-0.25 text-[9px] font-bold rounded ${item.isContextOnly ? 'bg-gray-100 text-gray-500 border border-gray-250' : 'bg-emerald-50 text-emerald-700 border border-emerald-250'}`}>
                            {item.isContextOnly ? 'Context Watch Only' : 'Validated CRM Intent'}
                          </span>
                        </div>
                      </div>

                      {/* Right action column */}
                      <div className="flex items-center md:justify-end">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/accounts/${item.accountId}`);
                          }}
                          className="bg-navy hover:bg-black text-white text-[10px] font-bold px-3 py-1.5 rounded-md flex items-center space-x-1.5 transition-all shadow-3xs"
                        >
                          <span>View CRM Record</span>
                          <ArrowRight className="h-3 w-3 shrink-0" />
                        </button>
                      </div>
                    </div>

                    {/* Intelligence Dossier Text */}
                    <div className="pt-3 border-t border-gray-200">
                      <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">GTM Intelligence Dossier</span>
                      <p className="text-gray-650 leading-relaxed font-semibold">
                        {getSignalDossier(item.id, item.detail)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-lg border border-dashed border-gray-200 p-12 text-center text-gray-500">
            No signals match this filter criteria.
          </div>
        )}
      </div>
    </main>
  );
};
