// packages/db/prisma/seed.ts
// Idempotent database seed for CITC Sapphire.
// Can be safely re-run multiple times (upserts everywhere).
// Professional, realistic content for CITC – The Hub of IT Pvt. Ltd. (zero lorem ipsum).

import { PrismaClient, ContentStatus } from '@prisma/client';
import argon2 from 'argon2';
import { loadConfig } from '@citc/config';

const config = loadConfig();
const prisma = new PrismaClient({
  datasourceUrl: config.DATABASE_URL,
});

async function main() {
  console.log('🌱 Starting comprehensive database seed for CITC Sapphire...');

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
      name: 'CITC Super Administrator',
    },
    create: {
      email: adminEmail,
      passwordHash: adminPasswordHash,
      name: 'CITC Super Administrator',
      isSuperAdmin: true,
      isActive: true,
    },
  });

  const editorUser = await prisma.user.upsert({
    where: { email: 'editor@citc.in' },
    update: {
      passwordHash: adminPasswordHash,
      isSuperAdmin: false,
      isActive: true,
      name: 'Content Lead Editor',
    },
    create: {
      email: 'editor@citc.in',
      passwordHash: adminPasswordHash,
      name: 'Content Lead Editor',
      isSuperAdmin: false,
      isActive: true,
    },
  });

  // -------------------------------------------------------------------------
  // 3. THEME PRESETS
  // -------------------------------------------------------------------------
  console.log('-> Seeding theme presets...');

  const baseTypography = {
    fontFamilySans: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontFamilyMono: 'JetBrains Mono, Menlo, Monaco, Consolas, monospace',
    fontFamilyHeading: 'Outfit, Inter, sans-serif',
    fontSizeRoot: '16px',
    scaleRatio: 1.25,
    headingFont: { family: 'Outfit', weights: [500, 600, 700, 800], source: 'google' as const },
    bodyFont: { family: 'Inter', weights: [400, 500, 600], source: 'google' as const },
    monoFont: { family: 'JetBrains Mono', weights: [400, 500], source: 'google' as const },
    lineHeights: { tight: 1.15, normal: 1.5, relaxed: 1.7 },
    letterSpacing: { heading: '-0.025em', body: '0' },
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
            secondary: '#0284C7',
            secondaryForeground: '#FFFFFF',
            accent: '#F59E0B',
            accentForeground: '#0F172A',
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
            info: '#0284C7',
            heroOverlay: 'rgba(15, 23, 42, 0.7)',
            gradientFrom: '#0F52BA',
            gradientVia: '#0284C7',
            gradientTo: '#38BDF8',
          },
          dark: {
            primary: '#38BDF8',
            primaryForeground: '#0F172A',
            secondary: '#0284C7',
            secondaryForeground: '#FFFFFF',
            accent: '#FBBF24',
            accentForeground: '#0F172A',
            background: '#0B1120',
            surface: '#0F172A',
            surfaceAlt: '#1E293B',
            foreground: '#F8FAFC',
            muted: '#94A3B8',
            mutedForeground: '#64748B',
            border: '#1E293B',
            success: '#34D399',
            warning: '#FBBF24',
            danger: '#F87171',
            info: '#38BDF8',
            heroOverlay: 'rgba(11, 17, 32, 0.85)',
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
      name: 'Emerald Executive',
      slug: 'emerald-executive',
      isPreset: true,
      tokens: {
        colors: {
          light: {
            primary: '#059669',
            primaryForeground: '#FFFFFF',
            secondary: '#0D9488',
            secondaryForeground: '#FFFFFF',
            accent: '#F59E0B',
            accentForeground: '#064E3B',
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
        newsletter: { enabled: true, title: 'Subscribe to our engineering digest' },
      },
      floating: {
        whatsapp: { enabled: true, prefilledText: 'Hello CITC team, I would like to discuss our enterprise software requirements.' },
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
        defaultDescription: 'CITC is a premier IT consulting and software engineering firm delivering resilient cloud platforms, bespoke microservices, generative AI, and zero-trust cybersecurity.',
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
        message: 'We use essential cookies to ensure our website functions properly and to analyze aggregate usage.',
      },
    },
  });

  // Site 2: CITC Demo 2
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

  await prisma.domain.upsert({
    where: { host: 'site2.localhost' },
    update: { siteId: siteDemo2.id, isPrimary: true, verified: true },
    create: { host: 'site2.localhost', siteId: siteDemo2.id, isPrimary: true, verified: true },
  });

  // -------------------------------------------------------------------------
  // 5. NAVIGATION MENUS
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
        { id: 'f4', label: 'Refund Policy', type: 'page', url: '/refund-policy' },
      ],
    },
  });

  // -------------------------------------------------------------------------
  // 6. CORE CMS PAGES (Site 1)
  // -------------------------------------------------------------------------
  console.log('-> Seeding core CMS pages with realistic content...');

  const pagesData = [
    {
      title: 'Home',
      slug: '',
      isHomepage: true,
      seo: {
        metaTitle: 'CITC – The Hub of IT | Enterprise Software Engineering & Cloud Solutions',
        metaDescription: 'CITC delivers end-to-end digital transformation, custom cloud native engineering, enterprise security, and AI architectures.',
      },
      sections: [
        {
          id: 'sec-hero',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'CITC – THE HUB OF IT PVT. LTD.',
            title: 'Engineering Resilient Software & High-Velocity Cloud Platforms',
            subtitle: 'We partner with enterprise leaders and high-growth technology companies to design, build, and scale mission-critical digital systems with zero technical debt.',
            ctaPrimary: { label: 'Explore Services', url: '/services' },
            ctaSecondary: { label: 'Get a Project Quote', url: '/quote' },
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'xl',
            paddingBottom: 'xl',
            background: { type: 'gradient' },
          },
        },
        {
          id: 'sec-stats',
          type: 'stats',
          variant: 'default',
          enabled: true,
          content: {
            eyebrow: 'OUR IMPACT AT SCALE',
            title: 'Proven Track Record of Engineering Excellence',
            subtitle: 'Trusted by global enterprises, mid-market leaders, and innovative startups across 18 countries.',
            stats: [
              { value: '15+', label: 'Years of Engineering Rigor' },
              { value: '250+', label: 'Full-Time Engineers & Architects' },
              { value: '99.99%', label: 'Production SLA Uptime' },
              { value: '500+', label: 'Successful Enterprise Deliveries' },
            ],
          },
          settings: {
            width: 'container',
            paddingTop: 'lg',
            paddingBottom: 'lg',
            background: { type: 'color', colorToken: 'surface' },
          },
        },
        {
          id: 'sec-features',
          type: 'features',
          variant: 'cards',
          enabled: true,
          content: {
            eyebrow: 'WHY INDUSTRY LEADERS CHOOSE CITC',
            title: 'Built for High-Stakes Production Environments',
            subtitle: 'Our teams combine senior systems architecture with modern DevOps speed and enterprise compliance.',
            items: [
              {
                title: 'Zero-Trust Architecture',
                description: 'End-to-end encryption, micro-segmentation, and compliance with SOC2 Type II, HIPAA, and ISO 27001.',
              },
              {
                title: 'Cloud-Native Scalability',
                description: 'Decoupled microservices on Kubernetes and serverless frameworks engineered to handle millions of concurrent requests.',
              },
              {
                title: 'Transparent Collaboration',
                description: 'Direct Slack/Teams integration, daily automated CI/CD previews, weekly sprint demos, and code reviews.',
              },
            ],
          },
          settings: {
            width: 'container',
            paddingTop: 'lg',
            paddingBottom: 'xl',
            background: { type: 'color', colorToken: 'background' },
          },
        },
        {
          id: 'sec-faq',
          type: 'faq',
          variant: 'accordion',
          enabled: true,
          content: {
            eyebrow: 'FREQUENTLY ASKED QUESTIONS',
            title: 'Everything You Need to Know About Partnering with CITC',
            subtitle: 'Clear answers on our engagement models, intellectual property, timelines, and technical standards.',
            items: [
              {
                question: 'How quickly can CITC assemble and deploy a dedicated engineering pod?',
                answer: 'Our average onboarding lead time is 1 to 2 weeks. Every engineer undergoes rigorous algorithmic, architectural, and security vetting before assignment.',
              },
              {
                question: 'Who retains the intellectual property (IP) of the software developed?',
                answer: 'You retain 100% full intellectual property ownership from day one. All source code, infrastructure as code, repositories, and documentation are transferred to your accounts.',
              },
              {
                question: 'What engagement models do you support?',
                answer: 'We provide three primary models: Dedicated Engineering Pods (monthly capacity), Milestone-based Fixed Scope for well-defined deliverables, and Strategic Architecture Retainers.',
              },
            ],
          },
          settings: {
            width: 'container',
            paddingTop: 'lg',
            paddingBottom: 'xl',
            background: { type: 'color', colorToken: 'surface' },
          },
        },
        {
          id: 'sec-cta',
          type: 'cta',
          variant: 'banner',
          enabled: true,
          content: {
            eyebrow: 'READY TO ACCELERATE?',
            title: 'Let’s Architect Your Next Strategic Advantage',
            subtitle: 'Schedule a discovery session with a Principal Enterprise Architect to evaluate your project scope.',
            ctaPrimary: { label: 'Get in Touch', url: '/contact' },
            ctaSecondary: { label: 'Explore Case Studies', url: '/portfolio' },
          },
          settings: {
            width: 'container',
            paddingTop: 'xl',
            paddingBottom: 'xl',
            background: { type: 'gradient' },
          },
        },
      ],
    },
    {
      title: 'About CITC',
      slug: 'about',
      isHomepage: false,
      seo: {
        metaTitle: 'About CITC – The Hub of IT | Enterprise Software Company & Engineering Team',
        metaDescription: 'Learn about CITC’s 15-year journey from Ahmedabad, Gujarat to a trusted global technology partner delivering resilient software and cloud solutions.',
      },
      sections: [
        {
          id: 'about-hero',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'ABOUT CITC – THE HUB OF IT',
            title: 'Empowering Global Enterprises Through Engineering Rigor',
            subtitle: 'Founded in Ahmedabad, India, CITC – The Hub of IT Pvt. Ltd. has grown into a premier digital technology partner, engineering reliable, high-performance software systems.',
            ctaPrimary: { label: 'Our Services', url: '/services' },
            ctaSecondary: { label: 'Contact Us', url: '/contact' },
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'xl',
            paddingBottom: 'xl',
            background: { type: 'gradient' },
          },
        },
        {
          id: 'about-features',
          type: 'features',
          variant: 'cards',
          enabled: true,
          content: {
            eyebrow: 'OUR CORE PILLARS',
            title: 'The Principles Guiding Every Architecture Decision',
            subtitle: 'We treat our clients’ codebases with the same discipline, security, and care as if they were our own flagship products.',
            items: [
              {
                title: 'Engineering Rigor Over Hype',
                description: 'We evaluate technologies based on operational stability, maintainability, performance budgets, and long-term TCO.',
              },
              {
                title: 'Security-by-Design',
                description: 'Zero-trust network architectures, automated vulnerability scanning, secret management, and strict regulatory adherence.',
              },
              {
                title: 'Transparent Velocity',
                description: 'Clear milestone tracking, automated pipelines, code quality metrics, and zero gatekeeping on deliverables.',
              },
            ],
          },
          settings: {
            width: 'container',
            paddingTop: 'lg',
            paddingBottom: 'lg',
            background: { type: 'color', colorToken: 'surface' },
          },
        },
      ],
    },
    {
      title: 'Frequently Asked Questions',
      slug: 'faqs',
      isHomepage: false,
      seo: {
        metaTitle: 'Frequently Asked Questions | CITC – The Hub of IT',
        metaDescription: 'Browse detailed answers regarding CITC software engineering, contracts, IP ownership, DevOps pipelines, and engagement terms.',
      },
      sections: [
        {
          id: 'faq-hero',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'HELP CENTER & KNOWLEDGE',
            title: 'Frequently Asked Questions',
            subtitle: 'Find comprehensive technical and commercial answers about our software engineering practices and service delivery.',
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'lg',
            paddingBottom: 'md',
            background: { type: 'color', colorToken: 'surface' },
          },
        },
        {
          id: 'faq-accordion',
          type: 'faq',
          variant: 'accordion',
          enabled: true,
          content: {
            title: 'Technical & Commercial Clarity',
            items: [
              {
                question: 'What technology stacks does CITC specialize in?',
                answer: 'We focus on modern, enterprise-grade stacks: Next.js, React, Node.js, TypeScript, NestJS, Python, Go, PostgreSQL, Redis, Kubernetes, AWS, Azure, and GCP.',
              },
              {
                question: 'How do you ensure code quality and maintainability?',
                answer: 'Every line of code undergoes automated linting, strict TypeScript checks, unit and end-to-end testing, and peer reviews before merging into production branches.',
              },
              {
                question: 'Can you work alongside our in-house engineering team?',
                answer: 'Yes. Our dedicated pods routinely integrate seamlessly with client engineering organizations, adopting your Jira, GitHub/GitLab, and communication rituals.',
              },
              {
                question: 'What is your approach to post-launch maintenance and support?',
                answer: 'We offer structured SLAs covering 24/7 infrastructure monitoring, patch management, performance optimization, and continuous feature enhancement.',
              },
            ],
          },
          settings: {
            width: 'container',
            paddingTop: 'md',
            paddingBottom: 'xl',
            background: { type: 'color', colorToken: 'background' },
          },
        },
      ],
    },
    {
      title: 'Pricing & Engagement Models',
      slug: 'pricing',
      isHomepage: false,
      seo: {
        metaTitle: 'Pricing & Engagement Models | CITC – The Hub of IT',
        metaDescription: 'Transparent pricing tiers for MVP development, dedicated engineering pods, and enterprise digital transformation.',
      },
      sections: [
        {
          id: 'pricing-hero',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'TRANSPARENT VALUE',
            title: 'Predictable Engineering Models for Every Growth Stage',
            subtitle: 'Choose between dedicated full-stack pods, fixed-scope MVP deliverables, or enterprise architecture retainers.',
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'xl',
            paddingBottom: 'xl',
            background: { type: 'gradient' },
          },
        },
        {
          id: 'pricing-features',
          type: 'features',
          variant: 'cards',
          enabled: true,
          content: {
            eyebrow: 'SELECT YOUR FIT',
            title: 'Flexible Engagement Frameworks',
            subtitle: 'All tiers include direct engineer access, senior technical leadership, and full IP transfer.',
            items: [
              {
                title: 'Starter MVP Launchpad',
                description: 'Ideal for early-stage ventures needing a rapid 6-to-8 week launch of a production-ready Web/Mobile MVP with clean architecture.',
              },
              {
                title: 'Growth Dedicated Pod',
                description: 'A cross-functional pod of 3 to 6 senior engineers, a QA engineer, and a scrum lead dedicated 100% to your roadmap velocity.',
              },
              {
                title: 'Enterprise Transformation',
                description: 'Full-scale cloud modernization, microservice decomposition, zero-trust security audits, and 24/7 mission-critical operations.',
              },
            ],
          },
          settings: {
            width: 'container',
            paddingTop: 'lg',
            paddingBottom: 'xl',
            background: { type: 'color', colorToken: 'surface' },
          },
        },
      ],
    },
    {
      title: 'Privacy Policy',
      slug: 'privacy',
      isHomepage: false,
      seo: {
        metaTitle: 'Privacy Policy | CITC – The Hub of IT',
        metaDescription: 'Learn about our data privacy standards, GDPR compliance, India DPDP compliance, and how CITC protects personal information.',
      },
      sections: [
        {
          id: 'privacy-hero',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'LEGAL & COMPLIANCE',
            title: 'Privacy Policy',
            subtitle: 'Last updated: November 2026. Compliant with India Digital Personal Data Protection Act (DPDP) and GDPR.',
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'lg',
            paddingBottom: 'md',
            background: { type: 'color', colorToken: 'surface' },
          },
        },
        {
          id: 'privacy-content',
          type: 'features',
          variant: 'cards',
          enabled: true,
          content: {
            title: 'Data Collection, Usage, and Protection Principles',
            items: [
              {
                title: '1. Information We Collect',
                description: 'We collect contact details voluntarily submitted through our inquiry and career application forms (name, work email, phone number, company name, and resume files). We do not sell or monetize personal data.',
              },
              {
                title: '2. How We Use Information',
                description: 'Information is utilized solely to respond to commercial inquiries, execute software consulting agreements, deliver project estimates, and process job applicants.',
              },
              {
                title: '3. Data Security & Storage',
                description: 'All data is stored on encrypted, access-restricted databases. We enforce TLS 1.3 in transit and AES-256 encryption at rest. Resumes and applicant data are restricted strictly to authorized hiring managers.',
              },
            ],
          },
          settings: {
            width: 'container',
            paddingTop: 'md',
            paddingBottom: 'xl',
            background: { type: 'color', colorToken: 'background' },
          },
        },
      ],
    },
    {
      title: 'Terms of Service',
      slug: 'terms',
      isHomepage: false,
      seo: {
        metaTitle: 'Terms of Service | CITC – The Hub of IT',
        metaDescription: 'Commercial terms of service governing software development, consulting, intellectual property, and service level agreements with CITC.',
      },
      sections: [
        {
          id: 'terms-hero',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'LEGAL TERMS',
            title: 'Terms of Service',
            subtitle: 'Standard Master Services Agreement terms governing client engagements with CITC – The Hub of IT Pvt. Ltd.',
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'lg',
            paddingBottom: 'md',
            background: { type: 'color', colorToken: 'surface' },
          },
        },
        {
          id: 'terms-content',
          type: 'features',
          variant: 'cards',
          enabled: true,
          content: {
            title: 'Core Commercial Obligations',
            items: [
              {
                title: 'Intellectual Property Ownership',
                description: 'Upon settlement of associated invoices, 100% of all custom software, scripts, configuration files, and designs created for the client belong unconditionally to the client.',
              },
              {
                title: 'Confidentiality & Non-Disclosure',
                description: 'CITC maintains strict two-way non-disclosure. All proprietary algorithms, customer lists, architectural diagrams, and trade secrets remain strictly confidential indefinitely.',
              },
              {
                title: 'Warranties & Code Quality',
                description: 'We provide a 90-day defect warranty on all custom deliverables to resolve any functional deviation from accepted specifications at zero additional charge.',
              },
            ],
          },
          settings: {
            width: 'container',
            paddingTop: 'md',
            paddingBottom: 'xl',
            background: { type: 'color', colorToken: 'background' },
          },
        },
      ],
    },
    {
      title: 'Cookie Policy',
      slug: 'cookies',
      isHomepage: false,
      seo: {
        metaTitle: 'Cookie Policy | CITC – The Hub of IT',
        metaDescription: 'Understand how CITC uses cookies for technical functionality, session persistence, and anonymized performance analytics.',
      },
      sections: [
        {
          id: 'cookie-hero',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'COOKIE PREFERENCES',
            title: 'Cookie & Tracking Policy',
            subtitle: 'Transparency regarding the cookies and local storage tokens utilized by the CITC platform.',
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'lg',
            paddingBottom: 'md',
            background: { type: 'color', colorToken: 'surface' },
          },
        },
        {
          id: 'cookie-content',
          type: 'features',
          variant: 'cards',
          enabled: true,
          content: {
            title: 'Cookie Classification',
            items: [
              {
                title: 'Strictly Necessary Cookies',
                description: 'Essential for site operation, CSRF protection, and authenticating administrative sessions. These cannot be disabled.',
              },
              {
                title: 'Performance & Analytics Cookies',
                description: 'Anonymized aggregation of page views and bounce rates to optimize technical site speed. Loaded strictly after user consent.',
              },
              {
                title: 'Preference Tokens',
                description: 'Remembering your site theme preference (light/dark mode) and dismissed announcement banners.',
              },
            ],
          },
          settings: {
            width: 'container',
            paddingTop: 'md',
            paddingBottom: 'xl',
            background: { type: 'color', colorToken: 'background' },
          },
        },
      ],
    },
    {
      title: 'Refund & Service Guarantee Policy',
      slug: 'refund-policy',
      isHomepage: false,
      seo: {
        metaTitle: 'Refund & Service Guarantee Policy | CITC – The Hub of IT',
        metaDescription: 'Our transparent guarantee policy on milestones, retainers, and quality assurance for enterprise clients.',
      },
      sections: [
        {
          id: 'refund-hero',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'SERVICE ASSURANCE',
            title: 'Refund & Guarantee Policy',
            subtitle: 'Our commitment to engineering excellence, transparent invoicing, and fair risk mitigation.',
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'lg',
            paddingBottom: 'md',
            background: { type: 'color', colorToken: 'surface' },
          },
        },
        {
          id: 'refund-content',
          type: 'features',
          variant: 'cards',
          enabled: true,
          content: {
            title: 'Guarantees and Milestones',
            items: [
              {
                title: 'Milestone Acceptance Signoff',
                description: 'Fixed-price deliverables require explicit client review and acceptance signoff before final milestone billing is released.',
              },
              {
                title: 'Sprint Cancellation Terms',
                description: 'Dedicated team retainers can be cancelled or adjusted with a 30-day written notice, ensuring smooth knowledge transfer and zero surprise charges.',
              },
              {
                title: 'Escalation & Resolution SLA',
                description: 'In the event of a milestone dispute, our executive architecture review board provides an audit within 5 business days with corrective sprint cycles.',
              },
            ],
          },
          settings: {
            width: 'container',
            paddingTop: 'md',
            paddingBottom: 'xl',
            background: { type: 'color', colorToken: 'background' },
          },
        },
      ],
    },
    {
      title: 'Thank You',
      slug: 'thank-you',
      isHomepage: false,
      seo: {
        metaTitle: 'Thank You | CITC – The Hub of IT',
        metaDescription: 'Thank you for contacting CITC – The Hub of IT. A technical solutions specialist will connect with you shortly.',
      },
      sections: [
        {
          id: 'thankyou-hero',
          type: 'hero',
          variant: 'centered',
          enabled: true,
          content: {
            eyebrow: 'INQUIRY RECEIVED',
            title: 'Thank You for Reaching Out to CITC',
            subtitle: 'Our technical architecture team is reviewing your specifications. An enterprise advisor will follow up within 24 business hours.',
            ctaPrimary: { label: 'Explore Our Engineering Blog', url: '/blog' },
            ctaSecondary: { label: 'Return to Homepage', url: '/' },
          },
          settings: {
            width: 'container',
            align: 'center',
            paddingTop: 'xl',
            paddingBottom: 'xl',
            background: { type: 'gradient' },
          },
        },
      ],
    },
  ];

  for (const page of pagesData) {
    await prisma.page.upsert({
      where: { siteId_slug_locale: { siteId: siteMain.id, slug: page.slug, locale: 'en' } },
      update: {
        title: page.title,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
        sections: page.sections,
        seo: page.seo,
      },
      create: {
        siteId: siteMain.id,
        locale: 'en',
        title: page.title,
        slug: page.slug,
        isHomepage: page.isHomepage,
        template: 'default',
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
        sections: page.sections,
        seo: page.seo,
      },
    });
  }

  // -------------------------------------------------------------------------
  // 7. 8 ENTERPRISE SERVICES
  // -------------------------------------------------------------------------
  console.log('-> Seeding 8 comprehensive enterprise services...');

  const servicesData = [
    {
      title: 'Custom Web & Software Development',
      slug: 'custom-web-software-development',
      excerpt: 'Bespoke web applications built with Next.js, Node.js, and high-performance cloud backends.',
      features: [
        'Modular, maintainable clean architecture in TypeScript',
        'Sub-second TTFB with Edge computing and hybrid SSR/SSG',
        'Robust REST & GraphQL APIs with automated OpenAPI specs',
        'Comprehensive unit, integration, and end-to-end test coverage',
      ],
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'At CITC, our custom web application engineering team designs and delivers resilient digital platforms engineered to handle enterprise concurrency without degraded latency. We leverage modern TypeScript across the full stack—coupling Next.js on the frontend with NestJS or Go microservices on the backend.',
              },
            ],
          },
          {
            type: 'heading',
            attrs: { level: 2 },
            content: [{ type: 'text', text: 'Architectural Standards' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Every codebase adheres strictly to domain-driven design (DDD), modular boundaries, automated schema validation, and complete CI/CD testing pipelines. This eliminates regressions and enables high release velocity with zero production downtime.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Cloud Infrastructure & DevOps Automation',
      slug: 'cloud-infrastructure-devops',
      excerpt: 'Scalable AWS, Azure, and GCP architectures with automated CI/CD and Kubernetes orchestration.',
      features: [
        'Infrastructure as Code (IaC) via Terraform and Pulumi',
        'Production-grade Kubernetes (EKS / GKE / AKS) cluster design',
        'Zero-downtime Blue/Green and Canary deployment pipelines',
        'Prometheus, Grafana, and OpenTelemetry observability stacks',
      ],
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Our cloud platform team specializes in designing, hardening, and automating multi-region cloud infrastructures. By encoding all infrastructure into version-controlled Terraform modules, we ensure predictable, reproducible cloud environments with zero configuration drift.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Enterprise Mobile Application Engineering',
      slug: 'mobile-app-engineering',
      excerpt: 'Cross-platform iOS and Android apps crafted with React Native and native performance standards.',
      features: [
        'Single codebase efficiency across iOS and Android with 60fps animations',
        'Offline-first synchronization with SQLite and background sync workers',
        'Hardware integrations including BLE, NFC, biometric auth, and camera pipelines',
        'Automated App Store and Google Play continuous delivery (Fastlane)',
      ],
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'We engineer mission-critical mobile experiences for consumer, B2B, and field-workforce applications. Our React Native architectures achieve near-native performance while dramatically reducing time-to-market and maintenance overhead.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Enterprise Cybersecurity & Zero Trust Architecture',
      slug: 'enterprise-cybersecurity-compliance',
      excerpt: 'Robust security audits, penetration testing, and zero-trust infrastructure protection.',
      features: [
        'Zero-Trust network architecture and identity federation (SAML/OIDC)',
        'Comprehensive Web Application Penetration Testing (WAPT)',
        'Automated SAST/DAST security scanning integrated into CI pipelines',
        'Regulatory alignment with SOC 2 Type II, ISO 27001, and HIPAA standards',
      ],
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Modern enterprise security requires assuming breach and verifying every transaction explicitly. Our security engineering team conducts in-depth threat modeling, enforces micro-segmentation, and implements cryptographic safeguards across your application and cloud topology.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Generative AI & Enterprise Data Engineering',
      slug: 'ai-data-engineering',
      excerpt: 'Production-ready LLM integrations, retrieval-augmented generation (RAG), and data pipeline architectures.',
      features: [
        'Enterprise RAG pipelines with hybrid vector search (pgvector, Qdrant)',
        'Data sanitation, PII redacting, and guardrails for LLM safety',
        'Real-time streaming data ingestion with Apache Kafka and ClickHouse',
        'Cost-effective model quantization and private on-premise model hosting',
      ],
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'CITC transforms raw enterprise knowledge into high-precision, low-latency AI assistants and automated decision workflows. We emphasize deterministic output control, hallucination reduction, and strict enterprise data governance.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Legacy Modernization & Cloud Migration',
      slug: 'legacy-cloud-migration',
      excerpt: 'Decomposing monolithic legacy architectures into agile, cost-effective cloud microservices.',
      features: [
        'Strangler Fig migration methodology minimizing operational risk',
        'Legacy database normalization and zero-downtime CDC data replication',
        'Containerization of legacy backend workloads with Docker and Kubernetes',
        'Significant infrastructure cost reductions and accelerated feature release velocity',
      ],
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Overcoming technical debt without halting business operations is our specialty. We incrementally decouple legacy monoliths into scalable microservices using proven Strangler patterns and continuous validation.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'UI/UX Product Design & User Research',
      slug: 'ui-ux-design-strategy',
      excerpt: 'Human-centered digital design systems, user journeys, interactive prototypes, and usability testing.',
      features: [
        'Comprehensive design tokens and Figma-to-code component systems',
        'Usability testing and workflow optimization for complex enterprise interfaces',
        'WCAG 2.1 AA accessibility compliance across all design assets',
        'Rapid interactive prototyping for stakeholder alignment and validation',
      ],
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'We believe enterprise tools should be as intuitive and delightful as premier consumer software. Our design team blends in-depth user research with design system tokens to ensure aesthetic consistency and operational efficiency.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Dedicated Engineering Pods & Staff Augmentation',
      slug: 'dedicated-engineering-teams',
      excerpt: 'Senior software engineers, DevOps architects, and QA specialists seamlessly integrated into your team.',
      features: [
        'Pre-vetted senior engineering talent matched to your specific tech stack',
        'Zero overhead recruitment—start development in as little as 10 business days',
        'Full alignment with your timezone, sprint rituals, and engineering standards',
        'Scalable team sizes that flex seamlessly with your product roadmap needs',
      ],
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'When internal hiring constraints slow down your strategic roadmap, CITC provides dedicated, high-caliber engineering pods. Our developers join your sprints, commit directly to your repositories, and contribute immediate velocity.',
              },
            ],
          },
        ],
      },
    },
  ];

  for (const s of servicesData) {
    await prisma.service.upsert({
      where: { siteId_slug_locale: { siteId: siteMain.id, slug: s.slug, locale: 'en' } },
      update: {
        title: s.title,
        excerpt: s.excerpt,
        features: s.features,
        body: s.body,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
      },
      create: {
        siteId: siteMain.id,
        locale: 'en',
        title: s.title,
        slug: s.slug,
        excerpt: s.excerpt,
        features: s.features,
        body: s.body,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    });
  }

  // -------------------------------------------------------------------------
  // 8. 6 INDUSTRY SOLUTIONS
  // -------------------------------------------------------------------------
  console.log('-> Seeding 6 detailed industry solutions...');

  const industriesData = [
    {
      title: 'Healthcare & HealthTech',
      slug: 'healthcare-healthtech',
      excerpt: 'HIPAA and FHIR compliant digital health platforms, telemedicine, EHR integration, and medical IoT.',
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Healthcare technology requires zero tolerance for data leaks and unwavering reliability. CITC develops secure patient portals, remote patient monitoring (RPM) gateways, and EHR-integrated clinical workflows compliant with HIPAA, HITECH, and HL7 FHIR standards.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Banking, Financial Services & FinTech',
      slug: 'fintech-banking',
      excerpt: 'High-throughput ledgers, payment gateways, fraud detection, and PCI-DSS Level 1 compliant architectures.',
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'We engineer resilient financial backends capable of sub-millisecond settlement, automated regulatory reporting, and robust cryptographic signature verification for neo-banks and capital market institutions.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Omnichannel E-Commerce & Retail Tech',
      slug: 'ecommerce-retail',
      excerpt: 'Headless commerce, micro-frontend architecture, and inventory synchronization handling massive flash-sale loads.',
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Modern digital retail demands ultra-fast catalog discovery and seamless multi-channel checkout. We build decoupled Next.js storefronts that scale effortlessly to 100,000+ requests per second during peak holiday promotional events.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Logistics, Supply Chain & Fleet Telematics',
      slug: 'logistics-supply-chain',
      excerpt: 'Real-time GPS fleet tracking, automated route optimization, and cold-chain temperature telemetry.',
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Our logistics platforms ingest real-time geospatial IoT telemetry from thousands of assets, automatically optimizing multi-stop dispatching and ensuring complete visibility across international supply corridors.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Smart Manufacturing & Industry 4.0',
      slug: 'manufacturing-industry-4',
      excerpt: 'Industrial IoT dashboards, predictive maintenance models, and SCADA telemetry integration.',
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Connecting factory floor machines with modern cloud analytics enables manufacturers to detect equipment anomalies hours before costly breakdowns occur. CITC designs scalable Edge-to-Cloud telemetry pipelines.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'EdTech & Corporate Learning Platforms',
      slug: 'edtech-learning',
      excerpt: 'Interactive video streaming, automated grading engines, and SCORM/LTI compliant learning management systems.',
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'We architect interactive e-learning experiences featuring low-latency live classrooms, adaptive curriculum paths powered by AI, and scalable assessment engines for leading universities and global enterprises.',
              },
            ],
          },
        ],
      },
    },
  ];

  for (const ind of industriesData) {
    await prisma.industry.upsert({
      where: { siteId_slug_locale: { siteId: siteMain.id, slug: ind.slug, locale: 'en' } },
      update: {
        title: ind.title,
        excerpt: ind.excerpt,
        body: ind.body,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
      },
      create: {
        siteId: siteMain.id,
        locale: 'en',
        title: ind.title,
        slug: ind.slug,
        excerpt: ind.excerpt,
        body: ind.body,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    });
  }

  // -------------------------------------------------------------------------
  // 9. 4 DETAILED CASE STUDIES (PROJECTS)
  // -------------------------------------------------------------------------
  console.log('-> Seeding 4 enterprise case studies...');

  const projectsData = [
    {
      title: 'FinScale: Next-Gen Neo-Banking Platform',
      slug: 'neobank-core-platform',
      client: 'FinScale Global',
      excerpt: 'Architecting a cloud-native neo-banking platform processing 4.2M daily transactions with 99.999% SLA.',
      metrics: [
        { label: 'Daily Transactions', value: '4.2M+' },
        { label: 'Uptime SLA', value: '99.999%' },
        { label: 'Settlement Latency', value: '< 18ms' },
        { label: 'Compliance', value: 'PCI-DSS L1' },
      ],
      challenge: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'FinScale needed to replace an aging third-party banking ledger that suffered from high latency during morning trade spikes, lacked granular real-time auditability, and incurred unsustainable transaction licensing costs.',
              },
            ],
          },
        ],
      },
      solution: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'CITC architected an immutable double-entry ledger built on PostgreSQL with logical replication, Redis caching, and Go microservices running on AWS EKS. The system implements distributed tracing and automated fraud scoring.',
              },
            ],
          },
        ],
      },
      results: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'The new platform handles over 4.2 million transactions daily with an average latency of under 18 milliseconds, cutting core banking licensing fees by 72% in year one.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'HealthFirst: Telehealth & Remote Patient Monitoring',
      slug: 'telehealth-rpm-system',
      client: 'HealthFirst USA',
      excerpt: 'HIPAA-compliant remote patient monitoring platform connecting 120,000+ patients with clinical specialists.',
      metrics: [
        { label: 'Enrolled Patients', value: '120,000+' },
        { label: 'Triage Time Reduction', value: '65%' },
        { label: 'Security Breaches', value: '0' },
        { label: 'Standard', value: 'HIPAA / FHIR' },
      ],
      challenge: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'HealthFirst required a unified clinical dashboard to ingest telemetry from home blood pressure, glucose, and pulse oximeter devices while keeping full auditability under federal HIPAA regulations.',
              },
            ],
          },
        ],
      },
      solution: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'CITC built a reactive Next.js dashboard with WebSockets for real-time vital alerts, backed by a FHIR-compliant PostgreSQL store and zero-trust end-to-end data encryption.',
              },
            ],
          },
        ],
      },
      results: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Clinical staff reduced patient triage time by 65%, with zero data compliance incidents across two independent SOC 2 Type II audits.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'BioLogistics: Global Cold-Chain IoT Tracking',
      slug: 'coldchain-iot-tracking',
      client: 'BioLogistics International',
      excerpt: 'Real-time temperature and location telemetry gateway for life-saving biological pharmaceuticals.',
      metrics: [
        { label: 'Tracked Shipments', value: '500,000+' },
        { label: 'Temperature Excursions Prevented', value: '35%' },
        { label: 'GPS Precision', value: '< 2m' },
        { label: 'Global Coverage', value: '48 Countries' },
      ],
      challenge: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Shipping sensitive vaccines and cellular therapies across international borders often resulted in undetected temperature excursions during customs delays.',
              },
            ],
          },
        ],
      },
      solution: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'We deployed an IoT streaming gateway using Apache Kafka and TimescaleDB, alerting logistics coordinators instantly via SMS and automated route rerouting when ambient temperatures deviated.',
              },
            ],
          },
        ],
      },
      results: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Reduced pharmaceutical spoilage by 35% and achieved 100% regulatory reporting compliance across FDA and European Medicines Agency audits.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'LuxeRetail: High-Scale Headless Commerce',
      slug: 'enterprise-headless-commerce',
      client: 'LuxeRetail Brands',
      excerpt: 'Headless Next.js storefront delivering 45ms TTFB and flawless Black Friday flash-sale performance.',
      metrics: [
        { label: 'Peak Concurrency', value: '85,000 RPS' },
        { label: 'Average TTFB', value: '45ms' },
        { label: 'Checkout Conversion', value: '+28%' },
        { label: 'Lighthouse Score', value: '98/100' },
      ],
      challenge: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'LuxeRetail’s monolithic e-commerce platform suffered site crashes during holiday marketing campaigns, hurting brand trust and conversion rates.',
              },
            ],
          },
        ],
      },
      solution: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'CITC migrated the storefront to a decoupled Next.js application on Edge caching with a high-throughput inventory reservation engine written in Node.js and Redis.',
              },
            ],
          },
        ],
      },
      results: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Handled an 85,000 RPS Black Friday surge with 100% uptime, boosting overall mobile checkout conversion by 28%.',
              },
            ],
          },
        ],
      },
    },
  ];

  for (const pr of projectsData) {
    await prisma.project.upsert({
      where: { siteId_slug_locale: { siteId: siteMain.id, slug: pr.slug, locale: 'en' } },
      update: {
        title: pr.title,
        client: pr.client,
        excerpt: pr.excerpt,
        metrics: pr.metrics,
        challenge: pr.challenge,
        solution: pr.solution,
        results: pr.results,
        featured: true,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
      },
      create: {
        siteId: siteMain.id,
        locale: 'en',
        title: pr.title,
        slug: pr.slug,
        client: pr.client,
        excerpt: pr.excerpt,
        metrics: pr.metrics,
        challenge: pr.challenge,
        solution: pr.solution,
        results: pr.results,
        featured: true,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    });
  }

  // -------------------------------------------------------------------------
  // 10. BLOG POSTS & CATEGORIES
  // -------------------------------------------------------------------------
  console.log('-> Seeding engineering blog articles...');

  const categories = [
    { name: 'Cloud Architecture', slug: 'cloud-architecture' },
    { name: 'Full-Stack Engineering', slug: 'full-stack-engineering' },
    { name: 'AI & Data Platforms', slug: 'ai-data-platforms' },
    { name: 'Cybersecurity', slug: 'cybersecurity' },
  ];

  for (const c of categories) {
    await prisma.category.upsert({
      where: { siteId_slug_locale: { siteId: siteMain.id, slug: c.slug, locale: 'en' } },
      update: { name: c.name },
      create: { siteId: siteMain.id, name: c.name, slug: c.slug, locale: 'en' },
    });
  }

  const postsData = [
    {
      title: 'Architecting High-Throughput Multi-Tenant Systems with Next.js 15 and PostgreSQL in 2026',
      slug: 'architecting-multi-tenant-microservices-2026',
      excerpt: 'A comprehensive technical deep-dive into row-level tenancy, Caddy on-demand TLS, Redis distributed caching, and zero data leakage.',
      readingTime: 8,
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Building modern multi-tenant enterprise software requires striking a delicate balance between strict security isolation, shared computational efficiency, and operational simplicity. In this architectural breakdown, we share the battle-tested blueprint used across CITC client projects.',
              },
            ],
          },
          {
            type: 'heading',
            attrs: { level: 2 },
            content: [{ type: 'text', text: '1. Strict Site ID Scoping via Prisma Client Extensions' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Never rely on client-supplied site identifiers. Instead, resolve tenant domains at the HTTP middleware layer, verify ownership tokens, and bind site context to request scopes.',
              },
            ],
          },
          {
            type: 'heading',
            attrs: { level: 2 },
            content: [{ type: 'text', text: '2. Dynamic SSL with Caddy On-Demand TLS' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'By coupling Caddy’s on-demand TLS ask endpoint (/internal/tls-ask) with real-time domain verification, new client domains are provisioned with Let’s Encrypt certificates automatically without server restarts.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Zero-Trust Cloud Infrastructure: A Practical Production Blueprint for AWS & Kubernetes',
      slug: 'zero-trust-cloud-infrastructure-aws-kubernetes',
      excerpt: 'How to implement mutual TLS, least-privilege IAM roles, automated secret rotation, and continuous runtime observability.',
      readingTime: 10,
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Perimeter-based security is obsolete. Modern cloud-native engineering demands that every internal service call authenticate and authorize explicitly. Here is how we enforce zero-trust policies inside production EKS clusters.',
              },
            ],
          },
        ],
      },
    },
    {
      title: 'Deploying Enterprise Generative AI with RAG and Local Vector Stores: Latency & Governance Guide',
      slug: 'deploying-enterprise-generative-ai-rag-guide',
      excerpt: 'Overcoming hallucination and data sovereignty concerns by pairing PostgreSQL pgvector with private local embeddings.',
      readingTime: 7,
      body: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Deploying generative AI in regulated industries requires deterministic safeguards. We detail our hybrid chunking strategy, semantic vector search, and automated PII scrubbing protocols.',
              },
            ],
          },
        ],
      },
    },
  ];

  for (const post of postsData) {
    await prisma.post.upsert({
      where: { siteId_slug_locale: { siteId: siteMain.id, slug: post.slug, locale: 'en' } },
      update: {
        title: post.title,
        excerpt: post.excerpt,
        body: post.body,
        readingTime: post.readingTime,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
        featured: true,
      },
      create: {
        siteId: siteMain.id,
        locale: 'en',
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        body: post.body,
        readingTime: post.readingTime,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
        featured: true,
      },
    });
  }

  // -------------------------------------------------------------------------
  // 11. CAREERS / JOB POSTINGS
  // -------------------------------------------------------------------------
  console.log('-> Seeding job postings...');

  const jobsData = [
    {
      title: 'Senior Full-Stack Engineer (Next.js / Node.js)',
      slug: 'senior-full-stack-engineer-nextjs-nodejs',
      department: 'Engineering',
      location: 'Ahmedabad, India (Hybrid / Remote)',
      type: 'Full-Time',
      experience: '5+ Years',
      salary: '₹18,00,000 – ₹28,00,000 INR per annum',
      description: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'We are seeking an experienced Senior Full-Stack Engineer to lead the architecture and delivery of high-throughput web applications. You will work directly with modern TypeScript, Next.js App Router, NestJS, and PostgreSQL.',
              },
            ],
          },
        ],
      },
      requirements: [
        '5+ years building production-grade web applications in TypeScript',
        'Deep understanding of Next.js 14/15, React 19, server actions, and SSR optimization',
        'Strong expertise in PostgreSQL indexing, schema migrations, and query tuning',
        'Familiarity with Docker, Kubernetes, and automated CI/CD workflows',
      ],
      benefits: [
        'Competitive compensation with annual performance bonuses',
        'Comprehensive health insurance for employee and immediate family',
        'Flexible hybrid work arrangements and top-tier MacBook equipment',
        'Annual conference and professional certification learning budget',
      ],
    },
    {
      title: 'Lead Cloud & DevOps Architect (AWS / Kubernetes)',
      slug: 'lead-devops-cloud-architect-kubernetes',
      department: 'Cloud & Infrastructure',
      location: 'Remote (India / Global)',
      type: 'Full-Time',
      experience: '7+ Years',
      salary: '₹25,00,000 – ₹40,00,000 INR per annum',
      description: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Lead our cloud platform practice. You will be responsible for designing resilient, multi-region Kubernetes topologies, infrastructure-as-code automation, and zero-trust security hardening across enterprise accounts.',
              },
            ],
          },
        ],
      },
      requirements: [
        '7+ years architecting enterprise AWS / GCP cloud environments',
        'Hands-on expertise with Terraform, Helm, and GitOps (ArgoCD)',
        'Extensive experience with Kubernetes cluster security and service mesh (Istio/Linkerd)',
        'Demonstrated track record of achieving 99.99%+ SLA reliability in production',
      ],
      benefits: [
        'High-impact leadership role shaping enterprise cloud practices',
        'Work from anywhere with home office setup reimbursement',
        'Comprehensive family wellness benefits and flexible PTO',
      ],
    },
    {
      title: 'Senior Product Designer (UI/UX & Design Systems)',
      slug: 'senior-product-designer-uiux',
      department: 'Product & Design',
      location: 'Ahmedabad, India (On-site / Hybrid)',
      type: 'Full-Time',
      experience: '4+ Years',
      salary: '₹14,00,000 – ₹22,00,000 INR per annum',
      description: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Join our design studio to create intuitive, clean, and accessible interfaces for enterprise software and high-conversion web platforms. You will manage our core design tokens and Figma libraries.',
              },
            ],
          },
        ],
      },
      requirements: [
        '4+ years designing complex SaaS products and enterprise web apps',
        'Mastery of Figma, design systems, tokens, and auto-layout',
        'Strong grasp of WCAG 2.1 AA accessibility guidelines and responsive UX patterns',
        'Ability to communicate technical design decisions clearly with engineering teams',
      ],
      benefits: [
        'Creative freedom in defining modern design languages',
        'State-of-the-art Apple workspace and creative software licenses',
        'Generous paid time off and performance incentive plans',
      ],
    },
  ];

  for (const j of jobsData) {
    await prisma.job.upsert({
      where: { siteId_slug_locale: { siteId: siteMain.id, slug: j.slug, locale: 'en' } },
      update: {
        title: j.title,
        department: j.department,
        location: j.location,
        type: j.type,
        experience: j.experience,
        salary: j.salary,
        body: j.description,
        isRemote: j.location.includes('Remote'),
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
      },
      create: {
        siteId: siteMain.id,
        locale: 'en',
        title: j.title,
        slug: j.slug,
        department: j.department,
        location: j.location,
        type: j.type,
        experience: j.experience,
        salary: j.salary,
        body: j.description,
        isRemote: j.location.includes('Remote'),
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    });
  }

  // -------------------------------------------------------------------------
  // 12. TEAM MEMBERS
  // -------------------------------------------------------------------------
  console.log('-> Seeding leadership and engineering team...');

  const teamData = [
    {
      name: 'Ankur Sharma',
      slug: 'ankur-sharma',
      designation: 'Chief Executive Officer & Founder',
      bio: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Over 16 years leading enterprise digital transformation, cloud architecture, and building world-class engineering teams.' }] }] },
    },
    {
      name: 'Priya Patel',
      slug: 'priya-patel',
      designation: 'Chief Technology Officer & Lead Architect',
      bio: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Former principal architect specializing in distributed microservices, high-scale database topologies, and zero-trust security.' }] }] },
    },
    {
      name: 'Vikram Mehta',
      slug: 'vikram-mehta',
      designation: 'VP of Cloud Infrastructure & DevOps',
      bio: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Kubernetes specialist and cloud strategist with extensive experience delivering multi-region AWS and Azure solutions.' }] }] },
    },
    {
      name: 'Neha Desai',
      slug: 'neha-desai',
      designation: 'Head of Product Design & User Experience',
      bio: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Human-centered design advocate with 10+ years shaping intuitive enterprise applications and design system tokens.' }] }] },
    },
  ];

  for (const t of teamData) {
    await prisma.teamMember.upsert({
      where: { siteId_slug_locale: { siteId: siteMain.id, slug: t.slug, locale: 'en' } },
      update: {
        name: t.name,
        designation: t.designation,
        bio: t.bio,
      },
      create: {
        siteId: siteMain.id,
        locale: 'en',
        name: t.name,
        slug: t.slug,
        designation: t.designation,
        bio: t.bio,
      },
    });
  }

  // -------------------------------------------------------------------------
  // 13. CLIENT TESTIMONIALS
  // -------------------------------------------------------------------------
  console.log('-> Seeding client testimonials...');

  const testimonialsData = [
    {
      name: 'David Miller',
      designation: 'VP of Engineering',
      company: 'FinScale Global',
      quote: 'CITC delivered our core neo-banking ledger on time and with zero security compromises. Their engineering rigor and architecture discipline are second to none.',
      rating: 5,
    },
    {
      name: 'Dr. Sarah Jenkins',
      designation: 'Chief Medical Officer',
      company: 'HealthFirst USA',
      quote: 'The remote patient monitoring dashboard built by CITC helped our clinical staff triage patients 65% faster. The HIPAA compliance and data integrity were flawless.',
      rating: 5,
    },
    {
      name: 'Mark Vandenberg',
      designation: 'Director of Supply Operations',
      company: 'BioLogistics International',
      quote: 'CITC’s IoT gateway gave us complete real-time temperature visibility across our international cold-chain shipments, saving over $2M in biological spoilage.',
      rating: 5,
    },
  ];

  for (const tm of testimonialsData) {
    const existing = await prisma.testimonial.findFirst({
      where: { siteId: siteMain.id, name: tm.name, company: tm.company },
    });
    if (existing) {
      await prisma.testimonial.update({
        where: { id: existing.id },
        data: {
          designation: tm.designation,
          quote: tm.quote,
          rating: tm.rating,
        },
      });
    } else {
      await prisma.testimonial.create({
        data: {
          siteId: siteMain.id,
          name: tm.name,
          designation: tm.designation,
          company: tm.company,
          quote: tm.quote,
          rating: tm.rating,
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // 14. FORMS
  // -------------------------------------------------------------------------
  console.log('-> Seeding interactive lead and contact forms...');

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

  console.log('✅ Comprehensive database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
