'use client';
// apps/web/src/components/layout/header.tsx
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Menu as MenuIcon,
  X,
  ChevronDown,
  Sun,
  Moon,
  Search,
  ArrowRight,
} from 'lucide-react';
import { openCounselling } from './counselling-modal';

interface MenuItem {
  id: string;
  label: string;
  url: string;
  target?: '_self' | '_blank';
  badge?: string;
  children?: MenuItem[];
  isMega?: boolean;
  megaColumns?: Array<{
    title: string;
    items: Array<{
      label: string;
      url: string;
      description?: string;
      icon?: string;
    }>;
  }>;
}

interface HeaderProps {
  siteName: string;
  logoUrl?: string;
  menuItems?: MenuItem[];
  settings?: {
    variant?: 'classic' | 'centered' | 'split' | 'minimal';
    sticky?: boolean;
    transparent?: boolean;
    ctaText?: string;
    ctaUrl?: string;
    showDarkModeToggle?: boolean;
    showSearch?: boolean;
  };
  contact?: {
    phones?: string[];
    emails?: string[];
  };
}

export function Header({
  siteName,
  logoUrl,
  menuItems = [],
  settings,
  contact,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [activeMobileAccordion, setActiveMobileAccordion] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const variant = settings?.variant || 'classic';
  const isSticky = settings?.sticky !== false;
  const isTransparent = settings?.transparent === true && !isScrolled;

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Track scroll position for sticky header
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Sync dark mode state with HTML data-theme attribute
  useEffect(() => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    setIsDarkMode(isDark);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Handle ESC key to close open menus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Toggle Dark Mode
  const toggleDarkMode = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    const themeStr = next ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', themeStr);
    if (next) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    document.cookie = `theme=${themeStr}; path=/; max-age=31536000; SameSite=Lax`;
  };

  const rawCta = settings?.ctaText;
  const ctaText = rawCta && rawCta !== 'Get a Quote' ? rawCta : '';
  const ctaUrl = settings?.ctaUrl || '/contact';

  return (
    <>
      <header
      ref={headerRef}
      data-hydrated={hydrated ? 'true' : undefined}
      className={`w-full z-40 transition-all duration-200 ${
        isSticky ? 'sticky top-0' : 'relative'
      } ${
        isTransparent
          ? 'bg-transparent text-white'
          : 'bg-[var(--color-surface)]/95 backdrop-blur-md border-b border-[var(--color-border)] text-[var(--color-foreground)] shadow-xs'
      }`}
    >
      <div className="container-custom">
        <div
          className={`flex items-center justify-between ${
            isScrolled ? 'h-16' : 'h-18 sm:h-20'
          } transition-all duration-200`}
        >
          {/* Logo / Brand */}
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-base sm:text-xl tracking-tight text-inherit focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg p-1 min-w-0 shrink"
          >
            {logoUrl ? (
              <img src={logoUrl} alt={siteName} className="h-7 sm:h-9 w-auto shrink-0" />
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-sm sm:text-base shadow-sm shrink-0">
                  C
                </div>
                <span className="truncate max-w-[130px] sm:max-w-[200px] xl:max-w-xs">{siteName}</span>
              </div>
            )}
          </Link>

          {/* Desktop Navigation Menu (hidden on mobile/tablet <=1024px) */}
          {variant !== 'minimal' && (
            <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0" aria-label="Main Navigation">
              {menuItems.map((item) => {
                const hasChildren = (item.children && item.children.length > 0) || item.isMega;
                const isOpen = activeDropdown === item.id;

                return (
                  <div
                    key={item.id}
                    className="relative shrink-0"
                    onMouseEnter={() => hasChildren && setActiveDropdown(item.id)}
                    onMouseLeave={() => hasChildren && setActiveDropdown(null)}
                  >
                    {hasChildren ? (
                      <button
                        onClick={() => setActiveDropdown(isOpen ? null : item.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setActiveDropdown(item.id);
                          }
                        }}
                        aria-expanded={isOpen}
                        aria-haspopup="true"
                        className={`inline-flex items-center gap-1 px-2 xl:px-3 py-1.5 xl:py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          isOpen
                            ? 'text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-slate-800/60'
                            : 'hover:text-blue-600 dark:hover:text-blue-400'
                        }`}
                      >
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                        {item.badge && (
                          <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    ) : item.url === 'action:open-counselling' ? (
                      <button
                        type="button"
                        onClick={() => openCounselling({ source: 'header' })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg bg-[var(--color-primary)] text-white hover:opacity-95 transition-opacity"
                      >
                        <span>{item.label}</span>
                      </button>
                    ) : (
                      <Link
                        href={item.url}
                        target={item.target || '_self'}
                        className="inline-flex items-center gap-1 px-2 xl:px-3 py-1.5 xl:py-2 text-xs font-semibold rounded-lg hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        <span>{item.label}</span>
                        {item.badge && (
                          <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    )}

                    {/* Standard Dropdown Menu */}
                    {!item.isMega && hasChildren && isOpen && (
                      <div
                        ref={dropdownRef}
                        className="absolute left-0 top-full pt-1.5 w-56 z-50 animate-in fade-in slide-in-from-top-1 duration-150"
                      >
                        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-2 space-y-0.5">
                          {item.children?.map((child) => (
                            <Link
                              key={child.id}
                              href={child.url}
                              target={child.target || '_self'}
                              onClick={() => setActiveDropdown(null)}
                              className="flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-lg transition-colors"
                            >
                              <span>{child.label}</span>
                              {child.badge && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400 font-semibold">
                                  {child.badge}
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Mega Menu Dropdown */}
                    {item.isMega && isOpen && (
                      <div className="fixed left-0 right-0 top-full bg-white dark:bg-slate-900 shadow-2xl border-t border-b border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                        <div className="container-custom">
                          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-8">
                            {item.megaColumns?.map((col, idx) => (
                              <div key={idx} className="space-y-3">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                  {col.title}
                                </h4>
                                <ul className="space-y-2">
                                  {col.items.map((subItem, sIdx) => (
                                    <li key={sIdx}>
                                      <Link
                                        href={subItem.url}
                                        onClick={() => setActiveDropdown(null)}
                                        className="group block p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                                      >
                                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                          {subItem.label}
                                        </p>
                                        {subItem.description && (
                                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                                            {subItem.description}
                                          </p>
                                        )}
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}

                            {/* Featured Callout Card in Mega Menu */}
                            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-5 rounded-2xl flex flex-col justify-between shadow-lg">
                              <div>
                                <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-white/20 rounded-full tracking-wider">
                                  Featured
                                </span>
                                <h4 className="text-sm font-bold mt-2">
                                  Enterprise IT Transformation
                                </h4>
                                <p className="text-xs text-blue-100 mt-1 leading-relaxed">
                                  Scale your digital operations with CITC cloud architecture and custom software.
                                </p>
                              </div>
                              <Link
                                href="/services"
                                onClick={() => setActiveDropdown(null)}
                                className="inline-flex items-center gap-1.5 text-xs font-bold mt-4 text-white hover:underline"
                              >
                                <span>Explore Services</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          )}

          {/* Actions & Utilities (Right) */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Search Icon */}
            {settings?.showSearch !== false && (
              <Link
                href="/search"
                className="p-1.5 sm:p-2 text-inherit hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors cursor-pointer"
                aria-label="Search site"
              >
                <Search className="w-4 h-4" />
              </Link>
            )}

            {/* Dark Mode Toggle */}
            {settings?.showDarkModeToggle !== false && (
              <button
                onClick={toggleDarkMode}
                className="p-1.5 sm:p-2 text-inherit hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors cursor-pointer"
                aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            {/* Header CTA Button */}
            {ctaText && (
              <Link
                href={ctaUrl}
                className="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all btn shrink-0"
              >
                <span>{ctaText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 sm:p-2 text-inherit hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>
    </header>

      {/* Mobile Drawer (<=1024px) — rendered outside <header> so backdrop-blur does not trap fixed positioning */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          {/* Backdrop */}
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in"
          />

          {/* Off-canvas panel */}
          <div className="fixed inset-y-0 right-0 w-full max-w-sm bg-white dark:bg-slate-900 shadow-2xl p-6 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-250">
            <div>
              {/* Header inside drawer */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white">
                  {siteName}
                </span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-lg"
                  aria-label="Close navigation"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Accordion Menu items */}
              <nav className="mt-4 space-y-1">
                {menuItems.map((item) => {
                  const hasChildren = (item.children && item.children.length > 0) || item.isMega;
                  const isExpanded = activeMobileAccordion === item.id;

                  if (!hasChildren) {
                    if (item.url === 'action:open-counselling') {
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            openCounselling({ source: 'header-mobile' });
                          }}
                          className="w-full text-left block px-3 py-2.5 rounded-lg text-sm font-semibold text-blue-600 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          {item.label}
                        </button>
                      );
                    }
                    return (
                      <Link
                        key={item.id}
                        href={item.url}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        {item.label}
                      </Link>
                    );
                  }

                  return (
                    <div key={item.id} className="border-b border-slate-100 dark:border-slate-800/60 pb-1">
                      <button
                        onClick={() =>
                          setActiveMobileAccordion(isExpanded ? null : item.id)
                        }
                        className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      >
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isExpanded && (
                        <div className="pl-4 pr-2 py-1 space-y-1 animate-in fade-in slide-in-from-top-1">
                          {item.children?.map((child) => (
                            <Link
                              key={child.id}
                              href={child.url}
                              onClick={() => setMobileMenuOpen(false)}
                              className="block px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors"
                            >
                              {child.label}
                            </Link>
                          ))}
                          {item.megaColumns?.map((col, cIdx) => (
                            <div key={cIdx} className="pt-2">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block px-3">
                                {col.title}
                              </span>
                              {col.items.map((sub, sIdx) => (
                                <Link
                                  key={sIdx}
                                  href={sub.url}
                                  onClick={() => setMobileMenuOpen(false)}
                                  className="block px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:text-blue-600"
                                >
                                  {sub.label}
                                </Link>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            </div>

            {/* Mobile Footer & CTA */}
            <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openCounselling({ source: 'header-mobile' });
                }}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-600/20"
              >
                <span>{ctaText || 'Book Free Counselling'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {contact?.phones?.[0] && (
                <p className="text-center text-xs text-slate-500">
                  Call: <a href={`tel:${contact.phones[0]}`} className="text-blue-600 font-semibold">{contact.phones[0]}</a>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
