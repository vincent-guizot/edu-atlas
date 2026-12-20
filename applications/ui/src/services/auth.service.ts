import { apiClient, clearAuthTokens, setAuthTokens, unwrapItem } from './api';
import { ApiEnvelope, AuthSession, AuthUser } from '../types/api';

export const authService = {
  async login(email: string, password: string): Promise<AuthSession> {
    const res = await apiClient.post<any, ApiEnvelope<AuthSession>>('/auth/login', {
      email,
      password,
    });
    const session = unwrapItem(res);
    if (session?.tokens) {
      setAuthTokens(session.tokens);
    }
    return session;
  },

  async me(): Promise<AuthUser> {
    const res = await apiClient.get<any, ApiEnvelope<AuthUser>>('/auth/me');
    return unwrapItem(res);
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      clearAuthTokens();
    }
  },
};
