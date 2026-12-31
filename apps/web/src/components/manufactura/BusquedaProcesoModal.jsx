import { useEffect, useState } from 'react';
import { manufacturaAPI, procesosAPI } from '../../api';
import '../../styles/compras/busquedaCompra.css';

const extractList = (source) => {
  const payload = source?.data ?? source;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const primerDiaMesesAtras = (mesesAtras = 2) => {
  const hoy = new Date();
  const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - mesesAtras, 1);
  return fecha.toISOString().slice(0, 10);
};

const hoyISO = () => new Date().toISOString().slice(0, 10);

export default function BusquedaProcesoModal({ isOpen, onClose, onResultados, almacenUsuario = 'A' }) {
  // ── 1. Estado ────────────────────────────────────────────────
  const [estado, setEstado] = useState('todas');

  // ── 2. Periodo de cierre ─────────────────────────────────────
  const [porFecha, setPorFecha] = useState(false);
  const [fechaIni, setFechaIni] = useState(primerDiaMesesAtras(2));
  const [fechaFin, setFechaFin] = useState(hoyISO());

  // ── 3. Proceso (escproce) ────────────────────────────────────
  const [catalogoProcesos, setCatalogoProcesos] = useState([]);
  const [procesoSel, setProcesoSel] = useState('');

  // ── 4. Tipo maestro ──────────────────────────────────────────
  const [chkMaestro, setChkMaestro] = useState(true);
  const [chkSubMaestro, setChkSubMaestro] = useState(true);
  const [chkDeTrabajo, setChkDeTrabajo] = useState(true);

  // ── 5. Almacenes ─────────────────────────────────────────────
  const [almacenesDisponibles, setAlmacenesDisponibles] = useState([]);
  const [almacenesSeleccionados, setAlmacenesSeleccionados] = useState({});
  const [almacenesFiltroManual, setAlmacenesFiltroManual] = useState(false);

  // ── General ──────────────────────────────────────────────────
  const [buscando, setBuscando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  // ── Cargar catálogo de procesos y almacenes al abrir ─────────
  useEffect(() => {
    if (!isOpen) return;

    const cargar = async () => {
      try {
        const [respProcesos, respAlmacenes] = await Promise.all([
          procesosAPI.getAll({ page_size: 500 }),
          manufacturaAPI.getAlmacenes(),
        ]);
        const listaProc = extractList(respProcesos);
        setCatalogoProcesos(listaProc);

        const listaAlm = extractList(respAlmacenes);
        setAlmacenesDisponibles(listaAlm);
        const checks = {};
        listaAlm.forEach((a) => {
          checks[a.pealmacen] = a.pealmacen === almacenUsuario;
        });
        setAlmacenesSeleccionados(checks);
      } catch {
        setCatalogoProcesos([]);
        setAlmacenesDisponibles([]);
      }
    };
    cargar();
  }, [isOpen, almacenUsuario]);

  // ── Reset al abrir ───────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    setEstado('todas');
    setPorFecha(false);
    setFechaIni(primerDiaMesesAtras(2));
    setFechaFin(hoyISO());
    setProcesoSel('');
    setChkMaestro(true);
    setChkSubMaestro(true);
    setChkDeTrabajo(true);
    setAlmacenesFiltroManual(false);
    setMensaje('');
  }, [isOpen]);

  const toggleAlmacen = (clave) => {
    setAlmacenesFiltroManual(true);
    setAlmacenesSeleccionados((prev) => ({ ...prev, [clave]: !prev[clave] }));
  };

  const ejecutarBusqueda = async () => {
    // Validar que al menos una casilla maestro esté activa
    if (!chkMaestro && !chkSubMaestro && !chkDeTrabajo) {
      setMensaje('Seleccione al menos un tipo de proceso (Maestro, Sub Maestro o De Trabajo).');
      return;
    }
    // Validar fechas si periodo activo
    if (porFecha) {
      if (!fechaIni || !fechaFin) {
        setMensaje('Ingrese Fecha Inicio y Fecha Fin del periodo.');
        return;
      }
      if (fechaFin < fechaIni) {
        setMensaje('La Fecha Fin debe ser mayor o igual a la Fecha Inicio.');
        return;
      }
    }

    setMensaje('');
    setBuscando(true);

    const almacenesActivos = Object.entries(almacenesSeleccionados)
      .filter(([, checked]) => checked)
      .map(([key]) => key);

    const payload = {
      estado,
      por_fecha: porFecha,
      fecha_ini: porFecha ? fechaIni : '',
      fecha_fin: porFecha ? fechaFin : '',
      proceso: procesoSel,
      maestro: chkMaestro,
      sub_maestro: chkSubMaestro,
      de_trabajo: chkDeTrabajo,
      almacenes: almacenesFiltroManual ? almacenesActivos : [],
    };

    try {
      const resp = await manufacturaAPI.busqueda(payload);
      const resultados = extractList(resp);

      if (resultados.length === 0) {
        setMensaje(
          almacenesFiltroManual
            ? 'No se encontraron procesos con los criterios seleccionados. Revise Estado y Almacenes.'
            : 'No se encontraron procesos con los criterios seleccionados.'
        );
        return;
      }
      onResultados(resultados);
    } catch {
      setMensaje('Error al realizar la búsqueda. Intente de nuevo.');
    } finally {
      setBuscando(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="busqueda-compra-backdrop">
      <div className="busqueda-compra-modal" role="dialog" aria-modal="true" aria-label="Búsqueda de Procesos">
        <div className="busqueda-compra-header">
          <h2>Búsqueda de Procesos de Manufactura</h2>
        </div>

        <div className="busqueda-compra-body">

          {/* ── 1. Estado ──────────────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Estado del Proceso</legend>
            <div className="busqueda-radio-group">
              <label>
                <input type="radio" name="estado" value="todas" checked={estado === 'todas'} onChange={() => setEstado('todas')} />
                {' '}Todo
              </label>
              <label>
                <input type="radio" name="estado" value="proceso" checked={estado === 'proceso'} onChange={() => setEstado('proceso')} />
                {' '}En Proceso
              </label>
              <label>
                <input type="radio" name="estado" value="cerrada" checked={estado === 'cerrada'} onChange={() => setEstado('cerrada')} />
                {' '}Cerrada
              </label>
            </div>
          </fieldset>

          {/* ── 2. Periodo de cierre ───────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Periodo de Cierre</legend>
            <label className="busqueda-check-label">
              <input type="checkbox" checked={porFecha} onChange={(e) => setPorFecha(e.target.checked)} />
              {' '}Por rango de fecha de cierre
            </label>
            {porFecha && (
              <div className="busqueda-fechas">
                <label>
                  Inicio{' '}
                  <input
                    type="date"
                    value={fechaIni}
                    onChange={(e) => setFechaIni(e.target.value)}
                  />
                </label>
                <label>
                  Fin{' '}
                  <input
                    type="date"
                    value={fechaFin}
                    min={fechaIni}
                    onChange={(e) => setFechaFin(e.target.value)}
                  />
                </label>
              </div>
            )}
          </fieldset>

          {/* ── 3. Proceso de Manufactura (escproce) ──────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Proceso de Manufactura</legend>
            <select
              className="busqueda-select"
              value={procesoSel}
              onChange={(e) => setProcesoSel(e.target.value)}
            >
              <option value="">— Todos los procesos —</option>
              {catalogoProcesos.map((p) => (
                <option key={p.cprclave} value={p.cprclave}>
                  {p.cprclave} - {p.cprdescri}
                </option>
              ))}
            </select>
          </fieldset>

          {/* ── 4. Tipo maestro ────────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Tipo de Proceso</legend>
              <div className="busqueda-almacenes-grid">
              <label className="busqueda-check-label">
                <input type="checkbox" checked={chkMaestro} onChange={(e) => setChkMaestro(e.target.checked)} />
                {' '}Maestro
              </label>
              <label className="busqueda-check-label">
                <input type="checkbox" checked={chkSubMaestro} onChange={(e) => setChkSubMaestro(e.target.checked)} />
                {' '}Sub Maestro
              </label>
              <label className="busqueda-check-label">
                <input type="checkbox" checked={chkDeTrabajo} onChange={(e) => setChkDeTrabajo(e.target.checked)} />
                {' '}De Trabajo
              </label>
            </div>
          </fieldset>

          {/* ── 5. Almacenes ───────────────────────────────────── */}
          {almacenesDisponibles.length > 0 && (
            <fieldset className="busqueda-fieldset">
              <legend>Almacenes</legend>
              <div className="busqueda-almacenes-grid">
                {almacenesDisponibles.map((a) => (
                  <label key={a.pealmacen} className="busqueda-check-label">
                    <input
                      type="checkbox"
                      checked={!!almacenesSeleccionados[a.pealmacen]}
                      onChange={() => toggleAlmacen(a.pealmacen)}
                    />
                    {' '}Almacén {a.pealmacen}
                    {a.pealmacen === almacenUsuario ? ' (tu almacén)' : ''}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

        </div>

        {/* ── Mensaje de error / sin resultados ─────────────── */}
        {mensaje && <p className="busqueda-compra-mensaje">{mensaje}</p>}

        {/* ── Acciones ──────────────────────────────────────── */}
        <div className="busqueda-compra-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={buscando}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" onClick={ejecutarBusqueda} disabled={buscando}>
            {buscando ? 'Buscando...' : 'Buscar'}
          </button>
        </div>
      </div>
    </div>
  );
}
