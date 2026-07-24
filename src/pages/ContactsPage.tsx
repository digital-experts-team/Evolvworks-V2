import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Mail, Building2 } from 'lucide-react';
import { getAcquisitionAccounts } from '../utils/dataHelper';

export const ContactsPage = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<any[]>(getAcquisitionAccounts());

  useEffect(() => {
    const handleUpdate = () => {
      setAccounts(getAcquisitionAccounts());
    };
    window.addEventListener('accounts-updated', handleUpdate);
    return () => window.removeEventListener('accounts-updated', handleUpdate);
  }, []);

  // Flatten all contacts
  interface ContactRow {
    accountId: string;
    accountName: string;
    contactId: string;
    name: string;
    roleTitle: string;
    email: string;
    decisionAuthority: string;
    pitchUnit: string;
  }

  const allContacts: ContactRow[] = [];

  accounts.forEach((acc: any) => {
    acc.contacts.forEach((c: any) => {
      allContacts.push({
        accountId: acc.id,
        accountName: acc.name,
        contactId: c.contact_id,
        name: c.name,
        roleTitle: c.role_title,
        email: c.email_dummy_demo_only,
        decisionAuthority: c.decision_authority,
        pitchUnit: c.mapped_business_unit,
      });
    });
  });

  const getAuthorityBadge = (authority: string) => {
    switch (authority) {
      case 'High':
        return 'bg-red-50 text-danger-red border border-danger-red-bg';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border border-amber-100';
      default:
        return 'bg-gray-100 text-gray-500 border border-gray-200';
    }
  };

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-8" id="contacts-page-main">
      <div className="mb-6">
        <div className="flex items-center space-x-2 text-navy mb-1">
          <Users className="h-5 w-5 text-acq-blue" />
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">GTM Target Contacts</h1>
        </div>
        <p className="text-gray-500 text-xs">
          Flat directory of identified target decision makers mapped to their primary Lenovo business unit offerings.
        </p>
      </div>

      {/* Table grid */}
      <div className="bg-white rounded-lg border border-card-border shadow-2xs overflow-hidden" id="contacts-table-container">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-5 py-3 text-left font-bold text-navy uppercase tracking-wider">Contact</th>
                <th scope="col" className="px-5 py-3 text-left font-bold text-navy uppercase tracking-wider">Account</th>
                <th scope="col" className="px-5 py-3 text-left font-bold text-navy uppercase tracking-wider">Decision Authority</th>
                <th scope="col" className="px-5 py-3 text-left font-bold text-navy uppercase tracking-wider">Mapped BU</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {allContacts.map((c) => (
                <tr key={c.contactId} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex flex-col">
                      <span className="font-bold text-navy text-sm">{c.name}</span>
                      <span className="text-gray-500 text-[11px] mt-0.5">{c.roleTitle}</span>
                      <span className="text-gray-400 font-mono mt-1 flex items-center space-x-1">
                        <Mail className="h-3 w-3 inline text-gray-300" />
                        <span>{c.email}</span>
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => navigate(`/accounts/${c.accountId}`)}
                      className="flex items-center text-xs font-bold text-navy hover:text-acq-blue transition-colors"
                    >
                      <Building2 className="h-3.5 w-3.5 mr-1 text-gray-400" />
                      <span>{c.accountName}</span>
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded ${getAuthorityBadge(c.decisionAuthority)}`}>
                      {c.decisionAuthority} Authority
                    </span>
                  </td>
                  <td className="px-5 py-4 font-semibold text-gray-600">
                    {c.pitchUnit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
};
