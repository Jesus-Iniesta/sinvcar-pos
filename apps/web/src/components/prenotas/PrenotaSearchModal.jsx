import { useEffect, useRef, useState } from 'react';
import { prenotasAPI } from '../../api';
import '../../styles/prenotas/PrenotaSearchModal.css';

const extractList = (source) => {
  if (Array.isArray(source)) return source;
  if (Array.isArray(source?.results)) return source.results;
  if (Array.isArray(source?.data)) return source.data;
  if (Array.isArray(source?.data?.results)) return source.data.results;
  return [];
};

const normalizeText = (text) => (
  (text || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
);

export default function PrenotaSearchModal({ isOpen, onClose, onSelect }) {
  const [prenotas, setPrenotas] = useState([]);
  const [filteredPrenotas, setFilteredPrenotas] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const inputRef = useRef(null);
  const tableRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const loadPrenotas = async () => {
      setLoading(true);
      setError(null);
      setSearchTerm('');
      setSelectedIndex(0);

      try {
        const data = await prenotasAPI.getAll({ limit: 300 });
        const list = extractList(data);
        setPrenotas(list);
        setFilteredPrenotas(list.slice(0, 50));
      } catch (err) {
        console.error('Error cargando prenotas:', err);
        setError('No fue posible cargar prenotas');
        setPrenotas([]);
        setFilteredPrenotas([]);
      } finally {
        setLoading(false);
      }
    };

    loadPrenotas();
    setTimeout(() => inputRef.current?.focus(), 100);
  }, [isOpen]);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredPrenotas(prenotas.slice(0, 50));
      setSelectedIndex(0);
      return;
    }

    const normalized = normalizeText(searchTerm);
    const filtered = prenotas
      .filter((item) => {
        const text = normalizeText(`${item.veconsecu} ${item.vefolio} ${item.veventa} ${item.vecliente || ''}`);
        return text.includes(normalized);
      })
      .slice(0, 50);

    setFilteredPrenotas(filtered);
    setSelectedIndex(0);
  }, [searchTerm, prenotas]);

  useEffect(() => {
    if (!tableRef.current) return;
    const selectedRow = tableRef.current.querySelector('tr.selected');
    if (selectedRow) {
      selectedRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedIndex]);

  const handleSelect = (prenota) => {
    onSelect(prenota);
  };

  const handleKeyDown = (event) => {
    if (filteredPrenotas.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, filteredPrenotas.length - 1));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      handleSelect(filteredPrenotas[selectedIndex]);
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="prenota-search-overlay" onClick={onClose}>
      <div className="prenota-search-content prenota-modal" onClick={(event) => event.stopPropagation()}>
        <div className="prenota-search-header">
          <h2>🔍 Buscar Prenota</h2>
          <button type="button" className="prenota-search-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="search-box">
            <input
              ref={inputRef}
              type="text"
              className="search-input"
              placeholder="Buscar por veconsecu, vefolio, veventa o vecliente"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              onKeyDown={handleKeyDown}
            />
            <div className="search-info">
              {loading ? '⏳ Cargando...' : `${filteredPrenotas.length} de ${prenotas.length} prenotas`}
            </div>
          </div>

          {error ? (
            <div className="error-message">⚠️ {error}</div>
          ) : (
            <div className="table-container" ref={tableRef}>
              <table className="prenotas-search-table">
                <thead>
                  <tr>
                    <th>veconsecu</th>
                    <th>veventa</th>
                    <th>vecliente</th>
                    <th>vefolio</th>
                    <th>vetotal</th>
                    <th>veestado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPrenotas.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="no-results">No hay resultados</td>
                    </tr>
                  ) : (
                    filteredPrenotas.map((prenota, index) => (
                      <tr
                        key={prenota.veconsecu}
                        className={index === selectedIndex ? 'selected' : ''}
                        onMouseEnter={() => setSelectedIndex(index)}
                        onClick={() => handleSelect(prenota)}
                      >
                        <td>{prenota.veconsecu}</td>
                        <td>{prenota.veventa || '-'}</td>
                        <td>{typeof prenota.vecliente === 'object' ? (prenota.vecliente?.cclrfc || '-') : (prenota.vecliente || '-')}</td>
                        <td>{prenota.vefolio || '-'}</td>
                        <td>{Number(prenota.vetotal || 0).toFixed(2)}</td>
                        <td>{prenota.veestado ? 'CERRADA' : 'ABIERTA'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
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
