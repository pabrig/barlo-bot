import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export type CalendarProviderId = 'google';

export interface GoogleCalendarAccount {
  id: string;
  provider: 'google';
  label: string;
  email: string;
  refreshToken: string;
  defaultCalendarId: string;
  linkedAt: string;
}

export interface UserCalendarStore {
  userId: string;
  accounts: GoogleCalendarAccount[];
}

function userFile(dataDir: string, userId: string): string {
  const safe = userId.replace(/[^a-zA-Z0-9._-]/g, '_');
  return path.join(dataDir, 'users', `${safe}.json`);
}

export function readUserStore(dataDir: string, userId: string): UserCalendarStore {
  const file = userFile(dataDir, userId);
  if (!fs.existsSync(file)) {
    return { userId, accounts: [] };
  }
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as UserCalendarStore;
  return {
    userId: raw.userId ?? userId,
    accounts: Array.isArray(raw.accounts) ? raw.accounts : [],
  };
}

export function writeUserStore(dataDir: string, store: UserCalendarStore): void {
  const dir = path.dirname(userFile(dataDir, store.userId));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(userFile(dataDir, store.userId), JSON.stringify(store, null, 2), 'utf8');
}

export function addGoogleAccount(
  dataDir: string,
  userId: string,
  input: {
    label: string;
    email: string;
    refreshToken: string;
    defaultCalendarId?: string;
  }
): GoogleCalendarAccount {
  const store = readUserStore(dataDir, userId);
  const account: GoogleCalendarAccount = {
    id: randomUUID(),
    provider: 'google',
    label: input.label.trim() || 'Google',
    email: input.email,
    refreshToken: input.refreshToken,
    defaultCalendarId: input.defaultCalendarId ?? 'primary',
    linkedAt: new Date().toISOString(),
  };
  store.accounts.push(account);
  writeUserStore(dataDir, store);
  return account;
}

export function listAccountsPublic(store: UserCalendarStore) {
  return store.accounts.map((a) => ({
    id: a.id,
    provider: a.provider,
    label: a.label,
    email: a.email,
    defaultCalendarId: a.defaultCalendarId,
    linkedAt: a.linkedAt,
  }));
}