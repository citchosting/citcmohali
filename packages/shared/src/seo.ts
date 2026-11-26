// packages/shared/src/seo.ts
import { z } from 'zod';

// ============================================================================
// 1. SEO SCHEMA (Per Page / Collection Item)
// ============================================================================

export const SeoSchemaZod = z.object({
  metaTitle: z.string().max(100).optional(),
  metaDescription: z.string().max(320).optional(),
  canonical: z.string().url().optional().or(z.literal('')),
  noindex: z.boolean().default(false),
  nofollow: z.boolean().default(false),
  ogTitle: z.string().max(100).optional(),
  ogDescription: z.string().max(320).optional(),
  ogImageId: z.string().optional(),
  ogImageUrl: z.string().url().optional(),
  twitterCard: z.enum(['summary', 'summary_large_image']).default('summary_large_image'),
  focusKeyword: z.string().optional(),
  schemaType: z.enum(['auto', 'none', 'Organization', 'Service', 'BlogPosting', 'FAQPage', 'JobPosting', 'LocalBusiness']).default('auto'),
  customJsonLd: z.string().optional(), // Valid JSON string if provided
  summary: z.string().optional(), // GEO: 1-3 sentence factual summary
});

export type SeoSchema = z.infer<typeof SeoSchemaZod>;

// ============================================================================
// 2. AI CRAWLERS CONFIG (GEO / Robots.txt)
// ============================================================================

export const AiCrawlersConfigSchema = z.object({
  GPTBot: z.boolean().default(true),
  'OAI-SearchBot': z.boolean().default(true),
  'ChatGPT-User': z.boolean().default(true),
  ClaudeBot: z.boolean().default(true),
  'Claude-SearchBot': z.boolean().default(true),
  PerplexityBot: z.boolean().default(true),
  'Google-Extended': z.boolean().default(true),
  'Applebot-Extended': z.boolean().default(true),
  CCBot: z.boolean().default(false), // Common Crawl scraper off by default
  Bytespider: z.boolean().default(false), // aggressive scraper off by default
});

export type AiCrawlersConfig = z.infer<typeof AiCrawlersConfigSchema>;

export const GlobalSeoSettingsSchema = z.object({
  titleTemplate: z.string().default('%s | CITC – The Hub of IT'),
  defaultDescription: z.string().default('CITC is a global technology consulting and digital engineering company delivering enterprise cloud, AI, and software systems.'),
  canonicalBaseUrl: z.string().url().optional().or(z.literal('')),
  robotsTxtCustom: z.string().optional().default(''),
  aiCrawlers: AiCrawlersConfigSchema.default({}),
  organization: z.object({
    name: z.string().default('CITC'),
    legalName: z.string().default('CITC – The Hub of IT Pvt. Ltd.'),
    foundingYear: z.number().default(2008),
    logoUrl: z.string().optional(),
    url: z.string().default('https://citc.in'),
    email: z.string().email().default('contact@citc.in'),
    phone: z.string().default('+91 172 500 0000'),
    sameAs: z.array(z.string().url()).default([
      'https://www.linkedin.com/company/citc-hub',
      'https://twitter.com/citchub',
      'https://github.com/citc-hub',
    ]),
  }).default({}),
  socialDefaults: z.object({
    ogDefaultImageUrl: z.string().optional(),
    twitterHandle: z.string().default('@citchub'),
  }).default({}),
});

export type GlobalSeoSettings = z.infer<typeof GlobalSeoSettingsSchema>;

// ============================================================================
// 3. REDIRECTS SCHEMA
// ============================================================================

export const RedirectSchemaZod = z.object({
  from: z.string().min(1).startsWith('/', { message: 'Redirect source must start with /' }),
  to: z.string().min(1),
  code: z.union([z.literal(301), z.literal(302), z.literal(307), z.literal(308)]).default(301),
  isActive: z.boolean().default(true),
});

export type RedirectInput = z.infer<typeof RedirectSchemaZod>;

// ============================================================================
// 4. SEO AUDIT RESULT TYPE
// ============================================================================

