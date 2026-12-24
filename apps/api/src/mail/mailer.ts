import { Injectable, Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';
import { es } from './messages.js';
import { render, type Content } from './template.js';

/**
 * Anyone can type any address into the public form, so mails it can trigger are
 * capped per address. In memory: enough for a single API instance.
 */
export const PUBLIC_MAILS_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

const myReports = () => `${process.env.PUBLIC_URL ?? 'http://localhost:3000'}/mis-avisos`;

@Injectable()
export class Mailer {
  private readonly logger = new Logger(Mailer.name);
  private readonly transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? 'localhost',
    port: Number(process.env.SMTP_PORT ?? 1025),
    secure: false,
    connectionTimeout: 5000,
  });

  private readonly sent = new Map<string, number[]>();

  reportReceived(to: string, reportId: string, categorySlug: string) {
    return this.sendPublic(to, es.received(reportId, es.categories[categorySlug] ?? categorySlug, myReports()));
  }

  statusChanged(to: string, reportId: string, status: string) {
    return this.send(to, es.statusChanged(reportId, es.statuses[status] ?? status, myReports()));
  }

  accessLink(to: string, link: string, minutes: number) {
    return this.sendPublic(to, es.accessLink(link, minutes));
  }

  invite(to: string, link: string, hours: number) {
    return this.send(to, es.invite(link, hours));
  }

  private async sendPublic(to: string, content: Content) {
    const now = Date.now();
    const key = to.toLowerCase();
    const recent = (this.sent.get(key) ?? []).filter((at) => at > now - HOUR_MS);
    if (recent.length >= PUBLIC_MAILS_PER_HOUR) {
      this.logger.warn('Mail not sent: hourly limit for one address reached');
      return false;
    }
    this.sent.set(key, [...recent, now]);
    return this.send(to, content);
  }

  /** Never throws: a mail failure is logged, not retried (see docs/arquitectura.md). */
  private async send(to: string, content: Content) {
    try {
      await this.transport.sendMail({ from: process.env.MAIL_FROM ?? 'avisos@cityinsight.test', to, ...render(content) });
      return true;
    } catch (error) {
      this.logger.error(`Mail not sent: ${(error as Error).message}`);
      return false;
    }
  }
}
