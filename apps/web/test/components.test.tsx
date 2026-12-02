import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AlertForm } from '../src/components/AlertForm';
import { AlertList } from '../src/components/AlertList';
import { Dashboard } from '../src/components/Dashboard';
import { DeliveryHistory } from '../src/components/DeliveryHistory';
import { LoginForm } from '../src/components/LoginForm';
import { TopicManager } from '../src/components/TopicManager';
import { Alert, Delivery, Topic, User } from '../src/types';

const user: User = { id: 'user-1', email: 'user@example.com', role: 'user' };
const admin: User = { id: 'admin-1', email: 'admin@example.com', role: 'admin' };
const topic: Topic = {
  id: 'topic-1',
  slug: 'breaking_news',
  name: 'Breaking news',
  active: true,
  hasApiUrl: false,
  createdAt: '2026-12-02T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z'
};
const alert: Alert = {
  id: 'alert-1',
  name: 'News',
  category: 'breaking_news',
  enabled: true,
  conditions: {},
  channels: [{ providerType: 'email', destination: 'user@example.com' }]
};
const delivery: Delivery = {
  id: 'delivery-1',
  alert_name: 'News',
  topic_name: 'Breaking news',
  provider_type: 'email',
  channel: 'email',
  status: 'succeeded',
  timestamp: '2026-12-02T17:00:00.000Z'
};

describe('frontend components', () => {
  it('switches alert destinations by channel and submits a valid draft', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AlertForm onSubmit={onSubmit} loading={false} topics={[topic]} />);

    fireEvent.change(screen.getByLabelText('Channel'), { target: { value: 'slack' } });
    expect(screen.queryByLabelText('Email recipient')).toBeNull();
    fireEvent.change(screen.getByLabelText('Slack webhook URL'), {
      target: { value: 'https://hooks.slack.com/services/test' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create alert' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      category: 'breaking_news',
      providerType: 'slack',
      destination: 'https://hooks.slack.com/services/test'
    })));
  });

  it('submits structured criteria and multiple channels', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AlertForm onSubmit={onSubmit} loading={false} topics={[topic]} />);

    fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'Alps' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add channel' }));
    fireEvent.change(screen.getAllByLabelText('Email recipient')[1], { target: { value: 'second@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create alert' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      conditions: expect.objectContaining({ keywords: ['earthquake'], location: 'Alps' }),
      channels: [
        { providerType: 'email', destination: 'demo@example.com' },
        { providerType: 'email', destination: 'second@example.com' }
      ]
    })));
  });

  it('submits a non-keyword condition without an empty keyword', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AlertForm onSubmit={onSubmit} loading={false} topics={[topic]} />);

    fireEvent.change(screen.getByLabelText('Keyword'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'Alps' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create alert' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      conditions: { location: 'Alps' }
    })));
  });

  it('preserves an existing topic API URL when editing', async () => {
    const configuredTopic: Topic = {
      ...topic,
      apiUrl: 'https://events.example.test',
      hasApiUrl: true
    };
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<TopicManager topics={[configuredTopic]} loading={false}
      onSave={onSave} onDelete={vi.fn()} onDemo={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Existing topic'), { target: { value: configuredTopic.id } });
    expect((screen.getByLabelText('API URL (optional)') as HTMLInputElement).value)
      .toBe('https://events.example.test');
    fireEvent.click(screen.getByRole('button', { name: 'Save topic' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledWith(configuredTopic.id, expect.objectContaining({
      apiUrl: 'https://events.example.test'
    })));
  });

  it('keeps admin views focused on operations and user views focused on alerts', () => {
    const props = {
      alerts: [alert],
      deliveries: [],
      loading: false,
      onCreateAlert: vi.fn(),
      onUpdateAlert: vi.fn(),
      onDeleteAlert: vi.fn(),
      onToggleAlert: vi.fn(),
      onEditAlert: vi.fn(),
      onCancelEdit: vi.fn(),
      onClearDeliveryHistory: vi.fn(),
      clearingDeliveryHistory: false,
      topics: [topic],
      adminTopics: [topic],
      onSaveTopic: vi.fn(),
      onDeleteTopic: vi.fn(),
      onDemoEvent: vi.fn(),
      onSignOut: vi.fn(),
      adminUsers: [],
      adminAlerts: [],
      adminEvents: [],
      adminMatches: []
    };

    const { rerender } = render(<Dashboard {...props} user={admin} />);
    expect(screen.queryByText('Your alerts')).toBeNull();
    expect(screen.getByText('Manage topics')).toBeTruthy();

    rerender(<Dashboard {...props} user={user} />);
    expect(screen.getByText('Your alerts')).toBeTruthy();
    expect(screen.queryByText('Manage topics')).toBeNull();
  });

  it('renders delivery metadata and clears history', async () => {
    const onClear = vi.fn().mockResolvedValue(undefined);
    render(<DeliveryHistory deliveries={[delivery]} onClear={onClear} clearing={false} />);

    expect(screen.getByText('Breaking news')).toBeTruthy();
    expect(screen.getByText('email')).toBeTruthy();
    expect(document.querySelector('time')?.getAttribute('dateTime')).toBe(delivery.timestamp);
    fireEvent.click(screen.getByRole('button', { name: 'Delete history' }));
    await waitFor(() => expect(onClear).toHaveBeenCalledOnce());
  });

  it('renders alert removal and login validation feedback', async () => {
    const onDelete = vi.fn();
    render(<AlertList alerts={[alert]} onDelete={onDelete} onEdit={vi.fn()} onToggle={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove News' }));
    expect(onDelete).toHaveBeenCalledWith('alert-1');

    const onSubmit = vi.fn();
    render(<LoginForm onSubmit={onSubmit} loading={false} />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'invalid' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Sign in' }).closest('form')!);
    expect(screen.getByRole('alert').textContent).toContain('valid email');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
