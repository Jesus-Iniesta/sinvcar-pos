import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { usuariosAPI } from '../api';
import '../styles/Perfil.css';

export default function Perfil() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuthStore();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [formData, setFormData] = useState({
    usunombr: '',
    usuapell: '',
    usuemail: '',
    usutelef: ''
  });
  const [passwordData, setPasswordData] = useState({
    password_actual: '',
    password_nueva: '',
    password_confirmar: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      const response = await usuariosAPI.getMe();
      const data = response.data;
      setUserData(data);
      setFormData({
        usunombr: data.usunombr || '',
        usuapell: data.usuapell || '',
        usuemail: data.usuemail || '',
        usutelef: data.usutelef || ''
      });
    } catch (err) {
      console.error('Error al cargar perfil:', err);
      alert('Error al cargar datos del perfil');
    } finally {
      setLoading(false);
    }
  };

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

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.usunombr.trim()) {
      newErrors.usunombr = 'El nombre es requerido';
    }

    if (!formData.usuemail.trim()) {
      newErrors.usuemail = 'El email es requerido';
    } else if (!/\S+@\S+\.\S+/.test(formData.usuemail)) {
      newErrors.usuemail = 'Email inválido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePassword = () => {
    const newErrors = {};

    if (!passwordData.password_actual.trim()) {
      newErrors.password_actual = 'La contraseña actual es requerida';
    }

    if (!passwordData.password_nueva.trim()) {
      newErrors.password_nueva = 'La nueva contraseña es requerida';
    } else if (passwordData.password_nueva.length < 6) {
      newErrors.password_nueva = 'Mínimo 6 caracteres';
    }

    if (passwordData.password_nueva !== passwordData.password_confirmar) {
      newErrors.password_confirmar = 'Las contraseñas no coinciden';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaving(true);
      await usuariosAPI.update(userData.usuclave, formData);
      
      // Actualizar datos locales
      const updatedData = { ...userData, ...formData };
      setUserData(updatedData);
      
      // Actualizar en el store si es necesario
      if (user?.usuclave === userData.usuclave) {
        updateUser(updatedData);
      }
      
      setEditing(false);
      alert('Perfil actualizado correctamente');
    } catch (err) {
      console.error('Error al actualizar perfil:', err);
      alert('Error al actualizar perfil: ' + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!validatePassword()) return;

    try {
      setSaving(true);
      await usuariosAPI.changePassword(userData.usuclave, passwordData);
      
      setShowPasswordModal(false);
      setPasswordData({
        password_actual: '',
        password_nueva: '',
        password_confirmar: ''
      });
      alert('Contraseña cambiada correctamente');
    } catch (err) {
      console.error('Error al cambiar contraseña:', err);
      const errorMsg = err.response?.data?.error || err.response?.data?.detail || err.message;
      alert('Error: ' + errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      usunombr: userData.usunombr || '',
      usuapell: userData.usuapell || '',
      usuemail: userData.usuemail || '',
      usutelef: userData.usutelef || ''
    });
    setErrors({});
    setEditing(false);
  };

  if (loading) {
    return (
      <div className="perfil-page">
        <div className="loading">Cargando perfil...</div>
      </div>
    );
  }

  return (
    <div className="perfil-page">
      <div className="page-header">
        <button onClick={() => navigate('/dashboard')} className="btn-back">
          ← Volver al Dashboard
        </button>
        <h1>👤 Mi Perfil</h1>
      </div>

      <div className="perfil-container">
        <div className="perfil-card">
          <div className="perfil-avatar">
            <div className="avatar-circle">
              {userData?.usunombr?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <h2>{userData?.usunombr} {userData?.usuapell}</h2>
            <p className="perfil-username">@{userData?.usuusuar}</p>
            <span className={`perfil-badge ${userData?.usuactiv ? 'active' : 'inactive'}`}>
              {userData?.usuactiv ? '🟢 Activo' : '🔴 Inactivo'}
            </span>
          </div>

          <div className="perfil-info">
            <div className="info-section">
              <h3>Información Personal</h3>
              
              <div className="info-grid">
                <div className="info-item">
                  <label>Código Usuario</label>
                  <p>{userData?.usuclave}</p>
                </div>

                <div className="info-item">
                  <label>Nivel de Usuario</label>
                  <p className="nivel-badge">{userData?.nivel_nombre || 'Sin nivel'}</p>
                </div>

                <div className="info-item full-width">
                  <label htmlFor="usunombr">Nombre *</label>
                  {editing ? (
                    <>
                      <input
                        type="text"
                        id="usunombr"
                        name="usunombr"
                        value={formData.usunombr}
                        onChange={handleChange}
                        className={errors.usunombr ? 'error' : ''}
                      />
                      {errors.usunombr && <span className="error-text">{errors.usunombr}</span>}
                    </>
                  ) : (
                    <p>{userData?.usunombr}</p>
                  )}
                </div>

                <div className="info-item full-width">
                  <label htmlFor="usuapell">Apellidos</label>
                  {editing ? (
                    <input
                      type="text"
                      id="usuapell"
                      name="usuapell"
                      value={formData.usuapell}
                      onChange={handleChange}
                    />
                  ) : (
                    <p>{userData?.usuapell || '-'}</p>
                  )}
                </div>

                <div className="info-item full-width">
                  <label htmlFor="usuemail">Email *</label>
                  {editing ? (
                    <>
                      <input
                        type="email"
                        id="usuemail"
                        name="usuemail"
                        value={formData.usuemail}
                        onChange={handleChange}
                        className={errors.usuemail ? 'error' : ''}
                      />
                      {errors.usuemail && <span className="error-text">{errors.usuemail}</span>}
                    </>
                  ) : (
                    <p>{userData?.usuemail}</p>
                  )}
                </div>

                <div className="info-item full-width">
                  <label htmlFor="usutelef">Teléfono</label>
                  {editing ? (
                    <input
                      type="tel"
                      id="usutelef"
                      name="usutelef"
                      value={formData.usutelef}
                      onChange={handleChange}
                    />
                  ) : (
                    <p>{userData?.usutelef || '-'}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="info-section">
              <h3>Información de Cuenta</h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>Fecha de Ingreso</label>
                  <p>{userData?.usufecing ? new Date(userData.usufecing).toLocaleDateString() : '-'}</p>
                </div>

                <div className="info-item">
                  <label>Último Acceso</label>
                  <p>{userData?.usuultac ? new Date(userData.usuultac).toLocaleString() : 'Nunca'}</p>
                </div>
              </div>
            </div>

            <div className="perfil-actions">
              {editing ? (
                <>
                  <button onClick={handleSave} className="btn-primary" disabled={saving}>
                    {saving ? 'Guardando...' : '💾 Guardar Cambios'}
                  </button>
                  <button onClick={handleCancel} className="btn-secondary" disabled={saving}>
                    ✕ Cancelar
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => setEditing(true)} className="btn-primary">
                    ✏️ Editar Perfil
                  </button>
                  <button onClick={() => setShowPasswordModal(true)} className="btn-secondary">
                    🔑 Cambiar Contraseña
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Cambiar Contraseña */}
      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🔑 Cambiar Contraseña</h2>
              <button onClick={() => setShowPasswordModal(false)} className="btn-close">✕</button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label htmlFor="password_actual">Contraseña Actual *</label>
                <input
                  type="password"
                  id="password_actual"
                  name="password_actual"
                  value={passwordData.password_actual}
                  onChange={handlePasswordChange}
                  className={errors.password_actual ? 'error' : ''}
                />
                {errors.password_actual && <span className="error-text">{errors.password_actual}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="password_nueva">Nueva Contraseña *</label>
                <input
                  type="password"
                  id="password_nueva"
                  name="password_nueva"
                  value={passwordData.password_nueva}
                  onChange={handlePasswordChange}
                  className={errors.password_nueva ? 'error' : ''}
                />
                {errors.password_nueva && <span className="error-text">{errors.password_nueva}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="password_confirmar">Confirmar Nueva Contraseña *</label>
                <input
                  type="password"
                  id="password_confirmar"
                  name="password_confirmar"
                  value={passwordData.password_confirmar}
                  onChange={handlePasswordChange}
                  className={errors.password_confirmar ? 'error' : ''}
                />
                {errors.password_confirmar && <span className="error-text">{errors.password_confirmar}</span>}
              </div>
            </div>

            <div className="modal-footer">
              <button onClick={handleChangePassword} className="btn-primary" disabled={saving}>
                {saving ? 'Cambiando...' : '💾 Cambiar Contraseña'}
              </button>
              <button onClick={() => setShowPasswordModal(false)} className="btn-secondary" disabled={saving}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
