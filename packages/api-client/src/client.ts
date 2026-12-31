import createClient from 'openapi-fetch';
import type { paths } from './schema';

export interface CreateApiClientOptions {
  baseUrl: string;
  fetch?: typeof fetch;
}

export type ApiClient = ReturnType<typeof createClient<paths>>;

export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, body: unknown) {
    super(`API request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export function createApiClient(options: CreateApiClientOptions): ApiClient {
  return createClient<paths>({
    baseUrl: options.baseUrl,
    fetch: options.fetch,
  });
}

export type { components, operations, paths } from './schema';
