import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { articulosAPI, comprasAPI, detallesCompraAPI, proveedoresAPI } from '../api';
import tareasAPI from '../api/tareas';
import BusquedaCompraModal from '../components/compras/BusquedaCompraModal';
import PagarCompraModal from '../components/compras/PagarCompraModal';
import { useAuthStore } from '../store/authStore';
import { useComprasStore } from '../store/comprasStore';
import '../styles/compras/compras.css';

const initialCompra = {
  coconsecu: '',
  cofactura: '',
  coprovedo: '',
  cofechcom: '',
  cofechfac: '',
  cosituaci: true,
  coestado: false,
  coalmacen: 'A',
  comontiva: '0.00',
  coimporte: '0.00',
  cosaldo: '0.00',
  cotipodoc: 'C',
  coobserva: '',
};

const extractList = (source) => {
  const payload = source?.data ?? source;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const normalizeText = (value) => String(value ?? '')
  .toLowerCase()
  .replace(/ñ/g, 'n')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '');

const toBooleanFlag = (value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 't' || normalized === 'yes' || normalized === 'si';
  }
  return false;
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

const toNumber = (value, fallback = 0) => {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;

  const raw = String(value).trim();
  if (!raw) return fallback;

  // Support values like "1,234.56", "1234,56" and plain numeric text.
  const normalized = raw
    .replace(/\s+/g, '')
    .replace(/\$(?=\d)/g, '')
    .replace(/,(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const calculateDetalleImporte = (row) => {
  const cantidad = toNumber(row?.cacantida);
  const costo = toNumber(row?.cacostuni);
  const hasBaseData = [cantidad, costo].some((n) => n !== 0);
  if (hasBaseData) {
    return cantidad * costo;
  }
  return toNumber(row?.caimporte);
};

const calculateCaiva = (cacostuni, cariva) => {
  const tasa = toNumber(cariva) / 100;
  if (tasa <= 0) return 0;
  return Math.round(((toNumber(cacostuni) * tasa) / (tasa + 1)) * 10000) / 10000;
};

const toInputDate = (value) => {
  if (!value) return '';
  const text = String(value).trim();
  return text.length >= 10 ? text.slice(0, 10) : '';
};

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

const formatMoney = (value) => toNumber(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const getDetalleCompraId = (row) => {
  const directId = String(row?.caconscom ?? row?.caconscom_id ?? '').trim();
  if (directId) return directId;

  const compositePk = String(row?.pk ?? '').trim();
  if (!compositePk) return '';

  const match = compositePk.match(/^\[\s*"([^"]+)"/);
  return match?.[1] ? String(match[1]).trim() : '';
};

const buildDetalleRowId = (row, index = 0) => {
  const compraId = String(getDetalleCompraId(row) || 'tmp');
  const articulo = String(row?.caarticul || '');
  const almacen = String(row?.caalmacen || row?.ca || 'A');
  return `${compraId}|${articulo}|${almacen}|${index}`;
};

const fetchAllProveedores = async () => {
  const collected = [];
  let page = 1;
  let hasNextPage = true;
  const visitedPages = new Set();

  while (hasNextPage) {
    if (visitedPages.has(page)) break;
    visitedPages.add(page);

    const response = await proveedoresAPI.getAll({ page });
    const payload = response?.data ?? response;
    const list = Array.isArray(payload) ? payload : (payload?.results || []);

    collected.push(...list);

    if (Array.isArray(payload) || !payload?.next) {
      hasNextPage = false;
    } else {
      const nextUrl = String(payload.next || '');
      const match = nextUrl.match(/[?&]page=(\d+)/i);
      const nextPage = Number(match?.[1]);
      page = Number.isFinite(nextPage) && nextPage > 0 ? nextPage : page + 1;
    }
  }

  return collected;
};

const fetchAllArticulos = async () => {
  const collected = [];
  let requestParams = { limit: 300 };
  let hasNextPage = true;

  while (hasNextPage) {
    const response = await articulosAPI.getAll(requestParams);
    const payload = response?.data ?? response;
    const list = extractList(payload);
    collected.push(...list);

    if (!payload?.next) {
      hasNextPage = false;
      continue;
    }

    const nextUrl = String(payload.next || '');
    const limitMatch = nextUrl.match(/[?&]limit=(\d+)/i);
    const offsetMatch = nextUrl.match(/[?&]offset=(\d+)/i);
    const pageMatch = nextUrl.match(/[?&]page=(\d+)/i);
    const nextParams = {};

    if (limitMatch) nextParams.limit = Number(limitMatch[1]);
    if (offsetMatch) nextParams.offset = Number(offsetMatch[1]);
    if (pageMatch) nextParams.page = Number(pageMatch[1]);

    requestParams = Object.keys(nextParams).length > 0 ? nextParams : null;
    if (!requestParams) {
      hasNextPage = false;
    }
  }

  return collected;
};

const fetchAllDetallesCompra = async () => {
  const collected = [];
  let page = 1;
  let hasNextPage = true;
  const visitedPages = new Set();

  while (hasNextPage) {
    if (visitedPages.has(page)) break;
    visitedPages.add(page);

    const response = await detallesCompraAPI.getAll({ page });
    const payload = response?.data ?? response;
    const list = extractList(payload);
    collected.push(...list);

    if (Array.isArray(payload) || !payload?.next) {
      hasNextPage = false;
    } else {
      const nextUrl = String(payload.next || '');
      const match = nextUrl.match(/[?&]page=(\d+)/i);
      const nextPage = Number(match?.[1]);
      page = Number.isFinite(nextPage) && nextPage > 0 ? nextPage : page + 1;
    }
  }

  return collected;
};

export default function Compras() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const almacenGlobal = useComprasStore((state) => state.almacenGlobal) || 'A';
  const { initAlmacen, clearAlmacen } = useComprasStore();

  const [loading, setLoading] = useState(false);
  const [loadingCatalogos, setLoadingCatalogos] = useState(false);
  const [loadingProveedores, setLoadingProveedores] = useState(false);
  const [loadingProveedoresRemoto, setLoadingProveedoresRemoto] = useState(false);
  const [loadingArticulos, setLoadingArticulos] = useState(false);
  const [loadingArticulosRemoto, setLoadingArticulosRemoto] = useState(false);
  const [error, setError] = useState('');
  const [compras, setCompras] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [proveedoresRemotos, setProveedoresRemotos] = useState([]);
  const [articulos, setArticulos] = useState([]);
  const [articulosRemotos, setArticulosRemotos] = useState([]);
  const [detallesCompraCache, setDetallesCompraCache] = useState([]);

  const [compra, setCompra] = useState(initialCompra);
  const [detalles, setDetalles] = useState([]);

  const [searchCompra, setSearchCompra] = useState('');
  const [selectedCompra, setSelectedCompra] = useState('');
  const [filtroSoloEnProceso, setFiltroSoloEnProceso] = useState(true);

  const [proveedorBusqueda, setProveedorBusqueda] = useState('');
  const [mostrarProveedores, setMostrarProveedores] = useState(false);
  const [proveedorIndex, setProveedorIndex] = useState(-1);

  const [articuloBusqueda, setArticuloBusqueda] = useState('');
  const [mostrarArticulos, setMostrarArticulos] = useState(false);
  const [articuloIndex, setArticuloIndex] = useState(-1);
  const [cantidadInput, setCantidadInput] = useState('1.00');
  const [detalleDraft, setDetalleDraft] = useState({
    ca: '',
    caarticul: '',
    cacantida: '1',
    cainveant: '0',
    cacostant: '0',
    cainveact: '0',
    cacostact: '0',
    cainvefin: '0',
    cafechhor: '',
    cacostuni: '0',
    caiva: '0',
    cacostfle: '0',
    caestado: false,
    caalmacen: 'A',
    caobserva: '',
  });
  const cantidadInputRef = useRef(null);
  const articuloInputRef = useRef(null);
  const consecutivoInputRef = useRef(null);

  const [validacionModalOpen, setValidacionModalOpen] = useState(false);
  const [detalleAValidar, setDetalleAValidar] = useState(null);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [tareasUsuarioModal, setTareasUsuarioModal] = useState([]);
  const [tareasModal, setTareasModal] = useState([]);
  const [mostrarListaModal, setMostrarListaModal] = useState(false);
  const [tareaModalActivaIndex, setTareaModalActivaIndex] = useState(0);
  const [modalMensaje, setModalMensaje] = useState('');
  const [mostrarBusquedaModal, setMostrarBusquedaModal] = useState(false);
  const [mostrarPagarModal, setMostrarPagarModal] = useState(false);

  const buildCompraPayload = () => {
    const rawIVA = puedeRecalcular ? totalesDetalle.iva : toNumber(compra.comontiva);
    const rawTotal = puedeRecalcular ? totalesDetalle.importe : toNumber(compra.coimporte);
    const rawSaldo = puedeRecalcular ? totalesDetalle.saldo : toNumber(compra.cosaldo);

    const payloadCompra = {
      cofactura: (compra.cofactura || '').trim(),
      coprovedo: compra.coprovedo,
      cofechcom: toServerDateTime(compra.cofechcom),
      cofechfac: compra.cofechfac || null,
      cosituaci: Boolean(compra.cosituaci),
      coestado: Boolean(compra.coestado),
      coalmacen: (almacenGlobal || user?.usualmac || 'A').toUpperCase().slice(0, 1),
      comontiva: rawIVA.toFixed(2),
      coimporte: rawTotal.toFixed(2),
      cosaldo: rawSaldo.toFixed(2),
      cotipodoc: 'C',
      coobserva: compra.coobserva || null,
    };

    if (compra.coconsecu) {
      payloadCompra.coconsecu = compra.coconsecu;
    }

    return payloadCompra;
  };

  const buildDetallesPayload = (coconsecu) => detalles.map((row) => ({
    caconscom: coconsecu,
    caarticul: row.caarticul,
    caalmacen: (row.caalmacen || compra.coalmacen || 'A').toUpperCase().slice(0, 1),
    cacantida: row.cacantida,
    cacostuni: row.cacostuni,
    caiva: row.caiva,
    cacostfle: row.cacostfle,
    caobserva: row.caobserva || null,
    caestado: Boolean(row.caestado),
    cavalidad: Boolean(row.cavalidad),
  }));

  const validateCloseCompra = () => {
    if (!modoEdicion) return 'El cierre de compra solo esta disponible en modo edicion.';
    if (compra.coestado) return 'La compra ya esta cerrada.';
    if (!String(compra.coprovedo || '').trim()) return 'Selecciona un proveedor para cerrar la compra.';
    if (!String(compra.cofactura || '').trim()) return 'Captura la factura antes de cerrar la compra.';
    if (detalles.length === 0) return 'Debes registrar al menos un articulo para cerrar la compra.';

    const detalleSinValidar = detalles.find((row) => !Boolean(row.cavalidad));
    if (detalleSinValidar) {
      const articulo = detalleSinValidar.articulo_descripcion || detalleSinValidar.caarticul || 'sin clave';
      return `Todos los articulos del grid deben estar validados. Pendiente: ${articulo}.`;
    }

    return '';
  };

  const persistCompraData = async () => {
    const payloadCompra = buildCompraPayload();
    let coconsecu = compra.coconsecu;

    if (coconsecu) {
      const response = await comprasAPI.update(coconsecu, payloadCompra);
      void (response?.data ?? response);
    } else {
      const response = await comprasAPI.create(payloadCompra);
      const savedCompra = response?.data ?? response;
      coconsecu = String(savedCompra?.coconsecu || payloadCompra.coconsecu || '');
    }

    await detallesCompraAPI.replaceByCompra(coconsecu, buildDetallesPayload(coconsecu));
    return coconsecu;
  };

  const filteredCompras = useMemo(() => {
    const term = normalizeText(searchCompra);
    return compras.filter((row) => {
      if (filtroSoloEnProceso && toBooleanFlag(row.coestado)) return false;
      if (!term) return true;
      const searchable = normalizeText(`${row.coconsecu} ${row.cofactura} ${row.proveedor_nombre || ''}`);
      return searchable.includes(term);
    });
  }, [compras, searchCompra, filtroSoloEnProceso]);

  const proveedoresFiltrados = useMemo(() => {
    const term = normalizeText(proveedorBusqueda.trim());
    const source = proveedores.length > 0 ? proveedores : proveedoresRemotos;
    if (!term) return source;
    return source
      .filter((row) => normalizeText(`${row.cprclave} ${row.cprnombre} ${row.cprrfc || ''} ${row.cprtelefo || ''} ${row.cpremail || ''}`).includes(term));
  }, [proveedores, proveedoresRemotos, proveedorBusqueda]);

  const articulosFiltrados = useMemo(() => {
    const source = articulos.length > 0 ? articulos : articulosRemotos;
    const term = normalizeText(articuloBusqueda.trim());
    if (!term) return source.slice(0, 40);

    const tokens = term.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return source.slice(0, 40);

    return source
      .filter((row) => {
        const clave = normalizeText(row.carclave || '');
        const descripcion = normalizeText(row.cardescri || '');
        const searchable = `${clave} ${descripcion}`;
        return tokens.every((token) => searchable.includes(token));
      })
      .slice(0, 40);
  }, [articulos, articulosRemotos, articuloBusqueda]);

  const totalesDetalle = useMemo(() => {
    const iva = detalles.reduce((acc, row) => acc + (toNumber(row.cacantida) * toNumber(row.caiva)), 0);
    const flete = detalles.reduce((acc, row) => acc + (toNumber(row.cacantida) * toNumber(row.cacostfle)), 0);
    const subtotal = detalles.reduce((acc, row) => acc + calculateDetalleImporte(row), 0);
    return { importe: subtotal, iva, flete, saldo: subtotal };
  }, [detalles]);

  const cantidadCapturaValida = useMemo(() => {
    const cantidadNormalizada = normalizeCantidad(cantidadInput).replace(/\.$/, '');
    return Number(cantidadNormalizada || 0) > 0;
  }, [cantidadInput]);

  const tareasModalFiltradas = useMemo(() => {
    const esModoConsulta = !modoEdicion;
    const esModoEdicion = modoEdicion;

    return tareasModal.filter((tarea) => {
      const esModal = toBooleanFlag(tarea?.ctamodal);
      const permiteEdicion = toBooleanFlag(tarea?.ctaedicio);
      const permiteConsulta = toBooleanFlag(tarea?.ctaconsul);

      if (!esModal) return false;
      if (esModoConsulta) return permiteConsulta;
      if (esModoEdicion) return permiteEdicion;
      return false;
    });
  }, [tareasModal, modoEdicion]);

  const puedeRecalcular = modoEdicion && !compra.coestado;

  // --- Validaciones de edición por tipo de documento y almacén ---
  const esAlmacenAjeno = compra.coconsecu && compra.coalmacen && compra.coalmacen !== almacenGlobal;
  const esTipoNoEditable = ['I', 'M'].includes(compra.cotipodoc);
  const esTraspaso = compra.cotipodoc === 'T';
  // En modo traspaso solo se permite validar artículos y cerrar compra
  const camposDeshabilitados = !modoEdicion || esTraspaso;

  const displayFlete = formatMoney(totalesDetalle.flete);
  const displayIVA = puedeRecalcular ? formatMoney(totalesDetalle.iva) : formatMoney(compra.comontiva);
  const displayTotal = puedeRecalcular ? formatMoney(totalesDetalle.importe) : formatMoney(compra.coimporte);
  const displaySaldo = puedeRecalcular ? formatMoney(totalesDetalle.saldo) : formatMoney(compra.cosaldo);

  const estadoCompraEtiqueta = compra.coestado ? 'CERRADA' : 'EN PROCESO';
  const estadoCompraClase = compra.coestado ? 'estado-cerrada' : 'estado-proceso';

  useEffect(() => {
    const cargarCatalogos = async () => {
      setLoadingCatalogos(true);
      setError('');
      try {
        const respCompras = await comprasAPI.getAll({ limit: 200 });
        setCompras(extractList(respCompras));

        setLoadingArticulos(true);
        try {
          const articulosList = await fetchAllArticulos();
          setArticulos(articulosList);
          setArticulosRemotos([]);
        } catch {
          setArticulos([]);
          setArticulosRemotos([]);
        } finally {
          setLoadingArticulos(false);
        }

        setLoadingProveedores(true);
        try {
          const proveedoresList = await fetchAllProveedores();
          setProveedores(proveedoresList);
          setProveedoresRemotos([]);
        } catch {
          setProveedores([]);
        } finally {
          setLoadingProveedores(false);
        }

        try {
          const detallesList = await fetchAllDetallesCompra();
          setDetallesCompraCache(detallesList);
        } catch {
          setDetallesCompraCache([]);
        }
      } catch (err) {
        setError(err?.response?.data?.detail || 'No fue posible cargar los catalogos de compras.');
      } finally {
        setLoadingCatalogos(false);
      }
    };

    cargarCatalogos();
  }, []);

  useEffect(() => {
    const cargarTareasModal = async () => {
      try {
        const response = await tareasAPI.getMisTareas();
        const lista = extractList(response).filter((permiso) => Boolean(permiso?.tppermis));
        setTareasUsuarioModal(lista);
        setTareasModal(lista);
      } catch (err) {
        console.error('Error cargando tareas del usuario para modal:', err);
        setTareasUsuarioModal([]);
        setTareasModal([]);
      }
    };

    cargarTareasModal();
  }, []);

  useEffect(() => {
    if (!mostrarListaModal) return;
    setTareaModalActivaIndex(0);
    setModalMensaje('');
  }, [mostrarListaModal, modoEdicion]);

  useEffect(() => {
    if (!mostrarListaModal && !validacionModalOpen && !mostrarBusquedaModal && !mostrarPagarModal) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mostrarListaModal, validacionModalOpen, mostrarBusquedaModal, mostrarPagarModal]);

  // Initialize global almacén context when user data becomes available
  useEffect(() => {
    if (user?.usualmac) {
      initAlmacen(user.usualmac);
    }
  }, [user?.usualmac, initAlmacen]);

  // Cleanup only on unmount – never reset modoEdicion on dependency changes
  useEffect(() => {
    return () => {
      setModoEdicion(false);
      clearAlmacen();
    };
  }, [clearAlmacen]);

  useEffect(() => {
    const term = proveedorBusqueda.trim();
    if (!mostrarProveedores) return;
    if (proveedores.length > 0) return;
    if (!term) {
      setProveedoresRemotos([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setLoadingProveedoresRemoto(true);
      try {
        const response = await proveedoresAPI.getAll({ search: term, page: 1 });
        const list = extractList(response);
        setProveedoresRemotos(list);
      } catch {
        setProveedoresRemotos([]);
      } finally {
        setLoadingProveedoresRemoto(false);
      }
    }, 220);

    return () => clearTimeout(timeoutId);
  }, [proveedorBusqueda, mostrarProveedores, proveedores.length]);

  useEffect(() => {
    if (!mostrarArticulos) return;
    if (articulos.length > 0) return;

    const term = articuloBusqueda.trim();
    const timeoutId = setTimeout(async () => {
      setLoadingArticulosRemoto(true);
      try {
        const params = term ? { search: term, page: 1 } : { page: 1 };
        const response = await articulosAPI.getAll(params);
        setArticulosRemotos(extractList(response));
      } catch {
        setArticulosRemotos([]);
      } finally {
        setLoadingArticulosRemoto(false);
      }
    }, 220);

    return () => clearTimeout(timeoutId);
  }, [articuloBusqueda, mostrarArticulos, articulos.length]);

  const getProveedorDisplay = (clave) => {
    const item = proveedores.find((p) => String(p.cprclave) === String(clave));
    if (!item) return clave || '';
    return `${item.cprclave} - ${item.cprnombre || ''}`.trim();
  };

  // Re-set proveedor display when proveedores catalog finishes loading
  useEffect(() => {
    if (proveedores.length > 0 && compra.coprovedo) {
      setProveedorBusqueda(getProveedorDisplay(compra.coprovedo));
    }
  }, [proveedores.length, compra.coprovedo]);

  const getArticuloDescripcion = (detalle) => {
    const descripcionDetalle = String(
      detalle?.articulo_descripcion
      || detalle?.cardescri
      || detalle?.caarticul?.cardescri
      || ''
    ).trim();
    if (descripcionDetalle) return descripcionDetalle;

    const clave = typeof detalle?.caarticul === 'object' ? detalle?.caarticul?.carclave : detalle?.caarticul;
    const item = [...articulos, ...articulosRemotos].find((a) => String(a.carclave) === String(clave));
    const descripcionCatalogo = String(item?.cardescri || '').trim();
    if (descripcionCatalogo) return descripcionCatalogo;

    return String(clave || '');
  };

  const getArticuloUnidad = (detalle) => {
    const unidadDetalle = String(
      detalle?.articulo_unidad
      || detalle?.cumdescri
      || detalle?.cmudescri
      || detalle?.unidad_nombre
      || detalle?.caarticul?.carunimed?.cumdescri
      || ''
    ).trim();
    if (unidadDetalle) return unidadDetalle;

    const clave = typeof detalle?.caarticul === 'object' ? detalle?.caarticul?.carclave : detalle?.caarticul;
    const item = [...articulos, ...articulosRemotos].find((a) => String(a.carclave) === String(clave));
    const unidadCatalogo = String(item?.unidad_nombre || item?.carunimed?.cumdescri || item?.carunimed || '').trim();
    if (unidadCatalogo) return unidadCatalogo;

    return '';
  };

  const loadCompra = async (coconsecu, fallbackCompra = null) => {
    const compraIdRaw = String(coconsecu ?? '');
    const compraId = compraIdRaw.trim().toUpperCase();
    if (!compraIdRaw) return;
    setLoading(true);
    setError('');
    try {
      // Be resilient: if any endpoint fails, still render what is available.
      const [detalleResult, searchResult] = await Promise.allSettled([
        detallesCompraAPI.getByCompra(compraIdRaw),
        comprasAPI.getAll({ search: compraId, limit: 50 }),
      ]);

      const candidates = searchResult.status === 'fulfilled'
        ? extractList(searchResult.value)
        : [];
      const data = candidates.find((item) => String(item?.coconsecu || '').trim().toUpperCase() === compraId)
        || fallbackCompra
        || compras.find((item) => String(item?.coconsecu || '').trim().toUpperCase() === compraId)
        || null;

      if (!data) {
        throw new Error(`No se encontro la compra ${compraId}.`);
      }

      const detalleRowsRaw = detalleResult.status === 'fulfilled'
        ? extractList(detalleResult.value)
        : (detallesCompraCache.length > 0 ? detallesCompraCache : await fetchAllDetallesCompra());

      const rows = detalleRowsRaw.filter((row) => {
        const rowCompraId = String(getDetalleCompraId(row) || '').trim().toUpperCase();
        return rowCompraId === compraId;
      });

      const normalizedRows = await Promise.all(rows.map(async (row) => {
        const key = typeof row?.caarticul === 'object' ? row?.caarticul?.carclave : row?.caarticul;
        const descripcionDirecta = String(
          row?.articulo_descripcion
          || row?.cardescri
          || row?.caarticul?.cardescri
          || ''
        ).trim();
        const unidadDirecta = String(
          row?.articulo_unidad
          || row?.cumdescri
          || row?.cmudescri
          || row?.unidad_nombre
          || row?.caarticul?.carunimed?.cumdescri
          || ''
        ).trim();

        if (descripcionDirecta) {
          return {
            ...row,
            caarticul: String(key || ''),
            articulo_descripcion: descripcionDirecta,
            articulo_unidad: unidadDirecta,
          };
        }

        const foundLocal = [...articulos, ...articulosRemotos].find((it) => String(it.carclave) === String(key));
        if (foundLocal?.cardescri) {
          return {
            ...row,
            caarticul: String(key || ''),
            articulo_descripcion: String(foundLocal.cardescri),
            articulo_unidad: String(foundLocal.unidad_nombre || foundLocal?.carunimed?.cumdescri || foundLocal?.carunimed || unidadDirecta || ''),
          };
        }

        try {
          const respArticulo = await articulosAPI.getById(key);
          const articuloPayload = respArticulo?.data ?? respArticulo;
          const descApi = String(articuloPayload?.cardescri || '').trim();
          const unidadApi = String(articuloPayload?.unidad_nombre || articuloPayload?.carunimed?.cumdescri || articuloPayload?.carunimed || unidadDirecta || '').trim();
          return {
            ...row,
            caarticul: String(key || ''),
            articulo_descripcion: descApi,
            articulo_unidad: unidadApi,
          };
        } catch {
          return {
            ...row,
            caarticul: String(key || ''),
            articulo_descripcion: '',
            articulo_unidad: unidadDirecta,
          };
        }
      }));

      const normalizedNumericRows = normalizedRows.map((row) => {
        const cantidad = toNumber(row?.cacantida ?? row?.cantidad);
        const costo = toNumber(row?.cacostuni ?? row?.costo);
        const flete = toNumber(row?.cacostfle ?? row?.flete);

        // Buscar cariva del artículo en el catálogo local
        const artKey = typeof row?.caarticul === 'object' ? row?.caarticul?.carclave : row?.caarticul;
        const artCatalogo = [...articulos, ...articulosRemotos].find((it) => String(it.carclave) === String(artKey));
        const cariva = toNumber(row?.cariva_articulo ?? artCatalogo?.cariva);

        // Recalcular caiva a partir de cariva del artículo
        const iva = calculateCaiva(costo, cariva);

        const importe = calculateDetalleImporte({
          cacantida: cantidad,
          cacostuni: costo,
          caiva: iva,
          cacostfle: flete,
          caimporte: row?.caimporte,
        });

        return {
          ...row,
          _rowId: buildDetalleRowId(row),
          _isNew: false,
          ca: String(row?.ca ?? row?.caalmacen ?? ''),
          cainveant: String(row?.cainveant ?? '0'),
          cacostant: String(row?.cacostant ?? '0'),
          cainveact: String(row?.cainveact ?? '0'),
          cacostact: String(row?.cacostact ?? '0'),
          cainvefin: String(row?.cainvefin ?? '0'),
          cafechhor: row?.cafechhor || '',
          cacantida: String(cantidad),
          cacostuni: String(costo),
          caiva: String(iva),
          _cariva: String(cariva),
          cacostfle: String(flete),
          caimporte: String(importe),
          caestado: Boolean(row?.caestado),
          cavalidad: Boolean(row?.cavalidad),
        };
      });

      setCompra({
        coconsecu: String(data.coconsecu || ''),
        cofactura: String(data.cofactura || ''),
        coprovedo: String(data.coprovedo || ''),
        cofechcom: toInputDateTime(data.cofechcom),
        cofechfac: toInputDate(data.cofechfac),
        cosituaci: Boolean(data.cosituaci),
        coestado: Boolean(data.coestado),
        coalmacen: String(data.coalmacen || almacenGlobal || user?.usualmac || 'A'),
        comontiva: formatMoney(data.comontiva),
        coimporte: formatMoney(data.coimporte),
        cosaldo: formatMoney(data.cosaldo),
        cotipodoc: String(data.cotipodoc || 'C'),
        coobserva: String(data.coobserva || compra.coobserva || ''),
      });
      setProveedorBusqueda(getProveedorDisplay(data.coprovedo));
      setDetalles(normalizedNumericRows);
      setSelectedCompra(String(data.coconsecu || compraIdRaw));
      // Modo lectura por defecto al cargar
      setModoEdicion(false);
    } catch (err) {
      const apiDetail = err?.response?.data?.detail;
      const detailText = String(apiDetail || err?.message || '').toLowerCase();
      if (detailText.includes('ning') && detailText.includes('estcompr')) {
        // Hide backend FK technical error from UI.
        setError('No fue posible recuperar todos los datos de detalle de esta compra.');
      } else {
        setError(apiDetail || `No fue posible cargar la compra ${compraId || compraIdRaw}.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNuevaCompra = () => {
    const almacen = almacenGlobal || user?.usualmac || 'A';
    setCompra({ ...initialCompra, coalmacen: almacen });
    setDetalles([]);
    setProveedorBusqueda('');
    setSelectedCompra('');
    setError('');
    setModoEdicion(true);
  };

  const duplicarCompra = () => {
    if (!compra.coconsecu) {
      setError('Seleccione una compra para duplicar.');
      return;
    }

    const provNombre = getProveedorDisplay(compra.coprovedo);
    const estado = compra.coestado ? 'Cerrada' : 'En Proceso';
    const mensaje =
      `¿Desea duplicar la siguiente compra?\n\n` +
      `Consecutivo: ${compra.coconsecu}\n` +
      `Factura: ${compra.cofactura || '-'}\n` +
      `Proveedor: ${provNombre || '-'}\n` +
      `Total: $${displayTotal}\n` +
      `Estado: ${estado}`;

    if (!window.confirm(mensaje)) return;

    const almacen = almacenGlobal || user?.usualmac || 'A';

    setCompra({
      ...compra,
      coconsecu: '',
      cofechcom: '',
      coestado: false,
      coalmacen: almacen,
      cotipodoc: 'C',
      comontiva: String(toNumber(compra.comontiva)),
      coimporte: String(toNumber(compra.coimporte)),
      cosaldo: String(toNumber(compra.cosaldo)),
    });

    const detallesDuplicados = detalles.map((row, index) => ({
      ...row,
      _rowId: `dup-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
      _isNew: true,
      caconscom: null,
      cafechhor: '',
      caestado: false,
      cavalidad: false,
    }));

    setDetalles(detallesDuplicados);
    setSelectedCompra('');
    setError('');
    setModoEdicion(true);
  };

  const handleCompraDoubleClick = async (row) => {
    const compraIdRaw = String(row?.coconsecu ?? '');
    if (!compraIdRaw) return;

    setSelectedCompra(compraIdRaw);
    await loadCompra(compraIdRaw, row);
    setTimeout(() => {
      consecutivoInputRef.current?.focus();
    }, 50);
  };

  const cancelarCompraCompleta = async () => {
    if (!compra.coconsecu) {
      setError('Seleccione una compra para cancelar.');
      return;
    }
    if (!compra.coestado) {
      setError('No se puede cancelar una compra en proceso.');
      return;
    }

    setError('No se puede reabrir o cancelar una compra cerrada mientras no exista una reversión segura del costo global.');
  };

  const enfocarCantidad = () => {
    setTimeout(() => {
      cantidadInputRef.current?.focus();
      cantidadInputRef.current?.select?.();
    }, 0);
  };

  const handleProveedorSelect = (proveedor) => {
    if (!modoEdicion) return;
    setCompra((prev) => ({ ...prev, coprovedo: String(proveedor.cprclave || '') }));
    setProveedorBusqueda(`${proveedor.cprclave} - ${proveedor.cprnombre || ''}`.trim());
    setMostrarProveedores(false);
    setProveedorIndex(-1);
  };

  const handleCantidadChange = (event) => {
    if (!modoEdicion) return;
    const normalized = normalizeCantidad(event.target.value);
    setCantidadInput(formatCantidad(normalized));
  };

  const handleCantidadFocus = () => {
    if (!modoEdicion) return;
    setCantidadInput('');
  };

  const handleCantidadKeyDown = (event) => {
    if (!modoEdicion) return;

    const allowedControlKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Tab', 'Enter'];
    const isControl = event.ctrlKey || event.metaKey || event.altKey;
    if (!isControl && !allowedControlKeys.includes(event.key)) {
      const isDigit = /^[0-9]$/.test(event.key);
      const isDot = event.key === '.';
      if (!isDigit && !isDot) {
        event.preventDefault();
        return;
      }

      if (isDot && String(cantidadInput || '').includes('.')) {
        event.preventDefault();
        return;
      }
    }

    if (event.key !== 'Tab' && event.key !== 'Enter') return;

    const valor = Number(String(cantidadInput || '').replace(/,/g, ''));
    if (!(valor > 0)) {
      event.preventDefault();
      setError('CANTIDAD debe ser mayor que cero');
      cantidadInputRef.current?.focus();
      cantidadInputRef.current?.select?.();
      return;
    }

    event.preventDefault();
    setDetalleDraft((prev) => ({ ...prev, cacantida: String(valor) }));
    setError('');
    setMostrarArticulos(true);
    articuloInputRef.current?.focus();
  };

  const handleArticuloBusquedaChange = (event) => {
    if (!modoEdicion) return;
    if (!cantidadCapturaValida) return;
    const valor = event.target.value;
    setArticuloBusqueda(valor);
    setMostrarArticulos(true);
    setArticuloIndex(-1);
    setDetalleDraft((prev) => ({ ...prev, caarticul: '' }));
  };

  const handleArticuloFocus = () => {
    if (!modoEdicion) return;
    if (cantidadCapturaValida) {
      setMostrarArticulos(true);
      setArticuloIndex(-1);
      return;
    }

    setError('CANTIDAD debe ser mayor que cero');
    setMostrarArticulos(false);
    cantidadInputRef.current?.focus();
    cantidadInputRef.current?.select?.();
  };

  const seleccionarArticuloYAgregar = (articulo) => {
    if (!modoEdicion) return;
    setDetalleDraft((prev) => ({ ...prev, caarticul: String(articulo.carclave || '') }));
    setArticuloBusqueda(`${articulo.carclave} - ${articulo.cardescri || ''}`.trim());
    setMostrarArticulos(false);
    setArticuloIndex(-1);
    agregarDetalle(articulo);
  };

  const agregarDetalle = async (articuloForzado = null) => {
    if (!modoEdicion) return;
    const termino = articuloBusqueda.trim().toLowerCase();
    const exactoPorTexto = articulos.find((item) => {
      const clave = String(item.carclave || '').toLowerCase();
      const descripcion = String(item.cardescri || '').toLowerCase();
      const etiqueta = `${clave} - ${descripcion}`;
      return termino && (clave === termino || etiqueta === termino);
    });

    const claveElegida = articuloForzado?.carclave || detalleDraft.caarticul || exactoPorTexto?.carclave;
    if (!claveElegida) {
      setError('Selecciona un articulo para agregar al detalle.');
      return;
    }
    const articuloSeleccionado = articuloForzado
      || exactoPorTexto
      || [...articulos, ...articulosRemotos].find((item) => String(item.carclave) === String(claveElegida));
    const unidadSeleccionada = String(
      articuloSeleccionado?.unidad_nombre
      || articuloSeleccionado?.cumdescri
      || articuloSeleccionado?.cmudescri
      || articuloSeleccionado?.carunimed?.cumdescri
      || articuloSeleccionado?.carunimed
      || ''
    ).trim();

    const cantidadNormalizada = normalizeCantidad(cantidadInput).replace(/\.$/, '');
    const cantidad = Number(cantidadNormalizada || 0);

    if (!(cantidad > 0)) {
      setError('La cantidad debe ser mayor a cero.');
      return;
    }

    // Obtener costo e IVA del endpoint
    let costo = toNumber(detalleDraft.cacostuni);
    let iva = toNumber(detalleDraft.caiva);
    const almacen = compra.coalmacen || 'A';

    try {
      const respuesta = await articulosAPI.costoPorAlmacen(claveElegida, almacen);
      const datosArticulo = respuesta?.data || respuesta;
      if (datosArticulo?.aacostpro !== undefined) {
        costo = toNumber(datosArticulo.aacostpro);
      }
      if (datosArticulo?.cariva !== undefined) {
        iva = toNumber(datosArticulo.cariva);
      }
    } catch (error) {
      // Si falla la llamada, usar los valores del detalleDraft (fallback)
      console.warn('Error al obtener costo/IVA:', error);
    }

    const flete = toNumber(detalleDraft.cacostfle);

    if (costo < 0 || iva < 0 || flete < 0) {
      setError('Costo, IVA y Flete no pueden ser negativos.');
      return;
    }

    const caiva = calculateCaiva(costo, iva);

    const caimporte = calculateDetalleImporte({
      cacantida: cantidad,
      cacostuni: costo,
      caiva: caiva,
      cacostfle: flete,
    });

    setDetalles((prev) => ([
      ...prev,
      {
        _rowId: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        caconscom: compra.coconsecu || null,
        ca: compra.coalmacen || 'A',
        caarticul: String(claveElegida),
        caalmacen: almacen,
        cainveant: '0',
        cacostant: '0',
        cainveact: '0',
        cacostact: '0',
        cainvefin: '0',
        cafechhor: '',
        cacantida: String(cantidadNormalizada || cantidad),
        cacostuni: String(costo),
        caiva: String(caiva),
        _cariva: String(iva),
        cacostfle: String(flete),
        caimporte: String(caimporte),
        caestado: false,
        cavalidad: false,
        articulo_unidad: unidadSeleccionada,
        caobserva: detalleDraft.caobserva || '',
        _isNew: true,
      },
    ]));

    setDetalleDraft((prev) => ({ ...prev, ca: '', caarticul: '', cacantida: '1', cainveant: '0', cacostant: '0', cainveact: '0', cacostact: '0', cainvefin: '0', cafechhor: '', cacostuni: '0', caiva: '0', cacostfle: '0', caestado: false, caobserva: '' }));
    setCantidadInput('1.00');
    setArticuloBusqueda('');
    setMostrarArticulos(false);
    setArticuloIndex(-1);
    setError('');
    cantidadInputRef.current?.focus();
  };

  const eliminarDetalle = (row) => {
    if (!modoEdicion) return;
    setDetalles((prev) => prev.filter((d) => String(d._rowId) !== String(row._rowId)));
  };

  const actualizarDetalleNumerico = (rowId, field, value) => {
    if (!modoEdicion) return;

    setDetalles((prev) => prev.map((d) => {
      if (String(d._rowId) !== String(rowId)) return d;

      const next = { ...d, [field]: value };
      if (field === 'cacostuni') {
        next.caiva = String(calculateCaiva(next.cacostuni, next._cariva));
      }
      next.caimporte = String(calculateDetalleImporte(next));
      return next;
    }));
  };

  const handleGridEnterAsTab = (event) => {
    if (!modoEdicion) return;
    if (event.key !== 'Enter') return;
    event.preventDefault();

    const current = event.target;
    const container = current.closest('.detail-table-wrap');
    if (!container) return;

    const focusables = Array.from(container.querySelectorAll('input, button, [tabindex]:not([tabindex="-1"])'))
      .filter((el) => !el.disabled && el.offsetParent !== null);

    const index = focusables.indexOf(current);
    if (index === -1) return;

    const next = focusables[index + 1] || focusables[0];
    next?.focus();
    if (typeof next?.select === 'function') next.select();
  };

  const cancelarEdicion = async () => {
    setError('');
    setMostrarProveedores(false);
    setMostrarArticulos(false);

    if (compra.coconsecu) {
      await loadCompra(compra.coconsecu);
      return;
    }

    const almacen = almacenGlobal || user?.usualmac || 'A';
    setCompra({ ...initialCompra, coalmacen: almacen });
    setDetalles([]);
    setProveedorBusqueda('');
    setSelectedCompra('');
    setModoEdicion(false);
  };

  const ejecutarComandoTareaModal = async (tarea) => {
    const comando = String(tarea?.ctacomando || '').trim().toLowerCase();
    const comandoNormalizado = comando
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!comando) {
      setModalMensaje('La tarea seleccionada no tiene comando configurado.');
      return;
    }

    if (comando === 'guardar') {
      if (!modoEdicion) {
        setModalMensaje('Guardar solo esta disponible en modo edicion.');
        return;
      }
      await guardarCompra();
      setMostrarListaModal(false);
      return;
    }

    if (comando === 'cancelar') {
      await cancelarEdicion();
      setMostrarListaModal(false);
      return;
    }

    if (
      comandoNormalizado === 'cerrar compra'
      || comandoNormalizado === 'cerrar'
      || comandoNormalizado === 'cerrarcompra'
      || comandoNormalizado === 'close compra'
    ) {
      await handleCerrarCompra();
      setMostrarListaModal(false);
      return;
    }

    if (comandoNormalizado === 'alta' || comandoNormalizado === 'nuevo') {
      handleNuevaCompra();
      setMostrarListaModal(false);
      return;
    }

    if (comandoNormalizado === 'editar' || comandoNormalizado === 'modificar') {
      if (!compra.coconsecu) {
        setModalMensaje('Seleccione una compra para entrar a edicion.');
        return;
      }
      if (compra.coestado) {
        setModalMensaje('La compra cerrada no puede pasar a modo edicion.');
        return;
      }
      if (esAlmacenAjeno) {
        setModalMensaje(`No puede editar compras del almacén ${compra.coalmacen}. Su almacén asignado es ${almacenGlobal}.`);
        return;
      }
      if (esTipoNoEditable) {
        setModalMensaje(`No se puede editar compras con tipo de documento '${compra.cotipodoc}'.`);
        return;
      }
      setModoEdicion(true);
      setMostrarListaModal(false);
      return;
    }

    if (
      comandoNormalizado === 'duplicar compra'
      || comandoNormalizado === 'duplicarcompra'
      || comando === 'programa duplicar_compra'
      || comandoNormalizado === 'programa duplicar compra'
    ) {
      if (!compra.coconsecu) {
        setModalMensaje('Seleccione una compra para duplicar.');
        return;
      }
      setMostrarListaModal(false);
      setTimeout(() => duplicarCompra(), 120);
      return;
    }

    if (
      comandoNormalizado === 'cancelar compra'
      || comandoNormalizado === 'cancelarcompra'
      || comando === 'programa cancelar_compra'
      || comandoNormalizado === 'programa cancelar compra'
    ) {
      if (!compra.coconsecu) {
        setModalMensaje('Seleccione una compra para cancelar.');
        return;
      }
      if (!compra.coestado) {
        setModalMensaje('No se puede cancelar una compra en proceso.');
        return;
      }
      setMostrarListaModal(false);
      setTimeout(() => cancelarCompraCompleta(), 120);
      return;
    }

    if (comandoNormalizado === 'volver' || comandoNormalizado === 'salir') {
      setMostrarListaModal(false);
      navigate('/');
      return;
    }

    if (
      comandoNormalizado === 'busquedacompra'
      || comandoNormalizado === 'modal busquedacompra'
    ) {
      if (modoEdicion) {
        setModalMensaje('La búsqueda solo esta disponible en modo consulta.');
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

    if (
      comandoNormalizado === 'pagar compra'
      || comandoNormalizado === 'pagarcompra'
      || comandoNormalizado === 'modal pagarcompra'
      || comandoNormalizado === 'modal pagar compra'
      || comandoNormalizado === 'pagar'
    ) {
      if (!compra.coconsecu) {
        setModalMensaje('Seleccione una compra para pagar.');
        return;
      }
      if (!compra.coestado) {
        setModalMensaje('Solo se pueden pagar compras cerradas.');
        return;
      }
      setMostrarListaModal(false);
      setMostrarPagarModal(true);
      return;
    }

    setModalMensaje(`Comando no implementado: ${tarea?.ctacomando}`);
  };

  const handleCerrarCompra = async () => {
    const validationMessage = validateCloseCompra();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    const confirmar = window.confirm('Se guardaran los cambios y se cerrara la compra. Deseas continuar?');
    if (!confirmar) return;

    setLoading(true);
    setError('');

    try {
      const coconsecu = await persistCompraData();
      await comprasAPI.cerrar(coconsecu, {});

      const latest = await comprasAPI.getAll({ limit: 200 });
      setCompras(extractList(latest));
      await loadCompra(coconsecu);
      setModoEdicion(false);
      setMostrarListaModal(false);
      alert('Compra cerrada correctamente.');
    } catch (err) {
      const apiError = err?.response?.data;
      const firstApiFieldMessage = (apiError && typeof apiError === 'object')
        ? Object.values(apiError).flat().find((value) => typeof value === 'string')
        : null;
      const message = apiError?.detail || firstApiFieldMessage || err?.message || 'No fue posible cerrar la compra.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const guardarCompra = async () => {
    if (!compra.coprovedo) {
      setError('Selecciona un proveedor para guardar la compra.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const coconsecu = await persistCompraData();

      const latest = await comprasAPI.getAll({ limit: 200 });
      setCompras(extractList(latest));

      // Mantener los datos visibles en pantalla y solo cambiar a modo consulta.
      setCompra((prev) => ({
        ...prev,
        coconsecu,
        comontiva: displayIVA,
        coimporte: displayTotal,
        cosaldo: displaySaldo,
      }));
      setDetalles((prev) => prev.map((row, index) => {
        const next = {
          ...row,
          caconscom: coconsecu,
          caalmacen: (row.caalmacen || compra.coalmacen || 'A').toUpperCase().slice(0, 1),
          _isNew: false,
        };
        return {
          ...next,
          _rowId: buildDetalleRowId(next, index),
        };
      }));
      setSelectedCompra(coconsecu);
      setModoEdicion(false);
      alert('Compra guardada correctamente.');
    } catch (err) {
      const apiError = err?.response?.data;
      const firstApiFieldMessage = (apiError && typeof apiError === 'object')
        ? Object.values(apiError).flat().find((value) => typeof value === 'string')
        : null;
      const message = apiError?.detail
        || apiError?.coconsecu?.[0]
        || apiError?.coprovedo?.[0]
        || apiError?.caarticul?.[0]
        || firstApiFieldMessage
        || err?.message
        || 'No fue posible guardar la compra.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const cancelarCompra = async () => {
    if (!compra.coconsecu) {
      setError('Debes seleccionar una compra guardada para cancelarla.');
      return;
    }

    const ok = window.confirm('Se marcara la compra como cancelada. Deseas continuar?');
    if (!ok) return;

    setLoading(true);
    setError('');
    try {
      await comprasAPI.cancelar(compra.coconsecu, {});
      const latest = await comprasAPI.getAll({ limit: 200 });
      setCompras(extractList(latest));
      await loadCompra(compra.coconsecu);
      setModoEdicion(false);
    } catch (err) {
      setError(err?.response?.data?.detail || 'No fue posible cancelar la compra.');
    } finally {
      setLoading(false);
    }
  };

  const handleBusquedaResultados = (resultados) => {
    setCompras(resultados);
    setCompra({ ...initialCompra, coalmacen: almacenGlobal || user?.usualmac || 'A' });
    setDetalles([]);
    setProveedorBusqueda('');
    setSelectedCompra('');
    setSearchCompra('');
    setFiltroSoloEnProceso(false);
    setModoEdicion(false);
    setMostrarBusquedaModal(false);
  };

  const abrirModalValidar = (detalle) => {
    if (!modoEdicion) return;
    setDetalleAValidar(detalle);
    setValidacionModalOpen(true);
  };

  const confirmarValidacion = () => {
    if (!detalleAValidar?._rowId) {
      return;
    }

    // Solo actualizar el estado local, no hacer API call
    setDetalles((prev) =>
      prev.map((d) =>
        String(d._rowId) === String(detalleAValidar._rowId)
          ? { ...d, cavalidad: true }
          : d
      )
    );

    // Cerrar modal
    setValidacionModalOpen(false);
    setDetalleAValidar(null);
  };

  const cancelarValidacion = () => {
    setValidacionModalOpen(false);
    setDetalleAValidar(null);
  };

  useEffect(() => {
    const onGlobalKeyDown = (event) => {
      const key = String(event.key || '').toLowerCase();

      if (mostrarListaModal) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setMostrarListaModal(false);
          return;
        }

        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setTareaModalActivaIndex((prev) => {
            if (tareasModalFiltradas.length === 0) return 0;
            const siguiente = prev + 1;
            return siguiente >= tareasModalFiltradas.length ? 0 : siguiente;
          });
          return;
        }

        if (event.key === 'ArrowUp') {
          event.preventDefault();
          setTareaModalActivaIndex((prev) => {
            if (tareasModalFiltradas.length === 0) return 0;
            if (prev <= 0) return tareasModalFiltradas.length - 1;
            return prev - 1;
          });
          return;
        }

        if (event.key === 'Enter') {
          event.preventDefault();
          const tareaActiva = tareasModalFiltradas[tareaModalActivaIndex];
          if (!tareaActiva) return;
          Promise.resolve(ejecutarComandoTareaModal(tareaActiva));
        }
        return;
      }

      if (event.ctrlKey && key === 'k') {
        event.preventDefault();
        if (!modoEdicion) return;
        if (validacionModalOpen || mostrarBusquedaModal || mostrarPagarModal) return;
        if (!loading) {
          handleCerrarCompra();
        }
        return;
      }

      if (event.ctrlKey && key === 'm') {
        event.preventDefault();
        // Filtrar tareas por interfaz "compras"
        const tareasAMostrar = tareasUsuarioModal.filter(
          (tarea) => (tarea?.tarinter || tarea?.ctainterf || '').toLowerCase() === 'compras'
        );
        setTareasModal(tareasAMostrar);
        setTareaModalActivaIndex(0);
        setModalMensaje('');
        setMostrarListaModal(true);
        return;
      }

      const isCtrlL = event.ctrlKey && String(event.key || '').toLowerCase() === 'l';
      const isCtrlG = event.ctrlKey && String(event.key || '').toLowerCase() === 'g';
      if (!isCtrlL && !isCtrlG) return;

      event.preventDefault();

      if (validacionModalOpen) return;

      if (isCtrlG) {
        if (modoEdicion && !loading) {
          guardarCompra();
        }
        return;
      }

      if (!modoEdicion) {
        handleNuevaCompra();
        enfocarCantidad();
        return;
      }

      enfocarCantidad();
    };

    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [
    modoEdicion,
    validacionModalOpen,
    mostrarBusquedaModal,
    mostrarPagarModal,
    almacenGlobal,
    user?.usualmac,
    loading,
    mostrarListaModal,
    tareasModalFiltradas,
    tareaModalActivaIndex,
    tareasUsuarioModal,
  ]);

  return (
    <div className="compras-page">
      <header className="compras-header">
        <div className="compras-header-top">
          <div className="compras-title-block">
            <h1>Compras</h1>
          </div>
          <div className="compras-actions">
            {!modoEdicion && (
              <>
                <button className="btn" type="button" onClick={handleNuevaCompra}>Alta</button>
                <button
                  className="btn"
                  type="button"
                  onClick={() => {
                    if (esAlmacenAjeno) { setError(`No puede editar compras del almacén ${compra.coalmacen}. Su almacén asignado es ${almacenGlobal}.`); return; }
                    if (esTipoNoEditable) { setError(`No se puede editar compras con tipo de documento '${compra.cotipodoc}'.`); return; }
                    if (compra.coestado) { setError('La compra está cerrada y no puede reabrirse mientras no exista una reversión segura del costo global.'); return; }
                    setModoEdicion(true);
                  }}
                  disabled={loading || !compra.coconsecu}
                >
                  Editar
                </button>
                <button className="btn" type="button" onClick={() => setMostrarBusquedaModal(true)} disabled={loading}>Buscar</button>
                <button className="btn" type="button" onClick={() => { setModoEdicion(false); navigate('/'); }} disabled={loading}>Volver</button>
              </>
            )}

            {modoEdicion && (
              <>
                <button className="btn btn-close-action" type="button" onClick={handleCerrarCompra} disabled={loading || compra.coestado} title="Cerrar compra (Ctrl+K)">
                  <span className="btn-close-icon">🔒</span>
                </button>
                <button className="btn btn-primary" type="button" onClick={guardarCompra} disabled={loading}>Guardar</button>
                <button className="btn" type="button" onClick={cancelarEdicion} disabled={loading}>Cancelar cambios</button>
              </>
            )}
          </div>
          <div className="compras-almacen-display">
            <span className={`compras-estado-badge ${estadoCompraClase}`}>
              {estadoCompraEtiqueta}
            </span>
            <span className="almacen-label">Almacén:</span>
            <span className="almacen-value">{almacenGlobal}</span>
          </div>
        </div>
      </header>

      {error && <div className="compras-error">{error}</div>}

      <div className="compras-layout">
        <aside className={`compras-list-card${modoEdicion ? ' compras-list-disabled' : ''}`}>
          <h3>Buscar Compras</h3>
          <input
            type="text"
            value={searchCompra}
            onChange={(e) => setSearchCompra(e.target.value)}
            placeholder="Consecutivo, factura o proveedor"
          />
          <label className="compras-filtro-estado">
            <input
              type="checkbox"
              checked={filtroSoloEnProceso}
              onChange={(e) => setFiltroSoloEnProceso(e.target.checked)}
            />
            Solo en proceso
          </label>
          <div className="compras-list">
            {filteredCompras.map((row) => (
              <button
                type="button"
                key={row.coconsecu}
                className={`compras-list-item ${!row.coestado ? 'en-proceso' : ''} ${String(selectedCompra ?? '').trim().toUpperCase() === String(row.coconsecu ?? '').trim().toUpperCase() ? 'active' : ''}`}
                onClick={() => handleCompraDoubleClick(row)}
                onDoubleClick={() => handleCompraDoubleClick(row)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleCompraDoubleClick(row);
                  }
                }}
                title="Clic para cargar los datos"
              >
                <div className="compras-list-item-top">
                  <span className={`compras-lock-icon ${row.coestado ? 'locked' : 'unlocked'}`}>
                    {row.coestado ? (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    ) : (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>
                    )}
                  </span>
                  <strong>{row.coconsecu}</strong>
                </div>
                <span>{row.proveedor_nombre || row.coprovedo || '-'}</span>
                <div className="compras-list-item-bottom">
                  <span>FAC: {row.cofactura || '-'}</span>
                  <strong>{`Total: $${formatMoney(row.coimporte)}`}</strong>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <section className="compras-form-card">
          <div className="compras-grid">
            <label>
              Consecutivo
              <input ref={consecutivoInputRef} value={compra.coconsecu} readOnly placeholder="Se genera al guardar" />
            </label>

            <label>
              Fecha Compra
              <input
                type="datetime-local"
                value={compra.cofechcom}
                disabled
                readOnly
                title="Este campo se actualiza solo desde la aplicación al cerrar la compra"
              />
            </label>

            <label>
              Factura
              <input value={compra.cofactura} readOnly={camposDeshabilitados} disabled={camposDeshabilitados} onChange={(e) => setCompra((prev) => ({ ...prev, cofactura: e.target.value }))} />
            </label>

            <label>
              Fecha Factura
              <input type="date" value={compra.cofechfac} readOnly={camposDeshabilitados} disabled={camposDeshabilitados} onChange={(e) => setCompra((prev) => ({ ...prev, cofechfac: e.target.value }))} />
            </label>

            <label className="compact-checkbox">
              Fac.
              <input
                type="checkbox"
                checked={Boolean(compra.cosituaci)}
                disabled={camposDeshabilitados}
                onChange={(e) => setCompra((prev) => ({
                  ...prev,
                  cosituaci: e.target.checked,
                  cotipodoc: 'C',
                }))}
              />
            </label>

            <label className="compact-almacen">
              Almacen
              <input
                maxLength={1}
                value={compra.coalmacen}
                disabled
                readOnly
                title="Este campo se actualiza solo desde la aplicación"
              />
            </label>

            <div className="compras-totales-block">
              <div className="compras-totales-row"><span>Saldo:</span><span>${displaySaldo}</span></div>
              <div className="compras-totales-row"><span>Total del Flete:</span><span>${displayFlete}</span></div>
            </div>

            <label className="proveedor-inline">
              Proveedor
              <div className="search-wrapper">
                <textarea
                  rows={2}
                  className="proveedor-textarea"
                  value={proveedorBusqueda}
                  readOnly={camposDeshabilitados}
                  disabled={camposDeshabilitados}
                  onChange={(e) => {
                    setProveedorBusqueda(e.target.value);
                    setMostrarProveedores(true);
                    setProveedorIndex(-1);
                    setCompra((prev) => ({ ...prev, coprovedo: '' }));
                  }}
                  onFocus={() => {
                    if (!modoEdicion) return;
                    setMostrarProveedores(true);
                  }}
                  onBlur={() => setTimeout(() => setMostrarProveedores(false), 120)}
                  onKeyDown={(event) => {
                    if (!modoEdicion) return;
                    if (!mostrarProveedores || proveedoresFiltrados.length === 0) return;
                    if (event.key === 'ArrowDown') {
                      event.preventDefault();
                      setProveedorIndex((prev) => (prev + 1 >= proveedoresFiltrados.length ? 0 : prev + 1));
                    } else if (event.key === 'ArrowUp') {
                      event.preventDefault();
                      setProveedorIndex((prev) => (prev <= 0 ? proveedoresFiltrados.length - 1 : prev - 1));
                    } else if (event.key === 'Enter' && proveedorIndex >= 0) {
                      event.preventDefault();
                      handleProveedorSelect(proveedoresFiltrados[proveedorIndex]);
                    }
                  }}
                  placeholder="Buscar clave, nombre o RFC"
                />
                {modoEdicion && mostrarProveedores && (
                  <div className="search-dropdown">
                    {loadingProveedores || loadingProveedoresRemoto ? (
                      <div className="search-dropdown-empty">Cargando proveedores...</div>
                    ) : proveedoresFiltrados.length > 0 ? (
                      proveedoresFiltrados.map((p, index) => (
                        <button
                          type="button"
                          key={p.cprclave}
                          className={proveedorIndex === index ? 'active' : ''}
                          onMouseEnter={() => setProveedorIndex(index)}
                          onMouseDown={() => handleProveedorSelect(p)}
                        >
                          {p.cprclave} - {p.cprnombre}
                        </button>
                      ))
                    ) : (
                      <div className="search-dropdown-empty">No se encontraron proveedores</div>
                    )}
                  </div>
                )}
              </div>
            </label>

            <div className="observaciones-inline">
              <textarea rows={3} placeholder="Observaciones" readOnly={camposDeshabilitados} disabled={camposDeshabilitados} value={compra.coobserva} onChange={(e) => setCompra((prev) => ({ ...prev, coobserva: e.target.value }))} />
            </div>

            <div className="compras-totales-block-row2">
              <div className="compras-totales-row"><span>Total de IVA:</span><span>${displayIVA}</span></div>
              <div className="compras-totales-row total-final"><span>Total:</span><span>${displayTotal}</span></div>
            </div>
          </div>

          <div className={`compras-detail-editor ${!modoEdicion ? 'is-consulta' : ''}`}>
            <div className={`detail-grid ${!modoEdicion ? 'detail-grid-consulta' : ''}`}>
              {modoEdicion && !esTraspaso && (
                <div className="cantidad-compacta compras-cantidad-captura">
                  <input
                    id="cantidad-captura"
                    name="cantidad-captura"
                    type="text"
                    className="danger-gradient-input"
                    inputMode="decimal"
                    maxLength={13}
                    value={cantidadInput}
                    readOnly={!modoEdicion}
                    disabled={!modoEdicion}
                    onChange={handleCantidadChange}
                    onFocus={handleCantidadFocus}
                    onKeyDown={handleCantidadKeyDown}
                    placeholder="0.00"
                    ref={cantidadInputRef}
                  />
                </div>
              )}

              {modoEdicion && !esTraspaso && (
                <div className="search-wrapper articulo-inline-group compras-articulo-captura">
                  <input
                    id="detalle-articulo-inline"
                    value={articuloBusqueda}
                    className="danger-gradient-input"
                    ref={articuloInputRef}
                    readOnly={!modoEdicion || !cantidadCapturaValida}
                    disabled={!modoEdicion || !cantidadCapturaValida}
                    onChange={handleArticuloBusquedaChange}
                    onFocus={handleArticuloFocus}
                    onBlur={() => setTimeout(() => setMostrarArticulos(false), 120)}
                    onKeyDown={(event) => {
                      if (!cantidadCapturaValida) return;
                      if (!mostrarArticulos || articulosFiltrados.length === 0) return;
                      if (event.key === 'ArrowDown') {
                        event.preventDefault();
                        setArticuloIndex((prev) => (prev + 1 >= articulosFiltrados.length ? 0 : prev + 1));
                      } else if (event.key === 'ArrowUp') {
                        event.preventDefault();
                        setArticuloIndex((prev) => (prev <= 0 ? articulosFiltrados.length - 1 : prev - 1));
                      } else if (event.key === 'Enter' && articuloIndex >= 0) {
                        event.preventDefault();
                        seleccionarArticuloYAgregar(articulosFiltrados[articuloIndex]);
                      }
                    }}
                    placeholder="Escribe clave o descripcion..."
                  />
                  {modoEdicion && mostrarArticulos && (
                    <div className="search-dropdown articulo-search-dropdown">
                      {loadingArticulos || loadingArticulosRemoto ? (
                        <div className="search-dropdown-empty">Cargando articulos...</div>
                      ) : articulosFiltrados.length > 0 ? (
                        articulosFiltrados.map((a, index) => (
                          <button
                            type="button"
                            key={a.carclave}
                            className={`articulo-option ${articuloIndex === index ? 'active' : ''}`}
                            onMouseEnter={() => setArticuloIndex(index)}
                            onMouseDown={() => seleccionarArticuloYAgregar(a)}
                          >
                            {a.carclave} - {a.cardescri}
                          </button>
                        ))
                      ) : (
                        <div className="search-dropdown-empty">No se encontraron articulos</div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="totales-row detail-grid-totales">
              </div>
            </div>

            <div className="detail-table-wrap">
              <table className={`detail-table ${modoEdicion ? 'detail-table-edicion' : ''}`}>
                <thead>
                  <tr>
                    <th></th>
                    <th className="column-validar-hidden">Validar</th>
                    <th>Unidad</th>
                    <th>Articulo</th>
                    <th>Cantidad</th>
                    <th>Costo</th>
                    <th>IVA</th>
                    <th>Flete</th>
                    <th>Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {detalles.length === 0 ? (
                    <tr>
                      <td colSpan={9}>No hay renglones en el detalle.</td>
                    </tr>
                  ) : (
                    detalles.map((row) => (
                      <tr key={row._rowId} className={row.cavalidad ? 'detail-row-validado' : ''}>
                        <td>
                          <button type="button" className="btn btn-danger btn-grid-icon" onClick={() => eliminarDetalle(row)} disabled={camposDeshabilitados} title="Quitar">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                          </button>
                        </td>
                        <td className="column-validar-hidden">
                          <button
                            type="button"
                            className="btn btn-validar btn-grid-icon"
                            title={!modoEdicion ? 'Modo consulta' : 'Validar artículo'}
                            onClick={() => abrirModalValidar(row)}
                            disabled={!modoEdicion}
                          >
                            {row.cavalidad ? (
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                            ) : (
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/></svg>
                            )}
                          </button>
                        </td>
                        <td>{getArticuloUnidad(row)}</td>
                        <td>{getArticuloDescripcion(row)}</td>
                        <td>
                          {modoEdicion && !esTraspaso ? (
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              className="detail-cell-input no-spinners"
                              value={row.cacantida ?? '0'}
                              onChange={(e) => actualizarDetalleNumerico(row._rowId, 'cacantida', e.target.value)}
                              onKeyDown={handleGridEnterAsTab}
                            />
                          ) : formatMoney(row.cacantida)}
                        </td>
                        <td>
                          {modoEdicion && !esTraspaso ? (
                            <input
                              type="number"
                              step="0.0001"
                              min="0"
                              className="detail-cell-input no-spinners"
                              value={row.cacostuni ?? '0'}
                              onChange={(e) => actualizarDetalleNumerico(row._rowId, 'cacostuni', e.target.value)}
                              onKeyDown={handleGridEnterAsTab}
                            />
                          ) : formatMoney(row.cacostuni)}
                        </td>
                        <td>{formatMoney(row.caiva)}</td>
                        <td>
                          {modoEdicion && !esTraspaso ? (
                            <input
                              type="number"
                              step="0.0001"
                              min="0"
                              className="detail-cell-input no-spinners"
                              value={row.cacostfle ?? '0'}
                              onChange={(e) => actualizarDetalleNumerico(row._rowId, 'cacostfle', e.target.value)}
                              onKeyDown={handleGridEnterAsTab}
                            />
                          ) : formatMoney(row.cacostfle)}
                        </td>
                        <td>{formatMoney(row.caimporte)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </section>
      </div>

      {loading && <div className="compras-loading">Procesando...</div>}

      {mostrarListaModal && (
        <div className="compras-tareas-modal-overlay">
          <div className="compras-tareas-modal-panel" role="dialog" aria-modal="true" aria-label="Tareas Modal Compras">
            <div className="compras-tareas-modal-header">
              <strong>
                Tareas Modal ({modoEdicion ? 'Edición' : 'Consulta'})
              </strong>
            </div>

            <p className="compras-tareas-modal-ayuda">
              ↑ ↓ para navegar · Enter para ejecutar comando · Esc para cancelar
            </p>

            {tareasModalFiltradas.length === 0 ? (
              <p className="compras-tareas-modal-empty">No hay tareas disponibles para este modo.</p>
            ) : (
              <ul className="compras-tareas-modal-items">
                {tareasModalFiltradas.map((tarea, index) => (
                  <li
                    key={`${tarea.codtare}-${tarea.tpconsec}`}
                    className={tareaModalActivaIndex === index ? 'active' : ''}
                    onMouseEnter={() => setTareaModalActivaIndex(index)}
                  >
                    <span className="compras-tarea-codigo">{tarea.codtare}</span> - {tarea.tarea_nombre}
                    {tarea.ctacomando ? ` (${tarea.ctacomando})` : ''}
                  </li>
                ))}
              </ul>
            )}

            {modalMensaje && <p className="compras-tareas-modal-error">⚠️ {modalMensaje}</p>}
          </div>
        </div>
      )}

      {validacionModalOpen && detalleAValidar && (
        <div className="validacion-modal-backdrop">
          <div className="validacion-modal">
            <div className="modal-header">
              <h2>Validar Artículo</h2>
              <button
                type="button"
                className="modal-close"
                onClick={cancelarValidacion}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <p>
                ¿Deseas validar el artículo <strong>{getArticuloDescripcion(detalleAValidar)}</strong>?
              </p>
              <p className="modal-details">
                Cantidad: <strong>{formatMoney(detalleAValidar.cacantida)}</strong> | 
                Costo: <strong>${formatMoney(detalleAValidar.cacostuni)}</strong> | 
                Importe: <strong>${formatMoney(detalleAValidar.caimporte)}</strong>
              </p>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={cancelarValidacion}
                disabled={loading}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={confirmarValidacion}
                disabled={loading}
              >
                Validar
              </button>
            </div>
          </div>
        </div>
      )}

      <BusquedaCompraModal
        isOpen={mostrarBusquedaModal}
        onClose={() => setMostrarBusquedaModal(false)}
        onResultados={handleBusquedaResultados}
        almacenGlobal={almacenGlobal}
      />

      <PagarCompraModal
        isOpen={mostrarPagarModal}
        compra={compra}
        proveedorNombre={getProveedorDisplay(compra.coprovedo)}
        almacenGlobal={almacenGlobal || user?.usualmac || 'A'}
        totalCompraDisplay={displayTotal}
        saldoCompraDisplay={displaySaldo}
        onClose={() => {
          setMostrarPagarModal(false);
          if (compra.coconsecu) {
            loadCompra(compra.coconsecu);
          }
        }}
        onSaldoUpdated={() => {
          if (compra.coconsecu) {
            loadCompra(compra.coconsecu);
          }
        }}
      />
    </div>
  );
}
