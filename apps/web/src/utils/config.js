import { isDesktop, isMobile } from './platform';

// API Base URL por plataforma
const getApiUrl = () => {
  if (isDesktop()) {
    // Desktop (Tauri) corre en la misma maquina: priorizar localhost.
    return (
      import.meta.env.VITE_API_URL_DESKTOP
      || import.meta.env.VITE_API_URL
      || 'http://127.0.0.1:8000/api'
    );
  }

  if (isMobile()) {
    // Mobile requiere URL accesible en red local.
    return import.meta.env.VITE_API_URL_NATIVE || 'http://192.168.1.100:8000/api';
  }
  
  // Para web y desktop
  return import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
};

export const API_URL = getApiUrl();

// Configuraciones específicas por plataforma
export const CONFIG = {
  platform: isDesktop() ? 'desktop' : (isMobile() ? 'mobile' : 'web'),
  isNative: isDesktop() || isMobile(),
  apiUrl: API_URL,
  enablePushNotifications: isDesktop() || isMobile(),
  enableBiometrics: isDesktop() || isMobile(),
  storageType: (isDesktop() || isMobile()) ? 'native' : 'localStorage',
};
