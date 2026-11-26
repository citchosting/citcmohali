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
  Layers3,
  Briefcase,
  Building2,
  FolderKanban,
  Newspaper,
  BookOpen,
  Tag,
  Users,
  MessageSquareQuote,
  Handshake,
  HelpCircle,
  Cpu,
  Receipt,
  MapPin,
  Trophy,
  Image as ImageIcon,
  Palette,
  PanelTop,
  PanelBottom,
  Menu,
  Sparkles,
  Code,
  Search,
  ArrowRightLeft,
  FileQuestion,
  Mail,
  FileSpreadsheet,
  Inbox,
  UserCheck,
  Settings,
  Phone,
  Boxes,
  Code2,
  MailCheck,
  ImagePlus,
  ShieldAlert,
  AlertOctagon,
  Link2,
  ShieldCheck,
  History,
  Trash2,
  ChevronDown,
  X,
  GraduationCap,
  Calendar,
  CalendarClock,
  Award,
  Star,
  Camera,
  UserPlus,
  ToggleRight,
  Store,
} from 'lucide-react';
import { useState } from 'react';

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [{ title: 'Overview', href: '/', icon: LayoutDashboard }],
  },
  {
    title: 'Centre Profile',
    items: [{ title: 'Centre Profile', href: '/centre-profile', icon: Store, permission: 'settings.read' }],
  },
  {
    title: 'Pages',
    items: [
      { title: 'All Pages', href: '/pages', icon: FileText, permission: 'pages.read' },
      { title: 'Page Templates', href: '/templates', icon: LayoutTemplate, permission: 'templates.read' },
      { title: 'Saved Sections', href: '/sections', icon: Layers, permission: 'pages.read' },
      { title: 'Detail Layouts', href: '/detail-layouts', icon: Layers3, permission: 'pages.read' },
    ],
  },
  {
    title: 'Collections',
    items: [
      // Academics
      { title: 'Subjects', href: '/subjects', icon: BookOpen, permission: 'services.read' },
      { title: 'Courses', href: '/courses', icon: GraduationCap, permission: 'services.read' },
      { title: 'Batches', href: '/batches', icon: CalendarClock, permission: 'services.read' },
      // People
      { title: 'Trainers & Team', href: '/team', icon: Users, permission: 'team.read' },
      // Proof
      { title: 'Placement Stats', href: '/placements', icon: Award, permission: 'services.read' },
      { title: 'Student Stories', href: '/student-stories', icon: UserPlus, permission: 'services.read' },
      { title: 'Hiring Partners', href: '/hiring-partners', icon: Handshake, permission: 'services.read' },
      { title: 'Reviews', href: '/reviews', icon: Star, permission: 'testimonials.read' },
      // Engage
      { title: 'Events & Workshops', href: '/events', icon: Calendar, permission: 'services.read' },
      { title: 'Gallery', href: '/gallery', icon: Camera, permission: 'media.read' },
      { title: 'Blog Posts', href: '/posts', icon: Newspaper, permission: 'posts.read' },
      { title: 'Blog Categories', href: '/categories', icon: BookOpen, permission: 'categories.read' },
      { title: 'Blog Tags', href: '/tags', icon: Tag, permission: 'tags.read' },
      { title: 'FAQs', href: '/faqs', icon: HelpCircle, permission: 'faqs.read' },
      // Business & Other
      { title: 'Digital Services', href: '/services', icon: Briefcase, permission: 'services.read' },
      { title: 'Business Testimonials', href: '/testimonials', icon: MessageSquareQuote, permission: 'testimonials.read' },
      { title: 'Locations', href: '/locations', icon: MapPin, permission: 'locations.read' },
      { title: 'Awards', href: '/awards', icon: Trophy, permission: 'awards.read' },
      { title: 'Media Library', href: '/media', icon: ImageIcon, permission: 'media.read' },
    ],
  },
  {
    title: 'Appearance',
    items: [
      { title: 'Themes', href: '/themes', icon: Palette, permission: 'themes.read' },
      { title: 'Header & Topbar', href: '/settings#header', icon: PanelTop, permission: 'settings.read' },
      { title: 'Footer', href: '/settings#footer', icon: PanelBottom, permission: 'settings.read' },
      { title: 'Menus', href: '/menus', icon: Menu, permission: 'menus.read' },
      { title: 'Floating & Popups', href: '/settings#floating', icon: Sparkles, permission: 'settings.read' },
      { title: 'Custom CSS', href: '/themes#custom-css', icon: Code, permission: 'themes.read' },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { title: 'SEO', href: '/seo', icon: Search, permission: 'seo.read' },
      { title: 'Redirects', href: '/redirects', icon: ArrowRightLeft, permission: 'redirects.read' },
      { title: '404 Log', href: '/redirects#not-found', icon: FileQuestion, permission: 'redirects.read' },
      { title: 'Newsletter Subscribers', href: '/newsletter', icon: Mail, permission: 'newsletter.read' },
    ],
  },
  {
    title: 'Leads',
    items: [
      { title: 'Counselling Leads', href: '/leads', icon: Inbox, permission: 'submissions.read' },
      { title: 'Forms', href: '/forms', icon: FileSpreadsheet, permission: 'forms.read' },
      { title: 'Submissions', href: '/submissions', icon: Inbox, permission: 'submissions.read' },
    ],
  },
  {
    title: 'HR',
    items: [
      { title: 'Jobs', href: '/careers', icon: Briefcase, permission: 'jobs.read' },
      { title: 'Applications', href: '/applications', icon: UserCheck, permission: 'applications.read' },
    ],
  },
  {
    title: 'Settings',
    items: [
      { title: 'General', href: '/settings', icon: Settings, permission: 'settings.read' },
      { title: 'Modules', href: '/settings/modules', icon: ToggleRight, permission: 'settings.read' },
      { title: 'Contact & Social', href: '/settings#contact', icon: Phone, permission: 'settings.read' },
      { title: 'Integrations', href: '/settings#integrations', icon: Boxes, permission: 'settings.read' },
      { title: 'Scripts', href: '/settings#scripts', icon: Code2, permission: 'scripts.read' },
      { title: 'Email / SMTP', href: '/settings#mail', icon: MailCheck, permission: 'settings.read' },
      { title: 'Media', href: '/settings#media', icon: ImagePlus, permission: 'settings.read' },
      { title: 'Cookie Consent', href: '/settings#cookie', icon: ShieldAlert, permission: 'settings.read' },
      { title: 'Maintenance Mode', href: '/settings#maintenance', icon: AlertOctagon, permission: 'settings.read' },
      { title: 'Permalinks', href: '/settings#permalinks', icon: Link2, permission: 'settings.read' },
      { title: 'Users', href: '/users', icon: Users, permission: 'users.read' },
      { title: 'Roles & Permissions', href: '/roles', icon: ShieldCheck, permission: 'roles.read' },
      { title: 'Activity Log', href: '/audit', icon: History, permission: 'audit.read' },
      { title: 'Trash', href: '/trash', icon: Trash2, permission: 'pages.delete' },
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
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const saved = localStorage.getItem('citc_admin_sidebar_collapsed');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleGroup = (groupTitle: string) => {
    setCollapsedGroups((prev) => {
      const updated = {
        ...prev,
        [groupTitle]: !prev[groupTitle],
      };
      try {
        localStorage.setItem('citc_admin_sidebar_collapsed', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
  };

  const hasPermission = (permission?: string) => {
    if (!permission) return true;
    if (!user) return false;
    if (user.roleName === 'Admin') return true;
    if (user.permissions?.includes('*')) return true;
    return user.permissions?.includes(permission);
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
              <span className="block text-[10px] text-slate-400 font-medium">Single-Site Admin</span>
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
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => hasPermission(item.permission));

            if (visibleItems.length === 0) return null;
            const isCollapsed = collapsedGroups[group.title];

            // If it's a single item top-level group like Overview or Centre Profile
            if (group.title === 'Overview' || group.title === 'Centre Profile') {
              const item = visibleItems[0];
              if (!item) return null;
              const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <div key={group.title}>
                  <Link
                    href={item.href}
                    onClick={() => {
                      if (window.innerWidth < 1024) onClose();
                    }}
                    className={cn(
                      'flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors',
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white',
                    )}
                  >
                    <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-white' : 'text-slate-400')} />
                    <span>{item.title}</span>
                  </Link>
                </div>
              );
            }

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
                          : item.href.includes('#')
                            ? pathname === item.href.split('#')[0]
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
                            'flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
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
                {user?.roleName || 'Administrator'}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
