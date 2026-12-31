import { useState, useEffect } from 'react';
import { haciendaAPI } from '../../api';
import '../../styles/catalogos/HaciendaForm.css';

export default function HaciendaForm({ 
  haciendaSeleccionada, 
  onGuardado, 
  onLimpiar,
  triggerAlta,
  triggerLimpiar 
}) {
  const [formData, setFormData] = useState({
    chaclave: '',
    chadescri: '',
    chainivig: '',
    chafinvig: '',
    chaivatra: '',
    chaieps: '',
    gchacomple: ''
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
    if (haciendaSeleccionada) {
      setFormData({
        chaclave: haciendaSeleccionada.chaclave || '',
        chadescri: haciendaSeleccionada.chadescri || '',
        chainivig: haciendaSeleccionada.chainivig || '',
        chafinvig: haciendaSeleccionada.chafinvig || '',
        chaivatra: haciendaSeleccionada.chaivatra || '',
        chaieps: haciendaSeleccionada.chaieps || '',
        gchacomple: haciendaSeleccionada.gchacomple || ''
      });
      setModo('EDICION');
      setError(null);
    }
  }, [haciendaSeleccionada]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAlta = () => {
    setFormData({
      chaclave: '',
      chadescri: '',
      chainivig: '',
      chafinvig: '',
      chaivatra: '',
      chaieps: '',
      gchacomple: ''
    });
    setModo('ALTA');
    setError(null);
  };

  const handleLimpiar = () => {
    setFormData({
      chaclave: '',
      chadescri: '',
      chainivig: '',
      chafinvig: '',
      chaivatra: '',
      chaieps: '',
      gchacomple: ''
    });
    setModo('CONSULTA');
    setError(null);
    if (onLimpiar) {
      onLimpiar();
    }
  };

  const handleGuardar = async () => {
    if (!formData.chaclave.trim()) {
      setError('La clave es obligatoria');
      return;
    }

    if (!formData.chadescri.trim()) {
      setError('La descripción es obligatoria');
      return;
    }

    if (formData.chaclave.length > 8) {
      setError('La clave debe tener máximo 8 caracteres');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (modo === 'ALTA') {
        await haciendaAPI.create(formData);
        alert('✅ Clave de hacienda creada exitosamente');
      } else if (modo === 'EDICION') {
        await haciendaAPI.update(formData.chaclave, formData);
        alert('✅ Clave de hacienda actualizada exitosamente');
      }

      setModo('CONSULTA');
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al guardar clave de hacienda:', err);
      setError(err.response?.data?.message || 'Error al guardar la clave de hacienda');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async () => {
    if (!haciendaSeleccionada) return;

    const confirmar = window.confirm(
      `¿Está seguro de eliminar la clave ${formData.chaclave}?`
    );

    if (!confirmar) return;

    setLoading(true);
    setError(null);

    try {
      await haciendaAPI.delete(formData.chaclave);
      alert('✅ Clave de hacienda eliminada exitosamente');
      handleLimpiar();
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al eliminar clave de hacienda:', err);
      setError(err.response?.data?.message || 'Error al eliminar la clave de hacienda');
    } finally {
      setLoading(false);
    }
  };

  const handleEditar = () => {
    if (haciendaSeleccionada) {
      setModo('EDICION');
      setError(null);
    }
  };

  const isReadOnly = modo === 'CONSULTA';
  const isEditing = modo === 'EDICION';
  const isAlta = modo === 'ALTA';

  return (
    <div className="hacienda-form-container">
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
            disabled={!haciendaSeleccionada}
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

      <form className="hacienda-form" onSubmit={(e) => e.preventDefault()}>
        {/* Información Principal */}
        <fieldset className="form-section">
          <legend>Información de Clave SAT</legend>
          
          <div className="form-row-flex">
            <div className="form-group form-group-narrow">
              <label htmlFor="chaclave">Clave *</label>
              <input
                type="text"
                id="chaclave"
                name="chaclave"
                value={formData.chaclave}
                onChange={handleChange}
                maxLength="8"
                disabled={isReadOnly || isEditing}
                required
              />
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="chadescri">Descripción *</label>
              <input
                type="text"
                id="chadescri"
                name="chadescri"
                value={formData.chadescri}
                onChange={handleChange}
                maxLength="147"
                disabled={isReadOnly}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="chainivig">Inicio de Vigencia</label>
              <input
                type="date"
                id="chainivig"
                name="chainivig"
                value={formData.chainivig}
                onChange={handleChange}
                disabled={isReadOnly}
              />
            </div>
          </div>
        </fieldset>

        {/* Información de Impuestos */}
        <fieldset className="form-section">
          <legend>Información de Impuestos</legend>
          
          <div className="form-row-flex">
            <div className="form-group">
              <label htmlFor="chafinvig">Fin Vigencia</label>
              <input
                type="text"
                id="chafinvig"
                name="chafinvig"
                value={formData.chafinvig}
                onChange={handleChange}
                maxLength="15"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="chaivatra">IVA Trasladado</label>
              <input
                type="text"
                id="chaivatra"
                name="chaivatra"
                value={formData.chaivatra}
                onChange={handleChange}
                maxLength="25"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="chaieps">IEPS</label>
              <input
                type="text"
                id="chaieps"
                name="chaieps"
                value={formData.chaieps}
                onChange={handleChange}
                maxLength="15"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="gchacomple">Complemento</label>
              <input
                type="text"
                id="gchacomple"
                name="gchacomple"
                value={formData.gchacomple}
                onChange={handleChange}
                maxLength="19"
                disabled={isReadOnly}
              />
            </div>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
