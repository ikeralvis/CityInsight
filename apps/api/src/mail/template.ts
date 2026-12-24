/** One HTML layout for every mail. Tables and inline styles, which is what mail programs understand. */
export interface Content {
  subject: string;
  title: string;
  paragraphs: string[];
  button?: { label: string; url: string };
}

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const DEFAULT_BRAND = '#1d4f91';
const FOOTER = 'Proyecto de demostración. No es un servicio del Ayuntamiento de Bilbao.';

export function render({ subject, title, paragraphs, button }: Content, brand = process.env.BRAND_COLOR) {
  const color = /^#[0-9a-f]{6}$/i.test(brand ?? '') ? brand! : DEFAULT_BRAND;
  const text = [title, ...paragraphs, ...(button ? [`${button.label}: ${button.url}`] : []), FOOTER].join('\n\n') + '\n';
  const font = "font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title></head>
<body style="margin:0;padding:0;background:#f6f7f9;${font};color:#161b22">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f9"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e2e5ea;border-radius:12px;overflow:hidden">
<tr><td style="background:${color};padding:20px 28px;color:#ffffff;font-size:18px;font-weight:700">CityInsight</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3">${escape(title)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.6">${escape(p)}</p>`).join('\n')}
${button ? `<p style="margin:24px 0 16px"><a href="${escape(button.url)}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;font-weight:600;padding:14px 24px;border-radius:8px">${escape(button.label)}</a></p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#566070">Si el botón no funciona, copia esta dirección:<br><span style="word-break:break-all">${escape(button.url)}</span></p>` : ''}
</td></tr>
<tr><td style="border-top:1px solid #e2e5ea;padding:16px 28px;font-size:13px;color:#566070">${FOOTER}</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}
