import { useState, useEffect } from 'react';
import { empleadosAPI } from '../../api';
import '../../styles/catalogos/EmpleadoForm.css';

export default function EmpleadoForm({ 
  empleadoSeleccionado, 
  onGuardado, 
  onLimpiar,
  triggerAlta,
  triggerLimpiar 
}) {
  const [formData, setFormData] = useState({
    emconsecu: '',
    emalmacen: '',
    emnombre: '',
    emfeching: '',
    emfechter: '',
    emfechnac: '',
    emdirecci: '',
    emtelefon: '',
    ememail: '',
    empuesto: '',
    emrespons: '',
    emnomina: false,
    emformpag: '',
    emsueldo: '',
    empseudon: ''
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
    if (empleadoSeleccionado) {
      setFormData({
        emconsecu: empleadoSeleccionado.emconsecu || '',
        emalmacen: empleadoSeleccionado.emalmacen || '',
        emnombre: empleadoSeleccionado.emnombre || '',
        emfeching: empleadoSeleccionado.emfeching || '',
        emfechter: empleadoSeleccionado.emfechter || '',
        emfechnac: empleadoSeleccionado.emfechnac || '',
        emdirecci: empleadoSeleccionado.emdirecci || '',
        emtelefon: empleadoSeleccionado.emtelefon || '',
        ememail: empleadoSeleccionado.ememail || '',
        empuesto: empleadoSeleccionado.empuesto || '',
        emrespons: empleadoSeleccionado.emrespons || '',
        emnomina: empleadoSeleccionado.emnomina || false,
        emformpag: empleadoSeleccionado.emformpag || '',
        emsueldo: empleadoSeleccionado.emsueldo || '',
        empseudon: empleadoSeleccionado.empseudon || ''
      });
      setModo('EDICION');
      setError(null);
    }
  }, [empleadoSeleccionado]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleAlta = () => {
    setFormData({
      emconsecu: '',
      emalmacen: '',
      emnombre: '',
      emfeching: '',
      emfechter: '',
      emfechnac: '',
      emdirecci: '',
      emtelefon: '',
      ememail: '',
      empuesto: '',
      emrespons: '',
      emnomina: false,
      emformpag: '',
      emsueldo: '',
      empseudon: ''
    });
    setModo('ALTA');
    setError(null);
  };

  const handleLimpiar = () => {
    setFormData({
      emconsecu: '',
      emalmacen: '',
      emnombre: '',
      emfeching: '',
      emfechter: '',
      emfechnac: '',
      emdirecci: '',
      emtelefon: '',
      ememail: '',
      empuesto: '',
      emrespons: '',
      emnomina: false,
      emformpag: '',
      emsueldo: '',
      empseudon: ''
    });
    setModo('CONSULTA');
    setError(null);
    if (onLimpiar) {
      onLimpiar();
    }
  };

  const handleGuardar = async () => {
    if (!formData.emconsecu.trim()) {
      setError('El consecutivo es obligatorio');
      return;
    }

    if (!formData.emnombre.trim()) {
      setError('El nombre es obligatorio');
      return;
    }

    if (formData.ememail && !formData.ememail.includes('@')) {
      setError('El correo electrónico no es válido');
      return;
    }

    if (formData.emsueldo && parseFloat(formData.emsueldo) < 0) {
      setError('El sueldo no puede ser negativo');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (modo === 'ALTA') {
        await empleadosAPI.create(formData);
        alert('✅ Empleado creado exitosamente');
      } else if (modo === 'EDICION') {
        await empleadosAPI.update(formData.emconsecu, formData);
        alert('✅ Empleado actualizado exitosamente');
      }

      setModo('CONSULTA');
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al guardar empleado:', err);
      setError(err.response?.data?.message || 'Error al guardar el empleado');
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async () => {
    if (!empleadoSeleccionado) return;

    const confirmar = window.confirm(
      `¿Está seguro de eliminar el empleado ${formData.emnombre}?`
    );

    if (!confirmar) return;

    setLoading(true);
    setError(null);

    try {
      await empleadosAPI.delete(formData.emconsecu);
      alert('✅ Empleado eliminado exitosamente');
      handleLimpiar();
      if (onGuardado) {
        onGuardado();
      }
    } catch (err) {
      console.error('Error al eliminar empleado:', err);
      setError(err.response?.data?.message || 'Error al eliminar el empleado');
    } finally {
      setLoading(false);
    }
  };

  const handleEditar = () => {
    if (empleadoSeleccionado) {
      setModo('EDICION');
      setError(null);
    }
  };

  const isReadOnly = modo === 'CONSULTA';
  const isEditing = modo === 'EDICION';
  const isAlta = modo === 'ALTA';

  return (
    <div className="empleado-form-container">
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
            disabled={!empleadoSeleccionado}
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

      <form className="empleado-form" onSubmit={(e) => e.preventDefault()}>
        {/* Información Básica */}
        <fieldset className="form-section">
          <legend>Información Básica</legend>
          
          <div className="form-row-flex">
            <div className="form-group form-group-narrow">
              <label htmlFor="emconsecu">Consecutivo *</label>
              <input
                type="text"
                id="emconsecu"
                name="emconsecu"
                value={formData.emconsecu}
                onChange={handleChange}
                maxLength="7"
                disabled={isReadOnly || isEditing}
                required
              />
            </div>

            <div className="form-group form-group-narrow">
              <label htmlFor="emalmacen">Almacén</label>
              <input
                type="text"
                id="emalmacen"
                name="emalmacen"
                value={formData.emalmacen}
                onChange={handleChange}
                maxLength="1"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="emnombre">Nombre *</label>
              <input
                type="text"
                id="emnombre"
                name="emnombre"
                value={formData.emnombre}
                onChange={handleChange}
                maxLength="80"
                disabled={isReadOnly}
                required
              />
            </div>

            <div className="form-group form-group-narrow">
              <label htmlFor="empseudon">Pseudónimo</label>
              <input
                type="text"
                id="empseudon"
                name="empseudon"
                value={formData.empseudon}
                onChange={handleChange}
                maxLength="3"
                disabled={isReadOnly}
              />
            </div>
          </div>

          <div className="form-row-flex">
            <div className="form-group">
              <label htmlFor="empuesto">Puesto</label>
              <input
                type="text"
                id="empuesto"
                name="empuesto"
                value={formData.empuesto}
                onChange={handleChange}
                maxLength="50"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="emtelefon">Teléfono</label>
              <input
                type="text"
                id="emtelefon"
                name="emtelefon"
                value={formData.emtelefon}
                onChange={handleChange}
                maxLength="100"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="ememail">Email</label>
              <input
                type="email"
                id="ememail"
                name="ememail"
                value={formData.ememail}
                onChange={handleChange}
                maxLength="100"
                disabled={isReadOnly}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group form-group-full">
              <label htmlFor="emdirecci">Dirección</label>
              <input
                type="text"
                id="emdirecci"
                name="emdirecci"
                value={formData.emdirecci}
                onChange={handleChange}
                maxLength="200"
                disabled={isReadOnly}
              />
            </div>
          </div>
        </fieldset>

        {/* Fechas */}
        <fieldset className="form-section">
          <legend>Fechas</legend>
          
          <div className="form-row-flex">
            <div className="form-group">
              <label htmlFor="emfechnac">Fecha de Nacimiento</label>
              <input
                type="date"
                id="emfechnac"
                name="emfechnac"
                value={formData.emfechnac}
                onChange={handleChange}
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="emfeching">Fecha de Ingreso</label>
              <input
                type="date"
                id="emfeching"
                name="emfeching"
                value={formData.emfeching}
                onChange={handleChange}
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="emfechter">Fecha de Término</label>
              <input
                type="date"
                id="emfechter"
                name="emfechter"
                value={formData.emfechter}
                onChange={handleChange}
                disabled={isReadOnly}
              />
            </div>
          </div>
        </fieldset>

        {/* Información Laboral */}
        <fieldset className="form-section">
          <legend>Información Laboral</legend>
          
          <div className="form-row-flex">
            <div className="form-group form-group-narrow">
              <label htmlFor="emformpag">Forma de Pago</label>
              <input
                type="text"
                id="emformpag"
                name="emformpag"
                value={formData.emformpag}
                onChange={handleChange}
                maxLength="2"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group">
              <label htmlFor="emsueldo">Sueldo</label>
              <input
                type="number"
                id="emsueldo"
                name="emsueldo"
                value={formData.emsueldo}
                onChange={handleChange}
                step="0.01"
                min="0"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-group form-group-checkbox">
              <label htmlFor="emnomina">
                <input
                  type="checkbox"
                  id="emnomina"
                  name="emnomina"
                  checked={formData.emnomina}
                  onChange={handleChange}
                  disabled={isReadOnly}
                />
                En Nómina
              </label>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group form-group-full">
              <label htmlFor="emrespons">Responsabilidades</label>
              <textarea
                id="emrespons"
                name="emrespons"
                value={formData.emrespons}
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
