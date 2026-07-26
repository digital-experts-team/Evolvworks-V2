import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Building2, MapPin, Info, 
  Star, Send, AlertCircle, Sparkles
} from 'lucide-react';
import { getAcquisitionAccounts } from '../utils/dataHelper';
import { showToast } from '../utils/toast';
import dashboardData from '../evolvwork_dashboard_data.json';


export const AccountDetail = () => {
  const { accountId } = useParams<{ accountId: string }>();
  const navigate = useNavigate();
  const accounts = getAcquisitionAccounts();

  // Find account in either track (Acquisition or Retention)
  const allAccounts = [...accounts, ...dashboardData.retention];
  const account = allAccounts.find(a => a.id === accountId);

  // States
  const [activeTab, setActiveTab] = useState<'overview' | 'signals' | 'bu-alignment' | 'contacts' | 'sequence' | 'alert'>('overview');
  const [showExcluded, setShowExcluded] = useState(false);
  const [briefExpanded, setBriefExpanded] = useState(false);
  const [showToneMatrix, setShowToneMatrix] = useState(false);


  // Local state for sequence touch overrides (e.g. simulation of sending the draft)
  const [sentOverride, setSentOverride] = useState<Record<number, boolean>>({});
  const [approvedOverride, setApprovedOverride] = useState<Record<number, boolean>>({});

  // Sequence composer state
  const [selectedTouch, setSelectedTouch] = useState<number>(1);
  const [isRewriting, setIsRewriting] = useState<boolean>(false);

  if (!account) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 bg-page-bg">
        <div className="bg-white rounded-lg border border-card-border p-8 text-center max-w-md shadow-xs">
          <AlertCircle className="h-12 w-12 text-danger-red mx-auto mb-4" />
          <h2 className="text-xl font-bold text-navy mb-2">Account Not Found</h2>
          <p className="text-gray-500 text-sm mb-6">The requested account ID does not exist in our systems.</p>
          <button 
            onClick={() => navigate('/')} 
            className="bg-navy hover:bg-black text-white text-xs font-bold px-4 py-2 rounded-md transition-colors"
          >
            Go to Command Center
          </button>
        </div>
      </div>
    );
  }

  // Check track
  const isAcq = account.track === 'Acquisition';
  const pipelineStage = account.pipelineStage || (isAcq ? 'Signal Detected' : 'Nurture Active');

  // Trigger outbound draft approval & simulation
  const handleApproveDraft = (touchNumber: number, recipientName: string) => {
    setApprovedOverride(prev => ({ ...prev, [touchNumber]: true }));
    setSentOverride(prev => ({ ...prev, [touchNumber]: true }));
    showToast(`DRAFT APPROVED & DISPATCHED TO ${recipientName.toUpperCase()}`);
  };

  // Draft content state — initialized lazily after account is confirmed
  const [drafts, setDrafts] = useState<Record<number, { subject: string; body: string }>>({});

  const getDraft = (seq: any) => {
    return drafts[seq.touch_number] || { subject: seq.subject, body: seq.body };
  };

  const setDraft = (touchNumber: number, field: 'subject' | 'body', val: string) => {
    setDrafts(prev => ({
      ...prev,
      [touchNumber]: { ...(prev[touchNumber] || {}), [field]: val }
    }));
  };

  const emailTemplates = [
    {
      name: 'Intent Alignment',
      subject: 'Quick question regarding {{COMPANY}}\'s expansion',
      body: 'Hi {{CONTACT}},\n\nI noticed the recent signal regarding {{SIGNAL}} at {{COMPANY}}.\n\nGiven this expansion, I wanted to reach out regarding our {{OFFERING}} solutions, which have helped similar companies streamline their setup and scale efficiently.\n\nWould you be open to a quick 10-minute call next week to see if there is alignment?\n\nBest regards,\nLenovo GTM Team'
    },
    {
      name: 'PAS Framework',
      subject: 'Streamlining operations post-{{SIGNAL}} at {{COMPANY}}',
      body: 'Hi {{CONTACT}},\n\nConsolidating operations after major changes like {{SIGNAL}} can introduce temporary infrastructure and device bottlenecks.\n\nOur {{OFFERING}} offers an agile way to provision hardware and services without capital expenditure overhead.\n\nLet me know if you are open to a brief chat to discuss how we can support {{COMPANY}}.\n\nBest,\nLenovo GTM Team'
    },
    {
      name: 'Executive Pitch',
      subject: 'Supporting {{COMPANY}}\'s growth trajectory',
      body: 'Hi {{CONTACT}},\n\nWith {{COMPANY}}\'s rapid scaling — specifically {{SIGNAL}} — keeping device provisioning aligned with headcount is a common challenge.\n\nOur {{OFFERING}} provides pre-configured devices on demand so new hires can be productive from day one.\n\nAre you available for a brief discussion this Thursday?\n\nBest,\nLenovo GTM Team'
    }
  ];

  const applyTemplate = (tpl: typeof emailTemplates[0], seq: any) => {
    const primaryContact = account.contacts[0];
    const primarySignal = account.signals.included[0];
    const primaryBu = account.useCaseMapping[0];
    const signalText = primarySignal?.signal_detail || 'recent growth milestone';
    const offeringText = primaryBu?.service_offering_focus || 'TruScale Device Solutions';
    const contactName = primaryContact?.name || 'Decision Maker';

    const resolvedSubject = tpl.subject
      .replace(/{{COMPANY}}/g, account.name)
      .replace(/{{CONTACT}}/g, contactName)
      .replace(/{{SIGNAL}}/g, signalText)
      .replace(/{{OFFERING}}/g, offeringText);

    const resolvedBody = tpl.body
      .replace(/{{COMPANY}}/g, account.name)
      .replace(/{{CONTACT}}/g, contactName)
      .replace(/{{SIGNAL}}/g, signalText)
      .replace(/{{OFFERING}}/g, offeringText);

    setDrafts(prev => ({
      ...prev,
      [seq.touch_number]: { subject: resolvedSubject, body: resolvedBody }
    }));
    showToast(`Loaded "${tpl.name}" template with live signal placeholders!`);
  };

  const rewriteTone = (tone: string, seq: any) => {
    setIsRewriting(true);
    setTimeout(() => {
      setIsRewriting(false);
      const primaryContact = account.contacts[0];
      const primarySignal = account.signals.included[0];
      const primaryBu = account.useCaseMapping[0];
      const signalText = primarySignal?.signal_detail || 'recent growth milestone';
      const offeringText = primaryBu?.service_offering_focus || 'TruScale Device Solutions';
      const contactName = primaryContact?.name || 'Decision Maker';
      const firstName = contactName.split(' ')[0];

      let newSubject = getDraft(seq).subject;
      let newBody = getDraft(seq).body;

      if (tone === 'formal') {
        newSubject = `Strategic Alignment: Lenovo & ${account.name}`;
        newBody = `Dear ${contactName},\n\nI am writing in light of recent intelligence regarding the following milestone: ${signalText}.\n\nAs a key decision maker at ${account.name}, you may be interested in how our ${offeringText} provides secure, compliant endpoints at scale, without upfront capital expenditure.\n\nI welcome the opportunity to coordinate a formal introduction at your convenience.\n\nSincerely,\nLenovo GTM Team`;
      } else if (tone === 'casual') {
        newSubject = `Hey ${firstName} — quick thought on ${account.name}`;
        newBody = `Hey ${firstName},\n\nSaw that you guys are making some big moves lately — especially around: ${signalText}.\n\nThought I'd reach out because we help companies like yours with ${offeringText}, so you don't have to worry about hardware procurement bottlenecks slowing you down.\n\nGot 5 mins for a casual chat sometime next week?\n\nCheers,\nLenovo GTM Team`;
      } else if (tone === 'concise') {
        newSubject = `Device Management for ${account.name} — 3 key points`;
        newBody = `Hi ${firstName},\n\nFollowing your milestone (${signalText}), we can help streamline operations via ${offeringText}:\n\n• Zero-touch deployment for remote/new hires\n• Full asset recovery & lifecycle support\n• Scale device fleet up/down as needed\n\nOpen to a 10-min call this week?\n\nBest,\nLenovo GTM Team`;
      }

      setDrafts(prev => ({
        ...prev,
        [seq.touch_number]: { subject: newSubject, body: newBody }
      }));
      showToast(`Email rewritten in "${tone}" tone with live data!`);
    }, 650);
  };

  // Helper for decision authority badge
  const getAuthorityColor = (authority: string) => {
    switch (authority) {
      case 'High':
        return 'bg-red-50 text-danger-red border border-danger-red-bg';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border border-amber-100';
      default:
        return 'bg-gray-100 text-gray-500 border border-gray-200';
    }
  };


  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8 flex flex-col" id="account-crm-container">
      
      {/* HEADER SECTION */}
      <div className="mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4" id="account-header">
        {/* Company Details */}
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-[10px] font-mono font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded border border-gray-200">
              {account.id}
            </span>
            <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-100 font-mono">
              {account.track}
            </span>
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
              {pipelineStage}
            </span>
          </div>
          
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-navy font-header">
            {account.name}
          </h1>
          
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-500 font-medium">
            <span className="flex items-center">
              <Building2 className="h-3.5 w-3.5 mr-1 text-gray-400 shrink-0" />
              {account.profile.industry}
            </span>
            <span className="flex items-center">
              <MapPin className="h-3.5 w-3.5 mr-1 text-gray-400 shrink-0" />
              {account.profile.hq}
            </span>
          </div>
        </div>

        {/* Quick Action buttons */}
        <div className="flex flex-wrap items-center gap-2 lg:self-end">
          <button 
            onClick={() => setActiveTab('sequence')}
            className="bg-white hover:bg-slate-50 text-navy font-bold text-[11px] uppercase tracking-wider px-4 py-2.5 rounded-lg border border-card-border shadow-3xs transition-all font-header"
          >
            Draft Outreach
          </button>
          <button 
            onClick={() => setActiveTab('signals')}
            className="bg-white hover:bg-slate-50 text-navy font-bold text-[11px] uppercase tracking-wider px-4 py-2.5 rounded-lg border border-card-border shadow-3xs transition-all font-header"
          >
            View All Signals
          </button>
          <button 
            onClick={() => showToast("Outreach sequence successfully initialized for this account.")}
            className="bg-sky-500 hover:bg-sky-600 text-white font-bold text-[11px] uppercase tracking-wider px-4 py-2.5 rounded-lg transition-all shadow-md font-header"
          >
            Add to Sequence
          </button>
        </div>
      </div>

      {/* CRM TABS ROW */}
      <div className="flex border-b border-gray-200 mb-6 bg-white rounded-t-lg p-1.5 border border-card-border overflow-x-auto">
        {(['overview', 'signals', 'bu-alignment', 'contacts', 'sequence', 'alert'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-md transition-all whitespace-nowrap ${
              activeTab === tab 
                ? 'bg-navy text-white shadow-inner' 
                : 'text-gray-500 hover:text-navy hover:bg-gray-50'
            }`}
            id={`tab-btn-${tab}`}
          >
            {tab === 'sequence' ? 'Outbound Campaign' : tab === 'signals' ? 'Signal Activity' : tab === 'bu-alignment' ? 'Business Unit Alignment' : tab}
          </button>
        ))}
      </div>

      {/* TAB CONTENT AREAS */}
      <div className="flex-1">
        
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="bg-white rounded-lg border border-card-border p-6 shadow-2xs space-y-6" id="crm-tab-overview">
            {/* Brief and Engagement Model */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="md:col-span-2 space-y-3">
                <h3 className="text-xs font-bold uppercase text-navy tracking-wider">Account Brief</h3>
                <div className="text-xs text-gray-600 leading-relaxed font-semibold">
                  <p className={briefExpanded ? '' : 'line-clamp-3'}>
                    {account.brief || 'No summary brief available for this account.'}
                  </p>
                  {account.brief && account.brief.length > 180 && (
                    <button 
                      onClick={() => setBriefExpanded(!briefExpanded)}
                      className="text-acq-blue hover:text-blue-700 font-bold mt-1 text-[10px] uppercase tracking-wider"
                    >
                      {briefExpanded ? 'Show Less ▴' : 'Show More ▾'}
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-lg border border-card-border">
                <h3 className="text-[10px] font-bold uppercase text-navy tracking-wider mb-2">Delivery Model</h3>
                <p className="text-xs text-navy font-semibold leading-relaxed">
                  {account.engagementModel}
                </p>
              </div>

            </div>

            {/* Architecture Pipeline Bridge */}
            <div className="border-t border-gray-100 pt-6">
              <h3 className="text-xs font-bold uppercase text-navy tracking-wider mb-3">Signal-to-Outreach Alignment Architecture</h3>
              <div className="bg-slate-50 border border-card-border p-4 rounded-xl space-y-3 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[11px]">
                  <div className="bg-white p-3 rounded-lg border border-card-border space-y-1">
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">1. Trigger Signal</span>
                    <span className="font-extrabold text-navy block truncate" title={account.signals?.included[0]?.signal_detail || 'Signal Detected'}>
                      {account.signals?.included[0]?.signal_type || 'Market Signal'}
                    </span>
                    <span className="text-[10px] text-gray-500 font-medium block truncate">
                      {account.signals?.included[0]?.signal_detail || 'Expansion / Merger Event'}
                    </span>
                  </div>

                  <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100/60 space-y-1">
                    <span className="text-[9px] font-bold text-acq-blue uppercase tracking-wider block">2. Mapped Business Unit</span>
                    <span className="font-extrabold text-navy block truncate">
                      {account.useCaseMapping[0]?.lenovo_business_unit || 'Infrastructure Solutions'}
                    </span>
                    <span className="text-[10px] text-gray-600 font-semibold block truncate">
                      {account.useCaseMapping[0]?.service_offering || 'Server & IT Refresh'}
                    </span>
                  </div>

                  <div className="bg-purple-50/50 p-3 rounded-lg border border-purple-100/60 space-y-1">
                    <span className="text-[9px] font-bold text-purple-700 uppercase tracking-wider block">3. Stakeholder Persona</span>
                    <span className="font-extrabold text-navy block truncate">
                      {account.contacts[0]?.name || 'Primary Contact'}
                    </span>
                    <span className="text-[10px] text-purple-900 font-semibold block truncate">
                      {account.contacts[0]?.role_title || 'Decision Maker'}
                    </span>
                  </div>

                  <div className="bg-amber-50/50 p-3 rounded-lg border border-amber-100/60 space-y-1">
                    <span className="text-[9px] font-bold text-amber-700 uppercase tracking-wider block">4. Outbound Draft State</span>
                    <span className="font-extrabold text-amber-900 block">
                      DRAFT PENDING REVIEW
                    </span>
                    <span className="text-[10px] text-amber-800 font-semibold block">
                      Human Operator Approval Required
                    </span>
                  </div>
                </div>
                {account.useCaseMapping[0]?.rationale && (
                  <div className="pt-2 border-t border-gray-200/60 text-[11px] text-gray-650 font-semibold leading-relaxed">
                    <strong className="text-navy">System Flag Alignment Rationale:</strong> {account.useCaseMapping[0].rationale}
                  </div>
                )}
              </div>
            </div>

            {/* Mapped Lenovo Use Cases */}
            <div className="border-t border-gray-100 pt-6">
              <h3 className="text-xs font-bold uppercase text-navy tracking-wider mb-3">Mapped Business Offerings</h3>
              <div className="flex flex-wrap gap-2">
                {account.useCaseMapping.map((u: any, idx: number) => (
                  <div 
                    key={idx}
                    className="bg-blue-50/50 border border-blue-100/50 px-3 py-2 rounded-lg text-xs"
                  >
                    <div className="font-bold text-navy mb-0.5">{u.lenovo_business_unit}</div>
                    <div className="text-gray-500 font-semibold">{u.service_offering}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Company Metadata Profile */}
            <div className="border-t border-gray-100 pt-6">
              <h3 className="text-xs font-bold uppercase text-navy tracking-wider mb-3">CRM Profile Data</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="block text-gray-400 font-bold mb-0.5">Founded</span>
                  <span className="font-semibold text-navy">{account.profile.founded || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-gray-400 font-bold mb-0.5">Employees</span>
                  <span className="font-semibold text-navy">{account.profile.employees || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-gray-400 font-bold mb-0.5">Locations</span>
                  <span className="font-semibold text-navy truncate block" title={account.profile.locations}>
                    {account.profile.locations || 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="block text-gray-400 font-bold mb-0.5">Financial Info</span>
                  <span className="font-semibold text-navy truncate block" title={account.profile.marketData}>
                    {account.profile.marketData || 'N/A'}
                  </span>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* SIGNAL ACTIVITY TAB */}
        {activeTab === 'signals' && (
          <div className="bg-white rounded-lg border border-card-border p-6 shadow-2xs" id="crm-tab-signals">
            
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xs font-bold uppercase text-navy tracking-wider">Signal Discovery Timeline</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Auto-validated events mapped from public files.</p>
              </div>
              
              <button
                onClick={() => setShowExcluded(!showExcluded)}
                className="text-xs font-bold text-acq-blue hover:text-blue-700 bg-blue-50 px-2.5 py-1 rounded"
              >
                {showExcluded ? 'Hide Excluded Signals' : `Show Excluded Signals (${account.signals.excluded.length})`}
              </button>
            </div>

            {/* Vertical timeline */}
            <div className="relative border-l border-gray-200 ml-4 pl-6 space-y-6">
              
              {/* Included & Excluded timeline nodes */}
              {[
                ...account.signals.included.map((s: any) => ({ ...s, type: 'INCLUDED' })),
                ...account.signals.contextOnly.map((s: any) => ({ ...s, type: 'CONTEXT' })),
                ...(showExcluded ? account.signals.excluded.map((s: any) => ({ ...s, type: 'EXCLUDED' })) : [])
              ]
                .sort((a, b) => (b.signal_strength_score || 0) - (a.signal_strength_score || 0))
                .map((sig: any) => {
                  const isExcluded = sig.type === 'EXCLUDED';
                  const isContext = sig.type === 'CONTEXT';

                  return (
                    <div key={sig.signal_id} className="relative group">
                      
                      {/* Timeline dot */}
                      <span className={`absolute -left-[30px] top-1.5 flex h-2 w-2 rounded-full ring-4 ring-white ${
                        isExcluded ? 'bg-gray-300' : isContext ? 'bg-amber-400' : 'bg-acq-blue'
                      }`} />

                      <div className={`p-4 rounded-lg border transition-all ${
                        isExcluded 
                          ? 'bg-gray-50 border-dashed border-gray-200 text-gray-400' 
                          : 'bg-white border-card-border hover:border-acq-blue'
                      }`}>
                        
                        <div className="flex justify-between items-start gap-2 mb-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                              isExcluded 
                                ? 'bg-gray-150 text-gray-500' 
                                : 'bg-blue-50 text-blue-700 border border-blue-100/50'
                            }`}>
                              {sig.signal_type}
                            </span>
                            {isExcluded && (
                              <span className="text-[9px] font-bold bg-red-50 text-danger-red border border-red-100 px-1.5 py-0.5 rounded">
                                Rejected
                              </span>
                            )}
                            {isContext && (
                              <span className="text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-100 px-1.5 py-0.5 rounded">
                                Context Watch
                              </span>
                            )}
                          </div>
                          
                          <span className="text-[10px] font-mono font-bold text-gray-400">
                            {sig.signal_id}
                          </span>
                        </div>

                        <p className={`text-xs font-bold ${isExcluded ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
                          {sig.signal_detail}
                        </p>

                        {isExcluded && sig.exclusion_reason && (
                          <p className="text-[10px] italic text-red-500 mt-1">
                            Reason: {sig.exclusion_reason}
                          </p>
                        )}

                        <div className="flex items-center space-x-3 mt-2 text-[10px] text-gray-400">
                          <span>Period: <strong className="text-gray-500">{sig.date_or_period}</strong></span>
                          <span>•</span>
                          <span>Source: <strong className="text-gray-500">{sig.source_link}</strong></span>
                          {sig.signal_strength_score && (
                            <>
                              <span>•</span>
                              <span>Score: <strong className="text-navy">{sig.signal_strength_score}</strong></span>
                            </>
                          )}
                        </div>

                      </div>

                    </div>
                  );
                })}

            </div>

          </div>
        )}

        {/* BU ALIGNMENT TAB */}
        {activeTab === 'bu-alignment' && (
          <div className="bg-white rounded-lg border border-card-border p-6 shadow-2xs space-y-6" id="crm-tab-bu-alignment">
            <div className="flex justify-between items-center mb-2">
              <div>
                <h3 className="text-xs font-bold uppercase text-navy tracking-wider">Business Unit offering Alignment</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Automated signal correlation to Lenovo’s core business segments.</p>
              </div>
            </div>

            <div className="space-y-4">
              {account.useCaseMapping && account.useCaseMapping.length > 0 ? (
                account.useCaseMapping.map((mapping: any, idx: number) => {
                  const buNameRaw = mapping.lenovo_business_unit || '';
                  let targetBU: 'ISG' | 'IDG' | 'SSG' = 'ISG';
                  if (buNameRaw.includes('Infrastructure') || buNameRaw.includes('Data Management')) {
                    targetBU = 'ISG';
                  } else if (buNameRaw.includes('Workforce') || buNameRaw.includes('PCs') || buNameRaw.includes('Hardware') || buNameRaw.includes('Device')) {
                    targetBU = 'IDG';
                  } else if (buNameRaw.includes('Services') || buNameRaw.includes('Solutions')) {
                    targetBU = 'SSG';
                  }

                  const refIds = (mapping.signal_ids_referenced || '')
                    .split(',')
                    .map((id: string) => id.trim())
                    .filter(Boolean);

                  const allSignals = [
                    ...(account.signals?.included || []),
                    ...(account.signals?.contextOnly || []),
                    ...(account.signals?.excluded || [])
                  ];

                  const matchingSignals = allSignals.filter((s: any) => refIds.includes(s.signal_id));

                  const matchingContact = account.contacts?.find((c: any) => {
                    const contactBU = c.mapped_business_unit || '';
                    return contactBU.toLowerCase().includes(buNameRaw.toLowerCase()) || 
                           (targetBU === 'ISG' && contactBU.includes('Infrastructure')) ||
                           (targetBU === 'IDG' && (contactBU.includes('Device') || contactBU.includes('Workforce') || contactBU.includes('Hardware'))) ||
                           (targetBU === 'SSG' && contactBU.includes('Services'));
                  }) || account.contacts?.[0];

                  return (
                    <div key={idx} className="bg-slate-50 border border-card-border rounded-xl p-5 space-y-4">
                      {/* BU Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-200/60 font-sans">
                        <div className="flex items-center space-x-2.5">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md font-mono ${
                            targetBU === 'ISG' ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20' :
                            targetBU === 'IDG' ? 'bg-purple-500/10 text-purple-600 border border-purple-500/20' :
                            'bg-teal-500/10 text-teal-600 border border-teal-500/20'
                          }`}>
                            {targetBU === 'ISG' ? 'Infrastructure Solutions' : targetBU === 'IDG' ? 'Intelligent Devices' : 'Solutions & Services'} Division
                          </span>
                          <h4 className="text-sm font-extrabold text-navy font-header">{mapping.lenovo_business_unit}</h4>
                        </div>
                        <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          mapping.priority === 'Primary' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          mapping.priority === 'Secondary' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                          'bg-gray-150 text-gray-500 border-gray-200'
                        }`}>
                          {mapping.priority} Focus
                        </span>
                      </div>

                      {/* Details Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                        <div className="space-y-1">
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">Service Offering Focus</span>
                          <span className="text-navy">{mapping.service_offering}</span>
                        </div>
                        <div className="space-y-1">
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">Target Buyer Persona</span>
                          <span className="text-gray-700">
                            {matchingContact ? `${matchingContact.name} (${matchingContact.role_title})` : 'VP of IT / Operations'}
                          </span>
                        </div>
                      </div>

                      {/* Alignment Rationale */}
                      <div className="bg-white p-3.5 rounded-lg border border-card-border space-y-1.5">
                        <span className="block text-[9px] uppercase font-bold text-acq-blue tracking-wider">System Mapping Rationale</span>
                        <p className="text-[11px] text-gray-650 font-medium leading-relaxed">
                          {mapping.rationale}
                        </p>
                      </div>

                      {/* Referenced Signals */}
                      {matchingSignals.length > 0 && (
                        <div className="space-y-2">
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">Supporting Trigger Signals</span>
                          <div className="space-y-2">
                            {matchingSignals.map((sig: any) => (
                              <div key={sig.signal_id} className="bg-white/80 p-3 rounded-lg border border-dashed border-gray-200 text-xs flex justify-between gap-4">
                                <div className="space-y-0.5">
                                  <div className="flex items-center space-x-1.5">
                                    <span className="text-[9px] font-bold text-gray-400 bg-gray-100 px-1 py-0.25 rounded font-mono">{sig.signal_id}</span>
                                    <span className="font-bold text-navy">{sig.signal_type}</span>
                                  </div>
                                  <p className="text-[10.5px] text-gray-500 font-semibold leading-relaxed">{sig.signal_detail}</p>
                                </div>
                                <div className="text-right shrink-0">
                                  <span className="block text-navy font-bold">{sig.signal_strength_score || 'N/A'}</span>
                                  <span className="text-[8px] font-bold text-gray-400 uppercase">Score</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center p-8 bg-gray-50 border border-dashed border-gray-200 rounded-lg text-gray-400">
                  No Business Unit mapping data available for this account.
                </div>
              )}
            </div>
          </div>
        )}

        {/* CONTACTS TAB */}
        {activeTab === 'contacts' && (
          <div className="bg-white rounded-lg border border-card-border p-6 shadow-2xs" id="crm-tab-contacts">
            <h3 className="text-xs font-bold uppercase text-navy tracking-wider mb-4">Target Personas</h3>
            
            <div className="space-y-3">
              {account.contacts.map((c: any) => {
                const isPrimary = c.primary_action_contact === 'Yes' || c.decision_authority === 'High';
                
                return (
                  <div 
                    key={c.contact_id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 rounded-lg border border-card-border hover:border-acq-blue transition-colors gap-3 bg-white"
                  >
                    <div className="flex items-start space-x-3">
                      {/* Star icon */}
                      <Star className={`h-4 w-4 mt-0.5 shrink-0 ${isPrimary ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} />
                      
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold text-navy">{c.name}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.25 rounded border ${getAuthorityColor(c.decision_authority)}`}>
                            {c.decision_authority} Authority
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-500 font-semibold">{c.role_title}</span>
                        <div className="text-[10px] text-gray-400 mt-1 flex items-center space-x-1.5">
                          <span className="font-mono">{c.email_dummy_demo_only}</span>
                          <span>•</span>
                          <span>Source: {c.source || 'Standard lookup'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 self-end sm:self-center">
                      <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded">
                        {c.mapped_business_unit}
                      </span>
                      
                      <button
                        onClick={() => showToast(`Draft added to sequence for ${c.name}`)}
                        className="bg-blue-50 hover:bg-blue-100 text-acq-blue font-bold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded transition-colors"
                      >
                        Add to Sequence
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SEQUENCE TAB */}
        {activeTab === 'sequence' && (
          <div className="bg-white rounded-xl border border-card-border p-6 shadow-2xs space-y-5" id="crm-tab-sequence">

            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase text-navy tracking-wider">Outbound Campaign Composer</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Select a touch, load a template, refine with AI, then fire the outbound sequence.</p>
              </div>
              <div className="flex items-center space-x-1.5 text-[10px] text-acq-blue font-bold">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Tone Engine Active</span>
              </div>
            </div>

            {/* Touchpoint selector strip */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {account.sequence.map((seq: any) => {
                const isSel = selectedTouch === seq.touch_number;
                const hasSent = sentOverride[seq.touch_number] || seq.send_status === 'Sent';
                const hasScheduled = !hasSent && seq.send_status === 'Scheduled';
                return (
                  <button
                    key={seq.touch_number}
                    onClick={() => setSelectedTouch(seq.touch_number)}
                    className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition-all select-none ${
                      isSel
                        ? 'border-acq-blue bg-blue-50/20 ring-1 ring-acq-blue/25 shadow-2xs'
                        : 'border-card-border bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-[9px] font-bold text-navy">Touch #{seq.touch_number}</span>
                    <span className="text-[8px] text-gray-400 font-semibold">Day {seq.day}</span>
                    {hasSent ? (
                      <span className="text-[7px] font-bold text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-100 self-start">Sent</span>
                    ) : hasScheduled ? (
                      <span className="text-[7px] font-bold text-amber-700 bg-amber-50 px-1 py-0.5 rounded border border-amber-100 self-start">Scheduled</span>
                    ) : (
                      <span className="text-[7px] font-bold text-gray-500 bg-gray-100 px-1 py-0.5 rounded border border-gray-200 self-start">Draft</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected touch workspace */}
            {(() => {
              const seq = account.sequence.find((s: any) => s.touch_number === selectedTouch);
              if (!seq) return null;

              const isSent = sentOverride[selectedTouch] || seq.send_status === 'Sent';
              const currentDraft = getDraft(seq);
              const primaryContact = account.contacts[0];

              return (
                <div className="border-t border-gray-100 pt-5 space-y-4">
                  {isSent ? (
                    /* ── Read-only: Sent message ─────────────────────────────── */
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Dispatched Copy</span>
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                          <Send className="h-2.5 w-2.5" /> Delivered
                        </span>
                      </div>

                      <div className="bg-slate-50 border border-gray-200 rounded-lg p-4 space-y-2 text-xs">
                        <div className="font-bold text-navy border-b border-gray-150 pb-1.5">
                          Subject: <span className="font-semibold text-gray-600">{currentDraft.subject}</span>
                        </div>
                        <p className="text-gray-600 leading-relaxed whitespace-pre-line font-semibold text-[10.5px]">
                          {currentDraft.body}
                        </p>
                      </div>

                      {/* Engagement row */}
                      <div className="grid grid-cols-3 gap-3 text-[10px]">
                        <div className="bg-emerald-50/30 border border-emerald-100 rounded-lg p-2.5 text-center">
                          <span className="block font-bold text-emerald-800">Delivered</span>
                          <span className="text-gray-500">Status</span>
                        </div>
                        <div className="bg-blue-50/30 border border-blue-100 rounded-lg p-2.5 text-center">
                          <span className="block font-bold text-blue-800">
                            {seq.opened === 'Yes' ? '👁 Opened' : '— Not Opened'}
                          </span>
                          <span className="text-gray-500">Open Tracking</span>
                        </div>
                        <div className="bg-teal-50/30 border border-teal-100 rounded-lg p-2.5 text-center">
                          <span className="block font-bold text-teal-800">
                            {seq.responded === 'Yes' ? '💬 Replied' : '— No Reply'}
                          </span>
                          <span className="text-gray-500">Response</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* ── Composer: editable draft ────────────────────────────── */
                    <div className="space-y-4">

                      {/* Human Review Status Banner */}
                      <div className={`p-3 border rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                        approvedOverride[selectedTouch]
                          ? 'bg-emerald-50/60 border-emerald-200/80'
                          : 'bg-amber-50/60 border-amber-200/80'
                      }`}>
                        <div className="flex items-center space-x-2">
                          <AlertCircle className={`h-4 w-4 shrink-0 ${approvedOverride[selectedTouch] ? 'text-emerald-600' : 'text-amber-600'}`} />
                          <div>
                            <span className={`text-[11px] font-bold block ${approvedOverride[selectedTouch] ? 'text-emerald-900' : 'text-amber-900'}`}>
                              {approvedOverride[selectedTouch] ? 'Outreach Draft Approved & Dispatched' : 'Outreach Safety Gate: Human Review Required'}
                            </span>
                            <span className={`text-[10px] font-semibold block ${approvedOverride[selectedTouch] ? 'text-emerald-700' : 'text-amber-700'}`}>
                              {approvedOverride[selectedTouch] ? 'Approved by operator and queued for outreach sequence.' : 'This email draft is staged in review queue. It will not be sent automatically.'}
                            </span>
                          </div>
                        </div>
                        <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border shrink-0 self-start sm:self-center ${
                          approvedOverride[selectedTouch]
                            ? 'bg-emerald-200/70 text-emerald-900 border-emerald-300'
                            : 'bg-amber-200/70 text-amber-900 border-amber-300'
                        }`}>
                          {approvedOverride[selectedTouch] ? 'APPROVED_BY_OPERATOR' : 'DRAFT_PENDING_REVIEW'}
                        </span>
                      </div>

                      {/* System Alignment Rationale Card */}
                      {account.useCaseMapping && account.useCaseMapping.length > 0 && (
                        <div className="bg-blue-50/30 border border-blue-100/70 rounded-lg p-3.5 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-acq-blue flex items-center gap-1">
                              <Sparkles className="h-3 w-3" />
                              <span>Signal $\rightarrow$ BU $\rightarrow$ Persona Pipeline Flag</span>
                            </span>
                            <span className="text-[9px] font-bold text-navy bg-white px-2 py-0.5 rounded border border-card-border">
                              Target BU: {account.useCaseMapping[0].lenovo_business_unit}
                            </span>
                          </div>
                          <p className="text-[11px] text-navy font-bold">
                            Offering: <span className="text-acq-blue">{account.useCaseMapping[0].service_offering}</span> | Recipient: <span className="text-gray-700">{primaryContact?.name} ({primaryContact?.role_title})</span>
                          </p>
                          <p className="text-[10.5px] text-gray-600 font-semibold leading-relaxed">
                            <strong className="text-navy">System Rationale:</strong> {account.useCaseMapping[0].rationale}
                          </p>
                        </div>
                      )}

                      {/* Templates row */}
                      <div className="space-y-1.5">
                        <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">Load Template</span>
                        <div className="flex flex-wrap gap-1.5">
                          {emailTemplates.map((tpl) => (
                            <button
                              key={tpl.name}
                              onClick={() => applyTemplate(tpl, seq)}
                              className="text-[9px] font-bold text-navy bg-slate-100 hover:bg-acq-blue hover:text-white px-2.5 py-1.5 rounded-md transition-all border border-transparent hover:border-acq-blue/20"
                            >
                              {tpl.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* AI tone rewriter */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">AI Tone Refiner</span>
                          {isRewriting && (
                            <span className="text-[9px] text-acq-blue font-bold flex items-center gap-1 animate-pulse">
                              <Sparkles className="h-3 w-3 animate-spin" /> Rewriting with live signals…
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            onClick={() => rewriteTone('formal', seq)}
                            disabled={isRewriting}
                            className="text-[9px] font-bold text-white bg-navy hover:bg-black py-1.5 rounded-md flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                          >
                            <Sparkles className="h-3 w-3 shrink-0" /> Professional
                          </button>
                          <button
                            onClick={() => rewriteTone('casual', seq)}
                            disabled={isRewriting}
                            className="text-[9px] font-bold text-navy bg-slate-100 hover:bg-slate-200 py-1.5 rounded-md flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                          >
                            <Sparkles className="h-3 w-3 shrink-0" /> Casual
                          </button>
                          <button
                            onClick={() => rewriteTone('concise', seq)}
                            disabled={isRewriting}
                            className="text-[9px] font-bold text-navy bg-slate-100 hover:bg-slate-200 py-1.5 rounded-md flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                          >
                            <Sparkles className="h-3 w-3 shrink-0" /> Bullet Points
                          </button>
                        </div>
                      </div>

                      {/* Editable email fields */}
                      <div className="bg-white border border-card-border rounded-lg p-4 shadow-3xs space-y-3">
                        {/* To: */}
                        <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider shrink-0">To:</span>
                          <span className="text-[11px] font-semibold text-navy">
                            {primaryContact?.name} &lt;{primaryContact?.email_dummy_demo_only}&gt;
                          </span>
                        </div>
                        {/* Subject */}
                        <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider shrink-0">Subject:</span>
                          <input
                            type="text"
                            value={currentDraft.subject}
                            onChange={(e) => setDraft(seq.touch_number, 'subject', e.target.value)}
                            className="flex-1 text-xs font-bold text-navy bg-transparent outline-none border-none p-0 focus:ring-0"
                            placeholder="Email Subject Line"
                          />
                        </div>
                        {/* Body */}
                        <div>
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1.5">Body</span>
                          <textarea
                            value={currentDraft.body}
                            onChange={(e) => setDraft(seq.touch_number, 'body', e.target.value)}
                            rows={9}
                            className="w-full text-[10.5px] text-gray-700 leading-relaxed font-semibold bg-slate-50/30 hover:bg-slate-50/60 focus:bg-white border border-transparent focus:border-acq-blue/30 rounded-md p-2.5 outline-none font-sans transition-all resize-none"
                            placeholder="Outreach copy or template text…"
                          />
                        </div>
                      </div>

                      {/* Persona alignment note */}
                      {seq.tone_note && (
                        <div className="bg-blue-50/20 border border-blue-100/60 rounded-lg p-3 text-[10px] text-gray-600 leading-relaxed italic font-semibold">
                          <strong className="not-italic font-bold text-navy text-[9px] uppercase tracking-wider block mb-0.5">Persona Alignment Note:</strong>
                          {seq.tone_note}
                        </div>
                      )}

                      {/* Send action */}
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[9px] font-bold text-gray-400">
                          {seq.touch_number === 1 ? '💡 Staged as Draft — Requires Operator Approval' : `💡 Auto-schedules Day ${seq.day} after Touch #1 is approved`}
                        </span>
                        <button
                          onClick={() => handleApproveDraft(selectedTouch, primaryContact?.name || 'Prospect')}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold px-4 py-2.5 rounded-md flex items-center gap-1.5 transition-all shadow-sm"
                        >
                          <Send className="h-3.5 w-3.5 shrink-0" />
                          Approve & Queue Dispatch
                        </button>
                      </div>

                    </div>
                  )}
                </div>
              );
            })()}

            {/* Tone Comparison Matrix (collapsible) */}
            <div className="border-t border-gray-100 pt-5">
              <button
                onClick={() => setShowToneMatrix(!showToneMatrix)}
                className="flex items-center justify-between w-full text-left text-xs font-bold text-navy uppercase tracking-wider bg-gray-50/70 p-3 rounded-lg border border-card-border"
              >
                <div className="flex items-center space-x-2">
                  <Info className="h-4 w-4 text-acq-blue" />
                  <span>Outreach Rationale Comparison</span>
                </div>
                <span>{showToneMatrix ? 'Collapse ▴' : 'Expand ▾'}</span>
              </button>

              {showToneMatrix && (
                <div className="mt-4 border border-card-border rounded-lg overflow-hidden bg-white animate-fadeIn">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2.5 text-left font-bold text-navy uppercase tracking-wider w-1/4">Comparison Point</th>
                        <th className="px-4 py-2.5 text-left font-bold text-red-600 uppercase tracking-wider">What to Avoid</th>
                        <th className="px-4 py-2.5 text-left font-bold text-teal-600 uppercase tracking-wider">EvolvWork Approach</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {dashboardData.toneComparison.map((item, index) => (
                        <tr key={index} className="hover:bg-gray-50/30 transition-colors">
                          <td className="px-4 py-3 font-bold text-navy align-top">{item.comparison_point}</td>
                          <td className="px-4 py-3 text-red-500 bg-red-50/10 italic align-top whitespace-pre-line leading-relaxed">{item.generic_approach_avoid}</td>
                          <td className="px-4 py-3 text-navy bg-teal-50/5 font-semibold align-top whitespace-pre-line leading-relaxed">{item.our_approach_kopran_example}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>
        )}
        {/* ALERT TAB */}
        {activeTab === 'alert' && (
          <div className="bg-white rounded-lg border border-card-border p-6 shadow-2xs" id="crm-tab-alert">
            <h3 className="text-xs font-bold uppercase text-navy tracking-wider mb-4">GTM Instant Alerts</h3>
            
            {account.alert.triggered === 'YES' ? (
              <div className="border border-red-200/80 rounded-lg p-5 bg-red-50/30">
                <div className="flex items-start space-x-3">
                  <div className="bg-red-500 text-white p-2 rounded-lg shrink-0">
                    <AlertCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-red-700">🔥 Hot Lead Alert Triggered</h4>
                    <p className="text-xs text-gray-600 mt-1 leading-relaxed font-semibold">
                      This account has triggered a high-intent score alert (Score: <strong className="text-navy">{account.alert.top_signal_score}</strong>). 
                      Outbound sequences have been prioritized.
                    </p>
                    <div className="flex flex-wrap gap-4 mt-4 text-[10px] font-bold text-gray-500">
                      <span>Slack Notification: <strong className="text-gray-700">#{account.alert.channel}</strong></span>
                      <span>Target Leads Inbox: <strong className="text-gray-700">{account.alert.user}</strong></span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="border border-dashed border-gray-200 rounded-lg p-8 text-center text-gray-500">
                No active sales alerts have been triggered for this account. Current status: Monitoring.
              </div>
            )}
          </div>
        )}

      </div>
    </main>
  );
};
