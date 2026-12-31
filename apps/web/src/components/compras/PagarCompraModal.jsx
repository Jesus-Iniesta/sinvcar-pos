import { useEffect, useRef, useState } from 'react';
import { cajaCompraAPI, formasPagoFacturaAPI } from '../../api';
import '../../styles/compras/pagarCompra.css';

const formatMoney = (v) => Number(v || 0).toFixed(2);

const formatFecha = (val) => {
  if (!val) return '-';
  const str = String(val).trim();
  const parts = str.slice(0, 10).split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const formatFechaHora = (val) => {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  const fecha = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  const hora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${fecha} ${hora}`;
};

const hoyISO = () => new Date().toISOString().slice(0, 10);

const extractList = (source) => {
  const d = source?.data ?? source;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.results)) return d.results;
  return [];
};

const MAX_DELETE_MINUTES = 10;

export default function PagarCompraModal({
  isOpen,
  compra,
  proveedorNombre,
  almacenGlobal,
  totalCompraDisplay,
  saldoCompraDisplay,
  onClose,
  onSaldoUpdated,
}) {
  const [pagos, setPagos] = useState([]);
  const [formasPago, setFormasPago] = useState([]);
  const [monto, setMonto] = useState('');
  const [formaPag, setFormaPag] = useState('');
  const [referencia, setReferencia] = useState('');
  const [esCaja, setEsCaja] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const montoRef = useRef(null);

  const coconsecu = compra?.coconsecu || '';
  const parseMoney = (v) => Number(String(v || 0).replace(/,/g, ''));
  const totalCompra = parseMoney(totalCompraDisplay) || parseMoney(compra?.coimporte);
  const saldo = parseMoney(saldoCompraDisplay) || parseMoney((compra?.cosaldo ?? compra?.coimporte));
  const fechaCompra = compra?.cofechcom || '';

  useEffect(() => {
    if (!isOpen) return;
    setMonto('');
    setFormaPag('');
    setReferencia('');
    setEsCaja(true);
    setError('');
    cargarDatos();
    setTimeout(() => montoRef.current?.focus(), 100);
  }, [isOpen, coconsecu]);

  const cargarDatos = async () => {
    if (!coconsecu) return;
    setLoading(true);
    try {
      const [pagosRes, formasRes] = await Promise.allSettled([
        cajaCompraAPI.getByCompra(coconsecu),
        formasPagoFacturaAPI.getAll(),
      ]);
      if (pagosRes.status === 'fulfilled') {
        setPagos(extractList(pagosRes.value));
      } else {
        console.error('Error cargando pagos:', pagosRes.reason);
        setPagos([]);
      }
      if (formasRes.status === 'fulfilled') {
        setFormasPago(extractList(formasRes.value));
      } else {
        console.error('Error cargando formas de pago:', formasRes.reason);
      }
    } catch (err) {
      console.error('Error cargando datos de pago:', err);
      setError('No fue posible cargar los datos de pago.');
    } finally {
      setLoading(false);
    }
  };

  const totalPagado = pagos.reduce((acc, p) => acc + Number(p.chmonto || 0), 0);
  const saldoCalculado = Math.max(totalCompra - totalPagado, 0);

  const handlePagar = async () => {
    const montoNum = Number(monto);
    if (!montoNum || montoNum <= 0) {
      setError('El monto debe ser mayor a 0.');
      return;
    }
    if (montoNum > saldoCalculado + 0.005) {
      setError(`El monto ($${formatMoney(montoNum)}) excede el saldo ($${formatMoney(saldoCalculado)}).`);
      return;
    }
    if (!formaPag) {
      setError('Seleccione una forma de pago.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await cajaCompraAPI.create({
        chconsven: coconsecu,
        chalmacen: almacenGlobal || 'A',
        chmonto: Number(montoNum).toFixed(2),
        chfecha: hoyISO(),
        chnumero: referencia.trim(),
        chformpag: formaPag,
        choperaci: 'COMPRA',
        chescritu: false,
        chmontcaj: esCaja,
      });

      const pagosRes = await cajaCompraAPI.getByCompra(coconsecu);
      setPagos(extractList(pagosRes));
      setMonto('');
      setFormaPag('');
      setReferencia('');
      setError('');
      onSaldoUpdated && onSaldoUpdated();
      setTimeout(() => montoRef.current?.focus(), 60);
    } catch (err) {
      console.error('Error registrando pago:', err);
      const data = err?.response?.data;
      const msg = data?.chmonto?.[0] || data?.detail || data?.message || 'No fue posible registrar el pago.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleEliminar = async (pago) => {
    const now = new Date();
    const reg = new Date(pago.chfechreg);
    const diffMin = (now - reg) / 60000;
    if (diffMin > MAX_DELETE_MINUTES) {
      setError(`Solo se puede eliminar un pago dentro de los primeros ${MAX_DELETE_MINUTES} minutos.`);
      return;
    }

    setLoading(true);
    setError('');
    try {
      await cajaCompraAPI.delete(pago.chconsecu, pago.chalmacen);
      const pagosRes = await cajaCompraAPI.getByCompra(coconsecu);
      setPagos(extractList(pagosRes));
      onSaldoUpdated && onSaldoUpdated();
    } catch (err) {
      console.error('Error eliminando pago:', err);
      const msg = err?.response?.data?.detail || 'No fue posible eliminar el pago.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const canDelete = (pago) => {
    const now = new Date();
    const reg = new Date(pago.chfechreg);
    return (now - reg) / 60000 <= MAX_DELETE_MINUTES;
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape' && !loading) {
      e.preventDefault();
      onClose();
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading]);

  if (!isOpen) return null;

  return (
    <div className="compras-tareas-modal-overlay">
      <div className="compras-tareas-modal-panel pagar-compra-modal-panel" role="dialog" aria-modal="true" aria-label="Pagar Compra">
        <div className="compras-tareas-modal-header">
          <strong>Pagar Compra</strong>
          {coconsecu && <span className="pagar-compra-consecutivo">Consecutivo: {coconsecu}</span>}
        </div>

        {/* Info de la compra */}
        <div className="pagar-compra-info">
          <div className="pagar-info-item">
            <span className="pagar-info-label">Proveedor</span>
            <span className="pagar-info-value">{proveedorNombre || compra?.coprovedo || '-'}</span>
          </div>
          <div className="pagar-info-item">
            <span className="pagar-info-label">Total Compra</span>
            <span className="pagar-info-value pagar-info-total">${formatMoney(totalCompra)}</span>
          </div>
          <div className="pagar-info-item">
            <span className="pagar-info-label">Saldo</span>
            <span className={`pagar-info-value pagar-info-saldo ${saldoCalculado <= 0 ? 'saldo-cero' : ''}`}>
              ${formatMoney(saldoCalculado)}
            </span>
          </div>
          <div className="pagar-info-item">
            <span className="pagar-info-label">Fecha Compra</span>
            <span className="pagar-info-value">{formatFecha(fechaCompra)}</span>
          </div>
        </div>

        {/* Grid de pagos */}
        <div className="pagar-compra-grid-wrap">
          <table className="pagar-compra-grid-table">
            <thead>
              <tr>
                <th>🗑️</th>
                <th>Fecha Reg.</th>
                <th>Fecha</th>
                <th>Monto</th>
                <th>Forma Pago</th>
                <th>Tipo</th>
                <th>Referencia</th>
              </tr>
            </thead>
            <tbody>
              {pagos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="pagar-grid-empty">
                    No hay pagos registrados para esta compra.
                  </td>
                </tr>
              ) : (
                pagos.map((pago) => (
                  <tr key={pago.chconsecu}>
                    <td>
                      <button
                        type="button"
                        className="btn-icon-delete pagar-btn-delete"
                        onClick={() => handleEliminar(pago)}
                        disabled={loading || !canDelete(pago)}
                        title={canDelete(pago) ? 'Eliminar pago' : 'Tiempo de eliminación excedido'}
                        aria-label="Eliminar pago"
                      >
                        🗑️
                      </button>
                    </td>
                    <td>{formatFechaHora(pago.chfechreg)}</td>
                    <td>{formatFecha(pago.chfecha)}</td>
                    <td>${formatMoney(pago.chmonto)}</td>
                    <td>{formasPago.find((fp) => fp.cfpclave === pago.chformpag)?.cfpdescri || pago.chformpag || '-'}</td>
                    <td>{pago.chmontcaj ? 'POR CAJA' : 'POR ADMINISTRACIÓN'}</td>
                    <td>{pago.chnumero || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Inputs de pago */}
        <div className="pagar-compra-input-row">
          <div className="pagar-field pagar-field-toggle">
            <label>Tipo</label>
            <div className="pagar-toggle-group">
              <button
                type="button"
                className={`pagar-toggle-btn ${esCaja ? 'active' : ''}`}
                onClick={() => setEsCaja(true)}
                disabled={loading}
              >
                Corte de Caja
              </button>
              <button
                type="button"
                className={`pagar-toggle-btn ${!esCaja ? 'active' : ''}`}
                onClick={() => setEsCaja(false)}
                disabled={loading}
              >
                Administrativo
              </button>
            </div>
          </div>
          <div className="pagar-field">
            <label htmlFor="pagar-monto">Monto</label>
            <input
              id="pagar-monto"
              type="number"
              step="0.01"
              min="0"
              ref={montoRef}
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handlePagar();
                }
              }}
              disabled={loading}
            />
          </div>
          <div className="pagar-field">
            <label htmlFor="pagar-forma">Forma de Pago</label>
            <select
              id="pagar-forma"
              value={formaPag}
              onChange={(e) => setFormaPag(e.target.value)}
              disabled={loading}
            >
              <option value="">Selecciona...</option>
              {formasPago.map((fp) => (
                <option key={fp.cfpclave} value={fp.cfpclave}>
                  {fp.cfpclave} - {fp.cfpdescri}
                </option>
              ))}
            </select>
          </div>
          <div className="pagar-field">
            <label htmlFor="pagar-ref">Referencia</label>
            <input
              id="pagar-ref"
              type="text"
              maxLength={50}
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              disabled={loading}
            />
          </div>
        </div>

        {error && <p className="compras-tareas-modal-error">⚠️ {error}</p>}

        <div className="pagar-compra-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            disabled={loading}
          >
            Salir
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handlePagar}
            disabled={loading || saldoCalculado <= 0}
          >
            Pagar
          </button>
        </div>
      </div>
    </div>
  );
}
