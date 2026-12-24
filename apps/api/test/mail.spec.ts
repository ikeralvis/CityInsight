import { describe, expect, test, vi } from 'vitest';
import { Mailer, PUBLIC_MAILS_PER_HOUR } from '../src/mail/mailer.js';
import { render } from '../src/mail/template.js';

describe('mail', () => {
  test('escapes what goes into the HTML and keeps a plain text version', () => {
    const mail = render({ subject: 's', title: '<b>x</b>', paragraphs: ['a & b'], button: { label: 'Ir', url: 'http://x.test/#t' } }, 'red;}');
    expect(mail.html).not.toContain('<b>x</b>');
    expect(mail.html).toContain('a &#38; b');
    expect(mail.html).not.toContain('red;}');
    expect(mail.text).toContain('Ir: http://x.test/#t');
  });

  test('caps the mails the public form can send to one address', async () => {
    const mailer = new Mailer();
    const sendMail = vi.fn().mockResolvedValue({});
    Object.assign(mailer, { transport: { sendMail } });
    for (let i = 0; i < PUBLIC_MAILS_PER_HOUR + 3; i++) await mailer.reportReceived(i % 2 ? 'A@example.test' : 'a@example.test', 'id', 'noise');
    expect(sendMail).toHaveBeenCalledTimes(PUBLIC_MAILS_PER_HOUR);
    await mailer.reportReceived('other@example.test', 'id', 'noise');
    expect(sendMail).toHaveBeenCalledTimes(PUBLIC_MAILS_PER_HOUR + 1);
  });
});
