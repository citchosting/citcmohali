// apps/admin/src/components/editor/paste-cleanup.ts

/**
 * Cleans pasted HTML content from Google Docs, MS Word, or external web pages.
 * Strips inline fonts, styles, spans, and classes while preserving semantic headings,
 * lists, bold, italics, links, and tables.
 */
export function cleanPastedHtml(html: string): string {
  if (!html) return '';

  let cleaned = html;

  // 1. Remove Google Docs internal wrapper tags and spans
  cleaned = cleaned.replace(/<b\s+style="font-weight:\s*normal;?"[^>]*>/gi, '');
  cleaned = cleaned.replace(/<span class="Apple-interchange-newline"[^>]*><\/span>/gi, '');
  cleaned = cleaned.replace(/id="docs-internal-guid-[^"]*"/gi, '');

  // 2. Remove MS Word comments, XML namespaces, and mso styles
  cleaned = cleaned.replace(/<!--[\s\S]*?-->/gi, '');
  cleaned = cleaned.replace(/<o:p>[\s\S]*?<\/o:p>/gi, '');
  cleaned = cleaned.replace(/<xml>[\s\S]*?<\/xml>/gi, '');

  // 3. Strip all inline style attributes (font-family, font-size, color, margin, etc.)
  cleaned = cleaned.replace(/\s*style=(["'])[\s\S]*?\1/gi, '');

  // 4. Strip all class attributes (except our clean allowed tags)
  cleaned = cleaned.replace(/\s*class=(["'])[\s\S]*?\1/gi, '');

  // 5. Unwrap non-semantic <span> and <div> tags while keeping inner text/children
  cleaned = cleaned.replace(/<\/?span[^>]*>/gi, '');
  cleaned = cleaned.replace(/<div[^>]*>/gi, '<p>').replace(/<\/div>/gi, '</p>');

  // 6. Collapse multiple consecutive empty paragraphs (<p></p> or <p><br></p>)
  cleaned = cleaned.replace(/(<p>\s*(?:<br\s*\/?>|&nbsp;|\s*)*<\/p>\s*){2,}/gi, '<p></p>');

  // 7. Strip font tags
  cleaned = cleaned.replace(/<\/?font[^>]*>/gi, '');

  return cleaned.trim();
}

