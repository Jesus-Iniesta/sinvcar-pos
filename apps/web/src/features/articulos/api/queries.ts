import { useQuery } from '@tanstack/react-query';
import type { components } from '@sinvcar/api-client';
import { fastApi, unwrapResponse } from '../../../api/fastapi';
import * as legacyArticulosAPI from '../../../api/articulos';
import { apiBackend, type ApiBackend } from '../../shared/api/backend';
import {
  toList,
  toPaginated,
  type PaginatedResponse,
} from '../../shared/api/responses';

export type Articulo = components['schemas']['ArticuloOut'];
export type Marca = components['schemas']['MarcaOut'];
export type UnidadMedida = components['schemas']['UnidadMedidaOut'];
export type EscalaPrecios = components['schemas']['EscalaPreciosOut'];

export interface ArticulosQuery {
  search?: string;
  carmarca?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface InventarioProducto {
  producto?: Record<string, unknown> | null;
  inventario_almacenes?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export const articulosKeys = {
  all: ['articulos'] as const,
  lists: () => [...articulosKeys.all, 'list'] as const,
  list: (backend: ApiBackend, params: ArticulosQuery) =>
    [...articulosKeys.lists(), backend, params] as const,
  allList: (backend: ApiBackend) =>
    [...articulosKeys.lists(), backend, { all: true }] as const,
  details: () => [...articulosKeys.all, 'detail'] as const,
  detail: (backend: ApiBackend, carclave: string) =>
    [...articulosKeys.details(), backend, carclave] as const,
  catalogos: () => [...articulosKeys.all, 'catalogos'] as const,
  marcas: (backend: ApiBackend) => [...articulosKeys.catalogos(), backend, 'marcas'] as const,
  unidades: (backend: ApiBackend) => [...articulosKeys.catalogos(), backend, 'unidades'] as const,
  escalas: (backend: ApiBackend) => [...articulosKeys.catalogos(), backend, 'escalas'] as const,
  almacenes: (backend: ApiBackend, carclave: string) =>
    [...articulosKeys.all, 'almacenes', backend, carclave] as const,
  inventario: (backend: ApiBackend, clave: string) =>
    [...articulosKeys.all, 'inventario', backend, clave] as const,
};

async function fetchArticulosPage(
  backend: ApiBackend,
  params: ArticulosQuery,
): Promise<PaginatedResponse<Articulo>> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/inventario/articulos', {
      params: { query: params },
    });
    return unwrapResponse(result) as unknown as PaginatedResponse<Articulo>;
  }
  return toPaginated<Articulo>(await legacyArticulosAPI.getAll(params));
}

async function fetchAllArticulos(backend: ApiBackend): Promise<Articulo[]> {
  const first = await fetchArticulosPage(backend, { page: 1, page_size: 100 });
  const collected = [...first.results];
  const pageSize = first.results.length || 20;
  const totalPages = Math.ceil(first.count / pageSize);

  if (totalPages > 1) {
    const pages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
        fetchArticulosPage(backend, { page: index + 2, page_size: pageSize }),
      ),
    );
    pages.forEach((page) => collected.push(...page.results));
  }
  return collected;
}

async function fetchArticulo(backend: ApiBackend, carclave: string): Promise<Articulo> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/inventario/articulos/{carclave}', {
      params: { path: { carclave } },
    });
    return unwrapResponse(result) as Articulo;
  }
  return (await legacyArticulosAPI.getById(carclave)) as Articulo;
}

async function fetchMarcas(backend: ApiBackend): Promise<Marca[]> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/inventario/marcas');
    return unwrapResponse(result) as Marca[];
  }
  return toList<Marca>(await legacyArticulosAPI.getMarcas());
}

async function fetchUnidades(backend: ApiBackend): Promise<UnidadMedida[]> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/inventario/unidades-medida');
    return toPaginated<UnidadMedida>(unwrapResponse(result)).results;
  }
  return toList<UnidadMedida>(await legacyArticulosAPI.getUnidadesMedida());
}

