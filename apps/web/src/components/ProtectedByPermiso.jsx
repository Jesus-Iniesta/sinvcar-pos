import { Navigate } from 'react-router-dom';
import { usePermisos } from '../hooks/usePermisos';

/**
 * Componente para proteger rutas basado en permisos de tareas
 * @param {Object} props
 * @param {React.Component} props.children - Componente a renderizar si tiene permiso
 * @param {string} props.tareaRequerida - ID de la tarea requerida (ej: "009")
 * @param {string} props.redirectTo - Ruta a la que redirigir si no tiene permiso
 */
export default function ProtectedByPermiso({ children, tareaRequerida, redirectTo = '/dashboard' }) {
  const { hasPermiso, loading } = usePermisos();

  if (loading) {
    return (
      <div className="loading-container" style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh' 
      }}>
        <div className="loading">Verificando permisos...</div>
      </div>
    );
  }

  if (!hasPermiso(tareaRequerida)) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}
