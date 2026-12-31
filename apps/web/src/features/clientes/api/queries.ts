import { useQuery } from '@tanstack/react-query';
import type { components } from '@sinvcar/api-client';
import { fastApi, unwrapResponse } from '../../../api/fastapi';
import { clientesAPI } from '../../../api';
import { apiBackend, type ApiBackend } from '../../shared/api/backend';
import { toPaginated, type PaginatedResponse } from '../../shared/api/responses';

export type Cliente = components['schemas']['ClienteOut'];

export interface ClientesQuery {
  search?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export const clientesKeys = {
  all: ['clientes'] as const,
  list: (backend: ApiBackend, params: ClientesQuery) =>
    [...clientesKeys.all, 'list', backend, params] as const,
};

async function fetchClientes(
  backend: ApiBackend,
  params: ClientesQuery,
): Promise<PaginatedResponse<Cliente>> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/catalogos/clientes', {
      params: { query: params },
    });
    return unwrapResponse(result) as unknown as PaginatedResponse<Cliente>;
  }
  const response = await clientesAPI.getAll(params);
  return toPaginated<Cliente>(response?.data ?? response);
}

export function useClientes(params: ClientesQuery = {}, enabled = true) {
  const backend = apiBackend('clientes');
  return useQuery({
    queryKey: clientesKeys.list(backend, params),
    queryFn: () => fetchClientes(backend, params),
    enabled,
    staleTime: 60_000,
  });
}
