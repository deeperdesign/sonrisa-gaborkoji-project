import { ApiClient } from '../api/api-client';
import { LoginResponse, User } from '../types';

export class AuthService {
  constructor(private readonly api: ApiClient) {}

  login(email: string, password: string): Promise<LoginResponse> {
    return this.api.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  }

  currentUser(): Promise<User> {
    return this.api.request<User>('/me');
  }

  logout(): Promise<{ status: string }> {
    return this.api.request<{ status: string }>('/auth/logout', { method: 'POST' });
  }
}
