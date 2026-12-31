import { useState, useEffect } from 'react';
import { usuariosAPI, nivelesAPI } from '../../api';
import { usePermisos } from '../../hooks/usePermisos';
import '../../styles/usuarios/UsuarioForm.css';

export default function UsuarioForm({ usuario, onSuccess, onCancel }) {
  const isEdit = !!usuario;
  const [niveles, setNiveles] = useState([]);
  const { hasPermiso } = usePermisos();
  const [formData, setFormData] = useState({
    usuclave: '',
    usuusuar: '',
    usucontr: '',
    confirmar_password: '',
    usunombr: '',
    usuapell: '',
    usuemail: '',
    usualmac: 'A',
    usutelef: '',
    codnive: '',
    usuactiv: true
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchNiveles();
    if (usuario) {
      setFormData({
        ...usuario,
        usucontr: '',
        confirmar_password: ''
      });
    }
  }, [usuario]);

  const fetchNiveles = async () => {
    try {
      const res = await nivelesAPI.getAll();
      const nivelesData = Array.isArray(res.data) ? res.data : (res.data?.results || []);
      console.log('Niveles en formulario:', nivelesData);
      setNiveles(nivelesData);
    } catch (err) {
      console.error('Error al cargar niveles:', err);
      setNiveles([]);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    // Limpiar error del campo
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.usuclave || formData.usuclave.length !== 6) {
      newErrors.usuclave = 'El código debe tener 6 dígitos';
    }

    if (!formData.usuusuar || formData.usuusuar.length < 3) {
      newErrors.usuusuar = 'El usuario debe tener al menos 3 caracteres';
    }

    if (!isEdit && (!formData.usucontr || formData.usucontr.length < 6)) {
      newErrors.usucontr = 'La contraseña debe tener al menos 6 caracteres';
    }

    if (!isEdit && formData.usucontr !== formData.confirmar_password) {
      newErrors.confirmar_password = 'Las contraseñas no coinciden';
    }

    if (!formData.usunombr) {
      newErrors.usunombr = 'El nombre es requerido';
    }

    if (!formData.usuemail || !formData.usuemail.includes('@')) {
      newErrors.usuemail = 'Email inválido';
    }

    if (!formData.codnive) {
      newErrors.codnive = 'Debe seleccionar un nivel';
    }

    if (!formData.usualmac || String(formData.usualmac).trim().length !== 1) {
      newErrors.usualmac = 'El almacén debe tener 1 carácter';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) return;

    setLoading(true);
    try {
      const dataToSend = { ...formData };
      delete dataToSend.confirmar_password;
      delete dataToSend.nivel_nombre;
      
      // Si es edición y no hay contraseña, no enviarla
      if (isEdit && !dataToSend.usucontr) {
        delete dataToSend.usucontr;
      }

      if (isEdit) {
        await usuariosAPI.update(usuario.usuclave, dataToSend);
      } else {
        await usuariosAPI.create(dataToSend);
      }
      
      onSuccess();
    } catch (err) {
      const errorMsg = err.response?.data;
      if (typeof errorMsg === 'object') {
        setErrors(errorMsg);
      } else {
        alert('Error: ' + (errorMsg || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="usuario-form">
      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="usuclave">Código Usuario *</label>
          <input
            type="text"
            id="usuclave"
            name="usuclave"
            value={formData.usuclave}
            onChange={handleChange}
            maxLength={6}
            disabled={isEdit}
            placeholder="Ej: 000001"
            className={errors.usuclave ? 'error' : ''}
          />
          {errors.usuclave && <span className="error-text">{errors.usuclave}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="usuusuar">Usuario (Login) *</label>
          <input
            type="text"
            id="usuusuar"
            name="usuusuar"
            value={formData.usuusuar}
            onChange={handleChange}
            placeholder="Ej: jperez"
            className={errors.usuusuar ? 'error' : ''}
          />
          {errors.usuusuar && <span className="error-text">{errors.usuusuar}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="usucontr">Contraseña {!isEdit && '*'}</label>
          <input
            type="password"
            id="usucontr"
            name="usucontr"
            value={formData.usucontr}
            onChange={handleChange}
            placeholder={isEdit ? 'Dejar vacío para no cambiar' : 'Mínimo 6 caracteres'}
            className={errors.usucontr ? 'error' : ''}
          />
          {errors.usucontr && <span className="error-text">{errors.usucontr}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="confirmar_password">Confirmar Contraseña {!isEdit && '*'}</label>
          <input
            type="password"
            id="confirmar_password"
            name="confirmar_password"
            value={formData.confirmar_password}
            onChange={handleChange}
            placeholder="Repetir contraseña"
            className={errors.confirmar_password ? 'error' : ''}
          />
          {errors.confirmar_password && <span className="error-text">{errors.confirmar_password}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="usunombr">Nombre *</label>
          <input
            type="text"
            id="usunombr"
            name="usunombr"
            value={formData.usunombr}
            onChange={handleChange}
            placeholder="Nombre completo"
            className={errors.usunombr ? 'error' : ''}
          />
          {errors.usunombr && <span className="error-text">{errors.usunombr}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="usuapell">Apellidos</label>
          <input
            type="text"
            id="usuapell"
            name="usuapell"
            value={formData.usuapell}
            onChange={handleChange}
            placeholder="Apellidos"
          />
        </div>

        <div className="form-group">
          <label htmlFor="usuemail">Email *</label>
          <input
            type="email"
            id="usuemail"
            name="usuemail"
            value={formData.usuemail}
            onChange={handleChange}
            placeholder="correo@ejemplo.com"
            className={errors.usuemail ? 'error' : ''}
          />
          {errors.usuemail && <span className="error-text">{errors.usuemail}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="usualmac">Almacén *</label>
          <input
            type="text"
            id="usualmac"
            name="usualmac"
            value={formData.usualmac}
            onChange={(e) => {
              const value = String(e.target.value || '').toUpperCase().slice(0, 1);
              setFormData((prev) => ({ ...prev, usualmac: value }));
              if (errors.usualmac) {
                setErrors((prev) => ({ ...prev, usualmac: null }));
              }
            }}
            maxLength={1}
            placeholder="A"
            className={errors.usualmac ? 'error' : ''}
          />
          {errors.usualmac && <span className="error-text">{errors.usualmac}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="usutelef">Teléfono</label>
          <input
            type="tel"
            id="usutelef"
            name="usutelef"
            value={formData.usutelef}
            onChange={handleChange}
            placeholder="1234567890"
          />
        </div>

        <div className="form-group">
          <label htmlFor="codnive">Nivel de Usuario *</label>
          <select
            id="codnive"
            name="codnive"
            value={formData.codnive}
            onChange={handleChange}
            className={errors.codnive ? 'error' : ''}
            disabled={!hasPermiso('011')}
            title={!hasPermiso('011') ? 'No tienes permiso para cambiar niveles de usuario' : ''}
          >
            <option value="">Seleccionar nivel...</option>
            {Array.isArray(niveles) && niveles.map(nivel => (
              <option key={nivel.nvlclave} value={nivel.nvlclave}>
                {nivel.nvldescr}
              </option>
            ))}
          </select>
          {errors.codnive && <span className="error-text">{errors.codnive}</span>}
          {!hasPermiso('011') && <span className="info-text">⚠️ No tienes permiso para gestionar niveles (Tarea 011 requerida)</span>}
        </div>

        <div className="form-group checkbox-group">
          <label>
            <input
              type="checkbox"
              name="usuactiv"
              checked={formData.usuactiv}
              onChange={handleChange}
            />
            Usuario Activo
          </label>
        </div>
      </div>

      <div className="form-actions">
        <button type="button" onClick={onCancel} className="btn-cancel">
          Cancelar
        </button>
        <button type="submit" disabled={loading} className="btn-submit">
          {loading ? 'Guardando...' : (isEdit ? 'Actualizar' : 'Crear Usuario')}
        </button>
      </div>
    </form>
  );
}
