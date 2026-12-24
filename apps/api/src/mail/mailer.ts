import { Injectable, Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';
import { es } from './messages.js';

@Injectable()
export class Mailer {
  private readonly logger = new Logger(Mailer.name);
  private readonly transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? 'localhost',
    port: Number(process.env.SMTP_PORT ?? 1025),
    secure: false,
    connectionTimeout: 5000,
  });

  reportReceived(to: string, reportId: string, categorySlug: string) {
    return this.send(to, es.received(reportId, es.categories[categorySlug] ?? categorySlug));
  }

  statusChanged(to: string, reportId: string, status: string) {
    return this.send(to, es.statusChanged(reportId, es.statuses[status] ?? status));
  }

  accessLink(to: string, link: string, minutes: number) {
    return this.send(to, es.accessLink(link, minutes));
  }

  invite(to: string, link: string, hours: number) {
    return this.send(to, es.invite(link, hours));
  }

  /** Never throws: a mail failure is logged, not retried (see docs/arquitectura.md). */
  private async send(to: string, message: { subject: string; text: string }) {
    try {
      await this.transport.sendMail({ from: process.env.MAIL_FROM ?? 'avisos@cityinsight.test', to, ...message });
      return true;
    } catch (error) {
      this.logger.error(`Mail not sent: ${(error as Error).message}`);
      return false;
    }
  }
}
