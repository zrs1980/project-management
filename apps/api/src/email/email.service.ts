import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as sgMail from '@sendgrid/mail';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly fromEmail: string;
  private readonly isDev: boolean;

  constructor(private configService: ConfigService) {
    const apiKey = configService.get<string>('SENDGRID_API_KEY', '');
    this.fromEmail = configService.get<string>('EMAIL_FROM', 'noreply@example.com');
    this.isDev = configService.get<string>('NODE_ENV', 'development') === 'development';

    if (apiKey) {
      sgMail.setApiKey(apiKey);
    }
  }

  async sendInvitation(
    to: string,
    inviterName: string,
    orgName: string,
    inviteUrl: string,
  ): Promise<void> {
    const subject = `You've been invited to join ${orgName} on the Client Portal`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>You're invited!</h2>
        <p>Hi,</p>
        <p><strong>${inviterName}</strong> has invited you to join <strong>${orgName}</strong> on the NetSuite Client Portal.</p>
        <p>Click the button below to accept your invitation:</p>
        <p style="text-align: center; margin: 32px 0;">
          <a href="${inviteUrl}"
             style="background: #4F46E5; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">
            Accept Invitation
          </a>
        </p>
        <p style="color: #666; font-size: 14px;">This invitation will expire in 72 hours.</p>
        <p style="color: #666; font-size: 12px;">If you did not expect this invitation, you can ignore this email.</p>
      </div>
    `;

    await this.send({ to, subject, html });
  }

  async sendPasswordReset(to: string, resetUrl: string): Promise<void> {
    const subject = 'Reset your password — NetSuite Client Portal';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset Request</h2>
        <p>Hi,</p>
        <p>We received a request to reset your password. Click the button below to set a new password:</p>
        <p style="text-align: center; margin: 32px 0;">
          <a href="${resetUrl}"
             style="background: #4F46E5; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">
            Reset Password
          </a>
        </p>
        <p style="color: #666; font-size: 14px;">This link will expire in 1 hour.</p>
        <p style="color: #666; font-size: 12px;">If you didn't request a password reset, you can safely ignore this email.</p>
      </div>
    `;

    await this.send({ to, subject, html });
  }

  async sendTaskAssigned(
    to: string,
    taskTitle: string,
    projectName: string,
    taskUrl: string,
  ): Promise<void> {
    const subject = `Task assigned: ${taskTitle}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>New Task Assigned</h2>
        <p>Hi,</p>
        <p>You've been assigned a task in <strong>${projectName}</strong>:</p>
        <p style="background: #F3F4F6; padding: 16px; border-radius: 6px; font-size: 16px;">
          <strong>${taskTitle}</strong>
        </p>
        <p style="text-align: center; margin: 32px 0;">
          <a href="${taskUrl}"
             style="background: #4F46E5; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">
            View Task
          </a>
        </p>
      </div>
    `;

    await this.send({ to, subject, html });
  }

  async sendMilestoneReached(
    to: string,
    milestoneName: string,
    projectName: string,
  ): Promise<void> {
    const subject = `Milestone reached: ${milestoneName}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Milestone Completed</h2>
        <p>Hi,</p>
        <p>A milestone has been reached in <strong>${projectName}</strong>:</p>
        <p style="background: #F0FDF4; padding: 16px; border-radius: 6px; font-size: 16px; border-left: 4px solid #22C55E;">
          ✓ <strong>${milestoneName}</strong>
        </p>
        <p>Great progress! Log in to the portal to view the full project timeline.</p>
      </div>
    `;

    await this.send({ to, subject, html });
  }

  private async send(msg: { to: string; subject: string; html: string }): Promise<void> {
    if (this.isDev && !this.configService.get<string>('SENDGRID_API_KEY')) {
      this.logger.log(`[DEV EMAIL] To: ${msg.to} | Subject: ${msg.subject}`);
      return;
    }

    try {
      await sgMail.send({
        to: msg.to,
        from: this.fromEmail,
        subject: msg.subject,
        html: msg.html,
      });
    } catch (error) {
      this.logger.error(`Failed to send email to ${msg.to}:`, error);
      // Don't throw — email failures should not break the request flow
    }
  }
}
