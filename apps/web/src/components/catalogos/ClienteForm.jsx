import { useState, useEffect } from 'react';
import { clientesAPI } from '../../api';
import '../../styles/catalogos/ClienteForm.css';

/**
 * Formulario de clientes con 3 estados:
 * - CONSULTA: Solo visualización, formulario deshabilitado
 * - ALTA: Crear nuevo cliente, formulario habilitado vacío
 * - EDICION: Editar cliente existente, formulario habilitado con datos
 */
export default function ClienteForm({ clienteSeleccionado, onLimpiar, onGuardado, triggerAlta }) {
  const [modo, setModo] = useState('CONSULTA');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [formData, setFormData] = useState({
    cclrfc: '',
    cclnombre: '',
    ccltelefo: '',
    cclemail: '',
    ccldirecc: '',
    cclcalle: '',
    cclnumeex: '',
    cclnumein: '',
    cclcoloni: '',
    cclcp: '',
    ccllocali: '',
    cclmunici: '',
    cclestado: '',
    cclpais: '',
    cclrefere: '',
    ccluso: '',
    cclregfis: '',
    cclregtri: '',
    cclobserv: ''
  });

  useEffect(() => {
    if (clienteSeleccionado) {
      setFormData({
        cclrfc: clienteSeleccionado.cclrfc || '',
        cclnombre: clienteSeleccionado.cclnombre || '',
        ccltelefo: clienteSeleccionado.ccltelefo || '',
        cclemail: clienteSeleccionado.cclemail || '',
        ccldirecc: clienteSeleccionado.ccldirecc || '',
        cclcalle: clienteSeleccionado.cclcalle || '',
        cclnumeex: clienteSeleccionado.cclnumeex || '',
        cclnumein: clienteSeleccionado.cclnumein || '',
        cclcoloni: clienteSeleccionado.cclcoloni || '',
        cclcp: clienteSeleccionado.cclcp || '',
        ccllocali: clienteSeleccionado.ccllocali || '',
        cclmunici: clienteSeleccionado.cclmunici || '',
        cclestado: clienteSeleccionado.cclestado || '',
        cclpais: clienteSeleccionado.cclpais || '',
        cclrefere: clienteSeleccionado.cclrefere || '',
        ccluso: clienteSeleccionado.ccluso || '',
        cclregfis: clienteSeleccionado.cclregfis || '',
        cclregtri: clienteSeleccionado.cclregtri || '',
        cclobserv: clienteSeleccionado.cclobserv || ''
      });
      setModo('CONSULTA');
    }
  }, [clienteSeleccionado]);

  useEffect(() => {
    if (triggerAlta > 0) {
      handleAltaCliente();
    }
  }, [triggerAlta]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAltaCliente = () => {
    setFormData({
      cclrfc: '',
      cclnombre: '',
      ccltelefo: '',
      cclemail: '',
      ccldirecc: '',
      cclcalle: '',
      cclnumeex: '',
      cclnumein: '',
      cclcoloni: '',
      cclcp: '',
      ccllocali: '',
      cclmunici: '',
      cclestado: '',
      cclpais: '',
      cclrefere: '',
      ccluso: '',
      cclregfis: '',
      cclregtri: '',
      cclobserv: ''
    });
    setModo('ALTA');
    setError(null);
  };

  const handleEditar = () => {
    setModo('EDICION');
    setError(null);
  };

  const handleCancelar = () => {
    if (clienteSeleccionado) {
      setFormData({
        cclrfc: clienteSeleccionado.cclrfc || '',
        cclnombre: clienteSeleccionado.cclnombre || '',
        ccltelefo: clienteSeleccionado.ccltelefo || '',
        cclemail: clienteSeleccionado.cclemail || '',
        ccldirecc: clienteSeleccionado.ccldirecc || '',
        cclcalle: clienteSeleccionado.cclcalle || '',
        cclnumeex: clienteSeleccionado.cclnumeex || '',
        cclnumein: clienteSeleccionado.cclnumein || '',
        cclcoloni: clienteSeleccionado.cclcoloni || '',
        cclcp: clienteSeleccionado.cclcp || '',
        ccllocali: clienteSeleccionado.ccllocali || '',
        cclmunici: clienteSeleccionado.cclmunici || '',
        cclestado: clienteSeleccionado.cclestado || '',
        cclpais: clienteSeleccionado.cclpais || '',
        cclrefere: clienteSeleccionado.cclrefere || '',
        ccluso: clienteSeleccionado.ccluso || '',
        cclregfis: clienteSeleccionado.cclregfis || '',
        cclregtri: clienteSeleccionado.cclregtri || '',
        cclobserv: clienteSeleccionado.cclobserv || ''
      });
      setModo('CONSULTA');
    } else {
      handleLimpiar();
    }
    setError(null);
  };

  const handleLimpiar = () => {
    setFormData({
      cclrfc: '',
      cclnombre: '',
      ccltelefo: '',
      cclemail: '',
      ccldirecc: '',
      cclcalle: '',
      cclnumeex: '',
      cclnumein: '',
      cclcoloni: '',
      cclcp: '',
      ccllocali: '',
      cclmunici: '',
      cclestado: '',
      cclpais: '',
      cclrefere: '',
      ccluso: '',
      cclregfis: '',
      cclregtri: '',
      cclobserv: ''
    });
    setModo('CONSULTA');
    setError(null);
    if (onLimpiar) {
      onLimpiar();
    }
  };

  const handleGuardar = async () => {
    if (!formData.cclrfc.trim()) {
      setError('El RFC es obligatorio');
      return;
    }

    if (!formData.cclnombre.trim()) {
      setError('El nombre es obligatorio');
      return;
    }

    if (formData.cclrfc && formData.cclrfc.length < 12) {
      setError('El RFC debe tener al menos 12 caracteres');
      return;
    }

    if (formData.cclemail && !formData.cclemail.includes('@')) {
      setError('El correo electrónico no es válido');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (modo === 'ALTA') {
        await clientesAPI.create(formData);
        alert('✅ Cliente creado exitosamente');
      } else if (modo === 'EDICION') {
        await clientesAPI.update(formData.cclrfc, formData);
        alert('✅ Cliente actualizado exitosamente');
      }

      setModo('CONSULTA');
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al guardar cliente:', err);
      setError(err.response?.data?.message || 'Error al guardar el cliente');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async () => {
    if (!clienteSeleccionado) return;

    const confirmar = window.confirm(
      `¿Está seguro de eliminar el cliente ${formData.cclnombre}?`
    );

    if (!confirmar) return;

    setLoading(true);
    setError(null);

    try {
      await clientesAPI.delete(formData.cclrfc);
      alert('✅ Cliente eliminado exitosamente');
      handleLimpiar();
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al eliminar cliente:', err);
      setError(err.response?.data?.message || 'Error al eliminar el cliente');
    } finally {
      setLoading(false);
    }
  };

  const isReadOnly = modo === 'CONSULTA';
  const isEditing = modo === 'EDICION' || modo === 'ALTA';

  return (
    <div className="cliente-form-container">
      {(modo !== 'CONSULTA' || clienteSeleccionado) && (
        <div className="form-actions">
          {modo === 'CONSULTA' && clienteSeleccionado && (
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

      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}

      <form className="cliente-form" onSubmit={(e) => e.preventDefault()}>
        {/* Información básica */}
        <fieldset className="form-section">
          <legend>Información Básica</legend>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cclrfc">
                RFC <span className="required">*</span>
              </label>
              <input
                type="text"
                id="cclrfc"
                name="cclrfc"
                value={formData.cclrfc}
                onChange={handleChange}
                maxLength="20"
                disabled={isReadOnly || (modo === 'EDICION')}
                required
              />
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="cclnombre">
                Nombre <span className="required">*</span>
              </label>
              <input
                type="text"
                id="cclnombre"
                name="cclnombre"
                value={formData.cclnombre}
                onChange={handleChange}
                maxLength="100"
                disabled={isReadOnly}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="ccltelefo">Teléfono</label>
              <input
                type="tel"
                id="ccltelefo"
                name="ccltelefo"
                value={formData.ccltelefo}
                onChange={handleChange}
                maxLength="100"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="cclemail">Correo Electrónico</label>
              <input
                type="email"
                id="cclemail"
                name="cclemail"
                value={formData.cclemail}
                onChange={handleChange}
                maxLength="100"
                disabled={isReadOnly}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="ccluso">Uso CFDI</label>
              <input
                type="text"
                id="ccluso"
                name="ccluso"
                value={formData.ccluso}
                onChange={handleChange}
                maxLength="5"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cclregfis">Régimen Fiscal</label>
              <input
                type="text"
                id="cclregfis"
                name="cclregfis"
                value={formData.cclregfis}
                onChange={handleChange}
                maxLength="3"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cclregtri">Registro Tributario</label>
              <input
                type="text"
                id="cclregtri"
                name="cclregtri"
                value={formData.cclregtri}
                onChange={handleChange}
                maxLength="20"
                disabled={isReadOnly}
              />
            </div>
          </div>
        </fieldset>

        {/* Dirección */}
        <fieldset className="form-section">
          <legend>Dirección</legend>
          
          <div className="form-row-flex">
            <div className="form-group">
              <label htmlFor="cclcalle">Calle</label>
              <input
                type="text"
                id="cclcalle"
                name="cclcalle"
                value={formData.cclcalle}
                onChange={handleChange}
                maxLength="50"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cclnumeex">Número Exterior</label>
              <input
                type="text"
                id="cclnumeex"
                name="cclnumeex"
                value={formData.cclnumeex}
                onChange={handleChange}
                maxLength="30"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cclnumein">Número Interior</label>
              <input
                type="text"
                id="cclnumein"
                name="cclnumein"
                value={formData.cclnumein}
                onChange={handleChange}
                maxLength="30"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cclcoloni">Colonia</label>
              <input
                type="text"
                id="cclcoloni"
                name="cclcoloni"
                value={formData.cclcoloni}
                onChange={handleChange}
                maxLength="50"
                disabled={isReadOnly}
              />
            </div>
          </div>

          <div className="form-row-flex">
            <div className="form-group form-group-narrow">
              <label htmlFor="cclcp">Código Postal</label>
              <input
                type="text"
                id="cclcp"
                name="cclcp"
                value={formData.cclcp}
                onChange={handleChange}
                maxLength="10"
                disabled={isReadOnly}
                placeholder="5 dígitos"
              />
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="ccllocali">Localidad</label>
              <input
                type="text"
                id="ccllocali"
                name="ccllocali"
                value={formData.ccllocali}
                onChange={handleChange}
                maxLength="50"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cclmunici">Municipio</label>
              <input
                type="text"
                id="cclmunici"
                name="cclmunici"
                value={formData.cclmunici}
                onChange={handleChange}
                maxLength="50"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cclestado">Estado</label>
              <input
                type="text"
                id="cclestado"
                name="cclestado"
                value={formData.cclestado}
                onChange={handleChange}
                maxLength="30"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="cclpais">País</label>
              <input
                type="text"
                id="cclpais"
                name="cclpais"
                value={formData.cclpais}
                onChange={handleChange}
                maxLength="30"
                disabled={isReadOnly}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group form-group-full">
              <label htmlFor="cclrefere">Referencias</label>
              <input
                type="text"
                id="cclrefere"
                name="cclrefere"
                value={formData.cclrefere}
                onChange={handleChange}
                maxLength="100"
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
              <label htmlFor="cclobserv">Observaciones</label>
              <textarea
                id="cclobserv"
                name="cclobserv"
                value={formData.cclobserv}
                onChange={handleChange}
                maxLength="300"
                disabled={isReadOnly}
                rows="2"
              />
            </div>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
