export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly details?: { field: string; message: string }[]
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
      let code: string | undefined;
      let details: { field: string; message: string }[] | undefined;
      try {
        const rawBody = await response.text();
        try {
          const body = JSON.parse(rawBody) as { message?: string; code?: string; details?: { field: string; message: string }[] };
          if (body.message) message = body.message;
          code = body.code;
          details = body.details;
        } catch {
          if (rawBody) message = rawBody;
        }
      } catch {
        // Preserve the status-based error when an error body cannot be read.
      }
      throw new ApiError(message, response.status, code, details);
    }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }
}
