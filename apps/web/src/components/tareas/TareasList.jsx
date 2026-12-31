import { useState, useEffect } from 'react';
import tareasAPI from '../../api/tareas';
import { permisosAPI } from '../../api';
import '../../styles/tareas/TareasList.css';

/**
 * Componente para listar todas las tareas del sistema
 */
const TareasList = ({ onEdit, puedeGestionar, searchTerm: externalSearchTerm, searchType }) => {
  const [tareas, setTareas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Estado para las tablas de permisos
  const [selectedTarea, setSelectedTarea] = useState(null);
  const [niveles, setNiveles] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [loadingPermisos, setLoadingPermisos] = useState(false);

  useEffect(() => {
    fetchTareas();
  }, [externalSearchTerm, searchType]);

  const fetchAllTareas = async (extraParams = {}) => {
    const tareasAcumuladas = [];
    let page = 1;
    let hasNext = true;

    while (hasNext) {
      const response = await tareasAPI.getAll({ ...extraParams, page });

      if (Array.isArray(response)) {
        return response;
      }

      const pageResults = Array.isArray(response?.results) ? response.results : [];
      tareasAcumuladas.push(...pageResults);

      hasNext = Boolean(response?.next);
      page += 1;

      // Corta el ciclo si el backend no devuelve paginación esperada.
      if (!response || !('results' in response)) {
        hasNext = false;
      }
    }

    return tareasAcumuladas;
  };

  const fetchTareas = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let data;
      if (externalSearchTerm && externalSearchTerm.trim()) {
        // Si se busca por INTERFAZ, filtrar por interfaz
        if (searchType === 'INTERFAZ') {
          const tareasArray = await fetchAllTareas();
          // Filtrar por interfaz en el cliente
          const filtered = tareasArray.filter(t => 
            t.tarinter && t.tarinter.toLowerCase().includes(externalSearchTerm.toLowerCase())
          );
          setTareas(filtered);
          setLoading(false);
          return;
        } else {
          // Buscar por descripción de tarea en todas las páginas
          data = await fetchAllTareas({ search: externalSearchTerm });
        }
      } else {
        data = await fetchAllTareas();
      }
      
      console.log('Tareas recibidas:', data);
      
      // Normalizar respuesta
      const tareasArray = Array.isArray(data) ? data : (data?.results || []);
      setTareas(tareasArray);
    } catch (err) {
      console.error('Error al cargar tareas:', err);
      setError(err.response?.data?.error || 'Error al cargar las tareas');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (tarclave) => {
    if (!window.confirm('¿Estás seguro de eliminar esta tarea?')) {
      return;
    }

    try {
      await tareasAPI.remove(tarclave);
      setTareas(tareas.filter(t => t.tarclave !== tarclave));
    } catch (err) {
      console.error('Error al eliminar tarea:', err);
      alert(err.response?.data?.error || 'Error al eliminar la tarea');
    }
  };

  // Nueva función para cargar permisos cuando se selecciona una tarea
  const handleSelectTarea = async (tarea) => {
    setSelectedTarea(tarea);
    setLoadingPermisos(true);
    
    try {
      const nivelesData = await permisosAPI.getNivelesPorTarea(tarea.tarclave);
      setNiveles(nivelesData.data.niveles || []);
      
      const usuariosData = await permisosAPI.getUsuariosPorTarea(tarea.tarclave);
      setUsuarios(usuariosData.data.usuarios || []);
    } catch (err) {
      console.error('Error al cargar permisos:', err);
      setNiveles([]);
      setUsuarios([]);
    } finally {
      setLoadingPermisos(false);
    }
  };

  if (loading) {
    return <div className="loading">Cargando tareas...</div>;
  }

  if (error) {
    return <div className="error">❌ {error}</div>;
  }

  return (
    <div className="tareas-list">
      {/* Contenedor con 3 columnas */}
      {tareas.length === 0 ? (
        <div className="empty-state">
          <p>📋 No hay tareas registradas</p>
          {puedeGestionar && (
            <p className="empty-subtitle">Crea la primera tarea del sistema</p>
          )}
        </div>
      ) : (
        <div className="tareas-grid">
          {/* Columna 1: Tabla de tareas (50%) */}
          <div className="tareas-column">
            <div className="table-container">
              <table className="tareas-table">
                <thead>
                  <tr>
                    <th className="col-codigo">Código</th>
                    <th className="col-descripcion">Descripción</th>
                    <th className="col-interfaz">Interfaz</th>
                    <th className="col-comando">Comando</th>
                    <th className="col-flag">Modl</th>
                    <th className="col-flag">Edic</th>
                    <th className="col-flag">CONS</th>
                    {puedeGestionar && <th className="col-acciones">Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {tareas.map((tarea) => (
                    <tr 
                      key={tarea.tarclave} 
                      className={`tarea-row ${selectedTarea?.tarclave === tarea.tarclave ? 'selected' : ''}`}
                      onClick={() => handleSelectTarea(tarea)}
                    >
                      <td>
                        <span className="codigo-badge">{tarea.tarclave}</span>
                      </td>
                      <td>
                        <strong>{tarea.tardescr}</strong>
                      </td>
                      <td>
                        {tarea.tarinter ? (
                          <span className="interfaz-tag">{tarea.tarinter}</span>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>{tarea.ctacomando || '-'}</td>
                      <td>{tarea.ctamodal ? 'Sí' : 'No'}</td>
                      <td>{tarea.ctaedicio ? 'Sí' : 'No'}</td>
                      <td>{tarea.ctaconsul ? 'Sí' : 'No'}</td>
                      {puedeGestionar && (
                        <td>
                          <div className="acciones-group">
                            <button
                              className="btn-action btn-edit"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEdit(tarea);
                              }}
                              title="Editar tarea"
                            >
                              ✏️
                            </button>
                            <button
                              className="btn-action btn-delete"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(tarea.tarclave);
                              }}
                              title="Eliminar tarea"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="list-footer">
              <p>Total de tareas: <strong>{tareas.length}</strong></p>
            </div>
          </div>

          {/* Columna 2: Tablas de permisos (50%) */}
          <div className="permisos-column">
            {!selectedTarea ? (
              <div className="permisos-empty">
                <p>👈 Selecciona una tarea para ver los permisos</p>
              </div>
            ) : loadingPermisos ? (
              <div className="permisos-loading">
                <p>Cargando permisos...</p>
              </div>
            ) : (
              <div className="permisos-tables-grid">
                {/* Tabla 1: Niveles con permiso (izquierda) */}
                <div className="permisos-table-container">
                  <table className="permisos-table">
                    <thead>
                      <tr>
                        <th>Nivel de Usuario</th>
                      </tr>
                    </thead>
                    <tbody>
                      {niveles.length === 0 ? (
                        <tr>
                          <td className="text-muted">No hay niveles con permiso</td>
                        </tr>
                      ) : (
                        niveles.map((nivel) => (
                          <tr key={nivel.codnive}>
                            <td>{nivel.descripcion}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Tabla 2: Usuarios con permiso (derecha) */}
                <div className="permisos-table-container">
                  <table className="permisos-table">
                    <thead>
                      <tr>
                        <th>Nivel</th>
                        <th>Usuario</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usuarios.length === 0 ? (
                        <tr>
                          <td colSpan="2" className="text-muted">No hay usuarios con permiso</td>
                        </tr>
                      ) : (
                        usuarios.map((usuario) => (
                          <tr key={usuario.codusu}>
                            <td>{usuario.nivel}</td>
                            <td>{usuario.usuario}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                  <div className="table-footer">
                    Total: <strong>{usuarios.length}</strong> usuario(s)
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TareasList;
