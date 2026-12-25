import { auth } from './firebase.ts';

let customSessionToken: string | null = null;

export function setCustomSessionToken(token: string | null): void {
  customSessionToken = token;
}

export function hasCustomSessionToken(): boolean {
  return Boolean(customSessionToken);
}

export function getCustomSessionToken(): string | null {
  return customSessionToken;
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);

  if (customSessionToken) {
    headers.set('Authorization', `Bearer ${customSessionToken}`);
  } else {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) {
      throw new Error('Please sign in first to continue.');
    }
    const token = await user.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(input, { ...init, headers });
}