export interface SeoAuditIssue {
  entityType: 'page' | 'service' | 'post' | 'project' | 'media';
  id: string;
  title: string;
  slug?: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface SeoAuditReport {
  score: number; // 0 to 100
  totals: {
    pages: number;
    services: number;
    posts: number;
    projects: number;
    media: number;
  };
  metrics: {
    missingMetaTitle: number;
    missingMetaDescription: number;
    duplicateTitles: number;
    missingAltText: number;
    noindexCount: number;
  };
  issues: SeoAuditIssue[];
  generatedAt: string;
}

// ============================================================================
// 5. GOOGLE RICH RESULTS JSON-LD SCHEMA BUILDERS
// ============================================================================

export interface SchemaOrgOrganization {
  '@context': 'https://schema.org';
  '@type': 'Organization';
  '@id': string;
  name: string;
  legalName?: string;
  url: string;
  logo?: string;
  email?: string;
  telephone?: string;
  sameAs?: string[];
  contactPoint?: Array<{
    '@type': 'ContactPoint';
    telephone: string;
    contactType: string;
    areaServed?: string;
    availableLanguage?: string[];
  }>;
}

export interface SchemaOrgWebSite {
  '@context': 'https://schema.org';
  '@type': 'WebSite';
  '@id': string;
  name: string;
  url: string;
  potentialAction?: {
    '@type': 'SearchAction';
    target: {
      '@type': 'EntryPoint';
      urlTemplate: string;
    };
    'query-input': string;
  };
}

export interface SchemaOrgBreadcrumbList {
  '@context': 'https://schema.org';
  '@type': 'BreadcrumbList';
  itemListElement: Array<{
    '@type': 'ListItem';
    position: number;
    name: string;
    item?: string;
  }>;
}

export interface SchemaOrgService {
  '@context': 'https://schema.org';
  '@type': 'Service';
  '@id'?: string;
  name: string;
  description?: string;
  serviceType?: string;
  provider: {
    '@type': 'Organization';
    name: string;
    url: string;
  };
  areaServed?: string;
}

export interface SchemaOrgBlogPosting {
  '@context': 'https://schema.org';
  '@type': 'BlogPosting';
  '@id'?: string;
  headline: string;
  description?: string;
  image?: string[];
  datePublished: string;
  dateModified: string;
  author: {
    '@type': 'Person';
    name: string;
    url?: string;
  };
  publisher: {
    '@type': 'Organization';
    name: string;
    url: string;
    logo?: {
      '@type': 'ImageObject';
      url: string;
    };
  };
  mainEntityOfPage?: {
    '@type': 'WebPage';
    '@id': string;
  };
}

export interface SchemaOrgFAQPage {
  '@context': 'https://schema.org';
  '@type': 'FAQPage';
  mainEntity: Array<{
    '@type': 'Question';
    name: string;
    acceptedAnswer: {
      '@type': 'Answer';
      text: string;
    };
  }>;
}

export interface SchemaOrgJobPosting {
  '@context': 'https://schema.org';
  '@type': 'JobPosting';
  title: string;
  description: string;
  datePosted: string;
  validThrough?: string;
  employmentType: string;
  hiringOrganization: {
    '@type': 'Organization';
    name: string;
    sameAs?: string;
    logo?: string;
  };
  jobLocation: {
    '@type': 'Place';
    address: {
      '@type': 'PostalAddress';
      streetAddress?: string;
      addressLocality: string;
      addressRegion?: string;
      postalCode?: string;
      addressCountry: string;
    };
  };
  baseSalary?: {
    '@type': 'MonetaryAmount';
    currency: string;
    value: {
      '@type': 'QuantitativeValue';
      value: number | string;
      unitText: string;
    };
  };
}

export interface SchemaOrgLocalBusiness {
  '@context': 'https://schema.org';
  '@type': 'ProfessionalService';
  name: string;
  image?: string;
  '@id'?: string;
  url: string;
  telephone: string;
  address: {
    '@type': 'PostalAddress';
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  geo?: {
    '@type': 'GeoCoordinates';
    latitude: number;
    longitude: number;
  };
  openingHoursSpecification?: Array<{
    '@type': 'OpeningHoursSpecification';
    dayOfWeek: string[];
    opens: string;
    closes: string;
  }>;
}

// ============================================================================
// 6. BUILDER FUNCTIONS FOR RICH RESULTS
// ============================================================================

export function buildOrganizationSchema(data: {
  name: string;
  legalName?: string;
  url: string;
  logoUrl?: string;
  email?: string;
  phone?: string;
  sameAs?: string[];
}): SchemaOrgOrganization {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${data.url}/#organization`,
    name: data.name,
    legalName: data.legalName || `${data.name} Pvt. Ltd.`,
    url: data.url,
    ...(data.logoUrl ? { logo: data.logoUrl } : {}),
    ...(data.email ? { email: data.email } : {}),
    ...(data.phone ? { telephone: data.phone } : {}),
    sameAs: data.sameAs || [],
    contactPoint: data.phone
      ? [
          {
            '@type': 'ContactPoint',
            telephone: data.phone,
            contactType: 'customer support',
            areaServed: 'Global',
            availableLanguage: ['English', 'Hindi'],
          },
        ]
      : undefined,
  };
}

export function buildWebSiteSchema(data: { name: string; url: string }): SchemaOrgWebSite {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${data.url}/#website`,
    name: data.name,
    url: data.url,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${data.url}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbSchema(
  items: Array<{ name: string; url?: string }>,
  baseUrl: string,
): SchemaOrgBreadcrumbList {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => {
      const fullUrl = item.url
        ? item.url.startsWith('http')
          ? item.url
          : `${baseUrl}${item.url.startsWith('/') ? '' : '/'}${item.url}`
        : undefined;

      return {
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        ...(fullUrl ? { item: fullUrl } : {}),
      };
    }),
  };
}

