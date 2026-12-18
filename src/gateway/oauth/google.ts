import { OAuth2Client } from 'google-auth-library';
import { google } from 'googleapis';
import type { GatewayConfig } from '../config.js';
import { GOOGLE_CALENDAR_SCOPES, googleRedirectUri } from '../config.js';

export function createGoogleOAuthClient(config: GatewayConfig): OAuth2Client {
  return new OAuth2Client(
    config.googleClientId,
    config.googleClientSecret,
    googleRedirectUri(config)
  );
}

export function googleAuthUrl(
  client: OAuth2Client,
  state: string
): string {
  return client.generateAuthUrl({
    access_type: 'offline',
    scope: GOOGLE_CALENDAR_SCOPES,
    prompt: 'consent',
    state,
    include_granted_scopes: true,
  });
}

export async function exchangeGoogleCode(
  client: OAuth2Client,
  code: string
): Promise<{ refreshToken: string; accessToken: string }> {
  const { tokens } = await client.getToken(code);
  const refreshToken = tokens.refresh_token;
  const accessToken = tokens.access_token;
  if (!refreshToken) {
    throw new Error(
      'Google no devolvió refresh_token; revocá el acceso en myaccount.google.com/permissions y reintentá con prompt consent'
    );
  }
  if (!accessToken) {
    throw new Error('Google no devolvió access_token');
  }
  client.setCredentials(tokens);
  return { refreshToken, accessToken };
}

export async function fetchGoogleEmail(client: OAuth2Client): Promise<string> {
  const oauth2 = google.oauth2({ version: 'v2', auth: client });
  const { data } = await oauth2.userinfo.get();
  return data.email ?? 'unknown@gmail.com';
}