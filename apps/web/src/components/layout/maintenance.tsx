// apps/web/src/components/layout/maintenance.tsx
import { Hammer, Mail, Phone } from 'lucide-react';

interface MaintenanceProps {
  siteName: string;
  contact?: {
    phones?: string[];
    emails?: string[];
  };
}

export function MaintenanceView({ siteName, contact }: MaintenanceProps) {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6 text-center">
      <div className="max-w-md mx-auto space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-400 mx-auto flex items-center justify-center">
          <Hammer className="w-8 h-8 animate-bounce" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{siteName}</h1>
          <p className="text-sm text-slate-300 font-medium">Under Scheduled Maintenance</p>
          <p className="text-xs text-slate-400 leading-relaxed pt-2">
            We are currently upgrading our systems to serve you better. We will be back online shortly.
          </p>
        </div>

        {(contact?.emails?.[0] || contact?.phones?.[0]) && (
          <div className="p-4 bg-slate-800/80 rounded-xl border border-slate-700/60 text-xs text-slate-300 space-y-2 text-left">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              Urgent Contact
            </span>
            {contact?.phones?.[0] && (
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-blue-400" />
                <a href={`tel:${contact.phones[0]}`} className="hover:text-white">
                  {contact.phones[0]}
                </a>
              </div>
            )}
            {contact?.emails?.[0] && (
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-blue-400" />
                <a href={`mailto:${contact.emails[0]}`} className="hover:text-white">
                  {contact.emails[0]}
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

