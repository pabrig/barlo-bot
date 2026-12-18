import type { GatewayConfig } from '../config.js';
import { gatewayOAuthConfigured } from '../config.js';
import { insertGoogleEventFromProposal } from './google-events.js';
import { buildCalendarCommittedAlert, pushAlertToSpike } from './spike-alert.js';
import { consumeProposal, createProposal, readProposal } from '../store/proposals-store.js';
import { readUserStore } from '../store/accounts-store.js';

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;
}

function requiredString(body: Record<string, unknown>, key: string): string | undefined {
  const v = body[key];
  if (typeof v !== 'string' || !v.trim()) {
    return undefined;
  }
  return v.trim();
}

export function handleProposeRequest(
  config: GatewayConfig,
  body: unknown
): { status: number; payload: Record<string, unknown> } {
  const record = asRecord(body);
  if (!record) {
    return { status: 400, payload: { error: 'invalid_json' } };
  }
  const userId = requiredString(record, 'userId') ?? 'default';
  const accountId = requiredString(record, 'accountId');
  const title = requiredString(record, 'title');
  const start = requiredString(record, 'start');
  const end = requiredString(record, 'end');
  if (!accountId || !title || !start || !end) {
    return { status: 400, payload: { error: 'missing_fields' } };
  }
  const store = readUserStore(config.dataDir, userId);
  if (!store.accounts.some((a) => a.id === accountId)) {
    return { status: 404, payload: { error: 'account_not_found' } };
  }
  const description = requiredString(record, 'description');
  const proposal = createProposal(config.dataDir, {
    userId,
    accountId,
    title,
    start,
    end,
    description,
  });
  return {
    status: 201,
    payload: {
      proposalId: proposal.id,
      speakableSummary: proposal.speakableSummary,
      expiresAt: proposal.expiresAt,
    },
  };
}

export async function handleCommitRequest(
  config: GatewayConfig,
  body: unknown
): Promise<{ status: number; payload: Record<string, unknown> }> {
  const record = asRecord(body);
  if (!record) {
    return { status: 400, payload: { error: 'invalid_json' } };
  }
  const confirmed = record.confirmed === true;
  if (!confirmed) {
    return { status: 400, payload: { error: 'confirmation_required' } };
  }
  const proposalId = requiredString(record, 'proposalId');
  if (!proposalId) {
    return { status: 400, payload: { error: 'missing_proposal_id' } };
  }
  const peek = readProposal(config.dataDir, proposalId);
  if (!peek) {
    return { status: 404, payload: { error: 'proposal_not_found' } };
  }
  const proposal = consumeProposal(config.dataDir, proposalId);
  if (!proposal) {
    return { status: 404, payload: { error: 'proposal_not_found' } };
  }

  if (!gatewayOAuthConfigured(config)) {
    return {
      status: 503,
      payload: { error: 'google_oauth_not_configured', proposalId: proposal.id },
    };
  }

  try {
    const created = await insertGoogleEventFromProposal(config, proposal);
    const sessionId =
      typeof record.sessionId === 'string' && record.sessionId.trim()
        ? record.sessionId.trim()
        : undefined;
    const alert = buildCalendarCommittedAlert(proposal.title, proposal.start, sessionId);
    const push = await pushAlertToSpike(config.wsSpikeHttpUrl, alert);
    return {
      status: 200,
      payload: {
        ok: true,
        eventId: created.eventId,
        htmlLink: created.htmlLink,
        alertPushed: push.ok && !push.skipped,
        alertSkipped: Boolean(push.skipped),
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { status: 500, payload: { error: 'commit_failed', message } };
  }
}