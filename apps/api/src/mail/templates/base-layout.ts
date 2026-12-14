import { BRAND } from './brand';
import { escapeHtml } from './escape-html';

export interface LayoutInput {
  preheader: string;
  content: string;
}

export function renderLayout({ preheader, content }: LayoutInput): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${escapeHtml(BRAND.name)}</title>
</head>
<body style="margin:0;padding:0;background-color:${BRAND.background};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${BRAND.background}" style="background-color:${BRAND.background};">
<tr>
<td align="center" style="padding:32px 16px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
<tr>
<td align="center" style="padding:0 0 24px 0;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0">
<tr>
<td width="36" height="36" align="center" valign="middle" bgcolor="${BRAND.gold}" style="width:36px;height:36px;border-radius:18px;background-color:${BRAND.gold};background-image:linear-gradient(135deg,${BRAND.gold},${BRAND.goldLight});color:${BRAND.onGold};font-family:${BRAND.fontSans};font-size:18px;font-weight:900;line-height:36px;">&Phi;</td>
<td style="padding-left:12px;color:${BRAND.goldLight};font-family:${BRAND.fontSerif};font-size:24px;font-weight:700;">${escapeHtml(BRAND.name)}</td>
</tr>
</table>
</td>
</tr>
<tr>
<td bgcolor="${BRAND.surface}" style="background-color:${BRAND.surface};border:1px solid ${BRAND.border};border-top:3px solid ${BRAND.gold};border-radius:16px;padding:40px 40px 32px 40px;">
${content}
</td>
</tr>
<tr>
<td align="center" style="padding:24px 16px 0 16px;color:${BRAND.muted};font-family:${BRAND.fontSans};font-size:12px;line-height:18px;">
${escapeHtml(BRAND.name)} &middot; ${escapeHtml(BRAND.tagline)}<br>
Cet e-mail a été envoyé automatiquement, merci de ne pas y répondre.
</td>
</tr>
</table>
</td>
</tr>
</table>
</body>
</html>`;
}
