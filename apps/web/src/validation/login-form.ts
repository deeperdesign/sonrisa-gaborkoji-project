import { isValidEmail } from './input';

export function validateLogin(email: string, password: string): string | undefined {
  if (!isValidEmail(email.trim())) return 'Enter a valid email address.';
  if (!password.trim()) return 'Password is required.';
  return undefined;
}
