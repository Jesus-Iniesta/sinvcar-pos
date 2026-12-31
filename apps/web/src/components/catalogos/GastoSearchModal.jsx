import { useEffect, useRef, useState } from 'react';
import { gastosCatalogoAPI } from '../../api';
import '../../styles/catalogos/HaciendaSearchModal.css';

export default function GastoSearchModal({ isOpen, onClose, onSelect }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const inputRef = useRef(null);
  const requestSeqRef = useRef(0);

  const safeText = (value) => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    return '';
  };

  const normalizeItem = (raw, index) => {
    const row = raw && typeof raw === 'object' ? raw : {};
    const consecutivo = safeText(row.gaconsecu).trim();

    return {
      key: `${consecutivo || 'sin-consecutivo'}-${index}`,
      gaconsecu: consecutivo,
      gafecha: safeText(row.gafecha),
      gadescrip: safeText(row.gadescrip),
      gaconcept: safeText(row.gaconcept),
      gamontefe: safeText(row.gamontefe),
      raw: row,
    };
  };

  const fetchGastos = async (term = '') => {
    const currentSeq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);

    try {
      const params = term.trim() ? { search: term.trim() } : undefined;
      const response = await gastosCatalogoAPI.getAll(params);

      if (currentSeq !== requestSeqRef.current) return;

      const payload = response?.data ?? response;
      const list = Array.isArray(payload) ? payload : (payload?.results || []);
      const normalized = list.map((item, index) => normalizeItem(item, index));

      setItems(normalized);
      setTotal(typeof payload?.count === 'number' ? payload.count : normalized.length);
      setSelectedIndex(0);
    } catch (requestError) {
      if (currentSeq !== requestSeqRef.current) return;
      console.error('Error al buscar gastos:', requestError);
      setError('Error al cargar gastos');
      setItems([]);
      setTotal(0);
    } finally {
      if (currentSeq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    setSearchTerm('');
    setSelectedIndex(0);
    fetchGastos('');

    const timeoutId = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(timeoutId);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const timeoutId = setTimeout(() => {
      fetchGastos(searchTerm);
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, isOpen]);

  const handleSelect = (item) => {
    onSelect?.(item.raw ?? item);
    onClose?.();
  };

  const handleKeyDown = (event) => {
    if (items.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((prev) => (prev < items.length - 1 ? prev + 1 : prev));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (items[selectedIndex]) handleSelect(items[selectedIndex]);
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      onClose?.();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={() => onClose?.()}>
      <div className="modal-content" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h2>🔍 Buscar Gasto</h2>
          <button className="btn-close" onClick={() => onClose?.()}>✕</button>
        </div>

        <div className="modal-body">
          <div className="search-box">
            <input
              ref={inputRef}
              type="text"
              placeholder="Buscar por consecutivo, descripción, concepto, cheque o folio..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              onKeyDown={handleKeyDown}
              className="search-input"
            />
            <div className="search-info">
              {loading ? (
                <span>⏳ Cargando...</span>
              ) : (
                <span>{items.length} de {total} gastos</span>
              )}
            </div>
          </div>

          {error ? (
            <div className="error-message">⚠️ {error}</div>
          ) : (
            <div className="table-container">
              {items.length > 0 ? (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {items.map((item, index) => (
                    <li
                      key={item.key}
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      style={{
                        padding: '10px 12px',
                        borderBottom: '1px solid #ecf0f1',
                        cursor: 'pointer',
                        background: index === selectedIndex ? 'rgba(52, 152, 219, 0.10)' : 'transparent',
                      }}
                    >
                      <strong>{item.gaconsecu || '-'}</strong> — {item.gadescrip || '-'}
                      <div style={{ fontSize: '0.85rem', color: '#666', marginTop: 4 }}>
                        Fecha: {item.gafecha || '-'} · Concepto: {item.gaconcept || '-'} · Monto: {item.gamontefe || '-'}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="no-results" style={{ padding: '1rem' }}>
                  {loading ? '⏳ Cargando...' : '🔍 No se encontraron gastos'}
                </div>
              )}
            </div>
          )}

          <div className="modal-footer">
            <div className="keyboard-hints">
              <span>↑↓ Navegar</span>
              <span>Enter Seleccionar</span>
              <span>Esc Cerrar</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
