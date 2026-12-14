import { escapeHtml } from './escape-html';

describe('escapeHtml', () => {
  it('escapes every character that can break out of HTML', () => {
    expect(escapeHtml(`<a href="x" onclick='y'>&</a>`)).toBe(
      '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;',
    );
  });

  it('leaves plain text untouched', () => {
    expect(escapeHtml('Jean Dupont')).toBe('Jean Dupont');
  });
});
