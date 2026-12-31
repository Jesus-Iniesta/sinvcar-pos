import { useEffect, useMemo, useRef, useState } from 'react';
import { useAllProveedores, type Proveedor } from '../../features/proveedores/api/queries';
import '../../styles/catalogos/ProveedorSearchModal.css';

interface ProveedorSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (proveedor: Proveedor) => void;
}

interface NormalizedProveedor {
  key: string;
  cprclave: string;
  cprnombre: string;
  cprrfc: string;
  cprtelefo: string;
  cpremail: string;
  raw: Proveedor;
}

const safeText = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
};

const normalizeText = (value: unknown): string => safeText(value)
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim();

const normalizeProveedor = (raw: Proveedor, index: number): NormalizedProveedor => {
  const clave = safeText(raw.cprclave).trim();
  return {
    key: `${clave || 'sin-clave'}-${index}`,
    cprclave: clave,
    cprnombre: safeText(raw.cprnombre),
    cprrfc: safeText(raw.cprrfc),
    cprtelefo: safeText(raw.cprtelefo),
    cpremail: safeText(raw.cpremail),
    raw,
  };
};

export default function ProveedorSearchModal({
  isOpen,
  onClose,
  onSelect,
}: ProveedorSearchModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const query = useAllProveedores(isOpen);
  const allItems = useMemo(
    () => (query.data ?? []).map(normalizeProveedor),
    [query.data],
  );
  const loading = query.isFetching;
  const error = query.isError ? 'Error al cargar proveedores' : null;
  const total = allItems.length;

  const items = useMemo(() => {
    const term = normalizeText(searchTerm);
    if (!term) return allItems;
    return allItems.filter((item) => normalizeText(
      `${item.cprclave} ${item.cprnombre} ${item.cprrfc} ${item.cprtelefo} ${item.cpremail}`,
    ).includes(term));
  }, [allItems, searchTerm]);

  useEffect(() => {
    if (!isOpen) return;
    setSearchTerm('');
    setSelectedIndex(0);
    const timeoutId = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(timeoutId);
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchTerm]);

  useEffect(() => {
    if (selectedIndex < items.length) return;
    setSelectedIndex(items.length > 0 ? items.length - 1 : 0);
  }, [items, selectedIndex]);

  const handleSelect = (item: NormalizedProveedor) => {
    onSelect(item.raw);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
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
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={() => onClose()}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🔍 Buscar Proveedor</h2>
          <button className="btn-close" onClick={() => onClose()}>✕</button>
        </div>

        <div className="modal-body">
          <div className="search-box">
            <input
              ref={inputRef}
              type="text"
              placeholder="Buscar por clave, nombre o RFC..."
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
                  {items.length} de {total} proveedores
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
                      <strong>{item.cprclave || '-'}</strong> — {item.cprnombre || '-'}
                      <div style={{ fontSize: '0.85rem', color: '#666', marginTop: 4 }}>
                        RFC: {item.cprrfc || '-'} · Tel: {item.cprtelefo || '-'} · Email: {item.cpremail || '-'}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="no-results" style={{ padding: '1rem' }}>
                  {loading ? '⏳ Cargando...' : '🔍 No se encontraron proveedores'}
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
