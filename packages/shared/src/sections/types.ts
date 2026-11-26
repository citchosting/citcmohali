// packages/shared/src/sections/types.ts

export type SectionType =
  | 'hero'
  | 'logo-strip'
  | 'services-grid'
  | 'about-intro'
  | 'stats'
  | 'features'
  | 'process'
  | 'industries'
  | 'portfolio'
  | 'tech-stack'
  | 'testimonials'
  | 'team'
  | 'pricing'
  | 'cta-banner'
  | 'blog-latest'
  | 'faq'
  | 'timeline'
  | 'tabs'
  | 'gallery'
  | 'video'
  | 'awards'
  | 'contact'
  | 'map'
  | 'newsletter'
  | 'careers-list'
  | 'rich-text'
  | 'image-text'
  | 'custom-html'
  | 'spacer'
  | 'centre-at-a-glance'
  | 'courses-by-subject'
  | 'book-strip'
  | 'results'
  | 'reviews'
  | 'upcoming-batches'
  | 'for-business'
  | 'visit-centre';

export type FieldWidgetType =
  | 'text'
  | 'textarea'
  | 'richtext'
  | 'media'
  | 'link'
  | 'select'
  | 'color-token'
  | 'repeater'
  | 'collection-picker'
  | 'icon-picker'
  | 'number'
  | 'toggle';

export interface FieldOption {
  label: string;
  value: string;
}

export interface FieldDefinition {
  name: string;
  label: string;
  widget: FieldWidgetType;
  description?: string;
  defaultValue?: unknown;
  options?: FieldOption[];
  fields?: FieldDefinition[]; // for repeater or nested objects
  collection?: string; // e.g. "services", "projects", "posts"
}

export interface CollectionSource {
  mode: 'latest' | 'featured' | 'manual' | 'by-category';
  ids?: string[];
  limit?: number;
  categoryId?: string;
}

export interface SectionSettings {
  anchorId?: string;
  background?: {
    type: 'none' | 'color' | 'gradient' | 'image' | 'video' | 'pattern';
    colorToken?: string;
    imageUrl?: string;
    videoId?: string;
    overlayOpacity?: number;
    pattern?: 'grid' | 'dots' | 'blobs';
  };
  textTone?: 'auto' | 'light' | 'dark';
  paddingTop?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  paddingBottom?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  width?: 'container' | 'wide' | 'full';
  align?: 'left' | 'center';
  animation?: 'none' | 'fade-up' | 'fade' | 'zoom' | 'stagger';
  visibility?: {
    mobile: boolean;
    tablet: boolean;
    desktop: boolean;
  };
  schedule?: {
    from?: string; // ISO string
    to?: string;   // ISO string
  };
  heading?: {
    eyebrow?: string;
    title?: string;
    subtitle?: string;
    align?: 'left' | 'center';
  };
  cssClass?: string;
}

export interface SectionInstance<TContent = Record<string, unknown>> {
  id: string; // nanoid or cuid
  type: SectionType;
  variant: string;
  enabled: boolean;
  content: TContent;
  settings: SectionSettings;
  resolvedData?: unknown; // Injected on the server for collection-backed sections
}

export interface SectionDefinition<TContent = Record<string, unknown>> {
  type: SectionType;
  title: string;
  description: string;
  category: 'heroes' | 'content' | 'collections' | 'social-proof' | 'cta' | 'forms' | 'utility';
  variants: Array<{ id: string; label: string; description?: string }>;
  defaultVariant: string;
  defaultContent: TContent;
  defaultSettings: SectionSettings;
  fields: FieldDefinition[];
}

