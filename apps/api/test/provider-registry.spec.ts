import { ProviderRegistry } from '../src/notifications/provider-registry';
import { NotificationProvider } from '../src/notifications/notification-provider';

describe('ProviderRegistry', () => {
  it('resolves the built-in providers', () => {
    const registry = new ProviderRegistry();
    expect(registry.get('email').type).toBe('email');
    expect(registry.get('slack').type).toBe('slack');
  });

  it('supports adding a provider without changing orchestration code', () => {
    const registry = new ProviderRegistry();
    const webhookProvider: NotificationProvider = {
      type: 'slack',
      deliver: jest.fn()
    };

    registry.register(webhookProvider);

    expect(registry.get('slack')).toBe(webhookProvider);
  });

  it('fails explicitly for an unsupported provider', () => {
    const registry = new ProviderRegistry();
    expect(() => registry.get('email' as never)).not.toThrow();
    expect(() => registry.get('unsupported' as never)).toThrow(
      'Unsupported notification provider: unsupported'
    );
  });
});
