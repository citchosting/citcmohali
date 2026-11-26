// packages/shared/src/sections/registry.ts
import type { SectionDefinition, SectionType, SectionSettings } from './types.js';

export const DEFAULT_SECTION_SETTINGS: SectionSettings = {
  width: 'container',
  align: 'left',
  paddingTop: 'md',
  paddingBottom: 'md',
  textTone: 'auto',
  animation: 'none',
  visibility: { mobile: true, tablet: true, desktop: true },
};

export const SECTION_DEFINITIONS: Record<SectionType, SectionDefinition> = {
  hero: {
    type: 'hero',
    title: 'Hero Banner',
    description: 'High-impact top section with heading, call to actions, badges, and media visuals.',
    category: 'heroes',
    variants: [
      { id: 'split-left', label: 'Split (Text Left, Image Right)' },
      { id: 'split-right', label: 'Split (Image Left, Text Right)' },
      { id: 'centered', label: 'Centered Minimal' },
      { id: 'video-bg', label: 'Full Width Video Background' },
      { id: 'animated-text', label: 'Animated / Typing Headline' },
      { id: 'with-form', label: 'Lead Capture Form in Hero' },
      { id: 'with-counselling-form', label: 'Hero with Counselling Form' },
    ],
    defaultVariant: 'split-left',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS, paddingTop: 'lg', paddingBottom: 'lg' },
    defaultContent: {
      eyebrow: '⚡ Enterprise Digital Solutions',
      title: 'Architecting Scalable Software & Cloud Infrastructure',
      highlightWord: 'Cloud Infrastructure',
      subtitle:
        'CITC empowers global enterprises with resilient digital platforms, modern cloud migrations, and mission-critical engineering.',
      primaryCta: { label: 'Explore Services', url: '/services', target: '_self' },
      secondaryCta: { label: 'Get in Touch', url: '/contact', target: '_self' },
      imageUrl: '/placeholder/hero-datacenter.jpg',
      badgeText: 'ISO 27001 Certified • AWS Advanced Partner',
      stats: [
        { label: 'Uptime SLA', value: '99.99%' },
        { label: 'Projects Delivered', value: '250+' },
        { label: 'Client Retention', value: '98%' },
      ],
    },
    fields: [
      { name: 'eyebrow', label: 'Eyebrow Tag', widget: 'text' },
      { name: 'title', label: 'Headline Title', widget: 'text' },
      { name: 'highlightWord', label: 'Highlighted Accent Words', widget: 'text' },
      { name: 'subtitle', label: 'Subtitle Description', widget: 'textarea' },
      { name: 'imageUrl', label: 'Hero Image / Graphic', widget: 'media' },
      { name: 'badgeText', label: 'Trust Badges Text', widget: 'text' },
      {
        name: 'primaryCta',
        label: 'Primary Call to Action',
        widget: 'link',
        fields: [
          { name: 'label', label: 'Button Label', widget: 'text' },
          { name: 'url', label: 'Button Target URL', widget: 'text' },
        ],
      },
      {
        name: 'secondaryCta',
        label: 'Secondary Call to Action',
        widget: 'link',
        fields: [
          { name: 'label', label: 'Button Label', widget: 'text' },
          { name: 'url', label: 'Button Target URL', widget: 'text' },
        ],
      },
    ],
  },

  'logo-strip': {
    type: 'logo-strip',
    title: 'Client / Partner Logo Strip',
    description: 'Horizontal marquee or grid displaying enterprise clients and technology partners.',
    category: 'social-proof',
    variants: [
      { id: 'marquee', label: 'Continuous Infinite Marquee' },
      { id: 'static-grid', label: 'Clean Static Grid' },
    ],
    defaultVariant: 'marquee',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS, paddingTop: 'sm', paddingBottom: 'sm' },
    defaultContent: {
      headline: 'Trusted by visionary enterprises across 18 countries',
      source: { mode: 'featured', limit: 12 },
      logos: [
        { name: 'Apex Telecom', url: 'https://example.com' },
        { name: 'Nordic Bank', url: 'https://example.com' },
        { name: 'BioGenix Labs', url: 'https://example.com' },
        { name: 'Stratum Cloud', url: 'https://example.com' },
        { name: 'Vanguard Retail', url: 'https://example.com' },
      ],
    },
    fields: [
      { name: 'headline', label: 'Top Small Headline', widget: 'text' },
      { name: 'source', label: 'Collection Source', widget: 'collection-picker', collection: 'clients' },
    ],
  },

  'services-grid': {
    type: 'services-grid',
    title: 'Services & Capabilities Grid',
    description: 'Dynamic grid or bento box highlighting core services with icons and links.',
    category: 'collections',
    variants: [
      { id: 'cards', label: 'Modern 3-Column Cards' },
      { id: 'bento', label: 'Bento Box Asymmetrical Grid' },
      { id: 'icon-list', label: 'Detailed Icon List' },
      { id: 'carousel', label: 'Interactive Carousel' },
    ],
    defaultVariant: 'cards',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Our Core Capabilities',
        title: 'End-to-End Technology Services for Modern Enterprises',
        subtitle: 'From enterprise cloud infrastructure to custom AI workflows, we turn vision into production scale.',
        align: 'center',
      },
    },
    defaultContent: {
      source: { mode: 'latest', limit: 6 },
      columns: 3,
      showExcerpt: true,
      showArrow: true,
      items: [
        {
          title: 'Custom Software Engineering',
          excerpt: 'Scalable microservices, distributed architectures, and web applications built in Node, Go, and React.',
          icon: 'Code',
          url: '/services/software-development',
        },
        {
          title: 'Cloud Architecture & DevOps',
          excerpt: 'AWS, Azure, and Kubernetes multi-cloud infrastructure with automated GitOps pipelines.',
          icon: 'Cloud',
          url: '/services/cloud-solutions',
        },
        {
          title: 'Cybersecurity & Compliance',
          excerpt: 'Zero-trust architecture, penetration testing, and ISO 27001 regulatory compliance.',
          icon: 'Shield',
          url: '/services/cybersecurity',
        },
      ],
    },
    fields: [
      { name: 'source', label: 'Service Source', widget: 'collection-picker', collection: 'services' },
      {
        name: 'columns',
        label: 'Grid Columns',
        widget: 'select',
        options: [
          { label: '2 Columns', value: '2' },
          { label: '3 Columns', value: '3' },
          { label: '4 Columns', value: '4' },
        ],
      },
      { name: 'showExcerpt', label: 'Show Service Excerpt', widget: 'toggle' },
    ],
  },

  'about-intro': {
    type: 'about-intro',
    title: 'About Company Intro',
    description: 'Narrative overview with key milestones, bullet points, and team photography.',
    category: 'content',
    variants: [
      { id: 'image-right', label: 'Text Left, Image Right' },
      { id: 'image-left', label: 'Image Left, Text Right' },
      { id: 'collage', label: 'Multi-Image Floating Collage' },
    ],
    defaultVariant: 'image-right',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      eyebrow: 'Who We Are',
      title: 'Pioneering Enterprise IT Innovations Since 2008',
      text: 'CITC is an engineering-first technology powerhouse. We partner with Fortune 500 corporations and scale-ups to solve complex architectural challenges.',
      bullets: [
        'Dedicated team of 150+ senior software architects and cloud engineers',
        'Headquartered in India with client operations in Singapore and London',
        'Proven track record across finance, healthcare, and logistics',
      ],
      ctaLabel: 'Learn More About CITC',
      ctaUrl: '/about',
      imageUrl: '/placeholder/about-office.jpg',
      badgeNumber: '16+',
      badgeLabel: 'Years of Excellence',
    },
    fields: [
      { name: 'eyebrow', label: 'Eyebrow', widget: 'text' },
      { name: 'title', label: 'Title', widget: 'text' },
      { name: 'text', label: 'Main Description', widget: 'textarea' },
      { name: 'imageUrl', label: 'Illustration / Photo', widget: 'media' },
      { name: 'badgeNumber', label: 'Experience Number', widget: 'text' },
      { name: 'badgeLabel', label: 'Experience Label', widget: 'text' },
    ],
  },

  stats: {
    type: 'stats',
    title: 'Key Metrics & Numbers',
    description: 'Row of animated statistics with numbers, suffixes, and descriptions.',
    category: 'social-proof',
    variants: [
      { id: 'cards', label: 'Boxed Stat Cards' },
      { id: 'inline', label: 'Clean Inline Minimal' },
      { id: 'with-bg', label: 'Solid Accent Background Banner' },
    ],
    defaultVariant: 'cards',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      items: [
        { value: '250+', label: 'Enterprise Deployments', icon: 'CheckCircle' },
        { value: '99.99%', label: 'Guaranteed System Uptime', icon: 'Activity' },
        { value: '150+', label: 'Senior Engineers & Specialists', icon: 'Users' },
        { value: '18', label: 'Countries Served Worldwide', icon: 'Globe' },
      ],
    },
    fields: [
      {
        name: 'items',
        label: 'Stat Counters',
        widget: 'repeater',
        fields: [
          { name: 'value', label: 'Metric Value (e.g. 99.99%)', widget: 'text' },
          { name: 'label', label: 'Metric Description', widget: 'text' },
        ],
      },
    ],
  },

  features: {
    type: 'features',
    title: 'Features & Why Choose Us',
    description: 'Highlight competitive advantages, technical pillars, and value propositions.',
    category: 'content',
    variants: [
      { id: 'grid', label: '3-Column Feature Cards' },
      { id: 'alternating', label: 'Alternating Left-Right Rows' },
      { id: 'checklist', label: 'Compact Checklist Format' },
    ],
    defaultVariant: 'grid',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Why CITC',
        title: 'Engineering Rigor Meets Agile Innovation',
        subtitle: 'We engineer software with the highest standards of maintainability, performance, and security.',
        align: 'center',
      },
    },
    defaultContent: {
      items: [
        {
          title: 'Zero-Debt Engineering',
          description: 'Every codebase is built with strict TypeScript, comprehensive automated tests, and modular contracts.',
          icon: 'Code2',
        },
        {
          title: 'Enterprise Security by Default',
          description: 'SOC 2, ISO 27001, and GDPR compliant architectures designed from day zero.',
          icon: 'Lock',
        },
        {
          title: 'Predictable Velocity',
          description: 'Transparent 2-week sprint cycles with live staging environments and deterministic deliverables.',
          icon: 'Gauge',
        },
      ],
    },
    fields: [
      {
        name: 'items',
        label: 'Feature Items',
        widget: 'repeater',
        fields: [
          { name: 'title', label: 'Feature Title', widget: 'text' },
          { name: 'description', label: 'Description', widget: 'textarea' },
          { name: 'icon', label: 'Lucide Icon Name', widget: 'text' },
        ],
      },
    ],
  },

  process: {
    type: 'process',
    title: 'Delivery Process & Methodology',
    description: 'Step-by-step roadmap demonstrating how engagements are executed.',
    category: 'content',
    variants: [
      { id: 'steps-horizontal', label: 'Horizontal Stepper (1-4)' },
      { id: 'timeline-vertical', label: 'Vertical Timeline' },
      { id: 'numbered-cards', label: 'Numbered Gradient Cards' },
    ],
    defaultVariant: 'steps-horizontal',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'How We Work',
        title: 'Deterministic 4-Stage Delivery Framework',
        align: 'center',
      },
    },
    defaultContent: {
      steps: [
        {
          number: '01',
          title: 'Discovery & Architecture Blueprint',
          text: 'Technical feasibility analysis, schema design, and cloud architecture roadmap.',
        },
        {
          number: '02',
          title: 'Rapid Prototyping & MVP Validation',
          text: 'Interactive UI prototypes and core API spikes validated in real conditions.',
        },
        {
          number: '03',
          title: 'Production Build & Rigorous QA',
          text: 'Modular microservice development, CI/CD automated test suites, and security scans.',
        },
        {
          number: '04',
          title: 'Enterprise Deployment & 24/7 SRE',
          text: 'Zero-downtime deployment, observability dashboards, and ongoing SRE operations.',
        },
      ],
    },
    fields: [
      {
        name: 'steps',
        label: 'Workflow Steps',
        widget: 'repeater',
        fields: [
          { name: 'number', label: 'Step Index', widget: 'text' },
          { name: 'title', label: 'Step Title', widget: 'text' },
          { name: 'text', label: 'Step Description', widget: 'textarea' },
        ],
      },
    ],
  },

  industries: {
    type: 'industries',
    title: 'Industries We Serve',
    description: 'Grid of domain specializations (Fintech, Healthcare, Logistics, SaaS).',
    category: 'collections',
    variants: [
      { id: 'grid', label: 'Square Industry Tiles' },
      { id: 'carousel', label: 'Swipeable Carousel' },
    ],
    defaultVariant: 'grid',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Vertical Expertise',
        title: 'Deep Domain Knowledge Across Regulated Sectors',
        align: 'center',
      },
    },
    defaultContent: {
      source: { mode: 'latest', limit: 4 },
      items: [
        {
          title: 'Banking & Financial Services',
          excerpt: 'PCI-DSS compliant payment gateways, core ledger systems, and fraud prevention pipelines.',
          icon: 'Landmark',
          url: '/industries/fintech',
        },
        {
          title: 'Healthcare & Life Sciences',
          excerpt: 'HIPAA-compliant patient portals, telemetry data ingestion, and EHR system integrations.',
          icon: 'HeartPulse',
          url: '/industries/healthcare',
        },
        {
          title: 'Supply Chain & Logistics',
          excerpt: 'Real-time fleet tracking, automated warehouse dispatch, and EDI ERP connectivity.',
          icon: 'Truck',
          url: '/industries/logistics',
        },
        {
          title: 'Retail & Modern E-Commerce',
          excerpt: 'Headless storefronts, distributed inventory management, and omnichannel POS syncing.',
          icon: 'ShoppingBag',
          url: '/industries/retail',
        },
      ],
    },
    fields: [
      { name: 'source', label: 'Source', widget: 'collection-picker', collection: 'industries' },
    ],
  },

  portfolio: {
    type: 'portfolio',
    title: 'Case Studies & Portfolio',
    description: 'Showcase of delivered enterprise projects with metrics and technology filters.',
    category: 'collections',
    variants: [
      { id: 'grid-filter', label: 'Filtered Cards with Industry Tabs' },
      { id: 'masonry', label: 'Masonry Visual Grid' },
      { id: 'featured-large', label: 'Large Hero Showcase' },
    ],
    defaultVariant: 'grid-filter',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Our Work',
        title: 'Engineered for Performance, Proven in Production',
        align: 'center',
      },
    },
    defaultContent: {
      source: { mode: 'featured', limit: 6 },
      items: [
        {
          title: 'High-Frequency FinTech Processing Hub',
          client: 'Apex Global Financial',
          metric: '10x Throughput Increase',
          coverUrl: '/placeholder/portfolio-fintech.jpg',
          url: '/projects/apex-fintech',
        },
        {
          title: 'Multi-Tenant Cloud Telemedicine Platform',
          client: 'HealthPulse Network',
          metric: '1.2M Active Consultations',
          coverUrl: '/placeholder/portfolio-health.jpg',
          url: '/projects/healthpulse',
        },
        {
          title: 'Automated Global Freight Logistics Engine',
          client: 'AeroTrans Logistics',
          metric: '38% Fuel Route Optimization',
          coverUrl: '/placeholder/portfolio-logistics.jpg',
          url: '/projects/aerotrans',
        },
      ],
    },
    fields: [
      { name: 'source', label: 'Project Source', widget: 'collection-picker', collection: 'projects' },
    ],
  },

  'tech-stack': {
    type: 'tech-stack',
    title: 'Technology Stack & Ecosystem',
    description: 'Categorized technologies, frameworks, and cloud cloud platforms.',
    category: 'content',
    variants: [
      { id: 'tabs-by-category', label: 'Tabbed Categories (Frontend, Backend, Cloud, AI)' },
      { id: 'logo-grid', label: 'Clean Monochromatic Logo Grid' },
      { id: 'marquee', label: 'Animated Continuous Ribbon' },
    ],
    defaultVariant: 'tabs-by-category',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Technology Arsenal',
        title: 'Modern, Battle-Tested Engineering Stacks',
        align: 'center',
      },
    },
    defaultContent: {
      source: { mode: 'latest', limit: 16 },
      categories: [
        {
          name: 'Cloud & Infrastructure',
          items: ['AWS', 'Google Cloud', 'Kubernetes', 'Terraform', 'Docker', 'Cloudflare'],
        },
        {
          name: 'Backend & Data',
          items: ['Node.js', 'Go', 'Python', 'PostgreSQL', 'Redis', 'Kafka'],
        },
        {
          name: 'Frontend & Mobile',
          items: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'React Native', 'Flutter'],
        },
      ],
    },
    fields: [
      { name: 'source', label: 'Tech Source', widget: 'collection-picker', collection: 'technologies' },
    ],
  },

  testimonials: {
    type: 'testimonials',
    title: 'Client Testimonials & Reviews',
    description: 'Quotes, client credentials, ratings, and video endorsements.',
    category: 'social-proof',
    variants: [
      { id: 'grid', label: '3-Column Review Cards' },
      { id: 'carousel', label: 'Single Slide Testimonial Slider' },
      { id: 'single-large', label: 'Large Featured Quote with Photo' },
    ],
    defaultVariant: 'grid',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Client Endorsements',
        title: 'What Enterprise Leaders Say About CITC',
        align: 'center',
      },
    },
    defaultContent: {
      source: { mode: 'latest', limit: 3 },
      items: [
        {
          quote:
            'CITC overhauled our legacy banking middleware in under 6 months with zero operational downtime. Their engineering standards are second to none.',
          name: 'Marcus Vance',
          designation: 'CTO, Nordic Financial Corp',
          rating: 5,
        },
        {
          quote:
            'The cloud architecture and Kubernetes setup designed by CITC reduced our AWS hosting expenses by 42% while tripling our peak request capacity.',
          name: 'Elena Rostova',
          designation: 'VP of Engineering, Stratum Cloud',
          rating: 5,
        },
        {
          quote:
            'Partnering with CITC feels like having a dedicated tier-1 Silicon Valley engineering department on tap. Reliable, responsive, and exceptionally talented.',
          name: 'David Chen',
          designation: 'Founder & CEO, NexaRetail',
          rating: 5,
        },
      ],
    },
    fields: [
      { name: 'source', label: 'Source', widget: 'collection-picker', collection: 'testimonials' },
    ],
  },

  team: {
    type: 'team',
    title: 'Leadership & Engineering Team',
    description: 'Profiles of key company leaders, architects, and directors.',
    category: 'content',
    variants: [
      { id: 'grid', label: '4-Column Profile Grid' },
      { id: 'carousel', label: 'Horizontal Team Carousel' },
    ],
    defaultVariant: 'grid',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Our Leaders',
        title: 'Engineered by Seasoned Industry Pioneers',
        align: 'center',
      },
    },
    defaultContent: {
      source: { mode: 'latest', limit: 4 },
      items: [
        {
          name: 'Rajesh Sharma',
          designation: 'Chief Executive Officer',
          bio: '20+ years steering international digital transformations and enterprise software delivery.',
          photoUrl: '/placeholder/team-1.jpg',
        },
        {
          name: 'Ananya Gupta',
          designation: 'Chief Technology Officer',
          bio: 'Former principal architect at Microsoft, specialist in distributed databases and cloud security.',
          photoUrl: '/placeholder/team-2.jpg',
        },
        {
          name: 'Vikram Mehta',
          designation: 'VP of Cloud Infrastructure',
          bio: 'AWS Certified Solutions Architect Fellow and Kubernetes contributor.',
          photoUrl: '/placeholder/team-3.jpg',
        },
        {
          name: 'Sarah Jenkins',
          designation: 'Head of Global Delivery',
          bio: 'Agile enterprise transformation veteran overseeing multi-region agile squads.',
          photoUrl: '/placeholder/team-4.jpg',
        },
      ],
    },
    fields: [
      { name: 'source', label: 'Source', widget: 'collection-picker', collection: 'team' },
    ],
  },

  pricing: {
    type: 'pricing',
    title: 'Pricing & Engagement Models',
    description: 'Transparent engagement models (Dedicated Squad, Fixed Scope, Staff Augmentation).',
    category: 'content',
    variants: [
      { id: 'cards', label: 'Tiered Pricing Cards with Highlight' },
      { id: 'comparison-table', label: 'Feature Comparison Matrix' },
    ],
    defaultVariant: 'cards',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Flexible Engagement',
        title: 'Transparent Pricing Tailored to Your Scale',
        align: 'center',
      },
    },
    defaultContent: {
      source: { mode: 'latest', limit: 3 },
      items: [
        {
          name: 'Dedicated Squad',
          price: 'Custom Monthly',
          description: 'Autonomous full-stack engineering squad tailored to your product roadmap.',
          highlighted: false,
          features: ['Full Scrum squad', 'Sprint demos every 2 weeks', 'Direct Slack & Jira integration', 'Scale up/down on demand'],
          ctaLabel: 'Request Team Spec',
          ctaUrl: '/contact',
        },
        {
          name: 'Project-Based Fixed Scope',
          price: 'Milestone-Based',
          description: 'Deterministic architecture, deliverables, and timeline with fixed budgetary caps.',
          highlighted: true,
          features: ['Guaranteed completion date', 'Fixed cost protection', 'Comprehensive SLA warranty', 'Architecture documentation'],
          ctaLabel: 'Get Scope Estimate',
          ctaUrl: '/contact',
        },
        {
          name: 'Enterprise Advisory & SRE',
          price: 'Retainer',
          description: '24/7 mission-critical site reliability, cloud audits, and architectural steering.',
          highlighted: false,
          features: ['15-minute emergency response', 'Quarterly security audits', 'Cost optimization roadmap', 'C-suite advisory'],
          ctaLabel: 'Consult Enterprise Team',
          ctaUrl: '/contact',
        },
      ],
    },
    fields: [
      { name: 'source', label: 'Source', widget: 'collection-picker', collection: 'pricing' },
    ],
  },

  'cta-banner': {
    type: 'cta-banner',
    title: 'Call to Action Banner',
    description: 'High-conversion banner driving users to contact, schedule calls, or download assets.',
    category: 'cta',
    variants: [
      { id: 'gradient', label: 'Vibrant Brand Gradient' },
      { id: 'split', label: 'Split (Text Left, Button & Stats Right)' },
      { id: 'simple', label: 'Minimalist Clean Surface' },
      { id: 'with-image', label: 'With Background Graphic' },
    ],
    defaultVariant: 'gradient',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      title: 'Ready to build high-scale digital software?',
      text: 'Schedule an initial discovery consultation with our principal architects. No commitment, just pragmatic engineering insight.',
      primaryButton: { label: 'Schedule Architecture Call', url: '/contact' },
      secondaryButton: { label: 'Explore Case Studies', url: '/projects' },
    },
    fields: [
      { name: 'title', label: 'Banner Title', widget: 'text' },
      { name: 'text', label: 'Supporting Description', widget: 'textarea' },
      {
        name: 'primaryButton',
        label: 'Primary Button',
        widget: 'link',
        fields: [
          { name: 'label', label: 'Button Text', widget: 'text' },
          { name: 'url', label: 'Target URL', widget: 'text' },
        ],
      },
    ],
  },

  'blog-latest': {
    type: 'blog-latest',
    title: 'Latest Insights & Engineering Articles',
    description: 'Fresh engineering articles, whitepapers, and technical case breakdowns.',
    category: 'collections',
    variants: [
      { id: 'cards', label: '3-Column Article Cards' },
      { id: 'featured+list', label: 'Hero Featured Post + List' },
      { id: 'list', label: 'Clean List with Dates' },
    ],
    defaultVariant: 'cards',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Engineering Insights',
        title: 'Deep Dives into Cloud, Microservices, and AI',
        align: 'center',
      },
    },
    defaultContent: {
      source: { mode: 'latest', limit: 3 },
      items: [
        {
          title: 'Scaling Distributed PostgreSQL Across Multiple Cloud Regions',
          excerpt: 'How we achieved sub-5ms read latency while guaranteeing multi-master failover.',
          date: 'Nov 2026',
          category: 'Cloud Engineering',
          readTime: '6 min read',
          url: '/posts/scaling-postgresql',
        },
        {
          title: 'Zero-Trust Architecture for FinTech: Lessons from Production',
          excerpt: 'Implementing mutual TLS and automated key rotation across 500+ microservices.',
          date: 'Oct 2026',
          category: 'Cybersecurity',
          readTime: '8 min read',
          url: '/posts/zero-trust-fintech',
        },
        {
          title: 'Why Next.js 15 and Server Components Transform Enterprise Web',
          excerpt: 'Analysis of Core Web Vitals, streaming SSR, and edge cache invalidation.',
          date: 'Oct 2026',
          category: 'Frontend Architecture',
          readTime: '5 min read',
          url: '/posts/nextjs-15-enterprise',
        },
      ],
    },
    fields: [
      { name: 'source', label: 'Post Source', widget: 'collection-picker', collection: 'posts' },
    ],
  },

  faq: {
    type: 'faq',
    title: 'Frequently Asked Questions',
    description: 'Accessible accordion or two-column answers generating FAQPage schema.',
    category: 'content',
    variants: [
      { id: 'accordion', label: 'Interactive Accordion' },
      { id: 'two-column', label: 'Side-by-Side Two Columns' },
    ],
    defaultVariant: 'accordion',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Common Inquiries',
        title: 'Frequently Asked Questions',
        align: 'center',
      },
    },
    defaultContent: {
      source: { mode: 'latest', limit: 6 },
      items: [
        {
          question: 'What engagement models does CITC support?',
          answer:
            'We provide dedicated squads (time & materials), fixed-scope milestone deliverables, and staff augmentation. We tailor the contract structure to your organizational governance.',
        },
        {
          question: 'How do you ensure enterprise IP and code security?',
          answer:
            'All intellectual property is 100% owned by the client upon payment. We operate under stringent non-disclosure agreements, secure VPN/VDI workstations, and ISO 27001 processes.',
        },
        {
          question: 'Can your team work across US and European time zones?',
          answer:
            'Yes. Our distributed delivery squads maintain a guaranteed 4-hour live overlap window with US Eastern, Pacific, and UK/Central European timezones for daily standups.',
        },
        {
          question: 'What is your technology stack specialization?',
          answer:
            'We specialize in TypeScript (Node/React/Next.js), Go, Python, cloud architectures (AWS/GCP/Azure), Kubernetes, and modern PostgreSQL/Redis database engines.',
        },
      ],
    },
    fields: [
      { name: 'source', label: 'FAQ Source', widget: 'collection-picker', collection: 'faqs' },
    ],
  },

  timeline: {
    type: 'timeline',
    title: 'Company Timeline & Milestones',
    description: 'Year-by-year history of company growth and key achievements.',
    category: 'content',
    variants: [
      { id: 'vertical', label: 'Vertical Alternating Roadmap' },
      { id: 'horizontal', label: 'Horizontal Milestone Line' },
    ],
    defaultVariant: 'vertical',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      items: [
        { year: '2008', title: 'CITC Founded', text: 'Established with a focus on enterprise software and training.' },
        { year: '2015', title: 'Global Cloud Practice', text: 'Expanded operations to AWS and multi-cloud architectural consulting.' },
        { year: '2020', title: 'ISO 27001 & Enterprise Growth', text: 'Surpassed 100 enterprise clients across Europe and North America.' },
        { year: '2026', title: 'CITC Sapphire Platform', text: 'Launched flagship multi-site cloud CMS and modern digital experience suite.' },
      ],
    },
    fields: [
      {
        name: 'items',
        label: 'Milestones',
        widget: 'repeater',
        fields: [
          { name: 'year', label: 'Year / Milestone', widget: 'text' },
          { name: 'title', label: 'Title', widget: 'text' },
          { name: 'text', label: 'Description', widget: 'textarea' },
        ],
      },
    ],
  },

  tabs: {
    type: 'tabs',
    title: 'Interactive Tabbed Content',
    description: 'Multi-tab content switcher for features, solutions, or specifications.',
    category: 'content',
    variants: [
      { id: 'horizontal', label: 'Top Horizontal Tabs' },
      { id: 'vertical', label: 'Side Vertical Tabs' },
    ],
    defaultVariant: 'horizontal',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      tabs: [
        { label: 'Architecture', title: 'High-Resilience Cloud Architecture', text: 'Designed for zero single-point-of-failure with automated multi-zone replication.' },
        { label: 'Security', title: 'Zero-Trust Defense Systems', text: 'End-to-end payload encryption with automatic TLS cert rotations and IAM scoping.' },
        { label: 'Compliance', title: 'Global Regulatory Adherence', text: 'Full support for GDPR, HIPAA, SOC 2, and localized data sovereignty guidelines.' },
      ],
    },
    fields: [
      {
        name: 'tabs',
        label: 'Tabs',
        widget: 'repeater',
        fields: [
          { name: 'label', label: 'Tab Label', widget: 'text' },
          { name: 'title', label: 'Heading', widget: 'text' },
          { name: 'text', label: 'Description', widget: 'textarea' },
        ],
      },
    ],
  },

  gallery: {
    type: 'gallery',
    title: 'Image Gallery & Showcase',
    description: 'Responsive media gallery with lightbox support and caption overlays.',
    category: 'content',
    variants: [
      { id: 'grid', label: 'Equal Aspect Grid' },
      { id: 'masonry', label: 'Dynamic Masonry' },
      { id: 'carousel', label: 'Swipeable Carousel' },
    ],
    defaultVariant: 'grid',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      images: [
        { url: '/placeholder/gallery-1.jpg', caption: 'Engineering Workspace' },
        { url: '/placeholder/gallery-2.jpg', caption: 'Architecture Hackathon' },
        { url: '/placeholder/gallery-3.jpg', caption: 'Global SRE Operations' },
      ],
    },
    fields: [
      {
        name: 'images',
        label: 'Gallery Images',
        widget: 'repeater',
        fields: [
          { name: 'url', label: 'Image URL', widget: 'media' },
          { name: 'caption', label: 'Caption', widget: 'text' },
        ],
      },
    ],
  },

  video: {
    type: 'video',
    title: 'Video Player & Showcase',
    description: 'Facade-loaded YouTube, Vimeo, or self-hosted video with modal lightbox.',
    category: 'content',
    variants: [
      { id: 'inline', label: 'Inline Responsive Video' },
      { id: 'lightbox', label: 'Poster with Play Lightbox Modal' },
      { id: 'bg', label: 'Autoplaying Muted Background' },
    ],
    defaultVariant: 'lightbox',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      posterUrl: '/placeholder/video-poster.jpg',
      title: 'Take a Virtual Tour of CITC Engineering Labs',
    },
    fields: [
      { name: 'videoUrl', label: 'Video URL (YouTube/Vimeo/MP4)', widget: 'text' },
      { name: 'posterUrl', label: 'Video Poster Image', widget: 'media' },
      { name: 'title', label: 'Title', widget: 'text' },
    ],
  },

  awards: {
    type: 'awards',
    title: 'Awards & Recognitions',
    description: 'Industry trophies, certifications, and high-trust accolades.',
    category: 'social-proof',
    variants: [
      { id: 'cards', label: 'Trophy Cards' },
      { id: 'logo-row', label: 'Minimalist Logo Row' },
    ],
    defaultVariant: 'cards',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      items: [
        { title: 'Best IT Solutions Provider', issuer: 'Tech Excellence Awards', year: '2025' },
        { title: 'Top Cloud Engineering Firm', issuer: 'Enterprise IT Summit', year: '2024' },
        { title: 'Cybersecurity Innovation Award', issuer: 'Infosec Global', year: '2023' },
      ],
    },
    fields: [
      {
        name: 'items',
        label: 'Awards',
        widget: 'repeater',
        fields: [
          { name: 'title', label: 'Award Title', widget: 'text' },
          { name: 'issuer', label: 'Awarding Body', widget: 'text' },
          { name: 'year', label: 'Year', widget: 'text' },
        ],
      },
    ],
  },

  contact: {
    type: 'contact',
    title: 'Contact Form & Office Details',
    description: 'Interactive contact form, direct phone/email channels, and address details.',
    category: 'forms',
    variants: [
      { id: 'form+info', label: 'Split (Form Left, Contact Info Right)' },
      { id: 'form+map', label: 'Form with Interactive Location Map' },
      { id: 'info-cards', label: 'Direct Channel Cards Only' },
    ],
    defaultVariant: 'form+info',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Connect With Us',
        title: 'Let’s Discuss Your Engineering Roadmap',
        subtitle: 'Our technical directors respond to enterprise inquiries within one business day.',
        align: 'left',
      },
    },
    defaultContent: {
      formKey: 'contact-general',
      showPhones: true,
      showEmails: true,
      showAddress: true,
      buttonText: 'Submit Consultation Request',
    },
    fields: [
      { name: 'formKey', label: 'Target Form Key', widget: 'text' },
      { name: 'buttonText', label: 'Submit Button Label', widget: 'text' },
    ],
  },

  map: {
    type: 'map',
    title: 'Interactive Office Map',
    description: 'Embedded Google Maps view with office pins and directions.',
    category: 'utility',
    variants: [
      { id: 'single', label: 'Headquarters Full Map' },
      { id: 'multi-location', label: 'Multi-Office City Switcher' },
    ],
    defaultVariant: 'single',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      title: 'Our Global Development Centers',
      embedUrl: 'https://maps.google.com/maps?q=Chandigarh+IT+Park&t=&z=13&ie=UTF8&iwloc=&output=embed',
    },
    fields: [
      { name: 'title', label: 'Section Title', widget: 'text' },
      { name: 'embedUrl', label: 'Google Maps Embed URL', widget: 'text' },
    ],
  },

  newsletter: {
    type: 'newsletter',
    title: 'Newsletter Subscription Box',
    description: 'Email capture form for technology digests and industry reports.',
    category: 'forms',
    variants: [
      { id: 'card', label: 'Boxed Card with Accent Border' },
      { id: 'inline', label: 'Inline Ribbon' },
    ],
    defaultVariant: 'card',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      title: 'Subscribe to the CITC Quarterly Tech Digest',
      subtitle: 'Pragmatic architectural insights, zero spam, and curated engineering whitepapers.',
      buttonText: 'Subscribe Free',
    },
    fields: [
      { name: 'title', label: 'Title', widget: 'text' },
      { name: 'subtitle', label: 'Subtitle', widget: 'textarea' },
      { name: 'buttonText', label: 'Button Label', widget: 'text' },
    ],
  },

  'careers-list': {
    type: 'careers-list',
    title: 'Open Career Opportunities',
    description: 'List of active job vacancies with department and location filters.',
    category: 'collections',
    variants: [
      { id: 'cards', label: 'Role Cards with Apply CTA' },
      { id: 'list', label: 'Structured Table List' },
    ],
    defaultVariant: 'cards',
    defaultSettings: {
      ...DEFAULT_SECTION_SETTINGS,
      heading: {
        eyebrow: 'Join Our Team',
        title: 'Shape the Future of Enterprise IT',
        subtitle: 'We offer competitive compensation, remote flexibility, and challenging technical scale.',
        align: 'center',
      },
    },
    defaultContent: {
      source: { mode: 'latest', limit: 6 },
      items: [
        {
          title: 'Senior Distributed Systems Architect',
          department: 'Cloud & Infrastructure',
          location: 'Hybrid / Remote',
          type: 'Full-time',
          url: '/careers/senior-architect',
        },
        {
          title: 'Staff Full-Stack Engineer (Next.js & Go)',
          department: 'Software Engineering',
          location: 'Chandigarh / Hybrid',
          type: 'Full-time',
          url: '/careers/staff-engineer',
        },
        {
          title: 'Lead Site Reliability Engineer (Kubernetes)',
          department: 'SRE & DevOps',
          location: 'Remote',
          type: 'Full-time',
          url: '/careers/lead-sre',
        },
      ],
    },
    fields: [
      { name: 'source', label: 'Jobs Source', widget: 'collection-picker', collection: 'jobs' },
    ],
  },

  'rich-text': {
    type: 'rich-text',
    title: 'Formatted Rich Text Document',
    description: 'Structured typography, headings, quotes, and long-form editorial copy.',
    category: 'content',
    variants: [
      { id: 'narrow', label: 'Narrow Editorial Width (Reading Optimized)' },
      { id: 'wide', label: 'Standard Container Width' },
      { id: 'two-column', label: 'Two-Column Newspaper Layout' },
    ],
    defaultVariant: 'narrow',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      html: `<h2>Engineering Principles at CITC</h2>
<p>We believe that software should be written for human maintainability first, and optimized for machine execution through rigorous architectural contracts.</p>
<blockquote>Simplicity is prerequisite for reliability. — Edsger W. Dijkstra</blockquote>
<p>Every system we deploy incorporates automated telemetry, zero-trust perimeter boundaries, and immutable infrastructure automation.</p>`,
    },
    fields: [
      { name: 'html', label: 'Rich Text Content', widget: 'richtext' },
    ],
  },

  'image-text': {
    type: 'image-text',
    title: 'Side-by-Side Image & Text',
    description: 'Clean alternating split with photo and structured prose.',
    category: 'content',
    variants: [
      { id: 'left', label: 'Image Left, Text Right' },
      { id: 'right', label: 'Text Left, Image Right' },
    ],
    defaultVariant: 'left',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      title: 'Architecting for High Concurrency',
      text: 'Our microservice platforms handle millions of daily API transactions with predictable sub-50ms latency profiles.',
      imageUrl: '/placeholder/architecture-diagram.jpg',
      buttonLabel: 'Learn More',
      buttonUrl: '/services',
    },
    fields: [
      { name: 'title', label: 'Title', widget: 'text' },
      { name: 'text', label: 'Description', widget: 'textarea' },
      { name: 'imageUrl', label: 'Image', widget: 'media' },
      { name: 'buttonLabel', label: 'Button Label', widget: 'text' },
      { name: 'buttonUrl', label: 'Button URL', widget: 'text' },
    ],
  },

  'custom-html': {
    type: 'custom-html',
    title: 'Custom HTML / Embed',
    description: 'Sanitized custom markup, external widgets, or iframe embeds (Admin only).',
    category: 'utility',
    variants: [
      { id: 'default', label: 'Standard Embed' },
    ],
    defaultVariant: 'default',
    defaultSettings: DEFAULT_SECTION_SETTINGS,
    defaultContent: {
      html: '<div class="p-6 bg-blue-50 border border-blue-200 rounded-lg text-center text-blue-900 font-semibold">Custom Embedded Widget</div>',
    },
    fields: [
      { name: 'html', label: 'Sanitized HTML Markup', widget: 'textarea' },
    ],
  },

  spacer: {
    type: 'spacer',
    title: 'Spacer / Divider',
    description: 'Adjust vertical whitespace between sections or render decorative dividers.',
    category: 'utility',
    variants: [
      { id: 'empty', label: 'Empty Vertical Gap' },
      { id: 'divider-line', label: 'Subtle Horizontal Line' },
      { id: 'divider-gradient', label: 'Glowing Gradient Divider' },
    ],
    defaultVariant: 'divider-line',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS, paddingTop: 'none', paddingBottom: 'none' },
    defaultContent: {
      height: '48px',
    },
    fields: [
      {
        name: 'height',
        label: 'Gap Height',
        widget: 'select',
        options: [
          { label: 'Small (24px)', value: '24px' },
          { label: 'Medium (48px)', value: '48px' },
          { label: 'Large (80px)', value: '80px' },
          { label: 'Extra Large (120px)', value: '120px' },
        ],
      },
    ],
  },

  'centre-at-a-glance': {
    type: 'centre-at-a-glance',
    title: 'Centre at a Glance',
    description: 'Live centre key facts: next batch date, fees from, trainers, Google rating, courses, placements.',
    category: 'content',
    variants: [
      { id: 'tiles', label: 'Fact Tiles Grid' },
      { id: 'list-with-photo', label: 'List + Centre Photo' },
    ],
    defaultVariant: 'tiles',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS },
    defaultContent: {
      heading: 'CITC {{centre.name}} at a Glance',
      subtitle: 'Live facts from our training centre.',
    },
    fields: [
      { name: 'heading', label: 'Heading', widget: 'text' },
      { name: 'subtitle', label: 'Subtitle', widget: 'text' },
      { name: 'photoUrl', label: 'Centre Photo (for list-with-photo)', widget: 'media' },
    ],
  },

  'courses-by-subject': {
    type: 'courses-by-subject',
    title: 'Courses by Subject',
    description: 'Interactive subject tabs with course cards, fees, duration, and Book Counselling buttons.',
    category: 'collections',
    variants: [
      { id: 'tabs-grid', label: 'Subject Tabs + Grid' },
      { id: 'carousel', label: 'Course Cards Carousel' },
    ],
    defaultVariant: 'tabs-grid',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS },
    defaultContent: {
      title: 'Job-Ready IT Courses in {{centre.city}}',
      subtitle: 'Practical classroom and live online training with placement support.',
    },
    fields: [
      { name: 'title', label: 'Heading', widget: 'text' },
      { name: 'subtitle', label: 'Subtitle', widget: 'text' },
    ],
  },

  'book-strip': {
    type: 'book-strip',
    title: 'Book Counselling Strip',
    description: 'Compact mid-page CTA strip that opens the Book Free Counselling modal.',
    category: 'cta',
    variants: [{ id: 'default', label: 'Accent Strip' }],
    defaultVariant: 'default',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS, paddingTop: 'sm', paddingBottom: 'sm' },
    defaultContent: {
      text: 'Not sure which course fits your career goal?',
      subText: 'Talk to a senior counsellor at CITC {{centre.name}} — free 15-minute career guidance.',
      buttonLabel: 'Book Free Counselling',
    },
    fields: [
      { name: 'text', label: 'Headline', widget: 'text' },
      { name: 'subText', label: 'Sub-text', widget: 'text' },
      { name: 'buttonLabel', label: 'Button Label', widget: 'text' },
    ],
  },

  results: {
    type: 'results',
    title: 'Placement Results & Stories',
    description: 'Dated placement stats, placed student stories, and hiring partner logos.',
    category: 'social-proof',
    variants: [
      { id: 'stats-and-stories', label: 'Stats + Stories + Logos' },
      { id: 'stories-carousel', label: 'Stories Highlight' },
    ],
    defaultVariant: 'stats-and-stories',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS },
    defaultContent: {
      title: 'Student Placements & Outcomes',
      subtitle: 'Verified placement figures and student journeys.',
    },
    fields: [
      { name: 'title', label: 'Heading', widget: 'text' },
      { name: 'subtitle', label: 'Subtitle', widget: 'text' },
    ],
  },

  reviews: {
    type: 'reviews',
    title: 'Google & Student Reviews',
    description: 'Overall Google rating + featured student reviews (auto-hides if fewer than 3 reviews).',
    category: 'social-proof',
    variants: [
      { id: 'grid', label: 'Review Cards Grid' },
      { id: 'carousel', label: 'Review Cards Row' },
    ],
    defaultVariant: 'grid',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS },
    defaultContent: {
      title: 'What Our Students Say',
      subtitle: 'Real feedback from students at CITC {{centre.name}}.',
    },
    fields: [
      { name: 'title', label: 'Heading', widget: 'text' },
      { name: 'subtitle', label: 'Subtitle', widget: 'text' },
    ],
  },

  'upcoming-batches': {
    type: 'upcoming-batches',
    title: 'Upcoming Batches & Free Workshop',
    description: 'Next batch dates with seat availability bars + upcoming free workshop card.',
    category: 'collections',
    variants: [{ id: 'split', label: 'Batches + Free Workshop' }],
    defaultVariant: 'split',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS },
    defaultContent: {
      title: 'Upcoming Batches at CITC {{centre.name}}',
      subtitle: 'Small batch sizes for individual attention. Reserve your seat early.',
    },
    fields: [
      { name: 'title', label: 'Heading', widget: 'text' },
      { name: 'subtitle', label: 'Subtitle', widget: 'text' },
    ],
  },

  'for-business': {
    type: 'for-business',
    title: 'For Business & Employers',
    description: '3 cards: Corporate Training, Hire Our Students, and Digital Services.',
    category: 'content',
    variants: [{ id: 'three-cards', label: '3 Cards' }],
    defaultVariant: 'three-cards',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS },
    defaultContent: {
      title: 'For Businesses & Hiring Teams',
      subtitle: 'Partner with CITC {{centre.name}} for upskilling, talent hiring, or software delivery.',
      cards: [
        { title: 'Corporate Training', description: 'Custom upskilling bootcamps for engineering teams.', href: '/corporate-training', cta: 'Explore Training' },
        { title: 'Hire Our Students', description: 'Zero-fee campus placement drives for trained freshers.', href: '/hire-our-students', cta: 'Request Profiles' },
        { title: 'Digital Services', description: 'Full-stack web, cloud, and AI software engineering.', href: '/digital-services', cta: 'View Services' },
      ],
    },
    fields: [
      { name: 'title', label: 'Heading', widget: 'text' },
      { name: 'subtitle', label: 'Subtitle', widget: 'text' },
      {
        name: 'cards',
        label: 'Cards',
        widget: 'repeater',
        fields: [
          { name: 'title', label: 'Title', widget: 'text' },
          { name: 'description', label: 'Description', widget: 'text' },
          { name: 'href', label: 'Link URL', widget: 'text' },
          { name: 'cta', label: 'CTA Label', widget: 'text' },
        ],
      },
    ],
  },

  'visit-centre': {
    type: 'visit-centre',
    title: 'Visit the Centre',
    description: 'Address, opening hours, lazy-loaded map behind click, and Get Directions button.',
    category: 'utility',
    variants: [{ id: 'default', label: 'Map + Address & Hours' }],
    defaultVariant: 'default',
    defaultSettings: { ...DEFAULT_SECTION_SETTINGS },
    defaultContent: {
      title: 'Visit CITC {{centre.name}}',
      subtitle: 'Walk in for a free demo class and lab tour.',
    },
    fields: [
      { name: 'title', label: 'Heading', widget: 'text' },
      { name: 'subtitle', label: 'Subtitle', widget: 'text' },
    ],
  },
};

