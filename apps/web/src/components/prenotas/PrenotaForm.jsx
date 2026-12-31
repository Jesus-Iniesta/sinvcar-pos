import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { almacenesTraspasoAPI, articulosAPI, cajaPrenotaAPI, clientesAPI, comprasAPI, detallesCompraAPI, detallesPrenotaAPI, formasPagoFacturaAPI, pagaresPrenotaAPI, prenotasAPI, traspasosPrenotaAPI, usosFacturaAPI, usuariosAPI } from '../../api';
import tareasAPI from '../../api/tareas';
import { useNavigate } from 'react-router-dom';
import '../../styles/prenotas/prenotas.css';

const initialFormData = {
  veconsecu: '',
  veventa: '',
  vecredito: false,
  vepago: '',
  vepagoche: '',
  vepagare: '',
  vesaldo: '',
  vefechven: '',
  veestado: false,
  vefolio: '',
  vetipoven: 'T',
  vecliente: '',
  veuso: '',
  veformpag: '',
  veconsdev: '',
  vefechdev: '',
  verespons: '',
  vealmacen: '',
  vetotal: '0.00',
};

const tipoVentaOptions = [
  { value: 'T', label: 'Tiquet' },
  { value: 'C', label: 'Cotización' },
  { value: 'S', label: 'Traspaso' },
  { value: 'F', label: 'Factura' },
  { value: 'R', label: 'Remisión' },
  { value: 'P', label: 'Pérdida' },
];

const tipoVentaCajaOptions = tipoVentaOptions.filter((option) => option.value === 'T' || option.value === 'F');
const tiposVentaFactuPermitidos = new Set(['T', 'F']);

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

const formatDateInput = (date) => {
  if (!date || Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDefaultFechaPagare = () => {
  const date = new Date();
  date.setDate(date.getDate() + 15);
  return formatDateInput(date);
};

const extractList = (source) => {
  const payload = source?.data ?? source;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const extractNextParams = (nextUrl) => {
  if (!nextUrl) return null;

  try {
    const parsed = new URL(nextUrl, window.location.origin);
    const limit = Number(parsed.searchParams.get('limit'));
    const offset = Number(parsed.searchParams.get('offset'));
    const page = Number(parsed.searchParams.get('page'));
    const nextParams = {};

    if (Number.isFinite(limit)) nextParams.limit = limit;
    if (Number.isFinite(offset)) nextParams.offset = offset;
    if (Number.isFinite(page)) nextParams.page = page;

    return Object.keys(nextParams).length > 0 ? nextParams : null;
  } catch (error) {
    return null;
  }
};

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const formatCurrency = (value) => toNumber(value).toFixed(2);

const formatDateDMY = (value) => {
  if (!value) return '-';

  const raw = String(value).trim();
  const isoDate = raw.slice(0, 10);
  const parts = isoDate.split('-');

  if (parts.length === 3 && parts[0].length === 4) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;

  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
};

const formatDateTimeDMYHM = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');

  return `${day}/${month}/${year} ${hour}:${minute}`;
};

const calcularTotalPagares = (lista) => (Array.isArray(lista)
  ? lista.reduce((acc, pagare) => acc + toNumber(pagare?.pamonto), 0)
  : 0);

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

const normalizeSearchText = (value) => String(value ?? '')
  .toLowerCase()
  .replace(/ñ/g, 'n')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '');

const hasTimbreFactu = (venta) => {
  const timbre = String(venta?.factu_fetimbre ?? '').trim();
  if (timbre) return true;
  return Boolean(venta?.factu_tiene_timbre);
};

const toBooleanFlag = (value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 't' || normalized === 'yes' || normalized === 'si';
  }
  return false;
};

const getInputWidthCh = (value, min = 8, max = 18) => {
  const length = String(value ?? '').trim().length;
  return Math.max(min, Math.min(max, length + 2));
};

const mapDetalleFromApi = (detalle, index) => ({
  ...detalle,
  idLocal: `${detalle.vaconsecu || 'detalle'}-${index}`,
  cardescri: detalle.cardescri || detalle.escarticu?.cardescri || detalle.articulo_descripcion || '',
  cumdescri: detalle.cumdescri || detalle.escunime?.cumdescri || detalle.unidad_descripcion || '',
  vacantida: detalle.vacantida ?? '0',
  vaprecuni: detalle.vaprecuni ?? '0',
  vaiva: detalle.vaiva ?? '0',
});

const obtenerPrecioPorEscala = (almacenArticulo, cantidad) => {
  const escalas = [
    [almacenArticulo?.aaescala1, almacenArticulo?.aaprecio1],
    [almacenArticulo?.aaescala2, almacenArticulo?.aaprecio2],
    [almacenArticulo?.aaescala3, almacenArticulo?.aaprecio3],
    [almacenArticulo?.aaescala4, almacenArticulo?.aaprecio4],
    [almacenArticulo?.aaescala5, almacenArticulo?.aaprecio5],
    [almacenArticulo?.aaescala6, almacenArticulo?.aaprecio6],
    [almacenArticulo?.aaescala7, almacenArticulo?.aaprecio7],
    [almacenArticulo?.aaescala8, almacenArticulo?.aaprecio8],
    [almacenArticulo?.aaescala9, almacenArticulo?.aaprecio9],
    [almacenArticulo?.aaescal10, almacenArticulo?.aapreci10],
  ];

  let ultimoPrecio = 0;

  for (const [escalaRaw, precioRaw] of escalas) {
    const escala = Number(escalaRaw);
    const precio = Number(precioRaw);

    if (Number.isFinite(precio)) {
      ultimoPrecio = precio;
    }

    if (!Number.isFinite(escala)) continue;
    if (cantidad <= escala) {
      return Number.isFinite(precio) ? precio : ultimoPrecio;
    }
  }

  return ultimoPrecio;
};

