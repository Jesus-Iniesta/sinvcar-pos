import { useEffect, useMemo, useRef, useState } from 'react';
import { articulosAPI, comprasAPI, proveedoresAPI } from '../../api';
import '../../styles/compras/busquedaCompra.css';

const extractList = (source) => {
  const payload = source?.data ?? source;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const normalizeText = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/ñ/g, 'n')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/**
 * Devuelve fecha ISO (YYYY-MM-DD) del primer día del mes
 * correspondiente a `mesesAtras` meses antes del mes actual.
 */
const primerDiaMesesAtras = (mesesAtras = 2) => {
  const hoy = new Date();
  const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - mesesAtras, 1);
  return fecha.toISOString().slice(0, 10);
};

const hoyISO = () => new Date().toISOString().slice(0, 10);

export default function BusquedaCompraModal({ isOpen, onClose, onResultados, almacenGlobal = 'A' }) {
  // ── Condición 1: Estado ──────────────────────────────────────────
  const [estado, setEstado] = useState('proceso'); // 'proceso' | 'cerradas'

  // ── Condición 2: Rango de fechas ────────────────────────────────
  const [porFecha, setPorFecha] = useState(false);
  const [fechaDel, setFechaDel] = useState(primerDiaMesesAtras(2));
  const [fechaAl, setFechaAl] = useState(hoyISO());

  // ── Condición 3: Con saldo ──────────────────────────────────────
  const [conSaldo, setConSaldo] = useState(false);

  // ── Condición 4: Proveedor ──────────────────────────────────────
  const [porProveedor, setPorProveedor] = useState(false);
  const [proveedorBusqueda, setProveedorBusqueda] = useState('');
  const [proveedorSeleccionado, setProveedorSeleccionado] = useState(null);
  const [proveedores, setProveedores] = useState([]);
  const [mostrarProveedores, setMostrarProveedores] = useState(false);
  const [proveedorIndex, setProveedorIndex] = useState(-1);
  const [loadingProveedores, setLoadingProveedores] = useState(false);

  // ── Condición 5: Artículo ──────────────────────────────────────
  const [porArticulo, setPorArticulo] = useState(false);
  const [articuloBusqueda, setArticuloBusqueda] = useState('');
  const [articuloSeleccionado, setArticuloSeleccionado] = useState(null);
  const [articulos, setArticulos] = useState([]);
  const [mostrarArticulos, setMostrarArticulos] = useState(false);
  const [articuloIndex, setArticuloIndex] = useState(-1);
  const [loadingArticulos, setLoadingArticulos] = useState(false);

  // ── Condición 6: Almacenes ─────────────────────────────────────
  const [almacenesDisponibles, setAlmacenesDisponibles] = useState([]);
  const [almacenesSeleccionados, setAlmacenesSeleccionados] = useState({});

  // ── Condición 7: Tipo de Documento ─────────────────────────────
  const [tipodoc, setTipodoc] = useState('C'); // 'C' | 'T' | 'M' | 'I'

  // ── General ────────────────────────────────────────────────────
  const [buscando, setBuscando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const proveedorInputRef = useRef(null);
  const articuloInputRef = useRef(null);

  // ── Cargar almacenes al abrir ──────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const cargarAlmacenes = async () => {
      try {
        const resp = await comprasAPI.getAlmacenes();
        const lista = extractList(resp);
        setAlmacenesDisponibles(lista);
        const checks = {};
        lista.forEach((a) => { checks[a.pealmacen] = (a.pealmacen === almacenGlobal); });
        setAlmacenesSeleccionados(checks);
      } catch {
        setAlmacenesDisponibles([]);
      }
    };
    cargarAlmacenes();
  }, [isOpen]);

  // ── Reset al abrir ────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    setEstado('proceso');
    setPorFecha(false);
    setFechaDel(primerDiaMesesAtras(2));
    setFechaAl(hoyISO());
    setConSaldo(false);
    setPorProveedor(false);
    setProveedorBusqueda('');
    setProveedorSeleccionado(null);
    setPorArticulo(false);
    setArticuloBusqueda('');
    setArticuloSeleccionado(null);
    setTipodoc('C');
    setMensaje('');
  }, [isOpen]);

  // ── Búsqueda remota de proveedores (debounce) ────────────────
  useEffect(() => {
    if (!porProveedor || !mostrarProveedores) return;
    const term = proveedorBusqueda.trim();
    if (!term) { setProveedores([]); return; }

    const tid = setTimeout(async () => {
      setLoadingProveedores(true);
      try {
        const resp = await proveedoresAPI.getAll({ search: term, page: 1 });
        setProveedores(extractList(resp));
      } catch {
        setProveedores([]);
      } finally {
        setLoadingProveedores(false);
      }
    }, 250);

    return () => clearTimeout(tid);
  }, [proveedorBusqueda, porProveedor, mostrarProveedores]);

  // ── Búsqueda remota de artículos (debounce) ──────────────────
  useEffect(() => {
    if (!porArticulo || !mostrarArticulos) return;
    const term = articuloBusqueda.trim();
    if (!term) { setArticulos([]); return; }

    const tid = setTimeout(async () => {
      setLoadingArticulos(true);
      try {
        const resp = await articulosAPI.getAll({ search: term, page: 1 });
        setArticulos(extractList(resp));
      } catch {
        setArticulos([]);
      } finally {
        setLoadingArticulos(false);
      }
    }, 250);

    return () => clearTimeout(tid);
  }, [articuloBusqueda, porArticulo, mostrarArticulos]);

  // ── Proveedores filtrados ────────────────────────────────────
  const proveedoresFiltrados = useMemo(() => {
    const term = normalizeText(proveedorBusqueda.trim());
    if (!term) return proveedores;
    return proveedores.filter((p) =>
      normalizeText(`${p.cprclave} ${p.cprnombre} ${p.cprrfc || ''}`).includes(term)
    );
  }, [proveedores, proveedorBusqueda]);

  // ── Artículos filtrados ──────────────────────────────────────
  const articulosFiltrados = useMemo(() => {
    const term = normalizeText(articuloBusqueda.trim());
    if (!term) return articulos.slice(0, 40);
    const tokens = term.split(/\s+/).filter(Boolean);
    return articulos
      .filter((a) => {
        const searchable = normalizeText(`${a.carclave} ${a.cardescri}`);
        return tokens.every((t) => searchable.includes(t));
      })
      .slice(0, 40);
  }, [articulos, articuloBusqueda]);

  // ── Seleccionar proveedor ────────────────────────────────────
  const handleProveedorSelect = (prov) => {
    setProveedorSeleccionado(prov);
    setProveedorBusqueda(`${prov.cprclave} - ${prov.cprnombre || ''}`.trim());
    setMostrarProveedores(false);
    setProveedorIndex(-1);
  };

  // ── Seleccionar artículo ────────────────────────────────────
  const handleArticuloSelect = (art) => {
    setArticuloSeleccionado(art);
    setArticuloBusqueda(`${art.carclave} - ${art.cardescri || ''}`.trim());
    setMostrarArticulos(false);
    setArticuloIndex(-1);
  };

  // ── Toggle almacén ──────────────────────────────────────────
  const toggleAlmacen = (pealmacen) => {
    setAlmacenesSeleccionados((prev) => ({ ...prev, [pealmacen]: !prev[pealmacen] }));
  };

  // ── Ejecutar búsqueda ───────────────────────────────────────
  const ejecutarBusqueda = async () => {
    setMensaje('');
    setBuscando(true);

    const almacenesActivos = Object.entries(almacenesSeleccionados)
      .filter(([, checked]) => checked)
      .map(([key]) => key);

    const payload = {
      estado,
      por_fecha: porFecha,
      fecha_del: porFecha ? fechaDel : '',
      fecha_al: porFecha ? fechaAl : '',
      con_saldo: conSaldo,
      proveedor: porProveedor && proveedorSeleccionado ? proveedorSeleccionado.cprclave : '',
      articulo: porArticulo && articuloSeleccionado ? articuloSeleccionado.carclave : '',
      almacenes: almacenesActivos,
      tipodoc: tipodoc || '',
    };

    try {
      const resp = await comprasAPI.busqueda(payload);
      const resultados = extractList(resp);

      if (resultados.length === 0) {
        setMensaje('No se encontraron compras con los criterios seleccionados.');
        setBuscando(false);
        return;
      }

      onResultados(resultados);
    } catch (err) {
      const detail = err?.response?.data?.detail || err?.message || 'Error al realizar la búsqueda.';
      setMensaje(detail);
    } finally {
      setBuscando(false);
    }
  };

  // ── Bloquear scroll del body ───────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // ── Escape para cerrar ─────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key === 'Escape') { onClose(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="busqueda-compra-backdrop">
      <div className="busqueda-compra-modal" role="dialog" aria-modal="true" aria-label="Búsqueda de Compras">
        {/* ── Header ─────────────────────────────────────────── */}
        <div className="busqueda-compra-header">
          <h2>Búsqueda de Compras</h2>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="busqueda-compra-body">
          {/* ── Proveedor + Artículo (primer renglón lado a lado) ── */}
          <div className="busqueda-row-doble">
            {/* ── Proveedor ────────────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Proveedor</legend>
            <label className="busqueda-check-label">
              <input type="checkbox" checked={porProveedor} onChange={(e) => { setPorProveedor(e.target.checked); if (!e.target.checked) { setProveedorSeleccionado(null); setProveedorBusqueda(''); } }} />
              Filtrar por Proveedor
            </label>
            {porProveedor && (
              <div className="busqueda-search-wrapper">
                <input
                  ref={proveedorInputRef}
                  type="text"
                  value={proveedorBusqueda}
                  onChange={(e) => { setProveedorBusqueda(e.target.value); setMostrarProveedores(true); setProveedorIndex(-1); setProveedorSeleccionado(null); }}
                  onFocus={() => setMostrarProveedores(true)}
                  onBlur={() => setTimeout(() => setMostrarProveedores(false), 150)}
                  onKeyDown={(e) => {
                    if (!mostrarProveedores || proveedoresFiltrados.length === 0) return;
                    if (e.key === 'ArrowDown') { e.preventDefault(); setProveedorIndex((p) => (p + 1 >= proveedoresFiltrados.length ? 0 : p + 1)); }
                    else if (e.key === 'ArrowUp') { e.preventDefault(); setProveedorIndex((p) => (p <= 0 ? proveedoresFiltrados.length - 1 : p - 1)); }
                    else if (e.key === 'Enter' && proveedorIndex >= 0) { e.preventDefault(); handleProveedorSelect(proveedoresFiltrados[proveedorIndex]); }
                  }}
                  placeholder="Buscar clave, nombre o RFC del proveedor"
                />
                {mostrarProveedores && (
                  <div className="busqueda-dropdown">
                    {loadingProveedores ? (
                      <div className="busqueda-dropdown-empty">Cargando proveedores...</div>
                    ) : proveedoresFiltrados.length > 0 ? (
                      proveedoresFiltrados.map((p, i) => (
                        <button
                          type="button"
                          key={p.cprclave}
                          className={proveedorIndex === i ? 'active' : ''}
                          onMouseEnter={() => setProveedorIndex(i)}
                          onMouseDown={() => handleProveedorSelect(p)}
                        >
                          {p.cprclave} - {p.cprnombre}
                        </button>
                      ))
                    ) : (
                      <div className="busqueda-dropdown-empty">No se encontraron proveedores</div>
                    )}
                  </div>
                )}
              </div>
            )}
          </fieldset>

            {/* ── Artículo ─────────────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Artículo</legend>
            <label className="busqueda-check-label">
              <input type="checkbox" checked={porArticulo} onChange={(e) => { setPorArticulo(e.target.checked); if (!e.target.checked) { setArticuloSeleccionado(null); setArticuloBusqueda(''); } }} />
              Filtrar por Artículo
            </label>
            {porArticulo && (
              <div className="busqueda-search-wrapper">
                <input
                  ref={articuloInputRef}
                  type="text"
                  value={articuloBusqueda}
                  onChange={(e) => { setArticuloBusqueda(e.target.value); setMostrarArticulos(true); setArticuloIndex(-1); setArticuloSeleccionado(null); }}
                  onFocus={() => setMostrarArticulos(true)}
                  onBlur={() => setTimeout(() => setMostrarArticulos(false), 150)}
                  onKeyDown={(e) => {
                    if (!mostrarArticulos || articulosFiltrados.length === 0) return;
                    if (e.key === 'ArrowDown') { e.preventDefault(); setArticuloIndex((p) => (p + 1 >= articulosFiltrados.length ? 0 : p + 1)); }
                    else if (e.key === 'ArrowUp') { e.preventDefault(); setArticuloIndex((p) => (p <= 0 ? articulosFiltrados.length - 1 : p - 1)); }
                    else if (e.key === 'Enter' && articuloIndex >= 0) { e.preventDefault(); handleArticuloSelect(articulosFiltrados[articuloIndex]); }
                  }}
                  placeholder="Buscar clave o descripción del artículo"
                />
                {mostrarArticulos && (
                  <div className="busqueda-dropdown">
                    {loadingArticulos ? (
                      <div className="busqueda-dropdown-empty">Cargando artículos...</div>
                    ) : articulosFiltrados.length > 0 ? (
                      articulosFiltrados.map((a, i) => (
                        <button
                          type="button"
                          key={a.carclave}
                          className={articuloIndex === i ? 'active' : ''}
                          onMouseEnter={() => setArticuloIndex(i)}
                          onMouseDown={() => handleArticuloSelect(a)}
                        >
                          {a.carclave} - {a.cardescri}
                        </button>
                      ))
                    ) : (
                      <div className="busqueda-dropdown-empty">No se encontraron artículos</div>
                    )}
                  </div>
                )}
              </div>
            )}
          </fieldset>
          </div>

          {/* ── 1. Estado ───────────────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Estado de la Compra</legend>
            <div className="busqueda-radio-group">
              <label><input type="radio" name="estado" value="proceso" checked={estado === 'proceso'} onChange={() => setEstado('proceso')} /> Compras en Proceso</label>
              <label><input type="radio" name="estado" value="cerradas" checked={estado === 'cerradas'} onChange={() => setEstado('cerradas')} /> Compras Cerradas</label>
            </div>
          </fieldset>

          {/* ── 2. Rango de fechas ────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Fecha de registro de la Compra</legend>
            <label className="busqueda-check-label">
              <input type="checkbox" checked={porFecha} onChange={(e) => setPorFecha(e.target.checked)} />
              Por fecha de registro de la Compra
            </label>
            {porFecha && (
              <div className="busqueda-fechas">
                <label>Del <input type="date" value={fechaDel} onChange={(e) => setFechaDel(e.target.value)} /></label>
                <label>Al <input type="date" value={fechaAl} onChange={(e) => setFechaAl(e.target.value)} /></label>
              </div>
            )}
          </fieldset>

          {/* ── 3. Con saldo ────────────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Saldo</legend>
            <label className="busqueda-check-label">
              <input type="checkbox" checked={conSaldo} onChange={(e) => setConSaldo(e.target.checked)} />
              Compras con Saldo
            </label>
          </fieldset>

          {/* ── 7. Tipo de Documento ───────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Tipo de Documento</legend>
            <div className="busqueda-radio-group busqueda-radio-group--horizontal">
              <label><input type="radio" name="tipodoc" value="C" checked={tipodoc === 'C'} onChange={() => setTipodoc('C')} /> Compra</label>
              <label><input type="radio" name="tipodoc" value="T" checked={tipodoc === 'T'} onChange={() => setTipodoc('T')} /> Traspaso</label>
              <label><input type="radio" name="tipodoc" value="M" checked={tipodoc === 'M'} onChange={() => setTipodoc('M')} /> Procesos</label>
              <label><input type="radio" name="tipodoc" value="I" checked={tipodoc === 'I'} onChange={() => setTipodoc('I')} /> Inventario</label>
            </div>
          </fieldset>

          {/* ── 6. Almacenes ────────────────────────────────────── */}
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
                    Almacén {a.pealmacen}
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
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={buscando}>Cancelar</button>
          <button type="button" className="btn btn-primary" onClick={ejecutarBusqueda} disabled={buscando}>
            {buscando ? 'Buscando...' : 'Buscar'}
          </button>
        </div>
      </div>
    </div>
  );
}
