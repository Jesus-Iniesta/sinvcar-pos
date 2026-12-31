export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export function toPaginated<T>(source: unknown): PaginatedResponse<T> {
  const value = source as
    | {
        data?: unknown;
        count?: number;
        next?: string | null;
        previous?: string | null;
        results?: T[];
      }
    | T[]
    | undefined;
  const payload = value && !Array.isArray(value) && 'data' in value ? value.data : value;

  if (Array.isArray(payload)) {
    return {
      count: payload.length,
      next: null,
      previous: null,
      results: payload,
    };
  }

  const object = (payload ?? {}) as {
    count?: number;
    next?: string | null;
    previous?: string | null;
    results?: T[];
  };
  const results = Array.isArray(object.results) ? object.results : [];
  return {
    count: typeof object.count === 'number' ? object.count : results.length,
    next: object.next ?? null,
    previous: object.previous ?? null,
    results,
  };
}

export function toList<T>(source: unknown): T[] {
  return toPaginated<T>(source).results;
}
