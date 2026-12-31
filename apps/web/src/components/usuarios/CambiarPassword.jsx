import { useState } from 'react';
import { usuariosAPI } from '../../api';
import '../../styles/usuarios/CambiarPassword.css';

export default function CambiarPassword({ usuario, onClose, currentUser }) {
  const [formData, setFormData] = useState({
    password_actual: '',
    password_nueva: '',
    password_confirmar: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const isOwnPassword = currentUser?.usuclave === usuario.usuclave;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (isOwnPassword && !formData.password_actual) {
      newErrors.password_actual = 'Debe ingresar su contraseña actual';
    }

    if (!formData.password_nueva || formData.password_nueva.length < 6) {
      newErrors.password_nueva = 'La contraseña debe tener al menos 6 caracteres';
    }

    if (formData.password_nueva !== formData.password_confirmar) {
      newErrors.password_confirmar = 'Las contraseñas no coinciden';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) return;

    setLoading(true);
    try {
      await usuariosAPI.changePassword(usuario.usuclave, formData);
      alert('Contraseña cambiada exitosamente');
      onClose();
    } catch (err) {
      const errorMsg = err.response?.data;
      if (typeof errorMsg === 'object') {
        setErrors(errorMsg);
      } else {
        alert('Error: ' + (errorMsg?.error || errorMsg || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content cambiar-password">
        <div className="modal-header">
          <h2>Cambiar Contraseña - {usuario.usunombr}</h2>
          <button onClick={onClose} className="btn-close">✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {isOwnPassword && (
              <div className="form-group">
                <label htmlFor="password_actual">Contraseña Actual *</label>
                <input
                  type="password"
                  id="password_actual"
                  name="password_actual"
                  value={formData.password_actual}
                  onChange={handleChange}
                  className={errors.password_actual ? 'error' : ''}
                  placeholder="Ingrese su contraseña actual"
                />
                {errors.password_actual && (
                  <span className="error-text">{errors.password_actual}</span>
                )}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="password_nueva">Nueva Contraseña *</label>
              <input
                type="password"
                id="password_nueva"
                name="password_nueva"
                value={formData.password_nueva}
                onChange={handleChange}
                className={errors.password_nueva ? 'error' : ''}
                placeholder="Mínimo 6 caracteres"
              />
              {errors.password_nueva && (
                <span className="error-text">{errors.password_nueva}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="password_confirmar">Confirmar Contraseña *</label>
              <input
                type="password"
                id="password_confirmar"
                name="password_confirmar"
                value={formData.password_confirmar}
                onChange={handleChange}
                className={errors.password_confirmar ? 'error' : ''}
                placeholder="Repetir la nueva contraseña"
              />
              {errors.password_confirmar && (
                <span className="error-text">{errors.password_confirmar}</span>
              )}
            </div>

            {!isOwnPassword && (
              <div className="info-message">
                ℹ️ Como administrador, puedes cambiar la contraseña sin conocer la actual
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-cancel">
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="btn-submit">
              {loading ? 'Cambiando...' : 'Cambiar Contraseña'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
