import { create } from 'zustand';

export const useInventarioStore = create((set) => ({
  articulos: [],
  articuloSeleccionado: null,
  marcas: [],
  unidades: [],
  isLoading: false,
  error: null,

  // Setters
  setArticulos: (articulos) => set({ articulos }),
  setArticuloSeleccionado: (articulo) => set({ articuloSeleccionado: articulo }),
  setMarcas: (marcas) => set({ marcas }),
  setUnidades: (unidades) => set({ unidades }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  // Limpiar
  clearError: () => set({ error: null }),
  clearArticuloSeleccionado: () => set({ articuloSeleccionado: null }),
}));

export const useProveedoresStore = create((set) => ({
  proveedores: [],
  proveedorSeleccionado: null,
  isLoading: false,
  error: null,

  setProveedores: (proveedores) => set({ proveedores }),
  setProveedorSeleccionado: (proveedor) => set({ proveedorSeleccionado: proveedor }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  
  clearError: () => set({ error: null }),
  clearProveedorSeleccionado: () => set({ proveedorSeleccionado: null }),
}));

export const useComprasStore = create((set) => ({
  compras: [],
  compraSeleccionada: null,
  detalles: [],
  isLoading: false,
  error: null,

  setCompras: (compras) => set({ compras }),
  setCompraSeleccionada: (compra) => set({ compraSeleccionada: compra }),
  setDetalles: (detalles) => set({ detalles }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  
  clearError: () => set({ error: null }),
  clearCompraSeleccionada: () => set({ compraSeleccionada: null }),
}));
