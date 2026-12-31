import { useState, useEffect } from 'react';
import tareasAPI from '../../api/tareas';
import '../../styles/tareas/MisTareas.css';

/**
 * Componente para mostrar las tareas asignadas al usuario actual
 */
const MisTareas = () => {
  const [misTareas, setMisTareas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchMisTareas();
  }, []);

  const fetchMisTareas = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await tareasAPI.getMisTareas();
      
      // Normalizar respuesta
      const tareasArray = Array.isArray(data) ? data : (data?.results || []);
      setMisTareas(tareasArray);
    } catch (err) {
      console.error('Error al cargar mis tareas:', err);
      setError(err.response?.data?.error || 'Error al cargar tus tareas');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Cargando tus tareas...</div>;
  }

  if (error) {
    return <div className="error">❌ {error}</div>;
  }

  if (misTareas.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📭</div>
        <p>No tienes tareas asignadas</p>
        <p className="empty-subtitle">
          Contacta con el administrador para que te asignen tareas
        </p>
      </div>
    );
  }

  return (
    <div className="mis-tareas">
      <div className="mis-tareas-header">
        <h2>Mis Tareas Asignadas</h2>
        <p className="subtitle">
          Tienes <strong>{misTareas.length}</strong> {misTareas.length === 1 ? 'tarea asignada' : 'tareas asignadas'}
        </p>
      </div>

      {/* Grid de tareas */}
      <div className="tareas-grid">
        {misTareas.map((permiso) => (
          <div key={permiso.tpconsec} className="tarea-card">
            <div className="tarea-card-header">
              <span className="tarea-codigo">{permiso.codtare}</span>
              {permiso.tppermis && (
                <span className="tarea-status active">✓ Activa</span>
              )}
            </div>
            
            <div className="tarea-card-body">
              <h3 className="tarea-nombre">{permiso.tarea_nombre}</h3>
              
              <div className="tarea-meta">
                <div className="meta-item">
                  <span className="meta-label">Permiso:</span>
                  <span className={`meta-value ${permiso.tppermis ? 'granted' : 'denied'}`}>
                    {permiso.tppermis ? 'Concedido' : 'Denegado'}
                  </span>
                </div>
              </div>
            </div>

            <div className="tarea-card-footer">
              <span className="info-text">
                {permiso.tarinter ? `📱 ${permiso.tarinter}` : '📱 Sin interfaz'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Información adicional */}
      <div className="info-box">
        <div className="info-icon">ℹ️</div>
        <div className="info-content">
          <h4>Sobre tus tareas</h4>
          <p>
            Las tareas mostradas son las que tienes asignadas según tu nivel de usuario.
            Estas determinan qué funcionalidades del sistema puedes utilizar.
          </p>
        </div>
      </div>
    </div>
  );
};

export default MisTareas;
