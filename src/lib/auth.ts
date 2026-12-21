/**
 * Holds login tokens in memory only (never localStorage), as the security review recommends.
 * A page reload therefore signs the user out of the live backend; the refresh cookie, if the
 * backend sets one, can bring the session back (see VITE_API_CREDENTIALS in api.ts).
 */
let accessToken: string | null = null;
let refreshToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setRefreshToken(token: string | null) {
  refreshToken = token;
}

export function getRefreshToken(): string | null {
  return refreshToken;
}

export function clearTokens() {
  accessToken = null;
  refreshToken = null;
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

export interface AuthPayload {
  accessToken?: string;
  refreshToken?: string;
  user?: Record<string, unknown>;
}

const asObject = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

/** Finds the tokens and user in a login or refresh response, whatever the exact nesting. */
export function readAuthResponse(data: unknown): AuthPayload {
  const root = asObject(data);
  if (!root) return {};
  const inner = asObject(root.data);
  const layers = [root, inner, asObject(root.tokens), asObject(inner?.tokens)].filter(Boolean) as Array<Record<string, unknown>>;

  const pick = (keys: string[]) => {
    for (const layer of layers) {
      for (const key of keys) {
        const value = layer[key];
        if (typeof value === 'string' && value) return value;
      }
    }
    return undefined;
  };

  const user = layers.map((layer) => asObject(layer.user)).find(Boolean) ?? undefined;
  return {
    accessToken: pick(['accessToken', 'access_token', 'token']),
    refreshToken: pick(['refreshToken', 'refresh_token']),
    user,
  };
}
