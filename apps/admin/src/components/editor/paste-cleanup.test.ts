import { describe, it, expect } from 'vitest';
import { cleanPastedHtml } from './paste-cleanup.js';

describe('Paste Cleanup Suite', () => {
  it('strips inline fonts, arbitrary font-sizes, and style attributes from Google Docs paste', () => {
    const dirtyGoogleDocs = `
      <b style="font-weight:normal;" id="docs-internal-guid-1234">
        <p style="margin-top:0pt;margin-bottom:0pt;color:#333333;font-size:14pt;font-family:Arial,sans-serif;">
          <span style="font-size:18pt;font-family:'Comic Sans MS';color:#ff0000;font-weight:700;">
            Enterprise IT Modernization
          </span>
        </p>
        <p style="color:#000000;"><span style="font-style:italic;">Scalable infrastructure</span> for global banks.</p>
      </b>
    `;

    const cleaned = cleanPastedHtml(dirtyGoogleDocs);

    expect(cleaned).not.toContain('docs-internal-guid');
    expect(cleaned).not.toContain('font-family');
    expect(cleaned).not.toContain('Comic Sans MS');
    expect(cleaned).not.toContain('style=');
    expect(cleaned).not.toContain('color:#ff0000');
    expect(cleaned).not.toContain('<span');
    expect(cleaned).toContain('Enterprise IT Modernization');
    expect(cleaned).toContain('Scalable infrastructure');
  });

  it('collapses multiple consecutive empty paragraphs', () => {
    const dirtySpacing = '<p>First line</p><p><br></p><p>&nbsp;</p><p></p><p>Second line</p>';
    const cleaned = cleanPastedHtml(dirtySpacing);
    expect(cleaned).not.toContain('<p><br></p><p>&nbsp;</p><p></p>');
    expect(cleaned).toContain('<p>First line</p>');
    expect(cleaned).toContain('<p>Second line</p>');
  });

  it('preserves clean semantic tags like links, headings, and bold', () => {
    const mixed = '<h2><a href="https://citc.in" style="color: blue;">CITC Solutions</a></h2>';
    const cleaned = cleanPastedHtml(mixed);
    expect(cleaned).toBe('<h2><a href="https://citc.in">CITC Solutions</a></h2>');
  });
});

