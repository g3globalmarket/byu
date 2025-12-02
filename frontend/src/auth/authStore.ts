const TOKEN_KEY = "userAccessToken";

export function saveUserToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function getUserToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearUserToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}
