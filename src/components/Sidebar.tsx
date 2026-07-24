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

  const navItems = [
    { to: '/',          label: 'Home',      icon: Home,   exact: true },
    { to: '/signals',   label: 'Signals',   icon: Zap },
    { to: '/pipeline',  label: 'Pipeline',  icon: Layers },
    { to: '/sequences', label: 'Sequences', icon: Mail },
    { to: '/contacts',  label: 'Contacts',  icon: Users },
  ];

  return (
    <>
      {/* ── Mobile toggle bar ────────────────────────────────────────── */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 w-full border-b border-white/10 z-50"
        style={{ background: 'linear-gradient(135deg, #141c50 0%, #0f1539 100%)' }}>
        <div className="flex items-center gap-1.5">
          <span className="text-base font-bold tracking-tight text-white">EvolvWork</span>
          <span className="h-1.5 w-1.5 rounded-full bg-[#38e8ff] shadow-[0_0_6px_#38e8ff]" />
        </div>
        <button onClick={toggleSidebar} className="p-1.5 rounded-md hover:bg-white/10 text-white/80 transition-colors">
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* ── Sidebar ──────────────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col w-60 border-r transition-transform duration-300 ease-out md:translate-x-0 md:static ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          background: 'linear-gradient(170deg, #141c50 0%, #0f1539 55%, #0d1232 100%)',
          borderColor: '#1e2a5e',
        }}
        id="gtm-sidebar"
      >
        {/* Logo / Brand */}
        <div className="px-5 pt-6 pb-5 border-b border-white/5">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[20px] font-bold tracking-tight text-white leading-none">EvolvWork</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#38e8ff] animate-pulse shrink-0"
              style={{ boxShadow: '0 0 6px #38e8ff' }} />
          </div>
          <p className="text-[9px] font-bold uppercase tracking-widest text-white/35 mt-1">
            GTM Intelligence
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 pt-4 pb-2 space-y-0.5 overflow-y-auto" aria-label="Main Navigation">
          <p className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-white/25 px-2 pb-2">
            Workspace
          </p>

          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-semibold tracking-tight transition-all select-none ${
                  isActive
                    ? 'text-white'
                    : 'text-white/55 hover:text-white/90'
                }`
              }
              style={({ isActive }) => isActive
                ? {
                    background: 'rgba(255,255,255,0.08)',
                    boxShadow: 'inset 3px 0 0 #38e8ff',
                  }
                : undefined
              }
            >
              <item.icon className="h-4 w-4 shrink-0 transition-transform group-hover:scale-105" />
              <span className="flex-1">{item.label}</span>
              <ChevronRight className="h-3 w-3 opacity-0 group-hover:opacity-40 transition-opacity shrink-0" />
            </NavLink>
          ))}

          {/* Divider */}
          <div className="border-t border-white/5 mx-2 my-3" />
          
          <p className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-white/25 px-2 pb-2">
            In Development
          </p>

          {/* Retention (disabled) */}
          <div
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-semibold text-white/20 cursor-not-allowed select-none"
            title="Retention workflow — coming soon"
          >
            <FolderKanban className="h-4 w-4 shrink-0" />
            <div className="flex flex-col min-w-0">
              <span>Retention</span>
              <span className="text-[8px] uppercase tracking-widest text-white/15 font-bold">Coming soon</span>
            </div>
          </div>
        </nav>

        {/* Bottom: Add Account CTA */}
        <div className="px-4 py-5 border-t border-white/5">
          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-bold text-[11px] uppercase tracking-wider text-[#0d1232] transition-all active:scale-95 select-none"
            style={{
              background: 'linear-gradient(135deg, #38e8ff 0%, #00c49a 100%)',
              boxShadow: '0 2px 12px rgba(56,232,255,0.3)',
            }}
            id="add-account-btn"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Add Account
          </button>

          {/* Version watermark */}
          <p className="text-[8px] text-white/15 text-center mt-3 font-mono tracking-widest uppercase">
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
