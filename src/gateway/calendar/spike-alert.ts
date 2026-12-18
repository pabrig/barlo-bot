export interface XiaozhiAlertPayload {
  type: 'alert';
  status: string;
  message: string;
  emotion: string;
  session_id?: string;
}

export function buildCalendarCommittedAlert(
  title: string,
  startIso: string,
  sessionId?: string
): XiaozhiAlertPayload {
  const when = new Date(startIso);
  const whenLabel = Number.isNaN(when.getTime())
    ? startIso
    : when.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
  return {
    type: 'alert',
    status: 'calendar',
    message: `Agendado: ${title} · ${whenLabel}`,
    emotion: 'happy',
    ...(sessionId ? { session_id: sessionId } : {}),
  };
}

export async function pushAlertToSpike(
  spikeBaseUrl: string | undefined,
  alert: XiaozhiAlertPayload
): Promise<{ ok: boolean; skipped?: boolean; status?: number }> {
  const base = spikeBaseUrl?.trim().replace(/\/$/, '');
  if (!base) {
    return { ok: true, skipped: true };
  }
  const res = await fetch(`${base}/api/dev/alert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(alert),
  });
  return { ok: res.ok, status: res.status };
}