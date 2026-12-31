import { useState, useEffect } from 'react';
import { tareasAPI, permisosAPI } from '../../api';
import '../../styles/usuarios/AsignarTareas.css';

export default function AsignarTareas({ usuario, onClose }) {
  const [tareas, setTareas] = useState([]);
  const [tareasAsignadas, setTareasAsignadas] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, [usuario]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tareasRes, permisosRes] = await Promise.all([
        tareasAPI.getAll(),
        permisosAPI.getByUsuario(usuario.usuclave)
      ]);
      
      // Manejar diferentes formatos de respuesta
      const tareasData = Array.isArray(tareasRes.data) ? tareasRes.data : (tareasRes.data?.results || []);
      const permisosData = Array.isArray(permisosRes.data) ? permisosRes.data : (permisosRes.data?.results || []);
      
      console.log('Tareas:', tareasData);
      console.log('Permisos del usuario:', permisosData);
      console.log('Nivel del usuario:', usuario.codnive);
      
      setTareas(tareasData);
      
      // Crear Set con las tareas que ya tiene asignadas
      const asignadas = new Set(
        permisosData
          .filter(p => p.tppermis) // Solo las que tienen permiso true
          .map(p => p.codtare)
      );
      setTareasAsignadas(asignadas);
    } catch (err) {
      console.error('Error al cargar tareas:', err);
      alert('Error al cargar tareas: ' + (err.response?.data?.detail || err.message));
      setTareas([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleTarea = (tareaId) => {
    setTareasAsignadas(prev => {
      const newSet = new Set(prev);
      if (newSet.has(tareaId)) {
        newSet.delete(tareaId);
      } else {
        newSet.add(tareaId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (Array.isArray(tareas)) {
      setTareasAsignadas(new Set(tareas.map(t => t.tarclave)));
    }
  };

  const handleClearAll = () => {
    setTareasAsignadas(new Set());
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Guardar cada permiso individualmente
      const promises = (Array.isArray(tareas) ? tareas : []).map(async (tarea) => {
        const tienePermiso = tareasAsignadas.has(tarea.tarclave);
        
        try {
          // Buscar si ya existe el permiso
          const existentes = await permisosAPI.getAll({
            codusu: usuario.usuclave,
            codtare: tarea.tarclave
          });

          const existentesData = Array.isArray(existentes.data) ? existentes.data : (existentes.data?.results || []);
          console.log(`Tarea ${tarea.tarclave} - Permiso actual:`, existentesData);

          if (existentesData.length > 0) {
            // Actualizar existente
            const permisoId = existentesData[0].tpconsec;
            console.log(`Actualizando permiso ${permisoId} - tppermis=${tienePermiso}`);
            console.log(`Actualizando permiso ${permisoId} - tppermis=${tienePermiso}`);
            await permisosAPI.update(permisoId, {
              codusu: usuario.usuclave,
              codtare: tarea.tarclave,
              codnive: usuario.codnive,
              tppermis: tienePermiso
            });
          } else if (tienePermiso) {
            // Crear nuevo solo si tiene permiso
            console.log(`Creando nuevo permiso para tarea ${tarea.tarclave}`);
            await permisosAPI.create({
              codusu: usuario.usuclave,
              codtare: tarea.tarclave,
              codnive: usuario.codnive,
              tppermis: true
            });
          }
        } catch (err) {
          console.error(`Error con tarea ${tarea.tarclave}:`, err);
          console.error('Detalle del error:', err.response?.data);
        }
      });

      await Promise.all(promises);
      alert('Permisos guardados correctamente');
      onClose();
    } catch (err) {
      alert('Error al guardar permisos: ' + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="modal-overlay">
        <div className="modal-content">
          <div className="loading">Cargando tareas...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content asignar-tareas">
        <div className="modal-header">
          <h2>Asignar Tareas - {usuario.usunombr}</h2>
          <button onClick={onClose} className="btn-close">✕</button>
        </div>

        <div className="modal-body">
          <div className="actions-bar">
            <button onClick={handleSelectAll} className="btn-secondary">
              Seleccionar Todas
            </button>
            <button onClick={handleClearAll} className="btn-secondary">
              Limpiar Todas
            </button>
            <span className="counter">
              {tareasAsignadas.size} de {tareas.length} tareas seleccionadas
            </span>
          </div>

          <div className="tareas-grid">
            {Array.isArray(tareas) && tareas.map(tarea => (
              <label key={tarea.tarclave} className="tarea-item">
                <input
                  type="checkbox"
                  checked={tareasAsignadas.has(tarea.tarclave)}
                  onChange={() => toggleTarea(tarea.tarclave)}
                />
                <div className="tarea-info">
                  <span className="tarea-codigo">{tarea.tarclave}</span>
                  <span className="tarea-nombre">{tarea.tardescr}</span>
                  <span className="tarea-interfaz">{tarea.tarinter}</span>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={onClose} className="btn-cancel">
            Cancelar
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-submit">
            {saving ? 'Guardando...' : 'Guardar Permisos'}
          </button>
        </div>
      </div>
    </div>
  );
}
