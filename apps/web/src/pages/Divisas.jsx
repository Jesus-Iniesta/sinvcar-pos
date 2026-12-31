import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { divisasAPI, preciosDivisaAPI } from '../api';
import '../styles/ventas/divisas.css';

export default function Divisas() {
  const navigate = useNavigate();

  // --- Master state ---
  const [divisas, setDivisas] = useState([]);
  const [divisaSeleccionada, setDivisaSeleccionada] = useState(null);
  const [modoDivisa, setModoDivisa] = useState('CONSULTA'); // CONSULTA | ALTA | EDICION
  const [formDivisa, setFormDivisa] = useState({
    diconsecu: '',
    diestado: false,
    difecha: '',
    didolar: '',
    diobserva: '',
  });

  // --- Detail state ---
  const [precios, setPrecios] = useState([]);
  const [preciosFiltrados, setPreciosFiltrados] = useState([]);
  const [busquedaDetalle, setBusquedaDetalle] = useState('');

  // --- General ---
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ===== Cargar divisas =====
  const cargarDivisas = useCallback(async () => {
    try {
      setLoading(true);
      const data = await divisasAPI.getAll();
      setDivisas(data);
    } catch (err) {
      setError('Error al cargar divisas');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDivisas();
  }, [cargarDivisas]);

  // ===== Cargar detalle cuando se selecciona divisa =====
  const cargarPrecios = useCallback(async (diconsecu) => {
    try {
      const data = await preciosDivisaAPI.getByDivisa(diconsecu);
      setPrecios(data);
      setPreciosFiltrados(data);
      setBusquedaDetalle('');
    } catch (err) {
      console.error('Error al cargar precios:', err);
      setPrecios([]);
      setPreciosFiltrados([]);
    }
  }, []);

  // ===== Seleccionar divisa (master) =====
  const handleSelectDivisa = (divisa) => {
    setDivisaSeleccionada(divisa);
    setFormDivisa({
      diconsecu: divisa.diconsecu || '',
      diestado: divisa.diestado || false,
      difecha: divisa.difecha ? divisa.difecha.slice(0, 16) : '',
      didolar: divisa.didolar || '',
      diobserva: divisa.diobserva || '',
    });
    setModoDivisa('CONSULTA');
    setError(null);
    cargarPrecios(divisa.diconsecu);
  };

  // ===== Form handlers =====
  const handleChangeDivisa = (e) => {
    const { name, value, type, checked } = e.target;
    setFormDivisa(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleAlta = () => {
    setDivisaSeleccionada(null);
    setFormDivisa({ diconsecu: '', diestado: true, difecha: '', didolar: '', diobserva: '' });
    setModoDivisa('ALTA');
    setPrecios([]);
    setPreciosFiltrados([]);
    setError(null);
  };

  const handleEditar = () => {
    setModoDivisa('EDICION');
    setError(null);
  };

  const handleCancelar = () => {
    if (divisaSeleccionada) {
      handleSelectDivisa(divisaSeleccionada);
    } else {
      setFormDivisa({ diconsecu: '', diestado: false, difecha: '', didolar: '', diobserva: '' });
      setModoDivisa('CONSULTA');
    }
    setError(null);
  };

  const handleLimpiar = () => {
    setDivisaSeleccionada(null);
    setFormDivisa({ diconsecu: '', diestado: false, difecha: '', didolar: '', diobserva: '' });
    setModoDivisa('CONSULTA');
    setPrecios([]);
    setPreciosFiltrados([]);
    setError(null);
  };

  const handleGuardar = async () => {
    if (!formDivisa.diconsecu) {
      setError('El consecutivo es obligatorio');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const payload = {
        diconsecu: parseInt(formDivisa.diconsecu),
        diestado: formDivisa.diestado,
        difecha: formDivisa.difecha || null,
        didolar: formDivisa.didolar ? parseFloat(formDivisa.didolar) : null,
        diobserva: formDivisa.diobserva || '',
      };

      if (modoDivisa === 'ALTA') {
        const nueva = await divisasAPI.create(payload);
        setDivisaSeleccionada(nueva);
        setModoDivisa('CONSULTA');
      } else {
        const actualizada = await divisasAPI.update(divisaSeleccionada.diconsecu, payload);
        setDivisaSeleccionada(actualizada);
        setModoDivisa('CONSULTA');
      }
      await cargarDivisas();
    } catch (err) {
      const detail = err.response?.data;
      if (detail && typeof detail === 'object') {
        const msgs = Object.values(detail).flat().join(', ');
        setError(msgs);
      } else {
        setError('Error al guardar divisa');
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async () => {
    if (!divisaSeleccionada) return;
    if (!window.confirm(`¿Eliminar divisa ${divisaSeleccionada.diconsecu}?`)) return;

    try {
      setLoading(true);
      await divisasAPI.delete(divisaSeleccionada.diconsecu);
      handleLimpiar();
      await cargarDivisas();
    } catch (err) {
      setError('Error al eliminar divisa');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ===== Filtro detalle =====
  useEffect(() => {
    if (!busquedaDetalle.trim()) {
      setPreciosFiltrados(precios);
    } else {
      const term = busquedaDetalle.toLowerCase();
      setPreciosFiltrados(
        precios.filter(p => (p.prarticul || '').toLowerCase().includes(term))
      );
    }
  }, [busquedaDetalle, precios]);

  const isEditable = modoDivisa === 'ALTA' || modoDivisa === 'EDICION';

  const formatMoney = (val) => {
    if (val == null || val === '') return '';
    return parseFloat(val).toFixed(2);
  };

  return (
    <div className="divisas-page">
      {/* Header */}
      <header className="page-header">
        <div className="header-content">
          <h1>💱 Divisas</h1>
        </div>
        <div className="header-actions">
          <button className="btn btn-alta" onClick={handleAlta}>➕ Alta</button>
          <button className="btn btn-limpiar" onClick={handleLimpiar}>🧹 Limpiar</button>
          <button className="btn btn-back-header" onClick={() => navigate('/')}>🔙 Volver</button>
        </div>
      </header>

      {error && <div className="divisas-error">{error}</div>}

      <div className="page-content">
        {/* ==== MASTER: Divisas ==== */}
        <div className="divisas-master">
          <h2>📋 Divisas (estdivisa)</h2>

          {/* Formulario maestro */}
          <div className="divisas-master-form">
            <div className="form-group">
              <label>Consecutivo</label>
              <input
                type="number"
                name="diconsecu"
                value={formDivisa.diconsecu}
                onChange={handleChangeDivisa}
                disabled={!isEditable || modoDivisa === 'EDICION'}
              />
            </div>
            <div className="form-group">
              <label>Estado</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  name="diestado"
                  checked={formDivisa.diestado}
                  onChange={handleChangeDivisa}
                  disabled={!isEditable}
                  style={{ width: 'auto' }}
                />
                {formDivisa.diestado
                  ? <span className="estado-badge activa">Activa</span>
                  : <span className="estado-badge inactiva">Inactiva</span>
                }
              </label>
            </div>
            <div className="form-group">
              <label>Fecha</label>
              <input
                type="datetime-local"
                name="difecha"
                value={formDivisa.difecha}
                onChange={handleChangeDivisa}
                disabled={!isEditable}
              />
            </div>
            <div className="form-group">
              <label>Dólar</label>
              <input
                type="number"
                step="0.01"
                name="didolar"
                value={formDivisa.didolar}
                onChange={handleChangeDivisa}
                disabled={!isEditable}
              />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Observaciones</label>
              <input
                type="text"
                name="diobserva"
                value={formDivisa.diobserva}
                onChange={handleChangeDivisa}
                disabled={!isEditable}
              />
            </div>
          </div>

          {/* Acciones del formulario */}
          <div className="divisas-master-actions">
            {modoDivisa === 'CONSULTA' && divisaSeleccionada && (
              <>
                <button className="btn btn-editar" onClick={handleEditar}>✏️ Editar</button>
                <button className="btn btn-eliminar" onClick={handleEliminar} disabled={loading}>🗑️ Eliminar</button>
              </>
            )}
            {isEditable && (
              <>
                <button className="btn btn-guardar" onClick={handleGuardar} disabled={loading}>
                  {loading ? '⏳ Guardando...' : '💾 Guardar'}
                </button>
                <button className="btn btn-cancelar" onClick={handleCancelar} disabled={loading}>❌ Cancelar</button>
              </>
            )}
          </div>

          {/* Lista de divisas */}
          <div className="divisas-lista">
            {loading && !divisas.length ? (
              <div className="divisas-loading">Cargando divisas...</div>
            ) : (
              <table className="divisas-tabla">
                <thead>
                  <tr>
                    <th>Consecutivo</th>
                    <th>Estado</th>
                    <th>Dólar</th>
                    <th>Observaciones</th>
                  </tr>
                </thead>
                <tbody>
                  {divisas.map(d => (
                    <tr
                      key={d.diconsecu}
                      className={divisaSeleccionada?.diconsecu === d.diconsecu ? 'selected' : ''}
                      onClick={() => handleSelectDivisa(d)}
                    >
                      <td>{d.diconsecu}</td>
                      <td>
                        <span className={`estado-badge ${d.diestado ? 'activa' : 'inactiva'}`}>
                          {d.diestado ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td>{formatMoney(d.didolar)}</td>
                      <td>{d.diobserva || ''}</td>
                    </tr>
                  ))}
                  {!divisas.length && (
                    <tr><td colSpan="4" className="divisas-empty">No hay divisas registradas</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ==== DETALLE: Precios ==== */}
        <div className="divisas-detalle">
          <h2>📊 Precios por Artículo (esdprecio)</h2>

          {divisaSeleccionada ? (
            <>
              <div className="detalle-info">
                <span>Divisa: <strong>{divisaSeleccionada.diconsecu}</strong></span>
                <span>Dólar: <strong>${formatMoney(divisaSeleccionada.didolar)}</strong></span>
              </div>
              <div className="detalle-buscar">
                <input
                  type="text"
                  placeholder="🔍 Buscar artículo..."
                  value={busquedaDetalle}
                  onChange={(e) => setBusquedaDetalle(e.target.value)}
                />
                <span className="detalle-count">
                  {preciosFiltrados.length} de {precios.length} artículos
                </span>
              </div>
              <div className="precios-tabla-container">
                <table className="precios-tabla">
                  <thead>
                    <tr>
                      <th>Artículo</th>
                      <th>Dólar</th>
                      <th>Dólar Ant.</th>
                      <th>Pre 1</th>
                      <th>Pre 2</th>
                      <th>Pre 3</th>
                      <th>Pre 4</th>
                      <th>Pre 5</th>
                      <th>Pre 6</th>
                      <th>Pre 7</th>
                      <th>Pre 8</th>
                      <th>Pre 9</th>
                      <th>Pre 10</th>
                      <th>Ant 1</th>
                      <th>Ant 2</th>
                      <th>Ant 3</th>
                      <th>Ant 4</th>
                      <th>Ant 5</th>
                      <th>Ant 6</th>
                      <th>Ant 7</th>
                      <th>Ant 8</th>
                      <th>Ant 9</th>
                      <th>Ant 10</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preciosFiltrados.map((p) => (
                      <tr key={p.id}>
                        <td>{p.prarticul}</td>
                        <td>{formatMoney(p.prdolar)}</td>
                        <td>{formatMoney(p.prdolant)}</td>
                        <td>{formatMoney(p.prpre1)}</td>
                        <td>{formatMoney(p.prpre2)}</td>
                        <td>{formatMoney(p.prpre3)}</td>
                        <td>{formatMoney(p.prpre4)}</td>
                        <td>{formatMoney(p.prpre5)}</td>
                        <td>{formatMoney(p.prpre6)}</td>
                        <td>{formatMoney(p.prpre7)}</td>
                        <td>{formatMoney(p.prpre8)}</td>
                        <td>{formatMoney(p.prpre9)}</td>
                        <td>{formatMoney(p.prpre10)}</td>
                        <td>{formatMoney(p.pranpre1)}</td>
                        <td>{formatMoney(p.pranpre2)}</td>
                        <td>{formatMoney(p.pranpre3)}</td>
                        <td>{formatMoney(p.pranpre4)}</td>
                        <td>{formatMoney(p.pranpre5)}</td>
                        <td>{formatMoney(p.pranpre6)}</td>
                        <td>{formatMoney(p.pranpre7)}</td>
                        <td>{formatMoney(p.pranpre8)}</td>
                        <td>{formatMoney(p.pranpre9)}</td>
                        <td>{formatMoney(p.pranpre10)}</td>
                      </tr>
                    ))}
                    {!preciosFiltrados.length && (
                      <tr><td colSpan="23" className="divisas-empty">No hay precios para esta divisa</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="divisas-empty">
              Seleccione una divisa para ver sus precios
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
