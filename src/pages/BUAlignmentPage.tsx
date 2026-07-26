import { useState, useEffect } from 'react';
import { 
  Layers, Mail, Building2, Search, 
  ChevronRight, ShieldAlert,
  Cpu, Award, MessageSquare, RefreshCw, Send, ChevronDown,
  Server, Laptop, Wrench
} from 'lucide-react';
import { getAcquisitionAccounts } from '../utils/dataHelper';
import { showToast } from '../utils/toast';

// Define the structure of the generator templates
interface EmailTemplate {
  subject: string;
  body: string;
  toneNote: string;
}

interface GeneratorTypes {
  executive: EmailTemplate[];
  value: EmailTemplate[];
  cta: EmailTemplate[];
}

export const BUAlignmentPage = () => {
  // Load only the initial acquisition accounts
  const [accounts, setAccounts] = useState<any[]>(() => {
    return getAcquisitionAccounts();
  });

  const [approvedTouches, setApprovedTouches] = useState<Record<string, boolean>>(() => {
    const stored = localStorage.getItem('evolvwork_approved_touches');
    return stored ? JSON.parse(stored) : {};
  });

  const [contactStages, setContactStages] = useState<Record<string, string>>(() => {
    const stored = localStorage.getItem('evolvwork_contact_stages');
    return stored ? JSON.parse(stored) : {};
  });

  // UI state
  const [activeBUFilter, setActiveBUFilter] = useState<'ALL' | 'Infrastructure Solutions' | 'Intelligent Devices' | 'Solutions & Services'>('ALL');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Storing active generator types and loading states for each contact
  const [activeGeneratorType, setActiveGeneratorType] = useState<Record<string, 'executive' | 'value' | 'cta'>>({});
  const [isGenerating, setIsGenerating] = useState<Record<string, boolean>>({});
  
  // Storing customized sequence text overrides in memory for demo flow
  const [customSequences, setCustomSequences] = useState<Record<string, any[]>>({});

  useEffect(() => {
    const handleUpdate = () => {
      setAccounts(getAcquisitionAccounts());
    };
    
    const handleStagesUpdate = () => {
      const stored = localStorage.getItem('evolvwork_contact_stages');
      if (stored) setContactStages(JSON.parse(stored));
    };

    window.addEventListener('accounts-updated', handleUpdate);
    window.addEventListener('contact-stages-updated', handleStagesUpdate);
    return () => {
      window.removeEventListener('accounts-updated', handleUpdate);
      window.removeEventListener('contact-stages-updated', handleStagesUpdate);
    };
  }, []);

  // Standardize BU name helper
  const standardizeBUName = (buName: string): string => {
    if (!buName) return 'Infrastructure Solutions';
    if (buName.includes('Infrastructure') || buName.includes('Data Management')) {
      return 'Infrastructure Solutions';
    }
    if (buName.includes('Workforce') || buName.includes('PCs') || buName.includes('Hardware') || buName.includes('Device')) {
      return 'Intelligent Devices';
    }
    return 'Solutions & Services';
  };

  // Helper to determine Best Business Unit based on the Highest Intent Signal
  const getBestBUForAccount = (acc: any) => {
    const allSignals = [
      ...(acc.signals?.included || []),
      ...(acc.signals?.contextOnly || [])
    ];
    
    // 1. Find Highest Intent Signal (max strength score)
    let highestSignal = allSignals[0] || null;
    allSignals.forEach((s: any) => {
      if (!highestSignal || (s.signal_strength_score || 0) > (highestSignal.signal_strength_score || 0)) {
        highestSignal = s;
      }
    });

    // 2. Correlate with Use Case Mapping
    let matchedBU = 'Infrastructure Solutions';
    let matchedOffering = 'Enterprise Stack Refresh';
    
    if (highestSignal && acc.useCaseMapping) {
      const signalId = highestSignal.signal_id;
      const refMapping = acc.useCaseMapping.find((m: any) => 
        (m.signal_ids_referenced || '').split(',').map((id: string) => id.trim()).includes(signalId)
      );
      if (refMapping) {
        matchedBU = standardizeBUName(refMapping.lenovo_business_unit);
        matchedOffering = refMapping.service_offering || matchedOffering;
      } else if (acc.useCaseMapping[0]) {
        matchedBU = standardizeBUName(acc.useCaseMapping[0].lenovo_business_unit);
        matchedOffering = acc.useCaseMapping[0].service_offering || matchedOffering;
      }
    } else if (acc.useCaseMapping?.[0]) {
      matchedBU = standardizeBUName(acc.useCaseMapping[0].lenovo_business_unit);
      matchedOffering = acc.useCaseMapping[0].service_offering || matchedOffering;
    }

    return {
      bestBU: matchedBU,
      offering: matchedOffering,
      highestSignal
    };
  };

  // Helper to rank contact and return match grade and score
  const getContactRank = (contact: any, bestBU: string) => {
    const contactBU = standardizeBUName(contact.mapped_business_unit);
    const hasBUMatch = contactBU === bestBU;
    const auth = contact.decision_authority || 'Medium';

    if (hasBUMatch) {
      if (auth === 'High') {
        return { grade: 'Primary Match', score: 98, color: 'text-indigo-700 bg-indigo-50 border-indigo-100' };
      }
      if (auth === 'Medium') {
        return { grade: 'Secondary Match', score: 85, color: 'text-sky-700 bg-sky-50 border-sky-100' };
      }
      return { grade: 'Supporting Match', score: 70, color: 'text-emerald-700 bg-emerald-50 border-emerald-100' };
    } else {
      if (auth === 'High') {
        return { grade: 'Alternative Authority', score: 60, color: 'text-amber-700 bg-amber-50 border-amber-100' };
      }
      if (auth === 'Medium') {
        return { grade: 'General Stakeholder', score: 45, color: 'text-slate-650 bg-slate-50 border-slate-200' };
      }
      return { grade: 'General Contact', score: 30, color: 'text-gray-500 bg-gray-50 border-gray-200' };
    }
  };

  // Helper to determine contact outreach review status
  const getCampaignStatus = (acc: any) => {
    if (!acc.sequence || acc.sequence.length === 0) {
      return { text: 'Not Initiated', color: 'bg-slate-100 text-slate-600 border-slate-200' };
    }
    const allSent = acc.sequence.every((s: any) => s.send_status === 'Sent');
    if (allSent) {
      return { text: 'Campaign Dispatched', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
    const hasApproved = acc.sequence.some((s: any) => {
      const touchId = `${acc.id}-${s.touch_number}`;
      return approvedTouches[touchId] || s.send_status === 'Sent';
    });
    if (hasApproved) {
      return { text: 'Approved - Ready to Send', color: 'bg-blue-50 text-blue-700 border-blue-200 animate-pulse' };
    }
    return { text: 'Draft - Pending Review', color: 'bg-amber-50 text-amber-700 border-amber-200' };
  };

  // Stage modification handler
  const handleStageChange = (contactId: string, contactName: string, newStage: string) => {
    const updated = { ...contactStages, [contactId]: newStage };
    setContactStages(updated);
    localStorage.setItem('evolvwork_contact_stages', JSON.stringify(updated));
    window.dispatchEvent(new Event('contact-stages-updated'));
    showToast(`${contactName} moved to stage: ${newStage}`);
  };

  // Approval handler
  const toggleApproval = (touchId: string, subject: string) => {
    const updated = { ...approvedTouches, [touchId]: !approvedTouches[touchId] };
    setApprovedTouches(updated);
    localStorage.setItem('evolvwork_approved_touches', JSON.stringify(updated));
    showToast(!approvedTouches[touchId] ? `Approved: "${subject}"` : `Approval revoked for "${subject}"`);
  };

  // Send Touch Handler
  const sendTouchNow = (contactId: string, touchId: string, subject: string) => {
    // 1. Mark this touch as approved and sent
    const updatedApproved = { ...approvedTouches, [touchId]: true };
    setApprovedTouches(updatedApproved);
    localStorage.setItem('evolvwork_approved_touches', JSON.stringify(updatedApproved));

    // 2. Mark the stakeholder stage as "Email Sent"
    const updatedStages = { ...contactStages, [contactId]: 'Email Sent' };
    setContactStages(updatedStages);
    localStorage.setItem('evolvwork_contact_stages', JSON.stringify(updatedStages));
    window.dispatchEvent(new Event('contact-stages-updated'));

    showToast(`Email dispatched successfully: "${subject}"`);
  };

  // Generate customized templates based on business unit
  const getGeneratorTemplates = (bu: string, company: string): GeneratorTypes => {
    const cleanBU = standardizeBUName(bu);
    
    if (cleanBU === 'Infrastructure Solutions') {
      return {
        executive: [
          {
            subject: `Post-merger integration planning at ${company}`,
            body: `Saw the amalgamation scheme cleared recently - congratulations. Post-integration IT consolidation can be complex. At Lenovo, we've helped pharmaceutical leaders unify their hybrid cloud footprints to reduce duplicate costs.`,
            toneNote: 'High-level, relationship-first alignment on IT optimization strategy.'
          },
          {
            subject: `Reducing compute duplication post-consolidation`,
            body: `Following up on the IT consolidation roadmap. Our Infrastructure Solutions team is sharing a benchmark report on how leading drug developers scaled their Panoli-grade plants with standardized ThinkSystem nodes.`,
            toneNote: 'Value-oriented follow-up sharing industry benchmarks.'
          },
          {
            subject: `Next Tuesday at 10:00 AM?`,
            body: `If infrastructure consolidation planning is underway, let's connect for 15 minutes to review reference architectures that might save your team engineering cycles.`,
            toneNote: 'Concise call-to-action to secure a sync.'
          }
        ],
        value: [
          {
            subject: `Technical architecture for ${company}'s expanded capacity`,
            body: `With your new facility expansion at Panoli, scaling server throughput is critical to prevent data validation bottlenecks. Lenovo ThinkSystem rack servers deliver industry-leading reliability to handle regulatory workloads.`,
            toneNote: 'Operational value focus linking signal to server specifications.'
          },
          {
            subject: `Scale-out Dev and validation environment configurations`,
            body: `Here are the reference specs for pharmaceutical labs scaling compute footprint. We configure dedicated dev nodes that align with strict data security requirements.`,
            toneNote: 'Deep dive technical specifications.'
          },
          {
            subject: `15-minute engineering review`,
            body: `Would your engineering lead be open to a 10-minute review of Lenovo's scale-out architecture for new formulation units?`,
            toneNote: 'Direct, low-friction technical outreach.'
          }
        ],
        cta: [
          {
            subject: `Quick sync: Lenovo compute refresh for ${company}`,
            body: `Given the environmental clearances at Panoli, is a data center or server refresh currently scheduled on your operational roadmap? I'd love to share how we can support.`,
            toneNote: 'Conversion-oriented outbound opener.'
          },
          {
            subject: `Demo: Unifying pharmaceutical compute stacks`,
            body: `We are running a brief demo next week on zero-downtime database migrations for expanding formulation environments. Would you like a pass?`,
            toneNote: 'Event invitation call-to-action.'
          },
          {
            subject: `Availability for a brief introductory call`,
            body: `Let's schedule a brief 10-minute call this Thursday to introduce our enterprise team. Do you have a slot open?`,
            toneNote: 'Standard calendar request.'
          }
        ]
      };
    } else if (cleanBU === 'Intelligent Devices') {
      return {
        executive: [
          {
            subject: `Device provisioning strategies for ${company}'s new hires`,
            body: `Saw your active hiring expansion - congratulations. Managing device lifecycles and provisioning for new formulation roles can drain IT resources. We help scale fleets globally with zero-touch deployment.`,
            toneNote: 'Strategic value opener targeting workforce scaling.'
          },
          {
            subject: `Simplifying employee onboarding via Lenovo TruScale`,
            body: `Following up on the headcount growth. Lenovo TruScale provides Device-as-a-Service (DaaS) which lets you scale up or down your ThinkPad fleet on a predictable monthly model.`,
            toneNote: 'Operational outline of Device-as-a-Service model.'
          },
          {
            subject: `Availability to review device lifecycle mapping`,
            body: `If your IT team is planning for the next batch of hires, let's take 10 minutes to discuss how zero-touch deployment can save hours per onboarding.`,
            toneNote: 'Actionable meeting request.'
          }
        ],
        value: [
          {
            subject: `Lenovo ThinkPad fleet configurations for ${company}`,
            body: `Scaling teams require highly durable, secure devices. Lenovo ThinkPads are engineered to withstand rigorous facility requirements while offering corporate remote-wipe safety policies.`,
            toneNote: 'Product-focused benefit pitch.'
          },
          {
            subject: `Financial case study: TruScale DaaS vs Capex purchases`,
            body: `Firms at your growth trajectory typically save 20-30% in capital outlay by shifting hardware procurement from Capex to Opex via our TruScale leasing plan.`,
            toneNote: 'Financial advantage validation.'
          },
          {
            subject: `Let's share a custom quote`,
            body: `I can compile a brief custom comparison quote for 50 vs 150 ThinkPad configurations. Do you have 5 minutes to review next week?`,
            toneNote: 'Low friction consultation request.'
          }
        ],
        cta: [
          {
            subject: `Hardware scaling for ${company}'s growth cycle`,
            body: `With your rapid growth, is device scaling or workstation refresh top of mind for your IT leads this quarter? We'd love to help support the expansion.`,
            toneNote: 'Direct conversion pitch.'
          },
          {
            subject: `Meeting request: Device-as-a-Service introductory demo`,
            body: `Let's schedule a 10-minute demo showing the TruScale unified client dashboard. It simplifies provisioning for remote site teams.`,
            toneNote: 'Product demo call-to-action.'
          },
          {
            subject: `10 minutes on workstation fleet planning?`,
            body: `Let me know if you have a brief window next Tuesday or Wednesday to discuss workstation configurations.`,
            toneNote: 'Calendar booking CTA.'
          }
        ]
      };
    } else {
      // Solutions & Services (SSG)
      return {
        executive: [
          {
            subject: `Compliance-grade managed IT services for ${company}`,
            body: `Given your clean USFDA zero-observation track record, keeping a validated-systems environment is paramount. We provide compliance-grade managed IT support specifically tailored for pharmaceutical operations.`,
            toneNote: 'High-level compliance assurance pitch.'
          },
          {
            subject: `Mitigating vendor-risk in regulated IT environments`,
            body: `Following up on compliance safety. Lenovo's specialized services team provides security auditing, patching schedules, and data integrity guarantees that fit USFDA requirements.`,
            toneNote: 'Risk mitigation detail.'
          },
          {
            subject: `Quick sync: Compliance IT frameworks`,
            body: `Let's schedule a 15-minute call to discuss our compliance-grade SLAs and how we support site operations.`,
            toneNote: 'Brief call request.'
          }
        ],
        value: [
          {
            subject: `Optimizing regulatory uptime at ${company}`,
            body: `Uptime in formulation plants directly impacts yield. Our managed services guarantee rapid hardware replacements and backup solutions to maintain plant operations.`,
            toneNote: 'Operational efficiency value focus.'
          },
          {
            subject: `Managed security audits and data integrity checks`,
            body: `We help clients build automated audit trails for their server configurations, removing human errors during compliance reviews.`,
            toneNote: 'Compliance technology detail.'
          },
          {
            subject: `Introductory consultation booking`,
            body: `Would your compliance lead be open to a 10-minute consultation on automating server security audit logs?`,
            toneNote: 'Targeted meeting ask.'
          }
        ],
        cta: [
          {
            subject: `Managed IT services audit for ${company}`,
            body: `Is your team reviewing managed services or compliance auditing partners this year? We offer structured onboarding for pharmaceutical facilities.`,
            toneNote: 'Business development opener.'
          },
          {
            subject: `Free IT security audit checklist`,
            body: `I can send over our USFDA-aligned IT security checklist if that's useful. Let me know and we can schedule a quick walkthrough.`,
            toneNote: 'Offer-led call-to-action.'
          },
          {
            subject: `15 minutes on server compliance management`,
            body: `Let's align next week to review your current managed service SLAs. Let me know what date works best.`,
            toneNote: 'Calendar ask.'
          }
        ]
      };
    }
  };

  // Tone switch loader simulation
  const handleGeneratorTypeChange = (contactId: string, type: 'executive' | 'value' | 'cta', templates: EmailTemplate[]) => {
    setIsGenerating(prev => ({ ...prev, [contactId]: true }));
    setActiveGeneratorType(prev => ({ ...prev, [contactId]: type }));
    
    setTimeout(() => {
      setIsGenerating(prev => ({ ...prev, [contactId]: false }));
      setCustomSequences(prev => ({
        ...prev,
        [contactId]: templates
      }));
      showToast(`AI regenerated outbound sequence in "${type.toUpperCase()}" tone.`);
    }, 650);
  };

  // Process all accounts to calculate best BU and count statistics for top cards
  const processedAccounts = accounts.map((acc) => {
    const { bestBU, offering, highestSignal } = getBestBUForAccount(acc);
    const campaign = getCampaignStatus(acc);

    const rankedContacts = (acc.contacts || []).map((c: any) => {
      const cleanBU = standardizeBUName(c.mapped_business_unit || bestBU);
      const rankInfo = getContactRank(c, bestBU);
      const stage = contactStages[c.contact_id] || 'Identified';

      const currentGen = activeGeneratorType[c.contact_id] || 'executive';
      const templates = getGeneratorTemplates(bestBU, acc.name);
      
      let currentSequence = customSequences[c.contact_id];
      if (!currentSequence) {
        currentSequence = templates[currentGen];
      }

      return {
        id: c.contact_id,
        name: c.name || 'Decision Maker',
        roleTitle: c.role_title || 'Executive Lead',
        email: c.email_dummy_demo_only || 'contact@company.com',
        decisionAuthority: c.decision_authority || 'Medium',
        mappedBU: cleanBU,
        offering: c.mapped_service_offering || offering,
        rationale: c.mapping_rationale || `Aligned to the account's top intent signal (${highestSignal?.signal_type || 'growth'}).`,
        primary: c.primary_action_contact === 'Yes',
        rankInfo,
        stage,
        sequence: currentSequence,
        generatorTemplates: templates,
        currentGen
      };
    })
    .sort((a: any, b: any) => b.rankInfo.score - a.rankInfo.score);

    return {
      accountId: acc.id,
      accountName: acc.name,
      industry: acc.profile?.industry || 'Technology Solutions',
      hq: acc.profile?.hq || 'Global Offices',
      track: acc.track || 'Acquisition',
      campaignStatus: campaign,
      bestBU,
      highestSignal,
      contacts: rankedContacts
    };
  });

  // Calculate dynamic account counts for the three BU cards
  const buCounts = {
    'Infrastructure Solutions': processedAccounts.filter(a => a.bestBU === 'Infrastructure Solutions').length,
    'Intelligent Devices': processedAccounts.filter(a => a.bestBU === 'Intelligent Devices').length,
    'Solutions & Services': processedAccounts.filter(a => a.bestBU === 'Solutions & Services').length
  };

  // Filter accounts based on selected top BU card
  const buFilteredAccounts = processedAccounts.filter((acc) => {
    return activeBUFilter === 'ALL' || acc.bestBU === activeBUFilter;
  });

  // Determine which single account to display
  const activeAccount = buFilteredAccounts.find(a => a.accountId === selectedAccountId) || buFilteredAccounts[0];

  // Apply search query to contacts of the active account
  const activeContacts = activeAccount 
    ? activeAccount.contacts.filter((c: any) => {
        const query = searchQuery.toLowerCase();
        return (
          c.name.toLowerCase().includes(query) ||
          c.roleTitle.toLowerCase().includes(query) ||
          c.email.toLowerCase().includes(query)
        );
      })
    : [];

  // Toggle BU filter card selection
  const handleBUCardClick = (bu: 'Infrastructure Solutions' | 'Intelligent Devices' | 'Solutions & Services') => {
    const nextBU = activeBUFilter === bu ? 'ALL' : bu;
    setActiveBUFilter(nextBU);

    // Auto-select the first account matching this BU if current selection doesn't match
    const matchingAccounts = processedAccounts.filter(a => nextBU === 'ALL' || a.bestBU === nextBU);
    if (matchingAccounts.length > 0) {
      setSelectedAccountId(matchingAccounts[0].accountId);
    }
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8" id="bu-alignment-page-main">
      
      {/* ── Page Header ───────────────────────────────────────────── */}
      <div className="mb-8">
        <div className="flex items-center space-x-2 text-navy mb-1.5">
          <Layers className="h-5 w-5 text-indigo-600" />
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
            Business Unit Alignment & Stakeholders
          </h1>
        </div>
        <p className="text-slate-500 text-sm leading-relaxed max-w-3xl">
          Signals automatically map accounts to a primary Lenovo Business Unit. Select a target account below to view, filter, and review ranked stakeholders.
        </p>
      </div>

      {/* ── Top BU Summary Small Cards ─────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        
        {/* Infrastructure Solutions */}
        <div
          onClick={() => handleBUCardClick('Infrastructure Solutions')}
          className={`flex items-center justify-between p-5 rounded-xl border cursor-pointer transition-all duration-200 shadow-2xs hover:shadow-xs ${
            activeBUFilter === 'Infrastructure Solutions'
              ? 'border-indigo-600 ring-2 ring-indigo-600/10 bg-indigo-50/5'
              : 'border-slate-200 bg-white hover:border-indigo-400'
          }`}
        >
          <div className="flex items-center space-x-3.5 min-w-0">
            <div className={`p-2.5 rounded-lg border transition-colors ${
              activeBUFilter === 'Infrastructure Solutions'
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                : 'bg-slate-50 text-slate-650 border-slate-200'
            }`}>
              <Server className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Infrastructure Solutions</span>
              <span className="text-[11px] text-slate-400 font-medium block truncate mt-0.5">Datacenter & Server Refresh</span>
            </div>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-655 shrink-0 ml-2">
            {buCounts['Infrastructure Solutions']} Accounts
          </span>
        </div>

        {/* Intelligent Devices */}
        <div
          onClick={() => handleBUCardClick('Intelligent Devices')}
          className={`flex items-center justify-between p-5 rounded-xl border cursor-pointer transition-all duration-200 shadow-2xs hover:shadow-xs ${
            activeBUFilter === 'Intelligent Devices'
              ? 'border-sky-600 ring-2 ring-sky-600/10 bg-sky-50/5'
              : 'border-slate-200 bg-white hover:border-sky-400'
          }`}
        >
          <div className="flex items-center space-x-3.5 min-w-0">
            <div className={`p-2.5 rounded-lg border transition-colors ${
              activeBUFilter === 'Intelligent Devices'
                ? 'bg-sky-50 text-sky-700 border-sky-200'
                : 'bg-slate-50 text-slate-655 border-slate-200'
            }`}>
              <Laptop className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Intelligent Devices</span>
              <span className="text-[11px] text-slate-400 font-medium block truncate mt-0.5">TruScale DaaS & Workstations</span>
            </div>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-655 shrink-0 ml-2">
            {buCounts['Intelligent Devices']} Accounts
          </span>
        </div>

        {/* Solutions & Services */}
        <div
          onClick={() => handleBUCardClick('Solutions & Services')}
          className={`flex items-center justify-between p-5 rounded-xl border cursor-pointer transition-all duration-200 shadow-2xs hover:shadow-xs ${
            activeBUFilter === 'Solutions & Services'
              ? 'border-emerald-600 ring-2 ring-emerald-600/10 bg-emerald-50/5'
              : 'border-slate-200 bg-white hover:border-emerald-400'
          }`}
        >
          <div className="flex items-center space-x-3.5 min-w-0">
            <div className={`p-2.5 rounded-lg border transition-colors ${
              activeBUFilter === 'Solutions & Services'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-50 text-slate-655 border-slate-200'
            }`}>
              <Wrench className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Solutions & Services</span>
              <span className="text-[11px] text-slate-400 font-medium block truncate mt-0.5">Managed IT & Lifecycle</span>
            </div>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-655 shrink-0 ml-2">
            {buCounts['Solutions & Services']} Accounts
          </span>
        </div>

      </div>

      {/* ── Active Account Selector (Dropdown & Search Toolbar) ─────────────────────────── */}
      <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-3xs mb-8 flex flex-col md:flex-row items-center gap-6 justify-between">
        
        {/* Account Selector Dropdown */}
        <div className="flex items-center space-x-3.5 bg-slate-55/60 border border-slate-200/80 px-4 py-2.5 rounded-xl w-full md:w-auto">
          <Building2 className="h-4.5 w-4.5 text-indigo-600 shrink-0" />
          <div className="flex-1 md:flex-initial">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Target Account</span>
            <div className="relative">
              <select
                value={activeAccount ? activeAccount.accountId : 'NONE'}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="text-sm font-semibold text-slate-900 bg-transparent outline-none cursor-pointer pr-8 py-0.5 focus:ring-0 focus:outline-none"
              >
                {buFilteredAccounts.map((acc) => (
                  <option key={acc.accountId} value={acc.accountId}>
                    {acc.accountName} ({acc.bestBU.split(' ')[0]})
                  </option>
                ))}
                {buFilteredAccounts.length === 0 && (
                  <option value="NONE">No Accounts Found</option>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Stakeholders search query */}
        <div className="relative w-full md:w-72 shrink-0">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-450" />
          <input
            type="text"
            placeholder="Search contacts in active account..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-55/60 border border-slate-200/80 rounded-xl focus:bg-white focus:ring-4 focus:ring-slate-100 focus:border-slate-350 outline-none transition-all placeholder-slate-400"
          />
        </div>

      </div>

      {/* ── Directory Layout (Single Account View) ──────────────────────────────────────── */}
      <div id="single-account-display">
        {activeAccount ? (
          <div 
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6"
            id={`account-display-${activeAccount.accountId}`}
          >
            {/* Account Metadata & Signal Rationale banner */}
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-slate-100">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    {activeAccount.accountId}
                  </span>
                  <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-100 uppercase tracking-wider font-mono">
                    {activeAccount.track}
                  </span>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${activeAccount.campaignStatus.color}`}>
                    {activeAccount.campaignStatus.text}
                  </span>
                </div>

                <div className="flex items-center space-x-2.5">
                  <h2 className="text-xl font-bold text-slate-900 leading-tight">
                    {activeAccount.accountName}
                  </h2>
                  <ChevronRight className="h-5 w-5 text-slate-400" />
                </div>

                <p className="text-sm text-slate-550 font-medium">
                  {activeAccount.industry} • {activeAccount.hq}
                </p>
              </div>

              {/* Best BU & Top Signal details */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4.5 flex flex-col md:flex-row md:items-center gap-5 max-w-xl">
                <div className="space-y-1.5 shrink-0">
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">Best Mapped BU</span>
                  <span className="text-xs font-semibold text-slate-900 px-3 py-1 bg-white border border-slate-200 rounded-lg block text-center shadow-3xs">
                    {activeAccount.bestBU}
                  </span>
                </div>

                <div className="h-px md:h-12 w-full md:w-px bg-slate-200" />

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-amber-500" />
                    Highest Intent Signal ({activeAccount.highestSignal?.signal_strength_score}% Strength)
                  </span>
                  <p className="text-xs text-slate-700 font-medium leading-relaxed">
                    {activeAccount.highestSignal?.signal_detail || 'No direct signal logged.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Stakeholders list */}
            <div className="space-y-4">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Ranked Stakeholders Mapped to {activeAccount.bestBU}
              </span>

              <div className="space-y-5">
                {activeContacts.length > 0 ? (
                  activeContacts.map((contact: any) => (
                    <div 
                      key={contact.id} 
                      className={`p-6 rounded-xl border transition-all duration-200 ${
                        contact.primary 
                          ? 'border-indigo-200 bg-indigo-50/5' 
                          : 'border-slate-200/80 bg-white hover:border-slate-350'
                      }`}
                      id={`contact-card-${contact.id}`}
                    >
                      
                      {/* Stakeholder Details */}
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4.5 border-b border-slate-100">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-bold text-base text-slate-900">{contact.name}</span>
                            {contact.primary && (
                              <span className="text-[10px] font-bold text-indigo-750 bg-indigo-50 border border-indigo-150 px-2 py-0.5 rounded-md">
                                Primary Target
                              </span>
                            )}
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${contact.rankInfo.color}`}>
                              {contact.rankInfo.grade} ({contact.rankInfo.score}%)
                            </span>
                          </div>
                          <span className="text-sm text-slate-550 font-medium block">{contact.roleTitle}</span>
                        </div>

                        {/* Contact Stage Dropdown */}
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Stage:</span>
                          <div className="relative">
                            <select
                              value={contact.stage}
                              onChange={(e) => handleStageChange(contact.id, contact.name, e.target.value)}
                              className="text-xs font-bold text-slate-700 bg-white border border-slate-250 rounded-lg px-3 py-1.5 pr-8 appearance-none cursor-pointer focus:outline-none focus:border-slate-450 focus:ring-2 focus:ring-slate-100"
                            >
                              <option value="Identified">Identified</option>
                              <option value="Outreach Drafted">Outreach Drafted</option>
                              <option value="In Sequence">In Sequence</option>
                              <option value="Email Sent">Email Sent</option>
                              <option value="Responded">Responded</option>
                              <option value="Meeting Booked">Meeting Booked</option>
                            </select>
                            <ChevronDown className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
                          </div>
                        </div>
                      </div>

                      {/* Matching and Mapping Rationale */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-5 pb-5">
                        <div className="md:col-span-2 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            <Award className="h-4 w-4 text-indigo-550 shrink-0" />
                            Alignment Rationale
                          </div>
                          <p className="text-sm text-slate-655 font-normal leading-relaxed">
                            {contact.rationale}
                          </p>
                        </div>

                        <div className="space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-200">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Email Address</span>
                          <span className="text-xs text-slate-900 font-semibold flex items-center gap-2 min-w-0">
                            <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                            <span className="select-all truncate">{contact.email}</span>
                          </span>
                        </div>
                      </div>

                      {/* Outreach Sequencer & Email Generator Panel */}
                      <div className="mt-4 pt-5 border-t border-slate-100 bg-slate-50/50 rounded-xl p-5">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
                          <div className="flex items-center space-x-2">
                            <MessageSquare className="h-4.5 w-4.5 text-slate-500" />
                            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Outreach Campaign & Email Generator</span>
                          </div>

                          {/* Email Generator Types Selector */}
                          <div className="flex flex-wrap items-center bg-slate-150/60 p-1 rounded-xl">
                            <button
                              disabled={isGenerating[contact.id]}
                              onClick={() => handleGeneratorTypeChange(contact.id, 'executive', contact.generatorTemplates.executive)}
                              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                                contact.currentGen === 'executive'
                                  ? 'bg-white text-slate-900 shadow-3xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Executive Opener
                            </button>
                            <button
                              disabled={isGenerating[contact.id]}
                              onClick={() => handleGeneratorTypeChange(contact.id, 'value', contact.generatorTemplates.value)}
                              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                                contact.currentGen === 'value'
                                  ? 'bg-white text-slate-900 shadow-3xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Operational Value
                            </button>
                            <button
                              disabled={isGenerating[contact.id]}
                              onClick={() => handleGeneratorTypeChange(contact.id, 'cta', contact.generatorTemplates.cta)}
                              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                                contact.currentGen === 'cta'
                                  ? 'bg-white text-slate-900 shadow-3xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Direct CTA
                            </button>
                          </div>
                        </div>

                        {/* Staged touches steps */}
                        {isGenerating[contact.id] ? (
                          <div className="h-44 flex flex-col items-center justify-center gap-3 text-slate-400 border border-slate-200 border-dashed rounded-xl bg-white">
                            <RefreshCw className="h-6 w-6 animate-spin text-indigo-650" />
                            <span className="text-xs font-bold text-slate-700">AI generating email drafts...</span>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {contact.sequence.map((touch: any, idx: number) => {
                              const touchId = `${activeAccount.accountId}-${idx + 1}`;
                              const isApproved = approvedTouches[touchId] || false;
                              const isSent = contact.stage === 'Email Sent' || touch.send_status === 'Sent';

                              return (
                                <div key={idx} className="bg-white border border-slate-250/60 rounded-xl p-4.5 space-y-3.5 shadow-3xs">
                                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                                    <div className="flex items-center space-x-2.5">
                                      <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50/80 px-2.5 py-0.5 rounded-md border border-indigo-100">
                                        Touch {idx + 1} (Day {idx * 4})
                                      </span>
                                      <span className="text-xs text-slate-500 font-medium">
                                        {touch.toneNote}
                                      </span>
                                    </div>

                                    {/* Action buttons */}
                                    <div className="flex items-center gap-2">
                                      <button
                                        disabled={isSent}
                                        onClick={() => toggleApproval(touchId, touch.subject)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                                          isSent 
                                            ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
                                            : isApproved
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-250 hover:bg-emerald-100'
                                            : 'bg-white text-slate-650 hover:bg-slate-100 border-slate-250'
                                        }`}
                                      >
                                        {isSent ? 'Sent' : isApproved ? 'Approved ✓' : 'Approve Draft'}
                                      </button>
                                      
                                      <button
                                        disabled={isSent}
                                        onClick={() => sendTouchNow(contact.id, touchId, touch.subject)}
                                        className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                          isSent
                                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-150 cursor-not-allowed'
                                            : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-3xs'
                                        }`}
                                      >
                                        {isSent ? 'Sent ✓' : (
                                          <>
                                            <Send className="h-3.5 w-3.5 text-indigo-200" />
                                            Send for Review
                                          </>
                                        )}
                                      </button>
                                    </div>
                                  </div>

                                  <div className="space-y-2.5">
                                    <div>
                                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Subject</div>
                                      <p className="bg-slate-50/50 p-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-900">{touch.subject}</p>
                                    </div>
                                    <div>
                                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Email Body</div>
                                      <p className="bg-slate-50/50 p-3.5 rounded-lg border border-slate-200 text-sm leading-relaxed text-slate-700 whitespace-pre-line font-sans">
                                        {touch.body}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-slate-405 font-medium text-sm">
                    No stakeholders matched your search query in this account.
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-slate-250 p-12 text-center text-slate-450 flex flex-col items-center justify-center gap-3">
            <ShieldAlert className="h-10 w-10 text-slate-350" />
            <p className="text-sm font-bold">No Target Accounts Matched Filter Selection</p>
            <button 
              onClick={() => {
                setActiveBUFilter('ALL');
                setSelectedAccountId('ALL');
              }}
              className="mt-2 text-xs font-semibold text-indigo-650 hover:text-indigo-700 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

    </main>
  );
};
