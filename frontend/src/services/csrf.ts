let token: string | null = null;

/**
 * Drupal requires the X-CSRF-Token header on state changing requests made
 * with a session cookie. The token is tied to the session, so it is reset
 * on login and logout.
 */
export async function getCsrfToken(force = false): Promise<string> {
  if (!token || force) {
    const response = await fetch('/session/token', { credentials: 'same-origin' });
    token = await response.text();
  }
  return token;
}

export function setCsrfToken(value: string | null): void {
  token = value;
}
