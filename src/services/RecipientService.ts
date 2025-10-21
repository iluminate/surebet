import * as fs from 'fs';
import { filter, map } from 'lodash';
import { EmailRecipient } from '../types';

export class RecipientService {
  private jsonFilePath: string;

  constructor(jsonFilePath: string = './recipients.json') {
    this.jsonFilePath = jsonFilePath;
  }

  async getEmails(): Promise<string[]> {
    try {
      if (!fs.existsSync(this.jsonFilePath)) {
        return ['kevyn24ec@gmail.com'];
      }
      const recipients: EmailRecipient[] = JSON.parse(fs.readFileSync(this.jsonFilePath, 'utf8'));
      return map(filter(recipients, r => r.active !== false), 'email');
    } catch {
      return ['kevyn24ec@gmail.com'];
    }
  }
}