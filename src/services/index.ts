export { EmailService } from './EmailService';
export { RecipientService } from './RecipientService';

import { EmailService, RecipientService } from './';
import { EmailConfig } from '../types';

export function createEmailService(): EmailService {
  const emailConfig: EmailConfig = {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER || '',
      pass: process.env.EMAIL_PASS || ''
    },
    from: process.env.EMAIL_FROM || 'Surebet System <no-reply@surebets.com>',
    to: []
  };

  const recipientService = new RecipientService(process.env.RECIPIENTS_JSON_PATH);
  return new EmailService(emailConfig, recipientService);
}