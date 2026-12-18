import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export const PROPOSAL_TTL_MS = 30 * 60 * 1000;

export interface CalendarEventProposal {
  id: string;
  userId: string;
  accountId: string;
  title: string;
  start: string;
  end: string;
  description?: string;
  speakableSummary: string;
  createdAt: string;
  expiresAt: string;
}

function proposalsDir(dataDir: string): string {
  return path.join(dataDir, 'proposals');
}

function proposalFile(dataDir: string, proposalId: string): string {
  return path.join(proposalsDir(dataDir), `${proposalId}.json`);
}

export function buildSpeakableSummary(title: string, start: string): string {
  const when = new Date(start);
  const label = Number.isNaN(when.getTime())
    ? start
    : when.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
  return `¿Confirmo crear "${title}" el ${label}?`;
}

export function createProposal(
  dataDir: string,
  input: {
    userId: string;
    accountId: string;
    title: string;
    start: string;
    end: string;
    description?: string;
  }
): CalendarEventProposal {
  const now = Date.now();
  const id = randomUUID();
  const proposal: CalendarEventProposal = {
    id,
    userId: input.userId,
    accountId: input.accountId,
    title: input.title.trim(),
    start: input.start,
    end: input.end,
    description: input.description?.trim() || undefined,
    speakableSummary: buildSpeakableSummary(input.title.trim(), input.start),
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + PROPOSAL_TTL_MS).toISOString(),
  };
  fs.mkdirSync(proposalsDir(dataDir), { recursive: true });
  fs.writeFileSync(proposalFile(dataDir, id), JSON.stringify(proposal, null, 2), 'utf8');
  return proposal;
}

export function readProposal(dataDir: string, proposalId: string): CalendarEventProposal | undefined {
  const file = proposalFile(dataDir, proposalId);
  if (!fs.existsSync(file)) {
    return undefined;
  }
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as CalendarEventProposal;
  if (new Date(raw.expiresAt).getTime() < Date.now()) {
    fs.unlinkSync(file);
    return undefined;
  }
  return raw;
}

export function consumeProposal(dataDir: string, proposalId: string): CalendarEventProposal | undefined {
  const proposal = readProposal(dataDir, proposalId);
  if (!proposal) {
    return undefined;
  }
  fs.unlinkSync(proposalFile(dataDir, proposalId));
  return proposal;
}