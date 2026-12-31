import { useQuery } from '@tanstack/react-query';
import type { components } from '@sinvcar/api-client';
import { fastApi, unwrapResponse } from '../../../api/fastapi';
import { inventarioFisicoAPI, inventarioFisicoDetalleAPI } from '../../../api';
import { apiBackend, type ApiBackend } from '../../shared/api/backend';
import {
  toList,
  toPaginated,
  type PaginatedResponse,
} from '../../shared/api/responses';

export type Fisico = components['schemas']['FisicoOut'];
export type FisicoDetalle = components['schemas']['FisicoDetalleOut'];

export interface FisicoQuery {
  search?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
  inestado?: string;
  ina?: string;
  inb?: string;
  inc?: string;
  ind?: string;
  inconfigu?: string;
}

export interface FisicoDetalleQuery {
  inconsinv?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface FisicoDetallePack {
  header: Fisico;
  detalles: FisicoDetalle[];
}

export const inventarioFisicoKeys = {
  all: ['inventario-fisico'] as const,
  list: (backend: ApiBackend, params: FisicoQuery) =>
    [...inventarioFisicoKeys.all, 'list', backend, params] as const,
  detail: (backend: ApiBackend, inconsecu: string) =>
    [...inventarioFisicoKeys.all, 'detail', backend, inconsecu] as const,
};

async function fetchFisicosPage(
  backend: ApiBackend,
  params: FisicoQuery,
): Promise<PaginatedResponse<Fisico>> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/inventario/fisico', {
      params: { query: params },
    });
    return unwrapResponse(result) as unknown as PaginatedResponse<Fisico>;
  }
  const response = await inventarioFisicoAPI.getAll(params);
  return toPaginated<Fisico>(response?.data ?? response);
}

async function fetchFisicoDetallePack(
  backend: ApiBackend,
  inconsecu: string,
): Promise<FisicoDetallePack> {
  if (backend === 'fastapi') {
    const [headerResult, detalleResult] = await Promise.all([
      fastApi.GET('/api/v2/inventario/fisico/{inconsecu}', {
        params: { path: { inconsecu } },
      }),
      fastApi.GET('/api/v2/inventario/fisico-detalle', {
        params: {
          query: { inconsinv: inconsecu, ordering: '-infechhor', page_size: 1000 },
        },
      }),
    ]);
    const header = unwrapResponse(headerResult) as Fisico;
    const detalles = unwrapResponse(detalleResult) as unknown as PaginatedResponse<FisicoDetalle>;
    return { header, detalles: detalles.results };
  }

  const [headerResponse, detalleResponse] = await Promise.all([
    inventarioFisicoAPI.getById(inconsecu),
    inventarioFisicoDetalleAPI.getAll({
      inconsinv: inconsecu,
      ordering: '-infechhor',
    }),
  ]);
  return {
    header: (headerResponse?.data ?? headerResponse) as Fisico,
    detalles: toList<FisicoDetalle>(detalleResponse?.data ?? detalleResponse),
  };
}

export function useInventariosFisicos(params: FisicoQuery = {}, enabled = true) {
  const backend = apiBackend('inventario-fisico');
  return useQuery({
    queryKey: inventarioFisicoKeys.list(backend, params),
    queryFn: () => fetchFisicosPage(backend, params),
    enabled,
    staleTime: 30_000,
  });
}

export function fisicoDetalleQueryOptions(inconsecu: string) {
  const backend = apiBackend('inventario-fisico');
  return {
    queryKey: inventarioFisicoKeys.detail(backend, inconsecu),
    queryFn: () => fetchFisicoDetallePack(backend, inconsecu),
    staleTime: 0,
  };
}
