'use client';
// apps/admin/src/components/admin/sidebar.tsx

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { cn } from '@/lib/cn';
import {
  LayoutDashboard,
  FileText,
  LayoutTemplate,
  Layers,
  Briefcase,
  Building2,
  FolderKanban,
  Newspaper,
  Users,
  MessageSquareQuote,
  Handshake,
  HelpCircle,
  Cpu,
  Receipt,
  MapPin,
  Palette,
  Image as ImageIcon,
  Menu,
  Search,
  ArrowRightLeft,
  Mail,
  FileSpreadsheet,
  Inbox,
  UserCheck,
  Settings,
  ShieldCheck,
  History,
  Trash2,
  Globe2,
  Server,
  ChevronDown,
  X,
} from 'lucide-react';
import { useState } from 'react';

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  superAdminOnly?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Dashboard',
    items: [{ title: 'Overview', href: '/', icon: LayoutDashboard }],
  },
  {
    title: 'Content',
    items: [
      { title: 'Pages', href: '/pages', icon: FileText },
      { title: 'Page Templates', href: '/templates', icon: LayoutTemplate },
      { title: 'Saved Sections', href: '/sections', icon: Layers },
    ],
  },
  {
    title: 'Collections',
    items: [
      { title: 'Services', href: '/services', icon: Briefcase },
      { title: 'Industries', href: '/industries', icon: Building2 },
      { title: 'Projects', href: '/projects', icon: FolderKanban },
      { title: 'Blog Posts', href: '/posts', icon: Newspaper },
      { title: 'Team', href: '/team', icon: Users },
      { title: 'Testimonials', href: '/testimonials', icon: MessageSquareQuote },
      { title: 'Clients', href: '/clients', icon: Handshake },
      { title: 'FAQs', href: '/faqs', icon: HelpCircle },
      { title: 'Technologies', href: '/technologies', icon: Cpu },
      { title: 'Pricing Plans', href: '/pricing', icon: Receipt },
      { title: 'Locations', href: '/locations', icon: MapPin },
    ],
  },
  {
    title: 'Appearance',
    items: [
      { title: 'Themes', href: '/themes', icon: Palette },
      { title: 'Media Library', href: '/media', icon: ImageIcon },
      { title: 'Menus', href: '/menus', icon: Menu },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { title: 'SEO & GEO', href: '/seo', icon: Search },
      { title: 'Redirects', href: '/redirects', icon: ArrowRightLeft },
      { title: 'Newsletter', href: '/newsletter', icon: Mail },
    ],
  },
  {
    title: 'Leads & HR',
    items: [
      { title: 'Forms', href: '/forms', icon: FileSpreadsheet },
      { title: 'Submissions', href: '/submissions', icon: Inbox },
      { title: 'Job Openings', href: '/careers', icon: Briefcase },
      { title: 'Job Applications', href: '/applications', icon: UserCheck },
    ],
  },
  {
    title: 'Settings',
    items: [
      { title: 'Site Settings', href: '/settings', icon: Settings },
      { title: 'Users', href: '/users', icon: Users, superAdminOnly: true },
      { title: 'Roles & Perms', href: '/roles', icon: ShieldCheck, superAdminOnly: true },
      { title: 'Audit Log', href: '/audit', icon: History },
      { title: 'Trash', href: '/trash', icon: Trash2 },
    ],
  },
  {
    title: 'System',
    items: [
      { title: 'Sites & Domains', href: '/sites', icon: Globe2, superAdminOnly: true },
      { title: 'System Health', href: '/health', icon: Server, superAdminOnly: true },
    ],
  },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (groupTitle: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupTitle]: !prev[groupTitle],
    }));
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Brand header */}
        <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white text-base shadow-md shadow-blue-500/20">
              C
            </div>
            <div>
              <span className="font-bold text-white tracking-tight text-sm">CITC Sapphire</span>
              <span className="block text-[10px] text-slate-400 font-medium">Headless CMS</span>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation items scroll area */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {NAV_GROUPS.map((group) => {
            // Filter items user can access
            const visibleItems = group.items.filter(
              (item) => !item.superAdminOnly || user?.isSuperAdmin,
            );

            if (visibleItems.length === 0) return null;
            const isCollapsed = collapsedGroups[group.title];

            return (
              <div key={group.title} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.title)}
                  className="w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider hover:text-slate-200 transition-colors"
                >
                  <span>{group.title}</span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 transition-transform duration-200 text-slate-500',
                      isCollapsed && '-rotate-90',
                    )}
                  />
                </button>

                {!isCollapsed && (
                  <div className="space-y-0.5 mt-1">
                    {visibleItems.map((item) => {
                      const isActive =
                        item.href === '/'
                          ? pathname === '/'
                          : pathname.startsWith(item.href);
                      const Icon = item.icon;

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => {
                            if (window.innerWidth < 1024) onClose();
                          }}
                          className={cn(
                            'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors',
                            isActive
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-300 hover:bg-slate-800/80 hover:text-white',
                          )}
                        >
                          <Icon
                            className={cn(
                              'w-4 h-4 shrink-0',
                              isActive ? 'text-white' : 'text-slate-400',
                            )}
                          />
                          <span>{item.title}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* User preview footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="h-8 w-8 rounded-full bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center font-semibold text-xs shrink-0">
              {user?.name?.slice(0, 2).toUpperCase() || 'AD'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-medium text-white truncate">{user?.name}</p>
              <p className="text-[10px] text-slate-400 truncate">
                {user?.isSuperAdmin ? 'Super Administrator' : 'Staff Member'}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

