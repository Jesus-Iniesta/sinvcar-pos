import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { manufacturaAPI, procesosAPI, articulosAPI, detallesPrenotaAPI, detallesCompraAPI } from '../api';
import tareasAPI from '../api/tareas';
import { useAuthStore } from '../store/authStore';
import BusquedaProcesoModal from '../components/manufactura/BusquedaProcesoModal';
import '../styles/manufactura/manufactura.css';

const almacenGradients = {
  A: 'linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%)',
  B: 'linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)',
  C: 'linear-gradient(135deg, #f1f8e9 0%, #c5e1a5 100%)',
  D: 'linear-gradient(135deg, #efebe9 0%, #d7ccc8 100%)',
  E: 'linear-gradient(135deg, #f3e5f5 0%, #ce93d8 100%)',
};

const initialProceso = {
  prconsecu: '',
  prproceso: '',
  prmaestro: '',
  prresppro: '',
  prfechpro: '',
  prequitra: '',
  prhorahom: '0',
  prcostmao: '0',
  prgastind: '0',
  prkgmatpr: '0',
  prkgprocd: '0',
  prkgmerma: '0',
  prcomatpr: '0',
  prprecven: '0',
  prrendimi: '0',
  pralmacen: 'A',
  prmpprec1: '0',
  prmpprec2: '0',
  prmpprec3: '0',
  prmpprec4: '0',
  prmpprec5: '0',
  prprprec1: '0',
  prprprec2: '0',
  prprprec3: '0',
  prprprec4: '0',
  prprprec5: '0',
  prestado: false,
  prconfigu: false,
};

const numberFields = [
  'prhorahom', 'prcostmao', 'prgastind', 'prkgmatpr', 'prkgprocd', 'prkgmerma',
  'prcomatpr', 'prprecven', 'prrendimi',
  'prmpprec1', 'prmpprec2', 'prmpprec3', 'prmpprec4', 'prmpprec5',
  'prprprec1', 'prprprec2', 'prprprec3', 'prprprec4', 'prprprec5',
];

