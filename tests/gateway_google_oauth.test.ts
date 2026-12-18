import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  gatewayOAuthConfigured,
  googleRedirectUri,
  loadGatewayConfig,
} from '../src/gateway/config.js';
import { createGoogleOAuthClient, googleAuthUrl } from '../src/gateway/oauth/google.js';
import { issueOAuthState, consumeOAuthState } from '../src/gateway/oauth/state.js';
import {
  addGoogleAccount,
  listAccountsPublic,
  readUserStore,
} from '../src/gateway/store/accounts-store.js';

describe('gateway Google OAuth scaffold', () => {
  it('loadGatewayConfig builds redirect URI from public base', () => {
    const cfg = loadGatewayConfig({
      BARLO_GATEWAY_PUBLIC_URL: 'https://barlo.example.com',
      GOOGLE_OAUTH_REDIRECT_PATH: '/oauth/google/callback',
    });
    assert.equal(googleRedirectUri(cfg), 'https://barlo.example.com/oauth/google/callback');
  });

  it('gatewayOAuthConfigured requires client id and secret', () => {
    assert.equal(gatewayOAuthConfigured(loadGatewayConfig({})), false);
    assert.equal(
      gatewayOAuthConfigured(
        loadGatewayConfig({
          GOOGLE_OAUTH_CLIENT_ID: 'id',
          GOOGLE_OAUTH_CLIENT_SECRET: 'secret',
        })
      ),
      true
    );
  });

  it('googleAuthUrl includes offline access and calendar scope', () => {
    const cfg = loadGatewayConfig({
      BARLO_GATEWAY_PUBLIC_URL: 'http://127.0.0.1:8787',
      GOOGLE_OAUTH_CLIENT_ID: 'test-client-id.apps.googleusercontent.com',
      GOOGLE_OAUTH_CLIENT_SECRET: 'test-secret',
    });
    const client = createGoogleOAuthClient(cfg);
    const state = 'fixed-state-for-test';
    const url = new URL(googleAuthUrl(client, state));
    assert.equal(url.searchParams.get('access_type'), 'offline');
    assert.equal(url.searchParams.get('state'), state);
    const scope = url.searchParams.get('scope') ?? '';
    assert.ok(scope.includes('calendar'));
  });

  it('oauth state is single-use', () => {
    const state = issueOAuthState('user-a', 'Trabajo');
    const first = consumeOAuthState(state);
    assert.deepEqual(first, { userId: 'user-a', label: 'Trabajo', createdAt: first!.createdAt });
    assert.equal(consumeOAuthState(state), undefined);
  });

  it('accounts store persists without exposing refresh token in public list', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'barlo-gw-'));
    const account = addGoogleAccount(dir, 'default', {
      label: 'Personal',
      email: 'me@example.com',
      refreshToken: 'refresh-secret',
    });
    const store = readUserStore(dir, 'default');
    assert.equal(store.accounts.length, 1);
    assert.equal(store.accounts[0]!.id, account.id);
    const pub = listAccountsPublic(store);
    assert.equal(pub.length, 1);
    assert.equal((pub[0] as { refreshToken?: string }).refreshToken, undefined);
    assert.equal(pub[0]!.email, 'me@example.com');
  });
});