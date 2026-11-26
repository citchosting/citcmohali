import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { SectionRenderer, PageSectionsRenderer } from './renderer.js';
import { SECTION_DEFINITIONS, DEFAULT_SECTION_SETTINGS, type SectionInstance } from '@citc/shared';

describe('Sections Renderer Suite', () => {
  it('renders a HeroSection with correct title and button text', () => {
    const heroSection: SectionInstance = {
      id: 'sec_hero_1',
      type: 'hero',
      variant: 'centered',
      enabled: true,
      content: {
        eyebrow: 'Leading Tech Partner',
        title: 'Transforming Enterprise IT',
        subtitle: 'Scalable cloud and digital engineering solutions.',
        primaryCta: { label: 'Get Started', url: '/contact' },
      },
      settings: DEFAULT_SECTION_SETTINGS,
    };

    const html = renderToString(<SectionRenderer section={heroSection} />);
    expect(html).toContain('Leading Tech Partner');
    expect(html).toContain('Transforming Enterprise IT');
    expect(html).toContain('Get Started');
    expect(html).toContain('/contact');
  });

  it('returns null when a section is disabled', () => {
    const disabledSection: SectionInstance = {
      id: 'sec_disabled',
      type: 'cta-banner',
      variant: 'default',
      enabled: false,
      content: { title: 'Should Not Render' },
      settings: DEFAULT_SECTION_SETTINGS,
    };

    const html = renderToString(<SectionRenderer section={disabledSection} />);
    expect(html).toBe('');
  });

  it('applies responsive visibility classes (hide on mobile)', () => {
    const responsiveSection: SectionInstance = {
      id: 'sec_resp',
      type: 'features',
      variant: 'default',
      enabled: true,
      content: {
        items: [{ title: 'Cloud Infrastructure', description: 'Enterprise AWS/GCP' }],
      },
      settings: {
        ...DEFAULT_SECTION_SETTINGS,
        visibility: {
          mobile: false, // hide on mobile!
          tablet: true,
          desktop: true,
        },
      },
    };

    const html = renderToString(<SectionRenderer section={responsiveSection} />);
    expect(html).toContain('max-sm:hidden');
    expect(html).toContain('Cloud Infrastructure');
  });

  it('renders a full page of multiple sections in exact order', () => {
    const sections: SectionInstance[] = [
      {
        id: 'sec_1',
        type: 'hero',
        variant: 'centered',
        enabled: true,
        content: { title: 'First Section Hero' },
        settings: DEFAULT_SECTION_SETTINGS,
      },
      {
        id: 'sec_2',
        type: 'stats',
        variant: 'default',
        enabled: true,
        content: {
          items: [{ value: '99.9%', label: 'Uptime SLA' }],
        },
        settings: DEFAULT_SECTION_SETTINGS,
      },
      {
        id: 'sec_3',
        type: 'faq',
        variant: 'default',
        enabled: true,
        content: {
          items: [{ question: 'What is CITC Sapphire?', answer: 'Multi-site CMS.' }],
        },
        settings: DEFAULT_SECTION_SETTINGS,
      },
      {
        id: 'sec_4',
        type: 'spacer',
        variant: 'default',
        enabled: true,
        content: { height: 48 },
        settings: DEFAULT_SECTION_SETTINGS,
      },
    ];

    const html = renderToString(<PageSectionsRenderer sections={sections} />);
    expect(html).toContain('First Section Hero');
    expect(html).toContain('99.9%');
    expect(html).toContain('What is CITC Sapphire?');
    
    // Check sequential order in output string
    const pos1 = html.indexOf('First Section Hero');
    const pos2 = html.indexOf('99.9%');
    const pos3 = html.indexOf('What is CITC Sapphire?');
    expect(pos1).toBeLessThan(pos2);
    expect(pos2).toBeLessThan(pos3);
  });

  it('supports all 37 section types registered in SECTION_DEFINITIONS', () => {
    const allRegisteredTypes = Object.keys(SECTION_DEFINITIONS);
    expect(allRegisteredTypes.length).toBe(37);
    expect(allRegisteredTypes).toContain('hero');
    expect(allRegisteredTypes).toContain('services-grid');
    expect(allRegisteredTypes).toContain('custom-html');
    expect(allRegisteredTypes).toContain('careers-list');
  });
});