const extractList = (source) => {
  const payload = source?.data ?? source;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const normalizeText = (value) => String(value ?? '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '');

const toInputDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const toServerDateTime = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const toDecimal = (value) => {
  if (value === '' || value === null || value === undefined) return '0';
  const parsed = Number(value);
  return Number.isFinite(parsed) ? String(parsed) : '0';
};

const toIntOrNull = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
};

const getEtiquetaMaestro = (value) => {
  const maestro = toIntOrNull(value);
  if (maestro === 1) return 'MAESTRO';
  if (maestro && maestro > 1) return `SUB MESTRO ${maestro}`;
  return 'DE TRABAJO';
};

const normalizeCantidad = (value) => {
  const cleaned = String(value ?? '').replace(/,/g, '').replace(/[^\d.]/g, '');
  if (!cleaned) return '';
  const [integerRaw, decimalRaw = ''] = cleaned.split('.');
  const integerPart = integerRaw.slice(0, 8);
  const decimalPart = decimalRaw.slice(0, 2);
  if (cleaned.includes('.')) {
    return decimalRaw.length > 0 ? `${integerPart}.${decimalPart}` : `${integerPart}.`;
  }
  return integerPart;
};

const formatCantidad = (normalized) => {
  if (!normalized) return '';
  const hasDot = normalized.includes('.');
  const [integerRaw = '', decimalRaw = ''] = normalized.split('.');
  const integerPart = integerRaw || '0';
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (!hasDot) return formattedInteger;
  return decimalRaw.length > 0 ? `${formattedInteger}.${decimalRaw}` : `${formattedInteger}.`;
};

const toNumber = (v) => Number(v || 0);

const formatMoney = (v) => Number(v || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const round2 = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
const toApiDecimal = (value) => round2(value).toFixed(2);
const formatDateTimeCell = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('es-MX');
};
const formatBoolCell = (value) => (value ? 'Si' : 'No');
const isProcesoCerrado = (row) => {
  const fecha = row?.prfechpro;
  return Boolean(fecha && String(fecha).trim() !== '');
};
const toBooleanFlag = (value) => {
  const normalized = String(value ?? '').trim().toLowerCase();
  return ['true', '1', 'si', 'sí', 'verdadero', 'x'].includes(normalized);
};

export default function Manufactura() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const sinvalmacen = user?.usualmac || 'A';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [procesos, setProcesos] = useState([]);
  const [catalogoProcesos, setCatalogoProcesos] = useState([]);
  const [modoEdicion, setModoEdicion] = useState(false);

  const [search, setSearch] = useState('');
  const [filtroSoloEnProceso, setFiltroSoloEnProceso] = useState(true);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState(initialProceso);

  // ── Modal de Tareas ──
  const [tareasUsuarioModal, setTareasUsuarioModal] = useState([]);
  const [tareasModal, setTareasModal] = useState([]);
  const [tareaModalActivaIndex, setTareaModalActivaIndex] = useState(0);
  const [mostrarListaModal, setMostrarListaModal] = useState(false);
  const [modalMensaje, setModalMensaje] = useState('');

  // ── Modal de Búsqueda ──
  const [mostrarBusquedaModal, setMostrarBusquedaModal] = useState(false);

  // ── Artículos y detalles ──
  const [articulos, setArticulos] = useState([]);
  const [inventarioAlmacen, setInventarioAlmacen] = useState({});

  // Materia Prima (esdvenar)
  const [detallesMP, setDetallesMP] = useState([]);
  const [cantidadMP, setCantidadMP] = useState('');
  const [busquedaMP, setBusquedaMP] = useState('');
  const [mostrarDropdownMP, setMostrarDropdownMP] = useState(false);
  const [dropdownIndexMP, setDropdownIndexMP] = useState(-1);
  const cantidadMPRef = useRef(null);
  const articuloMPRef = useRef(null);

  // Proceso (esdcomar)
  const [detallesPR, setDetallesPR] = useState([]);
  const [cantidadPR, setCantidadPR] = useState('');
  const [busquedaPR, setBusquedaPR] = useState('');
  const [mostrarDropdownPR, setMostrarDropdownPR] = useState(false);
  const [dropdownIndexPR, setDropdownIndexPR] = useState(-1);
  const cantidadPRRef = useRef(null);
  const articuloPRRef = useRef(null);

  const procesosFiltrados = useMemo(() => {
    const base = filtroSoloEnProceso
      ? procesos.filter((row) => !isProcesoCerrado(row))
      : procesos;
    const term = normalizeText(search);
    if (!term) return base;
    return base.filter((row) => normalizeText(`${row.prconsecu} ${row.prproceso} ${row.proceso_descripcion || ''} ${row.prresppro || ''}`).includes(term));
  }, [procesos, search, filtroSoloEnProceso]);

  useEffect(() => {
    const cargarDatos = async () => {
      setLoading(true);
      setError('');
      try {
        const [respProcesos, respCatalogo] = await Promise.all([
          manufacturaAPI.getAll({ ordering: '-prfechpro', limit: 300 }),
          procesosAPI.getAll({ limit: 500 }),
        ]);
        setProcesos(extractList(respProcesos));
        setFiltroSoloEnProceso(true);
        setCatalogoProcesos(extractList(respCatalogo));
        // LOG para depuración
        console.log('Catalogo de procesos:', extractList(respCatalogo));
      } catch (err) {
        setError(err?.response?.data?.detail || 'No fue posible cargar los procesos de manufactura.');
      } finally {
        setLoading(false);
      }
    };

    cargarDatos();
  }, []);

  // ── Cargar tareas del usuario para modal ──
  useEffect(() => {
    const cargarTareas = async () => {
      try {
        const response = await tareasAPI.getMisTareas();
        const lista = extractList(response);
        setTareasUsuarioModal(lista);
      } catch (err) {
        console.warn('Error al cargar tareas:', err);
        setTareasUsuarioModal([]);
      }
    };

    cargarTareas();
  }, []);

  // ── Cargar artículos filtrados por almacén (esdartal: aaalmacen + aaactivo) ──
  useEffect(() => {
    if (!sinvalmacen) return;
    const cargar = async () => {
      try {
        const resp = await articulosAPI.catalogoPorAlmacen(sinvalmacen);
        const catalogo = resp?.data ?? resp ?? [];
        const lista = Array.isArray(catalogo) ? catalogo : [];
        setArticulos(lista);
        // Armar mapa de inventario para acceso rápido
        const inv = {};
        lista.forEach((a) => { inv[a.carclave] = a.aainventa ?? 0; });
        setInventarioAlmacen(inv);
      } catch (err) {
        console.warn('Error al cargar artículos/inventario:', err);
      }
    };
    cargar();
  }, [sinvalmacen]);

  // ── Filtrar artículos para Materia Prima ──
  const articulosFiltradosMP = useMemo(() => {
    const term = normalizeText(busquedaMP);
    if (!term) return articulos;
    return articulos.filter((a) =>
      normalizeText(`${a.carclave} ${a.cardescri}`).includes(term)
    );
  }, [articulos, busquedaMP]);

  // ── Filtrar artículos para Proceso ──
  const articulosFiltradosPR = useMemo(() => {
    const term = normalizeText(busquedaPR);
    if (!term) return articulos;
    return articulos.filter((a) =>
      normalizeText(`${a.carclave} ${a.cardescri}`).includes(term)
    );
  }, [articulos, busquedaPR]);

  const processOptions = useMemo(() => (
    catalogoProcesos.map((row) => ({
      value: String(row.cprclave || '').trim(),
      label: `${row.cprclave || ''} - ${row.cprdescri || ''}`.trim(),
    }))
  ), [catalogoProcesos]);

  const applyRowToForm = (row) => {
    setForm({
      prconsecu: String(row.prconsecu || ''),
      prproceso: String(row.prproceso || ''),
      prmaestro: row.prmaestro ?? '',
      prresppro: String(row.prresppro || ''),
      prfechpro: toInputDateTime(row.prfechpro),
      prequitra: String(row.prequitra || ''),
      prhorahom: toDecimal(row.prhorahom),
      prcostmao: toDecimal(row.prcostmao),
      prgastind: toDecimal(row.prgastind),
      prkgmatpr: toDecimal(row.prkgmatpr),
      prkgprocd: toDecimal(row.prkgprocd),
      prkgmerma: toDecimal(row.prkgmerma),
      prcomatpr: toDecimal(row.prcomatpr),
      prprecven: toDecimal(row.prprecven),
      prrendimi: toDecimal(row.prrendimi),
      pralmacen: String(row.pralmacen || 'A'),
      prmpprec1: toDecimal(row.prmpprec1),
      prmpprec2: toDecimal(row.prmpprec2),
      prmpprec3: toDecimal(row.prmpprec3),
      prmpprec4: toDecimal(row.prmpprec4),
      prmpprec5: toDecimal(row.prmpprec5),
      prprprec1: toDecimal(row.prprprec1),
      prprprec2: toDecimal(row.prprprec2),
      prprprec3: toDecimal(row.prprprec3),
      prprprec4: toDecimal(row.prprprec4),
      prprprec5: toDecimal(row.prprprec5),
      prestado: Boolean(row.prestado),
      prconfigu: Boolean(row.prconfigu),
    });
  };

  const loadProceso = async (id) => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const response = await manufacturaAPI.getById(id);
      const data = response?.data ?? response;
      applyRowToForm(data);
      setSelectedId(String(data.prconsecu || ''));

      // Cargar detalles de materia prima (esdvenar) y proceso (esdcomar)
      const [respMP, respPR] = await Promise.all([
        detallesPrenotaAPI.getByVenta(data.prconsecu).catch(() => ({ data: [] })),
        detallesCompraAPI.getByCompra(data.prconsecu).catch(() => ({ data: [] })),
      ]);
      setDetallesMP(extractList(respMP).map((d, i) => ({
        ...d,
        vatipopre: d.vatipopre || 'PMCosto',
        idLocal: d.idLocal || `loaded-mp-${i}`,
      })));
      setDetallesPR(extractList(respPR).map((d, i) => ({ ...d, _rowId: d._rowId || `loaded-pr-${i}` })));
      setModoEdicion(false);
    } catch (err) {
      setError(err?.response?.data?.detail || 'No fue posible cargar el proceso seleccionado.');
    } finally {
      setLoading(false);
    }
  };

  const handleNuevo = () => {
    setSelectedId('');
    setForm({ ...initialProceso, pralmacen: sinvalmacen });
    setDetallesMP([]);
    setDetallesPR([]);
    setCantidadMP('');
    setBusquedaMP('');
    setCantidadPR('');
    setBusquedaPR('');
    setError('');
    setModoEdicion(true);
  };

  // ── Handlers Materia Prima (esdvenar) ──
  const agregarDetalleMP = async (articuloForzado = null, cantidadPasada = null) => {
    const termino = normalizeText(busquedaMP);
    const exacto = articulos.find((a) => normalizeText(a.carclave) === termino);
    const claveElegida = articuloForzado?.carclave || exacto?.carclave;
    if (!claveElegida) { setError('Selecciona un artículo para materia prima.'); return; }

    const cantNorm = (cantidadPasada !== null) ? String(cantidadPasada) : normalizeCantidad(cantidadMP).replace(/\.$/, '');
    const cantNum = Number(cantNorm || 0);
    if (!(cantNum > 0)) { setError('La cantidad debe ser mayor que cero.'); cantidadMPRef.current?.focus(); return; }

    const articulo = articulos.find((a) => a.carclave === claveElegida);

    // Obtener datos de inventario del producto (incluye escalas de precios y cantidades)
    let costoUni = 0;
    let datosEscalas = {};
    try {
      const respInventario = await articulosAPI.getInventarioProducto(claveElegida);
      const inventarioData = respInventario?.inventario_almacenes || [];
      
      // Buscar el almacén actual
      const almacenActual = inventarioData.find(
        (alm) => String(alm.almacen || '').trim().toUpperCase() === sinvalmacen.toUpperCase()
      );
      
      if (almacenActual) {
        costoUni = toNumber(almacenActual.costo_promedio || 0);
        
        // Mapear escalas de precios (peprecio1-10 → vaprecio1-10)
        // y cantidades de escala (peescala1-10 → vacantes1-10)
        for (let i = 1; i <= 10; i++) {
          // Nombres especiales para escala 10
          const nombreEscala = i === 10 ? 'peescal10' : `peescala${i}`;
          const nombrePrecio = i === 10 ? 'pepreci10' : `peprecio${i}`;
          
          datosEscalas[`vaprecio${i}`] = String(toNumber(almacenActual[nombrePrecio] || 0));
          datosEscalas[`vacantes${i}`] = String(toNumber(almacenActual[nombreEscala] || 0));
        }
      }
    } catch {
      // Fallback: intentar con costoPorAlmacen
      try {
        const resp = await articulosAPI.costoPorAlmacen(claveElegida, sinvalmacen);
        const data = resp?.data || resp;
        costoUni = toNumber(data?.aacostpro || 0);
      } catch {
        costoUni = 0;
      }
    }

    setDetallesMP((prev) => [{
      idLocal: `local-mp-${Date.now()}`,
      vaconsecu: prev.length + 1,
      vaarticul: claveElegida,
      cardescri: articulo?.cardescri || '',
      cumdescri: articulo?.unidad_nombre || '',
      vacantida: cantNorm,
      vacostven: String(costoUni),
      vaprecuni: String(costoUni),
      vaiva: '0',
      vatipopre: 'PMCosto',
      vaalmacen: sinvalmacen,
      vafechhor: null,
      ...datosEscalas,
    }, ...prev]);

    if (cantidadPasada === null) {
      setBusquedaMP('');
      setCantidadMP('');
      setMostrarDropdownMP(false);
      setError('');
      cantidadMPRef.current?.focus();
    }
  };

  const eliminarDetalleMP = (index) => {
    setDetallesMP((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCantidadMPChange = (e) => setCantidadMP(normalizeCantidad(e.target.value));
  const handleBusquedaMPChange = (e) => { setBusquedaMP(e.target.value); setMostrarDropdownMP(true); setDropdownIndexMP(-1); };

  const handleArticuloMPKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setDropdownIndexMP((i) => Math.min(i + 1, articulosFiltradosMP.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setDropdownIndexMP((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (dropdownIndexMP >= 0 && articulosFiltradosMP[dropdownIndexMP]) {
        agregarDetalleMP(articulosFiltradosMP[dropdownIndexMP]);
      } else { agregarDetalleMP(); }
    }
  };

  const handleCantidadMPKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      const cantNorm = normalizeCantidad(cantidadMP).replace(/\.$/, '');
      if (Number(cantNorm || 0) > 0) { articuloMPRef.current?.focus(); }
    }
  };

  // ── Handlers Proceso (esdcomar) ──
  const agregarDetallePR = async (articuloForzado = null, cantidadPasada = null) => {
    const termino = normalizeText(busquedaPR);
    const exacto = articulos.find((a) => normalizeText(a.carclave) === termino);
    const claveElegida = articuloForzado?.carclave || exacto?.carclave;
    if (!claveElegida) { setError('Selecciona un artículo para el proceso.'); return; }

    const cantNorm = (cantidadPasada !== null) ? String(cantidadPasada) : normalizeCantidad(cantidadPR).replace(/\.$/, '');
    const cantNum = Number(cantNorm || 0);
    if (!(cantNum > 0)) { setError('La cantidad debe ser mayor que cero.'); cantidadPRRef.current?.focus(); return; }

    const articulo = articulos.find((a) => a.carclave === claveElegida);

    // Obtener costo por almacén
    let costo = 0;
    let iva = 0;
    try {
      const resp = await articulosAPI.costoPorAlmacen(claveElegida, sinvalmacen);
      const datos = resp?.data || resp;
      if (datos?.aacostpro !== undefined) costo = toNumber(datos.aacostpro);
      if (datos?.cariva !== undefined) iva = toNumber(datos.cariva);
    } catch { /* use 0 */ }

    const importe = cantNum * costo;

    setDetallesPR((prev) => [...prev, {
      _rowId: `local-pr-${Date.now()}`,
      caarticul: claveElegida,
      cardescri: articulo?.cardescri || '',
      cumdescri: articulo?.unidad_nombre || '',
      cacantida: cantNorm,
      cacostuni: String(costo),
      caiva: String(iva),
      cacostfle: '0',
      caimporte: String(importe),
      caalmacen: sinvalmacen,
      caestado: false,
      _isNew: true,
    }]);

    if (cantidadPasada === null) {
      setBusquedaPR('');
      setCantidadPR('');
      setMostrarDropdownPR(false);
      setError('');
      cantidadPRRef.current?.focus();
    }
  };

  const eliminarDetallePR = (index) => {
    setDetallesPR((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCantidadPRChange = (e) => setCantidadPR(normalizeCantidad(e.target.value));
  const handleBusquedaPRChange = (e) => { setBusquedaPR(e.target.value); setMostrarDropdownPR(true); setDropdownIndexPR(-1); };

  const handleArticuloPRKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setDropdownIndexPR((i) => Math.min(i + 1, articulosFiltradosPR.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setDropdownIndexPR((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (dropdownIndexPR >= 0 && articulosFiltradosPR[dropdownIndexPR]) {
        agregarDetallePR(articulosFiltradosPR[dropdownIndexPR]);
      } else { agregarDetallePR(); }
    }
  };

  const handleCantidadPRKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      const cantNorm = normalizeCantidad(cantidadPR).replace(/\.$/, '');
      if (Number(cantNorm || 0) > 0) { articuloPRRef.current?.focus(); }
    }
  };

  const actualizarDetalleMP = (index, field, value) => {
    setDetallesMP((prev) => prev.map((det, i) => {
      if (i !== index) return det;

      if (field === 'vacantida') {
        return { ...det, vacantida: normalizeCantidad(value).replace(/\.$/, '') };
      }

      if (field === 'vacostven') {
        const costo = normalizeCantidad(value).replace(/\.$/, '');
        // Mantener sincronizado vaprecuni para persistencia del detalle.
        return { ...det, vacostven: costo, vaprecuni: costo };
      }

      return det;
    }));
  };

  const actualizarDetallePR = (index, field, value) => {
    setDetallesPR((prev) => prev.map((det, i) => {
      if (i !== index) return det;

      const next = { ...det };
      if (field === 'cacantida' || field === 'cacostuni') {
        next[field] = normalizeCantidad(value).replace(/\.$/, '');
      } else {
        next[field] = value;
      }

      next.caimporte = toApiDecimal(toNumber(next.cacantida) * toNumber(next.cacostuni));
      return next;
    }));
  };

  const handleCostos = () => {
    setDetallesPR((prev) => prev.map((det) => ({
      ...det,
      caimporte: toApiDecimal(toNumber(det.cacantida) * toNumber(det.cacostuni)),
    })));
    setError('');
  };

  const handleCargarDesdeMaestro = async () => {
    const procesoActual = String(form.prproceso || '').trim().toUpperCase();
    if (!procesoActual) {
      setError('Selecciona un proceso antes de usar Cargar.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let maestro = procesos.find((row) => (
        String(row.prproceso || '').trim().toUpperCase() === procesoActual
        && Number(row.prmaestro || 0) === 1
      ));

      if (!maestro) {
        const response = await manufacturaAPI.getAll({ prproceso: procesoActual, prmaestro: 1, limit: 200 });
        maestro = extractList(response).find((row) => Number(row.prmaestro || 0) === 1);
      }

      if (!maestro) {
        setError('No existe planilla maestro para este PROCESO.');
        return;
      }

      const confirmar = window.confirm('Se borraran los detalles de los insumos y producto terminado de este PROCESO, Deseas continuar?');
      if (!confirmar) return;

      const [mpMasterResp, prMasterResp] = await Promise.all([
        detallesPrenotaAPI.getByVenta(maestro.prconsecu).catch(() => []),
        detallesCompraAPI.getByCompra(maestro.prconsecu).catch(() => []),
      ]);

      const mpMaster = extractList(mpMasterResp);
      const prMaster = extractList(prMasterResp);

      // Limpiar detalles actuales
      setDetallesMP([]);
      setDetallesPR([]);

      // Para materia prima: insertar solo cantidad y artículo del maestro,
      // pero con datos actualizados del combo (costo, almacén, etc.)
      for (const det of mpMaster) {
        const articuloEnCatalogo = articulos.find((a) => a.carclave === det.vaarticul);
        if (articuloEnCatalogo) {
          await agregarDetalleMP(articuloEnCatalogo, det.vacantida);
        }
      }

      // Para proceso: insertar solo cantidad y artículo del maestro,
      // pero con datos actualizados del combo (costo, almacén, iva, etc.)
      for (const det of prMaster) {
        const articuloEnCatalogo = articulos.find((a) => a.carclave === det.caarticul);
        if (articuloEnCatalogo) {
          await agregarDetallePR(articuloEnCatalogo, det.cacantida);
        }
      }
    } catch (err) {
      setError(err?.response?.data?.detail || 'No fue posible cargar los detalles desde la planilla maestra.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!modoEdicion) return;

    const prkgmatpr = round2(detallesMP.reduce((acc, det) => acc + toNumber(det.vacantida), 0));
    const prcomatpr = round2(detallesMP.reduce(
      (acc, det) => acc + (toNumber(det.vacantida) * toNumber(det.vaprecuni)),
      0,
    ));
    const prkgprocd = round2(detallesPR.reduce((acc, det) => acc + toNumber(det.cacantida), 0));
    const prkgmerma = round2(prkgmatpr - prkgprocd);
    const costoManoObra = round2(toNumber(form.prhorahom) * toNumber(form.prcostmao));
    const costoTotal = round2(prcomatpr + costoManoObra + toNumber(form.prgastind));
    const prprecven = prkgprocd > 0 ? round2(costoTotal / prkgprocd) : 0;

    setForm((prev) => {
      const next = {
        ...prev,
        prkgmatpr: toDecimal(prkgmatpr),
        prcomatpr: toDecimal(prcomatpr),
        prkgprocd: toDecimal(prkgprocd),
        prkgmerma: toDecimal(prkgmerma),
        prprecven: toDecimal(prprecven),
      };

      if (
        prev.prkgmatpr === next.prkgmatpr
        && prev.prcomatpr === next.prcomatpr
        && prev.prkgprocd === next.prkgprocd
        && prev.prkgmerma === next.prkgmerma
        && prev.prprecven === next.prprecven
      ) {
        return prev;
      }

      return next;
    });
  }, [modoEdicion, detallesMP, detallesPR, form.prgastind]);

  const handleInputChange = (event) => {
    const { name, value, type, checked } = event.target;

    if (['prkgmatpr', 'prcomatpr', 'prkgprocd', 'prkgmerma', 'prprecven'].includes(name)) {
      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const payloadFromForm = () => {
    const payload = {
      prproceso: String(form.prproceso || '').trim().toUpperCase(),
      prmaestro: toIntOrNull(form.prmaestro),
      prresppro: String(form.prresppro || '').trim() || null,
      prfechpro: toServerDateTime(form.prfechpro),
      prequitra: String(form.prequitra || '').trim() || null,
      pralmacen: sinvalmacen,
      prestado: Boolean(form.prestado),
      prconfigu: Boolean(form.prconfigu),
    };

    numberFields.forEach((field) => {
      payload[field] = toApiDecimal(form[field] || 0);
    });

    if (selectedId) {
      payload.prconsecu = String(selectedId);
    }

    return payload;
  };

  const guardarDetalles = async (consecutivo) => {
    // Guardar detalles de materia prima (esdvenar) reemplazando el contenido actual.
    const actualesMP = extractList(await detallesPrenotaAPI.getByVenta(consecutivo).catch(() => []));
    for (const det of actualesMP) {
      await detallesPrenotaAPI.delete(consecutivo, det.vaconsecu);
    }

    let nextSecu = 1;
    for (const det of detallesMP) {
      await detallesPrenotaAPI.create({
        vaconsecu: nextSecu,
        vaconsven: consecutivo,
        vaarticul: det.vaarticul,
        vacantida: toApiDecimal(det.vacantida),
        vaprecuni: toApiDecimal(det.vacostven ?? det.vaprecuni),
        vaiva: toApiDecimal(det.vaiva),
      });
      nextSecu += 1;
    }

    // Guardar detalles de proceso (esdcomar)
    if (detallesPR.length > 0) {
      const detallesParaGuardar = detallesPR.map((det) => ({
        caconscom: consecutivo,
        caarticul: det.caarticul,
        caalmacen: sinvalmacen,
        cacantida: toApiDecimal(det.cacantida),
        cacostuni: toApiDecimal(det.cacostuni),
        caiva: toApiDecimal(det.caiva),
        cacostfle: toApiDecimal(det.cacostfle),
        caimporte: toApiDecimal(det.caimporte),
        caestado: false,
      }));
      await detallesCompraAPI.replaceByCompra(consecutivo, detallesParaGuardar);
    }
  };

  const guardarProceso = async () => {
    if (!form.prproceso) {
      setError('Selecciona un proceso para guardar.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload = payloadFromForm();
      const response = selectedId
        ? await manufacturaAPI.update(selectedId, payload)
        : await manufacturaAPI.create(payload);

      const saved = response?.data ?? response;
      const savedId = String(saved.prconsecu || selectedId || '');

      // Guardar detalles vinculados al consecutivo
      if (savedId) {
        await guardarDetalles(savedId);
      }

      const refreshed = await manufacturaAPI.getAll({ ordering: '-prfechpro', limit: 300 });
      setProcesos(extractList(refreshed));
      setFiltroSoloEnProceso(true);

      if (savedId) {
        await loadProceso(savedId);
      }
    } catch (err) {
      const detail = err?.response?.data;
      if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
        const firstKey = Object.keys(detail)[0];
        const firstValue = detail[firstKey];
        setError(Array.isArray(firstValue) ? String(firstValue[0]) : String(firstValue || 'No fue posible guardar el proceso.'));
      } else {
        setError(err?.response?.data?.detail || 'No fue posible guardar el proceso.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCerrarProceso = async () => {
    if (!selectedId) return;
    if (isProcesoCerrado(form)) {
      setError('El proceso ya esta cerrado.');
      return;
    }

    const confirmar = window.confirm('Se guardaran los cambios y se cerrara el proceso. Deseas continuar?');
    if (!confirmar) return;

    setLoading(true);
    setError('');

    try {
      // Guardar primero si hay cambios pendientes
      const payload = payloadFromForm();
      await manufacturaAPI.update(selectedId, payload);
      await guardarDetalles(selectedId);

      // Cerrar el proceso
      await manufacturaAPI.cerrar(selectedId, {});

      const refreshed = await manufacturaAPI.getAll({ ordering: '-prfechpro', limit: 300 });
      setProcesos(extractList(refreshed));
      setFiltroSoloEnProceso(true);
      await loadProceso(selectedId);
      setModoEdicion(false);
      alert('Proceso cerrado correctamente.');
    } catch (err) {
      const apiError = err?.response?.data;
      const firstApiFieldMessage = (apiError && typeof apiError === 'object')
        ? Object.values(apiError).flat().find((value) => typeof value === 'string')
        : null;
      const message = apiError?.detail || firstApiFieldMessage || err?.message || 'No fue posible cerrar el proceso.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleAsignarMaestro = async () => {
    if (!selectedId) {
      setError('Selecciona un proceso para asignarlo como maestro.');
      return;
    }

    const prconsecu = String(form.prconsecu || selectedId || '').trim();
    const prproceso = String(form.prproceso || '').trim().toUpperCase();
    const procesoCatalogo = catalogoProcesos.find(
      (row) => String(row.cprclave || '').trim().toUpperCase() === prproceso
    );
    const cprdescri = String(procesoCatalogo?.cprdescri || '').trim() || 'Sin descripcion';

    const confirmar = window.confirm(
      `Desea asignar el proceso ${prconsecu} como MAESTRO del proceso ${prproceso} - ${cprdescri}?`
    );
    if (!confirmar) return;

    setLoading(true);
    setError('');

    try {
      const response = await manufacturaAPI.asignamaestro(selectedId, {});
      const procesoActualizado = response?.data?.data ?? response?.data ?? response;

      const refreshed = await manufacturaAPI.getAll({ ordering: '-prfechpro', limit: 300 });
      setProcesos(extractList(refreshed));
      setFiltroSoloEnProceso(true);

      if (procesoActualizado?.prconsecu) {
        applyRowToForm(procesoActualizado);
        setSelectedId(String(procesoActualizado.prconsecu));
      } else {
        await loadProceso(selectedId);
      }

      alert(`Asignacion completada: ${prconsecu} ahora es MAESTRO de ${prproceso} - ${cprdescri}.`);
    } catch (err) {
      setError(err?.response?.data?.detail || 'No fue posible asignar el maestro.');
    } finally {
      setLoading(false);
    }
  };

  const handleModificar = () => {
    if (!selectedId) return;
    if (isProcesoCerrado(form)) {
      setError('No se puede modificar un proceso cerrado.');
      return;
    }
    setModoEdicion(true);
  };

  const ejecutarComandoTareaModal = async (tarea) => {
    const comando = String(tarea?.ctacomando || tarea?.codtare || tarea?.tarea_nombre || '').trim().toLowerCase();
    const comandoNormalizado = comando
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!toBooleanFlag(tarea?.tppermis)) {
      setModalMensaje('No tiene permiso para ejecutar esta tarea.');
      return;
    }

    if (!comando) {
      setModalMensaje('La tarea seleccionada no tiene comando configurado.');
      return;
    }

    if (comando === 'guardar') {
      if (!modoEdicion) {
        setModalMensaje('Guardar solo esta disponible en modo edicion.');
        return;
      }
      await guardarProceso();
      setMostrarListaModal(false);
      return;
    }

    if (comando === 'cancelar') {
      setModoEdicion(false);
      setMostrarListaModal(false);
      return;
    }

    if (
      comandoNormalizado === 'cerrar proceso'
      || comandoNormalizado === 'cerrar'
      || comandoNormalizado === 'cerrarproceso'
      || comandoNormalizado === 'close proceso'
    ) {
      await handleCerrarProceso();
      setMostrarListaModal(false);
      return;
    }

    if (comandoNormalizado === 'alta' || comandoNormalizado === 'nuevo') {
      handleNuevo();
      setMostrarListaModal(false);
      return;
    }

    if (comandoNormalizado === 'editar' || comandoNormalizado === 'modificar') {
      if (!selectedId) {
        setModalMensaje('Seleccione un proceso para entrar a edicion.');
        return;
      }
      if (form.prestado) {
        setModalMensaje('El proceso cerrado no puede pasar a modo edicion.');
        return;
      }
      setModoEdicion(true);
      setMostrarListaModal(false);
      return;
    }

    if (
      comandoNormalizado === 'asignar maestro'
      || comandoNormalizado === 'asignamaestro'
      || comandoNormalizado === 'asignarmaestro'
      || comandoNormalizado === 'asignarmestro'
      || comandoNormalizado === 'asiganarmaestro'
      || comandoNormalizado === 'programa asignarmaestro'
      || comandoNormalizado === 'programa asignarmestro'
      || comandoNormalizado === 'programa asignamaestro'
    ) {
      if (!selectedId) {
        setModalMensaje('Seleccione un proceso para asignarlo como maestro.');
        return;
      }
      setMostrarListaModal(false);
      setTimeout(() => handleAsignarMaestro(), 120);
      return;
    }

    if (comandoNormalizado === 'volver' || comandoNormalizado === 'salir') {
      setMostrarListaModal(false);
      navigate('/');
      return;
    }

    if (
      comandoNormalizado === 'buscar'
      || comandoNormalizado === 'busqueda'
      || comandoNormalizado === 'modal busqueda'
      || comandoNormalizado === 'busquedamanufactura'
      || comandoNormalizado === 'modal busquedamanufactura'
    ) {
      if (modoEdicion) {
        setModalMensaje('La búsqueda solo está disponible en modo consulta.');
        return;
      }
      setMostrarListaModal(false);
      setMostrarBusquedaModal(true);
      return;
    }

    if (comando.startsWith('/')) {
      setMostrarListaModal(false);
      navigate(comando);
      return;
    }

    setModalMensaje(`Comando no implementado: ${tarea?.ctacomando}`);
  };

  const tareasModalFiltradas = useMemo(() => {
    const esModoConsulta = !modoEdicion;
    const esModoEdicion = modoEdicion;

    return tareasModal.filter((tarea) => {
      const tienePermiso = toBooleanFlag(tarea?.tppermis);
      const esModal = toBooleanFlag(tarea?.ctamodal);
      const permiteEdicion = toBooleanFlag(tarea?.ctaedicio);
      const permiteConsulta = toBooleanFlag(tarea?.ctaconsul);

      if (!tienePermiso) return false;
      if (!esModal) return false;
      if (esModoConsulta) return permiteConsulta;
      if (esModoEdicion) return permiteEdicion;
      return false;
    });
  }, [tareasModal, modoEdicion]);

  // ── Atajo Ctrl+M para mostrar modal de tareas ──
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!mostrarListaModal && event.ctrlKey && event.key === 'm') {
        event.preventDefault();
        const tareasAMostrar = tareasUsuarioModal.filter(
          (tarea) => (
            normalizeText(String(tarea?.tarinter || tarea?.ctainterf || '').trim()) === 'manufactura'
            && toBooleanFlag(tarea?.tppermis)
          )
        );
        setTareasModal(tareasAMostrar);
        setTareaModalActivaIndex(0);
        setModalMensaje('');
        setMostrarListaModal(true);
        return;
      }

      if (!mostrarListaModal) return;

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setTareaModalActivaIndex((prev) => Math.max(0, prev - 1));
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setTareaModalActivaIndex((prev) => Math.min(tareasModalFiltradas.length - 1, prev + 1));
        return;
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        const tareaActiva = tareasModalFiltradas[tareaModalActivaIndex];
        if (tareaActiva) {
          Promise.resolve(ejecutarComandoTareaModal(tareaActiva));
        }
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        setMostrarListaModal(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mostrarListaModal, tareasUsuarioModal, tareasModalFiltradas, tareaModalActivaIndex, ejecutarComandoTareaModal]);


  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate('/dashboard');
  };

  const handleBusquedaResultados = (resultados) => {
    setProcesos(resultados);
    setFiltroSoloEnProceso(false);
    setForm({ ...initialProceso, pralmacen: sinvalmacen });
    setSelectedId('');
    setSearch('');
    setModoEdicion(false);
    setMostrarBusquedaModal(false);
  };

  return (
    <div className={`manufactura-page ${modoEdicion ? 'modo-edicion' : 'modo-consulta'}`} data-almacen={sinvalmacen}>
      <header className="manufactura-header">
        <h1>Procesos de Manufactura</h1>
        <span className="estado-badge header-almacen-badge">ALMACÉN {sinvalmacen}</span>
        <div className="manufactura-actions">
          {modoEdicion && (
            <button type="button" className="btn btn-primary" onClick={guardarProceso} disabled={loading}>
              Guardar
            </button>
          )}
          <button type="button" className="btn btn-warning" onClick={handleNuevo} disabled={loading}>
            Nuevo
          </button>
          {!modoEdicion && selectedId && !isProcesoCerrado(form) && (
            <button type="button" className="btn btn-info" onClick={handleModificar} disabled={loading}>
              Modificar
            </button>
          )}
          <button
            type="button"
            className="btn btn-info"
            onClick={handleAsignarMaestro}
            disabled={!selectedId || loading || modoEdicion}
          >
            Asignar maestro
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleCerrarProceso}
            disabled={!selectedId || loading || isProcesoCerrado(form)}
          >
            🔒 Cerrar
          </button>
          <button type="button" className="btn btn-back" onClick={goBack}>
            Volver
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setMostrarBusquedaModal(true)}
            disabled={loading || modoEdicion}
          >
            Buscar
          </button>
        </div>
      </header>

      {error && <div className="manufactura-error">{error}</div>}

      <section className="manufactura-layout">
        <aside className={`manufactura-card ${modoEdicion ? 'aside-disabled' : ''}`}>
          <h3 className="manufactura-list-title">Listado</h3>
          <input
            className="manufactura-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por folio, proceso o responsable"
            disabled={modoEdicion}
          />

          <div className="manufactura-list">
            {procesosFiltrados.map((row) => (
              <button
                key={row.prconsecu}
                type="button"
                className={`manufactura-list-item ${String(selectedId) === String(row.prconsecu) ? 'active' : ''}`}
                onClick={() => !modoEdicion && loadProceso(row.prconsecu)}
                disabled={modoEdicion}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <strong>{row.prconsecu}</strong>
                  <span>{isProcesoCerrado(row) ? '🔒' : '🔓'}</span>
                </div>
                <span>{row.prproceso} - {row.proceso_descripcion || 'Sin descripcion'}</span>
                <span>Responsable: {row.prresppro || 'N/D'}</span>
                <span>{isProcesoCerrado(row) ? 'Cerrado' : 'En proceso'}</span>
              </button>
            ))}
            {!procesosFiltrados.length && (
              <div className="manufactura-list-item">
                <span>No hay procesos registrados.</span>
              </div>
            )}
          </div>
        </aside>

        <div className="manufactura-content">
        <article className="manufactura-card" style={{ background: almacenGradients[form.pralmacen] || undefined, padding: '0.2rem 0.5rem' }}>
          <div className="manufactura-grid" style={{ gridTemplateColumns: '0.7fr 3fr 0.5fr 0.5fr 2fr 1.5fr 1.3fr' }}>
            <label>
              Folio
              <input name="prconsecu" value={form.prconsecu} disabled placeholder="Auto" />
            </label>

            <label>
              Proceso
              <select name="prproceso" value={form.prproceso} onChange={handleInputChange} disabled={!modoEdicion}>
                <option value="">Selecciona</option>
                {processOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>

            <label>
              Maestro
              <span className="estado-badge" style={{ display: 'inline-flex', marginTop: '0.35rem' }}>
                {getEtiquetaMaestro(form.prmaestro)}
              </span>
            </label>

            <label>
              Almacen
              <input name="pralmacen" value={form.pralmacen} disabled />
            </label>

            <label>
              Responsable
              <input name="prresppro" value={form.prresppro} onChange={handleInputChange} maxLength={60} disabled={!modoEdicion} />
            </label>

            <label>
              Fecha
              <input name="prfechpro" type="datetime-local" value={form.prfechpro} disabled />
            </label>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {selectedId && (
                <span className={`estado-badge ${form.prestado ? 'estado-cerrado' : 'estado-abierto'}`} style={{ fontSize: '0.75rem' }}>
                  {form.prestado ? 'Cerrado' : 'En proceso'}
                </span>
              )}
            </div>
          </div>
        </article>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
        <article className="manufactura-card" style={{ flex: '1 1 40%', minWidth: 0 }}>
          <div className="manufactura-grid">
            <label>
              Horas Hombre
              <input name="prhorahom" type="number" step="0.01" value={form.prhorahom} onChange={handleInputChange} disabled={!modoEdicion} />
            </label>

            <label>
              Costo Mano Obra
              <input name="prcostmao" type="number" step="0.01" value={form.prcostmao} onChange={handleInputChange} disabled={!modoEdicion} />
            </label>

            <label>
              Gasto Indirecto
              <input name="prgastind" type="number" step="0.01" value={form.prgastind} onChange={handleInputChange} disabled={!modoEdicion} />
            </label>
          </div>

          {/* Selector de artículos para materia prima */}
          {modoEdicion && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '0 0 0.45rem 0' }}>
              <button type="button" className="btn btn-info" onClick={handleCargarDesdeMaestro} disabled={loading}>
                Cargar
              </button>
            </div>
          )}

          {modoEdicion && (
          <div className="manufactura-articulo-row">
            <div className="manufactura-articulo-campo">
              <label htmlFor="cantidad-mp">Cantidad</label>
              <input
                id="cantidad-mp"
                ref={cantidadMPRef}
                type="text"
                className="danger-gradient-input"
                value={formatCantidad(cantidadMP)}
                onChange={handleCantidadMPChange}
                onKeyDown={handleCantidadMPKeyDown}
                placeholder="0"
                autoComplete="off"
              />
            </div>
            <div className="manufactura-articulo-campo manufactura-articulo-campo--wide">
              <label htmlFor="articulo-mp">Artículo</label>
              <div className="manufactura-articulo-search-wrapper">
                <input
                  id="articulo-mp"
                  ref={articuloMPRef}
                  type="text"
                  className="danger-gradient-input"
                  value={busquedaMP}
                  onChange={handleBusquedaMPChange}
                  onKeyDown={handleArticuloMPKeyDown}
                  onFocus={() => { setMostrarDropdownMP(true); setDropdownIndexMP(-1); }}
                  onBlur={() => setTimeout(() => { setMostrarDropdownMP(false); setDropdownIndexMP(-1); }, 120)}
                  placeholder="Escribe clave o descripción..."
                  autoComplete="off"
                />
                {mostrarDropdownMP && articulosFiltradosMP.length > 0 && (
                  <div className="articulo-search-dropdown">
                    {articulosFiltradosMP.map((a, idx) => (
                      <button
                        type="button"
                        key={a.carclave}
                        className={`articulo-option ${dropdownIndexMP === idx ? 'active' : ''}`}
                        onMouseEnter={() => setDropdownIndexMP(idx)}
                        onMouseDown={() => agregarDetalleMP(a)}
                      >
                        [{new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(inventarioAlmacen[a.carclave] ?? 0))}] {a.cardescri}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          )}

          {/* Grid esdvenar */}
          <div className="manufactura-detail-grid manufactura-detail-grid--fixed" style={{ height: '448px', maxHeight: '448px' }}>
            <table className="manufactura-detail-table manufactura-detail-table--wide">
              <thead>
                <tr>
                  <th>🗑️</th>
                  <th>DESCRIPCION</th>
                  <th>MEDIDA</th>
                  <th>VACANTIDA</th>
                  <th>VAPRECUNI</th>
                  <th>TOTAL</th>
                  <th>VAFECHHOR</th>
                  <th>VATIPOPRE</th>
                  <th>VACOSTVEN</th>
                  <th>VAALMACEN</th>
                  <th>VAINVEFIN</th>
                  {Array.from({ length: 10 }, (_, i) => (
                    <th key={`mp-head-precio-${i + 1}`}>{`VAPRECIO${i + 1}`}</th>
                  ))}
                  <th>VACANTDEV</th>
                  <th>VAFEHODEV</th>
                  <th>VAOBSERVA</th>
                  <th>VAPROCESO</th>
                  <th>VASTOCK</th>
                  <th>VAMONEDERO</th>
                  <th>VAIEPS</th>
                  <th>VACANTIDA1</th>
                  <th>VAIVA1</th>
                  {Array.from({ length: 10 }, (_, i) => (
                    <th key={`mp-head-cantes-${i + 1}`}>{`VACANTES${i + 1}`}</th>
                  ))}
                  <th>VACONSECU</th>
                  <th>VACONSVEN</th>
                  <th>VAARTICUL</th>
                  <th>VAIVA</th>
                  <th>VADESCUEN</th>
                </tr>
              </thead>
              <tbody>
                {detallesMP.length === 0 ? (
                  <tr><td colSpan="45" style={{ textAlign: 'center', color: '#999' }}>Sin artículos de materia prima</td></tr>
                ) : detallesMP.map((det, idx) => {
                  const total = toNumber(det.vacantida) * toNumber(det.vaprecuni);
                  return (
                    <tr key={det.idLocal || `mp-${idx}`}>
                      <td>{modoEdicion && <button type="button" className="btn-icon-delete" onClick={() => eliminarDetalleMP(idx)}>🗑️</button>}</td>
                      <td>{det.cardescri || det.vaarticul}</td>
                      <td>{det.cumdescri || '-'}</td>
                      <td>
                        {modoEdicion ? (
                          <input
                            type="number"
                            step="0.01"
                            value={det.vacantida ?? ''}
                            onChange={(event) => actualizarDetalleMP(idx, 'vacantida', event.target.value)}
                          />
                        ) : formatMoney(det.vacantida)}
                      </td>
                      <td>{formatMoney(det.vaprecuni)}</td>
                      <td>{formatMoney(total)}</td>
                      <td>{formatDateTimeCell(det.vafechhor)}</td>
                      <td>{det.vatipopre || '-'}</td>
                      <td>{formatMoney(det.vacostven)}</td>
                      <td>{det.vaalmacen || form.pralmacen || '-'}</td>
                      <td>{formatMoney(det.vainvefin)}</td>
                      {Array.from({ length: 10 }, (_, i) => (
                        <td key={`mp-precio-${det.idLocal || idx}-${i + 1}`}>{formatMoney(det[`vaprecio${i + 1}`])}</td>
                      ))}
                      <td>{formatMoney(det.vacantdev)}</td>
                      <td>{formatDateTimeCell(det.vafehodev)}</td>
                      <td>{det.vaobserva || '-'}</td>
                      <td>{formatBoolCell(det.vaproceso)}</td>
                      <td>{formatBoolCell(det.vastock)}</td>
                      <td>{formatMoney(det.vamonedero)}</td>
                      <td>{formatMoney(det.vaieps)}</td>
                      <td>{formatMoney(det.vacantida1)}</td>
                      <td>{formatMoney(det.vaiva1)}</td>
                      {Array.from({ length: 10 }, (_, i) => (
                        <td key={`mp-cantes-${det.idLocal || idx}-${i + 1}`}>{formatMoney(det[`vacantes${i + 1}`])}</td>
                      ))}
                      <td>{det.vaconsecu ?? '-'}</td>
                      <td>{det.vaconsven ?? selectedId ?? '-'}</td>
                      <td>{det.vaarticul || '-'}</td>
                      <td>{formatMoney(det.vaiva)}</td>
                      <td>{formatMoney(det.vadescuen)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>

        <div style={{ flex: '1 1 45%', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <article className="manufactura-card">
          <h3 className="manufactura-form-title">Resultados</h3>
          <div className="manufactura-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', gridAutoRows: 'minmax(52px, auto)' }}>
            <label>
              Kg Mat Prima
              <input name="prkgmatpr" type="number" step="0.01" value={form.prkgmatpr} onChange={handleInputChange} disabled />
            </label>

            <label>
              Kg Producidos
              <input name="prkgprocd" type="number" step="0.01" value={form.prkgprocd} onChange={handleInputChange} disabled />
            </label>

            <label>
              Kg Merma
              <input name="prkgmerma" type="number" step="0.01" value={form.prkgmerma} onChange={handleInputChange} disabled />
            </label>

            <label>
              Pre 1
              <input name="prprprec1" type="number" step="0.01" value={form.prprprec1} onChange={handleInputChange} disabled />
            </label>

            <label>
              Costo de Mat Prima
              <input name="prcomatpr" type="number" step="0.01" value={form.prcomatpr} onChange={handleInputChange} disabled />
            </label>

            <label>
              Costo del Producto
              <input name="prprecven" type="number" step="0.01" value={form.prprecven} onChange={handleInputChange} disabled />
            </label>

            <label>
              Rendimiento
              <input name="prrendimi" type="number" step="0.01" value={form.prrendimi} onChange={handleInputChange} disabled />
            </label>

            <label>
              Pre 5
              <input name="prprprec5" type="number" step="0.01" value={form.prprprec5} onChange={handleInputChange} disabled />
            </label>
          </div>
        </article>

        <article className="manufactura-card">

          {modoEdicion && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '0 0 0.45rem 0' }}>
              <button type="button" className="btn btn-info" onClick={handleCostos} disabled={loading || detallesPR.length === 0}>
                Costos
              </button>
            </div>
          )}

          {/* Selector de artículos para proceso */}
          {modoEdicion && (
          <div className="manufactura-articulo-row">
            <div className="manufactura-articulo-campo">
              <label htmlFor="cantidad-pr">Cantidad</label>
              <input
                id="cantidad-pr"
                ref={cantidadPRRef}
                type="text"
                className="danger-gradient-input"
                value={formatCantidad(cantidadPR)}
                onChange={handleCantidadPRChange}
                onKeyDown={handleCantidadPRKeyDown}
                placeholder="0"
                autoComplete="off"
              />
            </div>
            <div className="manufactura-articulo-campo manufactura-articulo-campo--wide">
              <label htmlFor="articulo-pr">Artículo</label>
              <div className="manufactura-articulo-search-wrapper">
                <input
                  id="articulo-pr"
                  ref={articuloPRRef}
                  type="text"
                  className="danger-gradient-input"
                  value={busquedaPR}
                  onChange={handleBusquedaPRChange}
                  onKeyDown={handleArticuloPRKeyDown}
                  onFocus={() => { setMostrarDropdownPR(true); setDropdownIndexPR(-1); }}
                  onBlur={() => setTimeout(() => { setMostrarDropdownPR(false); setDropdownIndexPR(-1); }, 120)}
                  placeholder="Escribe clave o descripción..."
                  autoComplete="off"
                />
                {mostrarDropdownPR && articulosFiltradosPR.length > 0 && (
                  <div className="articulo-search-dropdown">
                    {articulosFiltradosPR.map((a, idx) => (
                      <button
                        type="button"
                        key={a.carclave}
                        className={`articulo-option ${dropdownIndexPR === idx ? 'active' : ''}`}
                        onMouseEnter={() => setDropdownIndexPR(idx)}
                        onMouseDown={() => agregarDetallePR(a)}
                      >
                        [{new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(inventarioAlmacen[a.carclave] ?? 0))}] {a.cardescri}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          )}

          {/* Grid esdcomar */}
          <div className="manufactura-detail-grid manufactura-detail-grid--fixed" style={{ height: '280px', maxHeight: '280px' }}>
            <table className="manufactura-detail-table manufactura-detail-table--wide">
              <thead>
                <tr>
                  <th>🗑️</th>
                  <th>ARTICULO &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; MANUFACTURADO</th>
                  <th>MED</th>
                  <th>ALM</th>
                  <th>CANTIDAD</th>
                  <th>COSTO</th>
                  <th>IMPORTE</th>
                  <th>INV ANT</th>
                  <th>COST ANT</th>
                  <th>INV ACT</th>
                  <th>COST ACT</th>
                  <th>INV FIN</th>
                  <th>FECHA</th>
                  <th>ESTADO</th>
                  <th>VALIDADO</th>
                  <th>OBSERVA</th>
                  <th>CONSCOM</th>
                  <th>CLAVE</th>
                  <th>IVA</th>
                  <th>FLETE</th>
                </tr>
              </thead>
              <tbody>
                {detallesPR.length === 0 ? (
                  <tr><td colSpan="19" style={{ textAlign: 'center', color: '#999' }}>Sin artículos de proceso</td></tr>
                ) : detallesPR.map((det, idx) => (
                  <tr key={det._rowId || `pr-${idx}`}>
                    <td>{modoEdicion && <button type="button" className="btn-icon-delete" onClick={() => eliminarDetallePR(idx)}>🗑️</button>}</td>
                    <td>{det.cardescri || det.caarticul}</td>
                    <td>{det.cumdescri || '-'}</td>
                    <td>{det.caalmacen || form.pralmacen || '-'}</td>
                    <td>
                      {modoEdicion ? (
                        <input
                          type="number"
                          step="0.01"
                          value={det.cacantida ?? ''}
                          onChange={(event) => actualizarDetallePR(idx, 'cacantida', event.target.value)}
                        />
                      ) : formatMoney(det.cacantida)}
                    </td>
                    <td>
                      {modoEdicion ? (
                        <input
                          type="number"
                          step="0.01"
                          value={det.cacostuni ?? ''}
                          onChange={(event) => actualizarDetallePR(idx, 'cacostuni', event.target.value)}
                        />
                      ) : formatMoney(det.cacostuni)}
                    </td>
                    <td>{formatMoney(det.caimporte)}</td>
                    <td>{formatMoney(det.cainveant)}</td>
                    <td>{formatMoney(det.cacostant)}</td>
                    <td>{formatMoney(det.cainveact)}</td>
                    <td>{formatMoney(det.cacostact)}</td>
                    <td>{formatMoney(det.cainvefin)}</td>
                    <td>{formatDateTimeCell(det.cafechhor)}</td>
                    <td>{det.caestado ? 'Si' : 'No'}</td>
                    <td>{det.cavalidad ? 'Si' : 'No'}</td>
                    <td>{det.caobserva || '-'}</td>
                    <td>{det.caconscom ?? selectedId ?? '-'}</td>
                    <td>{det.caarticul || '-'}</td>
                    <td>{formatMoney(det.caiva)}</td>
                    <td>{formatMoney(det.cacostfle)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        </div>
        </div>
        </div>
      </section>

      {loading && <div className="manufactura-loading">Procesando...</div>}

      {mostrarListaModal && (
        <div className="manufactura-tareas-modal-overlay">
          <div className="manufactura-tareas-modal-panel" role="dialog" aria-modal="true" aria-label="Tareas Modal Manufactura">
            <div className="manufactura-tareas-modal-header">
              <strong>
                Tareas Modal ({modoEdicion ? 'Edición' : 'Consulta'})
              </strong>
            </div>

            <p className="manufactura-tareas-modal-ayuda">
              ↑ ↓ para navegar · Enter para ejecutar comando · Esc para cancelar
            </p>

            {tareasModalFiltradas.length === 0 ? (
              <p className="manufactura-tareas-modal-empty">No hay tareas disponibles para este modo.</p>
            ) : (
              <ul className="manufactura-tareas-modal-items">
                {tareasModalFiltradas.map((tarea, index) => (
                  <li
                    key={`${tarea.codtare}-${tarea.tpconsec}`}
                    className={tareaModalActivaIndex === index ? 'active' : ''}
                    onMouseEnter={() => setTareaModalActivaIndex(index)}
                  >
                    <span className="manufactura-tarea-codigo">{tarea.codtare}</span> - {tarea.tarea_nombre}
                    {tarea.ctacomando ? ` (${tarea.ctacomando})` : ''}
                  </li>
                ))}
              </ul>
            )}

            {modalMensaje && <p className="manufactura-tareas-modal-error">⚠️ {modalMensaje}</p>}
          </div>
        </div>
      )}

      <BusquedaProcesoModal
        isOpen={mostrarBusquedaModal}
        onClose={() => setMostrarBusquedaModal(false)}
        onResultados={handleBusquedaResultados}
        almacenUsuario={sinvalmacen}
      />
    </div>
  );
}
