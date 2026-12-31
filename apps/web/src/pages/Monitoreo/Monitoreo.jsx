import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sincronizacionAPI } from '../../api/sincronizacion';
import './Monitoreo.css';

const PAGE_SIZE = 20;
const STORE_CODES = ['A', 'B', 'C', 'D', 'E'];
const IDOC_TYPES = ['INVENTARIO', 'RECTR', 'TRASPASO', 'COSPR'];
const IDOC_STATES = [
  'GENERADO',
  'ENVIADO',
  'REC DESTINO',
  'REC ORIGEN',
  'TERMINO PARCIAL',
  'TERMINO TOTAL',
  'APLICADO',
  'FALLIDO',
  'ERROR',
];

const normalizeState = (state) => String(state || '').trim().toUpperCase();

const stateClass = (state) => normalizeState(state)
  .toLowerCase()
  .replaceAll(' ', '-')
  .replaceAll('ó', 'o');

const idocType = (item) => item.tipo_idoc_clave || item.ididoc?.cidclave || item.ididoc || '—';

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
};

const displayError = (error) => (
  error.response?.data?.detail
  || error.response?.data?.message
  || error.message
  || 'No se pudieron cargar los IDocs.'
);

export default function Monitoreo() {
  const navigate = useNavigate();
  const [direction, setDirection] = useState('received');
  const [store, setStore] = useState('');
  const [type, setType] = useState('');
  const [state, setState] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageRows, setPageRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setLoading(true);
      setError('');
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    const params = {
      page,
      ordering: '-idfechgen',
    };

    if (direction === 'received') {
      params.idalmades = 'C';
      if (store) params.idalmaori = store;
    } else {
      params.idalmaori = 'C';
      if (store) params.idalmades = store;
    }
    if (type) params.ididoc = type;
    if (state) params.idestado = state;
    if (search) params.search = search;

    sincronizacionAPI.getIdocs(params, { signal: controller.signal })
      .then(({ data }) => {
        const rows = Array.isArray(data) ? data : (data.results || []);
        setPageRows(rows);
        setTotal(Number.isFinite(data.count) ? data.count : rows.length);
        setLastUpdated(new Date());
        setError('');
      })
      .catch((requestError) => {
        if (requestError.name !== 'CanceledError') setError(displayError(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [direction, store, type, state, search, page, refreshKey]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const interval = window.setInterval(() => {
      setLoading(true);
      setError('');
      setRefreshKey((value) => value + 1);
    }, 15000);
    return () => window.clearInterval(interval);
  }, [autoRefresh]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeCount = pageRows.filter((item) => (
    ['GENERADO', 'ENVIADO', 'REC DESTINO', 'REC ORIGEN'].includes(normalizeState(item.idestado))
  )).length;
  const appliedCount = pageRows.filter((item) => (
    ['APLICADO', 'TERMINO TOTAL'].includes(normalizeState(item.idestado))
  )).length;
  const issueCount = pageRows.filter((item) => (
    ['FALLIDO', 'ERROR', 'TERMINO PARCIAL'].includes(normalizeState(item.idestado))
  )).length;

  const updateFilter = (setter, value) => {
    setLoading(true);
    setError('');
    setter(value);
    setPage(1);
  };

  return (
    <main className="monitoreo-page">
      <div className="monitoreo-shell">
        <header className="monitoreo-header">
          <button className="monitoreo-back" onClick={() => navigate('/dashboard')}>
            ← Dashboard
          </button>
          <div className="monitoreo-title-row">
            <div>
              <p className="monitoreo-eyebrow">SINCRONIZACIÓN CENTRAL</p>
              <h1>Monitoreo de IDocs</h1>
              <p className="monitoreo-subtitle">Seguimiento de entradas desde tiendas y envíos del central.</p>
            </div>
            <div className="monitoreo-live" aria-live="polite">
              <span className="monitoreo-live-dot" />
              <span>{loading ? 'Actualizando' : 'Conectado'}</span>
              <span className="monitoreo-updated">
                {lastUpdated ? `Actualizado ${lastUpdated.toLocaleTimeString('es-MX')}` : 'Consultando API'}
              </span>
            </div>
          </div>
        </header>

        <section className="monitoreo-flow-switch" aria-label="Dirección del flujo">
          <button
            className={direction === 'received' ? 'is-selected' : ''}
            aria-pressed={direction === 'received'}
            onClick={() => {
              setLoading(true);
              setError('');
              setDirection('received');
              setStore('');
              setPage(1);
            }}
          >
            Entradas al central <span>Tiendas → C</span>
          </button>
          <button
            className={direction === 'sent' ? 'is-selected' : ''}
            aria-pressed={direction === 'sent'}
            onClick={() => {
              setLoading(true);
              setError('');
              setDirection('sent');
              setStore('');
              setPage(1);
            }}
          >
            Salidas del central <span>C → Tiendas</span>
          </button>
        </section>

        <section className="monitoreo-metrics" aria-label="Resumen de IDocs">
          <article className="monitoreo-metric monitoreo-metric-total">
            <span>Total del filtro</span>
            <strong>{total.toLocaleString('es-MX')}</strong>
            <small>registros encontrados</small>
          </article>
          <article className="monitoreo-metric">
            <span>En flujo</span>
            <strong>{activeCount}</strong>
            <small>en esta página</small>
          </article>
          <article className="monitoreo-metric">
            <span>Aplicados</span>
            <strong>{appliedCount}</strong>
            <small>en esta página</small>
          </article>
          <article className={`monitoreo-metric ${issueCount ? 'has-issues' : ''}`}>
            <span>Incidencias</span>
            <strong>{issueCount}</strong>
            <small>en esta página</small>
          </article>
        </section>

        <section className="monitoreo-controls" aria-label="Filtros de IDocs">
          <label className="monitoreo-field">
            <span>{direction === 'received' ? 'Tienda de origen' : 'Tienda destino'}</span>
            <select value={store} onChange={(event) => updateFilter(setStore, event.target.value)}>
              <option value="">Todas</option>
              {STORE_CODES.map((code) => <option key={code} value={code}>Almacén {code}</option>)}
            </select>
          </label>
          <label className="monitoreo-field">
            <span>Tipo de IDoc</span>
            <select value={type} onChange={(event) => updateFilter(setType, event.target.value)}>
              <option value="">Todos</option>
              {IDOC_TYPES.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="monitoreo-field">
            <span>Estado</span>
            <select value={state} onChange={(event) => updateFilter(setState, event.target.value)}>
              <option value="">Todos</option>
              {IDOC_STATES.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="monitoreo-field monitoreo-search">
            <span>Buscar</span>
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Folio, consecutivo, lote o mensaje"
            />
          </label>
          <label className="monitoreo-auto-refresh">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(event) => setAutoRefresh(event.target.checked)}
            />
            <span>Auto 15 s</span>
          </label>
          <button
            className="monitoreo-refresh"
            onClick={() => {
              setLoading(true);
              setError('');
              setRefreshKey((value) => value + 1);
            }}
            disabled={loading}
            title="Actualizar IDocs"
          >
            ⟳ Actualizar
          </button>
        </section>

        <section className="monitoreo-table-section" aria-label="IDocs">
          {error && (
            <div className="monitoreo-error" role="alert">
              <span>{error}</span>
              <button onClick={() => {
                setLoading(true);
                setError('');
                setRefreshKey((value) => value + 1);
              }}>Reintentar</button>
            </div>
          )}
          <div className="monitoreo-table-wrap">
            <table className="monitoreo-table">
              <thead>
                <tr>
                  <th>Generado</th>
                  <th>Flujo</th>
                  <th>Tipo / consecutivo</th>
                  <th>Lote</th>
                  <th>Estado</th>
                  <th>Resultado</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((item, index) => (
                  <tr key={item.iduuidglo || `${item.idconsecu}-${index}`}>
                    <td className="monitoreo-date">{formatDate(item.idfechgen)}</td>
                    <td>
                      <span className="monitoreo-flow-code">
                        {item.idalmaori || '—'} <span>→</span> {item.idalmades || '—'}
                      </span>
                      <small>{direction === 'received' ? 'Recibido por central' : 'Enviado por central'}</small>
                    </td>
                    <td>
                      <button className="monitoreo-idoc-link" onClick={() => setSelected(item)}>
                        <strong>{idocType(item)}</strong>
                        <span>#{item.idconsecu ?? '—'}</span>
                      </button>
                    </td>
                    <td>{item.idlote || '—'}</td>
                    <td>
                      <span className={`monitoreo-state state-${stateClass(item.idestado)}`}>
                        {item.idestado || 'Sin estado'}
                      </span>
                    </td>
                    <td className="monitoreo-message" title={item.idmensaje || ''}>
                      {item.idmensaje || 'Sin mensaje'}
                    </td>
                  </tr>
                ))}
                {!loading && !error && pageRows.length === 0 && (
                  <tr>
                    <td className="monitoreo-empty" colSpan="6">No hay IDocs para estos filtros.</td>
                  </tr>
                )}
                {loading && pageRows.length === 0 && (
                  <tr>
                    <td className="monitoreo-empty" colSpan="6">Consultando IDocs…</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <footer className="monitoreo-pagination">
            <span>{total.toLocaleString('es-MX')} resultados · Página {page} de {pageCount}</span>
            <div>
              <button disabled={page <= 1 || loading} onClick={() => {
                setLoading(true);
                setPage((value) => value - 1);
              }}>
                Anterior
              </button>
              <button disabled={page >= pageCount || loading} onClick={() => {
                setLoading(true);
                setPage((value) => value + 1);
              }}>
                Siguiente
              </button>
            </div>
          </footer>
        </section>
      </div>

      {selected && (
        <div className="monitoreo-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelected(null);
        }}>
          <section className="monitoreo-detail" role="dialog" aria-modal="true" aria-labelledby="monitoreo-detail-title">
            <header>
              <div>
                <p className="monitoreo-eyebrow">DETALLE DEL IDOC</p>
                <h2 id="monitoreo-detail-title">{idocType(selected)} #{selected.idconsecu}</h2>
              </div>
              <button className="monitoreo-close" aria-label="Cerrar detalle" onClick={() => setSelected(null)}>×</button>
            </header>
            <dl className="monitoreo-detail-grid">
              <div><dt>Origen → destino</dt><dd>{selected.idalmaori || '—'} → {selected.idalmades || '—'}</dd></div>
              <div><dt>Estado</dt><dd>{selected.idestado || '—'}</dd></div>
              <div><dt>Generado</dt><dd>{formatDate(selected.idfechgen)}</dd></div>
              <div><dt>Recibido</dt><dd>{formatDate(selected.idfrecdes || selected.idfechenv)}</dd></div>
              <div><dt>Lote</dt><dd>{selected.idlote || '—'}</dd></div>
              <div><dt>Intentos</dt><dd>{selected.idintentos ?? '—'}</dd></div>
              <div className="monitoreo-detail-message"><dt>Mensaje</dt><dd>{selected.idmensaje || 'Sin mensaje de respuesta.'}</dd></div>
            </dl>
            <div className="monitoreo-result-block">
              <h3>Resultado de procesamiento</h3>
              {selected.idresultado ? (
                <pre>{JSON.stringify(selected.idresultado, null, 2)}</pre>
              ) : (
                <p>Aún no hay resultado registrado.</p>
              )}
            </div>
            <p className="monitoreo-uuid">UUID {selected.iduuidglo}</p>
          </section>
        </div>
      )}
    </main>
  );
}