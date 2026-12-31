import { useQuery } from '@tanstack/react-query';
import type { components } from '@sinvcar/api-client';
import { fastApi, unwrapResponse } from '../../../api/fastapi';
import { proveedoresAPI } from '../../../api';
import { apiBackend, type ApiBackend } from '../../shared/api/backend';
import { toPaginated, type PaginatedResponse } from '../../shared/api/responses';

export type Proveedor = components['schemas']['ProveedorOut'];

export interface ProveedoresQuery {
  search?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export const proveedoresKeys = {
  all: ['proveedores'] as const,
  list: (backend: ApiBackend) => [...proveedoresKeys.all, 'list', backend] as const,
};

async function fetchProveedoresPage(
  backend: ApiBackend,
  params: ProveedoresQuery,
): Promise<PaginatedResponse<Proveedor>> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/proveedores/', {
      params: { query: params },
    });
    return unwrapResponse(result) as unknown as PaginatedResponse<Proveedor>;
  }
  const response = await proveedoresAPI.getAll(params);
  return toPaginated<Proveedor>(response?.data ?? response);
}

async function fetchAllProveedores(backend: ApiBackend): Promise<Proveedor[]> {
  const first = await fetchProveedoresPage(backend, { page: 1 });
  const collected = [...first.results];
  const pageSize = first.results.length || 20;
  const totalPages = Math.ceil(first.count / pageSize);

  for (let page = 2; page <= totalPages; page += 1) {
    const nextPage = await fetchProveedoresPage(backend, { page });
    collected.push(...nextPage.results);
  }
  return collected;
}

export function useAllProveedores(enabled = true) {
  const backend = apiBackend('proveedores');
  return useQuery({
    queryKey: proveedoresKeys.list(backend),
    queryFn: () => fetchAllProveedores(backend),
    enabled,
    staleTime: 60_000,
  });
}
