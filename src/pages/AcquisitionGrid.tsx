import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, MapPin, ArrowRight, Trash2 } from 'lucide-react';
import { getAcquisitionAccounts, saveAcquisitionAccounts } from '../utils/dataHelper';
import { showToast } from '../utils/toast';

export const AcquisitionGrid = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<any[]>(getAcquisitionAccounts());

  useEffect(() => {
    const handleUpdate = () => {
      setAccounts(getAcquisitionAccounts());
    };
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

  // Helper to find the signal type matching the top score
  const getTopSignalType = (acc: any) => {
    const topScore = acc.alert.top_signal_score;
    const topSignal = acc.signals.included.find(
      (s: any) => s.signal_strength_score === topScore
    );
    return topSignal ? topSignal.signal_type : 'High Intent';
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8" id="acquisition-grid-main">
      {/* Header and Back Navigation */}
      <div className="flex items-center space-x-3 mb-4">
        <button 
          onClick={() => navigate('/')} 
          className="p-1.5 rounded bg-white hover:bg-gray-100 border border-card-border text-gray-500 hover:text-navy transition-all"
          id="back-to-home-btn"
          aria-label="Back to Command Center"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-semibold text-gray-400">Back to Command Center</span>
      </div>

      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-navy tracking-tight">
          Acquisition System — Outbound Prospecting
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Target accounts loaded for active automated outreach. Click an account to drill down.
        </p>
      </div>

      {/* Grid of Accounts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="acquisition-accounts-grid">
        {accounts.map((acc) => {
          const isHot = acc.alert.triggered === 'YES';
          const topScore = acc.alert.top_signal_score;
          const topType = getTopSignalType(acc);
          const signalCount = acc.signals.included.length;
          const isDemoAccount = acc.id.startsWith('ACC-DEMO');

          return (
            <div 
              key={acc.id}
              onClick={() => navigate(`/acquisition/${acc.id}`)}
              className="bg-white rounded-lg border border-card-border hover:border-acq-blue hover:shadow-md cursor-pointer transition-all duration-200 overflow-hidden flex flex-col justify-between group relative"
              id={`account-card-${acc.id}`}
            >
              {/* Blue accent top strip */}
              <div className="h-1.5 bg-acq-blue w-full" />
              
              {isDemoAccount && (
                <button
                  onClick={(e) => handleDelete(e, acc.id)}
                  className="absolute top-4 right-4 p-1.5 bg-red-50 text-red-500 rounded-md hover:bg-red-100 transition-colors opacity-0 group-hover:opacity-100"
                  title="Delete Account"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}

              <div className="p-6 flex-1 flex flex-col justify-between mt-2">
                <div>
                  {/* Status chip & ID */}
                  <div className="flex justify-between items-center mb-4 pr-10">
                    <span className="text-[10px] font-mono font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md">
                      {acc.id}
                    </span>
                    {isHot ? (
                      <span className="text-xs font-bold text-success-mint bg-teal-50 px-2.5 py-1 rounded-full border border-teal-100 flex items-center">
                        🔥 Hot Lead
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full border border-gray-200">
                        Monitoring
                      </span>
                    )}
                  </div>

                  {/* Title & Industry/HQ */}
                  <h2 className="text-lg font-bold text-navy mb-2 group-hover:text-acq-blue transition-colors">
                    {acc.name}
                  </h2>
                  <div className="space-y-1 text-xs text-gray-500 mb-6">
                    <div className="flex items-center">
                      <Building2 className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                      <span>{acc.profile.industry}</span>
                    </div>
                    <div className="flex items-center">
                      <MapPin className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                      <span>{acc.profile.hq}</span>
                    </div>
                  </div>
                </div>

                {/* Score and Signal Stats Block */}
                <div className="border-t border-gray-100 pt-4 mt-auto">
                  <div className="flex justify-between items-center mb-4">
                    {/* Top Signal Score display */}
                    <div>
                      <div className="flex items-baseline space-x-1">
                        <span className="text-3xl font-extrabold text-navy tracking-tight">{topScore}</span>
                        <span className="text-xs font-semibold text-gray-400">/100</span>
                      </div>
                      <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                        {topType}
                      </span>
                    </div>

                    {/* Validated signals counter */}
                    <div className="text-right">
                      <span className="block text-sm font-bold text-success-mint">
                        {signalCount} Signals
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium">
                        validated
                      </span>
                    </div>
                  </div>

                  {/* Enter Button indicator */}
                  <div className="flex items-center justify-end text-xs font-bold text-acq-blue group-hover:translate-x-1 transition-transform">
                    <span>Inspect Account GTM Details</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </div>
                </div>

              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
};
