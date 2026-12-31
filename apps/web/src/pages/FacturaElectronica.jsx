import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { facturaElectronicaAPI } from '../api';
import '../styles/prenotas/prenotas.css';

const extractList = (source) => {
  const payload = source?.data ?? source;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const toInputDate = (date) => {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDateTime = (value) => {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const formatMoney = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
};

export default function FacturaElectronica() {
  const navigate = useNavigate();
  const [facturas, setFacturas] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('1');
  const [fechaInicio, setFechaInicio] = useState(toInputDate(new Date()));
  const [fechaFin, setFechaFin] = useState(toInputDate(new Date()));

  const selectedFactura = useMemo(
    () => facturas.find((item) => String(item.feconsecu) === String(selectedId)) || null,
    [facturas, selectedId]
  );

  const loadFacturas = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await facturaElectronicaAPI.filtrar({
        tipo: tipoFiltro,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
      });
      const list = extractList(data);
      setFacturas(list);
      setSelectedId((prev) => (list.some((r) => String(r.feconsecu) === String(prev)) ? prev : (list[0]?.feconsecu || '')));
    } catch (err) {
      const message = err?.response?.data?.detail || err?.message || 'No fue posible cargar facturas.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFacturas();
  }, []);

  const runAction = async (action) => {
    if (!selectedFactura?.feconsecu) {
      setError('Selecciona una factura en la grilla.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await action(selectedFactura.feconsecu);
      await loadFacturas();
    } catch (err) {
      const message = err?.response?.data?.detail || err?.message || 'No fue posible ejecutar la acción.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="prenotas-page">
      <header className="page-header">
        <div className="header-content centered-title">
          <h1 className="prenotas-title">🧾 Factura Electrónica</h1>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-back-header" onClick={() => navigate('/dashboard')}>🔙 Volver al Menú</button>
        </div>
      </header>

      <div className="prenota-form-container">
        <div className="form-row" style={{ display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap' }}>
          <div className="form-group">
            <label>Estado</label>
            <select value={tipoFiltro} onChange={(e) => setTipoFiltro(e.target.value)}>
              <option value="1">Todas</option>
              <option value="2">En Proceso</option>
              <option value="3">Timbradas</option>
              <option value="4">Canceladas</option>
            </select>
          </div>
          <div className="form-group">
            <label>Fecha inicio</label>
            <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Fecha fin</label>
            <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} />
          </div>
          <button type="button" className="btn btn-primary" onClick={loadFacturas} disabled={loading}>Filtrar</button>
          <button type="button" className="btn btn-secondary" onClick={() => runAction(facturaElectronicaAPI.verificarCerKey)} disabled={loading}>Verifica CER y KEY</button>
        </div>

        <div className="form-row" style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-success" onClick={() => runAction(facturaElectronicaAPI.timbrar)} disabled={loading}>Timbrar</button>
          <button type="button" className="btn btn-secondary" onClick={() => runAction(facturaElectronicaAPI.imprimir)} disabled={loading}>Imprimir</button>
          <button type="button" className="btn btn-secondary" onClick={() => runAction(facturaElectronicaAPI.enviarEmail)} disabled={loading}>Enviar por Email</button>
          <button type="button" className="btn btn-warning" onClick={() => runAction(facturaElectronicaAPI.cancelar)} disabled={loading}>Cancelar</button>
          <button type="button" className="btn btn-outline" onClick={() => runAction(facturaElectronicaAPI.borrarNoTimbrada)} disabled={loading}>Borrar no timbrada</button>
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}

        <div className="table-container" style={{ marginTop: 12 }}>
          <table className="prenotas-detail-table">
            <thead>
              <tr>
                <th>Folio</th>
                <th>Fecha</th>
                <th>Timbrado</th>
                <th>Cliente</th>
                <th>Importe</th>
                <th>UUID</th>
                <th>PDF</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              {facturas.length === 0 ? (
                <tr><td colSpan="8" className="no-results">No hay facturas para el filtro seleccionado.</td></tr>
              ) : (
                facturas.map((row) => (
                  <tr
                    key={row.feconsecu}
                    onClick={() => setSelectedId(row.feconsecu)}
                    style={{ cursor: 'pointer', background: String(selectedId) === String(row.feconsecu) ? '#eef6ff' : 'transparent' }}
                  >
                    <td>{row.fefolio || '-'}</td>
                    <td>{formatDateTime(row.fefecha)}</td>
                    <td>{row.fefechtim || '-'}</td>
                    <td>{row.fecliente || '-'}</td>
                    <td>${formatMoney(row.feimporte)}</td>
                    <td>{row.feuuid || '-'}</td>
                    <td>{row.fapdf ? '✔' : ''}</td>
                    <td>{row.faemail ? '✔' : ''}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="form-row" style={{ marginTop: 10 }}>
          <div className="form-group" style={{ width: '100%' }}>
            <label>Observaciones</label>
            <textarea value={selectedFactura?.feobserva || ''} readOnly rows={3} />
          </div>
          <div className="form-group" style={{ minWidth: 260 }}>
            <label>Cliente</label>
            <input type="text" value={selectedFactura?.fecliente || ''} readOnly />
          </div>
          <div className="form-group" style={{ minWidth: 280 }}>
            <label>Email</label>
            <input type="text" value={selectedFactura?.fecorrele || ''} readOnly />
          </div>
        </div>
      </div>
    </div>
  );
}
