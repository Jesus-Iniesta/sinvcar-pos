/**
 * Utilidades para manejo de cache en localStorage
 * Optimiza peticiones a la base de datos guardando datos en el navegador
 */

/**
 * Guardar datos en cache con timestamp
 * @param {string} key - Clave del cache
 * @param {any} data - Datos a guardar
 * @param {number} duration - Duración del cache en milisegundos (opcional)
 */
export const setCache = (key, data, duration = 60 * 60 * 1000) => {
  try {
    const cacheData = {
      data,
      timestamp: new Date().getTime(),
      duration,
    };
    localStorage.setItem(key, JSON.stringify(cacheData));
    console.log(`💾 Cache guardado: ${key} (${Array.isArray(data) ? data.length + ' items' : 'datos'})`);
    return true;
  } catch (error) {
    console.error(`Error al guardar cache (${key}):`, error);
    // Si hay error de cuota, intentar limpiar caches antiguos
    if (error.name === 'QuotaExceededError') {
      console.warn('⚠️ Cuota de localStorage excedida, limpiando caches antiguos...');
      clearExpiredCaches();
    }
    return false;
  }
};

/**
 * Obtener datos del cache si no ha expirado
 * @param {string} key - Clave del cache
 * @returns {any|null} - Datos del cache o null si no existe o expiró
 */
export const getCache = (key) => {
  try {
    const cached = localStorage.getItem(key);
    if (!cached) return null;

    const cacheData = JSON.parse(cached);
    const ahora = new Date().getTime();
    const edad = ahora - cacheData.timestamp;

    // Verificar si el cache ha expirado
    if (edad > cacheData.duration) {
      console.log(`⏰ Cache expirado: ${key} (edad: ${Math.round(edad / 1000 / 60)} minutos)`);
      localStorage.removeItem(key);
      return null;
    }

    console.log(`📦 Cache válido: ${key} (edad: ${Math.round(edad / 1000 / 60)} minutos)`);
    return cacheData.data;
  } catch (error) {
    console.error(`Error al leer cache (${key}):`, error);
    return null;
  }
};

/**
 * Eliminar un cache específico
 * @param {string} key - Clave del cache a eliminar
 */
export const removeCache = (key) => {
  try {
    localStorage.removeItem(key);
    console.log(`🗑️ Cache eliminado: ${key}`);
    return true;
  } catch (error) {
    console.error(`Error al eliminar cache (${key}):`, error);
    return false;
  }
};

/**
 * Limpiar todos los caches expirados
 */
export const clearExpiredCaches = () => {
  try {
    const ahora = new Date().getTime();
    let cachesEliminados = 0;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;

      try {
        const value = localStorage.getItem(key);
        const cacheData = JSON.parse(value);

        // Si tiene estructura de cache y está expirado
        if (cacheData?.timestamp && cacheData?.duration) {
          const edad = ahora - cacheData.timestamp;
          if (edad > cacheData.duration) {
            localStorage.removeItem(key);
            cachesEliminados++;
          }
        }
      } catch {
        // No es un cache válido, continuar
      }
    }

    if (cachesEliminados > 0) {
      console.log(`🧹 ${cachesEliminados} caches expirados eliminados`);
    }

    return cachesEliminados;
  } catch (error) {
    console.error('Error al limpiar caches expirados:', error);
    return 0;
  }
};

/**
 * Obtener información sobre el uso de localStorage
 */
export const getCacheStats = () => {
  try {
    let totalSize = 0;
    let cacheCount = 0;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;

      const value = localStorage.getItem(key);
      totalSize += key.length + (value?.length || 0);

      try {
        const cacheData = JSON.parse(value);
        if (cacheData?.timestamp && cacheData?.duration) {
          cacheCount++;
        }
      } catch {
        // No es un cache
      }
    }

    const stats = {
      totalItems: localStorage.length,
      cacheItems: cacheCount,
      totalSizeKB: Math.round(totalSize / 1024),
      estimatedLimitKB: 5120, // ~5MB típico en navegadores
      usagePercent: Math.round((totalSize / (5 * 1024 * 1024)) * 100),
    };

    console.log('📊 Estadísticas de Cache:', stats);
    return stats;
  } catch (error) {
    console.error('Error al obtener estadísticas de cache:', error);
    return null;
  }
};

/**
 * Verificar si hay espacio disponible en localStorage
 */
export const hasStorageSpace = () => {
  try {
    const testKey = '__storage_test__';
    localStorage.setItem(testKey, 'test');
    localStorage.removeItem(testKey);
    return true;
  } catch (error) {
    return false;
  }
};
