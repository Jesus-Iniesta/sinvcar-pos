import { useEffect, useState } from 'react';
import { gastosCatalogoAPI } from '../../api';
import '../../styles/catalogos/HaciendaForm.css';

const initialState = {
  gaconsecu: '',
  gafecha: '',
  gaconcept: '',
  gamontefe: '',
  gacantida: '',
  gamontche: '',
  ganumeche: '',
  gafolio: '',
  gadescrip: '',
  gaaplicac: '',
  gaestado: '',
  gaalmacen: '',
};

export default function GastoForm({ gastoSeleccionado, onGuardado, onLimpiar, triggerAlta, triggerLimpiar }) {
  const [formData, setFormData] = useState(initialState);
  const [modo, setModo] = useState('CONSULTA');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (triggerAlta > 0) {
      setFormData(initialState);
      setModo('ALTA');
      setError(null);
    }
  }, [triggerAlta]);

  useEffect(() => {
    if (triggerLimpiar > 0) {
      handleLimpiar();
    }
  }, [triggerLimpiar]);

  useEffect(() => {
    if (gastoSeleccionado) {
      setFormData({
        gaconsecu: gastoSeleccionado.gaconsecu || '',
        gafecha: gastoSeleccionado.gafecha || '',
        gaconcept: gastoSeleccionado.gaconcept || '',
        gamontefe: gastoSeleccionado.gamontefe ?? '',
        gacantida: gastoSeleccionado.gacantida ?? '',
        gamontche: gastoSeleccionado.gamontche ?? '',
        ganumeche: gastoSeleccionado.ganumeche || '',
        gafolio: gastoSeleccionado.gafolio || '',
        gadescrip: gastoSeleccionado.gadescrip || '',
        gaaplicac: gastoSeleccionado.gaaplicac || '',
        gaestado: gastoSeleccionado.gaestado || '',
        gaalmacen: gastoSeleccionado.gaalmacen || '',
      });
      setModo('CONSULTA');
      setError(null);
    }
  }, [gastoSeleccionado]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLimpiar = () => {
    setFormData(initialState);
    setModo('CONSULTA');
    setError(null);
    onLimpiar?.();
  };

  const buildPayload = () => {
    const toNumberOrNull = (value) => {
      if (value === '' || value === null || value === undefined) return null;
      const parsed = Number(value);
      return Number.isNaN(parsed) ? null : parsed;
    };

    const payload = {
      ...formData,
      gaconcept: formData.gaconcept?.toUpperCase() || '',
      gaaplicac: formData.gaaplicac?.toUpperCase() || '',
      gaestado: formData.gaestado?.toUpperCase() || '',
      gamontefe: toNumberOrNull(formData.gamontefe),
      gacantida: toNumberOrNull(formData.gacantida),
      gamontche: toNumberOrNull(formData.gamontche),
    };

    if (!payload.gaconsecu) {
      delete payload.gaconsecu;
    }
    if (!payload.gafecha) {
      delete payload.gafecha;
    }

    return payload;
  };

  const handleGuardar = async () => {
    if (!formData.gadescrip.trim()) {
      setError('La descripción es obligatoria');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = buildPayload();
      if (modo === 'ALTA') {
        await gastosCatalogoAPI.create(payload);
        alert('✅ Gasto creado exitosamente');
      } else if (modo === 'EDICION') {
        await gastosCatalogoAPI.update(formData.gaconsecu, payload);
        alert('✅ Gasto actualizado exitosamente');
      }
      setModo('CONSULTA');
      onGuardado?.();
    } catch (saveError) {
      console.error('Error al guardar gasto:', saveError);
      setError(saveError.response?.data?.detail || 'Error al guardar el gasto');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async () => {
    if (!gastoSeleccionado?.gaconsecu) return;

    const confirmacion = window.confirm(`¿Está seguro de eliminar el gasto ${formData.gaconsecu}?`);
    if (!confirmacion) return;

    setLoading(true);
    setError(null);

    try {
      await gastosCatalogoAPI.delete(formData.gaconsecu);
      alert('✅ Gasto eliminado exitosamente');
      handleLimpiar();
      onGuardado?.();
    } catch (deleteError) {
      console.error('Error al eliminar gasto:', deleteError);
      setError(deleteError.response?.data?.detail || 'Error al eliminar el gasto');
    } finally {
      setLoading(false);
    }
  };

  const isReadOnly = modo === 'CONSULTA';
  const isEditing = modo === 'EDICION' || modo === 'ALTA';

  return (
    <div className="hacienda-form-container">
      {error && (
        <div className="error-message">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      <div className="form-actions">
        {modo === 'CONSULTA' && gastoSeleccionado && (
          <>
            <button className="btn btn-secondary" onClick={() => setModo('EDICION')}>
              ✏️ Editar
            </button>
            <button className="btn btn-danger" onClick={handleEliminar} disabled={loading}>
              🗑️ Eliminar
            </button>
          </>
        )}

        {isEditing && (
          <>
            <button className="btn btn-success" onClick={handleGuardar} disabled={loading}>
              {loading ? '⏳ Guardando...' : '💾 Guardar'}
            </button>
            <button className="btn btn-outline" onClick={handleLimpiar} disabled={loading}>
              ❌ Cancelar
            </button>
          </>
        )}
      </div>

      <form className="hacienda-form" onSubmit={(event) => event.preventDefault()}>
        <fieldset className="form-section">
          <legend>Información principal</legend>

          <div className="form-row-flex">
            <div className="form-group form-group-narrow">
              <label htmlFor="gaconsecu">Consecutivo</label>
              <input id="gaconsecu" name="gaconsecu" value={formData.gaconsecu} onChange={handleChange} disabled maxLength="6" />
            </div>

            <div className="form-group">
              <label htmlFor="gafecha">Fecha</label>
              <input type="date" id="gafecha" name="gafecha" value={formData.gafecha} onChange={handleChange} disabled={isReadOnly} />
            </div>

            <div className="form-group form-group-narrow">
              <label htmlFor="gaconcept">Concepto</label>
              <input id="gaconcept" name="gaconcept" value={formData.gaconcept} onChange={handleChange} disabled={isReadOnly} maxLength="3" />
            </div>

            <div className="form-group form-group-narrow">
              <label htmlFor="gafolio">Folio</label>
              <input id="gafolio" name="gafolio" value={formData.gafolio} onChange={handleChange} disabled={isReadOnly} maxLength="5" />
            </div>
          </div>

          <div className="form-row-flex">
            <div className="form-group form-group-wide">
              <label htmlFor="gadescrip">Descripción *</label>
              <input id="gadescrip" name="gadescrip" value={formData.gadescrip} onChange={handleChange} disabled={isReadOnly} maxLength="70" required />
            </div>

            <div className="form-group form-group-narrow">
              <label htmlFor="gaaplicac">Aplicación</label>
              <input id="gaaplicac" name="gaaplicac" value={formData.gaaplicac} onChange={handleChange} disabled={isReadOnly} maxLength="1" />
            </div>

            <div className="form-group form-group-narrow">
              <label htmlFor="gaestado">Estado</label>
              <input id="gaestado" name="gaestado" value={formData.gaestado} onChange={handleChange} disabled={isReadOnly} maxLength="2" />
            </div>

            <div className="form-group form-group-narrow">
              <label htmlFor="gaalmacen">Almacén</label>
              <input id="gaalmacen" name="gaalmacen" value={formData.gaalmacen} onChange={handleChange} disabled={isReadOnly} maxLength="1" />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Importes y cheque</legend>

          <div className="form-row-flex">
            <div className="form-group">
              <label htmlFor="gamontefe">Monto efectivo</label>
              <input type="number" step="0.01" id="gamontefe" name="gamontefe" value={formData.gamontefe} onChange={handleChange} disabled={isReadOnly} />
            </div>

            <div className="form-group">
              <label htmlFor="gacantida">Cantidad</label>
              <input type="number" step="0.01" id="gacantida" name="gacantida" value={formData.gacantida} onChange={handleChange} disabled={isReadOnly} />
            </div>

            <div className="form-group">
              <label htmlFor="gamontche">Monto cheque</label>
              <input type="number" step="0.01" id="gamontche" name="gamontche" value={formData.gamontche} onChange={handleChange} disabled={isReadOnly} />
            </div>

            <div className="form-group">
              <label htmlFor="ganumeche">No. cheque</label>
              <input id="ganumeche" name="ganumeche" value={formData.ganumeche} onChange={handleChange} disabled={isReadOnly} maxLength="8" />
            </div>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
