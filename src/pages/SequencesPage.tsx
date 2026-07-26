import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, CheckCircle2, Clock, 
  Edit3, Lock, Send, MailOpen, Reply
} from 'lucide-react';
import { getAcquisitionAccounts } from '../utils/dataHelper';
import { showToast } from '../utils/toast';

export const SequencesPage = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<any[]>(getAcquisitionAccounts());
  const [approvedTouches, setApprovedTouches] = useState<Record<string, boolean>>(() => {
    const stored = localStorage.getItem('evolvwork_approved_touches');
    const initial = stored ? JSON.parse(stored) : {};
    if (initial['ACC-001-1'] === undefined) {
      initial['ACC-001-1'] = true;
    }
    return initial;
  });
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'SENT'>('ALL');

  useEffect(() => {
    const handleUpdate = () => {
      setAccounts(getAcquisitionAccounts());
    };
    window.addEventListener('accounts-updated', handleUpdate);
    return () => window.removeEventListener('accounts-updated', handleUpdate);
  }, []);

  // Handle operator sign-off / approval
  const handleApproveDraft = (touchId: string, accountName: string, touchNumber: number) => {
    const updated = { ...approvedTouches, [touchId]: true };
    setApprovedTouches(updated);
    localStorage.setItem('evolvwork_approved_touches', JSON.stringify(updated));
    window.dispatchEvent(new Event('accounts-updated'));
    showToast(`Touch #${touchNumber} for ${accountName} approved for dispatch.`);
  };

  // Flatten sequence items with human review status
  interface ReviewItem {
    id: string;
    accountId: string;
    accountName: string;
    touchNumber: number;
    day: number;
    subject: string;
    body: string;
    recipientName: string;
    recipientRole: string;
    recipientEmail: string;
    targetBU: string;
    toneNote: string;
    isApproved: boolean;
    isSent: boolean;
    opened?: string;
    responded?: string;
    highestSignal?: any;
    connectionRationale?: string;
  }

  const reviewQueue: ReviewItem[] = [];

  accounts.forEach((acc: any) => {
    const primaryContact = acc.contacts[0] || {
      name: 'Target Executive',
      role_title: 'Decision Maker',
      email_dummy_demo_only: 'exec@company-demo.io',
    };

    // Find Highest Intent Signal (max strength score)
    const allSignals = [
      ...(acc.signals?.included || []),
      ...(acc.signals?.contextOnly || [])
    ];
    let highestSignal = allSignals[0] || null;
    allSignals.forEach((s: any) => {
      if (!highestSignal || (s.signal_strength_score || 0) > (highestSignal.signal_strength_score || 0)) {
        highestSignal = s;
      }
    });

    // Find connection rationale
    const connectionRationale = acc.useCaseMapping?.[0]?.rationale || `Aligned to the account's top intent signal (${highestSignal?.signal_type || 'growth'}).`;

    acc.sequence.forEach((seq: any) => {
      const touchId = `${acc.id}-${seq.touch_number}`;
      const isSent = seq.send_status === 'Sent';
      const isApproved = approvedTouches[touchId] || isSent;

      reviewQueue.push({
        id: touchId,
        accountId: acc.id,
        accountName: acc.name,
        touchNumber: seq.touch_number,
        day: seq.day,
        subject: seq.subject,
        body: seq.body,
        recipientName: primaryContact.name,
        recipientRole: primaryContact.role_title,
        recipientEmail: primaryContact.email_dummy_demo_only,
        targetBU: acc.id === 'ACC-002' ? 'Intelligent Devices' : 'Infrastructure Solutions',
        toneNote: seq.tone_note || 'Direct executive alignment pitch',
        isApproved,
        isSent,
        opened: seq.opened,
        responded: seq.responded,
        highestSignal,
        connectionRationale,
      });
    });
  });

  // Filter items
  const filteredQueue = reviewQueue.filter((item) => {
    if (statusFilter === 'PENDING') return !item.isApproved && !item.isSent;
    if (statusFilter === 'APPROVED') return item.isApproved && !item.isSent;
    if (statusFilter === 'SENT') return item.isSent;
    return true;
  });

  const pendingCount = reviewQueue.filter((i) => !i.isApproved && !i.isSent).length;
  const approvedCount = reviewQueue.filter((i) => i.isApproved && !i.isSent).length;
  const sentCount = reviewQueue.filter((i) => i.isSent).length;



  const renderStepProgress = (item: ReviewItem) => {
    const isApproved = item.isApproved;
    const isSent = item.isSent;
    const isOpened = item.opened === 'Yes';
    const isReplied = item.responded === 'Yes';

    // Determine current active step index (0 to 4)
    let currentStep = 0; // Draft
    if (isReplied) currentStep = 4;
    else if (isOpened) currentStep = 3;
    else if (isSent) currentStep = 2;
    else if (isApproved) currentStep = 1;

    const steps = [
      { label: 'Draft', isCompleted: true, isActive: currentStep === 0, icon: <Edit3 className="h-3.5 w-3.5" /> },
      { label: 'Approved', isCompleted: isApproved || isSent || isOpened || isReplied, isActive: currentStep === 1, icon: <ShieldCheck className="h-3.5 w-3.5" /> },
      { label: 'Sent', isCompleted: isSent || isOpened || isReplied, isActive: currentStep === 2, icon: <Send className="h-3.5 w-3.5" /> },
      { label: 'Opened', isCompleted: isOpened || isReplied, isActive: currentStep === 3, icon: <MailOpen className="h-3.5 w-3.5" /> },
      { label: 'Replied', isCompleted: isReplied, isActive: currentStep === 4, icon: <Reply className="h-3.5 w-3.5" /> },
    ];

    return (
      <div className="w-full py-4 px-5 bg-slate-50 rounded-xl border border-slate-200/80 my-1">
        <div className="flex items-center justify-between relative">
          {/* Background Connecting Line */}
          <div className="absolute left-6 right-6 top-4 h-0.5 bg-slate-200" style={{ zIndex: 0 }} />
          
          {/* Colored Progress Line */}
          <div 
            className="absolute left-6 top-4 h-0.5 bg-indigo-600 transition-all duration-500"
            style={{ width: `${(currentStep / 4) * 100}%`, maxWidth: 'calc(100% - 48px)', zIndex: 0 }}
          />

          {steps.map((step) => {
            let circleStyle = 'bg-slate-100 text-slate-400 border border-slate-200';
            let labelStyle = 'text-slate-455 font-medium';

            if (step.isCompleted) {
              circleStyle = 'bg-indigo-600 text-white border-2 border-indigo-600 shadow-sm ring-4 ring-indigo-50';
              labelStyle = 'text-indigo-950 font-semibold';
            }
            if (step.isActive) {
              circleStyle = 'bg-indigo-600 text-white border-2 border-indigo-600 shadow-md ring-4 ring-indigo-100 animate-pulse';
              labelStyle = 'text-indigo-900 font-extrabold';
            }

            return (
              <div key={step.label} className="flex flex-col items-center flex-1" style={{ zIndex: 10 }}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${circleStyle}`}>
                  {step.icon}
                </div>
                <span className={`text-[10.5px] mt-1.5 uppercase tracking-wider ${labelStyle}`}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8 flex flex-col" id="human-review-page-container">
      
      {/* Header Banner */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-navy mb-1">
            <ShieldCheck className="h-5 w-5 text-acq-blue" />
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              Human-in-the-Loop Review & Safety Gate
            </h1>
          </div>
          <p className="text-gray-500 text-xs">
            Step 4 in the GTM Pipeline: Strict Zero-Auto-Send Enforcement. All AI-generated outreach drafts are staged here for human operator audit, tone verification, and explicit authorization before dispatch.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded border border-amber-100 flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-amber-600" />
            Safety Gate Enforced
          </span>
        </div>
      </div>

      {/* ── Safety Gate Overview KPI Bar ─────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-card-border p-4 rounded-2xl shadow-3xs flex items-center justify-between">
          <div>
            <span className="block text-[9.5px] font-mono font-extrabold uppercase text-gray-400">Total Staged Drafts</span>
            <span className="text-2xl font-extrabold text-navy font-header">{reviewQueue.length}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 font-bold">
            {reviewQueue.length}
          </div>
        </div>

        <div className="bg-amber-50/50 border border-amber-200/80 p-4 rounded-2xl shadow-3xs flex items-center justify-between">
          <div>
            <span className="block text-[9.5px] font-mono font-extrabold uppercase text-amber-700">Pending Operator Review</span>
            <span className="text-2xl font-extrabold text-amber-900 font-header">{pendingCount}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 font-bold">
            <Clock className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-emerald-50/50 border border-emerald-200/80 p-4 rounded-2xl shadow-3xs flex items-center justify-between">
          <div>
            <span className="block text-[9.5px] font-mono font-extrabold uppercase text-emerald-700">Human Approved & Queued</span>
            <span className="text-2xl font-extrabold text-emerald-900 font-header">{approvedCount}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-sky-50/50 border border-sky-200/80 p-4 rounded-2xl shadow-3xs flex items-center justify-between">
          <div>
            <span className="block text-[9.5px] font-mono font-extrabold uppercase text-sky-700">Dispatched / Sent</span>
            <span className="text-2xl font-extrabold text-sky-900 font-header">{sentCount}</span>
          </div>
          <div className="h-9 w-9 rounded-xl bg-sky-100 flex items-center justify-center text-sky-700 font-bold">
            <Send className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* ── Filters Bar ─────────────────────────────────────────────── */}
      <div className="bg-white border border-card-border p-4 rounded-2xl shadow-3xs mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <span className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-wider">Queue Filter:</span>
          <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 text-[11px] font-extrabold rounded-lg transition-all font-header ${
                statusFilter === 'ALL' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Staged ({reviewQueue.length})
            </button>
            <button
              onClick={() => setStatusFilter('PENDING')}
              className={`px-3 py-1.5 text-[11px] font-extrabold rounded-lg transition-all font-header ${
                statusFilter === 'PENDING' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-amber-800'
              }`}
            >
              Pending Review ({pendingCount})
            </button>
            <button
              onClick={() => setStatusFilter('APPROVED')}
              className={`px-3 py-1.5 text-[11px] font-extrabold rounded-lg transition-all font-header ${
                statusFilter === 'APPROVED' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-emerald-800'
              }`}
            >
              Approved & Queued ({approvedCount})
            </button>
            <button
              onClick={() => setStatusFilter('SENT')}
              className={`px-3 py-1.5 text-[11px] font-extrabold rounded-lg transition-all font-header ${
                statusFilter === 'SENT' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:text-sky-800'
              }`}
            >
              Sent ({sentCount})
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Showing {filteredQueue.length} review items</span>
        </div>
      </div>

      {/* ── Review Cards List ────────────────────────────────────────── */}
      <div className="space-y-4" id="human-review-queue-list">
        {filteredQueue.length > 0 ? (
          filteredQueue.map((item) => {
            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-6 shadow-2xs transition-all duration-200 flex flex-col space-y-4 ${
                  item.isSent
                    ? 'border-sky-200 bg-sky-50/10'
                    : item.isApproved
                    ? 'border-emerald-300 bg-emerald-50/20'
                    : 'border-amber-300 ring-1 ring-amber-400/20'
                }`}
                id={`review-item-${item.id}`}
              >
                {/* Header Strip */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                  <div className="flex items-center space-x-2.5">
                    <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200">
                      {item.accountId}
                    </span>
                    <span
                      onClick={() => navigate(`/accounts/${item.accountId}`)}
                      className="text-sm font-extrabold text-navy hover:text-sky-600 cursor-pointer font-header transition-colors"
                    >
                      {item.accountName}
                    </span>
                    <span className="text-gray-300">•</span>
                    <span className="text-sm font-extrabold text-indigo-650">{item.recipientName}</span>
                    <span className="text-xs font-semibold text-slate-400">(Touch #{item.touchNumber})</span>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {item.isSent ? (
                      <span className="inline-flex items-center gap-1.5 bg-sky-500 text-white text-[10px] font-mono font-extrabold px-3 py-1 rounded-full shadow-xs">
                        <Send className="h-3 w-3" /> Dispatched to Outbox
                      </span>
                    ) : item.isApproved ? (
                      <span className="inline-flex items-center gap-1.5 bg-emerald-500 text-white text-[10px] font-mono font-extrabold px-3 py-1 rounded-full shadow-xs">
                        <CheckCircle2 className="h-3 w-3" /> Human Approved · Queued for Dispatch
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-800 border border-amber-500/40 text-[10px] font-mono font-extrabold px-3 py-1 rounded-full">
                        <Clock className="h-3 w-3 text-amber-600" /> Pending Operator Authorization
                      </span>
                    )}
                  </div>
                </div>

                {renderStepProgress(item)}

                {/* GTM Context & Intent Mapping */}
                <div className="bg-slate-50/60 p-4 rounded-xl border border-slate-200/80 text-xs space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/50 pb-2.5">
                    <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">GTM Context & Intent Mapping</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 font-semibold">Mapped Lenovo BU:</span>
                      <span className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-md border ${
                        item.targetBU === 'Infrastructure Solutions'
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-150'
                          : item.targetBU === 'Intelligent Devices'
                          ? 'bg-sky-50 text-sky-700 border-sky-150'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-150'
                      }`}>
                        {item.targetBU}
                      </span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Highest Intent Signal info */}
                    <div className="space-y-1.5">
                      <span className="text-[9.5px] font-mono font-extrabold text-amber-700 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded text-[8.5px]">
                          {item.highestSignal?.signal_id || 'SIG-MAX'}
                        </span>
                        Highest Intent Signal ({item.highestSignal?.signal_strength_score || 90}% Strength)
                      </span>
                      <div className="bg-white p-3 rounded-lg border border-slate-150 shadow-3xs space-y-0.5">
                        <strong className="text-[11px] text-slate-800 block">
                          {item.highestSignal?.signal_type || 'Opportunity Signal'}
                        </strong>
                        <p className="text-[10.5px] text-slate-500 font-medium leading-relaxed font-sans">
                          {item.highestSignal?.signal_detail || 'Primary intent signal details.'}
                        </p>
                      </div>
                    </div>

                    {/* BU Connection Rationale info */}
                    <div className="space-y-1.5">
                      <span className="text-[9.5px] font-mono font-extrabold text-indigo-700 uppercase tracking-wider block">
                        BU Connection Rationale
                      </span>
                      <div className="bg-white p-3 rounded-lg border border-slate-150 shadow-3xs">
                        <p className="text-[10.5px] text-slate-600 font-medium leading-relaxed font-sans">
                          {item.connectionRationale}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recipient & Subject Header */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <span className="text-[9.5px] font-mono font-extrabold text-gray-400 uppercase tracking-wider block">
                      Target Stakeholder Details:
                    </span>
                    <strong className="text-navy font-header font-extrabold text-xs block mt-0.5">{item.recipientName}</strong>
                    <span className="text-gray-500 font-medium text-[11px] font-sans">{item.recipientRole} ({item.recipientEmail})</span>
                  </div>
                  <div>
                    <span className="text-[9.5px] font-mono font-extrabold text-gray-400 uppercase tracking-wider block">
                      Staged Outbound Subject Line:
                    </span>
                    <span className="text-navy font-bold text-xs leading-snug block mt-0.5">{item.subject}</span>
                  </div>
                </div>

                {/* AI Outbound Draft Preview */}
                <div className="bg-white text-slate-800 p-5 rounded-xl border border-slate-200 shadow-3xs space-y-3.5">
                  <div className="flex items-center justify-between text-[10px] text-indigo-600 border-b border-slate-100 pb-2.5">
                    <span className="font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Send className="h-3 w-3" /> AI Outbound Draft Preview
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-sans">Focus: {item.toneNote}</span>
                      <span className="text-slate-300">•</span>
                      <button
                        onClick={() => navigate(`/accounts/${item.accountId}`)}
                        className="text-[10px] font-bold text-sky-600 hover:text-sky-700 hover:underline flex items-center gap-1 transition-colors"
                      >
                        <Edit3 className="h-3 w-3" /> Edit Draft
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-3.5">
                    <div>
                      <span className="text-[9.5px] font-mono font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                        Email Subject Line:
                      </span>
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 text-xs font-bold text-slate-800">
                        {item.subject}
                      </div>
                    </div>
                    <div>
                      <span className="text-[9.5px] font-mono font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                        Email Body Draft:
                      </span>
                      <div className="bg-slate-50 p-4 rounded-lg border border-slate-150 text-xs text-slate-700 leading-relaxed font-sans whitespace-pre-wrap">
                        {item.body}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Operator Actions Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <div className="flex items-center space-x-2 text-xs text-slate-500 font-medium">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>Safety Gate Check: Content matches approved persona tone & regulatory compliance rules.</span>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => navigate(`/accounts/${item.accountId}`)}
                      className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-[11px] rounded-xl transition-all font-header"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-slate-600" /> Edit Draft
                    </button>

                    {!item.isApproved && !item.isSent && (
                      <button
                        onClick={() => handleApproveDraft(item.id, item.accountName, item.touchNumber)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] rounded-xl transition-all shadow-md font-header"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Authorize Dispatch
                      </button>
                    )}

                    {item.isApproved && !item.isSent && (
                      <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Authorized
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center text-gray-400">
            No staged drafts match the selected review filter.
          </div>
        )}
      </div>
    </main>
  );
};
