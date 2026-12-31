import { useState, useEffect, useRef } from 'react';
import { haciendaAPI } from '../../api';
import '../../styles/catalogos/HaciendaSearchModal.css';

export default function HaciendaSearchModal({ isOpen, onClose, onSelect }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [error, setError] = useState(null);

  const inputRef = useRef(null);
  const requestSeqRef = useRef(0);

  const safeText = (value) => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    return '';
  };

  const normalizeHacienda = (raw, index) => {
    const row = raw && typeof raw === 'object' ? raw : {};
    const clave = safeText(row.chaclave).trim();

    return {
      key: `${clave || 'sin-clave'}-${index}`,
      chaclave: clave,
      chadescri: safeText(row.chadescri),
      chainivig: safeText(row.chainivig),
      chafinvig: safeText(row.chafinvig),
      chaivatra: safeText(row.chaivatra),
      chaieps: safeText(row.chaieps),
      chacomple: safeText(row.chacomple || row.gchacomple),
      raw: row,
    };
  };

  const fetchHacienda = async (term = '') => {
    const currentSeq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);

    try {
      const params = term.trim() ? { search: term.trim() } : undefined;
      const response = await haciendaAPI.getAll(params);

      if (currentSeq !== requestSeqRef.current) return;

      const payload = response?.data ?? response;
      const list = Array.isArray(payload) ? payload : (payload?.results || []);
      const normalized = list.map((it, idx) => normalizeHacienda(it, idx));

      setItems(normalized);
      setTotal(typeof payload?.count === 'number' ? payload.count : normalized.length);
      setSelectedIndex(0);
    } catch (requestError) {
      if (currentSeq !== requestSeqRef.current) return;
      console.error('Error al cargar claves de hacienda:', requestError);
      setError('Error al cargar las claves de hacienda');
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
    fetchHacienda('');

    const timeoutId = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(timeoutId);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const timeoutId = setTimeout(() => {
      fetchHacienda(searchTerm);
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, isOpen]);

  const handleSelect = (item) => {
    if (onSelect) onSelect(item.raw ?? item);
    if (onClose) onClose();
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
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🔍 Buscar Clave de Hacienda</h2>
          <button className="btn-close" onClick={() => onClose?.()}>✕</button>
        </div>

        <div className="modal-body">
          <div className="search-box">
            <input
              ref={inputRef}
              type="text"
              placeholder="Buscar por clave o descripción..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              className="search-input"
            />
            <div className="search-info">
              {loading ? (
                <span>⏳ Cargando...</span>
              ) : (
                <span>
                  {items.length} de {total} claves
                  {searchTerm && ` - "${searchTerm}"`}
                </span>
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
                      <strong>{item.chaclave || '-'}</strong> — {item.chadescri || '-'}
                      <div style={{ fontSize: '0.85rem', color: '#666', marginTop: 4 }}>
                        Inicio: {item.chainivig || '-'} · Fin: {item.chafinvig || '-'} · IVA: {item.chaivatra || '-'} · IEPS: {item.chaieps || '-'}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="no-results" style={{ padding: '1rem' }}>
                  {loading ? '⏳ Cargando...' : '🔍 No se encontraron claves'}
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
