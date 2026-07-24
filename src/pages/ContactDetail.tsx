import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Send, Sparkles, Building, AlertCircle
} from 'lucide-react';
import { getAcquisitionAccounts } from '../utils/dataHelper';
import { showToast } from '../utils/toast';
import dashboardData from '../evolvwork_dashboard_data.json';

export const ContactDetail = () => {
  const { contactId } = useParams<{ contactId: string }>();
  const navigate = useNavigate();
  const accounts = getAcquisitionAccounts();

  // Find contact & parent account across all data (acquisition & retention)
  let contact: any = null;
  let account: any = null;

  const allAccounts = [...accounts, ...dashboardData.retention];
  for (const acc of allAccounts) {
    const c = acc.contacts.find((x: any) => x.contact_id === contactId);
    if (c) {
      contact = c;
      account = acc;
      break;
    }
  }

  // Local override state for email outreach drafts
  const [sentOverride, setSentOverride] = useState<Record<number, boolean>>({});

  // Track currently selected touch point in outbox editor
  const [selectedTouch, setSelectedTouch] = useState<number>(1);

  // Initialize draft content for all touch points
  const [drafts, setDrafts] = useState<Record<number, { subject: string; body: string }>>(() => {
    const initial: Record<number, { subject: string; body: string }> = {};
    account.sequence.forEach((s: any) => {
      initial[s.touch_number] = { subject: s.subject, body: s.body };
    });
    return initial;
  });

  const [isRewriting, setIsRewriting] = useState<boolean>(false);

  if (!contact || !account) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 bg-page-bg">
        <div className="bg-white rounded-lg border border-card-border p-8 text-center max-w-md shadow-xs">
          <AlertCircle className="h-12 w-12 text-danger-red mx-auto mb-4" />
          <h2 className="text-xl font-bold text-navy mb-2">Contact Not Found</h2>
          <p className="text-gray-500 text-sm mb-6">The requested contact ID does not exist in our systems.</p>
          <button 
            onClick={() => navigate('/pipeline')} 
            className="bg-navy hover:bg-black text-white text-xs font-bold px-4 py-2 rounded-md transition-colors"
          >
            Go to Pipeline Board
          </button>
        </div>
      </div>
    );
  }

  // Find business unit mapping in parent account
  const buMapping = account.useCaseMapping.find(
    (u: any) => u.lenovo_business_unit === contact.mapped_business_unit
  ) || account.useCaseMapping[0]; // fallback to first mapping

  // Resolve referenced signals
  const referencedSignalIds = buMapping 
    ? buMapping.signal_ids_referenced.split(',').map((s: string) => s.trim()) 
    : [];

  const referencedSignals = [
    ...account.signals.included,
    ...account.signals.contextOnly
  ].filter((s: any) => referencedSignalIds.includes(s.signal_id));
  
  // Custom toast trigger
  const handleSendDraft = (touchNumber: number) => {
    setSentOverride(prev => ({ ...prev, [touchNumber]: true }));
    showToast(`EMAIL SENT TO ${contact.name.toUpperCase()}`);
  };

  const templates = [
    {
      name: 'Intent Alignment',
      subject: 'Quick question regarding {{COMPANY}}\'s expansion',
      body: 'Hi {{CONTACT}},\n\nI noticed the recent signal regarding {{SIGNAL}} at {{COMPANY}}.\n\nGiven this expansion, I wanted to reach out regarding our {{OFFERING}} solutions, which have helped similar companies streamline their setup and scale efficiently.\n\nWould you be open to a quick 10-minute call next week to see if there is alignment?\n\nBest regards,\nLenovo GTM Team'
    },
    {
      name: 'PAS Framework',
      subject: 'Streamlining operations post-merger at {{COMPANY}}',
      body: 'Hi {{CONTACT}},\n\nConsolidating operations after major changes like {{SIGNAL}} can introduce temporary infrastructure and device bottlenecks.\n\nEvolvxWork\'s {{OFFERING}} offers an agile way to provision hardware and services without capital expenditure overhead.\n\nLet me know if you are open to a brief chat to discuss how we can support {{COMPANY}}.\n\nBest,\nLenovo GTM Team'
    },
    {
      name: 'Challenger Pitch',
      subject: 'Supporting {{COMPANY}}\'s growth with {{OFFERING}}',
      body: 'Hi {{CONTACT}},\n\nWith {{COMPANY}}\'s rapid scaling (specifically {{SIGNAL}}), keeping device provisioning and support aligned with headcount is a common challenge.\n\nOur {{OFFERING}} provides pre-configured devices on demand so new hires can be productive from day one.\n\nAre you available for a brief discussion this Thursday?\n\nBest,\nLenovo GTM Team'
    }
  ];

  const handleApplyTemplate = (tpl: typeof templates[0]) => {
    const signalText = referencedSignals[0]?.signal_detail || (account.signals.included[0]?.signal_detail || 'recent growth milestones');
    const offeringText = buMapping?.service_offering_focus || contact.mapped_business_unit;
    
    const resolvedSubject = tpl.subject
      .replace(/{{COMPANY}}/g, account.name)
      .replace(/{{CONTACT}}/g, contact.name)
      .replace(/{{SIGNAL}}/g, signalText)
      .replace(/{{OFFERING}}/g, offeringText);

    const resolvedBody = tpl.body
      .replace(/{{COMPANY}}/g, account.name)
      .replace(/{{CONTACT}}/g, contact.name)
      .replace(/{{SIGNAL}}/g, signalText)
      .replace(/{{OFFERING}}/g, offeringText);

    setDrafts(prev => ({
      ...prev,
      [selectedTouch]: { subject: resolvedSubject, body: resolvedBody }
    }));
    
    showToast(`Loaded "${tpl.name}" template with dynamic placeholders!`);
  };

  const handleRewrite = (tone: string) => {
    setIsRewriting(true);
    setTimeout(() => {
      setIsRewriting(false);
      const signalText = referencedSignals[0]?.signal_detail || (account.signals.included[0]?.signal_detail || 'recent growth milestones');
      const offeringText = buMapping?.service_offering_focus || contact.mapped_business_unit;
      let newBody = drafts[selectedTouch].body;
      let newSubject = drafts[selectedTouch].subject;

      if (tone === 'formal') {
        newSubject = `Strategic Alignment: Lenovo & ${account.name}`;
        newBody = `Dear ${contact.name},\n\nI am writing to you in light of recent intelligence regarding the following milestone: ${signalText}.\n\nAs ${contact.role_title || 'a key decision maker'} at ${account.name}, you may be interested in how our ${offeringText} provides secure, compliant endpoints at scale.\n\nI welcome the opportunity to coordinate a formal introduction.\n\nSincerely,\nLenovo GTM Team`;
      } else if (tone === 'casual') {
        newSubject = `Hey ${contact.name.split(' ')[0]} - quick thought on ${account.name}`;
        newBody = `Hey ${contact.name.split(' ')[0]},\n\nSaw that you guys are making big moves lately, especially with: ${signalText}.\n\nThought I\'d reach out because we help companies like yours with ${offeringText} so you don\'t have to worry about hardware procurement and setup.\n\nLet me know if you have 5 mins for a casual chat sometime next week!\n\nCheers,\nLenovo GTM Team`;
      } else if (tone === 'concise') {
        newSubject = `Outsource Device Management: ${account.name}`;
        newBody = `Hi ${contact.name},\n\nFollowing your milestone (${signalText}), we can help streamline device setup via ${offeringText}:\n\n• Zero-touch deployment for remote teams\n• Full asset recovery & lifecycle support\n• Scale up/down as needed\n\nOpen to a brief call this week?\n\nBest,\nLenovo GTM Team`;
      }

      setDrafts(prev => ({
        ...prev,
        [selectedTouch]: { subject: newSubject, body: newBody }
      }));
      showToast(`Rewritten email in "${tone}" tone!`);
    }, 600);
  };

  const handleSubjectChange = (val: string) => {
    setDrafts(prev => ({
      ...prev,
      [selectedTouch]: { ...prev[selectedTouch], subject: val }
    }));
  };

  const handleBodyChange = (val: string) => {
    setDrafts(prev => ({
      ...prev,
      [selectedTouch]: { ...prev[selectedTouch], body: val }
    }));
  };

  // Authority badge helper
  const getAuthorityBadgeColor = (auth: string) => {
    switch (auth) {
      case 'High':
        return 'bg-red-50 text-danger-red border border-red-200';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border border-amber-200';
      default:
        return 'bg-gray-100 text-gray-500 border border-gray-200';
    }
  };

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8 flex flex-col" id="contact-crm-detail">
      
      {/* Back link */}
      <div className="flex items-center gap-2.5 mb-6">
        <button 
          onClick={() => navigate('/pipeline')} 
          className="h-8 w-8 flex items-center justify-center rounded-lg bg-white hover:bg-gray-50 border border-card-border text-gray-400 hover:text-navy transition-all shadow-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
          Contact Pipeline Board
        </span>
      </div>

      {/* HEADER SECTION */}
      <div className="bg-white rounded-xl border border-card-border shadow-sm mb-6 overflow-hidden">
        {/* Accent bar */}
        <div className="h-1" style={{ background: 'linear-gradient(90deg, #2d4db5 0%, #38e8ff 100%)' }} />
        <div className="p-6 flex flex-col md:flex-row md:items-start md:justify-between gap-5">
          <div className="flex-1">
            {/* Chips row */}
            <div className="flex flex-wrap items-center gap-1.5 mb-3">
              <span className="text-[9px] font-bold font-mono text-gray-400 bg-gray-100 px-2 py-1 rounded-md">
                {contact.contact_id}
              </span>
              <span className="text-[9px] font-bold text-acq-blue bg-blue-50 px-2 py-1 rounded-md border border-blue-100">
                {contact.mapped_business_unit}
              </span>
              <span className={`text-[9px] font-bold px-2 py-1 rounded-md border uppercase ${getAuthorityBadgeColor(contact.decision_authority)}`}>
                {contact.decision_authority} Authority
              </span>
            </div>

            <h1 className="text-2xl font-extrabold text-navy tracking-tight leading-tight">
              {contact.name}
            </h1>
            <p className="text-sm font-semibold text-gray-500 mt-1">
              {contact.role_title}
            </p>
            <p className="text-[10px] font-mono text-gray-400 mt-1.5">{contact.email_dummy_demo_only}</p>
          </div>

          {/* Parent account card */}
          <Link 
            to={`/accounts/${account.id}`}
            className="flex items-center gap-3 bg-slate-50 border border-card-border p-4 rounded-xl hover:border-acq-blue hover:bg-blue-50/20 transition-all group min-w-[200px] max-w-xs"
          >
            <div className="h-9 w-9 rounded-lg bg-white border border-card-border shadow-xs flex items-center justify-center text-navy shrink-0 group-hover:border-acq-blue/50 transition-colors">
              <Building className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[8.5px] uppercase font-bold text-gray-400 tracking-wider mb-0.5">Parent Account</span>
              <span className="block text-[12px] font-extrabold text-navy truncate group-hover:text-acq-blue transition-colors">{account.name}</span>
              <span className="block text-[10px] text-gray-400 font-medium truncate">{account.profile.industry}</span>
            </div>
          </Link>
        </div>
      </div>

      {/* TWO-COLUMN DETAIL LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* LEFT COLUMN: GTM Alignment & Signals (3/5 width) */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* GTM Use Case Card */}
          <div className="bg-white border border-card-border rounded-xl shadow-sm overflow-hidden">
            {/* Section header bar */}
            <div className="flex items-center gap-2 px-5 py-3.5 border-b border-gray-100 bg-slate-50/40">
              <div className="h-6 w-6 rounded-md bg-blue-50 flex items-center justify-center">
                <Sparkles className="h-3.5 w-3.5 text-acq-blue" />
              </div>
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-navy">GTM Business Unit Assignment</h3>
            </div>

            <div className="p-5">
              {buMapping ? (
                <div className="space-y-4">
                  <div>
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Assigned Unit</span>
                    <span className="text-base font-extrabold text-navy leading-tight">{buMapping.lenovo_business_unit}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Service Offering Focus</span>
                    <span className="text-sm font-semibold text-gray-700">{buMapping.service_offering}</span>
                  </div>
                  <div className="pt-3 border-t border-gray-100">
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">Targeting Rationale</span>
                    <p className="text-[11px] text-gray-600 leading-relaxed font-medium">
                      {buMapping.rationale}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-400">No business unit targeting rules active for this contact.</p>
              )}
            </div>
          </div>

          {/* Triggering Signals Card */}
          <div className="bg-white border border-card-border rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-slate-50/40">
              <div className="flex items-center gap-2">
                <div className="h-6 w-6 rounded-md bg-blue-50 flex items-center justify-center">
                  <AlertCircle className="h-3.5 w-3.5 text-acq-blue" />
                </div>
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-navy">Triggering Milestones</h3>
              </div>
              <span className="text-[9px] font-bold text-acq-blue bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
                {referencedSignals.length} signals
              </span>
            </div>

            <div className="p-5">
              {referencedSignals.length > 0 ? (
                <div className="space-y-3">
                  {referencedSignals.map((sig: any, idx: number) => (
                    <div key={idx} className="rounded-xl border border-card-border bg-white shadow-xs overflow-hidden hover:border-acq-blue/40 transition-colors">
                      {/* Signal left-accent */}
                      <div className="flex">
                        <div className="w-0.5 bg-acq-blue/40 rounded-l shrink-0" />
                        <div className="flex-1 p-4">
                          <div className="flex justify-between items-start gap-2 mb-2">
                            <span className="text-[9px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
                              {sig.signal_type}
                            </span>
                            {sig.signal_strength_score && (
                              <span className="text-[9px] font-bold text-navy bg-slate-100 px-2 py-0.5 rounded-full">
                                Score <span className="text-acq-blue">{sig.signal_strength_score}</span>
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] font-bold text-navy leading-snug mb-1.5">
                            {sig.signal_detail}
                          </p>
                          {sig.why_it_matters && (
                            <p className="text-[10px] text-gray-500 font-medium leading-relaxed mb-2">
                              <span className="font-bold text-gray-400">Why it matters: </span>{sig.why_it_matters}
                            </p>
                          )}
                          <div className="flex items-center gap-3 text-[9px] text-gray-400 font-medium">
                            <span>Period: <strong className="text-gray-600">{sig.date_or_period}</strong></span>
                            <span className="text-gray-200">·</span>
                            <span>Source: <strong className="text-gray-600">{sig.source_link}</strong></span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400">No active intent signals mapped to this business unit.</p>
              )}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Active Sequences (2/5 width) */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="bg-white border border-card-border rounded-xl shadow-sm overflow-hidden space-y-0">
            {/* Accent bar */}
            <div className="h-0.5" style={{ background: 'linear-gradient(90deg, #2d4db5 0%, #38e8ff 100%)' }} />
            <div className="px-5 py-4 border-b border-gray-100 bg-slate-50/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-6 w-6 rounded-md bg-blue-50 flex items-center justify-center">
                  <Sparkles className="h-3.5 w-3.5 text-acq-blue" />
                </div>
                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-navy leading-none">Sequence Composer</h3>
                  <p className="text-[8.5px] text-gray-400 font-medium mt-0.5">Select, refine with AI, and send.</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setSentOverride(prev => {
                      const next = { ...prev };
                      account.sequence.forEach((s: any) => {
                        next[s.touch_number] = false;
                      });
                      return next;
                    });
                    showToast('Sequence reset to draft mode');
                  }}
                  className="text-[9px] font-bold text-gray-500 hover:text-red-500 bg-white border border-gray-200 hover:border-red-200 px-2.5 py-1 rounded-md transition-colors uppercase tracking-wider shadow-xs"
                >
                  Reset All to Draft
                </button>
                <span className="text-[8px] font-bold text-acq-blue uppercase tracking-wider bg-blue-50 border border-blue-100 px-2 py-1 rounded-full">
                  AI Active
                </span>
              </div>
            </div>
            <div className="p-5 space-y-4">

            {/* Sequence Touchpoint Selector Row */}
            <div className="grid grid-cols-3 gap-2">
              {account.sequence.map((seq: any) => {
                const isSel = selectedTouch === seq.touch_number;
                const override = sentOverride[seq.touch_number];
                const hasSent = override === true || (override === undefined && seq.send_status === 'Sent');
                const hasScheduled = override === undefined && seq.send_status === 'Scheduled';
                
                return (
                  <button
                    key={seq.touch_number}
                    onClick={() => setSelectedTouch(seq.touch_number)}
                    className={`p-2.5 rounded-lg border text-left flex flex-col justify-between transition-all select-none ${
                      isSel 
                        ? 'border-acq-blue bg-blue-50/10 ring-1 ring-acq-blue/20' 
                        : 'border-card-border bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-[9px] font-bold text-navy">Touch #{seq.touch_number}</span>
                    <span className="text-[8px] text-gray-400 font-semibold mb-1">Day {seq.day}</span>
                    <div>
                      {hasSent ? (
                        <span className="inline-flex items-center text-[7px] font-bold text-emerald-650 bg-emerald-50 px-1 rounded-sm border border-emerald-100">Sent</span>
                      ) : hasScheduled ? (
                        <span className="inline-flex items-center text-[7px] font-bold text-amber-650 bg-amber-50 px-1 rounded-sm border border-amber-100">Scheduled</span>
                      ) : (
                        <span className="inline-flex items-center text-[7px] font-bold text-slate-550 bg-gray-100 px-1 rounded-sm border border-gray-200">Draft</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Touch Workspace */}
            {(() => {
              const seq = account.sequence.find((s: any) => s.touch_number === selectedTouch);
              if (!seq) return null;

              const override = sentOverride[selectedTouch];
              const isSent = override === true || (override === undefined && seq.send_status === 'Sent');
              const isScheduled = override === undefined && seq.send_status === 'Scheduled';
              const currentDraft = drafts[selectedTouch] || { subject: seq.subject, body: seq.body };

              return (
                <div className="space-y-4 pt-2 border-t border-gray-100">
                  {isSent ? (
                    /* Read-Only Sent State */
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Dispatched Message</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold text-emerald-650 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-250 flex items-center">
                            <Send className="h-2 w-2 mr-1" />
                            Delivered to Inbox
                          </span>
                        </div>
                      </div>

                      <div className="bg-slate-50 border border-gray-200 rounded-lg p-3.5 space-y-2 text-xs">
                        <div className="font-bold text-navy border-b border-gray-150 pb-1.5">
                          Subject: <span className="font-semibold text-gray-600">{currentDraft.subject}</span>
                        </div>
                        <p className="text-gray-650 leading-relaxed whitespace-pre-line font-semibold text-[10.5px]">
                          {currentDraft.body}
                        </p>
                      </div>

                      {/* Interaction Mock Log */}
                      <div className="bg-emerald-50/20 border border-emerald-100 rounded-lg p-3 flex justify-between text-[10px] text-gray-600">
                        <div>
                          <span className="font-bold text-emerald-800">Engagement Score:</span> High
                        </div>
                        <div>
                          <span>👁 Opened: Yes</span>
                        </div>
                        <div>
                          <span>💬 Replied: Yes (CC'd)</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Composer / Editor State */
                    <div className="space-y-3 animate-fadeIn">
                      {/* Templates Loader Row */}
                      <div className="space-y-1.5">
                        <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">Load Template Template</span>
                        <div className="flex flex-wrap gap-1.5">
                          {templates.map((tpl) => (
                            <button
                              key={tpl.name}
                              onClick={() => handleApplyTemplate(tpl)}
                              className="text-[9px] font-bold text-navy bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded transition-colors"
                            >
                              {tpl.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* AI Tone Rewriter & Loading Animation */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider">AI Tone Refiner</span>
                          {isRewriting && (
                            <span className="text-[9px] text-acq-blue font-bold flex items-center animate-pulse">
                              <Sparkles className="h-3 w-3 mr-1 animate-spin" />
                              AI Rewriting...
                            </span>
                          )}
                        </div>
                        <div className="flex space-x-1.5">
                          <button
                            onClick={() => handleRewrite('formal')}
                            disabled={isRewriting}
                            className="flex-1 text-[9px] font-bold text-white bg-navy hover:bg-black px-2 py-1.5 rounded flex items-center justify-center space-x-1 transition-all disabled:opacity-50"
                          >
                            <Sparkles className="h-3 w-3 shrink-0" />
                            <span>Professional</span>
                          </button>
                          <button
                            onClick={() => handleRewrite('casual')}
                            disabled={isRewriting}
                            className="flex-1 text-[9px] font-bold text-navy bg-slate-100 hover:bg-slate-200 px-2 py-1.5 rounded flex items-center justify-center space-x-1 transition-all disabled:opacity-50"
                          >
                            <Sparkles className="h-3 w-3 shrink-0" />
                            <span>Casual</span>
                          </button>
                          <button
                            onClick={() => handleRewrite('concise')}
                            disabled={isRewriting}
                            className="flex-1 text-[9px] font-bold text-navy bg-slate-100 hover:bg-slate-200 px-2 py-1.5 rounded flex items-center justify-center space-x-1 transition-all disabled:opacity-50"
                          >
                            <Sparkles className="h-3 w-3 shrink-0" />
                            <span>Bullet Points</span>
                          </button>
                        </div>
                      </div>

                      {/* Editor Fields */}
                      <div className="space-y-2.5 bg-white border border-card-border p-3.5 rounded-lg shadow-3xs">
                        {/* Subject */}
                        <div className="flex items-center border-b border-gray-100 pb-2">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mr-2 shrink-0">Subject:</span>
                          <input 
                            type="text"
                            value={currentDraft.subject}
                            onChange={(e) => handleSubjectChange(e.target.value)}
                            className="w-full text-xs font-bold text-navy bg-transparent outline-none border-none p-0 focus:ring-0"
                            placeholder="Email Subject Line"
                          />
                        </div>

                        {/* Body Textarea */}
                        <div>
                          <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Email Body</span>
                          <textarea
                            value={currentDraft.body}
                            onChange={(e) => handleBodyChange(e.target.value)}
                            rows={8}
                            className="w-full text-[10.5px] text-gray-650 leading-relaxed font-semibold bg-slate-50/30 hover:bg-slate-50/50 focus:bg-white border border-transparent focus:border-acq-blue/20 rounded p-2 outline-none font-sans transition-all resize-none focus:ring-0"
                            placeholder="Outreach copy templates or custom text..."
                          />
                        </div>
                      </div>

                      {/* Outbox Actions */}
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[9px] font-bold text-gray-400">
                          {isScheduled ? '💡 Day 4 Touch Auto-schedules after Touch #1 sends' : '💡 Day 0 Touchpoint (Immediate send)'}
                        </span>

                        <button
                          onClick={() => handleSendDraft(selectedTouch)}
                          className="bg-acq-blue hover:bg-blue-600 text-white text-[10px] font-bold px-4 py-2 rounded-md flex items-center space-x-1.5 transition-all shadow-3xs"
                        >
                          <Send className="h-3 w-3 shrink-0" />
                          <span>Send Outbound Draft</span>
                        </button>
                      </div>

                    </div>
                  )}

                  {/* Why this tone works (collapsible text) */}
                  <div className="border-t border-gray-100 pt-3">
                    <p className="text-[9.5px] italic text-gray-500 leading-normal font-semibold">
                      <strong className="text-gray-650 font-bold uppercase tracking-wider text-[8px] block not-italic mb-0.5">Campaign Persona Alignment:</strong>
                      {seq.tone_note}
                    </p>
                  </div>
                </div>
              );
            })()}

            </div>{/* end p-5 inner wrapper */}
          </div>{/* end composer card */}

        </div>

      </div>

    </main>
  );
};
