import { useState, useEffect } from 'react';
import { nivelesAPI } from '../../api';
import '../../styles/niveles/NivelForm.css';

export default function NivelForm({ nivel, onSuccess, onCancel }) {
  const isEdit = !!nivel;
  const [formData, setFormData] = useState({
    nvlclave: '',
    nvldescr: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (nivel) {
      setFormData({
        nvlclave: nivel.nvlclave || '',
        nvldescr: nivel.nvldescr || ''
      });
    }
  }, [nivel]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Limpiar error del campo
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.nvlclave.trim()) {
      newErrors.nvlclave = 'El código es requerido';
    } else if (formData.nvlclave.length > 2) {
      newErrors.nvlclave = 'Máximo 2 caracteres';
    }

    if (!formData.nvldescr.trim()) {
      newErrors.nvldescr = 'La descripción es requerida';
    } else if (formData.nvldescr.length > 150) {
      newErrors.nvldescr = 'Máximo 150 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) return;

    try {
      setLoading(true);
      
      if (isEdit) {
        await nivelesAPI.update(nivel.nvlclave, {
          nvldescr: formData.nvldescr
        });
        alert('Nivel actualizado correctamente');
      } else {
        await nivelesAPI.create(formData);
        alert('Nivel creado correctamente');
      }
      
      onSuccess();
    } catch (err) {
      console.error('Error al guardar nivel:', err);
      const errorMsg = err.response?.data?.nvlclave?.[0] || 
                       err.response?.data?.nvldescr?.[0] ||
                       err.response?.data?.detail || 
                       err.message;
      alert('Error al guardar: ' + errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="nivel-form-container">
      <div className="form-header">
        <h2>{isEdit ? '✏️ Editar Nivel' : '➕ Nuevo Nivel'}</h2>
        <p className="form-subtitle">
          {isEdit 
            ? 'Modifica la información del nivel de usuario' 
            : 'Completa los datos para crear un nuevo nivel de usuario'
          }
        </p>
      </div>

      <form onSubmit={handleSubmit} className="nivel-form">
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="nvlclave">
              Código del Nivel *
              {isEdit && <span className="label-info">(No editable)</span>}
            </label>
            <input
              type="text"
              id="nvlclave"
              name="nvlclave"
              value={formData.nvlclave}
              onChange={handleChange}
              placeholder="Ej: 01, 02, 03"
              maxLength="2"
              className={errors.nvlclave ? 'error' : ''}
              disabled={isEdit}
              required
            />
            {errors.nvlclave && <span className="error-text">{errors.nvlclave}</span>}
            <span className="field-hint">Máximo 2 caracteres (solo lectura en edición)</span>
          </div>

          <div className="form-group full-width">
            <label htmlFor="nvldescr">Descripción del Nivel *</label>
            <input
              type="text"
              id="nvldescr"
              name="nvldescr"
              value={formData.nvldescr}
              onChange={handleChange}
              placeholder="Ej: Administrador, Vendedor, Supervisor"
              maxLength="150"
              className={errors.nvldescr ? 'error' : ''}
              required
            />
            {errors.nvldescr && <span className="error-text">{errors.nvldescr}</span>}
            <span className="field-hint">
              Máximo 150 caracteres ({formData.nvldescr.length}/150)
            </span>
          </div>
        </div>

        <div className="form-info-box">
          <h4>ℹ️ Información Importante</h4>
          <ul>
            <li>El código del nivel debe ser único y no puede modificarse después de crearlo</li>
            <li>La descripción debe ser clara e identificable para los usuarios</li>
            <li>No se puede eliminar un nivel que tenga usuarios asignados</li>
            <li>Los permisos de tareas se asignan individualmente por usuario</li>
          </ul>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Guardando...' : (isEdit ? '💾 Actualizar Nivel' : '➕ Crear Nivel')}
          </button>
          <button type="button" onClick={onCancel} className="btn-secondary" disabled={loading}>
            ✕ Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
