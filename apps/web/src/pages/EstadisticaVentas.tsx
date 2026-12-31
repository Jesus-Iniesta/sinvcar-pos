import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { estadisticasAPI } from '../api';
import {
  estadisticaDetalleQueryOptions,
  useAlmacenesTraspaso,
  useEstadisticas,
  type Estadistica,
  type EstadisticaDetalle,
} from '../features/estadisticas/api/queries';
import '../styles/estadisticas/estadisticaVentas.css';

// ─── Utilidades ──────────────────────────────────────────────────────────────

type EstadisticaForm = Record<string, any>;

const normalizeText = (value: unknown): string =>
  String(value ?? '')
    .toLowerCase()
    .replace(/ñ/g, 'n')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const toInputDate = (value: unknown): string => {
  if (!value) return '';
  return String(value).slice(0, 10);
};

const formatMoney = (value: unknown): string =>
  Number(value || 0).toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const toNumber = (value: unknown): number => Number(value || 0);

const buildCondicionState = (currentData: EstadisticaForm = initialEstadistica) => {
  let stored: Record<string, any> = {};
  if (currentData?.evcondici) {
    try {
      stored = JSON.parse(currentData.evcondici);
    } catch {
      stored = {};
    }
  }

  const grupos: string[] = Array.isArray(stored.gr)
    ? stored.gr
    : Object.entries(stored.gr || {})
        .filter(([, activo]: [string, any]) => Boolean(activo))
        .map(([clave]) => clave);

  const gruposCondicion: Record<string, boolean> = {
    almacen: grupos.includes('almacen'),
    articulo: grupos.includes('articulo'),
    mes: grupos.includes('mes'),
    anio: grupos.includes('anio'),
    unidad: grupos.includes('unidad'),
  };

  return {
    fechaInicio: stored.fi || toInputDate(currentData.evfechini),
    fechaTermino: stored.ff || toInputDate(currentData.evfechfin),
    almacenes: Array.isArray(stored.al) ? stored.al : [],
    mesesTexto: Array.isArray(stored.me) ? stored.me.join(',') : '',
    grupos: gruposCondicion,
  };
};

// Estado inicial del encabezado
const initialEstadistica: EstadisticaForm = {
  evconsecu: '',
  evestado: false,
  evfechini: '',
  evfechfin: '',
  evtipoest: '',
  evcondici: '',
  evtotaven: '0.00',
  evtotacos: '0.00',
  evtotaper: '0.00',
  evtotaipe: '0.00',
  evtotaiga: '0.00',
  evtocankg: '0.00',
  evtocanpz: '0.00',
  ...Object.fromEntries(
    [1,2,3,4,5,6,7,8,9,10,11].flatMap((i) => {
      const n = String(i).padStart(2, '0');
      return [[`evcanti${n}`, '0.00'], [`evtotpr${n}`, '0.00'], [`evtotco${n}`, '0.00']];
    })
  ),
};

// ─── Componente principal ─────────────────────────────────────────────────────

