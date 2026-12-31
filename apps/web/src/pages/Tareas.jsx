import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermisos } from '../hooks/usePermisos';
import TareasList from '../components/tareas/TareasList';
import TareaForm from '../components/tareas/TareaForm';
import MisTareas from '../components/tareas/MisTareas';
import PlantillaForm from '../components/tareas/PlantillaForm';
import '../../src/styles/tareas/Tareas.css';

/**
 * Página principal de gestión de tareas
 * Muestra tabs para ver todas las tareas y las tareas del usuario
 * Permite crear nuevas tareas y plantillas de permisos
 */
const Tareas = () => {
  const [activeTab, setActiveTab] = useState('todas'); // 'todas' | 'mistarea'
  const [view, setView] = useState('list'); // 'list' | 'create' | 'edit' | 'plantilla'
  const [selectedTarea, setSelectedTarea] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchType, setSearchType] = useState('TAREA'); // 'TAREA' | 'INTERFAZ'
  const { hasPermiso, loading: permisosLoading } = usePermisos();
  const navigate = useNavigate();

  // Permisos necesarios (ajustar según tus códigos de tareas)
  const puedeGestionarTareas = hasPermiso('010'); // Permiso para gestionar tareas (crear/editar)

  const handleEdit = (tarea) => {
    setSelectedTarea(tarea);
    setView('edit');
  };

  const handleBack = () => {
    setSelectedTarea(null);
    setView('list');
  };

  const handleCreated = () => {
    handleBack();
  };

  if (permisosLoading) {
    return <div className="loading">Cargando permisos...</div>;
  }

  // Renderizar según la vista actual
  if (view === 'create') {
    return (
      <div className="tareas-page">
        <TareaForm onCancel={handleBack} onSuccess={handleCreated} />
      </div>
    );
  }

  if (view === 'edit' && selectedTarea) {
    return (
      <div className="tareas-page">
        <TareaForm
          tarea={selectedTarea}
          onCancel={handleBack}
          onSuccess={handleCreated}
        />
      </div>
    );
  }

  if (view === 'plantilla') {
    return (
      <div className="tareas-page">
        <PlantillaForm onCancel={handleBack} onSuccess={handleBack} />
      </div>
    );
  }

  // Vista principal con tabs
  return (
    <div className="tareas-page">
      <div className="page-header">
        <button 
          onClick={() => navigate(hasPermiso('009') ? '/usuarios' : '/dashboard')} 
          className="btn-back"
        >
          ← {hasPermiso('009') ? 'Volver a Usuarios' : 'Volver al Dashboard'}
        </button>
        <div className="header-content">
          <h1>Gestión de Tareas</h1>
        </div>
        
        {puedeGestionarTareas && (
          <div className="header-actions">
            <button
              className="btn btn-primary"
              onClick={() => setView('create')}
            >
              ➕ Nueva Tarea
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setView('plantilla')}
            >
              📋 Crear Plantilla
            </button>
          </div>
        )}
      </div>

      {/* Tabs con buscador */}
      <div className="tabs-container">
        <div className="tabs-with-search">
          <div className="tabs">
            <button
              className={`tab ${activeTab === 'todas' ? 'active' : ''}`}
              onClick={() => setActiveTab('todas')}
            >
              📋 Todas las Tareas
            </button>
            <button
              className={`tab ${activeTab === 'mistarea' ? 'active' : ''}`}
              onClick={() => setActiveTab('mistarea')}
            >
              ✅ Mis Tareas
            </button>
          </div>
          {activeTab === 'todas' && (
            <div className="search-section-inline">
              <select 
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
                className="search-type-select"
              >
                <option value="TAREA">TAREA</option>
                <option value="INTERFAZ">INTERFAZ</option>
              </select>
              <input
                type="text"
                placeholder={`🔍 Buscar ${searchType.toLowerCase()}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input-inline"
              />
              <button 
                className="btn-search-inline"
                onClick={() => setSearchTerm('')}
              >
                {searchTerm ? '✖️ Limpiar' : '🔍 Buscar'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Contenido de los tabs */}
      <div className="tab-content">
        {activeTab === 'todas' && (
          <TareasList
            onEdit={handleEdit}
            puedeGestionar={puedeGestionarTareas}
            searchTerm={searchTerm}
            searchType={searchType}
          />
        )}
        {activeTab === 'mistarea' && <MisTareas />}
      </div>
    </div>
  );
};

export default Tareas;
