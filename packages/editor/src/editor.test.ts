import { describe, it, expect } from 'vitest';
import { cleanPastedHtml } from './paste-cleanup.js';

describe('@citc/editor paste-cleanup', () => {
  it('strips Google Docs inline styles, font tags, and spans while keeping semantic headings and bold', () => {
    const dirty =
      '<b style="font-weight:normal;" id="docs-internal-guid-123"><h2 style="font-family:Arial;color:#000">Course Overview</h2><p><span style="font-size:11pt">Learn <strong style="color:red">React</strong> today.</span></p></b>';
    const cleaned = cleanPastedHtml(dirty);
    expect(cleaned).not.toContain('style=');
    expect(cleaned).not.toContain('docs-internal-guid');
    expect(cleaned).toContain('<h2>Course Overview</h2>');
    expect(cleaned).toContain('<strong>React</strong>');
  });

  it('strips MS Word comments and o:p tags', () => {
    const dirty = '<!--[if gte mso 9]><xml>word</xml><![endif]--><p class="MsoNormal">Hello<o:p></o:p></p>';
    const cleaned = cleanPastedHtml(dirty);
    expect(cleaned).not.toContain('MsoNormal');
    expect(cleaned).not.toContain('<o:p>');
    expect(cleaned).toContain('<p>Hello</p>');
  });
});

