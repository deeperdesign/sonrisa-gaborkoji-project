export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidSlackWebhookUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.hostname === 'hooks.slack.com' || url.hostname === 'hooks.slack-gov.com') &&
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.pathname.startsWith('/services/');
  } catch {
    return false;
  }
}
