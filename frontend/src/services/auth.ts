import { setCsrfToken } from './csrf';

const LOGOUT_TOKEN_KEY = 'hrflow-logout-token';

export class LoginError extends Error {}

/**
 * Logs in through Drupal's JSON login endpoint. Drupal sets an HttpOnly
 * session cookie, so no token is ever stored in JavaScript-readable
 * storage except the logout CSRF token.
 */
export async function login(name: string, pass: string): Promise<void> {
  const response = await fetch('/user/login?_format=json', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, pass }),
  });
  const body = (await response.json().catch(() => ({}))) as {
    message?: string;
    csrf_token?: string;
    logout_token?: string;
  };
  if (!response.ok) {
    throw new LoginError(
      response.status === 403 && body.message?.includes('already logged in')
        ? 'You are already signed in.'
        : body.message?.includes('blocked')
          ? 'Too many failed attempts. Try again later.'
          : 'Invalid username or password.',
    );
  }
  setCsrfToken(body.csrf_token ?? null);
  try {
    sessionStorage.setItem(LOGOUT_TOKEN_KEY, body.logout_token ?? '');
  } catch {
    // Storage may be unavailable (private mode); logout falls back below.
  }
}

export async function logout(): Promise<void> {
  let token = '';
  try {
    token = sessionStorage.getItem(LOGOUT_TOKEN_KEY) ?? '';
    sessionStorage.removeItem(LOGOUT_TOKEN_KEY);
  } catch {
    // ignore
  }
  await fetch(`/user/logout?_format=json${token ? `&token=${encodeURIComponent(token)}` : ''}`, {
    method: 'POST',
    credentials: 'same-origin',
  }).catch(() => undefined);
  setCsrfToken(null);
}
