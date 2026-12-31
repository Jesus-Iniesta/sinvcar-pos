import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authAPI, usuariosAPI } from '../api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Login
      login: async (credentials) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authAPI.login(credentials);
          const { access, refresh } = response.data;
          
          // Guardar tokens
          localStorage.setItem('access_token', access);
          localStorage.setItem('refresh_token', refresh);

          // Obtener datos del usuario
          const userResponse = await usuariosAPI.getMe();
          
          set({
            user: userResponse.data,
            isAuthenticated: true,
            isLoading: false,
          });

          return { success: true };
        } catch (error) {
          const errorData = error?.response?.data;
          const isNetworkError = error?.code === 'ERR_NETWORK' || !error?.response;
          const message = errorData?.detail
            || errorData?.no_active_account
            || errorData?.error
            || (isNetworkError ? 'Error de red: no se pudo conectar al servidor.' : null)
            || error?.message
            || 'Error al iniciar sesión';

          set({
            error: message,
            isLoading: false,
          });
          return { success: false, error: errorData || { detail: message } };
        }
      },

      // Logout
      logout: () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        set({
          user: null,
          isAuthenticated: false,
          error: null,
        });
      },

      // Verificar autenticación
      checkAuth: async () => {
        const token = localStorage.getItem('access_token');
        if (!token) {
          set({ isAuthenticated: false, user: null });
          return;
        }

        try {
          await authAPI.verify(token);
          // Si el token es válido, obtener datos del usuario
          const userResponse = await usuariosAPI.getMe();
          set({
            user: userResponse.data,
            isAuthenticated: true,
          });
        } catch (error) {
          // Token inválido, limpiar estado
          get().logout();
        }
      },

      // Limpiar errores
      clearError: () => set({ error: null }),

      // Actualizar datos del usuario
      updateUser: (userData) => {
        set({ user: userData });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
