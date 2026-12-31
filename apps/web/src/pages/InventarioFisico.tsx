import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { inventarioFisicoAPI, inventarioFisicoDetalleAPI } from '../api';
import { useAllArticulos, type Articulo } from '../features/articulos/api/queries';
import {
  fisicoDetalleQueryOptions,
  useInventariosFisicos,
  type FisicoDetalle,
} from '../features/inventario-fisico/api/queries';
import '../styles/inventario/inventario-fisico.css';

interface HeaderForm {
  inconsecu: string;
  ina: boolean;
  inb: boolean;
  inc: boolean;
  ind: boolean;
  infechini: string;
  infechter: string;
  inestado: boolean;
  inperdida: string;
  ingananci: string;
  inrespons: string;
  inconfigu: boolean;
}

interface DetailDraft {
  inarticul: string;
  ininvea: string;
  ininveb: string;
  ininvec: string;
  ininved: string;
  incostina: string;
  incostinb: string;
  incostinc: string;
  incostind: string;
  incantida: string;
  inresulta: string;
  inestado: boolean;
  inobserva: string;
  infechcom: string;
  indescri: string;
}

type DetalleRow = Omit<Partial<FisicoDetalle>, 'inconsinv' | 'infechcom' | 'indescri'> & {
  infechhor: string;
  inarticul: string;
  inconsinv?: string | null;
  infechcom?: string | null;
  indescri?: string | null;
  _isNew?: boolean;
};

const initialHeader: HeaderForm = {
  inconsecu: '',
  ina: true,
  inb: false,
  inc: false,
  ind: false,
  infechini: '',
  infechter: '',
  inestado: false,
  inperdida: '0.00',
  ingananci: '0.00',
  inrespons: '',
  inconfigu: false,
};

const initialDetailDraft: DetailDraft = {
  inarticul: '',
  ininvea: '0',
  ininveb: '0',
  ininvec: '0',
  ininved: '0',
  incostina: '0',
  incostinb: '0',
  incostinc: '0',
  incostind: '0',
  incantida: '0',
  inresulta: '',
  inestado: false,
  inobserva: '',
  infechcom: '',
  indescri: '',
};

