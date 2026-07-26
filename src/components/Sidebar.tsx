import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Home, Zap, Layers, Mail, Users, FolderKanban, Plus, Menu, X, Globe, Building2,
  ChevronRight
} from 'lucide-react';
import { getAcquisitionAccounts, saveAcquisitionAccounts, createDemoAccount } from '../utils/dataHelper';
import { showToast } from '../utils/toast';

export const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [domain, setDomain] = useState('');
  const [industry, setIndustry] = useState('Technology & Services');

  const toggleSidebar = () => setIsOpen(!isOpen);

  const handleAddAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !domain.trim()) {
      showToast('Please fill out all fields.');
      return;
    }
    const newAccount = createDemoAccount(companyName, domain, industry);
    const existing = getAcquisitionAccounts();
    saveAcquisitionAccounts([...existing, newAccount]);
    setCompanyName('');
    setDomain('');
    setIndustry('Technology & Services');
    setIsModalOpen(false);
    setIsOpen(false);
    window.dispatchEvent(new Event('accounts-updated'));
    showToast('Account added');
    setTimeout(() => showToast('Scanning public signals…'), 1500);
    setTimeout(() => showToast('3 candidate signals found — pending review.'), 3000);
  };

  // Full GTM Signal-to-Dispatch Pipeline Flow items
  const pipelineFlowItems = [
    {
      step: '01',
      to: '/signals',
      label: 'Intent Signal Detection',
      desc: 'Real-time market & regulatory scan',
      icon: Zap,
      badge: '11 Active',
      badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
    },
    {
      step: '02',
      to: '/pipeline',
      label: 'Business Unit Alignment',
      desc: 'System maps & ranks stakeholders',
      icon: Layers,
      badge: '3 Units',
      badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    },
    {
      step: '03',
      to: '/sequences',
      label: 'Human Review & Dispatch',
      desc: 'Operator approves staged AI draft',
      icon: Mail,
      badge: '2 Pending',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    },
  ];

  return (
    <>
      {/* ── Mobile toggle bar ────────────────────────────────────────── */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 w-full border-b border-white/10 z-50"
        style={{ background: 'linear-gradient(135deg, #0b0f19 0%, #111827 100%)' }}>
        <div className="flex items-center gap-2">
          <span className="text-base font-extrabold tracking-tight text-white font-header">EvolvWork</span>
          <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
        </div>
        <button onClick={toggleSidebar} className="p-1.5 rounded-md hover:bg-white/10 text-white/80 transition-colors">
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* ── Sidebar Container ────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col w-64 border-r transition-transform duration-300 ease-out md:translate-x-0 md:sticky md:top-0 md:h-screen shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          background: '#070b12',
          borderColor: '#151c2c',
        }}
        id="gtm-sidebar"
      >
        {/* Logo / Brand */}
        <div className="px-5 pt-6 pb-5 border-b border-white/5">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[19px] font-extrabold tracking-tight text-white leading-none font-header">EvolvWork</span>
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shrink-0" />
          </div>
          <p className="text-[8.5px] font-bold uppercase tracking-widest text-slate-500 mt-1 font-mono">
            GTM Signal-to-Dispatch Flow
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-0 pt-4 pb-2 space-y-4 overflow-y-auto" aria-label="Main Navigation">
          
          {/* Main Dashboard Link */}
          <div>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-slate-500/80 px-4 pb-1.5 font-mono">
              Workspace Overview
            </p>
            <NavLink
              to="/"
              end
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-4 py-2.5 text-[12.5px] font-medium tracking-tight transition-all select-none font-header border-l-2 ${
                  isActive
                    ? 'text-white bg-white/[0.03] border-sky-450'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.01] border-transparent'
                }`
              }
            >
              <Home className="h-4 w-4 shrink-0 transition-transform group-hover:scale-105" />
              <span className="flex-1">Command Center</span>
              <ChevronRight className="h-3 w-3 opacity-0 group-hover:opacity-60 transition-opacity shrink-0" />
            </NavLink>
          </div>

          {/* Vertical Pipeline Flow Header */}
          <div>
            <div className="flex items-center justify-between px-4 pb-2">
              <span className="text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-slate-500/80 font-mono flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                Signal Pipeline Flow
              </span>
              <span className="text-[8px] font-mono text-slate-500 uppercase font-bold">3 Steps</span>
            </div>

            {/* Vertical Flow Steps with Connecting Line */}
            <div className="relative space-y-0.5">
              {pipelineFlowItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsOpen(false)}
                  className={({ isActive }) =>
                    `group relative flex items-start gap-3 px-4 py-3 transition-all select-none border-l-2 ${
                      isActive
                        ? 'bg-white/[0.03] border-sky-450 text-white'
                        : 'hover:bg-white/[0.01] border-transparent text-slate-400 hover:text-slate-200'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* Step Icon Node */}
                      <div
                        className={`h-7.5 w-7.5 rounded-lg flex items-center justify-center shrink-0 z-10 transition-colors ${
                          isActive
                            ? 'bg-sky-500 text-slate-950 font-bold'
                            : 'bg-slate-900 text-slate-500 border border-slate-800'
                        }`}
                      >
                        <item.icon className="h-3.5 w-3.5" />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className={`text-[8.5px] font-mono font-bold uppercase tracking-wider ${isActive ? 'text-sky-400' : 'text-slate-550'}`}>
                            Step {item.step}
                          </span>
                          {item.badge && (
                            <span className={`text-[8px] font-mono font-bold px-1.5 py-0.2 rounded border ${item.badgeColor} shadow-none`}>
                              {item.badge}
                            </span>
                          )}
                        </div>

                        <h4 className={`text-[12.5px] font-bold font-header truncate leading-snug mt-0.5 ${isActive ? 'text-white' : 'text-slate-300'}`}>
                          {item.label}
                        </h4>

                        <p className={`text-[9.5px] leading-tight font-medium truncate mt-0.5 ${isActive ? 'text-slate-400' : 'text-slate-500'}`}>
                          {item.desc}
                        </p>
                      </div>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-white/5 mx-4" />
          
          <div>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-slate-500/80 px-4 pb-1.5 font-mono">
              Secondary Hubs
            </p>

            <NavLink
              to="/contacts"
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-4 py-2.5 text-[12.5px] font-medium tracking-tight transition-all select-none font-header border-l-2 ${
                  isActive
                    ? 'text-white bg-white/[0.03] border-sky-450'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.01] border-transparent'
                }`
              }
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1">Contacts Directory</span>
            </NavLink>

            {/* Retention (disabled) */}
            <div
              className="flex items-center gap-3 px-4 py-2.5 text-[12.5px] font-medium text-slate-650 cursor-not-allowed select-none mt-0.5 font-header border-l-2 border-transparent"
              title="Retention workflow — coming soon"
            >
              <FolderKanban className="h-3.5 w-3.5 shrink-0" />
              <div className="flex flex-col min-w-0">
                <span>Retention Hub</span>
                <span className="text-[7.5px] uppercase tracking-wider text-slate-605 font-mono font-bold">Coming soon</span>
              </div>
            </div>
          </div>
        </nav>

        {/* Bottom: Add Account CTA */}
        <div className="px-4 py-4.5 border-t border-white/5 bg-[#070b12] mt-auto">
          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2 px-3.5 rounded-lg border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 text-white text-[11px] font-bold tracking-wide transition-all active:scale-95 select-none"
            id="add-account-btn"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5] text-slate-350" />
            Add Account
          </button>

          {/* Version watermark */}
          <p className="text-[8px] text-slate-600 text-center mt-2.5 font-mono tracking-wider uppercase">
            v0.9 · Demo Build
          </p>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={toggleSidebar}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-30 md:hidden"
        />
      )}

      {/* ── Add Account Modal ─────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn"
          style={{ background: 'rgba(13,18,50,0.65)', backdropFilter: 'blur(8px)' }}>
          <div className="bg-white rounded-2xl border border-card-border shadow-2xl max-w-md w-full relative overflow-hidden">
            
            {/* Modal header accent bar */}
            <div className="h-1 w-full"
              style={{ background: 'linear-gradient(90deg, #2d4db5 0%, #38e8ff 100%)' }} />

            <div className="p-6">
              {/* Close */}
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-5 right-5 p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2.5 mb-1">
                <div className="h-8 w-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                  <Building2 className="h-4 w-4 text-acq-blue" />
                </div>
                <h2 className="text-base font-bold text-navy">Add Target Account</h2>
              </div>
              <p className="text-[11px] text-gray-400 font-medium mb-6 ml-10">
                Enter corporate details to initiate background intent scanning and contact mapping.
              </p>

              <form onSubmit={handleAddAccountSubmit} className="space-y-4">
                {/* Company Name */}
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                    Company Name
                  </label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Acme Corporation"
                      className="input-field pl-9"
                      required
                    />
                  </div>
                </div>

                {/* Domain */}
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                    Website Domain
                  </label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                    <input
                      type="text"
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                      placeholder="e.g. acme.com"
                      className="input-field pl-9"
                      required
                    />
                  </div>
                </div>

                {/* Industry */}
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                    Industry
                  </label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="input-field"
                  >
                    <option value="Technology & Services">Technology & Services</option>
                    <option value="Pharmaceuticals">Pharmaceuticals</option>
                    <option value="Healthcare & Biotech">Healthcare & Biotech</option>
                    <option value="Manufacturing & Infrastructure">Manufacturing & Infrastructure</option>
                    <option value="Financial Services">Financial Services</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="btn-ghost"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Save & Scan
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