async function fetchEscalas(backend: ApiBackend): Promise<EscalaPrecios[]> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/inventario/escalas-precios');
    return toPaginated<EscalaPrecios>(unwrapResponse(result)).results;
  }
  return toList<EscalaPrecios>(await legacyArticulosAPI.getEscalasPreciosAlmacen());
}

async function fetchAlmacenesArticulo(
  backend: ApiBackend,
  carclave: string,
): Promise<unknown[]> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET('/api/v2/inventario/articulos/{carclave}/almacenes', {
      params: { path: { carclave } },
    });
    const data = unwrapResponse(result);
    return Array.isArray(data) ? data : toList<unknown>(data);
  }
  return toList<unknown>(await legacyArticulosAPI.getAlmacenesArticulo(carclave));
}

async function fetchInventarioProducto(
  backend: ApiBackend,
  clave: string,
): Promise<InventarioProducto | null> {
  if (backend === 'fastapi') {
    const result = await fastApi.GET(
      '/api/v2/inventario/articulos-almacen/inventario-producto',
      { params: { query: { clave } } },
    );
    return unwrapResponse(result) as InventarioProducto;
  }
  const data = await legacyArticulosAPI.getInventarioProducto(clave);
  return (data ?? null) as InventarioProducto | null;
}

export function useArticulosPage(params: ArticulosQuery = {}, enabled = true) {
  const backend = apiBackend('articulos');
  return useQuery({
    queryKey: articulosKeys.list(backend, params),
    queryFn: () => fetchArticulosPage(backend, params),
    enabled,
    staleTime: 60_000,
  });
}

export function useAllArticulos(enabled = true) {
  const backend = apiBackend('articulos');
  return useQuery({
    queryKey: articulosKeys.allList(backend),
    queryFn: () => fetchAllArticulos(backend),
    enabled,
    staleTime: 60_000,
  });
}

export function useArticulo(carclave: string | undefined, enabled = true) {
  const backend = apiBackend('articulos');
  return useQuery({
    queryKey: articulosKeys.detail(backend, carclave ?? ''),
    queryFn: () => fetchArticulo(backend, carclave ?? ''),
    enabled: enabled && Boolean(carclave),
    staleTime: 60_000,
  });
}

export function useMarcas(enabled = true) {
  const backend = apiBackend('articulos');
  return useQuery({
    queryKey: articulosKeys.marcas(backend),
    queryFn: () => fetchMarcas(backend),
    enabled,
    staleTime: 120_000,
  });
}

export function useUnidadesMedida(enabled = true) {
  const backend = apiBackend('articulos');
  return useQuery({
    queryKey: articulosKeys.unidades(backend),
    queryFn: () => fetchUnidades(backend),
    enabled,
    staleTime: 120_000,
  });
}

export function useEscalasPrecios(enabled = true) {
  const backend = apiBackend('articulos');
  return useQuery({
    queryKey: articulosKeys.escalas(backend),
    queryFn: () => fetchEscalas(backend),
    enabled,
    staleTime: 60_000,
  });
}

export function useAlmacenesArticulo(carclave: string | undefined, enabled = true) {
  const backend = apiBackend('articulos');
  return useQuery({
    queryKey: articulosKeys.almacenes(backend, carclave ?? ''),
    queryFn: () => fetchAlmacenesArticulo(backend, carclave ?? ''),
    enabled: enabled && Boolean(carclave),
    staleTime: 30_000,
  });
}

export function useInventarioProducto(clave: string | undefined, enabled = true) {
  const backend = apiBackend('articulos');
  return useQuery({
    queryKey: articulosKeys.inventario(backend, clave ?? ''),
    queryFn: () => fetchInventarioProducto(backend, clave ?? ''),
    enabled: enabled && Boolean(clave),
    staleTime: 0,
  });
}

export function almacenesArticuloQueryOptions(carclave: string) {
  const backend = apiBackend('articulos');
  return {
    queryKey: articulosKeys.almacenes(backend, carclave),
    queryFn: () => fetchAlmacenesArticulo(backend, carclave),
  };
}

export function inventarioProductoQueryOptions(clave: string) {
  const backend = apiBackend('articulos');
  return {
    queryKey: articulosKeys.inventario(backend, clave),
    queryFn: () => fetchInventarioProducto(backend, clave),
  };
}
