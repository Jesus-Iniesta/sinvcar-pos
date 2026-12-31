import { useState, useEffect } from 'react';
import tareasAPI from '../../api/tareas';
import '../../styles/tareas/TareaForm.css';

/**
 * Formulario para crear o editar tareas
 */
const TareaForm = ({ tarea, onCancel, onSuccess }) => {
  const [formData, setFormData] = useState({
    tarclave: '',
    tardescr: '',
    tarinter: '',
    ctacomando: '',
    ctamodal: false,
    ctaedicio: false,
    ctaconsul: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});

  const isEdit = Boolean(tarea);

  useEffect(() => {
    if (tarea) {
      setFormData({
        tarclave: tarea.tarclave || '',
        tardescr: tarea.tardescr || '',
        tarinter: tarea.tarinter || '',
        ctacomando: tarea.ctacomando || '',
        ctamodal: Boolean(tarea.ctamodal),
        ctaedicio: Boolean(tarea.ctaedicio),
        ctaconsul: Boolean(tarea.ctaconsul)
      });
    }
  }, [tarea]);

  const validateForm = () => {
    const newErrors = {};

    if (formData.tarclave && formData.tarclave.length > 3) {
      newErrors.tarclave = 'El código debe tener máximo 3 caracteres';
    }

    if (!formData.tardescr.trim()) {
      newErrors.tardescr = 'La descripción es obligatoria';
    } else if (formData.tardescr.length > 150) {
      newErrors.tardescr = 'La descripción debe tener máximo 150 caracteres';
    }

    if (formData.tarinter && formData.tarinter.length > 15) {
      newErrors.tarinter = 'La interfaz debe tener máximo 15 caracteres';
    }

    if (formData.ctacomando && formData.ctacomando.length > 50) {
      newErrors.ctacomando = 'El comando debe tener máximo 50 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Limpiar error del campo al escribir
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      if (isEdit) {
        await tareasAPI.update(tarea.tarclave, formData);
      } else {
        await tareasAPI.create(formData);
      }

      onSuccess();
    } catch (err) {
      console.error('Error al guardar tarea:', err);
      setError(err.response?.data?.error || 'Error al guardar la tarea');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tarea-form-container">
      <div className="form-header">
        <h2>{isEdit ? '✏️ Editar Tarea' : '➕ Nueva Tarea'}</h2>
        <p className="form-subtitle">
          {isEdit 
            ? 'Modifica los datos de la tarea' 
            : 'Completa los campos para crear una nueva tarea'}
        </p>
      </div>

      {error && (
        <div className="alert alert-error">
          ❌ {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="tarea-form">
        {/* Código */}
        <div className="form-group">
          <label htmlFor="tarclave" className="form-label">
            Código de Tarea
          </label>
          <input
            type="text"
            id="tarclave"
            name="tarclave"
            value={formData.tarclave}
            onChange={handleChange}
            disabled
            maxLength={3}
            className={`form-input ${errors.tarclave ? 'error' : ''}`}
            placeholder={isEdit ? 'Código asignado' : 'Se genera automáticamente al guardar'}
          />
          {errors.tarclave && (
            <span className="error-message">{errors.tarclave}</span>
          )}
          <span className="field-hint">
            {!isEdit && 'Se genera automáticamente al guardar la tarea.'} {isEdit && 'No se puede modificar.'}
          </span>
        </div>

        {/* Descripción */}
        <div className="form-group">
          <label htmlFor="tardescr" className="form-label required">
            Descripción
          </label>
          <textarea
            id="tardescr"
            name="tardescr"
            value={formData.tardescr}
            onChange={handleChange}
            disabled={loading}
            maxLength={150}
            rows={3}
            className={`form-textarea ${errors.tardescr ? 'error' : ''}`}
            placeholder="Describe la función de esta tarea..."
          />
          {errors.tardescr && (
            <span className="error-message">{errors.tardescr}</span>
          )}
          <span className="field-hint">
            {formData.tardescr.length}/150 caracteres
          </span>
        </div>

        {/* Interfaz (opcional) */}
        <div className="form-group">
          <label htmlFor="tarinter" className="form-label">
            Interfaz <span className="optional">(opcional)</span>
          </label>
          <input
            type="text"
            id="tarinter"
            name="tarinter"
            value={formData.tarinter}
            onChange={handleChange}
            disabled={loading}
            maxLength={15}
            className={`form-input ${errors.tarinter ? 'error' : ''}`}
            placeholder="Ej: /usuarios, /inventario"
          />
          {errors.tarinter && (
            <span className="error-message">{errors.tarinter}</span>
          )}
          <span className="field-hint">
            Ruta o nombre de la interfaz asociada (máximo 15 caracteres)
          </span>
        </div>

        <div className="form-group">
          <label htmlFor="ctacomando" className="form-label">
            Comando <span className="optional">(opcional)</span>
          </label>
          <input
            type="text"
            id="ctacomando"
            name="ctacomando"
            value={formData.ctacomando}
            onChange={handleChange}
            disabled={loading}
            maxLength={50}
            className={`form-input ${errors.ctacomando ? 'error' : ''}`}
            placeholder="Ej: ventas.listar"
          />
          {errors.ctacomando && (
            <span className="error-message">{errors.ctacomando}</span>
          )}
          <span className="field-hint">
            Comando asociado a la tarea (máximo 50 caracteres)
          </span>
        </div>

        <div className="form-group">
          <label className="form-label">Campos lógicos</label>
          <div>
            <label>
              <input
                type="checkbox"
                name="ctamodal"
                checked={formData.ctamodal}
                onChange={handleChange}
                disabled={loading}
              />{' '}
              ctamodal
            </label>
          </div>
          <div>
            <label>
              <input
                type="checkbox"
                name="ctaedicio"
                checked={formData.ctaedicio}
                onChange={handleChange}
                disabled={loading}
              />{' '}
              ctaedicio
            </label>
          </div>
          <div>
            <label>
              <input
                type="checkbox"
                name="ctaconsul"
                checked={formData.ctaconsul}
                onChange={handleChange}
                disabled={loading}
              />{' '}
              ctaconsul
            </label>
          </div>
        </div>

        {/* Info box */}
        <div className="info-box">
          <div className="info-icon">💡</div>
          <div className="info-content">
            <h4>Sobre las tareas</h4>
            <ul>
              <li>El código debe ser único y no mayor a 3 caracteres</li>
              <li>Si no ingresas código, el sistema genera la ctaclave automáticamente</li>
              <li>La descripción debe ser clara y concisa</li>
              <li>El campo interfaz es opcional y sirve para documentación</li>
              <li>El campo comando permite asociar una acción o referencia interna</li>
              <li>Los campos lógicos inician en falso por defecto</li>
              <li>Las tareas se asignan a usuarios mediante plantillas</li>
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
            disabled={loading}
            className="btn btn-primary"
          >
            {loading ? 'Guardando...' : isEdit ? 'Guardar Cambios' : 'Crear Tarea'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TareaForm;
