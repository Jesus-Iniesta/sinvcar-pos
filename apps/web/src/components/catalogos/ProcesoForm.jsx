import { useState, useEffect } from 'react';
import { procesosAPI } from '../../api';
import '../../styles/catalogos/ProcesoForm.css';

export default function ProcesoForm({ 
  procesoSeleccionado, 
  onGuardado, 
  onLimpiar,
  triggerAlta,
  triggerLimpiar 
}) {
  const [formData, setFormData] = useState({
    cprclave: '',
    cprdescri: '',
    cprobserv: '',
    cpractivo: true
  });
  
  const [modo, setModo] = useState('CONSULTA');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (triggerAlta > 0) {
      handleAlta();
    }
  }, [triggerAlta]);

  useEffect(() => {
    if (triggerLimpiar > 0) {
      handleLimpiar();
    }
  }, [triggerLimpiar]);

  useEffect(() => {
    if (procesoSeleccionado) {
      setFormData({
        cprclave: procesoSeleccionado.cprclave || '',
        cprdescri: procesoSeleccionado.cprdescri || '',
        cprobserv: procesoSeleccionado.cprobserv || '',
        cpractivo: procesoSeleccionado.cpractivo ?? true
      });
      setModo('EDICION');
      setError(null);
    }
  }, [procesoSeleccionado]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleAlta = () => {
    setFormData({
      cprclave: '',
      cprdescri: '',
      cprobserv: '',
      cpractivo: true
    });
    setModo('ALTA');
    setError(null);
  };

  const handleLimpiar = () => {
    setFormData({
      cprclave: '',
      cprdescri: '',
      cprobserv: '',
      cpractivo: true
    });
    setModo('CONSULTA');
    setError(null);
    if (onLimpiar) {
      onLimpiar();
    }
  };

  const handleGuardar = async () => {
    if (!formData.cprclave.trim()) {
      setError('La clave es obligatoria');
      return;
    }

    if (!formData.cprdescri.trim()) {
      setError('La descripción es obligatoria');
      return;
    }

    if (formData.cprclave.length > 5) {
      setError('La clave debe tener máximo 5 caracteres');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (modo === 'ALTA') {
        await procesosAPI.create(formData);
        alert('✅ Proceso creado exitosamente');
      } else if (modo === 'EDICION') {
        await procesosAPI.update(formData.cprclave, formData);
        alert('✅ Proceso actualizado exitosamente');
      }

      setModo('CONSULTA');
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al guardar proceso:', err);
      setError(err.response?.data?.message || 'Error al guardar el proceso');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async () => {
    if (!procesoSeleccionado) return;

    const confirmar = window.confirm(
      `¿Está seguro de eliminar el proceso ${formData.cprclave}?`
    );

    if (!confirmar) return;

    setLoading(true);
    setError(null);

    try {
      await procesosAPI.delete(formData.cprclave);
      alert('✅ Proceso eliminado exitosamente');
      handleLimpiar();
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al eliminar proceso:', err);
      setError(err.response?.data?.message || 'Error al eliminar el proceso');
    } finally {
      setLoading(false);
    }
  };

  const handleEditar = () => {
    if (procesoSeleccionado) {
      setModo('EDICION');
      setError(null);
    }
  };

  const isReadOnly = modo === 'CONSULTA';
  const isEditing = modo === 'EDICION';
  const isAlta = modo === 'ALTA';

  return (
    <div className="proceso-form-container">
      {error && (
        <div className="error-message">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      <div className="form-actions">
        {isReadOnly && (
          <button 
            className="btn btn-secondary" 
            onClick={handleEditar}
            disabled={!procesoSeleccionado}
          >
            ✏️ Editar
          </button>
        )}
        
        {(isAlta || isEditing) && (
          <>
            <button 
              className="btn btn-success" 
              onClick={handleGuardar}
              disabled={loading}
            >
              💾 Guardar
            </button>
            <button 
              className="btn btn-outline" 
              onClick={handleLimpiar}
              disabled={loading}
            >
              ❌ Cancelar
            </button>
          </>
        )}

        {isEditing && (
          <button 
            className="btn btn-danger" 
            onClick={handleEliminar}
            disabled={loading}
          >
            🗑️ Eliminar
          </button>
        )}
      </div>

      <form className="proceso-form" onSubmit={(e) => e.preventDefault()}>
        <fieldset className="form-section">
          <legend>Información del Proceso</legend>
          
          <div className="form-row-flex">
            <div className="form-group form-group-narrow">
              <label htmlFor="cprclave">Clave *</label>
              <input
                type="text"
                id="cprclave"
                name="cprclave"
                value={formData.cprclave}
                onChange={handleChange}
                maxLength="5"
                disabled={isReadOnly || isEditing}
                required
              />
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="cprdescri">Descripción *</label>
              <input
                type="text"
                id="cprdescri"
                name="cprdescri"
                value={formData.cprdescri}
                onChange={handleChange}
                maxLength="100"
                disabled={isReadOnly}
                required
              />
            </div>

            <div className="form-group" style={{ maxWidth: '120px' }}>
              <label htmlFor="cpractivo">Activo</label>
              <div style={{ paddingTop: '0.3rem' }}>
                <input
                  type="checkbox"
                  id="cpractivo"
                  name="cpractivo"
                  checked={formData.cpractivo}
                  onChange={handleChange}
                  disabled={isReadOnly}
                  style={{ width: 'auto', height: '20px' }}
                />
              </div>
            </div>
          </div>

          <div className="form-row-flex">
            <div className="form-group">
              <label htmlFor="cprobserv">Observaciones</label>
              <textarea
                id="cprobserv"
                name="cprobserv"
                value={formData.cprobserv}
                onChange={handleChange}
                maxLength="300"
                disabled={isReadOnly}
                rows="3"
              />
            </div>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
