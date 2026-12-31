import { useState, useEffect } from 'react';
import { permisosAPI } from '../api';
import { useAuthStore } from '../store/authStore';

/**
 * Hook para verificar permisos de tareas del usuario actual
 * @returns {Object} { permisos: Set, loading: boolean, hasPermiso: function }
 */
export function usePermisos() {
  const [permisos, setPermisos] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();

  useEffect(() => {
    if (user?.usuclave) {
      fetchPermisos();
    }
  }, [user]);

  const fetchPermisos = async () => {
    try {
      setLoading(true);
      const response = await permisosAPI.getByUsuario(user.usuclave);
      const permisosData = Array.isArray(response.data) 
        ? response.data 
        : (response.data?.results || []);
      
      // Crear Set con las tareas que tienen permiso true
      const tareasPermitidas = new Set(
        permisosData
          .filter(p => p.tppermis)
          .map(p => p.codtare)
      );
      
      console.log('Permisos del usuario:', Array.from(tareasPermitidas));
      setPermisos(tareasPermitidas);
    } catch (err) {
      console.error('Error al cargar permisos:', err);
      setPermisos(new Set());
    } finally {
      setLoading(false);
    }
  };

  /**
   * Verificar si el usuario tiene permiso para una tarea específica
   * @param {string} tareaId - ID de la tarea (ej: "009")
   * @returns {boolean}
   */
  const hasPermiso = (tareaId) => {
    return permisos.has(tareaId);
  };

  /**
   * Verificar si el usuario tiene al menos uno de los permisos
   * @param {string[]} tareasIds - Array de IDs de tareas
   * @returns {boolean}
   */
  const hasAnyPermiso = (tareasIds) => {
    return tareasIds.some(tareaId => permisos.has(tareaId));
  };

  /**
   * Verificar si el usuario tiene todos los permisos
   * @param {string[]} tareasIds - Array de IDs de tareas
   * @returns {boolean}
   */
  const hasAllPermisos = (tareasIds) => {
    return tareasIds.every(tareaId => permisos.has(tareaId));
  };

  return {
    permisos,
    loading,
    hasPermiso,
    hasAnyPermiso,
    hasAllPermisos,
    refetch: fetchPermisos
  };
}
