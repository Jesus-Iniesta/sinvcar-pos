import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermisos } from '../hooks/usePermisos';
import NivelesList from '../components/niveles/NivelesList';
import NivelForm from '../components/niveles/NivelForm';
import '../styles/niveles/Niveles.css';

export default function Niveles() {
  const [view, setView] = useState('list'); // 'list', 'create', 'edit'
  const [selectedNivel, setSelectedNivel] = useState(null);
  const { hasPermiso, loading } = usePermisos();
  const navigate = useNavigate();

  // Verificar permiso de gestión de niveles (Tarea 011)
  if (!loading && !hasPermiso('011')) {
    return (
      <div className="niveles-page">
        <div className="access-denied">
          <h2>⛔ Acceso Denegado</h2>
          <p>No tienes permisos para gestionar niveles de usuario.</p>
          <p>Se requiere el permiso: <strong>011 - Gestión de Niveles</strong></p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary">
            Volver al Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="niveles-page">
        <div className="loading-container">
          <div className="loading">Verificando permisos...</div>
        </div>
      </div>
    );
  }

  const handleCreate = () => {
    setSelectedNivel(null);
    setView('create');
  };

  const handleEdit = (nivel) => {
    setSelectedNivel(nivel);
    setView('edit');
  };

  const handleSuccess = () => {
    setView('list');
    setSelectedNivel(null);
  };

  const handleCancel = () => {
    setView('list');
    setSelectedNivel(null);
  };

  return (
    <div className="niveles-page">
      <div className="page-header">
        <div className="header-left">
          {/* Si tiene permiso de usuarios (009), regresar a usuarios, si no, al dashboard */}
          <button 
            onClick={() => navigate(hasPermiso('009') ? '/usuarios' : '/dashboard')} 
            className="btn-back"
          >
            ← {hasPermiso('009') ? 'Volver a Usuarios' : 'Volver al Dashboard'}
          </button>
          <h1>🎯 Gestión de Niveles de Usuario</h1>
        </div>
        {view === 'list' && (
          <button onClick={handleCreate} className="btn-primary">
            ➕ Nuevo Nivel
          </button>
        )}
      </div>

      <div className="page-content">
        {view === 'list' && (
          <NivelesList onEdit={handleEdit} />
        )}

        {(view === 'create' || view === 'edit') && (
          <NivelForm
            nivel={selectedNivel}
            onSuccess={handleSuccess}
            onCancel={handleCancel}
          />
        )}
      </div>
    </div>
  );
}
