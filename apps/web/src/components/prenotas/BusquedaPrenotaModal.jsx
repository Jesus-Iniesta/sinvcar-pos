import { useEffect, useMemo, useRef, useState } from 'react';
import { clientesAPI, prenotasAPI, articulosAPI } from '../../api';
import '../../styles/prenotas/busquedaPrenota.css';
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

const primerDiaMesesAtras = (mesesAtras = 2) => {
  const hoy = new Date();
  const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - mesesAtras, 1);
  return fecha.toISOString().slice(0, 10);
};

const hoyISO = () => new Date().toISOString().slice(0, 10);

export default function BusquedaPrenotaModal({ isOpen, onClose, onResultados, almacenActual }) {
  // ── Condición 0: Estado ──────────────────────────────────────
  const [estado, setEstado] = useState('proceso');

  // ── Condición 0b: Tipo de Venta ───────────────────────────────────
  const [tipoven, setTipoven] = useState('T'); // 'T' | 'F' | 'S' | 'I' | 'P'

  // ── Condición 1: Cliente ──────────────────────────────────────
  const [porCliente, setPorCliente] = useState(false);
  const [clienteBusqueda, setClienteBusqueda] = useState('');
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [mostrarClientes, setMostrarClientes] = useState(false);
  const [clienteIndex, setClienteIndex] = useState(-1);
  const [loadingClientes, setLoadingClientes] = useState(false);

  // ── Condición 1b: Artículo ──────────────────────────────────
  const [porArticulo, setPorArticulo] = useState(false);
  const [articuloBusqueda, setArticuloBusqueda] = useState('');
  const [articuloSeleccionado, setArticuloSeleccionado] = useState(null);
  const [articulos, setArticulos] = useState([]);
  const [mostrarArticulos, setMostrarArticulos] = useState(false);
  const [articuloIndex, setArticuloIndex] = useState(-1);
  const [loadingArticulos, setLoadingArticulos] = useState(false);

  // ── Condición 2: Rango de fechas ────────────────────────────
  const [porFecha, setPorFecha] = useState(false);
  const [fechaDel, setFechaDel] = useState(primerDiaMesesAtras(2));
  const [fechaAl, setFechaAl] = useState(hoyISO());

  // ── Condición 3: Crédito ────────────────────────────────────
  const [soloCredito, setSoloCredito] = useState(false);

  // ── Condición 4: Con saldo pendiente ────────────────────────
  const [conSaldo, setConSaldo] = useState(false);

  // ── Condición 5: Almacenes ─────────────────────────────────
  const [almacenesDisponibles, setAlmacenesDisponibles] = useState([]);
  const [almacenesSeleccionados, setAlmacenesSeleccionados] = useState({});

  // ── General ────────────────────────────────────────────────
  const [buscando, setBuscando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const clienteInputRef = useRef(null);

  // ── Cargar almacenes al abrir ──────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const cargarAlmacenes = async () => {
      try {
        const lista = extractList(await prenotasAPI.getAlmacenes());
        setAlmacenesDisponibles(lista);
        // Todos en false excepto el almacén actual
        const checks = {};
        lista.forEach((a) => {
          checks[a.pealmacen] = a.pealmacen === almacenActual;
        });
        setAlmacenesSeleccionados(checks);
      } catch {
        setAlmacenesDisponibles([]);
      }
    };
    cargarAlmacenes();
  }, [isOpen, almacenActual]);

  // ── Reset al abrir ────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    setEstado('proceso');
    setTipoven('T');
    setPorCliente(false);
    setClienteBusqueda('');
    setClienteSeleccionado(null);
    setPorArticulo(false);
    setArticuloBusqueda('');
    setArticuloSeleccionado(null);
    setPorFecha(false);
    setFechaDel(primerDiaMesesAtras(2));
    setFechaAl(hoyISO());
    setSoloCredito(false);
    setConSaldo(false);
    setMensaje('');
  }, [isOpen]);

  // ── Búsqueda remota de clientes (debounce) ────────────────
  useEffect(() => {
    if (!porCliente || !mostrarClientes) return;
    const term = clienteBusqueda.trim();
    if (!term) { setClientes([]); return; }

    const tid = setTimeout(async () => {
      setLoadingClientes(true);
      try {
        const resp = await clientesAPI.getAll({ search: term, page: 1 });
        setClientes(extractList(resp));
      } catch {
        setClientes([]);
      } finally {
        setLoadingClientes(false);
      }
    }, 250);

    return () => clearTimeout(tid);
  }, [clienteBusqueda, porCliente, mostrarClientes]);

  // ── Búsqueda remota de artículos (debounce) ────────────────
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

  // ── Clientes filtrados ────────────────────────────────────
  const clientesFiltrados = useMemo(() => {
    const term = normalizeText(clienteBusqueda.trim());
    if (!term) return clientes;
    return clientes.filter((c) =>
      normalizeText(`${c.cclrfc} ${c.cclnombre || ''}`).includes(term)
    );
  }, [clientes, clienteBusqueda]);

  // ── Artículos filtrados ────────────────────────────────────
  const articulosFiltrados = useMemo(() => {
    const term = normalizeText(articuloBusqueda.trim());
    if (!term) return articulos.slice(0, 40);
    const tokens = term.split(/\s+/).filter(Boolean);
    return articulos
      .filter((a) => {
        const searchable = normalizeText(`${a.carclave} ${a.cardescri || ''}`);
        return tokens.every((t) => searchable.includes(t));
      })
      .slice(0, 40);
  }, [articulos, articuloBusqueda]);

  // ── Seleccionar cliente ────────────────────────────────────
  const handleClienteSelect = (cli) => {
    setClienteSeleccionado(cli);
    setClienteBusqueda(`${cli.cclrfc} - ${cli.cclnombre || ''}`.trim());
    setMostrarClientes(false);
    setClienteIndex(-1);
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
      cliente: porCliente && clienteSeleccionado ? clienteSeleccionado.cclrfc : '',
      articulo: porArticulo && articuloSeleccionado ? articuloSeleccionado.carclave : '',
      por_fecha: porFecha,
      fecha_del: porFecha ? fechaDel : '',
      fecha_al: porFecha ? fechaAl : '',
      credito: soloCredito,
      con_saldo: conSaldo,
      almacenes: almacenesActivos,
      tipoven: tipoven || '',
    };

    try {
      const resultados = extractList(await prenotasAPI.busqueda(payload));

      if (resultados.length === 0) {
        setMensaje('No se encontraron prenotas con los criterios seleccionados.');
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
    <div className="busqueda-prenota-backdrop">
      <div className="busqueda-prenota-modal" role="dialog" aria-modal="true" aria-label="Búsqueda de Prenotas">
        {/* ── Header ─────────────────────────────────────────── */}
        <div className="busqueda-prenota-header">
          <h2>Búsqueda de Prenotas</h2>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="busqueda-prenota-body">
          {/* ── 0. Estado ──────────────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Estado de la Prenota</legend>
            <div className="busqueda-radio-group">
              <label><input type="radio" name="estado" value="proceso" checked={estado === 'proceso'} onChange={() => setEstado('proceso')} /> Prenotas en Proceso</label>
              <label><input type="radio" name="estado" value="cerradas" checked={estado === 'cerradas'} onChange={() => setEstado('cerradas')} /> Prenotas Cerradas</label>
            </div>
          </fieldset>

          {/* ── 0b. Tipo de Venta ──────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Tipo de Venta</legend>
            <div className="busqueda-radio-group busqueda-radio-group--horizontal">
              <label><input type="radio" name="tipoven" value="T" checked={tipoven === 'T'} onChange={() => setTipoven('T')} /> Ticket</label>
              <label><input type="radio" name="tipoven" value="F" checked={tipoven === 'F'} onChange={() => setTipoven('F')} /> Factura</label>
              <label><input type="radio" name="tipoven" value="S" checked={tipoven === 'S'} onChange={() => setTipoven('S')} /> Traspaso</label>
              <label><input type="radio" name="tipoven" value="I" checked={tipoven === 'I'} onChange={() => setTipoven('I')} /> Inventario</label>
              <label><input type="radio" name="tipoven" value="M" checked={tipoven === 'M'} onChange={() => setTipoven('M')} /> Procesos</label>
              <label><input type="radio" name="tipoven" value="P" checked={tipoven === 'P'} onChange={() => setTipoven('P')} /> Perdidas</label>
            </div>
          </fieldset>

          {/* ── 1. Cliente ─────────────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Cliente</legend>
            <label className="busqueda-check-label">
              <input
                type="checkbox"
                checked={porCliente}
                onChange={(e) => {
                  setPorCliente(e.target.checked);
                  if (!e.target.checked) { setClienteSeleccionado(null); setClienteBusqueda(''); }
                }}
              />
              Filtrar por Cliente
            </label>
            {porCliente && (
              <div className="busqueda-search-wrapper">
                <input
                  ref={clienteInputRef}
                  type="text"
                  value={clienteBusqueda}
                  onChange={(e) => {
                    setClienteBusqueda(e.target.value);
                    setMostrarClientes(true);
                    setClienteIndex(-1);
                    setClienteSeleccionado(null);
                  }}
                  onFocus={() => setMostrarClientes(true)}
                  onBlur={() => setTimeout(() => setMostrarClientes(false), 150)}
                  onKeyDown={(e) => {
                    if (!mostrarClientes || clientesFiltrados.length === 0) return;
                    if (e.key === 'ArrowDown') { e.preventDefault(); setClienteIndex((p) => (p + 1 >= clientesFiltrados.length ? 0 : p + 1)); }
                    else if (e.key === 'ArrowUp') { e.preventDefault(); setClienteIndex((p) => (p <= 0 ? clientesFiltrados.length - 1 : p - 1)); }
                    else if (e.key === 'Enter' && clienteIndex >= 0) { e.preventDefault(); handleClienteSelect(clientesFiltrados[clienteIndex]); }
                  }}
                  placeholder="Buscar RFC o nombre del cliente"
                />
                {mostrarClientes && (
                  <div className="busqueda-dropdown">
                    {loadingClientes ? (
                      <div className="busqueda-dropdown-empty">Cargando clientes...</div>
                    ) : clientesFiltrados.length > 0 ? (
                      clientesFiltrados.map((c, i) => (
                        <button
                          type="button"
                          key={c.cclrfc}
                          className={clienteIndex === i ? 'active' : ''}
                          onMouseEnter={() => setClienteIndex(i)}
                          onMouseDown={() => handleClienteSelect(c)}
                        >
                          {c.cclrfc} - {c.cclnombre}
                        </button>
                      ))
                    ) : (
                      <div className="busqueda-dropdown-empty">No se encontraron clientes</div>
                    )}
                  </div>
                )}
              </div>
            )}
          </fieldset>

          {/* ── 1b. Artículo ────────────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Artículo</legend>
            <label className="busqueda-check-label">
              <input
                type="checkbox"
                checked={porArticulo}
                onChange={(e) => {
                  setPorArticulo(e.target.checked);
                  if (!e.target.checked) { setArticuloSeleccionado(null); setArticuloBusqueda(''); }
                }}
              />
              Filtrar por Artículo
            </label>
            {porArticulo && (
              <div className="busqueda-search-wrapper">
                <input
                  type="text"
                  value={articuloBusqueda}
                  onChange={(e) => {
                    setArticuloBusqueda(e.target.value);
                    setMostrarArticulos(true);
                    setArticuloIndex(-1);
                    setArticuloSeleccionado(null);
                  }}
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

          {/* ── 2. Rango de fechas ────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Fecha de la Venta</legend>
            <label className="busqueda-check-label">
              <input type="checkbox" checked={porFecha} onChange={(e) => setPorFecha(e.target.checked)} />
              Por rango de fecha
            </label>
            {porFecha && (
              <div className="busqueda-fechas">
                <label>Del <input type="date" value={fechaDel} onChange={(e) => setFechaDel(e.target.value)} /></label>
                <label>Al <input type="date" value={fechaAl} onChange={(e) => setFechaAl(e.target.value)} /></label>
              </div>
            )}
          </fieldset>

          {/* ── 3. Crédito ──────────────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Crédito</legend>
            <label className="busqueda-check-label">
              <input type="checkbox" checked={soloCredito} onChange={(e) => setSoloCredito(e.target.checked)} />
              Solo ventas a crédito
            </label>
          </fieldset>

          {/* ── 4. Saldo pendiente ──────────────────────────────── */}
          <fieldset className="busqueda-fieldset">
            <legend>Saldo</legend>
            <label className="busqueda-check-label">
              <input type="checkbox" checked={conSaldo} onChange={(e) => setConSaldo(e.target.checked)} />
              Ventas con saldo pendiente de pago
            </label>
          </fieldset>

          {/* ── 5. Almacenes ────────────────────────────────────── */}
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
        {mensaje && <p className="busqueda-prenota-mensaje">{mensaje}</p>}

        {/* ── Acciones ──────────────────────────────────────── */}
        <div className="busqueda-prenota-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={buscando}>Cancelar</button>
          <button type="button" className="btn btn-primary" onClick={ejecutarBusqueda} disabled={buscando}>
            {buscando ? 'Buscando...' : 'Buscar'}
          </button>
        </div>
      </div>
    </div>
  );
}
