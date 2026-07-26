import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Layers, ShieldCheck, ArrowRight } from 'lucide-react';

interface WorkflowStepperProps {
  currentStage: 1 | 2 | 3;
  accountId?: string;
}

export const WorkflowStepper: React.FC<WorkflowStepperProps> = ({ currentStage, accountId }) => {
  const navigate = useNavigate();

  const steps = [
    {
      number: 1,
      title: 'Intent Signal Detection',
      desc: 'Real-time market & regulatory scanning',
      icon: Zap,
      link: '/signals',
      color: 'from-blue-500 to-indigo-600',
    },
    {
      number: 2,
      title: 'Business Unit Alignment',
      desc: 'System maps and ranks stakeholders',
      icon: Layers,
      link: '/pipeline',
      color: 'from-purple-500 to-indigo-600',
    },
    {
      number: 3,
      title: 'Human Review & Dispatch',
      desc: 'Operator approves staged AI draft',
      icon: ShieldCheck,
      link: accountId ? `/accounts/${accountId}` : '/sequences',
      color: 'from-emerald-500 to-teal-600',
    },
  ];

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)] mb-6 select-none">
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center space-x-2">
          <span className="h-2 w-2 rounded-full bg-sky-500 animate-pulse" />
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 font-header">
            GTM Signal-to-Dispatch Pipeline Stepper
          </span>
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
          Phase {currentStage} of 3 Active
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {steps.map((step) => {
          const isActive = step.number === currentStage;
          const isPast = step.number < currentStage;
          const StepIcon = step.icon;

          return (
            <div
              key={step.number}
              onClick={() => navigate(step.link)}
              className={`group cursor-pointer rounded-xl p-3 border transition-all duration-200 relative overflow-hidden ${
                isActive
                  ? 'bg-slate-900 border-slate-800 text-white shadow-md ring-1 ring-slate-700/50'
                  : isPast
                  ? 'bg-slate-50/80 hover:bg-slate-100/80 border-slate-200 text-slate-700'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              {/* Top Accent Line */}
              {isActive && (
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500" />
              )}

              <div className="flex items-start space-x-3">
                <div
                  className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                    isActive
                      ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                      : isPast
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  <StepIcon className="h-3.5 w-3.5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[9px] font-extrabold uppercase tracking-wider block ${
                        isActive ? 'text-sky-400' : isPast ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      Step 0{step.number}
                    </span>
                    {isActive && <ArrowRight className="h-3 w-3 text-sky-400 animate-pulse" />}
                  </div>

                  <h4
                    className={`text-xs font-bold font-header truncate ${
                      isActive ? 'text-white' : 'text-slate-800'
                    }`}
                  >
                    {step.title}
                  </h4>

                  <p
                    className={`text-[10px] leading-tight font-medium truncate mt-0.5 ${
                      isActive ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {step.desc}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