export function buildServiceSchema(data: {
  name: string;
  description?: string;
  serviceType?: string;
  providerName: string;
  providerUrl: string;
  areaServed?: string;
  url?: string;
}): SchemaOrgService {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    ...(data.url ? { '@id': data.url } : {}),
    name: data.name,
    description: data.description,
    serviceType: data.serviceType || data.name,
    provider: {
      '@type': 'Organization',
      name: data.providerName,
      url: data.providerUrl,
    },
    areaServed: data.areaServed || 'Global',
  };
}

export function buildBlogPostingSchema(data: {
  headline: string;
  description?: string;
  images?: string[];
  datePublished: string;
  dateModified?: string;
  authorName: string;
  authorUrl?: string;
  publisherName: string;
  publisherUrl: string;
  publisherLogoUrl?: string;
  url: string;
}): SchemaOrgBlogPosting {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': data.url,
    headline: data.headline,
    description: data.description,
    image: data.images && data.images.length > 0 ? data.images : undefined,
    datePublished: data.datePublished,
    dateModified: data.dateModified || data.datePublished,
    author: {
      '@type': 'Person',
      name: data.authorName,
      ...(data.authorUrl ? { url: data.authorUrl } : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: data.publisherName,
      url: data.publisherUrl,
      ...(data.publisherLogoUrl
        ? {
            logo: {
              '@type': 'ImageObject',
              url: data.publisherLogoUrl,
            },
          }
        : {}),
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': data.url,
    },
  };
}

export function buildFAQPageSchema(faqs: Array<{ question: string; answer: string }>): SchemaOrgFAQPage {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildJobPostingSchema(data: {
  title: string;
  description: string;
  datePosted: string;
  validThrough?: string;
  employmentType?: string;
  hiringOrgName: string;
  hiringOrgUrl?: string;
  locality?: string;
  country?: string;
}): SchemaOrgJobPosting {
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: data.title,
    description: data.description,
    datePosted: data.datePosted,
    validThrough: data.validThrough,
    employmentType: data.employmentType || 'FULL_TIME',
    hiringOrganization: {
      '@type': 'Organization',
      name: data.hiringOrgName,
      sameAs: data.hiringOrgUrl,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: data.locality || 'Mohali',
        addressRegion: 'Punjab',
        addressCountry: data.country || 'IN',
      },
    },
  };
}

export function buildEducationalOrganizationSchema(data: {
  name: string;
  description?: string;
  url: string;
  phone?: string;
  email?: string;
  address?: {
    street?: string;
    area?: string;
    city?: string;
    state?: string;
    pin?: string;
  };
}) {
  return {
    '@context': 'https://schema.org',
    '@type': ['EducationalOrganization', 'LocalBusiness'],
    name: data.name,
    description: data.description,
    url: data.url,
    telephone: data.phone,
    email: data.email,
    address: data.address
      ? {
          '@type': 'PostalAddress',
          streetAddress: [data.address.street, data.address.area].filter(Boolean).join(', '),
          addressLocality: data.address.city,
          addressRegion: data.address.state,
          postalCode: data.address.pin,
          addressCountry: 'IN',
        }
      : undefined,
  };
}

