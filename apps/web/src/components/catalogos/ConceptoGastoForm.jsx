import { useState, useEffect } from 'react';
import { conceptosGastosAPI } from '../../api';
import '../../styles/catalogos/ConceptoGastoForm.css';

export default function ConceptoGastoForm({ 
  conceptoSeleccionado, 
  onGuardado, 
  onLimpiar,
  triggerAlta,
  triggerLimpiar,
  puedeEditar
}) {
  const [formData, setFormData] = useState({
    ccoclave: '',
    ccodescri: '',
    ccotipcon: false
  });
  
  const [modo, setModo] = useState('CONSULTA'); // CONSULTA, ALTA, EDICION
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Efecto para trigger de Alta desde el padre
  useEffect(() => {
    if (triggerAlta > 0) {
      handleAlta();
    }
  }, [triggerAlta]);

  // Efecto para trigger de Limpiar desde el padre
  useEffect(() => {
    if (triggerLimpiar > 0) {
      handleLimpiar();
    }
  }, [triggerLimpiar]);

  // Efecto para cargar concepto seleccionado
  useEffect(() => {
    if (conceptoSeleccionado) {
      setFormData({
        ccoclave: conceptoSeleccionado.ccoclave || '',
        ccodescri: conceptoSeleccionado.ccodescri || '',
        ccotipcon: conceptoSeleccionado.ccotipcon || false
      });
      setModo('CONSULTA');
      setError(null);
    }
  }, [conceptoSeleccionado]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value.toUpperCase()
    }));
  };

  const handleAlta = () => {
    setFormData({
      ccoclave: '',
      ccodescri: '',
      ccotipcon: false
    });
    setModo('ALTA');
    setError(null);
  };

  const handleLimpiar = () => {
    setFormData({
      ccoclave: '',
      ccodescri: '',
      ccotipcon: false
    });
    setModo('CONSULTA');
    setError(null);
    if (onLimpiar) {
      onLimpiar();
    }
  };

  const handleGuardar = async () => {
    if (!formData.ccoclave.trim()) {
      setError('La clave es obligatoria');
      return;
    }

    if (!formData.ccodescri.trim()) {
      setError('La descripción es obligatoria');
      return;
    }

    if (formData.ccoclave.length > 3) {
      setError('La clave debe tener máximo 3 caracteres');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (modo === 'ALTA') {
        await conceptosGastosAPI.create(formData);
        alert('✅ Concepto de gasto creado exitosamente');
      } else if (modo === 'EDICION') {
        await conceptosGastosAPI.update(formData.ccoclave, formData);
        alert('✅ Concepto de gasto actualizado exitosamente');
      }

      setModo('CONSULTA');
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al guardar concepto:', err);
      setError(err.response?.data?.detail || JSON.stringify(err.response?.data || 'Error al guardar el concepto de gasto'));
    } finally {
      setLoading(false);
    }
  };

  const handleEditar = () => {
    if (conceptoSeleccionado) {
      setModo('EDICION');
      setError(null);
    }
  };

  const isReadOnly = modo === 'CONSULTA';
  const isEditing = modo === 'EDICION';
  const isAlta = modo === 'ALTA';

  return (
    <div className="concepto-gasto-form-container">
      {error && (
        <div className="error-message">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Botones de acción */}
      <div className="form-actions">
        {isReadOnly && (
          <button 
            className="btn btn-secondary" 
            onClick={handleEditar}
            disabled={!conceptoSeleccionado || !puedeEditar}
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

      </div>

      {/* Formulario */}
      <form className="concepto-gasto-form" onSubmit={(e) => e.preventDefault()}>
        {/* Información Básica */}
        <fieldset className="form-section">
          <legend>Información del Concepto</legend>
          
          <div className="form-row-flex">
            <div className="form-group form-group-narrow">
              <label htmlFor="ccoclave">Clave *</label>
              <input
                type="text"
                id="ccoclave"
                name="ccoclave"
                value={formData.ccoclave}
                onChange={handleChange}
                maxLength="3"
                disabled={isReadOnly || isEditing}
                required
              />
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="ccodescri">Descripción *</label>
              <input
                type="text"
                id="ccodescri"
                name="ccodescri"
                value={formData.ccodescri}
                onChange={handleChange}
                maxLength="30"
                disabled={isReadOnly}
                required
              />
            </div>

            <div className="form-group form-group-checkbox">
              <label htmlFor="ccotipcon">
                <input
                  type="checkbox"
                  id="ccotipcon"
                  name="ccotipcon"
                  checked={formData.ccotipcon}
                  onChange={handleChange}
                  disabled={isReadOnly}
                />
                Tipo de Concepto
              </label>
            </div>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
