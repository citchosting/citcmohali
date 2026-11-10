// apps/api/test/seo-schema.spec.ts
import { describe, it, expect } from 'vitest';
import {
  buildOrganizationSchema,
  buildWebSiteSchema,
  buildBreadcrumbSchema,
  buildServiceSchema,
  buildBlogPostingSchema,
  buildFAQPageSchema,
  buildJobPostingSchema,
  SeoSchemaZod,
  AiCrawlersConfigSchema,
} from '@citc/shared';

describe('Google Rich Results Schema Generators & Validators (Phase 7)', () => {
  it('validates SeoSchemaZod validation rules', () => {
    const valid = SeoSchemaZod.parse({
      metaTitle: 'Cloud Migration Services | CITC',
      metaDescription: 'Scale enterprise workloads safely with cloud migration consulting.',
      canonical: 'https://citc.in/services/cloud-migration',
      noindex: false,
      nofollow: false,
      twitterCard: 'summary_large_image',
    });
    expect(valid.metaTitle).toBe('Cloud Migration Services | CITC');
    expect(valid.noindex).toBe(false);

    // Invalid URL for canonical
    expect(() =>
      SeoSchemaZod.parse({
        canonical: 'not-a-valid-url',
      }),
    ).toThrow();
  });

  it('validates AiCrawlersConfigSchema defaults', () => {
    const config = AiCrawlersConfigSchema.parse({});
    expect(config.GPTBot).toBe(true);
    expect(config.PerplexityBot).toBe(true);
    expect(config.ClaudeBot).toBe(true);
    expect(config.CCBot).toBe(false); // Scraper off by default
  });

  it('generates compliant Organization and WebSite schema for Google Rich Results', () => {
    const org = buildOrganizationSchema({
      name: 'CITC – The Hub of IT',
      legalName: 'CITC – The Hub of IT Pvt. Ltd.',
      url: 'https://citc.in',
      logoUrl: 'https://citc.in/uploads/logo.png',
      phone: '+91 172 500 0000',
      email: 'contact@citc.in',
      sameAs: ['https://linkedin.com/company/citc'],
    });

    expect(org['@context']).toBe('https://schema.org');
    expect(org['@type']).toBe('Organization');
    expect(org.name).toBe('CITC – The Hub of IT');
    expect(org.legalName).toBe('CITC – The Hub of IT Pvt. Ltd.');
    expect(org.contactPoint?.[0].telephone).toBe('+91 172 500 0000');
    expect(org.sameAs).toContain('https://linkedin.com/company/citc');

    const website = buildWebSiteSchema({
      name: 'CITC',
      url: 'https://citc.in',
    });
    expect(website['@type']).toBe('WebSite');
    expect(website.potentialAction?.['@type']).toBe('SearchAction');
    expect(website.potentialAction?.target.urlTemplate).toContain('/search?q={search_term_string}');
  });

  it('generates compliant BreadcrumbList schema', () => {
    const breadcrumbs = buildBreadcrumbSchema(
      [
        { name: 'Home', url: '/' },
        { name: 'Services', url: '/services' },
        { name: 'Cloud Architecture', url: '/services/cloud' },
      ],
      'https://citc.in',
    );

    expect(breadcrumbs['@context']).toBe('https://schema.org');
    expect(breadcrumbs['@type']).toBe('BreadcrumbList');
    expect(breadcrumbs.itemListElement).toHaveLength(3);
    expect(breadcrumbs.itemListElement[0].position).toBe(1);
    expect(breadcrumbs.itemListElement[0].item).toBe('https://citc.in/');
    expect(breadcrumbs.itemListElement[2].name).toBe('Cloud Architecture');
    expect(breadcrumbs.itemListElement[2].item).toBe('https://citc.in/services/cloud');
  });

  it('generates compliant Service schema', () => {
    const service = buildServiceSchema({
      name: 'Generative AI Engineering',
      description: 'Production LLM pipelines and automated knowledge retrieval systems.',
      providerName: 'CITC',
      providerUrl: 'https://citc.in',
      areaServed: 'Worldwide',
      url: 'https://citc.in/services/gen-ai',
    });

    expect(service['@type']).toBe('Service');
    expect(service.name).toBe('Generative AI Engineering');
    expect(service.provider['@type']).toBe('Organization');
    expect(service.provider.name).toBe('CITC');
    expect(service.areaServed).toBe('Worldwide');
  });

  it('generates compliant BlogPosting schema', () => {
    const post = buildBlogPostingSchema({
      headline: 'Next-Gen Multi-Cloud Observability Strategies',
      description: 'Architecting telemetry pipelines with Prometheus and OpenTelemetry.',
      images: ['https://citc.in/uploads/observability.webp'],
      datePublished: '2026-05-15T09:00:00Z',
      dateModified: '2026-05-16T10:00:00Z',
      authorName: 'Aarav Mehta',
      authorUrl: 'https://citc.in/team/aarav-mehta',
      publisherName: 'CITC',
      publisherUrl: 'https://citc.in',
      publisherLogoUrl: 'https://citc.in/logo.png',
      url: 'https://citc.in/blog/multi-cloud-observability',
    });

    expect(post['@type']).toBe('BlogPosting');
    expect(post.headline).toBe('Next-Gen Multi-Cloud Observability Strategies');
    expect(post.author['@type']).toBe('Person');
    expect(post.author.name).toBe('Aarav Mehta');
    expect(post.publisher['@type']).toBe('Organization');
    expect(post.datePublished).toBe('2026-05-15T09:00:00Z');
  });

  it('generates compliant FAQPage schema', () => {
    const faq = buildFAQPageSchema([
      {
        question: 'What cloud providers do you support?',
        answer: 'We support AWS, Google Cloud, and Microsoft Azure with multi-cloud failover architectures.',
      },
      {
        question: 'Do you provide SLA-backed managed DevOps?',
        answer: 'Yes, 24x7 enterprise SLAs with 15-minute response times for critical incidents.',
      },
    ]);

    expect(faq['@type']).toBe('FAQPage');
    expect(faq.mainEntity).toHaveLength(2);
    expect(faq.mainEntity[0]['@type']).toBe('Question');
    expect(faq.mainEntity[0].name).toBe('What cloud providers do you support?');
    expect(faq.mainEntity[0].acceptedAnswer['@type']).toBe('Answer');
    expect(faq.mainEntity[0].acceptedAnswer.text).toContain('AWS, Google Cloud');
  });

  it('generates compliant JobPosting schema', () => {
    const job = buildJobPostingSchema({
      title: 'Senior Cloud Architect',
      description: 'Lead enterprise architecture transformations across hybrid-cloud infrastructures.',
      datePosted: '2026-04-01T00:00:00Z',
      validThrough: '2026-08-01T00:00:00Z',
      employmentType: 'FULL_TIME',
      hiringOrgName: 'CITC – The Hub of IT',
      hiringOrgUrl: 'https://citc.in',
      locality: 'Mohali',
      country: 'IN',
    });

    expect(job['@type']).toBe('JobPosting');
    expect(job.title).toBe('Senior Cloud Architect');
    expect(job.hiringOrganization.name).toBe('CITC – The Hub of IT');
    expect(job.jobLocation.address['@type']).toBe('PostalAddress');
    expect(job.jobLocation.address.addressLocality).toBe('Mohali');
  });
});

