import { useEffect } from 'react';
import { AppRoutes } from './routes';
import { useAuthStore } from './store/authStore';
import './App.css';

function App() {
  const checkAuth = useAuthStore((state) => state.checkAuth);

  useEffect(() => {
    // Verificar autenticación al cargar la app
    checkAuth();
  }, [checkAuth]);

  return <AppRoutes />;
}

export default App;
