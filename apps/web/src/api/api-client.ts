export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class ApiClient {
  constructor(
    private readonly baseUrl: string,
    fetcher?: typeof fetch
  ) {
    this.fetcher = fetcher ?? globalThis.fetch.bind(globalThis);
  }

  private readonly fetcher: typeof fetch;

  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    headers.set('content-type', 'application/json');

    const response = await this.fetcher(`${this.baseUrl}${path}`, {
      ...options,
      headers,
      credentials: 'include'
    });
    if (!response.ok) {
      let message = `Request failed with status ${response.status}`;
      try {
        const body = await response.text();
        if (body) message = body;
      } catch {
        // Preserve the status-based error when an error body cannot be read.
      }
      throw new ApiError(message, response.status);
    }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }
}
