'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  calendarAccountsUrl,
  inferGatewayBaseUrl,
  normalizeGatewayBaseUrl,
  oauthStartUrl,
  readStoredGatewayBaseUrl,
  writeStoredGatewayBaseUrl,
} from '../lib/gateway-url';

interface PublicCalendarAccount {
  id: string;
  provider: string;
  label: string;
  email: string;
  defaultCalendarId?: string;
  linkedAt?: string;
}

function SectionHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="mb-5">
      <h2 className="studio-section-title">{title}</h2>
      {lead ? <p className="studio-section-lead">{lead}</p> : null}
    </div>
  );
}

export function GatewayIntegrationsPanel() {
  const [gatewayInput, setGatewayInput] = useState('');
  const [accounts, setAccounts] = useState<PublicCalendarAccount[]>([]);
  const [status, setStatus] = useState<{ tone: 'idle' | 'ok' | 'error'; message: string }>({
    tone: 'idle',
    message: 'URL del Barlo Gateway (OAuth y calendario). No va en el preset v1.',
  });

  useEffect(() => {
    setGatewayInput(readStoredGatewayBaseUrl() ?? inferGatewayBaseUrl());
  }, []);

  const resolvedBase = normalizeGatewayBaseUrl(gatewayInput) ?? '';

  const persistGateway = useCallback(() => {
    const normalized = normalizeGatewayBaseUrl(gatewayInput);
    if (!normalized) {
      setStatus({ tone: 'error', message: 'URL inválida. Usá http(s)://host:puerto' });
      return;
    }
    writeStoredGatewayBaseUrl(normalized);
    setGatewayInput(normalized);
    setStatus({ tone: 'ok', message: 'URL del gateway guardada en este navegador.' });
  }, [gatewayInput]);

  const refreshAccounts = useCallback(async () => {
    const base = normalizeGatewayBaseUrl(gatewayInput);
    if (!base) {
      setStatus({ tone: 'error', message: 'Guardá una URL de gateway válida primero.' });
      return;
    }
    setStatus({ tone: 'idle', message: 'Consultando cuentas vinculadas…' });
    try {
      const res = await fetch(calendarAccountsUrl(base));
      if (!res.ok) {
        setStatus({ tone: 'error', message: `Gateway respondió ${res.status}` });
        setAccounts([]);
        return;
      }
      const body = (await res.json()) as { accounts?: PublicCalendarAccount[] };
      const list = Array.isArray(body.accounts) ? body.accounts : [];
      setAccounts(list);
      setStatus({
        tone: 'ok',
        message: list.length
          ? `${list.length} cuenta(s) enlazada(s) (referencia; sin tokens en Studio).`
          : 'Sin cuentas. Abrí OAuth desde el botón de abajo.',
      });
    } catch {
      setStatus({
        tone: 'error',
        message:
          'No se pudo contactar al gateway. ¿npm run gateway:dev? Si usás studio:dev en :3000, el gateway permite CORS local.',
      });
      setAccounts([]);
    }
  }, [gatewayInput]);

  const openOAuth = () => {
    const base = normalizeGatewayBaseUrl(gatewayInput);
    if (!base) {
      setStatus({ tone: 'error', message: 'URL de gateway inválida.' });
      return;
    }
    writeStoredGatewayBaseUrl(base);
    window.open(oauthStartUrl(base), '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="studio-panel studio-panel--accent">
      <SectionHeader
        title="Gateway hospedado"
        lead="OAuth de calendario y API del backend auto-hospedado. Los tokens quedan en el servidor."
      />
      <div className="grid gap-4">
        <label className="studio-label flex flex-col gap-1.5">
          URL base del gateway
          <input
            className="studio-input-mono break-all"
            type="url"
            value={gatewayInput}
            onChange={(e) => setGatewayInput(e.target.value)}
            placeholder="http://127.0.0.1:8787"
          />
        </label>
        <p className="text-xs studio-muted">
          Con Studio servido en{' '}
          <span className="studio-hint">/studio</span> sobre el mismo gateway, la URL por defecto es
          el origen actual
          {resolvedBase ? ` (${resolvedBase})` : ''}.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="studio-btn-primary" onClick={persistGateway}>
            Guardar URL
          </button>
          <button type="button" className="studio-btn-secondary" onClick={() => void refreshAccounts()}>
            Actualizar cuentas
          </button>
          <button type="button" className="studio-btn-secondary" onClick={openOAuth}>
            Conectar Google Calendar
          </button>
        </div>
        <p
          className={`studio-status ${
            status.tone === 'ok'
              ? 'studio-status--ok'
              : status.tone === 'error'
                ? 'studio-status--error'
                : 'studio-status--idle'
          }`}
        >
          {status.message}
        </p>
        {accounts.length > 0 ? (
          <ul className="studio-inset grid gap-2 text-sm">
            {accounts.map((account) => (
              <li key={account.id} className="font-mono text-xs text-visor-phosphor">
                <span className="studio-hint">{account.label}</span> · {account.email}{' '}
                <span className="studio-muted">({account.provider})</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}