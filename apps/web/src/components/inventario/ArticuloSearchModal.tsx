import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useAllArticulos,
  useArticulo,
  type Articulo,
} from '../../features/articulos/api/queries';
import '../../styles/inventarios/ArticuloSearchModal.css';

interface ArticuloSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (articulo: Articulo) => void;
}

const normalizarTexto = (texto: unknown): string => {
  if (!texto) return '';
  return texto.toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const calcularRelevancia = (
  articulo: Articulo,
  palabrasBusqueda: string[],
  terminoCompleto: string,
): number => {
  const clave = normalizarTexto(articulo.carclave);
  const descripcion = normalizarTexto(articulo.cardescri);
  const codigoBarras = normalizarTexto(articulo.carcodbar);
  const marca = normalizarTexto(articulo.marca_nombre);
  const textoCombinado = `${clave} ${descripcion} ${marca} ${codigoBarras}`;

  let score = 0;
  if (clave === terminoCompleto) score += 1000;
  if (textoCombinado.includes(terminoCompleto)) score += 100;
  if (descripcion.startsWith(terminoCompleto)) score += 50;
  if (clave.startsWith(terminoCompleto)) score += 75;

  palabrasBusqueda.forEach((palabra) => {
    if (textoCombinado.includes(palabra)) {
      score += 10;
      if (clave.startsWith(palabra)) score += 15;
      if (descripcion.startsWith(palabra)) score += 8;
    }
  });

  if (palabrasBusqueda.length > 1) {
    const palabrasJuntas = palabrasBusqueda.join(' ');
    if (textoCombinado.includes(palabrasJuntas)) score += 30;
  }

  if (palabrasBusqueda.length === 1 && palabrasBusqueda[0].length >= 2) {
    const iniciales = descripcion.split(' ').map((word) => word[0]).join('');
    if (iniciales.includes(palabrasBusqueda[0])) score += 20;
    if (iniciales === palabrasBusqueda[0]) score += 40;
  }

  return score;
};

export default function ArticuloSearchModal({
  isOpen,
  onClose,
  onSelect,
}: ArticuloSearchModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectingClave, setSelectingClave] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const articulosQuery = useAllArticulos(isOpen);
  const detalleQuery = useArticulo(selectingClave ?? undefined, Boolean(selectingClave));

  const articulos = useMemo(() => articulosQuery.data ?? [], [articulosQuery.data]);
  const loading = articulosQuery.isFetching || Boolean(selectingClave);
  const error = detailError ?? (articulosQuery.isError ? 'Error al cargar los artículos' : null);

  useEffect(() => {
    if (!isOpen) return;
    setSearchTerm('');
    setSelectedIndex(0);
    setSelectingClave(null);
    setDetailError(null);
    const timeoutId = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(timeoutId);
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchTerm]);

  const filteredArticulos = useMemo(() => {
    if (!articulos.length) return [];
    if (!searchTerm.trim()) return articulos.slice(0, 20);

    const terminoNormalizado = normalizarTexto(searchTerm);
    const palabrasBusqueda = terminoNormalizado.split(' ').filter((palabra) => palabra.length > 0);

    const resultados = articulos.filter((articulo) => {
      const clave = normalizarTexto(articulo.carclave);
      const descripcion = normalizarTexto(articulo.cardescri);
      const codigoBarras = normalizarTexto(articulo.carcodbar);
      const marca = normalizarTexto(articulo.marca_nombre);
      const textoCombinado = `${clave} ${descripcion} ${marca} ${codigoBarras}`;

      const todasLasPalabrasCoinciden = palabrasBusqueda.every((palabra) =>
        textoCombinado.includes(palabra),
      );
      const busquedaDirecta = (
        clave.includes(terminoNormalizado)
        || descripcion.includes(terminoNormalizado)
        || codigoBarras.includes(terminoNormalizado)
        || marca.includes(terminoNormalizado)
      );
      const iniciales = descripcion.split(' ').map((word) => word[0]).join('');
      const coincideIniciales = iniciales.includes(terminoNormalizado);

      return todasLasPalabrasCoinciden || busquedaDirecta || coincideIniciales;
    });

    return resultados
      .sort((a, b) => (
        calcularRelevancia(b, palabrasBusqueda, terminoNormalizado)
        - calcularRelevancia(a, palabrasBusqueda, terminoNormalizado)
      ))
      .slice(0, 20);
  }, [searchTerm, articulos]);

  useEffect(() => {
    if (!selectingClave) return;
    if (detalleQuery.data) {
      onSelect(detalleQuery.data);
      onClose();
      setSearchTerm('');
      setSelectedIndex(0);
      setSelectingClave(null);
    } else if (detalleQuery.isError) {
      setDetailError('No se pudo cargar el detalle del artículo. Intenta seleccionarlo nuevamente.');
      setSelectingClave(null);
    }
  }, [selectingClave, detalleQuery.data, detalleQuery.isError, onSelect, onClose]);

  const handleSelect = (articulo: Articulo) => {
    if (selectingClave) return;
    setDetailError(null);
    setSelectingClave(articulo.carclave);
  };

  const handleRefreshCache = async () => {
    setDetailError(null);
    await articulosQuery.refetch();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!filteredArticulos.length || selectingClave) return;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setSelectedIndex((prev) => (
          prev < filteredArticulos.length - 1 ? prev + 1 : prev
        ));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
        break;
      case 'Enter':
        event.preventDefault();
        if (filteredArticulos[selectedIndex]) {
          handleSelect(filteredArticulos[selectedIndex]);
        }
        break;
      case 'Escape':
        event.preventDefault();
        onClose();
        break;
      default:
        break;
    }
  };

  useEffect(() => {
    const selectedRow = tableRef.current?.querySelector(`tr[data-index="${selectedIndex}"]`);
    if (selectedRow) {
      selectedRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  const selecting = Boolean(selectingClave);

  return (
    <div className="modal-overlay" onClick={selecting ? undefined : onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🔍 Búsqueda de Productos</h2>
          <div className="modal-header-actions">
            <button
              className="btn-refresh-modal"
              onClick={handleRefreshCache}
              title="Actualizar datos desde la base de datos"
              disabled={loading || selecting}
            >
              🔄
            </button>
            <button className="btn-close-modal" onClick={onClose} disabled={selecting}>✕</button>
          </div>
        </div>

        <div className="modal-search-section">
          <input
            ref={inputRef}
            type="text"
            placeholder="Buscar por clave, descripción, iniciales, palabras clave..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleKeyDown}
            className="modal-search-input"
          />
          {articulos.length > 0 && (
            <div className="modal-search-info">
              <span className="search-stats">
                🔍 Buscando en {articulos.length} productos
                {searchTerm && ` • Mostrando ${filteredArticulos.length} resultados`}
              </span>
            </div>
          )}
        </div>

        {!loading && !error && searchTerm && filteredArticulos.length === 0 && (
          <div className="modal-no-products">
            <p>📦 No se encontraron resultados para "{searchTerm}"</p>
            <p className="help-text">Intenta con otros términos de búsqueda</p>
          </div>
        )}

        <div className="modal-body">
          {(loading || selecting) && (
            <div className="modal-loading">
              {selecting ? 'Cargando detalle del artículo...' : 'Cargando artículos...'}
            </div>
          )}

          {error && <div className="modal-error">{error}</div>}

          {!loading && !selecting && filteredArticulos.length > 0 && (
            <>
              <div className="modal-table-container" ref={tableRef}>
                <table className="modal-table">
                  <thead>
                    <tr>
                      <th>Clave</th>
                      <th>Descripción</th>
                      <th>Código de Barras</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredArticulos.map((articulo, index) => (
                      <tr
                        key={articulo.carclave}
                        data-index={index}
                        className={selectedIndex === index ? 'selected' : ''}
                        onClick={() => handleSelect(articulo)}
                        onMouseEnter={() => setSelectedIndex(index)}
                      >
                        <td>{articulo.carclave}</td>
                        <td>{articulo.cardescri}</td>
                        <td>{articulo.carcodbar || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="modal-help">
                <p>Navegación: ↑↓ para navegar • Enter para seleccionar • Esc para cerrar</p>
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn-modal-cancel" onClick={onClose} disabled={selecting}>
            Cancelar
          </button>
          <button
            className="btn-modal-select"
            onClick={() => filteredArticulos[selectedIndex] && handleSelect(filteredArticulos[selectedIndex])}
            disabled={loading || selecting || !filteredArticulos.length}
          >
            Seleccionar Producto
          </button>
        </div>
      </div>
    </div>
  );
}
