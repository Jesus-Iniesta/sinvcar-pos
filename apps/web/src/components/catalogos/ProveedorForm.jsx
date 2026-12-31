import { useState, useEffect } from 'react';
import { proveedoresAPI } from '../../api';
import '../../styles/catalogos/ProveedorForm.css';

/**
 * Formulario de proveedores con 3 estados:
 * - CONSULTA: Solo visualización, formulario deshabilitado
 * - ALTA: Crear nuevo proveedor, formulario habilitado vacío
 * - EDICION: Editar proveedor existente, formulario habilitado con datos
 */
export default function ProveedorForm({ proveedorSeleccionado, onLimpiar, onGuardado, triggerAlta }) {
  const [modo, setModo] = useState('CONSULTA'); // CONSULTA | ALTA | EDICION
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [formData, setFormData] = useState({
    cprclave: '',
    cprnombre: '',
    cprrfc: '',
    cprdirecc: '',
    cprtelefo: '',
    cpremail: '',
    cprbanco: '',
    cprclabe: '',
    cprcuenta: '',
    cprobserv: ''
  });

  // Cargar datos cuando se selecciona un proveedor
  useEffect(() => {
    if (proveedorSeleccionado) {
      setFormData({
        cprclave: proveedorSeleccionado.cprclave || '',
        cprnombre: proveedorSeleccionado.cprnombre || '',
        cprrfc: proveedorSeleccionado.cprrfc || '',
        cprdirecc: proveedorSeleccionado.cprdirecc || '',
        cprtelefo: proveedorSeleccionado.cprtelefo || '',
        cpremail: proveedorSeleccionado.cpremail || '',
        cprbanco: proveedorSeleccionado.cprbanco || '',
        cprclabe: proveedorSeleccionado.cprclabe || '',
        cprcuenta: proveedorSeleccionado.cprcuenta || '',
        cprobserv: proveedorSeleccionado.cprobserv || ''
      });
      setModo('CONSULTA');
    }
  }, [proveedorSeleccionado]);

  // Detectar cuando se presiona el botón Alta desde el header
  useEffect(() => {
    if (triggerAlta > 0) {
      handleAltaProveedor();
    }
  }, [triggerAlta]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAltaProveedor = () => {
    setFormData({
      cprclave: '',
      cprnombre: '',
      cprrfc: '',
      cprdirecc: '',
      cprtelefo: '',
      cpremail: '',
      cprbanco: '',
      cprclabe: '',
      cprcuenta: '',
      cprobserv: ''
    });
    setModo('ALTA');
    setError(null);
  };

  const handleEditar = () => {
    setModo('EDICION');
    setError(null);
  };

  const handleCancelar = () => {
    if (proveedorSeleccionado) {
      // Restaurar datos originales
      setFormData({
        cprclave: proveedorSeleccionado.cprclave || '',
        cprnombre: proveedorSeleccionado.cprnombre || '',
        cprrfc: proveedorSeleccionado.cprrfc || '',
        cprdirecc: proveedorSeleccionado.cprdirecc || '',
        cprtelefo: proveedorSeleccionado.cprtelefo || '',
        cpremail: proveedorSeleccionado.cpremail || '',
        cprbanco: proveedorSeleccionado.cprbanco || '',
        cprclabe: proveedorSeleccionado.cprclabe || '',
        cprcuenta: proveedorSeleccionado.cprcuenta || '',
        cprobserv: proveedorSeleccionado.cprobserv || ''
      });
      setModo('CONSULTA');
    } else {
      // Si no hay proveedor seleccionado, limpiar
      handleLimpiar();
    }
    setError(null);
  };

  const handleLimpiar = () => {
    setFormData({
      cprclave: '',
      cprnombre: '',
      cprrfc: '',
      cprdirecc: '',
      cprtelefo: '',
      cpremail: '',
      cprbanco: '',
      cprclabe: '',
      cprcuenta: '',
      cprobserv: ''
    });
    setModo('CONSULTA');
    setError(null);
    if (onLimpiar) {
      onLimpiar();
    }
  };

  const handleGuardar = async () => {
    // Validaciones básicas
    if (modo === 'EDICION' && !formData.cprclave.trim()) {
      setError('La clave del proveedor es obligatoria');
      return;
    }

    if (!formData.cprnombre.trim()) {
      setError('El nombre del proveedor es obligatorio');
      return;
    }

    // Validar RFC si se proporcionó
    if (formData.cprrfc && formData.cprrfc.length < 12) {
      setError('El RFC debe tener al menos 12 caracteres');
      return;
    }

    // Validar email si se proporcionó
    if (formData.cpremail && !formData.cpremail.includes('@')) {
      setError('El correo electrónico no es válido');
      return;
    }

    // Validar CLABE si se proporcionó
    if (formData.cprclabe && formData.cprclabe.length !== 18) {
      setError('La CLABE debe tener exactamente 18 dígitos');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (modo === 'ALTA') {
        // Crear nuevo proveedor
        await proveedoresAPI.create(formData);
        alert('✅ Proveedor creado exitosamente');
      } else if (modo === 'EDICION') {
        // Actualizar proveedor existente
        await proveedoresAPI.update(formData.cprclave, formData);
        alert('✅ Proveedor actualizado exitosamente');
      }

      setModo('CONSULTA');
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al guardar proveedor:', err);
      setError(err.response?.data?.message || 'Error al guardar el proveedor');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async () => {
    if (!proveedorSeleccionado) return;

    const confirmar = window.confirm(
      `¿Está seguro de eliminar el proveedor ${formData.cprnombre}?`
    );

    if (!confirmar) return;

    setLoading(true);
    setError(null);

    try {
      await proveedoresAPI.delete(formData.cprclave);
      alert('✅ Proveedor eliminado exitosamente');
      handleLimpiar();
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al eliminar proveedor:', err);
      setError(err.response?.data?.message || 'Error al eliminar el proveedor');
    } finally {
      setLoading(false);
    }
  };

  const isReadOnly = modo === 'CONSULTA';
  const isEditing = modo === 'EDICION' || modo === 'ALTA';

  return (
    <div className="proveedor-form-container">
      {/* Botones de acción */}
      {(modo !== 'CONSULTA' || proveedorSeleccionado) && (
        <div className="form-actions">
          {modo === 'CONSULTA' && proveedorSeleccionado && (
            <>
              <button 
              onClick={handleEditar} 
              className="btn btn-secondary"
              disabled={loading}
            >
              ✏️ Editar
            </button>
            <button 
              onClick={handleEliminar} 
              className="btn btn-danger"
              disabled={loading}
            >
              🗑️ Eliminar
            </button>
          </>
        )}

        {isEditing && (
          <>
            <button 
              onClick={handleGuardar} 
              className="btn btn-success"
              disabled={loading}
            >
              {loading ? '⏳ Guardando...' : '💾 Guardar'}
            </button>
            <button 
              onClick={handleCancelar} 
              className="btn btn-outline"
              disabled={loading}
            >
              ❌ Cancelar
            </button>
          </>
        )}
        </div>
      )}

      {/* Mensajes de error */}
      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}

      {/* Formulario */}
      <form className="proveedor-form" onSubmit={(e) => e.preventDefault()}>
        {/* Información básica */}
        <fieldset className="form-section">
          <legend>Información Básica</legend>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cprclave">
                Clave {modo === 'EDICION' && <span className="required">*</span>}
              </label>
              <input
                type="text"
                id="cprclave"
                name="cprclave"
                value={formData.cprclave}
                onChange={handleChange}
                maxLength="10"
                disabled={isReadOnly || (modo === 'EDICION') || (modo === 'ALTA')}
                placeholder={modo === 'ALTA' ? 'Se genera automáticamente al guardar' : ''}
                required={modo === 'EDICION'}
              />
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="cprnombre">
                Nombre <span className="required">*</span>
              </label>
              <input
                type="text"
                id="cprnombre"
                name="cprnombre"
                value={formData.cprnombre}
                onChange={handleChange}
                maxLength="100"
                disabled={isReadOnly}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cprrfc">RFC</label>
              <input
                type="text"
                id="cprrfc"
                name="cprrfc"
                value={formData.cprrfc}
                onChange={handleChange}
                maxLength="15"
                disabled={isReadOnly}
                placeholder="12-13 caracteres"
              />
            </div>

            <div className="form-group">
              <label htmlFor="cprtelefo">Teléfono</label>
              <input
                type="tel"
                id="cprtelefo"
                name="cprtelefo"
                value={formData.cprtelefo}
                onChange={handleChange}
                maxLength="15"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cpremail">Correo Electrónico</label>
              <input
                type="email"
                id="cpremail"
                name="cpremail"
                value={formData.cpremail}
                onChange={handleChange}
                maxLength="100"
                disabled={isReadOnly}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group form-group-full">
              <label htmlFor="cprdirecc">Dirección</label>
              <input
                type="text"
                id="cprdirecc"
                name="cprdirecc"
                value={formData.cprdirecc}
                onChange={handleChange}
                maxLength="200"
                disabled={isReadOnly}
              />
            </div>
          </div>
        </fieldset>

        {/* Información bancaria */}
        <fieldset className="form-section">
          <legend>Información Bancaria</legend>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cprbanco">Banco</label>
              <input
                type="text"
                id="cprbanco"
                name="cprbanco"
                value={formData.cprbanco}
                onChange={handleChange}
                maxLength="25"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cprclabe">CLABE</label>
              <input
                type="text"
                id="cprclabe"
                name="cprclabe"
                value={formData.cprclabe}
                onChange={handleChange}
                maxLength="18"
                disabled={isReadOnly}
                placeholder="18 dígitos"
              />
            </div>

            <div className="form-group">
              <label htmlFor="cprcuenta">Cuenta</label>
              <input
                type="text"
                id="cprcuenta"
                name="cprcuenta"
                value={formData.cprcuenta}
                onChange={handleChange}
                maxLength="20"
                disabled={isReadOnly}
              />
            </div>
          </div>
        </fieldset>

        {/* Observaciones */}
        <fieldset className="form-section">
          <legend>Observaciones</legend>
          
          <div className="form-row">
            <div className="form-group form-group-full">
              <label htmlFor="cprobserv">Observaciones</label>
              <textarea
                id="cprobserv"
                name="cprobserv"
                value={formData.cprobserv}
                onChange={handleChange}
                maxLength="200"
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