export default function EstadisticaVentas() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const Almacen = String(user?.usualmac || 'A').toUpperCase().slice(0, 1);

  // ── Lista izquierda ───────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedConsecu, setSelectedConsecu] = useState('');

  // ── Modo ──────────────────────────────────────────────────
  const [modo, setModo] = useState('CONSULTA'); // CONSULTA | ALTA | EDICION
  const [formData, setFormData] = useState<EstadisticaForm>(initialEstadistica);
  type DetalleRow = EstadisticaDetalle & Record<string, any>;
  const [detalles, setDetalles] = useState<DetalleRow[]>([]);

  // ── Estados UI ────────────────────────────────────────────
  const [loadingDetalles, setLoadingDetalles] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  // ── Confirmación de acción ────────────────────────────────
  const [confirmModal, setConfirmModal] = useState(false);
  const [confirmAccion, setConfirmAccion] = useState<string | null>(null);
  const [confirmMensaje, setConfirmMensaje] = useState('');
  const [conditionModalOpen, setConditionModalOpen] = useState(false);
  const [conditionForm, setConditionForm] = useState(() => buildCondicionState(initialEstadistica));
  const [conditionError, setConditionError] = useState('');
  const [generandoRecalculo, setGenerandoRecalculo] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const { data: estadisticasData, isFetching, refetch } = useEstadisticas();
  const estadisticas: Estadistica[] = useMemo(() => estadisticasData ?? [], [estadisticasData]);
  const loading = isFetching;
  const cargarEstadisticas = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const almacenesQuery = useAlmacenesTraspaso(conditionModalOpen);
  const almacenesOpciones = almacenesQuery.data ?? [];
  const loadingAlmacenes = almacenesQuery.isLoading;

  // ── Filtro de búsqueda ────────────────────────────────────
  const estadisticasFiltradas = useMemo(() => {
    const term = normalizeText(searchTerm.trim());
    if (!term) return estadisticas;
    return estadisticas.filter((e) =>
      normalizeText(`${e.evconsecu} ${e.evtipoest || ''}`).includes(term)
    );
  }, [estadisticas, searchTerm]);

  // ── Seleccionar estadística ───────────────────────────────
  const seleccionar = useCallback(async (consecu: string) => {
    setSelectedConsecu(consecu);
    setModo('CONSULTA');
    setMensaje({ tipo: '', texto: '' });
    setLoadingDetalles(true);
    try {
      const pack = await queryClient.fetchQuery(estadisticaDetalleQueryOptions(consecu));
      const est = pack.estadistica;
      setFormData({
        ...initialEstadistica,
        ...est,
        evfechini: toInputDate(est.evfechini),
        evfechfin: toInputDate(est.evfechfin),
      });
      setDetalles(pack.detalles as DetalleRow[]);
    } catch {
      setMensaje({ tipo: 'error', texto: 'Error al cargar la estadística.' });
    } finally {
      setLoadingDetalles(false);
    }
  }, [queryClient]);

  // ── Limpiar formulario (modo ALTA) ────────────────────────
  const limpiarFormulario = () => {
    setFormData({ ...initialEstadistica });
    setDetalles([]);
    setSelectedConsecu('');
    setMensaje({ tipo: '', texto: '' });
  };

  // ── Cambio de campo ───────────────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = e.target instanceof HTMLInputElement ? e.target.checked : false;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  // ── Guardar (Crear / Actualizar) ──────────────────────────
  const guardar = async () => {
    setGuardando(true);
    setMensaje({ tipo: '', texto: '' });
    try {
      const payload = {
        ...formData,
        evalmacen: Almacen,
      };
      let resp;
      if (modo === 'ALTA') {
        resp = await estadisticasAPI.create(payload);
        const created = resp?.data ?? resp;
        await cargarEstadisticas();
        await seleccionar(created.evconsecu);
        setMensaje({ tipo: 'ok', texto: 'Estadística creada exitosamente.' });
      } else {
        resp = await estadisticasAPI.update(selectedConsecu, payload);
        await cargarEstadisticas();
        await seleccionar(selectedConsecu);
        setMensaje({ tipo: 'ok', texto: 'Estadística actualizada.' });
      }
      setModo('CONSULTA');
    } catch (err: any) {
      const detail = err?.response?.data?.detail || err?.message || 'Error al guardar.';
      setMensaje({ tipo: 'error', texto: detail });
    } finally {
      setGuardando(false);
    }
  };

  // ── Verificar tarea con modal ─────────────────────────────
  const solicitarConfirmacion = (accion: string) => {
    setConfirmAccion(accion);
    if (accion === 'recalculo') setConfirmMensaje('Confirme para ejecutar el Recálculo.');
    else if (accion === 'reasignarPrecios') setConfirmMensaje('Confirme para reasignar precios.');
    else if (accion === 'cerrar') setConfirmMensaje('Confirme para cerrar la estadística.');
    else setConfirmMensaje('Confirme la operación.');
    setConfirmModal(true);
  };

  const abrirCondicionModal = () => {
    setConditionForm(buildCondicionState(formData));
    setConditionError('');
    setConditionModalOpen(true);
  };

  const cambiarCondicion = (field: string, value: unknown) => {
    setConditionForm((prev) => ({ ...prev, [field]: value }));
  };

  const toggleCondicionGrupo = (grupo: string) => {
    setConditionForm((prev) => ({
      ...prev,
      grupos: {
        ...prev.grupos,
        [grupo]: !prev.grupos[grupo],
      },
    }));
  };

  const toggleCondicionAlmacen = (clave: string) => {
    setConditionForm((prev) => ({
      ...prev,
      almacenes: prev.almacenes.includes(clave)
        ? prev.almacenes.filter((item) => item !== clave)
        : [...prev.almacenes, clave],
    }));
  };

  const ejecutarRecalculoConCondicion = async () => {
    setConditionError('');
    const fechaInicio = String(conditionForm.fechaInicio || '').trim();
    const fechaTermino = String(conditionForm.fechaTermino || '').trim();

    if (!fechaInicio || !fechaTermino) {
      setConditionError('Debe capturar fecha inicio y fecha término.');
      return;
    }

    if (fechaTermino < fechaInicio) {
      setConditionError('La fecha término no puede ser menor a la fecha inicio.');
      return;
    }

    const meses = String(conditionForm.mesesTexto || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => Number(item));

    if (meses.some((mes) => !Number.isInteger(mes) || mes < 1 || mes > 12)) {
      setConditionError('El campo por mes debe contener valores del 1 al 12 separados por coma.');
      return;
    }

    const grupos = Object.entries(conditionForm.grupos)
      .filter(([, activo]) => activo)
      .map(([clave]) => clave);

    try {
      setGenerandoRecalculo(true);
      const resp = await estadisticasAPI.recalculo(selectedConsecu, {
        fecha_inicio: fechaInicio,
        fecha_termino: fechaTermino,
        almacenes: conditionForm.almacenes,
        meses,
        grupos,
      });
      setConditionModalOpen(false);
      await seleccionar(selectedConsecu);
      await cargarEstadisticas();
      setMensaje({ tipo: 'ok', texto: resp?.data?.message || 'Recálculo realizado.' });
    } catch (err: any) {
      setConditionError(err?.response?.data?.detail || 'Error en recálculo.');
    } finally {
      setGenerandoRecalculo(false);
    }
  };

  // ── Acciones de edición ───────────────────────────────────
  const ejecutarAccion = async (accion: string) => {
    setMensaje({ tipo: '', texto: '' });
    if (accion === 'recalculo') {
      abrirCondicionModal();
    } else if (accion === 'reasignarPrecios') {
      try {
        const resp = await estadisticasAPI.reasignarPrecios(selectedConsecu);
        await seleccionar(selectedConsecu);
        setMensaje({ tipo: 'ok', texto: resp?.data?.message || 'Precios reasignados.' });
      } catch (err: any) {
        setMensaje({ tipo: 'error', texto: err?.response?.data?.detail || 'Error al reasignar precios.' });
      }
    } else if (accion === 'cerrar') {
      try {
        const resp = await estadisticasAPI.cerrar(selectedConsecu);
        await cargarEstadisticas();
        await seleccionar(selectedConsecu);
        setMensaje({ tipo: 'ok', texto: resp?.data?.message || 'Estadística cerrada.' });
      } catch (err: any) {
        setMensaje({ tipo: 'error', texto: err?.response?.data?.detail || 'Error al cerrar.' });
      }
    }
  };

  // ── Estadística seleccionada (para badge) ─────────────────
  const estSeleccionada = estadisticas.find((e) => e.evconsecu === selectedConsecu);
  const esCerrada = estSeleccionada?.evestado || formData.evestado;
  const enEdicion = modo === 'ALTA' || modo === 'EDICION';
  const utilidad = toNumber(formData.evtotaven) - toNumber(formData.evtotacos);

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="estadistica-page">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="estadistica-header">
        <div className="estadistica-header-top">
          <div className="estadistica-title-block">
            <span className="estadistica-modo-label">Modo: {modo}</span>
            <h1>📊 Estadística de Ventas</h1>
            {selectedConsecu && (
              <span className={`estadistica-estado-badge ${esCerrada ? 'estado-cerrada' : 'estado-proceso'}`}>
                {esCerrada ? 'CERRADA' : 'EN PROCESO'}
              </span>
            )}
          </div>

          <div className="estadistica-almacen-display">
            <span className="almacen-label">Almacén:</span>
            <span className="almacen-value">{Almacen}</span>
          </div>
        </div>

        {/* ── Barra de acciones ─────────────────────────── */}
        <div className="estadistica-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => { limpiarFormulario(); setModo('ALTA'); }}
            disabled={enEdicion}
          >
            ＋ Alta
          </button>

          <button
            type="button"
            className="btn btn-info"
            disabled={!selectedConsecu || enEdicion || esCerrada}
            onClick={() => setModo('EDICION')}
          >
            ✏️ Modificar
          </button>

          {enEdicion && (
            <>
              <button
                type="button"
                className="btn btn-success"
                onClick={guardar}
                disabled={guardando}
              >
                {guardando ? 'Guardando…' : '💾 Guardar'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  if (selectedConsecu) seleccionar(selectedConsecu);
                  else { limpiarFormulario(); setModo('CONSULTA'); }
                }}
                disabled={guardando}
              >
                ✕ Cancelar
              </button>
            </>
          )}

          {/* Botones de edición especiales */}
          {modo === 'EDICION' && selectedConsecu && !esCerrada && (
            <>
              <button
                type="button"
                className="btn btn-warning"
                onClick={abrirCondicionModal}
              >
                🔄 Recalculo
              </button>
              <button
                type="button"
                className="btn btn-info"
                onClick={() => solicitarConfirmacion('reasignarPrecios')}
              >
                💲 Reasignar Precios
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => solicitarConfirmacion('cerrar')}
              >
                🔒 Cerrar Estadística
              </button>
            </>
          )}

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/dashboard')}
          >
            ← Menú
          </button>
        </div>
      </div>

      {/* ── Mensaje ──────────────────────────────────────── */}
      {mensaje.texto && (
        <div className={mensaje.tipo === 'error' ? 'estadistica-mensaje-error' : 'estadistica-mensaje-ok'}>
          {mensaje.texto}
        </div>
      )}

      {/* ── Layout principal ──────────────────────────────── */}
      <div className="estadistica-layout">
        {/* ── Panel izquierdo: lista ──────────────────────── */}
        <div className="estadistica-lista-panel">
          <h3>Estadísticas</h3>
          <div className="estadistica-search-box">
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Buscar por consecutivo o tipo…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {loading ? (
            <p style={{ color: '#888', fontSize: '0.85rem' }}>Cargando…</p>
          ) : estadisticasFiltradas.length === 0 ? (
            <p style={{ color: '#aaa', fontSize: '0.85rem' }}>Sin resultados</p>
          ) : (
            estadisticasFiltradas.map((est) => (
              <div
                key={est.evconsecu}
                className={`estadistica-card ${selectedConsecu === est.evconsecu ? 'active' : ''}`}
                onClick={() => !enEdicion && seleccionar(est.evconsecu)}
              >
                <div className="estadistica-card-consecu">
                  {est.evconsecu}
                  {' '}
                  <span className={est.evestado ? 'badge-estado-cerrado' : 'badge-estado-proceso'}>
                    {est.evestado ? 'Cerrada' : 'Proceso'}
                  </span>
                </div>
                <div className="estadistica-card-tipo">{est.evtipoest || '—'}</div>
                <div className="estadistica-card-fechas">
                  {est.evfechini ? est.evfechini.slice(0, 10) : '—'} / {est.evfechfin ? est.evfechfin.slice(0, 10) : '—'}
                </div>
                <div className="estadistica-card-totales">
                  <span>Ven: <strong>{formatMoney(est.evtotaven)}</strong></span>
                  <span>Uti: <strong>{formatMoney(toNumber(est.evtotaven) - toNumber(est.evtotacos))}</strong></span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* ── Panel derecho: formulario ───────────────────── */}
        <div className="estadistica-detalle-panel">
          {modo === 'CONSULTA' && !selectedConsecu ? (
            <p className="no-data">Seleccione una estadística o use <strong>Alta</strong> para crear una nueva.</p>
          ) : (
            <>
              {/* Campos del encabezado */}
              <div className="estadistica-form">
                <div className="estadistica-form-grid">
                  <div className="form-group">
                    <label>Consecutivo</label>
                    <input
                      type="text"
                      name="evconsecu"
                      value={formData.evconsecu}
                      readOnly
                      placeholder="Auto"
                    />
                  </div>

                  <div className="form-group">
                    <label>Tipo Estadística</label>
                    <input
                      type="text"
                      name="evtipoest"
                      value={formData.evtipoest || ''}
                      onChange={handleChange}
                      readOnly={!enEdicion}
                      maxLength={10}
                      placeholder="Tipo…"
                    />
                  </div>

                  <div className="form-group">
                    <label>Fecha Inicio</label>
                    <input
                      type="date"
                      name="evfechini"
                      value={formData.evfechini || ''}
                      onChange={handleChange}
                      readOnly={!enEdicion}
                    />
                  </div>

                  <div className="form-group">
                    <label>Fecha Fin</label>
                    <input
                      type="date"
                      name="evfechfin"
                      value={formData.evfechfin || ''}
                      onChange={handleChange}
                      readOnly={!enEdicion}
                    />
                  </div>

                  <div className="form-group">
                    <label>Estado</label>
                    <input
                      type="text"
                      value={formData.evestado ? 'CERRADA' : 'EN PROCESO'}
                      readOnly
                    />
                  </div>
                </div>

                {/* Totales generales */}
                <div className="estadistica-totales-section">
                  <div className="estadistica-totales-grid">
                    {[
                      ['Utilidad', '__utilidad__'],
                      ['Venta', 'evtotaven'],
                      ['Costo', 'evtotacos'],
                      ['Pérdida', 'evtotaper'],
                      ['Perd. Inv.', 'evtotaipe'],
                      ['Gana. Inv.', 'evtotaiga'],
                      ['Cantidad Kg.', 'evtocankg'],
                      ['Cantidad Pz.', 'evtocanpz'],
                    ].map(([label, field]) => (
                      <div key={field} className="total-item">
                        <div className="total-item-label">{label}</div>
                        <div className="total-item-value">
                          {field === '__utilidad__' ? (
                            formatMoney(utilidad)
                          ) : enEdicion ? (
                            <input
                              type="number"
                              name={field}
                              value={formData[field] || ''}
                              onChange={handleChange}
                              step="0.01"
                              style={{ width: '100%', border: 'none', background: 'transparent', fontSize: '0.78rem', fontWeight: 700, lineHeight: 1.1, padding: 0 }}
                            />
                          ) : (
                            formatMoney(formData[field])
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totales por período (1-11) */}
                <div className="estadistica-totales-section" style={{ marginTop: '0.75rem' }}>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                      <thead>
                        <tr>
                          <th style={{ padding: '0.4rem', background: '#7b1fa2', color: '#fff', textAlign: 'left' }}>Calculo</th>
                          {[1,2,3,4,5,6,7,8,9,10,11].map((i) => {
                            const n = String(i).padStart(2, '0');
                            return (
                              <th key={n} style={{ padding: '0.4rem', background: '#7b1fa2', color: '#fff', textAlign: 'center' }}>
                                Precio {n}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { label: 'Cantidad', prefix: 'evcanti' },
                          { label: 'Costo', prefix: 'evtotco' },
                          { label: 'Venta', prefix: 'evtotpr' },
                          { label: 'Utilidad', calc: true },
                        ].map((row) => (
                          <tr key={row.label} className={row.label === 'Utilidad' ? 'estadistica-row-utilidad' : ''}>
                            <td style={{ padding: '0.35rem 0.5rem', fontWeight: 700, color: '#7b1fa2' }}>{row.label}</td>
                            {[1,2,3,4,5,6,7,8,9,10,11].map((i) => {
                              const n = String(i).padStart(2, '0');
                              const field = row.prefix ? `${row.prefix}${n}` : '';
                              const utilidadPeriodo = toNumber(formData[`evtotpr${n}`]) - toNumber(formData[`evtotco${n}`]);

                              return (
                                <td key={`${row.label}-${n}`} style={{ padding: '0.35rem 0.35rem', textAlign: 'center' }}>
                                  {row.calc ? (
                                    formatMoney(utilidadPeriodo)
                                  ) : enEdicion ? (
                                    <input
                                      type="number"
                                      name={field}
                                      value={formData[field] || ''}
                                      onChange={handleChange}
                                      step="0.01"
                                      style={{ width: '82px', padding: '0.2rem', border: '1px solid #ccc', borderRadius: '4px' }}
                                    />
                                  ) : (
                                    formatMoney(formData[field])
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* ── Detalle ──────────────────────────────── */}
              <div className="estadistica-detalles-section">
                {loadingDetalles ? (
                  <p className="no-data">Cargando detalles…</p>
                ) : (
                  <div className="estadistica-table-wrapper">
                    <table className="estadistica-table">
                      <thead>
                        <tr>
                          <th className="sticky-col sticky-col-0">Descripción</th>
                          <th className="sticky-col sticky-col-1">Utilidad</th>
                          <th className="sticky-col sticky-col-2">Venta</th>
                          <th className="sticky-col sticky-col-3">Cantidad</th>
                          <th>Costo</th>
                          <th>Pérdida</th>
                          <th>Perd. Inv.</th>
                          {[1,2,3,4,5,6,7,8,9,10,11].flatMap((i) => {
                            const n = String(i).padStart(2, '0');
                            return [
                              <th key={`util-${n}`}>Utilidad {n}</th>,
                              <th key={`ven-${n}`}>Venta {n}</th>,
                                <th key={`can-${n}`}>Cantidad {n}</th>,
                            ];
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {detalles.length === 0 ? (
                          <tr>
                            <td colSpan={39} className="no-data">Sin detalles registrados</td>
                          </tr>
                        ) : (
                          detalles.map((d, idx) => (
                            <tr key={idx}>
                              <td className="sticky-col sticky-col-0">{d.eadescri}</td>
                              <td className="sticky-col sticky-col-1 calculated">{formatMoney(toNumber(d.eatotaven) - toNumber(d.eatotacos))}</td>
                              <td className="sticky-col sticky-col-2">{formatMoney(d.eatotaven)}</td>
                              <td className="sticky-col sticky-col-3">{formatMoney(d.eacanttot)}</td>
                              <td>{formatMoney(d.eatotacos)}</td>
                              <td>{formatMoney(d.eatotaper)}</td>
                              <td>{formatMoney(d.eatotaipe)}</td>
                              {[1,2,3,4,5,6,7,8,9,10,11].flatMap((i) => {
                                const n = String(i).padStart(2, '0');
                                const venta = toNumber(d[`eatotpr${n}`]);
                                const costo = toNumber(d[`eatotco${n}`]);
                                const cantidad = toNumber(d[`eacanti${n}`]);
                                return [
                                  <td key={`u-${idx}-${n}`} className="calculated">{formatMoney(venta - costo)}</td>,
                                  <td key={`v-${idx}-${n}`}>{formatMoney(venta)}</td>,
                                  <td key={`c-${idx}-${n}`}>{formatMoney(cantidad)}</td>,
                                ];
                              })}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="estadistica-condicion-block">
                  <div className="form-group">
                    <label>Condición</label>
                    <textarea
                      name="evcondici"
                      value={formData.evcondici || ''}
                      onChange={handleChange}
                      readOnly={!enEdicion}
                      rows={4}
                      maxLength={8000}
                      placeholder="Captura la condición de la estadística..."
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {conditionModalOpen && (
        <div className="estadistica-modal-overlay" onClick={() => !generandoRecalculo && setConditionModalOpen(false)}>
          <div className="estadistica-modal estadistica-modal-condicion" onClick={(e) => e.stopPropagation()}>
            <div className="estadistica-modal-header">
              <div>
                <h3>Condición</h3>
                <p>Defina filtros y agrupaciones para regenerar el detalle de la estadística.</p>
              </div>
            </div>

            <div className="estadistica-modal-body">
              <div className="estadistica-modal-grid">
                <div className="form-group">
                  <label>Fecha Inicio</label>
                  <input
                    type="date"
                    value={conditionForm.fechaInicio}
                    onChange={(e) => cambiarCondicion('fechaInicio', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Fecha Término</label>
                  <input
                    type="date"
                    value={conditionForm.fechaTermino}
                    onChange={(e) => cambiarCondicion('fechaTermino', e.target.value)}
                  />
                </div>

                <div className="form-group estadistica-modal-span-2">
                  <label>Por Mes</label>
                  <input
                    type="text"
                    value={conditionForm.mesesTexto}
                    onChange={(e) => cambiarCondicion('mesesTexto', e.target.value)}
                    placeholder="1,2,3"
                  />
                </div>
              </div>

              <div className="estadistica-condicion-seccion">
                <h4>Almacenes</h4>
                {loadingAlmacenes ? (
                  <p className="no-data">Cargando almacenes…</p>
                ) : almacenesOpciones.length === 0 ? (
                  <p className="no-data">No hay almacenes disponibles.</p>
                ) : (
                  <div className="estadistica-check-grid">
                    {almacenesOpciones.map((almacen) => (
                      <label key={almacen.catclave} className="estadistica-check-item">
                        <input
                          type="checkbox"
                          checked={conditionForm.almacenes.includes(almacen.catclave)}
                          onChange={() => toggleCondicionAlmacen(almacen.catclave)}
                        />
                        <span>{almacen.catclave} - {almacen.catdescri}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="estadistica-condicion-seccion">
                <h4>Agrupar Por</h4>
                <div className="estadistica-check-grid estadistica-check-grid-compacto">
                  {[
                    ['almacen', 'Por Almacén'],
                    ['articulo', 'Por artículo'],
                    ['mes', 'Por mes'],
                    ['anio', 'Por año'],
                    ['unidad', 'Por unidad de medida'],
                  ].map(([clave, label]) => (
                    <label key={clave} className="estadistica-check-item">
                      <input
                        type="checkbox"
                        checked={conditionForm.grupos[clave]}
                        onChange={() => toggleCondicionGrupo(clave)}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {conditionError && <div className="estadistica-mensaje-error">{conditionError}</div>}
            </div>

            <div className="estadistica-modal-actions">
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => setConditionModalOpen(false)}
                disabled={generandoRecalculo}
              >
                Cancelar
              </button>
              <button
                className="btn btn-warning"
                type="button"
                onClick={ejecutarRecalculoConCondicion}
                disabled={generandoRecalculo}
              >
                {generandoRecalculo ? 'Generando…' : 'Generar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal de Tarea ───────────────────────────────── */}
      {confirmModal && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
          }}
          onClick={() => setConfirmModal(false)}
        >
          <div
            style={{
              background: '#fff', borderRadius: 12, padding: '1.5rem',
              width: 320, boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 1rem', fontSize: '1rem' }}>
              Autorización requerida
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#555', marginBottom: '0.75rem' }}>
              {confirmMensaje}
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setConfirmModal(false)}>Cancelar</button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setConfirmModal(false);
                  if (confirmAccion) ejecutarAccion(confirmAccion);
                }}
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