const normalizeText = (value: unknown): string => String(value ?? '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '');

const toNumber = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toInputDateTime = (value: unknown): string => {
  if (!value) return '';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const toInputDate = (value: unknown): string => {
  if (!value) return '';
  const text = String(value).trim();
  return text.length >= 10 ? text.slice(0, 10) : '';
};

const toServerDateTime = (value: string): string | null => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const formatMoney = (value: unknown): string => toNumber(value).toFixed(2);

export default function InventarioFisico() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [searchHeader, setSearchHeader] = useState('');
  const [selectedHeader, setSelectedHeader] = useState('');
  const [headerForm, setHeaderForm] = useState<HeaderForm>(initialHeader);

  const headersQuery = useInventariosFisicos({ ordering: '-infechini', page_size: 200 });
  const articulosQuery = useAllArticulos();
  const headers = headersQuery.data?.results ?? [];
  const articulos: Articulo[] = articulosQuery.data ?? [];
  const initialError = headersQuery.isError || articulosQuery.isError
    ? 'No fue posible cargar inventario fisico.'
    : '';
  const displayError = error || initialError;
  const isLoading = loading || headersQuery.isLoading || articulosQuery.isLoading;

  const [detalles, setDetalles] = useState<DetalleRow[]>([]);
  const [detallesEliminados, setDetallesEliminados] = useState<DetalleRow[]>([]);

  const [detailDraft, setDetailDraft] = useState<DetailDraft>(initialDetailDraft);
  const [articuloBusqueda, setArticuloBusqueda] = useState('');
  const [mostrarArticulos, setMostrarArticulos] = useState(false);
  const [articuloIndex, setArticuloIndex] = useState(-1);

  const filteredHeaders = useMemo(() => {
    const term = normalizeText(searchHeader);
    if (!term) return headers;
    return headers.filter((row) => normalizeText(`${row.inconsecu} ${row.inrespons || ''}`).includes(term));
  }, [headers, searchHeader]);

  const articulosFiltrados = useMemo(() => {
    const term = normalizeText(articuloBusqueda.trim());
    if (!term) return articulos.slice(0, 40);
    return articulos
      .filter((row) => normalizeText(`${row.carclave} ${row.cardescri}`).includes(term))
      .slice(0, 40);
  }, [articulos, articuloBusqueda]);

  const totalPerdida = useMemo(() => {
    return detalles.reduce((acc, row) => {
      const costo = headerForm.ina ? toNumber(row.incostina) : headerForm.inb ? toNumber(row.incostinb) : headerForm.inc ? toNumber(row.incostinc) : toNumber(row.incostind);
      return acc + (toNumber(row.inresulta) < 0 ? Math.abs(toNumber(row.inresulta)) * costo : 0);
    }, 0);
  }, [detalles, headerForm.ina, headerForm.inb, headerForm.inc]);

  const totalGanancia = useMemo(() => {
    return detalles.reduce((acc, row) => {
      const costo = headerForm.ina ? toNumber(row.incostina) : headerForm.inb ? toNumber(row.incostinb) : headerForm.inc ? toNumber(row.incostinc) : toNumber(row.incostind);
      return acc + (toNumber(row.inresulta) > 0 ? Math.abs(toNumber(row.inresulta)) * costo : 0);
    }, 0);
  }, [detalles, headerForm.ina, headerForm.inb, headerForm.inc]);

  const getArticuloDescripcion = (clave: unknown): string => {
    const item = articulos.find((row) => String(row.carclave) === String(clave));
    return item?.cardescri || '';
  };

  const cargarInventario = async (inconsecu: string | number) => {
    if (!inconsecu) return;
    const clave = String(inconsecu);
    setLoading(true);
    setError('');
    try {
      const pack = await queryClient.fetchQuery(fisicoDetalleQueryOptions(clave));
      const data = pack.header;

      setHeaderForm({
        inconsecu: String(data.inconsecu || ''),
        ina: Boolean(data.ina),
        inb: Boolean(data.inb),
        inc: Boolean(data.inc),
        ind: Boolean(data.ind),
        infechini: toInputDateTime(data.infechini),
        infechter: toInputDateTime(data.infechter),
        inestado: Boolean(data.inestado),
        inperdida: formatMoney(data.inperdida),
        ingananci: formatMoney(data.ingananci),
        inrespons: String(data.inrespons || ''),
        inconfigu: Boolean(data.inconfigu),
      });

      setDetalles(pack.detalles as DetalleRow[]);
      setDetallesEliminados([]);
      setSelectedHeader(String(data.inconsecu || ''));
    } catch (err) {
      const apiError = err as { response?: { data?: { detail?: string } } };
      setError(apiError?.response?.data?.detail || 'No fue posible cargar el inventario seleccionado.');
    } finally {
      setLoading(false);
    }
  };

  const onChangeHeader = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = event.target;

    if (['ina', 'inb', 'inc', 'ind'].includes(name)) {
      if (!checked) return;
      setHeaderForm((prev) => ({
        ...prev,
        ina: name === 'ina',
        inb: name === 'inb',
        inc: name === 'inc',
        ind: name === 'ind',
      }));
      return;
    }

    setHeaderForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleNuevo = () => {
    setHeaderForm(initialHeader);
    setSelectedHeader('');
    setDetalles([]);
    setDetallesEliminados([]);
    setDetailDraft(initialDetailDraft);
    setArticuloBusqueda('');
    setError('');
  };

  const handleSelectArticulo = (articulo: Articulo) => {
    setDetailDraft((prev) => ({
      ...prev,
      inarticul: String(articulo.carclave || ''),
      indescri: String(articulo.cardescri || ''),
    }));
    setArticuloBusqueda(`${articulo.carclave} - ${articulo.cardescri || ''}`.trim());
    setMostrarArticulos(false);
    setArticuloIndex(-1);
  };

  const agregarDetalle = () => {
    if (!detailDraft.inarticul) {
      setError('Selecciona un articulo para agregar al detalle.');
      return;
    }

    const conteo = headerForm.ina
      ? toNumber(detailDraft.ininvea)
      : headerForm.inb
        ? toNumber(detailDraft.ininveb)
        : headerForm.inc
          ? toNumber(detailDraft.ininvec)
          : toNumber(detailDraft.ininved);

    const teorico = toNumber(detailDraft.incantida);
    const diferencia = conteo - teorico;

    setDetalles((prev) => ([
      ...prev,
      {
        infechhor: `tmp-${Date.now()}-${prev.length + 1}`,
        inconsinv: headerForm.inconsecu || null,
        inarticul: detailDraft.inarticul,
        ininvea: detailDraft.ininvea,
        ininveb: detailDraft.ininveb,
        ininvec: detailDraft.ininvec,
        ininved: detailDraft.ininved,
        incostina: detailDraft.incostina,
        incostinb: detailDraft.incostinb,
        incostinc: detailDraft.incostinc,
        incostind: detailDraft.incostind,
        inresulta: String(diferencia.toFixed(2)),
        inestado: Boolean(detailDraft.inestado),
        inobserva: detailDraft.inobserva || '',
        incantida: detailDraft.incantida,
        infechcom: detailDraft.infechcom || null,
        indescri: detailDraft.indescri || getArticuloDescripcion(detailDraft.inarticul) || '',
        _isNew: true,
      },
    ]));

    setDetailDraft(initialDetailDraft);
    setArticuloBusqueda('');
    setError('');
  };

  const quitarDetalle = (row: DetalleRow) => {
    setDetalles((prev) => prev.filter((item) => String(item.infechhor) !== String(row.infechhor)));
    if (!row._isNew) {
      setDetallesEliminados((prev) => [...prev, row]);
    }
  };

  const guardarInventario = async () => {
    if (!headerForm.infechini) {
      setError('La fecha/hora de inicio es obligatoria.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payloadHeader = {
        inconsecu: headerForm.inconsecu || undefined,
        ina: Boolean(headerForm.ina),
        inb: Boolean(headerForm.inb),
        inc: Boolean(headerForm.inc),
        ind: Boolean(headerForm.ind),
        infechini: toServerDateTime(headerForm.infechini),
        infechter: toServerDateTime(headerForm.infechter),
        inestado: Boolean(headerForm.inestado),
        inperdida: formatMoney(totalPerdida),
        ingananci: formatMoney(totalGanancia),
        inrespons: headerForm.inrespons || null,
        inconfigu: Boolean(headerForm.inconfigu),
      };

      let inconsecu = headerForm.inconsecu;
      if (inconsecu) {
        await inventarioFisicoAPI.update(inconsecu, payloadHeader);
      } else {
        const resp = await inventarioFisicoAPI.create(payloadHeader);
        const saved = resp?.data ?? resp;
        inconsecu = String(saved.inconsecu || '');
      }

      for (const row of detallesEliminados) {
        if (!String(row.infechhor).startsWith('tmp-')) {
          await inventarioFisicoDetalleAPI.delete(row.infechhor);
        }
      }

      for (const row of detalles) {
        const payloadDetalle = {
          inconsinv: inconsecu,
          infechhor: String(row.infechhor).startsWith('tmp-') ? undefined : row.infechhor,
          ininvea: row.ininvea || 0,
          ininveb: row.ininveb || 0,
          ininvec: row.ininvec || 0,
          ininved: row.ininved || 0,
          inarticul: row.inarticul,
          incostina: row.incostina || 0,
          incostinb: row.incostinb || 0,
          incostinc: row.incostinc || 0,
          incostind: row.incostind || 0,
          inresulta: row.inresulta || 0,
          inestado: Boolean(row.inestado),
          inobserva: row.inobserva || null,
          incantida: row.incantida || 0,
          infechcom: row.infechcom || null,
          indescri: row.indescri || getArticuloDescripcion(row.inarticul) || null,
        };

        if (row._isNew || String(row.infechhor).startsWith('tmp-')) {
          await inventarioFisicoDetalleAPI.create(payloadDetalle);
        } else {
          await inventarioFisicoDetalleAPI.update(row.infechhor, payloadDetalle);
        }
      }

      await headersQuery.refetch();
      await cargarInventario(inconsecu);
      alert('Inventario fisico guardado correctamente.');
    } catch (err) {
      const apiError = err as {
        response?: { data?: Record<string, unknown> };
      };
      const detail = apiError?.response?.data;
      if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
        const firstKey = Object.keys(detail)[0];
        const firstValue = detail[firstKey];
        setError(Array.isArray(firstValue) ? String(firstValue[0]) : String(firstValue || 'No fue posible guardar el inventario.'));
      } else {
        const value = detail?.detail;
        setError(typeof value === 'string' ? value : 'No fue posible guardar el inventario.');
      }
    } finally {
      setLoading(false);
    }
  };

  const eliminarInventario = async () => {
    if (!selectedHeader) return;
    const ok = window.confirm(`Se eliminara el inventario ${selectedHeader}. Deseas continuar?`);
    if (!ok) return;

    setLoading(true);
    setError('');
    try {
      await inventarioFisicoAPI.delete(selectedHeader);
      await headersQuery.refetch();
      handleNuevo();
    } catch (err) {
      const apiError = err as { response?: { data?: { detail?: string } } };
      setError(apiError?.response?.data?.detail || 'No fue posible eliminar el inventario.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="invf-page">
      <header className="invf-header">
        <h1>Inventario Fisico</h1>
        <div className="invf-actions">
          <button type="button" className="invf-btn invf-btn-warning" onClick={handleNuevo} disabled={isLoading}>Nuevo</button>
          <button type="button" className="invf-btn invf-btn-primary" onClick={guardarInventario} disabled={isLoading}>Guardar</button>
          <button type="button" className="invf-btn invf-btn-danger" onClick={eliminarInventario} disabled={!selectedHeader || isLoading}>Eliminar</button>
          <button type="button" className="invf-btn" onClick={() => navigate('/menu')} disabled={isLoading}>Volver</button>
        </div>
      </header>

      {displayError && <div className="invf-error">{displayError}</div>}

      <div className="invf-layout">
        <aside className="invf-card">
          <h3>Inventarios</h3>
          <input
            className="invf-search"
            value={searchHeader}
            onChange={(event) => setSearchHeader(event.target.value)}
            placeholder="Buscar por folio o responsable"
          />

          <div className="invf-list">
            {filteredHeaders.map((row) => (
              <button
                key={row.inconsecu}
                type="button"
                className={`invf-list-item ${String(selectedHeader) === String(row.inconsecu) ? 'active' : ''}`}
                onClick={() => cargarInventario(row.inconsecu)}
              >
                <strong>{row.inconsecu}</strong>
                <span>Responsable: {row.inrespons || 'N/D'}</span>
                <span>Inicio: {toInputDateTime(row.infechini) || '-'}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="invf-card">
          <div className="invf-grid">
            <label>
              Consecutivo
              <input name="inconsecu" value={headerForm.inconsecu} readOnly placeholder="Se genera al guardar" />
            </label>

            <label>
              Fecha Inicio
              <input name="infechini" type="datetime-local" value={headerForm.infechini} onChange={onChangeHeader} />
            </label>

            <label>
              Fecha Termino
              <input name="infechter" type="datetime-local" value={headerForm.infechter} onChange={onChangeHeader} />
            </label>

            <label>
              Responsable
              <input name="inrespons" value={headerForm.inrespons} onChange={onChangeHeader} maxLength={60} />
            </label>

            <div className="invf-check-row">
              <label><input type="checkbox" name="ina" checked={headerForm.ina} onChange={onChangeHeader} /> A</label>
              <label><input type="checkbox" name="inb" checked={headerForm.inb} onChange={onChangeHeader} /> B</label>
              <label><input type="checkbox" name="inc" checked={headerForm.inc} onChange={onChangeHeader} /> C</label>
              <label><input type="checkbox" name="ind" checked={headerForm.ind} onChange={onChangeHeader} /> D</label>
            </div>

            <div className="invf-check-row">
              <label><input type="checkbox" name="inestado" checked={headerForm.inestado} onChange={onChangeHeader} /> Cerrado</label>
              <label><input type="checkbox" name="inconfigu" checked={headerForm.inconfigu} onChange={onChangeHeader} /> Configuracion</label>
            </div>

            <label>
              Perdida
              <input value={formatMoney(totalPerdida)} readOnly />
            </label>

            <label>
              Ganancia
              <input value={formatMoney(totalGanancia)} readOnly />
            </label>
          </div>

          <div className="invf-detail">
            <h3>Detalle</h3>
            <div className="invf-detail-grid">
              <div style={{ position: 'relative' }}>
                <input
                  value={articuloBusqueda}
                  onChange={(event) => {
                    setArticuloBusqueda(event.target.value);
                    setMostrarArticulos(true);
                    setArticuloIndex(-1);
                    setDetailDraft((prev) => ({ ...prev, inarticul: '', indescri: '' }));
                  }}
                  onFocus={() => setMostrarArticulos(true)}
                  onBlur={() => setTimeout(() => setMostrarArticulos(false), 120)}
                  onKeyDown={(event) => {
                    if (!mostrarArticulos || articulosFiltrados.length === 0) return;
                    if (event.key === 'ArrowDown') {
                      event.preventDefault();
                      setArticuloIndex((prev) => (prev + 1 >= articulosFiltrados.length ? 0 : prev + 1));
                    } else if (event.key === 'ArrowUp') {
                      event.preventDefault();
                      setArticuloIndex((prev) => (prev <= 0 ? articulosFiltrados.length - 1 : prev - 1));
                    } else if (event.key === 'Enter' && articuloIndex >= 0) {
                      event.preventDefault();
                      handleSelectArticulo(articulosFiltrados[articuloIndex]);
                    }
                  }}
                  placeholder="Articulo"
                />
                {mostrarArticulos && articulosFiltrados.length > 0 && (
                  <div className="search-dropdown" style={{ zIndex: 25 }}>
                    {articulosFiltrados.map((row, index) => (
                      <button
                        type="button"
                        key={row.carclave}
                        className={articuloIndex === index ? 'active' : ''}
                        onMouseEnter={() => setArticuloIndex(index)}
                        onMouseDown={() => handleSelectArticulo(row)}
                      >
                        {row.carclave} - {row.cardescri}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <input
                type="number"
                step="0.01"
                value={detailDraft.incantida}
                onChange={(event) => setDetailDraft((prev) => ({ ...prev, incantida: event.target.value }))}
                placeholder="Exist. Sistema"
              />

              <input
                type="number"
                step="0.01"
                value={headerForm.ina ? detailDraft.ininvea : headerForm.inb ? detailDraft.ininveb : headerForm.inc ? detailDraft.ininvec : detailDraft.ininved}
                onChange={(event) => {
                  const value = event.target.value;
                  if (headerForm.ina) setDetailDraft((prev) => ({ ...prev, ininvea: value }));
                  else if (headerForm.inb) setDetailDraft((prev) => ({ ...prev, ininveb: value }));
                  else if (headerForm.inc) setDetailDraft((prev) => ({ ...prev, ininvec: value }));
                  else setDetailDraft((prev) => ({ ...prev, ininved: value }));
                }}
                placeholder="Conteo"
              />

              <input
                type="number"
                step="0.01"
                value={headerForm.ina ? detailDraft.incostina : headerForm.inb ? detailDraft.incostinb : headerForm.inc ? detailDraft.incostinc : detailDraft.incostind}
                onChange={(event) => {
                  const value = event.target.value;
                  if (headerForm.ina) setDetailDraft((prev) => ({ ...prev, incostina: value }));
                  else if (headerForm.inb) setDetailDraft((prev) => ({ ...prev, incostinb: value }));
                  else if (headerForm.inc) setDetailDraft((prev) => ({ ...prev, incostinc: value }));
                  else setDetailDraft((prev) => ({ ...prev, incostind: value }));
                }}
                placeholder="Costo"
              />

              <button type="button" className="invf-btn invf-btn-primary" onClick={agregarDetalle}>Agregar</button>
            </div>

            <div className="invf-table-wrap">
              <table className="invf-table">
                <thead>
                  <tr>
                    <th>Articulo</th>
                    <th>Descripcion</th>
                    <th>Sistema</th>
                    <th>Conteo</th>
                    <th>Resultado</th>
                    <th>Costo</th>
                    <th>Fecha Comp.</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {detalles.length === 0 ? (
                    <tr>
                      <td colSpan={8}>Sin renglones en el detalle.</td>
                    </tr>
                  ) : (
                    detalles.map((row) => (
                      <tr key={row.infechhor}>
                        <td>{row.inarticul}</td>
                        <td>{row.indescri || getArticuloDescripcion(row.inarticul) || '-'}</td>
                        <td>{formatMoney(row.incantida)}</td>
                        <td>{formatMoney(headerForm.ina ? row.ininvea : headerForm.inb ? row.ininveb : headerForm.inc ? row.ininvec : row.ininved)}</td>
                        <td>{formatMoney(row.inresulta)}</td>
                        <td>{formatMoney(headerForm.ina ? row.incostina : headerForm.inb ? row.incostinb : headerForm.inc ? row.incostinc : row.incostind)}</td>
                        <td>{toInputDate(row.infechcom) || '-'}</td>
                        <td>
                          <button type="button" className="invf-btn invf-btn-danger" onClick={() => quitarDetalle(row)}>Quitar</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      {isLoading && <div className="invf-loading">Procesando...</div>}
    </div>
  );
}
