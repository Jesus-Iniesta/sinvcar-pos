/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_API_URL_DESKTOP?: string;
  readonly VITE_API_URL_NATIVE?: string;
  readonly VITE_FASTAPI_URL?: string;
  readonly VITE_FASTAPI_ARTICULOS?: string;
  readonly VITE_FASTAPI_CLIENTES?: string;
  readonly VITE_FASTAPI_PROVEEDORES?: string;
  readonly VITE_FASTAPI_INVENTARIO_FISICO?: string;
  readonly VITE_FASTAPI_ESTADISTICAS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.css';
declare module '*.png';
declare module '*.svg';
