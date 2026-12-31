import { Capacitor } from '@capacitor/core';

// Detectar plataforma
export const getPlatform = () => {
  // Tauri (Desktop)
  if (window.__TAURI__) {
    return 'desktop';
  }
  
  // Capacitor (Mobile)
  if (Capacitor.isNativePlatform()) {
    return Capacitor.getPlatform(); // 'ios' | 'android'
  }
  
  // Web
  return 'web';
};

// Verificar si es app nativa
export const isNative = () => {
  return window.__TAURI__ || Capacitor.isNativePlatform();
};

// Verificar si es móvil
export const isMobile = () => {
  const platform = getPlatform();
  return platform === 'ios' || platform === 'android';
};

// Verificar si es desktop
export const isDesktop = () => {
  return getPlatform() === 'desktop';
};

// Verificar si es web
export const isWeb = () => {
  return getPlatform() === 'web';
};

// Obtener información de la plataforma
export const getPlatformInfo = () => {
  return {
    platform: getPlatform(),
    isNative: isNative(),
    isMobile: isMobile(),
    isDesktop: isDesktop(),
    isWeb: isWeb(),
    userAgent: navigator.userAgent,
  };
};
