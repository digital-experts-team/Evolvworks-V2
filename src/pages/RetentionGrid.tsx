import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, MapPin, ArrowRight } from 'lucide-react';
import dashboardData from '../evolvwork_dashboard_data.json';

export const RetentionGrid = () => {
  const navigate = useNavigate();
  const accounts = dashboardData.retention;

  // Helper to find the signal type matching the top score
  const getTopSignalType = (acc: any) => {
    const topScore = acc.alert.top_signal_score;
    const topSignal = acc.signals.included.find(
      (s: any) => s.signal_strength_score === topScore
    );
    return topSignal ? topSignal.signal_type : 'Relationship Watch';
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8" id="retention-grid-main">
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
          Retention System — Account Retention & Expansion
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Existing relationship accounts tracked for expansion, renewals, and lifecycle check-ins.
        </p>
      </div>

      {/* Grid of Accounts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="retention-accounts-grid">
        {accounts.map((acc) => {
          const topScore = acc.alert.top_signal_score;
          const topType = getTopSignalType(acc);
          const signalCount = acc.signals.included.length;

          return (
            <div 
              key={acc.id}
              onClick={() => navigate(`/retention/${acc.id}`)}
              className="bg-white rounded-lg border border-card-border hover:border-ret-teal hover:shadow-md cursor-pointer transition-all duration-200 overflow-hidden flex flex-col justify-between group"
              id={`account-card-${acc.id}`}
            >
              {/* Teal accent top strip */}
              <div className="h-1.5 bg-ret-teal w-full" />

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  {/* Status chip & ID */}
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-[10px] font-mono font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md">
                      {acc.id}
                    </span>
                    <span className="text-xs font-bold text-ret-teal bg-teal-50 px-2.5 py-1 rounded-full border border-teal-100 flex items-center">
                      🌱 Nurture Active
                    </span>
                  </div>

                  {/* Title & Industry/HQ */}
                  <h2 className="text-lg font-bold text-navy mb-2 group-hover:text-ret-teal transition-colors">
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
                      <span className="block text-sm font-bold text-ret-teal">
                        {signalCount} Signal{signalCount !== 1 ? 's' : ''}
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium">
                        tracked
                      </span>
                    </div>
                  </div>

                  {/* Enter Button indicator */}
                  <div className="flex items-center justify-end text-xs font-bold text-ret-teal group-hover:translate-x-1 transition-transform">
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
