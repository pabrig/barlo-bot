import { google } from 'googleapis';
import type { OAuth2Client } from 'google-auth-library';
import { createGoogleOAuthClient } from '../oauth/google.js';
import type { GatewayConfig } from '../config.js';
import { readUserStore } from '../store/accounts-store.js';
import type { CalendarEventProposal } from '../store/proposals-store.js';

export async function insertGoogleEventFromProposal(
  config: GatewayConfig,
  proposal: CalendarEventProposal
): Promise<{ eventId: string; htmlLink?: string }> {
  const store = readUserStore(config.dataDir, proposal.userId);
  const account = store.accounts.find((a) => a.id === proposal.accountId);
  if (!account) {
    throw new Error('account_not_found');
  }

  const client: OAuth2Client = createGoogleOAuthClient(config);
  client.setCredentials({ refresh_token: account.refreshToken });

  const calendar = google.calendar({ version: 'v3', auth: client });
  const { data } = await calendar.events.insert({
    calendarId: account.defaultCalendarId || 'primary',
    requestBody: {
      summary: proposal.title,
      description: proposal.description,
      start: { dateTime: proposal.start },
      end: { dateTime: proposal.end },
    },
  });

  if (!data.id) {
    throw new Error('google_event_missing_id');
  }

  return { eventId: data.id, htmlLink: data.htmlLink ?? undefined };
}