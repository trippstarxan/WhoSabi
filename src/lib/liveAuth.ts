import type { Session } from './session';

const asObject = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

/** Turns the backend's user object (GET /users/me or the login response) into the app's Session. */
export function sessionFromUser(raw: unknown, fallback: Partial<Session> = {}): Session {
  const root = asObject(raw);
  const inner = asObject(root?.data);
  const layers = [asObject(root?.user), asObject(inner?.user), inner, root].filter(Boolean) as Array<Record<string, unknown>>;

  const text = (keys: string[]) => {
    for (const layer of layers) {
      for (const key of keys) {
        const value = layer[key];
        if (typeof value === 'string' && value.trim()) return value.trim();
      }
    }
    return undefined;
  };

  const first = text(['firstName', 'first_name']);
  const last = text(['lastName', 'last_name']);
  const name = text(['fullName', 'full_name', 'name']) ?? ([first, last].filter(Boolean).join(' ') || fallback.name || 'there');
  const roleText = (text(['role', 'userType', 'accountType']) ?? fallback.role ?? 'client').toLowerCase();

  return {
    name,
    email: text(['email']) ?? fallback.email,
    phone: text(['phone', 'phoneNumber', 'phone_number']) ?? fallback.phone,
    role: /provider|artisan|freelanc/.test(roleText) ? 'provider' : 'client',
    createdAt: new Date().toISOString(),
  };
}
