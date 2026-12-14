import { renderLayout } from './base-layout';
import { BRAND } from './brand';
import { escapeHtml } from './escape-html';
import { RenderedMail } from './rendered-mail';

export interface PasswordResetMailData {
  username: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export function renderPasswordResetMail(
  data: PasswordResetMailData,
): RenderedMail {
  const subject = `${BRAND.name} - Réinitialisation de votre mot de passe`;
  const username = escapeHtml(data.username);
  const resetUrl = escapeHtml(data.resetUrl);
  const validity = `Ce lien est valable ${data.expiresInMinutes} minutes et ne peut être utilisé qu'une seule fois.`;

  const content = `<h1 style="margin:0 0 24px 0;color:${BRAND.text};font-family:${BRAND.fontSerif};font-size:26px;line-height:34px;font-weight:700;">Réinitialisation de votre mot de passe</h1>
<p style="margin:0 0 16px 0;color:${BRAND.text};font-family:${BRAND.fontSans};font-size:16px;line-height:24px;">Bonjour ${username},</p>
<p style="margin:0 0 32px 0;color:${BRAND.muted};font-family:${BRAND.fontSans};font-size:16px;line-height:24px;">Vous avez demandé à réinitialiser le mot de passe de votre compte ${escapeHtml(BRAND.name)}. Cliquez sur le bouton ci-dessous pour en choisir un nouveau.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 32px auto;">
<tr>
<td align="center" bgcolor="${BRAND.gold}" style="border-radius:10px;background-color:${BRAND.gold};background-image:linear-gradient(135deg,${BRAND.gold},${BRAND.goldLight});">
<a href="${resetUrl}" target="_blank" style="display:inline-block;padding:14px 32px;color:${BRAND.onGold};font-family:${BRAND.fontSans};font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;">Choisir un nouveau mot de passe</a>
</td>
</tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;">
<tr>
<td bgcolor="${BRAND.surfaceRaised}" style="background-color:${BRAND.surfaceRaised};border-left:3px solid ${BRAND.gold};border-radius:8px;padding:14px 16px;color:${BRAND.goldLight};font-family:${BRAND.fontSans};font-size:14px;line-height:20px;">${escapeHtml(validity)}</td>
</tr>
</table>
<p style="margin:0 0 8px 0;color:${BRAND.muted};font-family:${BRAND.fontSans};font-size:13px;line-height:20px;">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :</p>
<p style="margin:0 0 32px 0;font-family:${BRAND.fontSans};font-size:13px;line-height:20px;word-break:break-all;"><a href="${resetUrl}" target="_blank" style="color:${BRAND.gold};text-decoration:underline;">${resetUrl}</a></p>
<p style="margin:0;padding-top:24px;border-top:1px solid ${BRAND.border};color:${BRAND.muted};font-family:${BRAND.fontSans};font-size:13px;line-height:20px;">Vous n'êtes pas à l'origine de cette demande ? Ignorez simplement cet e-mail : votre mot de passe ne sera pas modifié.</p>`;

  const html = renderLayout({
    preheader: 'Choisissez un nouveau mot de passe pour votre compte.',
    content,
  });

  const text = [
    `Bonjour ${data.username},`,
    '',
    `Vous avez demandé à réinitialiser le mot de passe de votre compte ${BRAND.name}.`,
    'Ouvrez le lien suivant pour en choisir un nouveau :',
    data.resetUrl,
    '',
    validity,
    '',
    "Vous n'êtes pas à l'origine de cette demande ? Ignorez simplement cet e-mail : votre mot de passe ne sera pas modifié.",
    '',
    `${BRAND.name} - ${BRAND.tagline}`,
  ].join('\n');

  return { subject, html, text };
}
