import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layers, Building2, Mail, Filter, ArrowRight } from 'lucide-react';
import { getAcquisitionAccounts } from '../utils/dataHelper';
import { showToast } from '../utils/toast';

export const PipelinePage = () => {
  const navigate = useNavigate();

  const cleanBUName = (buName: string): string => {
    if (!buName) return 'Infrastructure Solutions';
    let cleaned = buName
      .replace(/\bISG\b/g, 'Infrastructure Solutions')
      .replace(/\bIDG\b/g, 'Intelligent Devices')
      .replace(/\bSSG\b/g, 'Solutions & Services')
      .replace(/Group/g, '')
      .trim();
    return cleaned;
  };
  
  // Dynamic state for accounts
  const [accounts, setAccounts] = useState<any[]>(getAcquisitionAccounts());
  const [selectedAccountId, setSelectedAccountId] = useState<string>('ALL');

  // Contact pipeline stage state
  const [contactStages, setContactStages] = useState<Record<string, string>>({});

  // Listen to live updates (like submitting Add Account modal)
  useEffect(() => {
    const handleUpdate = () => {
      setAccounts(getAcquisitionAccounts());
    };
    window.addEventListener('accounts-updated', handleUpdate);
    return () => window.removeEventListener('accounts-updated', handleUpdate);
  }, []);

  // Initialize contact stages based on email statuses and localStorage
  useEffect(() => {
    const stored = localStorage.getItem('evolvwork_contact_stages');
    if (stored) {
      setContactStages(JSON.parse(stored));
      return;
    }
    const initialStages: Record<string, string> = {};
    accounts.forEach(acc => {
      acc.contacts.forEach((c: any) => {
        let stage = 'Identified';
        if (acc.id === 'ACC-001' && c.name === 'Surendra Somani') {
          stage = 'Email Sent';
        } else if (acc.id === 'ACC-002' && c.name === 'Amar Venkata Bukkasagaram') {
          stage = 'Email Sent';
        } else if (acc.id.startsWith('ACC-DEMO')) {
          stage = 'Outreach Drafted';
        }
        initialStages[c.contact_id] = stage;
      });
    });
    setContactStages(initialStages);
    localStorage.setItem('evolvwork_contact_stages', JSON.stringify(initialStages));
  }, [accounts]);

  // Contact pipeline columns
  const columns = [
    'Identified',
    'Outreach Drafted',
    'In Sequence',
    'Email Sent',
    'Responded',
    'Meeting Booked'
  ];

  // Move contact to another stage
  const handleStageChange = (contactId: string, contactName: string, newStage: string) => {
    const updated = { ...contactStages, [contactId]: newStage };
    setContactStages(updated);
    localStorage.setItem('evolvwork_contact_stages', JSON.stringify(updated));
    
    // Dispatch a custom event to notify other pages
    window.dispatchEvent(new Event('contact-stages-updated'));
    
    showToast(`${contactName} moved to ${newStage}`);
  };

  // Gather all contacts across active accounts
  interface ContactCardData {
    contactId: string;
    name: string;
    roleTitle: string;
    decisionAuthority: string;
    mappedBusinessUnit: string;
    email: string;
    accountId: string;
    accountName: string;
    stage: string;
  }

  const allContacts: ContactCardData[] = [];
  accounts.forEach(acc => {
    acc.contacts.forEach((c: any) => {
      const stage = contactStages[c.contact_id] || 'Identified';
      allContacts.push({
        contactId: c.contact_id,
        name: c.name,
        roleTitle: c.role_title,
        decisionAuthority: c.decision_authority,
        mappedBusinessUnit: c.mapped_business_unit,
        email: c.email_dummy_demo_only,
        accountId: acc.id,
        accountName: acc.name,
        stage
      });
    });
  });

  // Filter contacts by selected account
  const filteredContacts = allContacts.filter(c => {
    if (selectedAccountId === 'ALL') return true;
    return c.accountId === selectedAccountId;
  });

  // Helper for decision authority colors
  const getAuthorityBadgeColor = (auth: string) => {
    switch (auth) {
      case 'High':
        return 'bg-red-50 text-danger-red border-red-200';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-gray-150 text-gray-500 border-gray-200';
    }
  };

  return (
    <main className="flex-1 w-full mx-auto px-6 py-8 flex flex-col" id="contact-pipeline-main">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center space-x-2 text-navy mb-1">
            <Layers className="h-5 w-5 text-acq-blue" />
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">Contact-Level Pipeline</h1>
          </div>
          <p className="text-gray-500 text-xs">
            Track individual target decision-makers through the GTM funnel. Update stages dynamically via dropdowns.
          </p>
        </div>

        {/* Account Filter Dropdown */}
        <div className="flex items-center space-x-2 bg-white border border-card-border p-1.5 rounded-lg shadow-2xs">
          <Filter className="h-3.5 w-3.5 text-gray-400" />
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Account:</span>
          <select 
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="text-xs font-bold text-navy bg-white outline-none border-none cursor-pointer"
          >
            <option value="ALL">All Target Accounts ({accounts.length})</option>
            {accounts.map(acc => (
              <option key={acc.id} value={acc.id}>{acc.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Kanban Board Container */}
      <div className="flex-1 overflow-x-auto pb-4">
        <div className="flex space-x-4 min-w-[1200px] h-full items-start">
          
          {columns.map((col) => {
            const colContacts = filteredContacts.filter(c => c.stage === col);
            const count = colContacts.length;

            return (
              <div 
                key={col}
                className="w-72 bg-gray-50/70 border border-card-border rounded-lg flex flex-col max-h-[75vh] shrink-0"
                id={`kanban-col-${col.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
              >
                {/* Column Header */}
                <div className="p-3 border-b border-card-border flex items-center justify-between bg-white rounded-t-lg">
                  <span className="text-xs font-bold text-navy uppercase tracking-wider truncate">
                    {col}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-gray-150 text-gray-500 rounded-full">
                    {count}
                  </span>
                </div>

                {/* Card Container */}
                <div className="p-3 space-y-3 overflow-y-auto flex-1 min-h-[300px]">
                  {count > 0 ? (
                    colContacts.map((contact) => (
                      <div 
                        key={contact.contactId}
                        onClick={() => navigate(`/contacts/${contact.contactId}`)}
                        className="bg-white p-4 rounded-lg border border-card-border hover:border-acq-blue hover:shadow-xs cursor-pointer transition-all duration-200 flex flex-col"
                        id={`contact-card-${contact.contactId}`}
                      >
                        {/* Header Details */}
                        <div className="flex justify-between items-start mb-2">
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded border uppercase ${getAuthorityBadgeColor(contact.decisionAuthority)}`}>
                            {contact.decisionAuthority} Auth
                          </span>
                          <span className="text-[9px] font-bold text-gray-400 bg-gray-150 px-1.5 py-0.5 rounded truncate max-w-[110px]">
                            {cleanBUName(contact.mappedBusinessUnit)}
                          </span>
                        </div>

                        {/* Contact Name & Role */}
                        <h3 className="text-xs font-bold text-navy truncate">
                          {contact.name}
                        </h3>
                        <p className="text-[10px] text-gray-500 truncate mb-2 font-medium">
                          {contact.roleTitle}
                        </p>

                        {/* Account Mappings */}
                        <div className="bg-slate-50 px-2 py-1.5 rounded border border-gray-100 mb-3 flex items-center justify-between text-[10px]">
                          <div className="flex items-center text-navy font-bold truncate">
                            <Building2 className="h-3 w-3 mr-1 text-gray-400 shrink-0" />
                            <span className="truncate">{contact.accountName}</span>
                          </div>
                          
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/accounts/${contact.accountId}`);
                            }}
                            className="text-acq-blue hover:text-blue-700 font-bold shrink-0 ml-2"
                            title="View account record"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Interactive Stage Mover */}
                        <div className="border-t border-gray-100 pt-2.5 flex items-center justify-between mt-auto">
                          <div className="flex items-center space-x-1.5">
                            <Mail className="h-3.5 w-3.5 text-gray-400" />
                            <svg className="h-3.5 w-3.5 text-gray-300 fill-current" viewBox="0 0 24 24">
                              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
                            </svg>
                          </div>

                          <select
                            value={contact.stage}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              e.stopPropagation();
                              handleStageChange(contact.contactId, contact.name, e.target.value);
                            }}
                            className="text-[9px] font-bold text-acq-blue bg-white border border-blue-100 hover:border-blue-300 rounded px-1.5 py-0.75 outline-none cursor-pointer"
                          >
                            {columns.map(stage => (
                              <option key={stage} value={stage}>{stage}</option>
                            ))}
                          </select>
                        </div>

                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400">
                      <span className="text-[10px] font-semibold">
                        No contacts at this stage
                      </span>
                    </div>
                  )}
                </div>

              </div>
            );
          })}

        </div>
      </div>
    </main>
  );
};
