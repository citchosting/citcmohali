'use client';
// packages/sections/src/renderer.tsx
import React from 'react';
import type { SectionInstance } from '@citc/shared';

// Import all section components
import { HeroSection } from './components/hero.js';
import {
  LogoStripSection,
  ServicesGridSection,
  AboutIntroSection,
  StatsSection,
  FeaturesSection,
  ProcessSection,
  IndustriesSection,
  PortfolioSection,
  TechStackSection,
  TestimonialsSection,
  TeamSection,
  PricingSection,
  CtaBannerSection,
  BlogLatestSection,
  FaqSection,
} from './components/content-sections.js';
import {
  TimelineSection,
  TabsSection,
  GallerySection,
  VideoSection,
  AwardsSection,
  ContactSection,
  MapSection,
  NewsletterSection,
  CareersListSection,
  RichTextSection,
  ImageTextSection,
  CustomHtmlSection,
  SpacerSection,
} from './components/utility-sections.js';
import {
  CentreAtAGlanceSection,
  CoursesBySubjectSection,
  BookStripSection,
  ResultsSection,
  ReviewsSection,
  UpcomingBatchesSection,
  ForBusinessSection,
  VisitCentreSection,
} from './components/centre-sections.js';

// Section contents are polymorphically typed across 29 section types and validated via Zod
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnySectionInstance = SectionInstance<any>;

export interface SectionRendererProps {
  section: AnySectionInstance;
}

export function SectionRenderer({ section }: SectionRendererProps) {
  if (!section || section.enabled === false) return null;

  switch (section.type) {
    case 'hero':
      return <HeroSection section={section} />;
    case 'logo-strip':
      return <LogoStripSection section={section} />;
    case 'services-grid':
      return <ServicesGridSection section={section} />;
    case 'about-intro':
      return <AboutIntroSection section={section} />;
    case 'stats':
      return <StatsSection section={section} />;
    case 'features':
      return <FeaturesSection section={section} />;
    case 'process':
      return <ProcessSection section={section} />;
    case 'industries':
      return <IndustriesSection section={section} />;
    case 'portfolio':
      return <PortfolioSection section={section} />;
    case 'tech-stack':
      return <TechStackSection section={section} />;
    case 'testimonials':
      return <TestimonialsSection section={section} />;
    case 'team':
      return <TeamSection section={section} />;
    case 'pricing':
      return <PricingSection section={section} />;
    case 'cta-banner':
      return <CtaBannerSection section={section} />;
    case 'blog-latest':
      return <BlogLatestSection section={section} />;
    case 'faq':
      return <FaqSection section={section} />;
    case 'timeline':
      return <TimelineSection section={section} />;
    case 'tabs':
      return <TabsSection section={section} />;
    case 'gallery':
      return <GallerySection section={section} />;
    case 'video':
      return <VideoSection section={section} />;
    case 'awards':
      return <AwardsSection section={section} />;
    case 'contact':
      return <ContactSection section={section} />;
    case 'map':
      return <MapSection section={section} />;
    case 'newsletter':
      return <NewsletterSection section={section} />;
    case 'careers-list':
      return <CareersListSection section={section} />;
    case 'rich-text':
      return <RichTextSection section={section} />;
    case 'image-text':
      return <ImageTextSection section={section} />;
    case 'custom-html':
      return <CustomHtmlSection section={section} />;
    case 'spacer':
      return <SpacerSection section={section} />;
    case 'centre-at-a-glance':
      return <CentreAtAGlanceSection section={section} />;
    case 'courses-by-subject':
      return <CoursesBySubjectSection section={section} />;
    case 'book-strip':
      return <BookStripSection section={section} />;
    case 'results':
      return <ResultsSection section={section} />;
    case 'reviews':
      return <ReviewsSection section={section} />;
    case 'upcoming-batches':
      return <UpcomingBatchesSection section={section} />;
    case 'for-business':
      return <ForBusinessSection section={section} />;
    case 'visit-centre':
      return <VisitCentreSection section={section} />;
    default:
      return null;
  }
}

export function PageSectionsRenderer({
  sections,
}: {
  sections: Array<AnySectionInstance>;
}) {
  if (!sections || !Array.isArray(sections)) return null;

  return (
    <div className="flex flex-col min-h-screen">
      {sections.map((section, idx) => (
        <SectionRenderer key={section.id || `sec_${idx}`} section={section} />
      ))}
    </div>
  );
}
