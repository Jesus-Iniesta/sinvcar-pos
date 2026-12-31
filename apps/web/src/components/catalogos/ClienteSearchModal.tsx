import { useEffect, useMemo, useRef, useState } from 'react';
import { useClientes, type Cliente } from '../../features/clientes/api/queries';
import '../../styles/catalogos/ClienteSearchModal.css';

interface ClienteSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (cliente: Cliente) => void;
}

interface NormalizedCliente {
  key: string;
  cclrfc: string;
  cclnombre: string;
  ccltelefo: string;
  cclemail: string;
  cclestado: string;
  raw: Cliente;
}

const safeText = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
};

const normalizeCliente = (raw: Cliente, index: number): NormalizedCliente => {
  const rfc = safeText(raw.cclrfc).trim();
  return {
    key: `${rfc || 'sin-rfc'}-${index}`,
    cclrfc: rfc,
    cclnombre: safeText(raw.cclnombre),
    ccltelefo: safeText(raw.ccltelefo),
    cclemail: safeText(raw.cclemail),
    cclestado: safeText(raw.cclestado),
    raw,
  };
};

export default function ClienteSearchModal({
  isOpen,
  onClose,
  onSelect,
}: ClienteSearchModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedTerm, setDebouncedTerm] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const query = useClientes(
    debouncedTerm.trim() ? { search: debouncedTerm.trim() } : undefined,
    isOpen,
  );

  const items = useMemo(
    () => (query.data?.results ?? []).map(normalizeCliente),
    [query.data],
  );
  const total = query.data?.count ?? items.length;
  const loading = query.isFetching;
  const error = query.isError ? 'Error al cargar clientes' : null;

  useEffect(() => {
    if (!isOpen) return;
    setSearchTerm('');
    setDebouncedTerm('');
    setSelectedIndex(0);
    const timeoutId = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(timeoutId);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const timeoutId = setTimeout(() => setDebouncedTerm(searchTerm), 250);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [debouncedTerm]);

  const handleSelect = (item: NormalizedCliente) => {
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
          <h2>🔍 Buscar Cliente</h2>
          <button className="btn-close" onClick={() => onClose()}>✕</button>
        </div>

        <div className="modal-body">
          <div className="search-box">
            <input
              ref={inputRef}
              type="text"
              placeholder="Buscar por RFC, nombre o estado..."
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
                  {items.length} de {total} clientes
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
                      <strong>{item.cclrfc || '-'}</strong> — {item.cclnombre || '-'}
                      <div style={{ fontSize: '0.85rem', color: '#666', marginTop: 4 }}>
                        Tel: {item.ccltelefo || '-'} · Email: {item.cclemail || '-'} · Estado: {item.cclestado || '-'}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="no-results" style={{ padding: '1rem' }}>
                  {loading ? '⏳ Cargando...' : '🔍 No se encontraron clientes'}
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
