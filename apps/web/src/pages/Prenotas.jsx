import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { prenotasAPI } from '../api';
import PrenotaForm from '../components/prenotas/PrenotaForm';
import PrenotaSearchModal from '../components/prenotas/PrenotaSearchModal';
import BusquedaPrenotaModal from '../components/prenotas/BusquedaPrenotaModal';
import '../styles/prenotas/prenotas.css';

const normalizeText = (text) =>
  (text || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const formatMoney = (v) => Number(v || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Prenotas() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [sinvalmacen, setSinvalmacen] = useState(() => user?.usualmac || 'A');
  const [prenotaSeleccionada, setPrenotaSeleccionada] = useState(null);
  const [estadoActual, setEstadoActual] = useState(false);
  const [creditoActual, setCreditoActual] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isBusquedaModalOpen, setIsBusquedaModalOpen] = useState(false);
  const [triggerAlta, setTriggerAlta] = useState(0);
  const [triggerModificar, setTriggerModificar] = useState(0);
  const [headerActions, setHeaderActions] = useState({ canSave: false, canCancel: false, canClear: true, canClose: false });
  const [modoActual, setModoActual] = useState('CONSULTA');
  const formRef = useRef(null);

  // ── Panel izquierdo: lista de prenotas ─────────────────────
  const [prenotas, setPrenotas] = useState([]);
  const [searchPrenota, setSearchPrenota] = useState('');
  const [filtroSoloEnProceso, setFiltroSoloEnProceso] = useState(true);
  const [selectedConsecu, setSelectedConsecu] = useState('');

  // Inicializar almacén desde el usuario autenticado y limpiar al desmontar
  useEffect(() => {
    if (user?.usualmac) {
      setSinvalmacen(user.usualmac);
    }
    return () => {
      setSinvalmacen('A');
    };
  }, [user?.usualmac]);

  // ── Cargar prenotas en proceso del almacén actual al iniciar ──
  useEffect(() => {
    if (!sinvalmacen) return;
    const cargarIniciales = async () => {
      try {
        const resultados = await prenotasAPI.busqueda({ estado: 'proceso', almacenes: [sinvalmacen] });
        const lista = Array.isArray(resultados) ? resultados : (resultados?.results ?? []);
        setPrenotas(lista);
      } catch (err) {
        console.error('Error cargando prenotas iniciales:', err);
      }
    };
    cargarIniciales();
  }, [sinvalmacen]);

  // ── Filtrado de tarjetas ──────────────────────────────────
  const filteredPrenotas = useMemo(() => {
    let lista = prenotas;

    if (filtroSoloEnProceso) {
      lista = lista.filter((p) => !p.veestado);
    }

    if (searchPrenota.trim()) {
      const term = normalizeText(searchPrenota);
      lista = lista.filter((p) => {
        const text = normalizeText(
          `${p.veconsecu} ${p.vefolio || ''} ${p.veventa || ''} ${p.cliente_nombre || p.vecliente || ''}`
        );
        return text.includes(term);
      });
    }

    return lista;
  }, [prenotas, searchPrenota, filtroSoloEnProceso]);

  // ── Doble clic para cargar prenota ────────────────────────
  const handlePrenotaDoubleClick = async (row) => {
    try {
      const full = await prenotasAPI.getById(row.veconsecu);
      handleSelectPrenota(full);
    } catch (err) {
      console.error('Error cargando prenota:', err);
    }
  };

  const handleAlta = () => {
    setPrenotaSeleccionada(null);
    setEstadoActual(false);
    setCreditoActual(false);
    setTriggerAlta((previous) => previous + 1);
  };

  const handleModificar = () => {
    if (!prenotaSeleccionada || Boolean(prenotaSeleccionada.veestado)) return;
    setTriggerModificar((previous) => previous + 1);
  };

  const handleSelectPrenota = (prenota) => {
    setPrenotaSeleccionada(prenota);
    setEstadoActual(Boolean(prenota?.veestado));
    setCreditoActual(Boolean(prenota?.vecredito));
    setSelectedConsecu(String(prenota?.veconsecu ?? ''));
    setIsSearchModalOpen(false);
  };

  const handlePrenotaGuardada = (prenota) => {
    if (prenota) {
      setPrenotaSeleccionada(prenota);
      setEstadoActual(Boolean(prenota.veestado));
      setCreditoActual(Boolean(prenota.vecredito));
    }
  };

  const handleLimpiarFormulario = () => {
    setPrenotaSeleccionada(null);
    setEstadoActual(false);
    setCreditoActual(false);
  };

  const handleHeaderActionsChange = useCallback((actions) => {
    if (!actions) {
      setHeaderActions({ canSave: false, canCancel: false, canClear: true, canClose: false });
      return;
    }
    setHeaderActions(actions);
  }, []);

  // ── Resultados de búsqueda avanzada ───────────────────────
  const handleBusquedaResultados = (resultados) => {
    setPrenotas(resultados);
    setPrenotaSeleccionada(null);
    setEstadoActual(false);
    setCreditoActual(false);
    setSelectedConsecu('');
    setSearchPrenota('');
    setFiltroSoloEnProceso(false);
    setIsBusquedaModalOpen(false);
  };

  const esEdicion = modoActual === 'ALTA' || modoActual === 'EDICION';
  const esConsulta = !esEdicion;

  const estadoTexto = estadoActual ? 'CERRADO' : 'PROCESO';
  const estadoClase = estadoActual ? 'estado-cerrado' : 'estado-proceso';

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate('/dashboard');
  };

  return (
    <div className="prenotas-page">
      <header className="page-header">
        <div className="header-left-actions">
          {esEdicion && (
            <>
              <button
                type="button"
                className="btn btn-success"
                onClick={() => formRef.current?.save?.()}
                disabled={!headerActions.canSave}
                title="Guardar"
              >
                💾 Guardar
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => formRef.current?.cancel?.()}
                disabled={!headerActions.canCancel}
                title="Cancelar"
              >
                ❌ Cancelar
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => formRef.current?.closeVenta?.()}
                disabled={!headerActions.canClose}
                title="Cerrar venta (Ctrl+K)"
              >
                🔒 Cerrar Venta
              </button>
            </>
          )}
          {esConsulta && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => formRef.current?.cancel?.()}
              disabled={!headerActions.canCancel}
              title="Cancelar"
            >
              ❌ Cancelar
            </button>
          )}
        </div>

        <div className="header-content centered-title">
          <h1 className="prenotas-title">
            <span className={`estado-badge header-estado-badge ${estadoClase}`}>{estadoTexto}</span>
            <span>📝 Prenotas</span>
            <span className="estado-badge header-almacen-badge">ALMACÉN {sinvalmacen}</span>
            {creditoActual && (
              <span className="estado-badge header-credito-badge estado-cerrado">CREDITO</span>
            )}
          </h1>
        </div>

        <div className="header-actions">
          {esConsulta && (
            <>
              <button
                type="button"
                className="btn btn-warning"
                onClick={handleModificar}
                disabled={!prenotaSeleccionada || Boolean(prenotaSeleccionada.veestado)}
                title="Modificar prenota seleccionada"
              >
                ✏️ Modificar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAlta}
                title="Alta de prenota"
              >
                ➕ Alta
              </button>
              <button
                type="button"
                className="btn btn-search"
                onClick={() => setIsSearchModalOpen(true)}
                title="Buscar prenota rápida"
              >
                🔍
              </button>
              <button type="button" onClick={handleBack} className="btn btn-back-header">
                🔙 Volver al Menú
              </button>
            </>
          )}
        </div>

        <div className="header-right-spacer" />
      </header>

      <div className="prenotas-layout">
        {/* ── Panel izquierdo: tarjetas de prenotas ───────── */}
        <aside className="prenotas-list-card">
          <h3>Buscar Prenotas</h3>
          <button
            type="button"
            className="btn btn-primary btn-busqueda-avanzada"
            onClick={() => setIsBusquedaModalOpen(true)}
          >
            🔎 Búsqueda
          </button>
          <input
            type="text"
            value={searchPrenota}
            onChange={(e) => setSearchPrenota(e.target.value)}
            placeholder="Consecutivo, folio o cliente"
          />
          <label className="prenotas-filtro-estado">
            <input
              type="checkbox"
              checked={filtroSoloEnProceso}
              onChange={(e) => setFiltroSoloEnProceso(e.target.checked)}
            />
            Solo en proceso
          </label>
          <div className="prenotas-list">
            {filteredPrenotas.length === 0 && prenotas.length > 0 && (
              <div className="prenotas-list-empty">Sin resultados</div>
            )}
            {filteredPrenotas.length === 0 && prenotas.length === 0 && (
              <div className="prenotas-list-empty">Use "Búsqueda" para cargar prenotas</div>
            )}
            {filteredPrenotas.map((row) => (
              <button
                type="button"
                key={row.veconsecu}
                className={`prenotas-list-item ${!row.veestado ? 'en-proceso' : ''} ${String(selectedConsecu).trim().toUpperCase() === String(row.veconsecu ?? '').trim().toUpperCase() ? 'active' : ''}`}
                onClick={() => setSelectedConsecu(String(row.veconsecu ?? ''))}
                onDoubleClick={() => handlePrenotaDoubleClick(row)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handlePrenotaDoubleClick(row);
                  }
                }}
                title="Doble clic para cargar los datos"
              >
                <div className="prenotas-list-item-top">
                  <span className={`prenotas-lock-icon ${row.veestado ? 'locked' : 'unlocked'}`}>
                    {row.veestado ? (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    ) : (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>
                    )}
                  </span>
                  <strong>{row.veconsecu}</strong>
                </div>
                <span>{row.cliente_nombre || row.vecliente || '-'}</span>
                <div className="prenotas-list-item-bottom">
                  <span>FOL: {row.vefolio || '-'}</span>
                  <strong>{`Total: $${formatMoney(row.vetotal)}`}</strong>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* ── Formulario principal ────────────────────────── */}
        <section className="prenotas-form-section">
          <PrenotaForm
            ref={formRef}
            prenotaSeleccionada={prenotaSeleccionada}
            sinvalmacen={sinvalmacen}
            onLimpiar={handleLimpiarFormulario}
            onGuardado={handlePrenotaGuardada}
            triggerAlta={triggerAlta}
            triggerModificar={triggerModificar}
            onEstadoChange={setEstadoActual}
            onCreditoChange={setCreditoActual}
            onHeaderActionsChange={handleHeaderActionsChange}
            onModoChange={setModoActual}
          />
        </section>
      </div>

      <PrenotaSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelect={handleSelectPrenota}
      />

      <BusquedaPrenotaModal
        isOpen={isBusquedaModalOpen}
        onClose={() => setIsBusquedaModalOpen(false)}
        onResultados={handleBusquedaResultados}
        almacenActual={sinvalmacen}
      />
    </div>
  );
}
