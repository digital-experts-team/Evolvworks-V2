import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Filter } from 'lucide-react';
import { getAcquisitionAccounts } from '../utils/dataHelper';

export const SequencesPage = () => {
  const navigate = useNavigate();
  const accounts = getAcquisitionAccounts();

  // Filter state
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Sent' | 'Scheduled' | 'Draft'>('ALL');

  // Flatten all sequence touches
  interface SequenceRow {
    accountId: string;
    accountName: string;
    touchNumber: number;
    day: number;
    subject: string;
    body: string;
    sendStatus: string;
    opened: string;
    responded: string;
    toneNote: string;
    recipientName: string;
  }

  const allSequences: SequenceRow[] = [];

  accounts.forEach((acc: any) => {
    // Get primary contact name to associate with the recipient
    const recipient = acc.contacts[0]?.name || 'Target Exec';

    acc.sequence.forEach((seq: any) => {
      allSequences.push({
        accountId: acc.id,
        accountName: acc.name,
        touchNumber: seq.touch_number,
        day: seq.day,
        subject: seq.subject,
        body: seq.body,
        sendStatus: seq.send_status,
        opened: seq.opened,
        responded: seq.responded,
        toneNote: seq.tone_note,
        recipientName: recipient,
      });
    });
  });

  // Filter logic
  const filteredSequences = allSequences.filter(seq => {
    if (statusFilter === 'ALL') return true;
    return seq.sendStatus === statusFilter;
  });

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-8" id="master-sequences-container">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center space-x-2 text-navy mb-1">
          <Mail className="h-5 w-5 text-acq-blue" />
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">Outbound Campaign Inbox</h1>
        </div>
        <p className="text-gray-500 text-xs">
          Cross-account outlook of outbound campaign touches, scheduled deliveries, and response metrics.
        </p>
      </div>

      {/* Campaign Stats Card */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-card-border p-4 rounded-lg shadow-2xs">
          <span className="block text-[10px] uppercase font-bold text-gray-400">Total Touches</span>
          <span className="text-xl font-extrabold text-navy">{allSequences.length}</span>
        </div>
        <div className="bg-white border border-card-border p-4 rounded-lg shadow-2xs">
          <span className="block text-[10px] uppercase font-bold text-gray-400">Sent Outbox</span>
          <span className="text-xl font-extrabold text-emerald-600">
            {allSequences.filter(s => s.sendStatus === 'Sent').length}
          </span>
        </div>
        <div className="bg-white border border-card-border p-4 rounded-lg shadow-2xs">
          <span className="block text-[10px] uppercase font-bold text-gray-400">Scheduled Queue</span>
          <span className="text-xl font-extrabold text-amber-600">
            {allSequences.filter(s => s.sendStatus === 'Scheduled').length}
          </span>
        </div>
        <div className="bg-white border border-card-border p-4 rounded-lg shadow-2xs">
          <span className="block text-[10px] uppercase font-bold text-gray-400">Campaign Drafts</span>
          <span className="text-xl font-extrabold text-gray-500">
            {allSequences.filter(s => s.sendStatus === 'Draft').length}
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-6 bg-white rounded-t-lg p-2 border border-card-border">
        <div className="flex space-x-1.5">
          {(['ALL', 'Sent', 'Scheduled', 'Draft'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                statusFilter === status 
                  ? 'bg-navy text-white shadow-xs' 
                  : 'text-gray-500 hover:text-navy hover:bg-gray-50'
              }`}
              id={`filter-seq-${status.toLowerCase()}`}
            >
              {status === 'ALL' ? 'All Touches' : status}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-1 text-xs text-gray-400">
          <Filter className="h-3.5 w-3.5" />
          <span>Showing {filteredSequences.length} emails</span>
        </div>
      </div>

      {/* Campaign Rows / Inbox items */}
      <div className="space-y-3" id="master-sequences-list">
        {filteredSequences.length > 0 ? (
          filteredSequences.map((seq, idx) => {
            const isSent = seq.sendStatus === 'Sent';
            const isScheduled = seq.sendStatus === 'Scheduled';

            return (
              <div 
                key={idx}
                className="bg-white rounded-lg border border-card-border p-4 hover:border-acq-blue hover:shadow-2xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                id={`seq-row-${idx}`}
              >
                {/* Left side info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2 mb-1">
                    <span 
                      onClick={() => navigate(`/accounts/${seq.accountId}`)}
                      className="text-xs font-bold text-navy hover:text-acq-blue cursor-pointer transition-colors"
                    >
                      {seq.accountName}
                    </span>
                    <span className="text-gray-300">•</span>
                    <span className="text-[10px] font-bold text-gray-400">
                      Touch #{seq.touchNumber} (Day {seq.day})
                    </span>
                  </div>

                  {/* Subject preview */}
                  <h3 className="text-xs font-bold text-navy truncate">
                    Subject: <span className="font-semibold text-gray-600">{seq.subject}</span>
                  </h3>
                  
                  {/* Recipient info */}
                  <p className="text-[10px] text-gray-400 mt-1 font-medium">
                    Recipient: <strong className="text-gray-500">{seq.recipientName}</strong>
                  </p>
                </div>

                {/* Right side status & action */}
                <div className="flex items-center space-x-4 self-end md:self-center shrink-0">
                  {/* Interaction tags */}
                  <div className="flex space-x-1.5 text-[9px] font-bold">
                    {isSent && seq.opened === 'Yes' && (
                      <span className="bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full">
                        👁 Opened
                      </span>
                    )}
                    {isSent && seq.responded === 'Yes' && (
                      <span className="bg-teal-50 text-teal-700 border border-teal-100 px-2 py-0.5 rounded-full">
                        💬 Replied
                      </span>
                    )}
                  </div>

                  {/* Status pill */}
                  <div className="w-24 text-right">
                    {isSent && (
                      <span className="inline-block bg-emerald-600 text-white text-[9px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                        Sent
                      </span>
                    )}
                    {isScheduled && (
                      <span className="inline-block bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold px-2.5 py-1 rounded-full">
                        Scheduled
                      </span>
                    )}
                    {!isSent && !isScheduled && (
                      <span className="inline-block bg-gray-150 text-gray-500 text-[9px] font-bold px-2.5 py-1 rounded-full">
                        Draft
                      </span>
                    )}
                  </div>
                </div>

              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-lg border border-dashed border-gray-200 p-12 text-center text-gray-500">
            No sequence touches match the current status filter.
          </div>
        )}
      </div>
    </main>
  );
};
