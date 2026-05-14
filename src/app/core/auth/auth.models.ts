export type AuthEventType =
  | 'auth/login'
  | 'auth/logout'
  | 'auth/tokens'
  | 'auth/idle/ping'
  | 'auth/idle/timeout';

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAtEpochMs?: number;
}

export interface LoginInfo {
  token?: string;
  refreshToken?: string;
  expiresAt?: number;
  userData?: Record<string, unknown>;
  uiLabels?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface AuthSyncEvent<TPayload = unknown> {
  id: string;
  type: AuthEventType;
  atEpochMs: number;
  sourceTabId: string;
  payload?: TPayload;
}

