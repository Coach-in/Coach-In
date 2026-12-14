import { renderPasswordResetMail } from './password-reset.template';

describe('renderPasswordResetMail', () => {
  const data = {
    username: 'john_athlete',
    resetUrl: 'https://front.example.com/reset-password?token=abc123',
    expiresInMinutes: 30,
  };

  it("builds a French subject branded Coach'In", () => {
    expect(renderPasswordResetMail(data).subject).toBe(
      "Coach'In - Réinitialisation de votre mot de passe",
    );
  });

  it('puts the reset link in the button and in the fallback text', () => {
    const { html } = renderPasswordResetMail(data);

    expect(html.split(data.resetUrl)).toHaveLength(4);
    expect(html).toContain('href="' + data.resetUrl + '"');
  });

  it("mentions the validity and the Coach'In colors", () => {
    const { html } = renderPasswordResetMail(data);

    expect(html).toContain('valable 30 minutes');
    expect(html).toContain('#0a0f1e');
    expect(html).toContain('#c9a84c');
  });

  it('escapes the username and the url', () => {
    const { html } = renderPasswordResetMail({
      ...data,
      username: '<script>alert(1)</script>',
      resetUrl: 'https://front.example.com/?a=1&b="2"',
    });

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('a=1&amp;b=&quot;2&quot;');
  });

  it('provides a plain text version with the link', () => {
    const { text } = renderPasswordResetMail(data);

    expect(text).toContain('Bonjour john_athlete,');
    expect(text).toContain(data.resetUrl);
    expect(text).not.toContain('<');
  });
});
