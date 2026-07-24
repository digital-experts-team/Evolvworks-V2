import dashboardData from '../evolvwork_dashboard_data.json';

export const getAcquisitionAccounts = (): any[] => {
  const stored = localStorage.getItem('evolvwork_acquisition_accounts');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error("Error reading acquisition accounts from localStorage:", e);
    }
  }
  return dashboardData.acquisition;
};

export const saveAcquisitionAccounts = (accounts: any[]) => {
  localStorage.setItem('evolvwork_acquisition_accounts', JSON.stringify(accounts));
};

export const createDemoAccount = (name: string, domain: string, industry: string) => {
  const id = `ACC-DEMO-${Date.now()}`;
  return {
    id,
    name,
    track: "Acquisition",
    engagementModel: "Standard Outbound Sequence",
    pipelineStage: "Signal Detected",
    profile: {
      industry: industry || "Technology & Services",
      founded: 2026,
      hq: "Remote / Global",
      employees: "10-50",
      marketData: "Private Entity",
      locations: "Primary Location",
      leadershipNotes: "Initial scan completed"
    },
    brief: `A newly identified target company specializing in ${industry}. Detected via recent GTM signals and queued for analyst review.`,
    supportingFacts: `Added to CRM workspace | Domain: ${domain}`,
    signals: {
      included: [
        {
          signal_id: `SIG-DEMO-1-${Date.now()}`,
          signal_type: "Rapid Growth / Scaling",
          signal_detail: `Domain registration and scaling signals detected for ${domain}.`,
          date_or_period: "Ongoing",
          why_it_matters: "Suggests near-term infrastructure scaling requirements.",
          signal_strength_score: 75,
          scored_by: "Gemini",
          source_link: domain
        }
      ],
      contextOnly: [],
      excluded: []
    },
    humanReview: {
      ai_candidate_signals_detected: 3,
      human_selected_signals: 1,
      excluded_count: 2,
      reviewer_role: "AI Agent - Auto Scan",
      review_date: new Date().toISOString().split('T')[0],
      narrowing_criteria: "Signals pending manual review validation."
    },
    useCaseMapping: [
      {
        priority: "Primary",
        lenovo_business_unit: "Infrastructure Solutions",
        service_offering: "Scale Out Dev Environment",
        signal_ids_referenced: "SIG-DEMO-1",
        rationale: "Automated scan recommendation for emerging scaling requirements."
      }
    ],
    contacts: [
      {
        contact_id: `CON-DEMO-1-${Date.now()}`,
        name: "Acquisition Lead",
        role_title: "Head of Infrastructure / Lead Engineer",
        email_dummy_demo_only: `admin@${domain}`,
        decision_authority: "High",
        mapped_business_unit: "Infrastructure Solutions"
      }
    ],
    sequence: [
      {
        touch_number: 1,
        day: 0,
        subject: `Scaling infrastructure for ${name}`,
        body: `Hi, we noticed scaling signals for ${name}. Let's chat about Lenovo infrastructure offerings.`,
        send_status: "Draft",
        opened: "N/A",
        responded: "N/A",
        tone_note: "Direct outbound reach based on scaling signals."
      }
    ],
    alert: {
      triggered: "YES",
      top_signal_score: 75,
      channel: "slack-channel-alert",
      user: "sales-leads-inbox"
    }
  };
};
