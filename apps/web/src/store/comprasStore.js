import { create } from 'zustand';

export const useComprasStore = create((set) => ({
  almacenGlobal: null,
  
  // Inicializar el almacén al abrir Compras
  initAlmacen: (userAlmacen) => {
    set({ almacenGlobal: userAlmacen || 'A' });
  },
  
  // Cambiar el almacén si es necesario
  setAlmacen: (almacen) => {
    set({ almacenGlobal: almacen || 'A' });
  },
  
  // Obtener el almacén actual
  getAlmacen: () => {
    const state = useComprasStore.getState();
    return state.almacenGlobal || 'A';
  },
  
  // Limpiar el almacén al salir de Compras
  clearAlmacen: () => {
    set({ almacenGlobal: null });
  },
}));
