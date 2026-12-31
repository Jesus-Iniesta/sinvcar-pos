import { useState, useEffect } from 'react';
import { conceptosGastosAPI } from '../../api';
import '../../styles/catalogos/ConceptoGastoSearchModal.css';

export default function ConceptoGastoSearchModal({ onClose, onSelect }) {
  const [conceptos, setConceptos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTipo, setFilterTipo] = useState('todos');

  useEffect(() => {
    cargarConceptos();
  }, []);

  const cargarConceptos = async () => {
    try {
      setLoading(true);
      let page = 1;
      let next = true;
      const all = [];
      while (next) {
        const { data } = await conceptosGastosAPI.getAll({ page });
        if (Array.isArray(data)) {
          all.push(...data);
          next = false;
        } else {
          all.push(...data.results);
          next = Boolean(data.next);
          page += 1;
        }
      }
      setConceptos(all);
      setError(null);
    } catch (err) {
      console.error('Error al cargar conceptos:', err);
      setError('Error al cargar los conceptos de gastos');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value.toUpperCase());
  };

  const handleFilterTipo = (e) => {
    setFilterTipo(e.target.value);
  };

  const conceptosFiltrados = conceptos.filter(concepto => {
    const matchSearch = 
      concepto.ccoclave.includes(searchTerm) ||
      concepto.ccodescri.toUpperCase().includes(searchTerm);
    
    const matchTipo = 
      filterTipo === 'todos' ||
      (filterTipo === 'activos' && concepto.ccotipcon) ||
      (filterTipo === 'inactivos' && !concepto.ccotipcon);

    return matchSearch && matchTipo;
  });

  const handleSelectConcepto = (concepto) => {
    onSelect(concepto);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🔍 Buscar Concepto de Gasto</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* Filtros de búsqueda */}
          <div className="search-filters">
            <div className="search-group">
              <label htmlFor="searchTerm">Buscar por Clave o Descripción:</label>
              <input
                type="text"
                id="searchTerm"
                placeholder="Ingrese clave o descripción..."
                value={searchTerm}
                onChange={handleSearch}
                autoFocus
              />
            </div>

            <div className="filter-group">
              <label htmlFor="filterTipo">Tipo:</label>
              <select id="filterTipo" value={filterTipo} onChange={handleFilterTipo}>
                <option value="todos">Todos</option>
                <option value="activos">Sí</option>
                <option value="inactivos">No</option>
              </select>
            </div>
          </div>

          {/* Tabla de resultados */}
          {loading ? (
            <div className="loading-message">⏳ Cargando conceptos...</div>
          ) : error ? (
            <div className="error-message">⚠️ {error}</div>
          ) : conceptosFiltrados.length === 0 ? (
            <div className="no-results">No se encontraron conceptos</div>
          ) : (
            <div className="table-container">
              <table className="results-table">
                <thead>
                  <tr>
                    <th>Clave</th>
                    <th>Descripción</th>
                    <th>Tipo</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {conceptosFiltrados.map((concepto) => (
                    <tr key={concepto.ccoclave}>
                      <td>{concepto.ccoclave}</td>
                      <td>{concepto.ccodescri}</td>
                      <td>
                        <span className={`badge ${concepto.ccotipcon ? 'badge-active' : 'badge-inactive'}`}>
                          {concepto.ccotipcon ? 'Sí' : 'No'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => handleSelectConcepto(concepto)}
                        >
                          Seleccionar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Resumen */}
          {!loading && !error && (
            <div className="results-summary">
              Mostrando {conceptosFiltrados.length} de {conceptos.length} conceptos
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
