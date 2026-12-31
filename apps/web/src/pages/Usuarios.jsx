import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UsuariosList from '../components/usuarios/UsuariosList';
import UsuarioForm from '../components/usuarios/UsuarioForm';
import AsignarTareas from '../components/usuarios/AsignarTareas';
import CambiarPassword from '../components/usuarios/CambiarPassword';
import { useAuthStore } from '../store/authStore';
import { usePermisos } from '../hooks/usePermisos';
import '../styles/usuarios/Usuarios.css';

export default function Usuarios() {
  const [view, setView] = useState('list'); // 'list', 'create', 'edit'
  const [selectedUsuario, setSelectedUsuario] = useState(null);
  const [showAsignarTareas, setShowAsignarTareas] = useState(false);
  const [showCambiarPassword, setShowCambiarPassword] = useState(false);
  const { user } = useAuthStore();
  const { hasPermiso, loading } = usePermisos();
  const navigate = useNavigate();

  // Verificar permiso de acceso al módulo (Tarea 009)
  if (!loading && !hasPermiso('009')) {
    return (
      <div className="usuarios-page">
        <div className="access-denied">
          <h2>⛔ Acceso Denegado</h2>
          <p>No tienes permisos para acceder al módulo de usuarios.</p>
          <p>Se requiere el permiso: <strong>009 - Administración de Usuarios</strong></p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary">
            Volver al Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="usuarios-page">
        <div className="loading-container">
          <div className="loading">Verificando permisos...</div>
        </div>
      </div>
    );
  }

  const handleCreate = () => {
    setSelectedUsuario(null);
    setView('create');
  };

  const handleEdit = (usuario) => {
    setSelectedUsuario(usuario);
    setView('edit');
  };

  const handleAssignTasks = (usuario) => {
    setSelectedUsuario(usuario);
    setShowAsignarTareas(true);
  };

  const handleChangePassword = (usuario) => {
    setSelectedUsuario(usuario);
    setShowCambiarPassword(true);
  };

  const handleSuccess = () => {
    setView('list');
    setSelectedUsuario(null);
  };

  const handleCancel = () => {
    setView('list');
    setSelectedUsuario(null);
  };

  return (
    <div className="usuarios-page">
      <div className="page-header">
        <div className="header-left">
          <button onClick={() => navigate('/dashboard')} className="btn-back">
            ← Volver al Dashboard
          </button>
          <h1>👥 Gestión de Usuarios</h1>
        </div>
        <div className="header-actions">
          {view === 'list' && (
            <>
              <button onClick={handleCreate} className="btn-primary">
                ➕ Nuevo Usuario
              </button>
              
              {/* Botones de submódulos si tiene los permisos */}
              {hasPermiso('011') && (
                <button onClick={() => navigate('/niveles')} className="btn-secondary">
                  🎯 Consultar Niveles
                </button>
              )}
              {hasPermiso('010') && (
                <button onClick={() => navigate('/tareas')} className="btn-secondary">
                  📋 Consultar Tareas
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="page-content">
        {view === 'list' && (
          <UsuariosList
            onEdit={handleEdit}
            onAssignTasks={handleAssignTasks}
            onChangePassword={handleChangePassword}
          />
        )}

        {(view === 'create' || view === 'edit') && (
          <div className="form-container">
            <h2>{view === 'create' ? 'Crear Nuevo Usuario' : 'Editar Usuario'}</h2>
            <UsuarioForm
              usuario={selectedUsuario}
              onSuccess={handleSuccess}
              onCancel={handleCancel}
            />
          </div>
        )}
      </div>

      {showAsignarTareas && selectedUsuario && (
        <AsignarTareas
          usuario={selectedUsuario}
          onClose={() => {
            setShowAsignarTareas(false);
            setSelectedUsuario(null);
          }}
        />
      )}

      {showCambiarPassword && selectedUsuario && (
        <CambiarPassword
          usuario={selectedUsuario}
          currentUser={user}
          onClose={() => {
            setShowCambiarPassword(false);
            setSelectedUsuario(null);
          }}
        />
      )}
    </div>
  );
}
