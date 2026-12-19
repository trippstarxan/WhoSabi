/**
 * Holds the short-lived access token in memory only (never localStorage), as the
 * security review recommends. Real login will call setAccessToken() when it exists.
 */
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  if (accessToken) return accessToken;
  // Local testing only: lets you try the endpoints with a test account's token
  // before login is connected. This is ignored in the deployed site.
  if (import.meta.env.DEV) {
    const devToken = import.meta.env.VITE_DEV_ACCESS_TOKEN as string | undefined;
    if (devToken) return devToken;
  }
  return null;
}
