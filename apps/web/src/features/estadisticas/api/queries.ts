import { useQuery } from '@tanstack/react-query';
import type { components } from '@sinvcar/api-client';
import { fastApi, unwrapResponse } from '../../../api/fastapi';
import {
  almacenesTraspasoAPI,
  estadisticasAPI,
  estadisticasDetalleAPI,
} from '../../../api';
import { apiBackend, type ApiBackend } from '../../shared/api/backend';
import {
  toList,
  toPaginated,
  type PaginatedResponse,
} from '../../shared/api/responses';

export type Estadistica = components['schemas']['EstadisticaOut'];
export type EstadisticaDetalle = components['schemas']['DetalleEstadisticaOut'];
export type AlmacenTraspaso = components['schemas']['AlmacenTraspasoOut'];

export interface EstadisticasQuery {
  search?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface EstadisticaDetallePack {
  estadistica: Estadistica;
  detalles: EstadisticaDetalle[];
}

export const estadisticasKeys = {
  all: ['estadisticas'] as const,
  list: (backend: ApiBackend) => [...estadisticasKeys.all, 'list', backend] as const,
  detail: (backend: ApiBackend, consecu: string) =>
    [...estadisticasKeys.all, 'detail', backend, consecu] as const,
  almacenes: (backend: ApiBackend) =>
    [...estadisticasKeys.all, 'almacenes', backend] as const,
};

async function fetchEstadisticas(backend: ApiBackend): Promise<Estadistica[]> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/estadisticas', {
      params: { query: { page_size: 200 } },
    });
    const page = unwrapResponse(result) as unknown as PaginatedResponse<Estadistica>;
    return page.results;
  }
  const response = await estadisticasAPI.getAll({ limit: 200 });
  const data = response?.data ?? response;
  return toList<Estadistica>(data);
}

async function fetchEstadisticaDetallePack(
  backend: ApiBackend,
  consecu: string,
): Promise<EstadisticaDetallePack> {
  if (backend === 'fastapi') {
    const [estadisticaResult, detalleResult] = await Promise.all([
      fastApi.GET('/api/v2/estadisticas/{evconsecu}', {
        params: { path: { evconsecu: consecu } },
      }),
      fastApi.GET('/api/v2/estadisticas/detalles', {
        params: { query: { eaconsest: consecu, page_size: 1000 } },
      }),
    ]);
    const estadistica = unwrapResponse(estadisticaResult) as Estadistica;
    const detalles = unwrapResponse(detalleResult) as unknown as PaginatedResponse<EstadisticaDetalle>;
    return { estadistica, detalles: detalles.results };
  }

  const [estadisticaResponse, detalleResponse] = await Promise.all([
    estadisticasAPI.getById(consecu),
    estadisticasDetalleAPI.getByEstadistica(consecu, { limit: 100000 }),
  ]);
  return {
    estadistica: (estadisticaResponse?.data ?? estadisticaResponse) as Estadistica,
    detalles: toList<EstadisticaDetalle>(detalleResponse?.data ?? detalleResponse),
  };
}

async function fetchAlmacenes(backend: ApiBackend): Promise<AlmacenTraspaso[]> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/catalogos/almacenes-traspaso', {
      params: { query: { page_size: 200 } },
    });
    const page = unwrapResponse(result) as unknown as PaginatedResponse<AlmacenTraspaso>;
    return page.results;
  }
  const response = await almacenesTraspasoAPI.getAll({ limit: 200 });
  return toList<AlmacenTraspaso>(response?.data ?? response);
}

export function useEstadisticas(enabled = true) {
  const backend = apiBackend('estadisticas');
  return useQuery({
    queryKey: estadisticasKeys.list(backend),
    queryFn: () => fetchEstadisticas(backend),
    enabled,
    staleTime: 30_000,
  });
}

export function useAlmacenesTraspaso(enabled = true) {
  const backend = apiBackend('estadisticas');
  return useQuery({
    queryKey: estadisticasKeys.almacenes(backend),
    queryFn: () => fetchAlmacenes(backend),
    enabled,
    staleTime: 120_000,
  });
}

export function estadisticaDetalleQueryOptions(consecu: string) {
  const backend = apiBackend('estadisticas');
  return {
    queryKey: estadisticasKeys.detail(backend, consecu),
    queryFn: () => fetchEstadisticaDetallePack(backend, consecu),
    staleTime: 0,
  };
}