const PrenotaForm = forwardRef(function PrenotaForm({
  prenotaSeleccionada,
  sinvalmacen = 'A',
  onLimpiar,
  onGuardado,
  triggerAlta,
  triggerModificar,
  onHeaderActionsChange,
  onEstadoChange,
  onCreditoChange,
  onModoChange,
}, ref) {
  const navigate = useNavigate();
  const [modo, setModo] = useState('CONSULTA');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [detalles, setDetalles] = useState([]);
  const [articulos, setArticulos] = useState([]);
  const [inventarioAlmacen, setInventarioAlmacen] = useState({});
  const [clientes, setClientes] = useState([]);
  const [clienteBusqueda, setClienteBusqueda] = useState('');
  const [mostrarClientes, setMostrarClientes] = useState(false);
  const [clienteActivoIndex, setClienteActivoIndex] = useState(-1);
  const [articuloSeleccionado, setArticuloSeleccionado] = useState('');
  const [articuloBusqueda, setArticuloBusqueda] = useState('');
  const [mostrarArticulos, setMostrarArticulos] = useState(false);
  const [articuloActivoIndex, setArticuloActivoIndex] = useState(-1);
  const [cantidadInput, setCantidadInput] = useState('');
  const [invalidCell, setInvalidCell] = useState(null);
  const [tareasUsuarioModal, setTareasUsuarioModal] = useState([]);
  const [tareasModal, setTareasModal] = useState([]);
  const [mostrarListaModal, setMostrarListaModal] = useState(false);
  const [tareaModalActivaIndex, setTareaModalActivaIndex] = useState(0);
  const [modalMensaje, setModalMensaje] = useState('');
  const [mostrarSupervisorModal, setMostrarSupervisorModal] = useState(false);
  const [supervisorCredenciales, setSupervisorCredenciales] = useState({ usuario: '', password: '' });
  const [supervisorError, setSupervisorError] = useState('');
  const [supervisorLoading, setSupervisorLoading] = useState(false);
  const [supervisorAutorizado, setSupervisorAutorizado] = useState(null);
  const [mostrarCreditoModal, setMostrarCreditoModal] = useState(false);
  const [creditoModalLoading, setCreditoModalLoading] = useState(false);
  const [creditoModalError, setCreditoModalError] = useState('');
  const [pagares, setPagares] = useState([]);
  const [totalPagares, setTotalPagares] = useState(0);
  const [totalPagaresFlash, setTotalPagaresFlash] = useState(false);
  const [pagareForm, setPagareForm] = useState({ pafechcom: getDefaultFechaPagare(), pamonto: '' });
  const [mostrarCajaModal, setMostrarCajaModal] = useState(false);
  const [cajaModalLoading, setCajaModalLoading] = useState(false);
  const [cajaModalError, setCajaModalError] = useState('');
  const [cajaMetaLoading, setCajaMetaLoading] = useState(false);
  const [cajaEfectivo, setCajaEfectivo] = useState('');
  const [cajaRegistros, setCajaRegistros] = useState([]);
  const [cajaClienteBusqueda, setCajaClienteBusqueda] = useState('');
  const [mostrarCajaClientes, setMostrarCajaClientes] = useState(false);
  const [cajaClienteActivoIndex, setCajaClienteActivoIndex] = useState(-1);
  const [mostrarTraspasoModal, setMostrarTraspasoModal] = useState(false);
  const [traspasoModalLoading, setTraspasoModalLoading] = useState(false);
  const [traspasoModalError, setTraspasoModalError] = useState('');
  const [almacenesTraspaso, setAlmacenesTraspaso] = useState([]);
  const [traspasoClaveSeleccionada, setTraspasoClaveSeleccionada] = useState('');
  const [traspasoTipoSeleccionado, setTraspasoTipoSeleccionado] = useState('1');
  const [mostrarFactuModal, setMostrarFactuModal] = useState(false);
  const [factuModalLoading, setFactuModalLoading] = useState(false);
  const [factuModalError, setFactuModalError] = useState('');
  const [factuPrevModo, setFactuPrevModo] = useState('CONSULTA');
  const [usosFactura, setUsosFactura] = useState([]);
  const [formasPagoFactura, setFormasPagoFactura] = useState([]);
  const [factuClienteBusqueda, setFactuClienteBusqueda] = useState('');
  const [mostrarFactuClientes, setMostrarFactuClientes] = useState(false);
  const [factuClienteActivoIndex, setFactuClienteActivoIndex] = useState(-1);
  const [factuClienteRFC, setFactuClienteRFC] = useState('');
  const [factuUsoSeleccionado, setFactuUsoSeleccionado] = useState('');
  const [factuFormaPagoSeleccionada, setFactuFormaPagoSeleccionada] = useState('');
  const [nuevoDetalle, setNuevoDetalle] = useState({
    vacantida: '1',
    vaprecuni: '0',
    vaiva: '0',
  });
  const cajaEfectivoInputRef = useRef(null);
  const cajaClienteInputRef = useRef(null);
  const skipModoResetRef = useRef(false);
  const cantidadInputRef = useRef(null);
  const clienteInputRef = useRef(null);
  const articuloInputRef = useRef(null);
  const articuloDropdownRef = useRef(null);
  const clienteDropdownRef = useRef(null);
  const cobrarCerrarBtnRef = useRef(null);
  const detalleCellRefs = useRef({});
  const totalPagaresPrevRef = useRef(null);
  const totalPagaresFlashTimerRef = useRef(null);
  const lastTriggerModificarRef = useRef(0);

  const reproducirCampanaSuaveCobro = () => {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const inicio = ctx.currentTime + 0.01;

      const oscilador1 = ctx.createOscillator();
      const ganancia1 = ctx.createGain();
      oscilador1.type = 'sine';
      oscilador1.frequency.setValueAtTime(1318.5, inicio);
      ganancia1.gain.setValueAtTime(0.0001, inicio);
      ganancia1.gain.exponentialRampToValueAtTime(0.03, inicio + 0.015);
      ganancia1.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.16);
      oscilador1.connect(ganancia1);
      ganancia1.connect(ctx.destination);
      oscilador1.start(inicio);
      oscilador1.stop(inicio + 0.16);

      const oscilador2 = ctx.createOscillator();
      const ganancia2 = ctx.createGain();
      oscilador2.type = 'sine';
      oscilador2.frequency.setValueAtTime(1760, inicio + 0.08);
      ganancia2.gain.setValueAtTime(0.0001, inicio + 0.08);
      ganancia2.gain.exponentialRampToValueAtTime(0.02, inicio + 0.095);
      ganancia2.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.22);
      oscilador2.connect(ganancia2);
      ganancia2.connect(ctx.destination);
      oscilador2.start(inicio + 0.08);
      oscilador2.stop(inicio + 0.22);

      window.setTimeout(() => {
        ctx.close().catch(() => {});
      }, 350);
    } catch (error) {
      console.warn('No fue posible reproducir campana de cobro:', error);
    }
  };

  const isReadOnly = modo === 'CONSULTA';
  const canSelectCliente = modo === 'ALTA' || modo === 'EDICION';

  const totalDetalles = useMemo(
    () => detalles.reduce((acc, detalle) => acc + (toNumber(detalle.vacantida) * toNumber(detalle.vaprecuni)), 0),
    [detalles]
  );

  const totalVentaCaja = useMemo(
    () => toNumber(formData.vetotal || totalDetalles),
    [formData.vetotal, totalDetalles]
  );

  const pagoEfectivoRegistradoCaja = useMemo(
    () => (String(cajaEfectivo ?? '').trim() !== '' ? toNumber(cajaEfectivo) : toNumber(formData.vepago)),
    [cajaEfectivo, formData.vepago]
  );
  const totalPagareCaja = useMemo(() => toNumber(formData.vepagare), [formData.vepagare]);
  const totalTarjetaTransferCaja = useMemo(
    () => cajaRegistros.reduce((acc, row) => acc + toNumber(row?.chmonto), 0),
    [cajaRegistros]
  );
  const requeridoEfectivoCaja = useMemo(
    () => Math.max(totalVentaCaja - totalPagareCaja - totalTarjetaTransferCaja, 0),
    [totalVentaCaja, totalPagareCaja, totalTarjetaTransferCaja]
  );

  const cambioCaja = useMemo(
    () => pagoEfectivoRegistradoCaja + totalPagareCaja + totalTarjetaTransferCaja - totalVentaCaja,
    [totalVentaCaja, pagoEfectivoRegistradoCaja, totalPagareCaja, totalTarjetaTransferCaja]
  );

  const articulosFiltrados = useMemo(() => {
    const termino = normalizeSearchText(articuloBusqueda.trim());
    if (!termino) return articulos;

    const tokens = termino.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return articulos;

    return articulos
      .filter((articulo) => {
        const clave = normalizeSearchText(articulo.carclave || '');
        const descripcion = normalizeSearchText(articulo.cardescri || '');
        const searchable = `${clave} ${descripcion}`;
        return tokens.every((token) => searchable.includes(token));
      });
  }, [articulos, articuloBusqueda]);

  const clientesFiltrados = useMemo(() => {
    const termino = normalizeSearchText(clienteBusqueda.trim());
    if (!termino) return clientes;

    const tokens = termino.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return clientes;

    return clientes
      .filter((cliente) => {
        const rfc = normalizeSearchText(cliente.cclrfc || '');
        const nombre = normalizeSearchText(cliente.cclnombre || '');
        const searchable = `${rfc} ${nombre}`;
        return tokens.every((token) => searchable.includes(token));
      });
  }, [clientes, clienteBusqueda]);

  const factuClientesFiltrados = useMemo(() => {
    const termino = normalizeSearchText(factuClienteBusqueda.trim());
    if (!termino) return clientes;

    const tokens = termino.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return clientes;

    return clientes
      .filter((cliente) => {
        const rfc = normalizeSearchText(cliente.cclrfc || '');
        const nombre = normalizeSearchText(cliente.cclnombre || '');
        const searchable = `${rfc} ${nombre}`;
        return tokens.every((token) => searchable.includes(token));
      });
  }, [clientes, factuClienteBusqueda]);

  const cajaClientesFiltrados = useMemo(() => {
    const termino = normalizeSearchText(cajaClienteBusqueda.trim());
    if (!termino) return clientes;

    const tokens = termino.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return clientes;

    return clientes
      .filter((cliente) => {
        const rfc = normalizeSearchText(cliente.cclrfc || '');
        const nombre = normalizeSearchText(cliente.cclnombre || '');
        const searchable = `${rfc} ${nombre}`;
        return tokens.every((token) => searchable.includes(token));
      });
  }, [clientes, cajaClienteBusqueda]);

  const tareasModalFiltradas = useMemo(() => {
    const esModoConsulta = modo === 'CONSULTA';
    const esModoEdicion = modo === 'ALTA' || modo === 'EDICION';

    return tareasModal.filter((tarea) => {
      const esModal = toBooleanFlag(tarea?.ctamodal);
      const permiteEdicion = toBooleanFlag(tarea?.ctaedicio);
      const permiteConsulta = toBooleanFlag(tarea?.ctaconsul);

      if (!esModal) return false;
      if (esModoConsulta) return permiteConsulta;
      if (esModoEdicion) return permiteEdicion;
      return false;
    });
  }, [tareasModal, modo]);

  const tieneTareaCaja = useMemo(() => tareasUsuarioModal.some((tarea) => {
    const comando = String(tarea?.ctacomando || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const descripcion = String(tarea?.ctadescri || tarea?.ctanombre || tarea?.codtare || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

    return comando === 'modal caja' || (descripcion.includes('caja') && Boolean(tarea?.tppermis));
  }), [tareasUsuarioModal]);

  useEffect(() => {
    if (!mostrarListaModal) return;
    setTareaModalActivaIndex(0);
    setModalMensaje('');
  }, [mostrarListaModal, modo]);

  useEffect(() => {
    if (!mostrarListaModal && !mostrarSupervisorModal && !mostrarCreditoModal && !mostrarCajaModal && !mostrarTraspasoModal && !mostrarFactuModal) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mostrarListaModal, mostrarSupervisorModal, mostrarCreditoModal, mostrarCajaModal, mostrarTraspasoModal, mostrarFactuModal]);

  useEffect(() => {
    setFormData((prev) => ({ ...prev, vetotal: formatCurrency(totalDetalles) }));
  }, [totalDetalles]);

  useEffect(() => {
    if (!mostrarCreditoModal) {
      totalPagaresPrevRef.current = null;
      setTotalPagaresFlash(false);
      if (totalPagaresFlashTimerRef.current) {
        clearTimeout(totalPagaresFlashTimerRef.current);
        totalPagaresFlashTimerRef.current = null;
      }
      return;
    }

    if (totalPagaresPrevRef.current === null) {
      totalPagaresPrevRef.current = totalPagares;
      return;
    }

    if (totalPagaresPrevRef.current !== totalPagares) {
      setTotalPagaresFlash(true);
      totalPagaresPrevRef.current = totalPagares;

      if (totalPagaresFlashTimerRef.current) {
        clearTimeout(totalPagaresFlashTimerRef.current);
      }

      totalPagaresFlashTimerRef.current = setTimeout(() => {
        setTotalPagaresFlash(false);
      }, 650);
    }
  }, [totalPagares, mostrarCreditoModal]);

  useEffect(() => {
    const loadArticulos = async () => {
      try {
        const allArticulos = [];
        const seen = new Set();
        let requestParams = { page: 1 };
        let hasNextPage = true;

        while (hasNextPage) {
          const response = await articulosAPI.getAll(requestParams);
          const payload = response?.data ?? response;
          const batch = extractList(payload);

          batch.forEach((articulo) => {
            const key = String(articulo?.carclave || '');
            if (!key || seen.has(key)) return;
            seen.add(key);
            allArticulos.push(articulo);
          });

          if (!payload?.next) {
            hasNextPage = false;
            continue;
          }

          const nextUrl = String(payload.next || '');
          const pageMatch = nextUrl.match(/[?&]page=(\d+)/i);
          if (pageMatch) {
            requestParams = { page: Number(pageMatch[1]) };
          } else {
            hasNextPage = false;
          }
        }

        setArticulos(allArticulos);
      } catch (err) {
        console.error('Error cargando artículos:', err);
      }
    };

    const loadClientes = async () => {
      try {
        const allClientes = [];
        const seen = new Set();
        let requestParams = { page: 1 };
        let hasNextPage = true;

        while (hasNextPage) {
          const response = await clientesAPI.getAll(requestParams);
          const payload = response?.data ?? response;
          const batch = extractList(payload);

          batch.forEach((cliente) => {
            const key = String(cliente?.cclrfc || '');
            if (!key || seen.has(key)) return;
            seen.add(key);
            allClientes.push(cliente);
          });

          if (!payload?.next) {
            hasNextPage = false;
            continue;
          }

          const nextUrl = String(payload.next || '');
          const pageMatch = nextUrl.match(/[?&]page=(\d+)/i);
          if (pageMatch) {
            requestParams = { page: Number(pageMatch[1]) };
          } else {
            hasNextPage = false;
          }
        }

        setClientes(allClientes);
      } catch (err) {
        console.error('Error cargando clientes:', err);
      }
    };

    loadArticulos();
    loadClientes();
  }, []);

  useEffect(() => {
    if (!sinvalmacen) return;
    const loadInventario = async () => {
      try {
        const response = await articulosAPI.inventarioPorAlmacen(sinvalmacen);
        setInventarioAlmacen(response?.data ?? response ?? {});
      } catch (err) {
        console.error('Error cargando inventario por almacén:', err);
      }
    };
    loadInventario();
  }, [sinvalmacen]);

  useEffect(() => {
    const cargarTareasModal = async () => {
      try {
        const response = await tareasAPI.getMisTareas();
        const lista = extractList(response).filter((permiso) => {
          if (!Boolean(permiso?.tppermis)) return false;
          const interfaz = String(permiso?.tarinter || '').trim().toLowerCase();
          return interfaz !== 'compras';
        });
        setTareasUsuarioModal(lista);
        setTareasModal(lista);
      } catch (err) {
        console.error('Error cargando tareas del usuario para modal:', err);
        setTareasUsuarioModal([]);
        setTareasModal([]);
      }
    };

    cargarTareasModal();
  }, [triggerAlta]);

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
      await handleGuardar();
      setMostrarListaModal(false);
      return;
    }

    if (comando === 'cancelar') {
      handleCancelar();
      setMostrarListaModal(false);
      return;
    }

    if (comando === 'limpiar') {
      handleLimpiar();
      setMostrarListaModal(false);
      return;
    }

    if (comando === 'cerrar_venta' || comando === 'cerrarventa' || comando === 'cerrar') {
      await handleCerrarVenta();
      setMostrarListaModal(false);
      return;
    }

    if (comando.startsWith('/')) {
      navigate(comando);
      setMostrarListaModal(false);
      return;
    }

    if (comandoNormalizado === 'modal credito') {
      const abierto = await abrirModalCredito();
      if (abierto) {
        setMostrarListaModal(false);
        setModalMensaje('');
      }
      return;
    }

    if (comandoNormalizado === 'modal caja') {
      const abierto = await abrirModalCaja();
      if (abierto) {
        setMostrarListaModal(false);
        setModalMensaje('');
      }
      return;
    }

    if (comandoNormalizado === 'modal traspaso') {
      const abierto = await abrirModalTraspaso();
      if (abierto) {
        setMostrarListaModal(false);
        setModalMensaje('');
      }
      return;
    }

    if (comandoNormalizado === 'modal factu' || comandoNormalizado === 'modal factura') {
      const abierto = await abrirModalFactu();
      if (abierto) {
        setMostrarListaModal(false);
        setModalMensaje('');
      }
      return;
    }

    setModalMensaje(`Comando no implementado: ${tarea.ctacomando}`);
  };

  const abrirSupervisorModal = () => {
    setSupervisorCredenciales({ usuario: '', password: '' });
    setSupervisorError('');
    setSupervisorLoading(false);
    setSupervisorAutorizado(null);
    setMostrarSupervisorModal(true);
  };

  const validarSupervisor = async () => {
    const usuario = String(supervisorCredenciales.usuario || '').trim();
    const password = String(supervisorCredenciales.password || '').trim();

    if (!usuario || !password) {
      setSupervisorError('Debe ingresar usuario y contraseña del supervisor.');
      return;
    }

    try {
      setSupervisorLoading(true);
      setSupervisorError('');
      const response = await usuariosAPI.validarSupervisor({ usuario, password });
      const tareasSupervisor = extractList(response?.data?.tareas).filter((permiso) => Boolean(permiso?.tppermis));
      setSupervisorAutorizado(response?.data?.supervisor || null);
      setTareasModal(tareasSupervisor);
      setTareaModalActivaIndex(0);
      setModalMensaje('');
      setMostrarSupervisorModal(false);
      setMostrarListaModal(true);
    } catch (err) {
      const mensaje = err?.response?.data?.error || 'No fue posible validar el supervisor.';
      setSupervisorError(mensaje);
    } finally {
      setSupervisorLoading(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (mostrarCreditoModal) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setMostrarCreditoModal(false);
        }
        return;
      }

      if (mostrarCajaModal) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setMostrarCajaModal(false);
        }
        return;
      }

      if (mostrarTraspasoModal) {
        if (event.key === 'Escape') {
          event.preventDefault();
          cerrarModalTraspaso();
          return;
        }

        if (event.key === 'Enter') {
          event.preventDefault();
          if (!traspasoModalLoading) {
            Promise.resolve(confirmarTraspasoVenta());
          }
        }
        return;
      }

      if (mostrarFactuModal) {
        if (event.key === 'Escape') {
          event.preventDefault();
          cerrarModalFactu();
          return;
        }

        if (event.key === 'Enter') {
          event.preventDefault();
          if (!factuModalLoading) {
            Promise.resolve(confirmarRegistrarFactura());
          }
        }
        return;
      }

      if (event.ctrlKey && (event.key || '').toLowerCase() === 's') {
        event.preventDefault();
        if (!mostrarListaModal && !mostrarSupervisorModal) {
          abrirSupervisorModal();
        }
        return;
      }

      if (event.ctrlKey && (event.key || '').toLowerCase() === 'l') {
        event.preventDefault();
        if (modo === 'CONSULTA') {
          setFormData({
            ...initialFormData,
            vealmacen: sinvalmacen || '',
          });
          setDetalles([]);
          setArticuloSeleccionado('');
          setArticuloBusqueda('');
          setMostrarArticulos(false);
          setArticuloActivoIndex(-1);
          setClienteBusqueda('');
          setMostrarClientes(false);
          setClienteActivoIndex(-1);
          setModo('ALTA');
          setError(null);
          if (onLimpiar) onLimpiar();
          focusCantidad();
        } else {
          focusCantidad();
        }
        return;
      }

      if (event.ctrlKey && (event.key || '').toLowerCase() === 'm') {
        event.preventDefault();
        if (!mostrarListaModal) {
          setSupervisorAutorizado(null);
          setTareasModal(tareasUsuarioModal);
          setMostrarListaModal(true);
        }
        return;
      }

      if (event.ctrlKey && (event.key || '').toLowerCase() === 'k') {
        event.preventDefault();
        if (modo !== 'ALTA' && modo !== 'EDICION') return;
        if (mostrarListaModal || mostrarSupervisorModal || mostrarCajaModal || mostrarTraspasoModal || mostrarFactuModal) return;

        if (!tieneTareaCaja) {
          setError('No tienes permiso para acceder al Modal Caja.');
          return;
        }

        setError(null);
        Promise.resolve(abrirModalCaja());
        return;
      }

      if (event.ctrlKey && (event.key || '').toLowerCase() === 't') {
        if (!tieneTareaCaja) {
          event.preventDefault();
          setError('No tienes permiso para acceder al Modal Caja.');
          return;
        }

        event.preventDefault();
        setError(null);

        if (!mostrarListaModal && !mostrarSupervisorModal) {
          Promise.resolve(abrirModalCaja());
        }
        return;
      }

      if (mostrarSupervisorModal) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setMostrarSupervisorModal(false);
          return;
        }

        if (event.key === 'Enter') {
          event.preventDefault();
          validarSupervisor();
        }
        return;
      }

      if (!mostrarListaModal) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        setMostrarListaModal(false);
        setSupervisorAutorizado(null);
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
        ejecutarComandoTareaModal(tareaActiva);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    modo,
    detalles,
    sinvalmacen,
    mostrarCreditoModal,
    mostrarCajaModal,
    mostrarTraspasoModal,
    mostrarFactuModal,
    mostrarListaModal,
    mostrarSupervisorModal,
    tareaModalActivaIndex,
    tieneTareaCaja,
    tareasModalFiltradas,
    tareasUsuarioModal,
    supervisorCredenciales,
    traspasoModalLoading,
    factuModalLoading,
    loading,
    onLimpiar,
  ]);

  useEffect(() => {
    if (!prenotaSeleccionada) return;

    const clienteRfc = typeof prenotaSeleccionada.vecliente === 'object'
      ? (prenotaSeleccionada.vecliente?.cclrfc || '')
      : (prenotaSeleccionada.vecliente || '');
    const clienteNombre = prenotaSeleccionada.cliente_nombre
      || (typeof prenotaSeleccionada.vecliente === 'object' ? (prenotaSeleccionada.vecliente?.cclnombre || '') : '');

    setFormData({
      veconsecu: prenotaSeleccionada.veconsecu || '',
      veventa: prenotaSeleccionada.veventa || '',
      vecredito: Boolean(prenotaSeleccionada.vecredito),
      vepago: prenotaSeleccionada.vepago ?? '',
      vepagoche: prenotaSeleccionada.vepagoche ?? '',
      vepagare: prenotaSeleccionada.vepagare ?? prenotaSeleccionada.vesaldo ?? '',
      vesaldo: prenotaSeleccionada.vesaldo ?? '',
      vefechven: toInputDateTime(prenotaSeleccionada.vefechven),
      veestado: Boolean(prenotaSeleccionada.veestado),
      vefolio: prenotaSeleccionada.vefolio || '',
      vetipoven: prenotaSeleccionada.vetipoven || 'T',
      vecliente: clienteRfc,
      veuso: prenotaSeleccionada.veuso || '',
      veformpag: prenotaSeleccionada.veformpag || '',
      veconsdev: prenotaSeleccionada.veconsdev || '',
      vefechdev: toInputDateTime(prenotaSeleccionada.vefechdev),
      verespons: typeof prenotaSeleccionada.verespons === 'object'
        ? (prenotaSeleccionada.verespons?.cusclave || '')
        : (prenotaSeleccionada.verespons || ''),
      vealmacen: prenotaSeleccionada.vealmacen || '',
      vetotal: formatCurrency(prenotaSeleccionada.vetotal || 0),
    });

    setClienteBusqueda(
      clienteRfc && clienteNombre
        ? `${clienteRfc} - ${clienteNombre}`
        : clienteRfc
    );
    setMostrarClientes(false);
    setClienteActivoIndex(-1);

    if (skipModoResetRef.current) {
      skipModoResetRef.current = false;
    } else {
      setModo('CONSULTA');
    }
    setError(null);

    const loadDetalles = async () => {
      try {
        const data = await detallesPrenotaAPI.getByVenta(prenotaSeleccionada.veconsecu);
        const lista = extractList(data).map(mapDetalleFromApi);
        lista.sort((a, b) => (parseInt(b.vaconsecu, 10) || 0) - (parseInt(a.vaconsecu, 10) || 0));
        setDetalles(lista);
      } catch (err) {
        console.error('Error cargando detalles de prenota:', err);
        setDetalles([]);
      }
    };

    loadDetalles();
  }, [prenotaSeleccionada]);

  useEffect(() => {
    if (triggerAlta > 0) {
      setFormData({
        ...initialFormData,
        vealmacen: sinvalmacen || '',
      });
      setDetalles([]);
      setArticuloSeleccionado('');
      setArticuloBusqueda('');
      setMostrarArticulos(false);
      setArticuloActivoIndex(-1);
      setClienteBusqueda('');
      setMostrarClientes(false);
      setClienteActivoIndex(-1);
      setModo('ALTA');
      setError(null);
    }
  }, [triggerAlta, sinvalmacen]);

  useEffect(() => {
    if (triggerModificar <= lastTriggerModificarRef.current) return;
    lastTriggerModificarRef.current = triggerModificar;

    if (!prenotaSeleccionada) return;
    if (Boolean(prenotaSeleccionada.veestado)) {
      setModo('CONSULTA');
      return;
    }

    const almacenPrenota = String(prenotaSeleccionada.vealmacen || '').trim().toUpperCase();
    const almacenUsuario = String(sinvalmacen || '').trim().toUpperCase();
    if (almacenPrenota && almacenUsuario && almacenPrenota !== almacenUsuario) {
      setError(`No se puede modificar: la prenota pertenece al almacén "${almacenPrenota}" y tu almacén es "${almacenUsuario}".`);
      setModo('CONSULTA');
      return;
    }

    const tipo = String(prenotaSeleccionada.vetipoven || '').trim().toUpperCase();
    if (tipo === 'M' || tipo === 'I') {
      setError(`No se puede modificar: el tipo de venta "${tipo}" no permite edición.`);
      setModo('CONSULTA');
      return;
    }

    setModo('EDICION');
    setError(null);
  }, [triggerModificar, prenotaSeleccionada, sinvalmacen]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleCancelar = () => {
    if (prenotaSeleccionada) {
      setModo('CONSULTA');
      return;
    }

    setFormData(initialFormData);
    setDetalles([]);
    setModo('CONSULTA');
    if (onLimpiar) onLimpiar();
  };

  const handleLimpiar = () => {
    setFormData(initialFormData);
    setDetalles([]);
    setArticuloSeleccionado('');
    setArticuloBusqueda('');
    setMostrarArticulos(false);
    setArticuloActivoIndex(-1);
    setClienteBusqueda('');
    setMostrarClientes(false);
    setClienteActivoIndex(-1);
    setModo('CONSULTA');
    setError(null);
    if (onLimpiar) onLimpiar();
  };

  useEffect(() => {
    if (canSelectCliente) return;
    setMostrarClientes(false);
    setClienteActivoIndex(-1);
  }, [canSelectCliente]);

  const focusCantidad = () => {
    setTimeout(() => {
      cantidadInputRef.current?.focus();
      cantidadInputRef.current?.select?.();
    }, 0);
  };

  const buildDetalleCellKey = (index, field) => `${index}-${field}`;

  const setDetalleCellRef = (index, field, element) => {
    const key = buildDetalleCellKey(index, field);
    if (!element) {
      delete detalleCellRefs.current[key];
      return;
    }

    detalleCellRefs.current[key] = element;
  };

  const focusDetalleCell = (index, field) => {
    const key = buildDetalleCellKey(index, field);
    setTimeout(() => {
      const cellInput = detalleCellRefs.current[key];
      cellInput?.focus();
      cellInput?.select?.();
    }, 0);
  };

  const obtenerPrecioArticuloPorAlmacen = async (claveArticulo, cantidadNumero) => {
    const almacenConfig = await obtenerConfiguracionArticuloPorAlmacen(claveArticulo);
    if (!almacenConfig) return 0;
    return obtenerPrecioPorEscala(almacenConfig, cantidadNumero);
  };

  const obtenerConfiguracionArticuloPorAlmacen = async (claveArticulo) => {
    try {
      const response = await articulosAPI.getAlmacenes(claveArticulo);
      const almacenes = extractList(response);
      return almacenes.find((item) => String(item?.aaalmacen || '').trim() === String(sinvalmacen || '').trim()) || null;
    } catch (err) {
      console.error('Error obteniendo precios por almacén:', err);
      return null;
    }
  };

  const handleAgregarDetalle = async (articuloForzado = null) => {
    const termino = articuloBusqueda.trim().toLowerCase();
    const exactoPorTexto = articulos.find((item) => {
      const clave = String(item.carclave || '').toLowerCase();
      const descripcion = String(item.cardescri || '').toLowerCase();
      const etiqueta = `${clave} - ${descripcion}`;
      return termino && (clave === termino || etiqueta === termino);
    });

    const claveElegida = articuloForzado?.carclave || articuloSeleccionado || exactoPorTexto?.carclave;
    if (!claveElegida) {
      setError('Selecciona un artículo para agregar al detalle');
      return;
    }

    const cantidadNormalizada = normalizeCantidad(cantidadInput).replace(/\.$/, '');
    const cantidadNumero = Number(cantidadNormalizada || 0);
    if (!(cantidadNumero > 0)) {
      setError('CANTIDAD debe ser mayor que cero');
      focusCantidad();
      return;
    }

    const articulo = articulos.find((item) => item.carclave === claveElegida);
    if (!articulo) {
      setError('El artículo seleccionado no existe');
      return;
    }

    const almacenConfig = await obtenerConfiguracionArticuloPorAlmacen(claveElegida);
    const precioEscala = almacenConfig ? obtenerPrecioPorEscala(almacenConfig, cantidadNumero) : 0;

    const detalle = {
      idLocal: `local-${Date.now()}`,
      vaarticul: articulo.carclave,
      cardescri: articulo.cardescri || '',
      cumdescri: articulo.unidad_nombre || articulo.carunimed?.cumdescri || articulo.carunimed || '',
      vacantida: cantidadNormalizada,
      vaprecuni: String(precioEscala || 0),
      vaiva: nuevoDetalle.vaiva,
      vaprecio1: almacenConfig?.aaprecio1,
      vaprecio2: almacenConfig?.aaprecio2,
      vaprecio3: almacenConfig?.aaprecio3,
      vaprecio4: almacenConfig?.aaprecio4,
      vaprecio5: almacenConfig?.aaprecio5,
      vaprecio6: almacenConfig?.aaprecio6,
      vaprecio7: almacenConfig?.aaprecio7,
      vaprecio8: almacenConfig?.aaprecio8,
      vaprecio9: almacenConfig?.aaprecio9,
      vaprecio10: almacenConfig?.aapreci10,
    };

    setDetalles((prev) => [detalle, ...prev]);
    setArticuloSeleccionado('');
    setArticuloBusqueda('');
    setMostrarArticulos(false);
    setArticuloActivoIndex(-1);
    setCantidadInput('0.00');
    setNuevoDetalle({ vacantida: '1', vaprecuni: '0', vaiva: '0' });
    setError(null);
    focusCantidad();
  };

  const handleArticuloBusquedaChange = (event) => {
    const valor = event.target.value;
    setArticuloBusqueda(valor);
    setArticuloSeleccionado('');
    setMostrarArticulos(true);
    setArticuloActivoIndex(-1);
  };

  const seleccionarArticulo = (articulo) => {
    setArticuloSeleccionado(articulo.carclave);
    setArticuloBusqueda(`${articulo.carclave} - ${articulo.cardescri || ''}`.trim());
    setMostrarArticulos(false);
    setArticuloActivoIndex(-1);
    setError(null);
    handleAgregarDetalle(articulo);
  };

  const handleCantidadChange = (event) => {
    const normalized = normalizeCantidad(event.target.value);
    setCantidadInput(formatCantidad(normalized));
  };

  const handleClienteBusquedaChange = (event) => {
    const valor = event.target.value;
    setClienteBusqueda(valor);
    setMostrarClientes(true);
    setClienteActivoIndex(-1);
    setFormData((prev) => ({ ...prev, vecliente: '' }));
  };

  const seleccionarCliente = (cliente) => {
    const rfc = cliente.cclrfc || '';
    const nombre = cliente.cclnombre || '';

    setFormData((prev) => ({
      ...prev,
      vecliente: rfc,
    }));
    setClienteBusqueda(rfc && nombre ? `${rfc} - ${nombre}` : rfc);
    setMostrarClientes(false);
    setClienteActivoIndex(-1);
    setError(null);
  };

  const handleClienteKeyDown = (event) => {
    if (!mostrarClientes || clientesFiltrados.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setClienteActivoIndex((prev) => {
        const next = prev + 1;
        return next >= clientesFiltrados.length ? 0 : next;
      });
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setClienteActivoIndex((prev) => {
        if (prev <= 0) return clientesFiltrados.length - 1;
        return prev - 1;
      });
      return;
    }

    if (event.key === 'Enter' && clienteActivoIndex >= 0) {
      event.preventDefault();
      seleccionarCliente(clientesFiltrados[clienteActivoIndex]);
    }
  };

  const handleCantidadFocus = (event) => {
    setCantidadInput('0.00');
    requestAnimationFrame(() => {
      event.target?.select?.();
    });
  };

  const handleCantidadKeyDown = (event) => {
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
    setError(null);
    setMostrarArticulos(true);
    articuloInputRef.current?.focus();
  };

  const handleArticuloKeyDown = (event) => {
    if (!mostrarArticulos || articulosFiltrados.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setArticuloActivoIndex((prev) => {
        const next = prev + 1;
        return next >= articulosFiltrados.length ? 0 : next;
      });
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setArticuloActivoIndex((prev) => {
        if (prev <= 0) return articulosFiltrados.length - 1;
        return prev - 1;
      });
      return;
    }

    if (event.key === 'Enter' && articuloActivoIndex >= 0) {
      event.preventDefault();
      handleAgregarDetalle(articulosFiltrados[articuloActivoIndex]);
    }
  };

  useEffect(() => {
    if (!mostrarArticulos || articuloActivoIndex < 0) return;
    const dropdown = articuloDropdownRef.current;
    if (!dropdown) return;
    const activeItem = dropdown.children[articuloActivoIndex];
    if (activeItem) {
      activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [articuloActivoIndex, mostrarArticulos]);

  useEffect(() => {
    if (!mostrarClientes || clienteActivoIndex < 0) return;
    const dropdown = clienteDropdownRef.current;
    if (!dropdown) return;
    const activeItem = dropdown.children[clienteActivoIndex];
    if (activeItem) {
      activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [clienteActivoIndex, mostrarClientes]);

  const handleDetalleChange = async (index, field, value) => {
    const detalleActual = detalles[index];
    if (!detalleActual) return;

    if (field === 'vacantida') {
      setInvalidCell((prev) => {
        if (!prev) return prev;
        return (prev.index === index && prev.field === field) ? null : prev;
      });
    }

    setError(null);
    setInvalidCell((prev) => {
      if (!prev) return prev;
      return (prev.index === index && prev.field === field) ? null : prev;
    });
    setDetalles((prev) => prev.map((detalle, currentIndex) => {
      if (currentIndex !== index) return detalle;
      return { ...detalle, [field]: value };
    }));

    if (field !== 'vacantida') return;

    const claveArticulo = detalleActual?.vaarticul;
    if (!claveArticulo) return;

    const cantidadNumero = Number(value);
    if (!Number.isFinite(cantidadNumero) || cantidadNumero <= 0) return;

    const nuevoPrecio = await obtenerPrecioArticuloPorAlmacen(claveArticulo, cantidadNumero);

    setDetalles((prev) => prev.map((detalle, currentIndex) => {
      if (currentIndex !== index) return detalle;
      return {
        ...detalle,
        vaprecuni: String(nuevoPrecio || 0),
      };
    }));
  };

  const handleDetalleBlur = (index, field, value) => {
    if (field === 'vacantida') {
      const cantidadNumero = Number(value);
      if (!Number.isFinite(cantidadNumero) || cantidadNumero <= 0) {
        setError('CANTIDAD debe ser mayor que cero');
        setInvalidCell({ index, field });
        focusDetalleCell(index, field);
        return;
      }

      setError(null);
      setInvalidCell((prev) => {
        if (!prev) return prev;
        return (prev.index === index && prev.field === field) ? null : prev;
      });
      return;
    }

  };

  const handleEliminarDetalle = (index) => {
    setDetalles((prev) => prev.filter((_, currentIndex) => currentIndex !== index));
  };

  const buildPrenotaPayload = () => ({
    veconsecu: formData.veconsecu.trim(),
    veventa: formData.veventa.trim() || null,
    vecredito: Boolean(formData.vecredito),
    vepago: toNumber(formData.vepago),
    vepagoche: toNumber(formData.vepagoche),
    vepagare: toNumber(formData.vepagare ?? formData.vesaldo),
    vesaldo: toNumber(formData.vesaldo),
    vefechven: toServerDateTime(formData.vefechven),
    veestado: Boolean(formData.veestado),
    vefolio: formData.vefolio.trim() || null,
    vetipoven: formData.vetipoven || 'T',
    vecliente: formData.vecliente.trim() || null,
    veuso: formData.veuso.trim() || null,
    veformpag: formData.veformpag.trim() || null,
    veconsdev: formData.veconsdev.trim() || null,
    vefechdev: toServerDateTime(formData.vefechdev),
    verespons: formData.verespons.trim() || null,
    vealmacen: (modo === 'ALTA' ? sinvalmacen : formData.vealmacen).trim() || null,
    vetotal: toNumber(formData.vetotal),
  });

  const syncDetalles = async (veconsecu) => {
    // 1. Obtener detalles actuales de la BD para detectar eliminados.
    let existentesEnBD = [];
    try {
      const bdData = await detallesPrenotaAPI.getByVenta(veconsecu);
      existentesEnBD = extractList(bdData);
    } catch {
      existentesEnBD = [];
    }

    // 2. Determinar cuáles detalles de la BD ya no están en el array local.
    // PK compuesta: (vaconsven, vaconsecu)
    const clavesLocales = new Set(
      detalles
        .filter((d) => d.vaconsven && d.vaconsecu != null)
        .map((d) => `${d.vaconsven},${d.vaconsecu}`)
    );

    const porEliminar = existentesEnBD.filter(
      (d) => d.vaconsven && d.vaconsecu != null && !clavesLocales.has(`${d.vaconsven},${d.vaconsecu}`)
    );

    // 3. Eliminar de la BD los que el usuario quitó del listado.
    if (porEliminar.length > 0) {
      await Promise.allSettled(
        porEliminar.map((d) => detallesPrenotaAPI.delete(d.vaconsven, d.vaconsecu))
      );
    }

    // 4. Asignar vaconsecu = max+1 a cada nuevo (de abajo hacia arriba), el último agregado queda con valor más alto.
    const maxBD = existentesEnBD.reduce((m, d) => Math.max(m, parseInt(d.vaconsecu, 10) || 0), 0);
    const maxLocal = detalles.reduce((m, d) => Math.max(m, parseInt(d.vaconsecu, 10) || 0), 0);
    let nextSecu = Math.max(maxBD, maxLocal) + 1;

    // Recorrer de abajo hacia arriba para que el más reciente (arriba) reciba el número más alto.
    const secuencias = new Array(detalles.length);
    for (let i = detalles.length - 1; i >= 0; i--) {
      const d = detalles[i];
      secuencias[i] = (!d.vaconsven || d.vaconsecu == null) ? nextSecu++ : d.vaconsecu;
    }

    // 5. Crear o actualizar los detalles que quedan.
    const tareas = detalles.map((detalle, i) => {
      const isNew = !detalle.vaconsven || detalle.vaconsecu == null;
      const vaconsecu = secuencias[i];
      const payload = {
        vaconsecu,
        vaconsven: veconsecu,
        vaarticul: detalle.vaarticul,
        vacantida: parseFloat(toNumber(detalle.vacantida).toFixed(3)),
        vaprecuni: parseFloat(toNumber(detalle.vaprecuni).toFixed(2)),
        vaiva: parseFloat(toNumber(detalle.vaiva).toFixed(6)),
      };

      if (!isNew) {
        return detallesPrenotaAPI.update(detalle.vaconsven, detalle.vaconsecu, payload);
      }

      return detallesPrenotaAPI.create(payload);
    });

    await Promise.all(tareas);
  };

  const syncDetallesDirecto = async (veconsecu, listaDetalles) => {
    const maxLocal = listaDetalles.reduce((m, d) => Math.max(m, parseInt(d.vaconsecu, 10) || 0), 0);
    let nextSecu = maxLocal + 1;

    const secuencias = new Array(listaDetalles.length);
    for (let i = listaDetalles.length - 1; i >= 0; i--) {
      const d = listaDetalles[i];
      secuencias[i] = (!d.vaconsven || d.vaconsecu == null) ? nextSecu++ : d.vaconsecu;
    }

    const tareas = listaDetalles.map((detalle, i) => {
      const isNew = !detalle.vaconsven || detalle.vaconsecu == null;
      const vaconsecu = secuencias[i];
      const payload = {
        vaconsecu,
        vaconsven: veconsecu,
        vaarticul: detalle.vaarticul,
        vacantida: parseFloat(toNumber(detalle.vacantida).toFixed(3)),
        vaprecuni: parseFloat(toNumber(detalle.vaprecuni).toFixed(2)),
        vaiva: parseFloat(toNumber(detalle.vaiva).toFixed(6)),
        forzar_precio: true,
      };

      if (!isNew) {
        return detallesPrenotaAPI.update(detalle.vaconsven, detalle.vaconsecu, payload);
      }

      return detallesPrenotaAPI.create(payload);
    });

    await Promise.all(tareas);
  };

  const guardarPrenota = async ({ silent = false, keepEditing = false } = {}) => {
    if (modo !== 'ALTA' && !formData.veconsecu.trim()) {
      setError('El campo veconsecu es obligatorio');
      return null;
    }

    if (detalles.length === 0) {
      setError('Debes agregar al menos un artículo al detalle');
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      // Recalcular total desde detalles para evitar stale state
      const totalCalculado = detalles.reduce(
        (acc, d) => acc + (toNumber(d.vacantida) * toNumber(d.vaprecuni)), 0
      );
      setFormData((prev) => ({ ...prev, vetotal: formatCurrency(totalCalculado) }));

      const payload = { ...buildPrenotaPayload(), vetotal: Math.round(totalCalculado * 100) / 100 };
      console.log('[guardarPrenota] modo:', modo, 'payload:', payload);
      let saved;

      if (modo === 'ALTA') {
        saved = await prenotasAPI.create(payload);
      } else {
        saved = await prenotasAPI.update(formData.veconsecu, payload);
      }

      const consecutivo = saved?.veconsecu || formData.veconsecu;
      await syncDetalles(consecutivo);

      const detallesActualizados = await detallesPrenotaAPI.getByVenta(consecutivo).catch(() => null);
      if (detallesActualizados) {
        const listaActualizada = extractList(detallesActualizados).map(mapDetalleFromApi);
        listaActualizada.sort((a, b) => (parseInt(b.vaconsecu, 10) || 0) - (parseInt(a.vaconsecu, 10) || 0));
        setDetalles(listaActualizada);
      }

      const latest = await prenotasAPI.getById(consecutivo).catch(() => saved);
      setModo(keepEditing ? 'EDICION' : 'CONSULTA');

      if (keepEditing) {
        skipModoResetRef.current = true;
      }

      if (onGuardado) {
        onGuardado(latest || { ...payload, veconsecu: consecutivo });
      }

      if (!silent) {
        alert('✅ Prenota guardada exitosamente');
      }

      return latest || { ...payload, veconsecu: consecutivo };
    } catch (err) {
      console.error('Error guardando prenota:', err);
      console.error('Response data:', err?.response?.data);
      const data = err?.response?.data;
      let apiMessage = '';

      if (data) {
        if (typeof data === 'string') {
          // Detectar respuestas HTML (errores 500) y no mostrarlas completas
          apiMessage = data.includes('<!DOCTYPE') || data.includes('<html')
            ? 'Error interno del servidor'
            : data.slice(0, 300);
        } else if (data.detail) {
          apiMessage = data.detail;
        } else if (data.message) {
          apiMessage = data.message;
        } else if (typeof data === 'object') {
          // Django REST Framework field validation errors: { field: ["error1", ...], ... }
          const fieldErrors = Object.entries(data)
            .map(([field, errors]) => {
              const msgs = Array.isArray(errors) ? errors.join(', ') : String(errors);
              return `${field}: ${msgs}`;
            })
            .join(' | ');
          apiMessage = fieldErrors || '';
        }
      }

      setError(apiMessage || 'No fue posible guardar la prenota');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleGuardar = async () => {
    await guardarPrenota({ silent: false });
  };

  const actualizarPagares = (lista) => {
    const normalizada = Array.isArray(lista) ? lista : [];
    setPagares(normalizada);
    setTotalPagares(calcularTotalPagares(normalizada));
  };

  const cargarPagaresVenta = async (veconsecu) => {
    if (!veconsecu) {
      actualizarPagares([]);
      return;
    }

    const response = await pagaresPrenotaAPI.getByVenta(veconsecu);
    const lista = extractList(response);
    actualizarPagares(lista);
  };

  const refrescarVentaCredito = async (veconsecu) => {
    if (!veconsecu) return;

    const ventaActualizada = await prenotasAPI.getById(veconsecu);
    const saldoCredito = ventaActualizada?.vesaldo ?? 0;
    const totalCaja = ventaActualizada?.vepagoche ?? 0;
    const pagoEfectivo = ventaActualizada?.vepago ?? 0;
    setFormData((prev) => ({
      ...prev,
      vecredito: Boolean(ventaActualizada?.vecredito),
      vepago: pagoEfectivo,
      vepagoche: totalCaja,
      vepagare: saldoCredito,
      vesaldo: saldoCredito,
    }));
  };

  const cerrarModalCredito = async () => {
    const veconsecu = formData.veconsecu?.trim();
    setMostrarCreditoModal(false);
    setCreditoModalError('');

    if (!veconsecu) return;

    try {
      await refrescarVentaCredito(veconsecu);
    } catch (err) {
      console.error('No fue posible refrescar datos de crédito:', err);
    }
  };

  const cargarCajaVenta = async (veconsecu) => {
    if (!veconsecu) {
      setCajaRegistros([]);
      return;
    }

    const response = await cajaPrenotaAPI.getByVenta(veconsecu);
    const lista = extractList(response);
    setCajaRegistros(lista);
  };

  const getCajaClienteDisplay = (rfc) => {
    const clave = String(rfc || '').trim();
    if (!clave) return '';
    const clienteEncontrado = clientes.find((cliente) => cliente.cclrfc === clave);
    if (!clienteEncontrado) return clave;
    const nombre = clienteEncontrado.cclnombre || '';
    return nombre ? `${clave} - ${nombre}` : clave;
  };

  const persistirDatosCajaPrenota = async (updates = {}) => {
    const veconsecu = formData.veconsecu?.trim();
    if (!veconsecu) return;

    setCajaMetaLoading(true);
    setCajaModalError('');

    try {
      await prenotasAPI.update(veconsecu, {
        ...buildPrenotaPayload(),
        ...updates,
      });
    } catch (err) {
      const apiMessage = err?.response?.data?.detail || err?.response?.data?.message;
      setCajaModalError(apiMessage || 'No fue posible actualizar cliente o tipo de venta en la prenota.');
    } finally {
      setCajaMetaLoading(false);
    }
  };

  const seleccionarCajaCliente = (cliente) => {
    const rfc = cliente.cclrfc || '';
    const nombre = cliente.cclnombre || '';
    const display = rfc && nombre ? `${rfc} - ${nombre}` : rfc;

    setFormData((prev) => ({
      ...prev,
      vecliente: rfc,
    }));
    setClienteBusqueda(display);
    setCajaClienteBusqueda(display);
    setMostrarCajaClientes(false);
    setCajaClienteActivoIndex(-1);
    void persistirDatosCajaPrenota({ vecliente: rfc || null });
  };

  const handleCajaClienteBusquedaChange = (event) => {
    const valor = event.target.value;
    setCajaClienteBusqueda(valor);
    setMostrarCajaClientes(true);
    setCajaClienteActivoIndex(-1);
    setFormData((prev) => ({ ...prev, vecliente: '' }));
  };

  const handleCajaClienteKeyDown = (event) => {
    if (!mostrarCajaClientes || cajaClientesFiltrados.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setCajaClienteActivoIndex((prev) => {
        const next = prev + 1;
        return next >= cajaClientesFiltrados.length ? 0 : next;
      });
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setCajaClienteActivoIndex((prev) => {
        if (prev <= 0) return cajaClientesFiltrados.length - 1;
        return prev - 1;
      });
      return;
    }

    if (event.key === 'Enter' && cajaClienteActivoIndex >= 0) {
      event.preventDefault();
      seleccionarCajaCliente(cajaClientesFiltrados[cajaClienteActivoIndex]);
    }
  };

  const handleCajaTipoVentaChange = (event) => {
    const nuevoTipo = event.target.value;
    setFormData((prev) => ({
      ...prev,
      vetipoven: nuevoTipo,
    }));
    void persistirDatosCajaPrenota({ vetipoven: nuevoTipo || 'T' });
  };

  const abrirModalCaja = async () => {
    const guardada = await guardarPrenota({ silent: true, keepEditing: true });
    const consecutivo = guardada?.veconsecu || formData.veconsecu;

    if (!consecutivo) {
      setModalMensaje('No fue posible determinar el consecutivo de la venta.');
      return false;
    }

    setCajaModalLoading(true);
    setCajaModalError('');

    try {
      await Promise.all([
        refrescarVentaCredito(consecutivo),
        cargarCajaVenta(consecutivo),
      ]);
      setCajaClienteBusqueda(getCajaClienteDisplay(formData.vecliente));
      setMostrarCajaClientes(false);
      setCajaClienteActivoIndex(-1);
      setCajaEfectivo('');
      setMostrarCajaModal(true);
      return true;
    } catch (err) {
      const apiMessage = err?.response?.data?.detail || err?.response?.data?.message;
      setModalMensaje(apiMessage || 'No fue posible abrir el modal de caja.');
      return false;
    } finally {
      setCajaModalLoading(false);
    }
  };

  const cerrarModalCaja = async () => {
    const veconsecu = formData.veconsecu?.trim();
    setMostrarCajaModal(false);
    setCajaModalError('');
    setMostrarCajaClientes(false);
    setCajaClienteActivoIndex(-1);

    if (!veconsecu) return;

    try {
      await refrescarVentaCredito(veconsecu);
    } catch (err) {
      console.error('No fue posible refrescar datos de caja:', err);
    }
  };

  useEffect(() => {
    if (!mostrarCajaModal) return undefined;

    window.setTimeout(() => {
      cajaEfectivoInputRef.current?.focus();
      cajaEfectivoInputRef.current?.select?.();
    }, 0);

    const handleCajaModalEsc = (event) => {
      if (event.key !== 'Escape') return;
      if (cajaModalLoading) return;
      event.preventDefault();
      cerrarModalCaja();
    };

    document.addEventListener('keydown', handleCajaModalEsc);
    return () => document.removeEventListener('keydown', handleCajaModalEsc);
  }, [mostrarCajaModal, cajaModalLoading]);

  const registrarMovimientoCaja = async ({ numero, monto, formPag = null, numecue = null }) => {
    const veconsecu = formData.veconsecu?.trim();
    if (!veconsecu) {
      setCajaModalError('No existe consecutivo de venta para registrar cobro.');
      return;
    }

    setCajaModalLoading(true);
    setCajaModalError('');

    try {
      await cajaPrenotaAPI.create({
        chnumero: numero,
        chconsven: veconsecu,
        chfecha: new Date().toISOString().slice(0, 10),
        chmonto: monto,
        choperaci: 'VENTA',
        chescritu: true,
        chmontcaj: true,
        chnumecue: numecue || null,
        chformpag: formPag,
      });

      await Promise.all([
        cargarCajaVenta(veconsecu),
        refrescarVentaCredito(veconsecu),
      ]);
    } catch (err) {
      const apiMessage = err?.response?.data?.detail || err?.response?.data?.message;
      setCajaModalError(apiMessage || 'No fue posible registrar el cobro en caja.');
    } finally {
      setCajaModalLoading(false);
    }
  };

  const solicitarMonto = (mensaje) => {
    while (true) {
      const entrada = window.prompt(mensaje, '0.00');
      if (entrada === null) {
        setCajaModalError('');
        return null;
      }

      const monto = toNumber(entrada);
      if (!(monto > 0)) {
        setCajaModalError('El monto capturado debe ser mayor a cero.');
        window.alert('El monto capturado debe ser mayor a cero.');
        continue;
      }

      const montoNegativo = monto * -1;
      const cambioActual = toNumber(cambioCaja);
      if (!(montoNegativo > cambioActual && montoNegativo < 0)) {
        const mensajeError = 'Se excede el pago del tatal de la venta.';
        setCajaModalError(mensajeError);
        window.alert(mensajeError);
        continue;
      }

      return monto;
    }
  };

  const solicitarUltimos4 = () => {
    const entrada = window.prompt('Capture las 4 últimas cifras del ticket aprobado:', '');
    if (entrada === null) return null;
    const limpio = String(entrada).trim();
    if (!/^\d{4}$/.test(limpio)) {
      setCajaModalError('Las 4 últimas cifras deben ser numéricas.');
      return null;
    }
    return limpio;
  };

  const handleRegistrarTransferencia = async () => {
    const monto = solicitarMonto('Monto transferido y corroborado:');
    if (monto === null) return;

    const confirmar = window.confirm(`¿Registrar transferencia por $${formatCurrency(monto)}?`);
    if (!confirmar) return;

    await registrarMovimientoCaja({ numero: 'TRANSFERENCIA', monto, formPag: '03' });
  };

  const handleRegistrarTarjetaCredito = async () => {
    const monto = solicitarMonto('Monto cobrado con Tarjeta de Crédito:');
    if (monto === null) return;
    const ultimos4 = solicitarUltimos4();
    if (ultimos4 === null) return;

    const confirmar = window.confirm(`¿Registrar pago con T. de Crédito por $${formatCurrency(monto)}?`);
    if (!confirmar) return;

    await registrarMovimientoCaja({ numero: 'TARJETA CREDITO', monto, formPag: '04', numecue: ultimos4 });
  };

  const handleRegistrarTarjetaDebito = async () => {
    const monto = solicitarMonto('Monto cobrado con Tarjeta de Débito:');
    if (monto === null) return;
    const ultimos4 = solicitarUltimos4();
    if (ultimos4 === null) return;

    const confirmar = window.confirm(`¿Registrar pago con T. de Débito por $${formatCurrency(monto)}?`);
    if (!confirmar) return;

    await registrarMovimientoCaja({ numero: 'TARJETA DEBITO', monto, formPag: '28', numecue: ultimos4 });
  };

  const handleEliminarCajaRegistro = async (chconsecu, chalmacen) => {
    const veconsecu = formData.veconsecu?.trim();
    setCajaModalLoading(true);
    setCajaModalError('');

    try {
      await cajaPrenotaAPI.delete(chconsecu, chalmacen);
      if (veconsecu) {
        await Promise.all([
          cargarCajaVenta(veconsecu),
          refrescarVentaCredito(veconsecu),
        ]);
      }
    } catch (err) {
      const apiMessage = err?.response?.data?.detail || err?.response?.data?.message;
      setCajaModalError(apiMessage || 'No fue posible borrar el registro de caja.');
    } finally {
      setCajaModalLoading(false);
    }
  };

  const handleCobrarYCerrarCaja = async () => {
    const veconsecu = formData.veconsecu?.trim();
    if (!veconsecu) {
      setCajaModalError('No existe consecutivo de venta para cerrar.');
      return;
    }

    if (toNumber(cambioCaja) < 0) {
      setCajaModalError('No se puede cobrar y cerrar mientras el cambio sea menor que cero.');
      return;
    }

    const efectivoCapturado = toNumber(cajaEfectivo);
    if (efectivoCapturado < requeridoEfectivoCaja) {
      setCajaModalError('El efectivo capturado no cubre el efectivo requerido para cerrar.');
      return;
    }

    const confirmar = window.confirm('¿Confirmas cobro y cierre de la venta?');
    if (!confirmar) return;

    setCajaModalLoading(true);
    setCajaModalError('');

    try {
      await prenotasAPI.update(veconsecu, {
        ...buildPrenotaPayload(),
        vepago: efectivoCapturado,
      });

      let updated;
      try {
        updated = await prenotasAPI.cerrarVenta(veconsecu, { tipo: 'caja' });
      } catch (actionError) {
        if (actionError?.response?.status === 404 || actionError?.response?.status === 405) {
          updated = await prenotasAPI.update(veconsecu, { ...buildPrenotaPayload(), veestado: true });
        } else {
          throw actionError;
        }
      }

      const ventaCerrada = await prenotasAPI.getById(veconsecu).catch(() => (
        updated || { ...formData, vepago: efectivoCapturado, veestado: true }
      ));

      setFormData((prev) => ({
        ...prev,
        vepago: efectivoCapturado,
        veestado: true,
      }));
      setModo('CONSULTA');

      if (onGuardado) {
        onGuardado(ventaCerrada);
      }

      setMostrarCajaModal(false);
      alert('✅ Cobro registrado y venta cerrada exitosamente.');
    } catch (err) {
      const apiMessage = err?.response?.data?.detail || err?.response?.data?.message;
      setCajaModalError(apiMessage || 'No fue posible registrar cobro y cerrar la venta.');
    } finally {
      setCajaModalLoading(false);
    }
  };

  const cargarCatalogoTraspaso = async () => {
    const response = await almacenesTraspasoAPI.getAll({ limit: 100 });
    const lista = extractList(response);
    setAlmacenesTraspaso(lista);
    return lista;
  };

  const abrirModalTraspaso = async () => {
    const guardada = await guardarPrenota({ silent: true });

    if (!guardada) {
      setModalMensaje('No fue posible guardar la prenota antes de abrir el modal de traspaso.');
      return false;
    }

    const consecutivo = guardada?.veconsecu || formData.veconsecu;

    if (!consecutivo) {
      setModalMensaje('No fue posible determinar el consecutivo de la venta.');
      return false;
    }

    setTraspasoModalLoading(true);
    setTraspasoModalError('');

    try {
      const opciones = await cargarCatalogoTraspaso();
      if (opciones.length === 0) {
        setModalMensaje('El catálogo escalmtr no tiene datos para seleccionar.');
        return false;
      }

      // Flujo solicitado: Guardar -> Modificar (modo edición) -> Modal Traspaso.
      setModo('EDICION');

      const seleccionInicial = String(formData.veconsdev || opciones[0]?.catclave || '').trim();
      setTraspasoClaveSeleccionada(seleccionInicial);
      setTraspasoTipoSeleccionado('1');
      setMostrarTraspasoModal(true);
      return true;
    } catch (err) {
      const apiMessage = err?.response?.data?.detail || err?.response?.data?.message;
      setModalMensaje(apiMessage || 'No fue posible abrir el modal de traspaso.');
      return false;
    } finally {
      setTraspasoModalLoading(false);
    }
  };

  const cerrarModalTraspaso = () => {
    setMostrarTraspasoModal(false);
    setTraspasoModalError('');
    // Al cancelar el modal, volver a modo edición.
    setModo('EDICION');
  };

  const actualizarPreciosPorTipoTraspaso = async (tipo) => {
    if (detalles.length === 0) return detalles;

    const detallesActualizados = await Promise.all(
      detalles.map(async (detalle) => {
        const clave = detalle.vaarticul;
        if (!clave) return detalle;

        const almacenConfig = await obtenerConfiguracionArticuloPorAlmacen(clave);
        if (!almacenConfig) return detalle;

        const nuevoPrecio = tipo === '1'
          ? toNumber(almacenConfig.aacostpro)
          : toNumber(almacenConfig.aaprecio1);

        return { ...detalle, vaprecuni: String(nuevoPrecio) };
      })
    );

    setDetalles(detallesActualizados);
    return detallesActualizados;
  };

  const confirmarTraspasoVenta = async () => {
    const veconsecu = String(formData.veconsecu || '').trim();
    const catclave = String(traspasoClaveSeleccionada || '').trim();
    const tipoTraspaso = Number(traspasoTipoSeleccionado || 1);

    if (!veconsecu) {
      setTraspasoModalError('No existe consecutivo de venta para traspasar.');
      return;
    }

    if (!catclave) {
      setTraspasoModalError('Selecciona una opción de traspaso.');
      return;
    }

    if (![1, 2].includes(tipoTraspaso)) {
      setTraspasoModalError('Selecciona un tipo de traspaso válido.');
      return;
    }

    setTraspasoModalLoading(true);
    setTraspasoModalError('');
    let previewWindow = null;

    try {
      // Actualizar precios según tipo de traspaso antes de ejecutar
      console.log('[TRASPASO] Paso 1: actualizarPreciosPorTipoTraspaso');
      const detallesConPrecio = await actualizarPreciosPorTipoTraspaso(traspasoTipoSeleccionado);

      // Sincronizar detalles actualizados a la BD
      console.log('[TRASPASO] Paso 2: syncDetallesDirecto');
      await syncDetallesDirecto(veconsecu, detallesConPrecio);

      const payloadVenta = {
        ...buildPrenotaPayload(),
        vetipoven: 'S',
        veconsdev: catclave,
      };

      console.log('[TRASPASO] Paso 3: prenotasAPI.update');
      await prenotasAPI.update(veconsecu, payloadVenta);

      console.log('[TRASPASO] Paso 4: prenotasAPI.getById');
      const ventaActualizada = await prenotasAPI.getById(veconsecu);

      // Paso 4.5: Comparar pemastloc entre almacén origen y destino
      console.log('[TRASPASO] Paso 4.5: comparar pemastloc');
      const comparacion = await almacenesTraspasoAPI.compararMastloc(sinvalmacen, catclave);
      const mastlocData = comparacion?.data ?? comparacion;
      const mastlocIguales = Boolean(mastlocData?.son_iguales);

      let openUrl = null;

      if (!mastlocIguales) {
        // pemastloc DIFERENTE: crear registro de traspaso + iDocs (flujo original)
        console.log('[TRASPASO] Paso 5: traspasosPrenotaAPI.create (mastloc diferentes)');
        await traspasosPrenotaAPI.create({
          trconsven: veconsecu,
          tralmatra: catclave,
          trtipotra: tipoTraspaso,
          trreponsa: ventaActualizada?.verespons || formData.verespons || null,
          trnombarch: null,
        });

        // La carpeta provisional está fuera de MEDIA_ROOT y no es pública.
        // Reservamos la pestaña y la dirigimos a la carpeta al cerrar.
        previewWindow = window.open('about:blank', '_blank');
      }

      console.log('[TRASPASO] Paso 6: cerrarVenta');
      let ventaCerrada;
      try {
        ventaCerrada = await prenotasAPI.cerrarVenta(veconsecu, { tipo: 'traspaso', almacen_destino: catclave });
      } catch (actionError) {
        if (actionError?.response?.status === 404 || actionError?.response?.status === 405) {
          ventaCerrada = await prenotasAPI.update(veconsecu, { ...payloadVenta, veestado: true });
        } else {
          throw actionError;
        }
      }

      const idocsFinales = ventaCerrada?.idocs;
      const urlFinal = idocsFinales?.index_url || idocsFinales?.folder_url;
      if (urlFinal) {
        openUrl = urlFinal;
        if (previewWindow && !previewWindow.closed) {
          previewWindow.location.replace(urlFinal);
        } else if (!previewWindow) {
          window.open(urlFinal, '_blank', 'noopener,noreferrer');
        }
      } else if (previewWindow && !previewWindow.closed) {
        previewWindow.close();
      }

      if (mastlocIguales) {
        // pemastloc IGUAL: registrar compra en estcompr + detalles en esdcomar
        console.log('[TRASPASO] Paso 7: registrar compra (mastloc iguales)');
        const ventaFinalParaCompra = await prenotasAPI.getById(veconsecu).catch(() => ventaCerrada);
        const veventa = String(ventaFinalParaCompra?.veventa || ventaCerrada?.veventa || '').trim();

        // Obtener catclipro del almacén origen para usarlo como proveedor
        const almOrigen = almacenesTraspaso.find((a) => a.catclave === sinvalmacen);
        const proveedorOrigen = almOrigen?.catclipro || null;

        if (veventa) {
          await comprasAPI.create({
            coconsecu: veventa,
            cofactura: `TRASPASO ${sinvalmacen || ''}`.trim(),
            coestado: false,
            coprovedo: proveedorOrigen,
            cofechcom: new Date().toISOString(),
            cosituaci: false,
            coalmacen: catclave,
            coimporte: toNumber(formData.vetotal || totalDetalles),
            cotipodoc: 'T',
          });

          // Insertar detalles de la compra desde el grid de prenotas
          for (const detalle of detallesConPrecio) {
            await detallesCompraAPI.create({
              caconscom: veventa,
              caarticul: detalle.vaarticul,
              caalmacen: catclave,
              cacantida: toNumber(detalle.vacantida),
              cacostuni: toNumber(detalle.vaprecuni),
              caestado: false,
              cavalidad: false,
            });
          }
        }
      }

      const ventaFinal = await prenotasAPI.getById(veconsecu).catch(() => (
        ventaCerrada || { ...formData, ...payloadVenta, veestado: true }
      ));

      setFormData((prev) => ({
        ...prev,
        vetipoven: 'S',
        veconsdev: catclave,
        veestado: true,
      }));

      setModo('CONSULTA');

      if (onGuardado) {
        onGuardado(ventaFinal);
      }

      setMostrarTraspasoModal(false);
      const mensajeExtra = mastlocIguales
        ? '\nSe registró compra en almacén destino.'
        : (openUrl ? `\niDocs: ${openUrl}` : '');
      alert(`✅ Traspaso ejecutado y venta cerrada correctamente.${mensajeExtra}`);
    } catch (err) {
      if (previewWindow && !previewWindow.closed) {
        previewWindow.close();
      }
      console.error('[confirmarTraspasoVenta] Error:', err?.response?.status, err?.response?.data || err?.message);
      const errorData = err?.response?.data;
      let apiMessage = '';
      if (typeof errorData === 'string') {
        // Si la respuesta es HTML (p.ej. Server Error 500), extraer solo el texto visible.
        apiMessage = errorData.includes('<html')
          ? 'Error interno del servidor al ejecutar el traspaso. Revise los logs del servidor.'
          : errorData;
      } else if (errorData && typeof errorData === 'object') {
        apiMessage = errorData?.trconsven?.[0]
          || errorData?.tralmatra?.[0]
          || errorData?.trtipotra?.[0]
          || errorData?.non_field_errors?.[0]
          || errorData?.detail
          || errorData?.message
          || Object.values(errorData).flat().find((v) => typeof v === 'string')
          || '';
      }
      setTraspasoModalError(apiMessage || err?.message || 'No fue posible ejecutar el traspaso.');
    } finally {
      setTraspasoModalLoading(false);
    }
  };

  const cargarCatalogosFactu = async () => {
    const [usosResponse, formasResponse] = await Promise.all([
      usosFacturaAPI.getAll({ limit: 100 }),
      formasPagoFacturaAPI.getAll({ limit: 100 }),
    ]);
    const usos = extractList(usosResponse);
    const formas = extractList(formasResponse);
    setUsosFactura(usos);
    setFormasPagoFactura(formas);
    return { usos, formas };
  };

  const seleccionarClienteFactu = (cliente) => {
    const rfc = cliente?.cclrfc || '';
    const nombre = cliente?.cclnombre || '';
    setFactuClienteRFC(rfc);
    setFactuClienteBusqueda(rfc && nombre ? `${rfc} - ${nombre}` : rfc);
    setMostrarFactuClientes(false);
    setFactuClienteActivoIndex(-1);
    setFactuModalError('');
  };

  const handleFactuClienteChange = (event) => {
    const valor = event.target.value;
    setFactuClienteBusqueda(valor);
    setFactuClienteRFC('');
    setMostrarFactuClientes(true);
    setFactuClienteActivoIndex(-1);
  };

  const handleFactuClienteKeyDown = (event) => {
    if (!mostrarFactuClientes || factuClientesFiltrados.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setFactuClienteActivoIndex((prev) => {
        const next = prev + 1;
        return next >= factuClientesFiltrados.length ? 0 : next;
      });
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setFactuClienteActivoIndex((prev) => {
        if (prev <= 0) return factuClientesFiltrados.length - 1;
        return prev - 1;
      });
      return;
    }

    if (event.key === 'Enter' && factuClienteActivoIndex >= 0) {
      event.preventDefault();
      seleccionarClienteFactu(factuClientesFiltrados[factuClienteActivoIndex]);
    }
  };

  const abrirModalFactu = async () => {
    const veconsecu = String(formData.veconsecu || '').trim();
    if (!veconsecu) {
      setModalMensaje('Primero guarda la prenota para poder registrar factura.');
      return false;
    }

    setFactuModalLoading(true);
    setFactuModalError('');

    try {
      const venta = await prenotasAPI.getById(veconsecu);

      const ventaCerrada = Boolean(venta?.veestado);
      if (!ventaCerrada) {
        setModalMensaje('El Modal Factu solo se puede abrir cuando la prenota esta cerrada.');
        return false;
      }

      const tipoVenta = String(venta?.vetipoven || '').trim().toUpperCase();
      if (!tiposVentaFactuPermitidos.has(tipoVenta)) {
        setModalMensaje('Solo se puede facturar cuando el tipo de venta es T o F.');
        return false;
      }

      if (hasTimbreFactu(venta)) {
        setModalMensaje('Esta venta ya tiene timbre fiscal y no permite abrir Modal Factu.');
        return false;
      }

      const catalogos = await cargarCatalogosFactu();

      if (catalogos.usos.length === 0) {
        setModalMensaje('El catalogo escuso no tiene datos.');
        return false;
      }
      if (catalogos.formas.length === 0) {
        setModalMensaje('El catalogo escforpa no tiene datos.');
        return false;
      }

      const rfcActual = String(venta?.vecliente || '').trim();
      const clienteEncontrado = clientes.find((cliente) => String(cliente?.cclrfc || '').trim() === rfcActual);

      setFactuPrevModo(modo);
      setFactuClienteRFC(rfcActual);
      setFactuClienteBusqueda(clienteEncontrado
        ? `${clienteEncontrado.cclrfc} - ${clienteEncontrado.cclnombre || ''}`
        : rfcActual);
      setMostrarFactuClientes(false);
      setFactuClienteActivoIndex(-1);

      const usoInicial = String(venta?.veuso || '').trim();
      const formaInicial = String(venta?.veformpag || '').trim();
      setFactuUsoSeleccionado(usoInicial || catalogos.usos[0]?.cusclave || '');
      setFactuFormaPagoSeleccionada(formaInicial || catalogos.formas[0]?.cfpclave || '');

      setMostrarFactuModal(true);
      return true;
    } catch (err) {
      const apiMessage = err?.response?.data?.detail || err?.response?.data?.message;
      setModalMensaje(apiMessage || 'No fue posible abrir el modal Factu.');
      return false;
    } finally {
      setFactuModalLoading(false);
    }
  };

  const cerrarModalFactu = () => {
    setMostrarFactuModal(false);
    setFactuModalError('');
    setMostrarFactuClientes(false);
    setFactuClienteActivoIndex(-1);
    setModo(factuPrevModo || 'CONSULTA');
  };

  const confirmarRegistrarFactura = async () => {
    const veconsecu = String(formData.veconsecu || '').trim();
    const uso = String(factuUsoSeleccionado || '').trim();
    const forma = String(factuFormaPagoSeleccionada || '').trim();
    const clienteTexto = String(factuClienteBusqueda || '').trim();
    const clienteFinal = String(factuClienteRFC || clienteTexto.split(' - ')[0] || '').trim();

    if (!veconsecu) {
      setFactuModalError('No existe consecutivo de venta para registrar factura.');
      return;
    }

    if (!uso) {
      setFactuModalError('Selecciona un uso de factura.');
      return;
    }

    if (!forma) {
      setFactuModalError('Selecciona una forma de pago.');
      return;
    }

    setFactuModalLoading(true);
    setFactuModalError('');

    try {
      const ventaActual = await prenotasAPI.getById(veconsecu);
      const ventaCerrada = Boolean(ventaActual?.veestado);
      const tipoVentaActual = String(ventaActual?.vetipoven || '').trim().toUpperCase();

      if (!ventaCerrada) {
        setFactuModalError('La prenota debe estar cerrada para registrar factura.');
        return;
      }

      if (!tiposVentaFactuPermitidos.has(tipoVentaActual)) {
        setFactuModalError('No se puede facturar este tipo de venta. Solo T o F.');
        return;
      }

      if (hasTimbreFactu(ventaActual)) {
        setFactuModalError('La venta ya cuenta con timbre fiscal y no permite cambios de facturacion.');
        return;
      }

      const ventaFactu = await prenotasAPI.actualizarFactuDatos(veconsecu, {
        vecliente: clienteFinal || null,
        vetipofac: 'F',
        veuso: uso,
        veformpag: forma,
      });

      const ventaActualizada = await prenotasAPI.getById(veconsecu).catch(() => ventaFactu || null);
      const clienteEncontrado = clientes.find((cliente) => String(cliente?.cclrfc || '').trim() === clienteFinal);
      const clienteDisplay = clienteEncontrado
        ? `${clienteEncontrado.cclrfc} - ${clienteEncontrado.cclnombre || ''}`.trim()
        : (clienteTexto || clienteFinal);

      setFormData((prev) => ({
        ...prev,
        vecliente: clienteFinal,
        vetipoven: 'F',
        veuso: uso,
        veformpag: forma,
      }));

      setClienteBusqueda(clienteDisplay);
      setMostrarFactuModal(false);

      if (onGuardado && ventaActualizada) {
        onGuardado(ventaActualizada);
      }

      const ventaEstaCerrada = Boolean(ventaActualizada?.veestado);
      if (tieneTareaCaja && !ventaEstaCerrada) {
        await abrirModalCaja();
      } else {
        setModo(factuPrevModo || modo);
        alert('✅ Datos de factura registrados correctamente.');
      }
    } catch (err) {
      const errorData = err?.response?.data;
      const detailText = String(errorData?.detail || errorData?.message || '').toLowerCase();
      const bloqueoPorTimbre = detailText.includes('timbre');

      if (bloqueoPorTimbre) {
        setFactuModalError('La venta ya esta timbrada (FETIMBRE) y ya no permite modificar cliente, uso, forma de pago ni tipo de venta.');
        return;
      }

      const apiMessage = errorData?.vecliente?.[0]
        || errorData?.vetipofac?.[0]
        || errorData?.veuso?.[0]
        || errorData?.veformpag?.[0]
        || errorData?.detail
        || errorData?.message;
      setFactuModalError(apiMessage || 'No fue posible registrar los datos de factura.');
    } finally {
      setFactuModalLoading(false);
    }
  };

  const abrirModalCredito = async () => {
    const guardada = await guardarPrenota({ silent: true });
    const consecutivo = guardada?.veconsecu || formData.veconsecu;

    if (!consecutivo) {
      setModalMensaje('No fue posible determinar el consecutivo de la venta.');
      return false;
    }

    setCreditoModalLoading(true);
    setCreditoModalError('');

    try {
      await cargarPagaresVenta(consecutivo);
      setPagareForm({ pafechcom: getDefaultFechaPagare(), pamonto: '' });
      setMostrarCreditoModal(true);
      return true;
    } catch (err) {
      const apiMessage = err?.response?.data?.detail || err?.response?.data?.message;
      setModalMensaje(apiMessage || 'No fue posible cargar los pagarés de la venta.');
      return false;
    } finally {
      setCreditoModalLoading(false);
    }
  };

  const handleCrearPagare = async () => {
    const veconsecu = formData.veconsecu?.trim();
    if (!veconsecu) {
      setCreditoModalError('Primero guarda la prenota para generar el pagaré.');
      return;
    }

    const monto = toNumber(pagareForm.pamonto);
    if (!(monto > 0)) {
      setCreditoModalError('El monto del pagaré debe ser mayor que cero.');
      return;
    }

    setCreditoModalLoading(true);
    setCreditoModalError('');

    try {
      const pagareCreado = await pagaresPrenotaAPI.create({
        paconsven: veconsecu,
        pafechcom: pagareForm.pafechcom,
        pamonto: monto,
      });

      if (pagareCreado) {
        setPagares((prev) => {
          const siguiente = [...prev, pagareCreado];
          setTotalPagares(calcularTotalPagares(siguiente));
          return siguiente;
        });
      }

      await cargarPagaresVenta(veconsecu);
      await refrescarVentaCredito(veconsecu);
      setPagareForm({ pafechcom: getDefaultFechaPagare(), pamonto: '' });
    } catch (err) {
      const errorData = err?.response?.data;
      const apiMessage = errorData?.pamonto?.[0] || errorData?.detail || errorData?.message;
      setCreditoModalError(apiMessage || 'No fue posible crear el pagaré.');
    } finally {
      setCreditoModalLoading(false);
    }
  };

  const handleEliminarPagare = async (paconsecu, paalmacen) => {
    const veconsecu = formData.veconsecu?.trim();
    setPagares((prev) => {
      const siguiente = prev.filter((pagare) => String(pagare?.paconsecu) !== String(paconsecu) || pagare?.paalmacen !== paalmacen);
      setTotalPagares(calcularTotalPagares(siguiente));
      return siguiente;
    });

    setCreditoModalLoading(true);
    setCreditoModalError('');
    try {
      await pagaresPrenotaAPI.delete(paconsecu, paalmacen);
      if (veconsecu) {
        await cargarPagaresVenta(veconsecu);
        await refrescarVentaCredito(veconsecu);
      }
    } catch (err) {
      if (veconsecu) {
        await cargarPagaresVenta(veconsecu).catch(() => {});
      }
      const apiMessage = err?.response?.data?.detail || err?.response?.data?.message;
      setCreditoModalError(apiMessage || 'No fue posible eliminar el pagaré.');
    } finally {
      setCreditoModalLoading(false);
    }
  };

  const handleImprimirPagare = async () => {
    const veconsecu = formData.veconsecu?.trim();
    if (!veconsecu) {
      setCreditoModalError('No existe consecutivo de venta para imprimir pagaré.');
      return;
    }

    setCreditoModalLoading(true);
    setCreditoModalError('');

    try {
      await pagaresPrenotaAPI.imprimirPagare({ veconsecu });
      await cerrarModalCredito();
      alert('✅ Pagaré impreso y registros confirmados.');
    } catch (err) {
      const apiMessage = err?.response?.data?.detail || err?.response?.data?.message;
      setCreditoModalError(apiMessage || 'No fue posible imprimir el pagaré.');
    } finally {
      setCreditoModalLoading(false);
    }
  };

  const handleCerrarVenta = async () => {
    setError('La prenota solo se puede cerrar desde el modal de Caja o el modal de Traspaso.');
  };

  useImperativeHandle(ref, () => ({
    save: handleGuardar,
    cancel: handleCancelar,
    clear: handleLimpiar,
    closeVenta: handleCerrarVenta,
  }));

  useEffect(() => {
    if (!onHeaderActionsChange) return;

    const canEdit = modo === 'ALTA' || modo === 'EDICION';
    onHeaderActionsChange({
      canSave: canEdit && !loading,
      canCancel: canEdit && !loading,
      canClear: !loading,
      canClose: modo === 'CONSULTA' && Boolean(prenotaSeleccionada) && !loading && !Boolean(formData.veestado),
    });

    return () => {
      onHeaderActionsChange(null);
    };
  }, [onHeaderActionsChange, modo, loading, prenotaSeleccionada, formData.veestado]);

  useEffect(() => {
    if (onEstadoChange) {
      onEstadoChange(Boolean(formData.veestado));
    }
  }, [onEstadoChange, formData.veestado]);

  useEffect(() => {
    if (onCreditoChange) {
      onCreditoChange(Boolean(formData.vecredito));
    }
  }, [onCreditoChange, formData.vecredito]);

  useEffect(() => {
    if (onModoChange) {
      onModoChange(modo);
    }
  }, [onModoChange, modo]);

  return (
    <div className="prenota-form-container">
      {mostrarCreditoModal && (
        <div className="prenota-tareas-modal-overlay">
          <div className="prenota-tareas-modal-panel" role="dialog" aria-modal="true" aria-label="Modal de crédito">
            <div className="prenota-tareas-modal-header">
              <strong>Modal Crédito</strong>
            </div>

            <p className="tareas-modal-ayuda">
              Venta: {formData.veconsecu || '-'} · Total venta: ${formatCurrency(formData.vetotal || totalDetalles)} · Total pagarés:{' '}
              <span className={`credito-total-pagares ${totalPagaresFlash ? 'is-flash' : ''}`}>
                ${formatCurrency(totalPagares)}
              </span>
            </p>

            <div className="credito-pagare-row">
              <div className="credito-pagare-field">
                <label htmlFor="pagare-fecha">Fecha de Pago</label>
                <input
                  id="pagare-fecha"
                  type="date"
                  value={pagareForm.pafechcom}
                  onChange={(event) => setPagareForm((prev) => ({ ...prev, pafechcom: event.target.value }))}
                  disabled={creditoModalLoading}
                />
              </div>

              <div className="credito-pagare-field">
                <label htmlFor="pagare-monto">Monto del Pagaré</label>
                <input
                  id="pagare-monto"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={pagareForm.pamonto}
                  onChange={(event) => setPagareForm((prev) => ({ ...prev, pamonto: event.target.value }))}
                  disabled={creditoModalLoading}
                />
              </div>

              <div className="credito-pagare-action">
                <button type="button" className="btn btn-primary" onClick={handleCrearPagare} disabled={creditoModalLoading}>
                  Crear Pagaré
                </button>
              </div>
            </div>

            {pagares.length === 0 ? (
              <p className="tareas-modal-empty">No hay pagarés capturados para esta venta.</p>
            ) : (
              <div className="table-responsive esdpagar-grid-wrap" style={{ maxHeight: 220, overflow: 'auto' }}>
                <table className="details-table compact-details esdpagar-grid-table">
                  <thead>
                    <tr>
                      <th>Fecha Pago</th>
                      <th>Monto</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagares.map((pagare) => {
                      return (
                        <tr key={`${pagare.paconsecu}-${pagare.paalmacen}`}>
                          <td>{formatDateDMY(pagare.pafechcom)}</td>
                          <td>${formatCurrency(pagare.pamonto)}</td>
                          <td>
                            <button
                              type="button"
                              className="btn-icon-delete esdpagar-btn-delete"
                              onClick={() => handleEliminarPagare(pagare.paconsecu, pagare.paalmacen)}
                              disabled={creditoModalLoading}
                              title="Borrar pagaré"
                              aria-label="Borrar pagaré"
                            >
                              🗑️
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {creditoModalError && <p className="tareas-modal-error">⚠️ {creditoModalError}</p>}

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={cerrarModalCredito}
                disabled={creditoModalLoading}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleImprimirPagare}
                disabled={creditoModalLoading || pagares.length === 0}
              >
                Imprimir Pagare
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarCajaModal && (
        <div className="prenota-tareas-modal-overlay">
          <div className="prenota-tareas-modal-panel prenota-caja-modal-panel" role="dialog" aria-modal="true" aria-label="Modal de caja">
            <div className="prenota-tareas-modal-header">
              <strong>Modal Caja</strong>
            </div>

            <p className="tareas-modal-ayuda">
              Responsable del cobro: <strong>{formData.verespons || '-'}</strong>
            </p>

            <div className="caja-row caja-row-total">
              <div className="caja-meta-left">
                <div className="caja-field">
                  <label htmlFor="caja-tipo-venta">Tipo de Venta</label>
                  <select
                    id="caja-tipo-venta"
                    value={formData.vetipoven}
                    onChange={handleCajaTipoVentaChange}
                    disabled={cajaModalLoading || cajaMetaLoading}
                  >
                    {tipoVentaCajaOptions.map((option) => (
                      <option key={`caja-${option.value}`} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div className="caja-field">
                  <label htmlFor="caja-cliente-search">Cliente</label>
                  <div className="cliente-search-wrapper caja-cliente-search-wrapper">
                    <input
                      id="caja-cliente-search"
                      type="text"
                      ref={cajaClienteInputRef}
                      value={cajaClienteBusqueda}
                      onChange={handleCajaClienteBusquedaChange}
                      onKeyDown={handleCajaClienteKeyDown}
                      onFocus={() => {
                        setMostrarCajaClientes(true);
                        setCajaClienteActivoIndex(-1);
                      }}
                      onBlur={() => setTimeout(() => {
                        setMostrarCajaClientes(false);
                        setCajaClienteActivoIndex(-1);
                      }, 120)}
                      placeholder="Buscar RFC o nombre..."
                      autoComplete="off"
                      disabled={cajaModalLoading || cajaMetaLoading}
                    />

                    {mostrarCajaClientes && cajaClientesFiltrados.length > 0 && (
                      <div className="articulo-search-dropdown">
                        {cajaClientesFiltrados.map((cliente, index) => (
                          <button
                            type="button"
                            key={`caja-cliente-${cliente.cclrfc}`}
                            className={`articulo-option ${cajaClienteActivoIndex === index ? 'active' : ''}`}
                            onMouseEnter={() => setCajaClienteActivoIndex(index)}
                            onMouseDown={() => seleccionarCajaCliente(cliente)}
                          >
                            {cliente.cclrfc} - {cliente.cclnombre}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="caja-total-right">
                <span>Total de Venta</span>
                <strong>${formatCurrency(totalVentaCaja)}</strong>
              </div>
            </div>

            <div className="caja-row caja-row-efectivo">
              <div className="caja-field">
                <label htmlFor="caja-efectivo">Pago con Efectivo</label>
                <input
                  id="caja-efectivo"
                  type="number"
                  step="0.01"
                  min="0"
                  ref={cajaEfectivoInputRef}
                  value={cajaEfectivo}
                  onChange={(event) => setCajaEfectivo(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    cobrarCerrarBtnRef.current?.focus();
                    reproducirCampanaSuaveCobro();
                    cobrarCerrarBtnRef.current?.classList.add('focus-flash');
                    window.setTimeout(() => {
                      cobrarCerrarBtnRef.current?.classList.remove('focus-flash');
                    }, 650);
                  }}
                  disabled={cajaModalLoading}
                />
              </div>
              <div className="caja-field caja-field-readonly">
                <label>Cambio</label>
                <div className="caja-output">${formatCurrency(cambioCaja)}</div>
              </div>
              <div className="caja-acciones-lado">
                <button type="button" className="btn btn-outline" onClick={cerrarModalCaja} disabled={cajaModalLoading}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  ref={cobrarCerrarBtnRef}
                  onClick={handleCobrarYCerrarCaja}
                  disabled={cajaModalLoading || toNumber(cambioCaja) < 0}
                >
                  Cobrar y Cerrar Venta
                </button>
              </div>
            </div>

            <div className="caja-row">
              <div className="caja-field caja-field-readonly caja-field-full">
                <label>Pagaré (VEPAGARE)</label>
                <div className="caja-output">${formatCurrency(formData.vepagare)}</div>
              </div>
            </div>

            <div className="caja-row">
              <div className="caja-field caja-field-readonly caja-field-full">
                <label>Transferencia y Tarjetas (VEPAGOCHE)</label>
                <div className="caja-output">${formatCurrency(totalTarjetaTransferCaja)}</div>
              </div>
            </div>

            <div className="caja-separador-wrapper">
              <div className="caja-separador" />
            </div>

            <div className="caja-botones-row">
              <button type="button" className="btn btn-secondary" onClick={handleRegistrarTransferencia} disabled={cajaModalLoading}>
                Transferencia
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleRegistrarTarjetaCredito} disabled={cajaModalLoading}>
                Pago con T. de Crédito
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleRegistrarTarjetaDebito} disabled={cajaModalLoading}>
                T. de Debito
              </button>
            </div>

            <div className="table-responsive esdpagar-grid-wrap" style={{ maxHeight: 250, overflow: 'auto' }}>
              <table className="details-table compact-details esdpagar-grid-table caja-grid-table">
                <thead>
                  <tr>
                    <th>🗑️</th>
                    <th>Monto</th>
                    <th>Fecha</th>
                    <th>Forma Pago</th>
                    <th>Almacen</th>
                  </tr>
                </thead>
                <tbody>
                  {cajaRegistros.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="caja-grid-empty">No hay registros de caja para esta venta.</td>
                    </tr>
                  ) : (
                    cajaRegistros.map((row) => (
                      <tr key={row.chconsecu}>
                        <td>
                          <button
                            type="button"
                            className="btn-icon-delete esdpagar-btn-delete"
                            onClick={() => handleEliminarCajaRegistro(row.chconsecu, row.chalmacen)}
                            disabled={cajaModalLoading}
                            title="Borrar registro"
                            aria-label="Borrar registro"
                          >
                            🗑️
                          </button>
                        </td>
                        <td>${formatCurrency(row.chmonto)}</td>
                        <td>{formatDateDMY(row.chfecha)}</td>
                        <td>{row.chnumero || '-'}</td>
                        <td>{row.chalmacen || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {cajaModalError && <p className="tareas-modal-error">⚠️ {cajaModalError}</p>}

          </div>
        </div>
      )}

      {mostrarTraspasoModal && (
        <div className="prenota-tareas-modal-overlay">
          <div className="prenota-tareas-modal-panel prenota-traspaso-modal-panel" role="dialog" aria-modal="true" aria-label="Modal de traspaso">
            <div className="prenota-tareas-modal-header">
              <strong>Modal Traspaso</strong>
            </div>

            <p className="tareas-modal-ayuda">
              Selecciona el destino de traspaso para la venta <strong>{formData.veconsecu || '-'}</strong>.
            </p>

            <div className="traspaso-field-row">
              <label htmlFor="traspaso-catclave">Destino (escalmtr)</label>
              <select
                id="traspaso-catclave"
                value={traspasoClaveSeleccionada}
                onChange={(event) => setTraspasoClaveSeleccionada(event.target.value)}
                disabled={traspasoModalLoading}
              >
                <option value="">Selecciona una opción</option>
                {almacenesTraspaso.map((item) => (
                  <option key={item.catclave} value={item.catclave}>
                    {item.catclave} - {item.catdescri}
                  </option>
                ))}
              </select>
            </div>

            <div className="traspaso-field-row">
              <label htmlFor="traspaso-tipo">Tipo de Traspaso</label>
              <select
                id="traspaso-tipo"
                value={traspasoTipoSeleccionado}
                onChange={(event) => setTraspasoTipoSeleccionado(event.target.value)}
                disabled={traspasoModalLoading}
              >
                <option value="1">a Costo</option>
                <option value="2">a Precio Venta</option>
              </select>
            </div>

            {traspasoModalError && <p className="tareas-modal-error">⚠️ {traspasoModalError}</p>}

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={cerrarModalTraspaso}
                disabled={traspasoModalLoading}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={confirmarTraspasoVenta}
                disabled={traspasoModalLoading || !traspasoClaveSeleccionada}
              >
                Ejecutar Traspaso
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarFactuModal && (
        <div className="prenota-tareas-modal-overlay">
          <div className="prenota-tareas-modal-panel prenota-traspaso-modal-panel" role="dialog" aria-modal="true" aria-label="Modal Factu">
            <div className="prenota-tareas-modal-header">
              <strong>Modal Factu</strong>
            </div>

            <p className="tareas-modal-ayuda">
              Actualiza cliente, uso y forma de pago para la venta <strong>{formData.veconsecu || '-'}</strong>.
            </p>

            <div className="traspaso-field-row">
              <label htmlFor="factu-cliente">Cliente (RFC)</label>
              <div className="cliente-dual-inputs">
                <div className="cliente-search-wrapper">
                  <input
                    id="factu-cliente"
                    type="text"
                    value={factuClienteBusqueda}
                    onChange={handleFactuClienteChange}
                    onKeyDown={handleFactuClienteKeyDown}
                    onFocus={() => {
                      setMostrarFactuClientes(true);
                      setFactuClienteActivoIndex(-1);
                    }}
                    onBlur={() => setTimeout(() => {
                      setMostrarFactuClientes(false);
                      setFactuClienteActivoIndex(-1);
                    }, 120)}
                    placeholder="Buscar RFC o nombre..."
                    autoComplete="off"
                    disabled={factuModalLoading}
                  />

                  {mostrarFactuClientes && factuClientesFiltrados.length > 0 && (
                    <div className="articulo-search-dropdown">
                      {factuClientesFiltrados.map((cliente, index) => (
                        <button
                          type="button"
                          key={`factu-${cliente.cclrfc}`}
                          className={`articulo-option ${factuClienteActivoIndex === index ? 'active' : ''}`}
                          onMouseEnter={() => setFactuClienteActivoIndex(index)}
                          onMouseDown={() => seleccionarClienteFactu(cliente)}
                        >
                          {cliente.cclrfc} - {cliente.cclnombre}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="traspaso-field-row">
              <label htmlFor="factu-uso">Uso de la Factura (escuso)</label>
              <select
                id="factu-uso"
                value={factuUsoSeleccionado}
                onChange={(event) => setFactuUsoSeleccionado(event.target.value)}
                disabled={factuModalLoading}
              >
                <option value="">Selecciona una opción</option>
                {usosFactura.map((item) => (
                  <option key={item.cusclave} value={item.cusclave}>
                    {item.cusclave} - {item.cusdescri}
                  </option>
                ))}
              </select>
            </div>

            <div className="traspaso-field-row">
              <label htmlFor="factu-forma-pago">Forma de Pago (escforpa)</label>
              <select
                id="factu-forma-pago"
                value={factuFormaPagoSeleccionada}
                onChange={(event) => setFactuFormaPagoSeleccionada(event.target.value)}
                disabled={factuModalLoading}
              >
                <option value="">Selecciona una opción</option>
                {formasPagoFactura.map((item) => (
                  <option key={item.cfpclave} value={item.cfpclave}>
                    {item.cfpclave} - {item.cfpdescri}
                  </option>
                ))}
              </select>
            </div>

            {factuModalError && <p className="tareas-modal-error">⚠️ {factuModalError}</p>}

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={cerrarModalFactu}
                disabled={factuModalLoading}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={confirmarRegistrarFactura}
                disabled={factuModalLoading || !factuUsoSeleccionado || !factuFormaPagoSeleccionada}
              >
                Registrar Factura
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarSupervisorModal && (
        <div className="prenota-tareas-modal-overlay">
          <div className="prenota-tareas-modal-panel" role="dialog" aria-modal="true" aria-label="Autorización de supervisor">
            <div className="prenota-tareas-modal-header">
              <strong>Autorización de Supervisor</strong>
            </div>
            <p className="tareas-modal-ayuda">Ingrese usuario y contraseña de un supervisor con nivel mayor a 04. Enter valida y Esc cancela.</p>

            <div className="supervisor-form-grid">
              <label htmlFor="supervisor-usuario">Usuario</label>
              <input
                id="supervisor-usuario"
                type="text"
                value={supervisorCredenciales.usuario}
                onChange={(event) => setSupervisorCredenciales((prev) => ({ ...prev, usuario: event.target.value }))}
                disabled={supervisorLoading}
                autoComplete="username"
              />

              <label htmlFor="supervisor-password">Contraseña</label>
              <input
                id="supervisor-password"
                type="password"
                value={supervisorCredenciales.password}
                onChange={(event) => setSupervisorCredenciales((prev) => ({ ...prev, password: event.target.value }))}
                disabled={supervisorLoading}
                autoComplete="current-password"
              />
            </div>

            {supervisorError && <p className="tareas-modal-error">⚠️ {supervisorError}</p>}
          </div>
        </div>
      )}

      {mostrarListaModal && (
        <div className="prenota-tareas-modal-overlay">
          <div className="prenota-tareas-modal-panel" role="dialog" aria-modal="true" aria-label="Tareas Modal">
            <div className="prenota-tareas-modal-header">
              <strong>
                Tareas Modal ({modo === 'CONSULTA' ? 'Consulta' : 'Edición'})
              </strong>
            </div>

            {supervisorAutorizado && (
              <p className="tareas-modal-ayuda">
                Autorizado por: {supervisorAutorizado.nombre || supervisorAutorizado.usuario} (Nivel {supervisorAutorizado.nivel})
              </p>
            )}

            <p className="tareas-modal-ayuda">
              ↑ ↓ para navegar · Enter para ejecutar comando · Esc para cancelar
            </p>

            {tareasModalFiltradas.length === 0 ? (
              <p className="tareas-modal-empty">No hay tareas disponibles para este modo.</p>
            ) : (
              <ul className="tareas-modal-items">
                {tareasModalFiltradas.map((tarea, index) => (
                  <li
                    key={`${tarea.codtare}-${tarea.tpconsec}`}
                    className={tareaModalActivaIndex === index ? 'active' : ''}
                    onMouseEnter={() => setTareaModalActivaIndex(index)}
                  >
                    <span className="tarea-codigo">{tarea.codtare}</span> - {tarea.tarea_nombre}
                    {tarea.ctacomando ? ` (${tarea.ctacomando})` : ''}
                  </li>
                ))}
              </ul>
            )}

            {modalMensaje && <p className="tareas-modal-error">⚠️ {modalMensaje}</p>}
          </div>
        </div>
      )}

      {error && <div className="error-message">⚠️ {error}</div>}

      <form className="prenota-form" onSubmit={(event) => event.preventDefault()}>
        <fieldset className="form-section">
          <div className="form-row nine-cols compact-row prenota-main-row">
            <div className="form-group tipo-venta-col">
              <label htmlFor="vetipoven">Tipo de Venta</label>
              <select id="vetipoven" name="vetipoven" value={formData.vetipoven} onChange={handleChange} disabled={isReadOnly}>
                {tipoVentaOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group cliente-wide">
              <label htmlFor="vecliente">Cliente</label>
              <div className="cliente-dual-inputs">
                <div className="cliente-search-wrapper">
                  <input
                    id="cliente-search"
                    type="text"
                    ref={clienteInputRef}
                    value={clienteBusqueda}
                    onChange={handleClienteBusquedaChange}
                    onKeyDown={handleClienteKeyDown}
                    onFocus={() => {
                      if (!canSelectCliente) return;
                      setMostrarClientes(true);
                      setClienteActivoIndex(-1);
                    }}
                    onBlur={() => setTimeout(() => {
                      setMostrarClientes(false);
                      setClienteActivoIndex(-1);
                    }, 120)}
                    placeholder="Buscar RFC o nombre..."
                    autoComplete="off"
                    disabled={!canSelectCliente}
                  />

                  {canSelectCliente && mostrarClientes && clientesFiltrados.length > 0 && (
                    <div className="articulo-search-dropdown" ref={clienteDropdownRef}>
                      {clientesFiltrados.map((cliente, index) => (
                        <button
                          type="button"
                          key={cliente.cclrfc}
                          className={`articulo-option ${clienteActivoIndex === index ? 'active' : ''}`}
                          onMouseEnter={() => setClienteActivoIndex(index)}
                          onMouseDown={() => seleccionarCliente(cliente)}
                        >
                          {cliente.cclrfc} - {cliente.cclnombre}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group half-field short-field tight-right pair-consecutivo">
              <label htmlFor="veconsecu">Consecutivo</label>
              <input
                id="veconsecu"
                name="veconsecu"
                type="text"
                className="input-half"
                value={formData.veconsecu}
                onChange={handleChange}
                disabled
                maxLength="8"
                required
              />
            </div>

            <div className="form-group half-field short-field tight-mid pair-venta">
              <label htmlFor="veventa">No. Venta</label>
              <input
                className="input-half"
                id="veventa"
                name="veventa"
                type="text"
                value={formData.veventa}
                onChange={handleChange}
                disabled
              />
            </div>

            <div className="form-group tight-left">
              <label htmlFor="verespons">Responsable</label>
              <input id="verespons" name="verespons" type="text" value={formData.verespons} onChange={handleChange} disabled />
            </div>

            <div className="form-group fecha-venta-col">
              <label htmlFor="vefechven">Fecha de Venta</label>
              <input id="vefechven" name="vefechven" type="datetime-local" value={formData.vefechven} onChange={handleChange} disabled />
            </div>

            <div className="form-group timbre-group">
              <label htmlFor="vefolio">Timbre</label>
              <input id="vefolio" name="vefolio" type="text" value={formData.vefolio} onChange={handleChange} disabled />
            </div>

            <div className="form-group almacen-prenota-group">
              <span className="almacen-prenota-badge">{formData.vealmacen || '—'}</span>
            </div>
          </div>

          <div className="form-row saldo-total-row con-articulo">
            <div className="form-group cantidad-compacta">
              <label htmlFor="cantidad-captura">CANTIDAD</label>
              <input
                id="cantidad-captura"
                name="cantidad-captura"
                type="text"
                className="danger-gradient-input"
                inputMode="decimal"
                maxLength={13}
                value={cantidadInput}
                onChange={handleCantidadChange}
                onFocus={handleCantidadFocus}
                onKeyDown={handleCantidadKeyDown}
                placeholder="0.00"
                disabled={isReadOnly}
                ref={cantidadInputRef}
              />
            </div>

            <div className="form-group articulo-inline-group">
              <label htmlFor="detalle-articulo-inline">Artículo</label>
              <div className="articulo-inline-controls">
                <div className="articulo-search-wrapper">
                  <input
                    id="detalle-articulo-inline"
                    type="text"
                    className="danger-gradient-input"
                    ref={articuloInputRef}
                    value={articuloBusqueda}
                    onChange={handleArticuloBusquedaChange}
                    onKeyDown={handleArticuloKeyDown}
                    onFocus={() => {
                      setMostrarArticulos(true);
                      setArticuloActivoIndex(-1);
                    }}
                    onBlur={() => setTimeout(() => {
                      setMostrarArticulos(false);
                      setArticuloActivoIndex(-1);
                    }, 120)}
                    placeholder="Escribe clave o descripción..."
                    autoComplete="off"
                    disabled={isReadOnly}
                  />
                  {mostrarArticulos && articulosFiltrados.length > 0 && (
                    <div className="articulo-search-dropdown" ref={articuloDropdownRef}>
                      {articulosFiltrados.map((articulo, index) => (
                        <button
                          type="button"
                          key={articulo.carclave}
                          className={`articulo-option ${articuloActivoIndex === index ? 'active' : ''}`}
                          onMouseEnter={() => setArticuloActivoIndex(index)}
                          onMouseDown={() => seleccionarArticulo(articulo)}
                        >
                          [{new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(inventarioAlmacen[articulo.carclave] ?? 0))}] {articulo.carclave} - {articulo.cardescri}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group half-field short-field tight-right pair-devolucion">
              <label htmlFor="veconsdev">Devolución</label>
              <input
                className="input-half"
                id="veconsdev"
                name="veconsdev"
                type="text"
                value={formData.veconsdev}
                onChange={handleChange}
                disabled
              />
            </div>

            <div className="form-group tight-left fecha-dev-col">
              <label htmlFor="vefechdev">Fecha Dev.</label>
              <input id="vefechdev" name="vefechdev" type="datetime-local" value={formData.vefechdev} onChange={handleChange} disabled />
            </div>

            <div className="form-group half-field saldo-group">
              <label htmlFor="vesaldo">Saldo</label>
              <input id="vesaldo" name="vesaldo" type="number" step="0.01" value={formData.vesaldo} onChange={handleChange} disabled />
            </div>

            <div className="form-group half-field saldo-group">
              <label htmlFor="vepagare">Total Pagaré</label>
              <input id="vepagare" name="vepagare" type="number" step="0.01" value={formData.vepagare ?? ''} onChange={handleChange} disabled />
            </div>

            <div className="form-group no-articulos-field">
              <label htmlFor="no-articulos">No. Articulos</label>
              <input
                id="no-articulos"
                name="no-articulos"
                type="text"
                className="danger-gradient-input"
                value={String(detalles.length)}
                readOnly
                disabled
              />
            </div>

            <div className="form-group">
              <label htmlFor="vetotal">TOTAL</label>
              <input id="vetotal" name="vetotal" className="danger-gradient-input" type="number" step="0.01" value={formData.vetotal} onChange={handleChange} disabled />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <div className="table-container detail-grid-container">
            <table className={`prenotas-detail-table ${!isReadOnly ? 'prenotas-detail-table--editing' : ''}`}>
              <thead>
                <tr>
                  <th>🗑️</th>
                  <th>ARTICULO</th>
                  <th>MED</th>
                  <th>CANTIDAD</th>
                  <th>PRECIO</th>
                  <th>IVA</th>
                  <th>TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {detalles.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="no-results">No hay artículos en el detalle</td>
                  </tr>
                ) : (
                  detalles.map((detalle, index) => {
                    const total = toNumber(detalle.vacantida) * toNumber(detalle.vaprecuni);
                    return (
                      <tr key={detalle.idLocal || `${detalle.vaarticul}-${index}`}>
                        <td>
                          <button
                            type="button"
                            className="btn-icon-delete"
                            onClick={() => handleEliminarDetalle(index)}
                            disabled={isReadOnly}
                            title="Eliminar artículo"
                          >
                            🗑️
                          </button>
                        </td>
                        <td>{detalle.cardescri || detalle.vaarticul}</td>
                        <td>{detalle.cumdescri || '-'}</td>
                        <td>
                          <input
                            type="number"
                            step="0.001"
                            value={detalle.vacantida}
                            className={invalidCell?.index === index && invalidCell?.field === 'vacantida' ? 'input-invalid' : ''}
                            disabled={isReadOnly}
                            aria-invalid={invalidCell?.index === index && invalidCell?.field === 'vacantida'}
                            ref={(element) => setDetalleCellRef(index, 'vacantida', element)}
                            onChange={(event) => handleDetalleChange(index, 'vacantida', event.target.value)}
                            onBlur={(event) => handleDetalleBlur(index, 'vacantida', event.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            value={detalle.vaprecuni}
                            disabled
                            readOnly
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.000001"
                            value={detalle.vaiva}
                            disabled={isReadOnly}
                            onChange={(event) => handleDetalleChange(index, 'vaiva', event.target.value)}
                          />
                        </td>
                        <td>{formatCurrency(total)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </fieldset>
      </form>
    </div>
  );
});

export default PrenotaForm;
