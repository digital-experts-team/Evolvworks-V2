import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, Zap, Mail, TrendingUp, ArrowRight, MessageSquare,
  Activity, Target, UserCheck, Send, MailOpen, Reply, Trash2
} from 'lucide-react';
import { getAcquisitionAccounts, saveAcquisitionAccounts } from '../utils/dataHelper';
import { showToast } from '../utils/toast';

export const LandingPage = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<any[]>(getAcquisitionAccounts());

  useEffect(() => {
    const handleUpdate = () => setAccounts(getAcquisitionAccounts());
    window.addEventListener('accounts-updated', handleUpdate);
    return () => window.removeEventListener('accounts-updated', handleUpdate);
  }, []);

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = accounts.filter(acc => acc.id !== id);
    saveAcquisitionAccounts(updated);
    setAccounts(updated);
    window.dispatchEvent(new Event('accounts-updated'));
    showToast('Account deleted');
  };

  const accountsCount = accounts.length;
  const totalSignals = accounts.reduce((sum, acc) => sum + acc.signals.included.length, 0);
  const emailsInSequence = accounts.reduce((sum, acc) => {
    return sum + acc.sequence.filter((s: any) => s.send_status === 'Sent' || s.send_status === 'Scheduled').length;
  }, 0);

  interface ActivityEvent {
    id: string;
    accountName: string;
    accountId: string;
    type: 'contact_enriched' | 'message_written' | 'email_sent' | 'email_opened' | 'email_replied' | 'email_scheduled';
    title: string;
    detail: string;
    badgeText?: string;
    badgeStyle?: string;
    timeLabel: string;
    priorityIndex: number;
  }

  const events: ActivityEvent[] = [];

  accounts.forEach((acc) => {
    // ── Contacts enriched ──────────────────────────────────────────
    const enrichedCount = acc.contacts?.length ?? 0;
    if (enrichedCount > 0) {
      events.push({
        id: `${acc.id}-enriched`,
        accountName: acc.name,
        accountId: acc.id,
        type: 'contact_enriched',
        title: `${enrichedCount} contact${enrichedCount > 1 ? 's' : ''} enriched`,
        detail: acc.contacts
          .slice(0, 2)
          .map((c: any) => c.name)
          .join(', ') + (enrichedCount > 2 ? ` +${enrichedCount - 2} more` : ''),
        badgeText: 'Enriched',
        badgeStyle: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        timeLabel: acc.humanReview?.review_date ?? 'Recently',
        priorityIndex: 10,
      });
    }

    // ── Sequence messages written ──────────────────────────────────
    const writtenTouches = acc.sequence?.filter(
      (s: any) => s.generated_by && s.subject
    ) ?? [];
    if (writtenTouches.length > 0) {
      events.push({
        id: `${acc.id}-msg-written`,
        accountName: acc.name,
        accountId: acc.id,
        type: 'message_written',
        title: `${writtenTouches.length}-touch sequence drafted`,
        detail: `"${writtenTouches[0].subject}" and ${writtenTouches.length - 1} more`,
        badgeText: 'AI-drafted',
        badgeStyle: 'bg-violet-50 text-violet-700 border-violet-200',
        timeLabel: acc.humanReview?.review_date ?? 'Recently',
        priorityIndex: 20,
      });
    }

    // ── Email sent / opened / replied ─────────────────────────────
    acc.sequence?.forEach((seq: any) => {
      const baseIndex = 100 + seq.touch_number * 10;

      if (seq.send_status === 'Sent') {
        // Sent
        events.push({
          id: `${acc.id}-seq-${seq.touch_number}-sent`,
          accountName: acc.name,
          accountId: acc.id,
          type: 'email_sent',
          title: `Email sent · Touch #${seq.touch_number}`,
          detail: `"${seq.subject}"`,
          badgeText: 'Sent',
          badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          timeLabel: `Day ${seq.day}`,
          priorityIndex: baseIndex,
        });
        // Opened
        if (seq.opened === 'Yes') {
          events.push({
            id: `${acc.id}-seq-${seq.touch_number}-opened`,
            accountName: acc.name,
            accountId: acc.id,
            type: 'email_opened',
            title: `Email opened · Touch #${seq.touch_number}`,
            detail: `"${seq.subject}"`,
            badgeText: 'Opened',
            badgeStyle: 'bg-sky-50 text-sky-700 border-sky-200',
            timeLabel: `Day ${seq.day} +1h`,
            priorityIndex: baseIndex + 3,
          });
        }
        // Replied
        if (seq.responded === 'Yes') {
          events.push({
            id: `${acc.id}-seq-${seq.touch_number}-replied`,
            accountName: acc.name,
            accountId: acc.id,
            type: 'email_replied',
            title: `Reply received · Touch #${seq.touch_number}`,
            detail: `"${seq.subject}"`,
            badgeText: 'Replied',
            badgeStyle: 'bg-teal-50 text-teal-700 border-teal-200',
            timeLabel: `Day ${seq.day} +4h`,
            priorityIndex: baseIndex + 6,
          });
        }
      } else if (seq.send_status === 'Scheduled') {
        events.push({
          id: `${acc.id}-seq-${seq.touch_number}-sched`,
          accountName: acc.name,
          accountId: acc.id,
          type: 'email_scheduled',
          title: `Email queued · Touch #${seq.touch_number}`,
          detail: `"${seq.subject}"`,
          badgeText: 'Queued',
          badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200',
          timeLabel: `Day ${seq.day}`,
          priorityIndex: 200 + seq.touch_number,
        });
      }
    });
  });

  const sortedEvents = events.sort((a, b) => a.priorityIndex - b.priorityIndex).slice(0, 10);

  const kpiCards = [
    {
      label: 'Accounts Monitored',
      value: accountsCount,
      icon: Building2,
      gradient: 'from-blue-500 to-blue-600',
      bg: 'bg-blue-50',
      iconColor: 'text-blue-600',
      trend: '+2 active accounts',
    },
    {
      label: 'Validated Signals',
      value: totalSignals,
      icon: Zap,
      gradient: 'from-violet-500 to-violet-600',
      bg: 'bg-violet-50',
      iconColor: 'text-violet-600',
      trend: 'Mapped to Lenovo BUs',
    },
    {
      label: 'Emails in Sequence',
      value: emailsInSequence,
      icon: Mail,
      gradient: 'from-emerald-500 to-emerald-600',
      bg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      trend: 'Human-staged drafts',
    },
    {
      label: 'Response Rate',
      value: '67%',
      icon: TrendingUp,
      gradient: 'from-amber-500 to-orange-500',
      bg: 'bg-amber-50',
      iconColor: 'text-amber-600',
      trend: '3 opens tracked',
    },
  ];

  const typeIcon = (type: string) => {
    if (type === 'contact_enriched') return <UserCheck className="h-3.5 w-3.5" />;
    if (type === 'message_written')  return <MessageSquare className="h-3.5 w-3.5" />;
    if (type === 'email_sent')       return <Send className="h-3.5 w-3.5" />;
    if (type === 'email_opened')     return <MailOpen className="h-3.5 w-3.5" />;
    if (type === 'email_replied')    return <Reply className="h-3.5 w-3.5" />;
    return <Activity className="h-3.5 w-3.5" />;
  };

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8" id="dashboard-home-main">

      {/* ── Page Header ───────────────────────────────────────────── */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-navy mb-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              EvolvWork GTM Intelligence Pipeline
            </h1>
          </div>
          <p className="text-gray-500 text-xs mt-1">
            Intent-driven pipeline automation. System maps detected signals directly to Lenovo Business Units (Infrastructure Solutions, Intelligent Devices, Solutions & Services) and stages personalized outreach for operator review.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => navigate('/signals')}
            className="bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs px-4 py-2.5 rounded-lg transition-all shadow-md flex items-center space-x-1.5 font-header"
          >
            <Zap className="h-4 w-4" />
            <span>Review Signal Inbox</span>
          </button>
        </div>
      </div>

      {/* ── KPI Grid ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8" id="kpi-stats-row">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-xl border border-card-border p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
          >
            {/* Top row */}
            <div className="flex items-center justify-between mb-4">
              <div className={`h-9 w-9 rounded-lg ${kpi.bg} flex items-center justify-center shrink-0`}>
                <kpi.icon className={`h-4.5 w-4.5 ${kpi.iconColor}`} />
              </div>
              <div
                className="h-1 w-1 rounded-full"
                style={{ background: 'currentColor' }}
              />
            </div>
            {/* Value */}
            <span className="block text-3xl font-extrabold text-navy tracking-tight leading-none mb-1">
              {kpi.value}
            </span>
            {/* Label */}
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider leading-none mb-2">
              {kpi.label}
            </span>
            {/* Trend */}
            <span className="text-[10px] text-gray-400 font-medium mt-auto">
              {kpi.trend}
            </span>
          </div>
        ))}
      </div>

      {/* ── Main Split Panel ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Activity Feed (2/3) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-card-border shadow-sm flex flex-col overflow-hidden">
          
          {/* Feed Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-blue-50 flex items-center justify-center">
                <Activity className="h-3.5 w-3.5 text-acq-blue" />
              </div>
              <div>
                <h2 className="text-[11px] font-bold text-navy uppercase tracking-wider leading-none">
                  GTM Activity Feed
                </h2>
                <p className="text-[9px] text-gray-400 font-medium mt-0.5">
                  Contacts enriched, messages written, emails sent · opened · replied
                </p>
              </div>
            </div>
            <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
              Live
            </span>
          </div>

          {/* Feed Items */}
          <div className="flex-1 divide-y divide-gray-50" id="activity-timeline">
            {sortedEvents.map((event) => (
              <div
                key={event.id}
                className="flex items-start gap-3.5 px-5 py-3.5 hover:bg-slate-50/60 transition-colors cursor-pointer group"
                onClick={() => navigate(`/accounts/${event.accountId}`)}
              >
                {/* Icon dot */}
                <div className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  event.type === 'contact_enriched' ? 'bg-indigo-50 text-indigo-600' :
                  event.type === 'message_written'  ? 'bg-violet-50 text-violet-600' :
                  event.type === 'email_sent'       ? 'bg-emerald-50 text-emerald-600' :
                  event.type === 'email_opened'     ? 'bg-sky-50 text-sky-600' :
                  event.type === 'email_replied'    ? 'bg-teal-50 text-teal-600' :
                  'bg-amber-50 text-amber-600'
                }`}>
                  {typeIcon(event.type)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold text-navy leading-snug group-hover:text-acq-blue transition-colors">
                    {event.title}
                    <span className="font-normal text-gray-400 ml-1">·</span>
                    <span className="font-semibold text-gray-500 ml-1">{event.accountName}</span>
                  </p>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5 truncate">{event.detail}</p>
                </div>

                {/* Right meta */}
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[9px] font-mono text-gray-400 whitespace-nowrap">{event.timeLabel}</span>
                  {event.badgeText && (
                    <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full border ${event.badgeStyle}`}>
                      {event.badgeText}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Feed Footer */}
          <div className="border-t border-gray-100 px-5 py-3 flex justify-end">
            <button
              onClick={() => navigate('/sequences')}
              className="flex items-center gap-1.5 text-[10px] font-bold text-acq-blue hover:text-navy transition-colors uppercase tracking-wider"
            >
              View All Sequences
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-4">

          {/* Pipeline CTA Card */}
          <div className="bg-white rounded-xl border border-card-border shadow-sm overflow-hidden">
            {/* Gradient top bar */}
            <div className="h-1" style={{ background: 'linear-gradient(90deg, #2d4db5 0%, #38e8ff 100%)' }} />
            <div className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-7 w-7 rounded-lg bg-blue-50 flex items-center justify-center">
                  <Target className="h-3.5 w-3.5 text-acq-blue" />
                </div>
                <div>
                  <h3 className="text-[11px] font-bold text-navy uppercase tracking-wider">Pipeline</h3>
                  <p className="text-[9px] text-gray-400 font-medium">Active kanban board</p>
                </div>
              </div>
              <p className="text-[11px] text-gray-500 leading-relaxed mb-4">
                Navigate to the live contact pipeline to review stages, move deals, and trigger outbound sequences.
              </p>
              <button
                onClick={() => navigate('/pipeline')}
                className="w-full flex items-center justify-between text-white text-[10px] font-bold py-2.5 px-4 rounded-lg transition-all group active:scale-98"
                style={{
                  background: 'linear-gradient(135deg, #2d4db5 0%, #1a2259 100%)',
                  boxShadow: '0 2px 8px rgba(45,77,181,0.35)',
                }}
              >
                <span>Launch Pipeline Board</span>
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>

          {/* Account shortcuts */}
          <div className="bg-white rounded-xl border border-card-border shadow-sm p-5">
            <h3 className="text-[10px] font-bold text-navy uppercase tracking-wider mb-3">
              Account Records
            </h3>
            <div className="space-y-2">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  onClick={() => navigate(`/accounts/${acc.id}`)}
                  className="w-full flex items-center justify-between p-3 rounded-lg border border-card-border hover:border-acq-blue hover:bg-blue-50/20 transition-all group text-left cursor-pointer relative"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-navy truncate group-hover:text-acq-blue transition-colors">
                      {acc.name}
                    </p>
                    <p className="text-[9px] text-gray-400 font-medium">{acc.profile.industry}</p>
                  </div>
                  
                  <div className="flex items-center">
                    {acc.id.startsWith('ACC-DEMO') && (
                      <button
                        onClick={(e) => handleDelete(e, acc.id)}
                        className="p-1 mr-2 text-red-400 hover:bg-red-50 hover:text-red-500 rounded transition-colors opacity-0 group-hover:opacity-100"
                        title="Delete Account"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <ArrowRight className="h-3 w-3 text-gray-300 group-hover:text-acq-blue shrink-0 transition-colors" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Help panel */}
          <div className="rounded-xl border border-dashed border-gray-200 p-4 bg-gray-50/40">
            <div className="flex items-center gap-2 text-gray-400 mb-1.5">
              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
              <h4 className="text-[9px] font-bold uppercase tracking-wider">Need assistance?</h4>
            </div>
            <p className="text-[10px] text-gray-400 leading-relaxed font-medium">
              Contact sales administration for custom target lists or live API credentials.
            </p>
          </div>

        </div>
      </div>
    </main>
  );
};
