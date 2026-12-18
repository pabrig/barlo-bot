import { randomBytes } from 'node:crypto';

export interface PendingOAuthState {
  userId: string;
  label: string;
  createdAt: number;
}

const TTL_MS = 15 * 60 * 1000;

const pending = new Map<string, PendingOAuthState>();

function prune(): void {
  const now = Date.now();
  for (const [key, value] of pending) {
    if (now - value.createdAt > TTL_MS) {
      pending.delete(key);
    }
  }
}

export function issueOAuthState(userId: string, label: string): string {
  prune();
  const state = randomBytes(24).toString('hex');
  pending.set(state, { userId, label, createdAt: Date.now() });
  return state;
}

export function consumeOAuthState(state: string): PendingOAuthState | undefined {
  prune();
  const entry = pending.get(state);
  if (!entry) {
    return undefined;
  }
  pending.delete(state);
  if (Date.now() - entry.createdAt > TTL_MS) {
    return undefined;
  }
  return entry;
}