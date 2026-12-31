import { useState, useEffect } from 'react';
import tareasAPI from '../../api/tareas';
import nivelesAPI from '../../api/niveles';
import '../../styles/tareas/PlantillaForm.css';

/**
 * Formulario para crear plantillas de permisos
 * Asigna tareas a todos los usuarios de un nivel específico
 */
const PlantillaForm = ({ onCancel, onSuccess }) => {
  const [niveles, setNiveles] = useState([]);
  const [tareas, setTareas] = useState([]);
  const [selectedNivel, setSelectedNivel] = useState('');
  const [selectedTareas, setSelectedTareas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  // Cargar tareas de la plantilla cuando se selecciona un nivel
  useEffect(() => {
    if (selectedNivel) {
      fetchPlantillaTareas(selectedNivel);
    }
  }, [selectedNivel]);

  const fetchPrimerasTareas = async (minimo = 100) => {
    const acumuladas = [];
    let page = 1;
    let hasNext = true;

    while (hasNext && acumuladas.length < minimo) {
      const response = await tareasAPI.getAll({ page });
      const pageItems = Array.isArray(response)
        ? response
        : (response?.results || []);

      acumuladas.push(...pageItems);

      if (Array.isArray(response) || !response?.next || pageItems.length === 0) {
        hasNext = false;
      } else {
        page += 1;
      }
    }

    return acumuladas;
  };

  const fetchData = async () => {
    try {
      setLoadingData(true);
      const [nivelesData, tareasData] = await Promise.all([
        nivelesAPI.getAll(),
        fetchPrimerasTareas(100)
      ]);

      // Normalizar respuestas
      const nivelesArray = Array.isArray(nivelesData) ? nivelesData : (nivelesData?.results || []);
      const tareasArray = Array.isArray(tareasData) ? tareasData : (tareasData?.results || []);

      setNiveles(nivelesArray);
      setTareas(tareasArray);
    } catch (err) {
      console.error('Error al cargar datos:', err);
      setError('Error al cargar niveles y tareas');
    } finally {
      setLoadingData(false);
    }
  };

  const fetchPlantillaTareas = async (codnive) => {
    try {
      const plantillaData = await tareasAPI.obtenerPlantilla(codnive);
      console.log('Tareas de plantilla:', plantillaData);
      
      // Pre-seleccionar las tareas de la plantilla
      setSelectedTareas(plantillaData.tareas || []);
    } catch (err) {
      console.error('Error al cargar plantilla:', err);
      // Si hay error, limpiar selección
      setSelectedTareas([]);
    }
  };

  const handleTareaToggle = (tarclave) => {
    setSelectedTareas(prev => {
      if (prev.includes(tarclave)) {
        return prev.filter(t => t !== tarclave);
      } else {
        return [...prev, tarclave];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedTareas.length === tareas.length) {
      setSelectedTareas([]);
    } else {
      setSelectedTareas(tareas.map(t => t.tarclave));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedNivel) {
      setError('Debes seleccionar un nivel de usuario');
      return;
    }

    if (selectedTareas.length === 0) {
      setError('Debes seleccionar al menos una tarea');
      return;
    }

    if (!window.confirm(
      `¿Estás seguro de crear esta plantilla?\n\n` +
      `Nivel: ${niveles.find(n => n.nvlclave === selectedNivel)?.nvldescr}\n` +
      `Tareas: ${selectedTareas.length}\n\n` +
      `Esto actualizará los permisos de TODOS los usuarios con este nivel.`
    )) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await tareasAPI.crearPlantilla({
        codnive: selectedNivel,
        tareas: selectedTareas
      });

      alert(
        `✅ Plantilla creada exitosamente\n\n` +
        `Nivel: ${response.nivel}\n` +
        `Usuarios actualizados: ${response.usuarios_actualizados}\n` +
        `Permisos creados: ${response.permisos_creados}\n` +
        `Permisos actualizados: ${response.permisos_actualizados}`
      );

      onSuccess();
    } catch (err) {
      console.error('Error al crear plantilla:', err);
      setError(err.response?.data?.error || 'Error al crear la plantilla');
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
    return <div className="loading">Cargando datos...</div>;
  }

  const nivelSeleccionado = niveles.find(n => n.nvlclave === selectedNivel);

  return (
    <div className="plantilla-form-container">
      <div className="form-header">
        <h2>📋 Crear Plantilla de Permisos</h2>
        <p className="form-subtitle">
          Asigna tareas a todos los usuarios de un nivel específico
        </p>
      </div>

      {error && (
        <div className="alert alert-error">
          ❌ {error}
        </div>
      )}

      {/* Advertencia importante */}
      <div className="alert alert-warning">
        <div className="alert-icon">⚠️</div>
        <div className="alert-content">
          <h4>Importante</h4>
          <p>
            Al crear una plantilla, se actualizarán los permisos de <strong>todos los usuarios</strong> 
            que tengan el nivel seleccionado, tanto usuarios existentes como futuros.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="plantilla-form">
        {/* Selección de Nivel */}
        <div className="form-section">
          <h3 className="section-title">1️⃣ Selecciona el Nivel de Usuario</h3>
          
          <div className="niveles-selector">
            {niveles.length === 0 ? (
              <p className="empty-message">No hay niveles disponibles</p>
            ) : (
              <div className="niveles-grid">
                {niveles.map((nivel) => (
                  <div
                    key={nivel.nvlclave}
                    className={`nivel-option ${selectedNivel === nivel.nvlclave ? 'selected' : ''}`}
                    onClick={() => setSelectedNivel(nivel.nvlclave)}
                  >
                    <div className="nivel-radio">
                      <input
                        type="radio"
                        name="nivel"
                        value={nivel.nvlclave}
                        checked={selectedNivel === nivel.nvlclave}
                        onChange={(e) => setSelectedNivel(e.target.value)}
                      />
                    </div>
                    <div className="nivel-info">
                      <span className="nivel-codigo">{nivel.nvlclave}</span>
                      <span className="nivel-nombre">{nivel.nvldescr}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Selección de Tareas */}
        <div className="form-section">
          <div className="section-header">
            <h3 className="section-title">2️⃣ Selecciona las Tareas</h3>
            <button
              type="button"
              onClick={handleSelectAll}
              className="btn-toggle-all"
              disabled={loading}
            >
              {selectedTareas.length === tareas.length ? '⬜ Deseleccionar Todas' : '☑️ Seleccionar Todas'}
            </button>
          </div>

          {tareas.length === 0 ? (
            <p className="empty-message">No hay tareas disponibles</p>
          ) : (
            <div className="tareas-selector">
              <div className="tareas-grid-check">
                {tareas.map((tarea) => (
                  <div
                    key={tarea.tarclave}
                    className={`tarea-checkbox-item ${selectedTareas.includes(tarea.tarclave) ? 'selected' : ''}`}
                    onClick={() => handleTareaToggle(tarea.tarclave)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedTareas.includes(tarea.tarclave)}
                      onChange={() => handleTareaToggle(tarea.tarclave)}
                      disabled={loading}
                    />
                    <div className="tarea-info">
                      <span className="tarea-codigo">{tarea.tarclave}</span>
                      <span className="tarea-descripcion">{tarea.tardescr}</span>
                      {tarea.tarinter && (
                        <span className="tarea-interfaz">🔗 {tarea.tarinter}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedTareas.length > 0 && (
            <div className="selection-summary">
              <span className="summary-icon">✅</span>
              <span className="summary-text">
                {selectedTareas.length} {selectedTareas.length === 1 ? 'tarea seleccionada' : 'tareas seleccionadas'}
              </span>
            </div>
          )}
        </div>

        {/* Resumen */}
        {nivelSeleccionado && selectedTareas.length > 0 && (
          <div className="plantilla-resumen">
            <h4>📊 Resumen de la Plantilla</h4>
            <div className="resumen-content">
              <div className="resumen-item">
                <span className="resumen-label">Nivel:</span>
                <span className="resumen-value">
                  {nivelSeleccionado.nvlclave} - {nivelSeleccionado.nvldescr}
                </span>
              </div>
              <div className="resumen-item">
                <span className="resumen-label">Tareas:</span>
                <span className="resumen-value">{selectedTareas.length}</span>
              </div>
              <div className="resumen-item">
                <span className="resumen-label">Acción:</span>
                <span className="resumen-value">
                  Actualizar todos los usuarios con este nivel
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Info box */}
        <div className="info-box">
          <div className="info-icon">💡</div>
          <div className="info-content">
            <h4>Cómo funcionan las plantillas</h4>
            <ul>
              <li><strong>Usuarios existentes:</strong> Se actualizarán sus permisos según la plantilla</li>
              <li><strong>Nuevos usuarios:</strong> Heredarán automáticamente los permisos de la plantilla</li>
              <li><strong>Permisos adicionales:</strong> Los permisos no incluidos en la plantilla se desactivarán</li>
              <li><strong>Nivel único:</strong> Cada plantilla aplica solo a un nivel de usuario</li>
            </ul>
          </div>
        </div>

        {/* Botones de acción */}
        <div className="form-actions">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="btn btn-cancel"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading || !selectedNivel || selectedTareas.length === 0}
            className="btn btn-primary"
          >
            {loading ? 'Creando plantilla...' : '📋 Crear Plantilla'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PlantillaForm;
