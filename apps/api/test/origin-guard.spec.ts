import { ExecutionContext } from '@nestjs/common';
import { OriginGuard } from '../src/auth/origin.guard';

function context(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request })
  } as ExecutionContext;
}

describe('OriginGuard', () => {
  const guard = new OriginGuard();

  it('allows requests from the configured frontend origin', () => {
    expect(guard.canActivate(context({
      method: 'POST',
      headers: { origin: 'http://localhost:5173' }
    }))).toBe(true);
  });

  it('allows non-browser requests without an Origin header', () => {
    expect(guard.canActivate(context({
      method: 'POST',
      headers: {}
    }))).toBe(true);
  });

  it('rejects state-changing requests from another origin', () => {
    expect(() => guard.canActivate(context({
      method: 'POST',
      headers: { origin: 'https://attacker.example' }
    }))).toThrow('Request origin is not allowed');
  });

  it('does not apply origin validation to read-only requests', () => {
    expect(guard.canActivate(context({
      method: 'GET',
      headers: { origin: 'https://attacker.example' }
    }))).toBe(true);
  });
});
