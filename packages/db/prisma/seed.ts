// packages/db/prisma/seed.ts
// Idempotent database seed for CITC Sapphire.
// Can be safely re-run multiple times (upserts everywhere).

import { PrismaClient, ContentStatus } from '@prisma/client';
import argon2 from 'argon2';
import { loadConfig } from '@citc/config';

const config = loadConfig();
const prisma = new PrismaClient({
  datasourceUrl: config.DATABASE_URL,
});

async function main() {
  console.log('🌱 Starting database seed...');

  // -------------------------------------------------------------------------
  // 1. SYSTEM ROLES
  // -------------------------------------------------------------------------
  console.log('-> Seeding system roles...');

  const allResources = [
    'pages', 'templates', 'services', 'industries', 'projects', 'posts',
    'categories', 'tags', 'team', 'testimonials', 'clients', 'faqs',
    'technologies', 'pricing', 'locations', 'jobs', 'applications', 'menus',
    'media', 'forms', 'submissions', 'themes', 'settings', 'seo', 'redirects',
    'users', 'roles', 'sites', 'audit', 'newsletter', 'scripts',
  ];

  const actions = ['read', 'write', 'publish', 'delete'];

  const superAdminPermissions = allResources.flatMap((r) =>
    actions.map((a) => `${r}.${a}`),
  );

  const adminPermissions = allResources
    .filter((r) => !['sites', 'domains', 'scripts'].includes(r))
    .flatMap((r) => actions.map((a) => `${r}.${a}`));

  const editorResources = [
    'pages', 'templates', 'services', 'industries', 'projects', 'posts',
    'categories', 'tags', 'team', 'testimonials', 'clients', 'faqs',
    'technologies', 'pricing', 'locations', 'jobs', 'menus', 'media',
  ];
  const editorPermissions = editorResources.flatMap((r) =>
    ['read', 'write', 'publish'].map((a) => `${r}.${a}`),
  );

  const authorPermissions = [
    'posts.read', 'posts.write', 'media.read', 'media.write',
  ];

  const seoManagerPermissions = [
    ...allResources.map((r) => `${r}.read`),
    'seo.read', 'seo.write',
    'redirects.read', 'redirects.write', 'redirects.publish',
    'settings.seo.read', 'settings.seo.write',
  ];

  const hrPermissions = [
    'jobs.read', 'jobs.write', 'jobs.publish', 'jobs.delete',
    'applications.read', 'applications.write', 'applications.delete',
    'media.read', 'media.write',
  ];

  const roles = [
    { name: 'Super Admin', permissions: superAdminPermissions, isSystem: true },
    { name: 'Admin', permissions: adminPermissions, isSystem: true },
    { name: 'Editor', permissions: editorPermissions, isSystem: true },
    { name: 'Author', permissions: authorPermissions, isSystem: true },
    { name: 'SEO Manager', permissions: seoManagerPermissions, isSystem: true },
    { name: 'HR', permissions: hrPermissions, isSystem: true },
  ];

  const roleMap: Record<string, string> = {};
  for (const role of roles) {
    const record = await prisma.role.upsert({
      where: { name: role.name },
      update: { permissions: role.permissions, isSystem: true },
      create: { name: role.name, permissions: role.permissions, isSystem: true },
    });
    roleMap[role.name] = record.id;
  }

  // -------------------------------------------------------------------------
  // 2. USERS
  // -------------------------------------------------------------------------
  console.log('-> Seeding users...');

  const adminEmail = config.SEED_ADMIN_EMAIL || 'admin@citc.in';
  const adminPassword = config.SEED_ADMIN_PASSWORD || 'CitcAdmin@2026!';
  const adminPasswordHash = await argon2.hash(adminPassword, {
    type: argon2.argon2id,
  });

  const superAdminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      passwordHash: adminPasswordHash,
      isSuperAdmin: true,
      isActive: true,
    },
    create: {
      email: adminEmail,
      name: 'CITC Super Administrator',
      passwordHash: adminPasswordHash,
      isSuperAdmin: true,
      isActive: true,
      authorProfile: {
        bio: 'Lead System Administrator at CITC – The Hub of IT Pvt. Ltd.',
        title: 'Super Admin',
      },
    },
  });

  // Seed an Editor user for testing authorization & tenant boundaries
  const editorPasswordHash = await argon2.hash('CitcEditor@2026!', {
    type: argon2.argon2id,
  });
  const editorUser = await prisma.user.upsert({
    where: { email: 'editor@citc.in' },
    update: { passwordHash: editorPasswordHash, isSuperAdmin: false, isActive: true },
    create: {
      email: 'editor@citc.in',
      name: 'CITC Editor',
      passwordHash: editorPasswordHash,
      isSuperAdmin: false,
      isActive: true,
      authorProfile: {
        bio: 'Content Editor at CITC',
        title: 'Editor',
      },
    },
  });

  // -------------------------------------------------------------------------
  // 3. THEME PRESETS (6 global presets)
  // -------------------------------------------------------------------------
  console.log('-> Seeding 6 theme presets...');

  const baseTypography = {
    headingFont: { family: 'Plus Jakarta Sans', weights: [600, 700, 800], source: 'google' },
    bodyFont: { family: 'Inter', weights: [400, 500, 600], source: 'google' },
    baseSize: 16,
    scaleRatio: 1.25,
    headingWeight: 700,
    headingLetterSpacing: '-0.02em',
    bodyLineHeight: 1.7,
  };

  const presets = [
    {
      name: 'Sapphire Corporate',
      slug: 'sapphire-corporate',
      isPreset: true,
      tokens: {
        colors: {
          light: {
            primary: '#0F52BA',
            primaryForeground: '#FFFFFF',
            secondary: '#00A8E8',
            secondaryForeground: '#FFFFFF',
            accent: '#00C2CB',
            accentForeground: '#002B36',
            background: '#FFFFFF',
            surface: '#F8FAFC',
            surfaceAlt: '#F1F5F9',
            foreground: '#0F172A',
            muted: '#64748B',
            mutedForeground: '#94A3B8',
            border: '#E2E8F0',
            success: '#10B981',
            warning: '#F59E0B',
            danger: '#EF4444',
            info: '#3B82F6',
            heroOverlay: 'rgba(15, 23, 42, 0.75)',
            gradientFrom: '#0F52BA',
            gradientVia: '#0077B6',
            gradientTo: '#00A8E8',
          },
          dark: {
            primary: '#38BDF8',
            primaryForeground: '#0F172A',
            secondary: '#0284C7',
            secondaryForeground: '#FFFFFF',
            accent: '#38BDF8',
            accentForeground: '#0F172A',
            background: '#0B0F19',
            surface: '#111827',
            surfaceAlt: '#1F2937',
            foreground: '#F9FAFB',
            muted: '#9CA3AF',
            mutedForeground: '#6B7280',
            border: '#1F2937',
            success: '#34D399',
            warning: '#FBBF24',
            danger: '#F87171',
            info: '#60A5FA',
            heroOverlay: 'rgba(11, 15, 25, 0.85)',
            gradientFrom: '#0284C7',
            gradientVia: '#0F52BA',
            gradientTo: '#1E1B4B',
          },
        },
        mode: 'auto',
        typography: baseTypography,
        radius: { sm: '4px', md: '8px', lg: '12px', xl: '16px', full: '9999px' },
        shadow: 'soft',
        buttons: { style: 'solid', shape: 'rounded', uppercase: false },
        layout: { containerMax: '1280px', containerWide: '1536px', sectionSpacing: 'normal', headerHeight: '72px' },
        effects: { animations: 'subtle', glass: true, gradientBlobs: true, gridPattern: true },
        cards: { style: 'bordered' },
        images: { radius: 'md', hoverZoom: true },
      },
    },
    {
      name: 'Dark Tech',
      slug: 'dark-tech',
      isPreset: true,
      tokens: {
        colors: {
          light: {
            primary: '#7C3AED',
            primaryForeground: '#FFFFFF',
            secondary: '#06B6D4',
            secondaryForeground: '#FFFFFF',
            accent: '#10B981',
            accentForeground: '#FFFFFF',
            background: '#F8FAFC',
            surface: '#FFFFFF',
            surfaceAlt: '#F1F5F9',
            foreground: '#0F172A',
            muted: '#64748B',
            mutedForeground: '#94A3B8',
            border: '#E2E8F0',
            success: '#10B981',
            warning: '#F59E0B',
            danger: '#EF4444',
            info: '#3B82F6',
            heroOverlay: 'rgba(15, 23, 42, 0.85)',
            gradientFrom: '#7C3AED',
            gradientVia: '#4F46E5',
            gradientTo: '#06B6D4',
          },
          dark: {
            primary: '#A855F7',
            primaryForeground: '#0A0A0A',
            secondary: '#06B6D4',
            secondaryForeground: '#0A0A0A',
            accent: '#22C55E',
            accentForeground: '#0A0A0A',
            background: '#090D16',
            surface: '#0F172A',
            surfaceAlt: '#1E293B',
            foreground: '#F8FAFC',
            muted: '#94A3B8',
            mutedForeground: '#64748B',
            border: '#1E293B',
            success: '#22C55E',
            warning: '#F59E0B',
            danger: '#EF4444',
            info: '#38BDF8',
            heroOverlay: 'rgba(9, 13, 22, 0.9)',
            gradientFrom: '#A855F7',
            gradientVia: '#6366F1',
            gradientTo: '#06B6D4',
          },
        },
        mode: 'dark-only',
        typography: {
          ...baseTypography,
          headingFont: { family: 'Space Grotesk', weights: [600, 700], source: 'google' },
        },
        radius: { sm: '2px', md: '6px', lg: '10px', xl: '14px', full: '9999px' },
        shadow: 'strong',
        buttons: { style: 'gradient', shape: 'rounded', uppercase: false },
        layout: { containerMax: '1280px', containerWide: '1536px', sectionSpacing: 'normal', headerHeight: '72px' },
        effects: { animations: 'rich', glass: true, gradientBlobs: true, gridPattern: true },
        cards: { style: 'glass' },
        images: { radius: 'md', hoverZoom: true },
      },
    },
    {
      name: 'Minimal Light',
      slug: 'minimal-light',
      isPreset: true,
      tokens: {
        colors: {
          light: {
            primary: '#18181B',
            primaryForeground: '#FFFFFF',
            secondary: '#71717A',
            secondaryForeground: '#FFFFFF',
            accent: '#2563EB',
            accentForeground: '#FFFFFF',
            background: '#FFFFFF',
            surface: '#FAFAFA',
            surfaceAlt: '#F4F4F5',
            foreground: '#18181B',
            muted: '#71717A',
            mutedForeground: '#A1A1AA',
            border: '#E4E4E7',
            success: '#16A34A',
            warning: '#D97706',
            danger: '#DC2626',
            info: '#2563EB',
            heroOverlay: 'rgba(24, 24, 27, 0.6)',
            gradientFrom: '#18181B',
            gradientVia: '#27272A',
            gradientTo: '#3F3F46',
          },
          dark: {
            primary: '#FAFAFA',
            primaryForeground: '#18181B',
            secondary: '#A1A1AA',
            secondaryForeground: '#18181B',
            accent: '#60A5FA',
            accentForeground: '#18181B',
            background: '#09090B',
            surface: '#18181B',
            surfaceAlt: '#27272A',
            foreground: '#FAFAFA',
            muted: '#A1A1AA',
            mutedForeground: '#71717A',
            border: '#27272A',
            success: '#22C55E',
            warning: '#F59E0B',
            danger: '#EF4444',
            info: '#60A5FA',
            heroOverlay: 'rgba(9, 9, 11, 0.8)',
            gradientFrom: '#FAFAFA',
            gradientVia: '#E4E4E7',
            gradientTo: '#D4D4D8',
          },
        },
        mode: 'light-only',
        typography: {
          ...baseTypography,
          headingFont: { family: 'DM Sans', weights: [500, 700], source: 'google' },
          bodyFont: { family: 'DM Sans', weights: [400, 500], source: 'google' },
        },
        radius: { sm: '2px', md: '4px', lg: '6px', xl: '8px', full: '9999px' },
        shadow: 'none',
        buttons: { style: 'outline', shape: 'square', uppercase: false },
        layout: { containerMax: '1200px', containerWide: '1440px', sectionSpacing: 'relaxed', headerHeight: '68px' },
        effects: { animations: 'none', glass: false, gradientBlobs: false, gridPattern: false },
        cards: { style: 'bordered' },
        images: { radius: 'sm', hoverZoom: false },
      },
    },
    {
      name: 'Gradient Modern',
      slug: 'gradient-modern',
      isPreset: true,
      tokens: {
        colors: {
          light: {
            primary: '#6366F1',
            primaryForeground: '#FFFFFF',
            secondary: '#EC4899',
            secondaryForeground: '#FFFFFF',
            accent: '#8B5CF6',
            accentForeground: '#FFFFFF',
            background: '#FFFFFF',
            surface: '#F8FAFC',
            surfaceAlt: '#F1F5F9',
            foreground: '#0F172A',
            muted: '#64748B',
            mutedForeground: '#94A3B8',
            border: '#E2E8F0',
            success: '#10B981',
            warning: '#F59E0B',
            danger: '#EF4444',
            info: '#3B82F6',
            heroOverlay: 'rgba(15, 23, 42, 0.75)',
            gradientFrom: '#6366F1',
            gradientVia: '#8B5CF6',
            gradientTo: '#EC4899',
          },
          dark: {
            primary: '#818CF8',
            primaryForeground: '#0F172A',
            secondary: '#F472B6',
            secondaryForeground: '#0F172A',
            accent: '#A78BFA',
            accentForeground: '#0F172A',
            background: '#0B0F19',
            surface: '#111827',
            surfaceAlt: '#1F2937',
            foreground: '#F9FAFB',
            muted: '#9CA3AF',
            mutedForeground: '#6B7280',
            border: '#1F2937',
            success: '#34D399',
            warning: '#FBBF24',
            danger: '#F87171',
            info: '#60A5FA',
            heroOverlay: 'rgba(11, 15, 25, 0.85)',
            gradientFrom: '#818CF8',
            gradientVia: '#A78BFA',
            gradientTo: '#F472B6',
          },
        },
        mode: 'auto',
        typography: {
          ...baseTypography,
          headingFont: { family: 'Manrope', weights: [600, 700, 800], source: 'google' },
          bodyFont: { family: 'Manrope', weights: [400, 500, 600], source: 'google' },
        },
        radius: { sm: '8px', md: '14px', lg: '20px', xl: '28px', full: '9999px' },
        shadow: 'soft',
        buttons: { style: 'pill', shape: 'pill', uppercase: false },
        layout: { containerMax: '1280px', containerWide: '1536px', sectionSpacing: 'normal', headerHeight: '76px' },
        effects: { animations: 'rich', glass: true, gradientBlobs: true, gridPattern: true },
        cards: { style: 'elevated' },
        images: { radius: 'lg', hoverZoom: true },
      },
    },
    {
      name: 'Enterprise Navy',
      slug: 'enterprise-navy',
      isPreset: true,
      tokens: {
        colors: {
          light: {
            primary: '#1E293B',
            primaryForeground: '#FFFFFF',
            secondary: '#D97706',
            secondaryForeground: '#FFFFFF',
            accent: '#0284C7',
            accentForeground: '#FFFFFF',
            background: '#FFFFFF',
            surface: '#F8FAFC',
            surfaceAlt: '#F1F5F9',
            foreground: '#0F172A',
            muted: '#475569',
            mutedForeground: '#94A3B8',
            border: '#CBD5E1',
            success: '#059669',
            warning: '#D97706',
            danger: '#DC2626',
            info: '#0284C7',
            heroOverlay: 'rgba(15, 23, 42, 0.8)',
            gradientFrom: '#1E293B',
            gradientVia: '#334155',
            gradientTo: '#475569',
          },
          dark: {
            primary: '#94A3B8',
            primaryForeground: '#0F172A',
            secondary: '#F59E0B',
            secondaryForeground: '#0F172A',
            accent: '#38BDF8',
            accentForeground: '#0F172A',
            background: '#0B0F19',
            surface: '#151E2E',
            surfaceAlt: '#1E293B',
            foreground: '#F8FAFC',
            muted: '#94A3B8',
            mutedForeground: '#64748B',
            border: '#334155',
            success: '#10B981',
            warning: '#F59E0B',
            danger: '#EF4444',
            info: '#38BDF8',
            heroOverlay: 'rgba(11, 15, 25, 0.9)',
            gradientFrom: '#1E293B',
            gradientVia: '#151E2E',
            gradientTo: '#0B0F19',
          },
        },
        mode: 'auto',
        typography: {
          ...baseTypography,
          headingFont: { family: 'Fraunces', weights: [600, 700], source: 'google' },
          bodyFont: { family: 'Inter', weights: [400, 500], source: 'google' },
        },
        radius: { sm: '2px', md: '4px', lg: '8px', xl: '12px', full: '9999px' },
        shadow: 'medium',
        buttons: { style: 'solid', shape: 'square', uppercase: true },
        layout: { containerMax: '1240px', containerWide: '1480px', sectionSpacing: 'compact', headerHeight: '70px' },
        effects: { animations: 'subtle', glass: false, gradientBlobs: false, gridPattern: false },
        cards: { style: 'bordered' },
        images: { radius: 'sm', hoverZoom: true },
      },
    },
    {
      name: 'Fresh Green',
      slug: 'fresh-green',
      isPreset: true,
      tokens: {
        colors: {
          light: {
            primary: '#059669',
            primaryForeground: '#FFFFFF',
            secondary: '#0D9488',
            secondaryForeground: '#FFFFFF',
            accent: '#10B981',
            accentForeground: '#FFFFFF',
            background: '#FFFFFF',
            surface: '#F0FDF4',
            surfaceAlt: '#DCFCE7',
            foreground: '#064E3B',
            muted: '#4B5563',
            mutedForeground: '#9CA3AF',
            border: '#D1FAE5',
            success: '#059669',
            warning: '#F59E0B',
            danger: '#EF4444',
            info: '#0284C7',
            heroOverlay: 'rgba(6, 78, 59, 0.75)',
            gradientFrom: '#059669',
            gradientVia: '#0D9488',
            gradientTo: '#10B981',
          },
          dark: {
            primary: '#34D399',
            primaryForeground: '#064E3B',
            secondary: '#2DD4BF',
            secondaryForeground: '#064E3B',
            accent: '#6EE7B7',
            accentForeground: '#064E3B',
            background: '#041F16',
            surface: '#063B2B',
            surfaceAlt: '#0A4D3A',
            foreground: '#ECFDF5',
            muted: '#9CA3AF',
            mutedForeground: '#6B7280',
            border: '#0F5F47',
            success: '#34D399',
            warning: '#FBBF24',
            danger: '#F87171',
            info: '#38BDF8',
            heroOverlay: 'rgba(4, 31, 22, 0.85)',
            gradientFrom: '#059669',
            gradientVia: '#0D9488',
            gradientTo: '#041F16',
          },
        },
        mode: 'auto',
        typography: {
          ...baseTypography,
          headingFont: { family: 'Outfit', weights: [600, 700], source: 'google' },
          bodyFont: { family: 'Outfit', weights: [400, 500], source: 'google' },
        },
        radius: { sm: '6px', md: '12px', lg: '18px', xl: '24px', full: '9999px' },
        shadow: 'soft',
        buttons: { style: 'soft', shape: 'rounded', uppercase: false },
        layout: { containerMax: '1280px', containerWide: '1536px', sectionSpacing: 'relaxed', headerHeight: '74px' },
        effects: { animations: 'subtle', glass: true, gradientBlobs: true, gridPattern: false },
        cards: { style: 'elevated' },
        images: { radius: 'md', hoverZoom: true },
      },
    },
  ];

  const presetMap: Record<string, string> = {};
  for (const preset of presets) {
    const existing = await prisma.theme.findFirst({
      where: { slug: preset.slug, siteId: null },
    });
    if (existing) {
      presetMap[preset.slug] = existing.id;
    } else {
      const created = await prisma.theme.create({
        data: {
          name: preset.name,
          slug: preset.slug,
          isPreset: true,
          siteId: null,
          tokens: preset.tokens,
        },
      });
      presetMap[preset.slug] = created.id;
    }
  }

  // -------------------------------------------------------------------------
  // 4. SITES AND DOMAINS
  // -------------------------------------------------------------------------
  console.log('-> Seeding sites and domains...');

  const sapphirePresetId = presetMap['sapphire-corporate']!;
  const darkTechPresetId = presetMap['dark-tech']!;

  // Site 1: CITC Main
  const siteMain = await prisma.site.upsert({
    where: { key: 'citc-main' },
    update: {
      name: 'CITC – The Hub of IT',
      activeThemeId: sapphirePresetId,
    },
    create: {
      key: 'citc-main',
      name: 'CITC – The Hub of IT',
      defaultLocale: 'en',
      locales: ['en'],
      activeThemeId: sapphirePresetId,
      maintenance: false,
    },
  });

  // Assign memberships for Site 1
  await prisma.siteMembership.upsert({
    where: { userId_siteId: { userId: superAdminUser.id, siteId: siteMain.id } },
    update: { roleId: roleMap['Super Admin']! },
    create: { userId: superAdminUser.id, siteId: siteMain.id, roleId: roleMap['Super Admin']! },
  });
  await prisma.siteMembership.upsert({
    where: { userId_siteId: { userId: editorUser.id, siteId: siteMain.id } },
    update: { roleId: roleMap['Editor']! },
    create: { userId: editorUser.id, siteId: siteMain.id, roleId: roleMap['Editor']! },
  });

  // Domains for Site 1
  await prisma.domain.upsert({
    where: { host: 'localhost' },
    update: { siteId: siteMain.id, isPrimary: true, verified: true },
    create: { host: 'localhost', siteId: siteMain.id, isPrimary: true, verified: true },
  });
  await prisma.domain.upsert({
    where: { host: 'site1.localhost' },
    update: { siteId: siteMain.id, isPrimary: false, redirectToPrimary: false, verified: true },
    create: { host: 'site1.localhost', siteId: siteMain.id, isPrimary: false, redirectToPrimary: false, verified: true },
  });

  // Settings for Site 1
  await prisma.siteSetting.upsert({
    where: { siteId: siteMain.id },
    update: {},
    create: {
      siteId: siteMain.id,
      general: {
        name: 'CITC – The Hub of IT Pvt. Ltd.',
        tagline: 'Transforming Ideas into Scalable Digital Solutions',
        logoLight: null,
        logoDark: null,
        favicon: null,
        ogDefault: null,
      },
      contact: {
        phones: ['+91 98765 43210', '+91 79 1234 5678'],
        emails: ['info@citc.in', 'sales@citc.in'],
        whatsapp: '+919876543210',
        hours: { weekdays: '9:00 AM – 7:00 PM IST', saturday: '10:00 AM – 4:00 PM IST', sunday: 'Closed' },
      },
      social: [
        { platform: 'linkedin', url: 'https://www.linkedin.com/company/citc' },
        { platform: 'twitter', url: 'https://twitter.com/citc_it' },
        { platform: 'github', url: 'https://github.com/citc' },
      ],
      header: {
        variant: 'classic',
        sticky: true,
        transparentOnHero: false,
        showTopbar: true,
        cta: { label: 'Get a Quote', url: '/quote' },
      },
      footer: {
        variant: 'columns-4',
        copyright: '© {year} CITC – The Hub of IT Pvt. Ltd. All rights reserved.',
        newsletter: { enabled: true, title: 'Subscribe to our newsletter' },
      },
      floating: {
        whatsapp: { enabled: true, prefilledText: 'Hello CITC team, I would like to inquire about your services.' },
        backToTop: true,
      },
      integrations: {
        ga4: '',
        gtm: '',
        recaptchaSiteKey: '',
      },
      scripts: {
        headHtml: '',
        bodyStartHtml: '',
        bodyEndHtml: '',
      },
      seo: {
        titleTemplate: '%s | CITC – The Hub of IT',
        defaultDescription: 'CITC is a premier IT services, software development and consulting company delivering high-performance web, mobile, cloud and AI solutions.',
        robotsTxt: 'User-agent: *\nAllow: /\nDisallow: /api\nDisallow: /search?\n',
        aiCrawlers: { gptBot: true, claudeBot: true, perplexityBot: true },
      },
      mail: {
        fromName: 'CITC Sapphire',
        fromEmail: 'noreply@citc.in',
      },
      media: {
        qualityMode: 'visually-lossless',
        maxDimension: 2560,
        keepOriginal: true,
      },
      cookie: {
        enabled: true,
        message: 'We use essential cookies to ensure our website functions properly.',
      },
    },
  });

  // Site 2: CITC Demo 2 (different theme)
  const siteDemo2 = await prisma.site.upsert({
    where: { key: 'citc-demo2' },
    update: {
      name: 'CITC Next-Gen Tech',
      activeThemeId: darkTechPresetId,
    },
    create: {
      key: 'citc-demo2',
      name: 'CITC Next-Gen Tech',
      defaultLocale: 'en',
      locales: ['en'],
      activeThemeId: darkTechPresetId,
      maintenance: false,
    },
  });

  // Assign super admin to Site 2
  await prisma.siteMembership.upsert({
    where: { userId_siteId: { userId: superAdminUser.id, siteId: siteDemo2.id } },
    update: { roleId: roleMap['Super Admin']! },
    create: { userId: superAdminUser.id, siteId: siteDemo2.id, roleId: roleMap['Super Admin']! },
  });

  // Domain for Site 2
  await prisma.domain.upsert({
    where: { host: 'site2.localhost' },
    update: { siteId: siteDemo2.id, isPrimary: true, verified: true },
    create: { host: 'site2.localhost', siteId: siteDemo2.id, isPrimary: true, verified: true },
  });

  // Settings for Site 2
  await prisma.siteSetting.upsert({
    where: { siteId: siteDemo2.id },
    update: {},
    create: {
      siteId: siteDemo2.id,
      general: {
        name: 'CITC Next-Gen Tech',
        tagline: 'AI-First Engineering and Cloud Acceleration',
      },
      contact: {
        phones: ['+91 98765 00000'],
        emails: ['nextgen@citc.in'],
      },
      social: [],
      header: { variant: 'centered', sticky: true },
      footer: { variant: 'centered', copyright: '© {year} CITC Next-Gen Tech.' },
      floating: { backToTop: true },
      integrations: {},
      scripts: {},
      seo: {
        titleTemplate: '%s | CITC Next-Gen',
        defaultDescription: 'Next-generation software engineering, generative AI and microservices architecture.',
      },
      mail: { fromName: 'CITC Next-Gen', fromEmail: 'nextgen@citc.in' },
      media: { qualityMode: 'visually-lossless', maxDimension: 2560 },
      cookie: { enabled: true },
    },
  });

  // -------------------------------------------------------------------------
  // 5. NAVIGATION MENUS (Site 1)
  // -------------------------------------------------------------------------
  console.log('-> Seeding navigation menus...');

  await prisma.menu.upsert({
    where: { siteId_key: { siteId: siteMain.id, key: 'header' } },
    update: {},
    create: {
      siteId: siteMain.id,
      key: 'header',
      name: 'Main Navigation',
      items: [
        { id: 'm1', label: 'Home', type: 'page', url: '/' },
        { id: 'm2', label: 'Services', type: 'page', url: '/services' },
        { id: 'm3', label: 'Industries', type: 'page', url: '/industries' },
        { id: 'm4', label: 'Portfolio', type: 'page', url: '/portfolio' },
        { id: 'm5', label: 'About', type: 'page', url: '/about' },
        { id: 'm6', label: 'Blog', type: 'page', url: '/blog' },
        { id: 'm7', label: 'Careers', type: 'page', url: '/careers' },
        { id: 'm8', label: 'Contact', type: 'page', url: '/contact' },
      ],
    },
  });

  await prisma.menu.upsert({
    where: { siteId_key: { siteId: siteMain.id, key: 'footer' } },
    update: {},
    create: {
      siteId: siteMain.id,
      key: 'footer',
      name: 'Footer Links',
      items: [
        { id: 'f1', label: 'Privacy Policy', type: 'page', url: '/privacy' },
        { id: 'f2', label: 'Terms of Service', type: 'page', url: '/terms' },
        { id: 'f3', label: 'Cookie Policy', type: 'page', url: '/cookies' },
      ],
    },
  });

  // -------------------------------------------------------------------------
  // 6. INITIAL PAGES (Site 1 & Site 2)
  // -------------------------------------------------------------------------
  console.log('-> Seeding initial pages...');

  // Home Page (Site 1)
  await prisma.page.upsert({
    where: { siteId_slug_locale: { siteId: siteMain.id, slug: '', locale: 'en' } },
    update: { status: ContentStatus.PUBLISHED },
    create: {
      siteId: siteMain.id,
      locale: 'en',
      title: 'Home',
      slug: '',
      isHomepage: true,
      template: 'default',
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date(),
      sections: [
        {
          id: 'sec-hero-1',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'CITC – THE HUB OF IT',
            title: 'Engineering Scalable Software & Cloud Solutions',
            subtitle: 'We empower ambitious enterprises and startups with custom software development, cloud modernization, and strategic IT leadership.',
            ctaPrimary: { label: 'Explore Services', url: '/services' },
            ctaSecondary: { label: 'Get in Touch', url: '/contact' },
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'lg',
            paddingBottom: 'lg',
            background: { type: 'gradient' },
          },
        },
      ],
      seo: {
        metaTitle: 'CITC – The Hub of IT | Premier IT Services & Consulting',
        metaDescription: 'CITC delivers end-to-end digital transformation, custom software engineering, cloud infrastructure, and AI/ML solutions.',
      },
    },
  });

  // Home Page (Site 2)
  await prisma.page.upsert({
    where: { siteId_slug_locale: { siteId: siteDemo2.id, slug: '', locale: 'en' } },
    update: { status: ContentStatus.PUBLISHED },
    create: {
      siteId: siteDemo2.id,
      locale: 'en',
      title: 'Next-Gen IT',
      slug: '',
      isHomepage: true,
      template: 'default',
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date(),
      sections: [
        {
          id: 'sec-hero-demo2',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'NEXT-GENERATION IT',
            title: 'High Velocity AI & Cloud Native Solutions',
            subtitle: 'Accelerating enterprise software with automated pipelines, resilient cloud architecture, and modern developer ergonomics.',
            ctaPrimary: { label: 'Start Project', url: '/contact' },
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'xl',
            paddingBottom: 'xl',
            background: { type: 'color', colorToken: 'surface' },
          },
        },
      ],
      seo: {
        metaTitle: 'CITC Next-Gen Tech | Modern Engineering',
        metaDescription: 'AI-First software and cloud computing for modern enterprise workloads.',
      },
    },
  });

  // Minimal Services for Site 1
  const initialServices = [
    {
      title: 'Custom Web & Software Development',
      slug: 'custom-web-software-development',
      excerpt: 'Bespoke web applications built with Next.js, Node.js, and high-performance cloud backends.',
    },
    {
      title: 'Cloud Infrastructure & DevOps',
      slug: 'cloud-infrastructure-devops',
      excerpt: 'Scalable AWS, Azure, and GCP architectures with automated CI/CD and Kubernetes orchestration.',
    },
    {
      title: 'Mobile App Engineering',
      slug: 'mobile-app-engineering',
      excerpt: 'Cross-platform iOS and Android apps crafted with React Native and native performance standards.',
    },
    {
      title: 'Enterprise Cybersecurity & Compliance',
      slug: 'enterprise-cybersecurity-compliance',
      excerpt: 'Robust security audits, penetration testing, and zero-trust infrastructure protection.',
    },
  ];

  for (const s of initialServices) {
    await prisma.service.upsert({
      where: { siteId_slug_locale: { siteId: siteMain.id, slug: s.slug, locale: 'en' } },
      update: {},
      create: {
        siteId: siteMain.id,
        locale: 'en',
        title: s.title,
        slug: s.slug,
        excerpt: s.excerpt,
        body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: s.excerpt }] }] },
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    });
  }

  // -------------------------------------------------------------------------
  // Forms Seed
  // -------------------------------------------------------------------------
  const defaultForms = [
    {
      key: 'contact',
      name: 'Contact CITC',
      fields: [
        { name: 'name', label: 'Full Name', type: 'text', placeholder: 'e.g. Rahul Sharma', required: true, width: 'half' },
        { name: 'email', label: 'Work Email', type: 'email', placeholder: 'rahul@company.com', required: true, width: 'half' },
        { name: 'phone', label: 'Phone Number', type: 'phone', placeholder: '+91 98765 43210', required: false, width: 'half' },
        { name: 'company', label: 'Company / Organization', type: 'text', placeholder: 'Enterprise Ltd.', required: false, width: 'half' },
        {
          name: 'service',
          label: 'Area of Interest',
          type: 'select',
          required: true,
          width: 'full',
          options: [
            { label: 'Web & Cloud Engineering', value: 'web-cloud' },
            { label: 'Custom Enterprise Software', value: 'enterprise-software' },
            { label: 'DevOps & SRE Consulting', value: 'devops-sre' },
            { label: 'AI & Data Platform', value: 'ai-data' },
            { label: 'Cybersecurity & Compliance', value: 'cybersecurity' },
          ],
        },
        { name: 'message', label: 'Project Overview / Message', type: 'textarea', placeholder: 'Tell us about your requirements...', required: true, width: 'full' },
        { name: 'consent', label: 'I agree to the privacy policy and consent to CITC contacting me.', type: 'consent', required: true, width: 'full' },
      ],
      settings: {
        recipients: ['sales@citc.in', 'contact@citc.in'],
        subject: 'New Contact Inquiry: {{name}}',
        autoReply: {
          enabled: true,
          subject: 'Thank you for contacting CITC',
          body: 'Hi {{name}},\n\nThank you for reaching out to CITC. Our solutions engineering team has received your inquiry and will respond within 24 hours.',
        },
        successMessage: 'Thank you for reaching out. A specialist from our team will get in touch shortly.',
        storeSubmissions: true,
      },
    },
    {
      key: 'quote',
      name: 'Get a Project Quote',
      fields: [
        {
          name: 'services',
          label: 'Required Services',
          type: 'checkbox-group',
          required: true,
          width: 'full',
          options: [
            { label: 'Custom Web Platform', value: 'web' },
            { label: 'Mobile Application (iOS/Android)', value: 'mobile' },
            { label: 'Cloud Infrastructure / Migration', value: 'cloud' },
            { label: 'AI/ML Solutions', value: 'ai' },
            { label: 'Full Product Engineering', value: 'full-cycle' },
          ],
        },
        {
          name: 'budget',
          label: 'Estimated Budget',
          type: 'radio',
          required: true,
          width: 'half',
          options: [
            { label: 'Under $10,000', value: '<10k' },
            { label: '$10,000 - $25,000', value: '10k-25k' },
            { label: '$25,000 - $50,000', value: '25k-50k' },
            { label: '$50,000 - $100,000', value: '50k-100k' },
            { label: '$100,000+', value: '>100k' },
          ],
        },
        {
          name: 'timeline',
          label: 'Desired Timeline',
          type: 'radio',
          required: true,
          width: 'half',
          options: [
            { label: 'Immediate (1-2 weeks)', value: 'immediate' },
            { label: '1 - 2 Months', value: '1-2m' },
            { label: '3 - 6 Months', value: '3-6m' },
            { label: 'Flexible', value: 'flexible' },
          ],
        },
        { name: 'details', label: 'Project Scope & Requirements', type: 'textarea', placeholder: 'Describe your goals, tech stack preferences, and scope...', required: true, width: 'full' },
        { name: 'name', label: 'Full Name', type: 'text', placeholder: 'e.g. Priya Mehta', required: true, width: 'half' },
        { name: 'email', label: 'Work Email', type: 'email', placeholder: 'priya@acme.com', required: true, width: 'half' },
        { name: 'phone', label: 'Phone Number', type: 'phone', placeholder: '+91 98765 00000', required: false, width: 'half' },
        { name: 'company', label: 'Company Name', type: 'text', placeholder: 'Acme Corp', required: false, width: 'half' },
        { name: 'consent', label: 'I accept CITC terms and privacy policy.', type: 'consent', required: true, width: 'full' },
      ],
      settings: {
        recipients: ['quotes@citc.in'],
        subject: 'Project Quote Request: {{name}}',
        autoReply: {
          enabled: true,
          subject: 'CITC Project Quote Request Confirmation',
          body: 'Hi {{name}},\n\nThank you for requesting a project quote. An enterprise solutions architect is reviewing your specifications and will deliver an initial estimate within 24-48 business hours.',
        },
        multiStep: [
          { id: 'step-1', title: 'Services', description: 'Select the technical capabilities needed', fieldNames: ['services'] },
          { id: 'step-2', title: 'Scope & Budget', description: 'Define financial and timeline parameters', fieldNames: ['budget', 'timeline'] },
          { id: 'step-3', title: 'Requirements', description: 'Detail project specifications', fieldNames: ['details'] },
          { id: 'step-4', title: 'Contact Details', description: 'Where should we send your quote?', fieldNames: ['name', 'email', 'phone', 'company', 'consent'] },
        ],
        successMessage: 'Thank you! Your quote request has been routed to our technical architecture team.',
        storeSubmissions: true,
      },
    },
    {
      key: 'newsletter',
      name: 'Newsletter Subscription',
      fields: [
        { name: 'email', label: 'Email Address', type: 'email', placeholder: 'Enter your work email', required: true, width: 'full' },
        { name: 'consent', label: 'I agree to receive CITC engineering updates.', type: 'consent', required: true, width: 'full' },
      ],
      settings: {
        recipients: ['newsletter@citc.in'],
        subject: 'New Newsletter Subscriber: {{email}}',
        autoReply: {
          enabled: true,
          subject: 'Welcome to CITC Insights',
          body: 'Thank you for subscribing to CITC Insights! You will receive our monthly engineering case studies and cloud architecture digests.',
        },
        successMessage: 'Thank you for subscribing to CITC Insights!',
        storeSubmissions: true,
      },
    },
    {
      key: 'callback',
      name: 'Request a Callback',
      fields: [
        { name: 'name', label: 'Your Name', type: 'text', placeholder: 'e.g. Amit Kumar', required: true, width: 'full' },
        { name: 'phone', label: 'Phone Number', type: 'phone', placeholder: '+91 98765 11223', required: true, width: 'full' },
        {
          name: 'time',
          label: 'Preferred Time Window',
          type: 'select',
          required: true,
          width: 'full',
          options: [
            { label: 'Morning (9:00 AM - 12:00 PM IST)', value: 'morning' },
            { label: 'Afternoon (12:00 PM - 4:00 PM IST)', value: 'afternoon' },
            { label: 'Evening (4:00 PM - 7:00 PM IST)', value: 'evening' },
          ],
        },
      ],
      settings: {
        recipients: ['sales@citc.in'],
        subject: 'Callback Request: {{name}} ({{phone}})',
        autoReply: {
          enabled: true,
          subject: 'Callback Request Scheduled — CITC',
          body: 'Hi {{name}},\n\nWe have received your callback request. Our representative will contact you during your preferred time window.',
        },
        successMessage: 'Callback request received! An advisor will call you at your preferred time.',
        storeSubmissions: true,
      },
    },
  ];

  for (const form of defaultForms) {
    const existing = await prisma.form.findFirst({
      where: { siteId: siteMain.id, key: form.key },
    });
    if (existing) {
      await prisma.form.update({
        where: { id: existing.id },
        data: {
          name: form.name,
          fields: form.fields,
          settings: form.settings,
        },
      });
    } else {
      await prisma.form.create({
        data: {
          siteId: siteMain.id,
          key: form.key,
          name: form.name,
          fields: form.fields,
          settings: form.settings,
        },
      });
    }
  }

  console.log('✅ Database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

