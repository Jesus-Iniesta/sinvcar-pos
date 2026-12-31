export type ApiBackend = 'fastapi' | 'django';

export type BackendModule =
  | 'articulos'
  | 'clientes'
  | 'proveedores'
  | 'inventario-fisico'
  | 'estadisticas';

const moduleFlags: Record<BackendModule, string | undefined> = {
  articulos: import.meta.env.VITE_FASTAPI_ARTICULOS,
  clientes: import.meta.env.VITE_FASTAPI_CLIENTES,
  proveedores: import.meta.env.VITE_FASTAPI_PROVEEDORES,
  'inventario-fisico': import.meta.env.VITE_FASTAPI_INVENTARIO_FISICO,
  estadisticas: import.meta.env.VITE_FASTAPI_ESTADISTICAS,
};

export function apiBackend(module: BackendModule): ApiBackend {
  const value = moduleFlags[module]?.trim().toLowerCase();
  if (!value) return 'fastapi';
  return ['false', '0', 'off', 'django'].includes(value) ? 'django' : 'fastapi';
}

export function isFastApiEnabled(module: BackendModule): boolean {
  return apiBackend(module) === 'fastapi';
}
