import { useState, useEffect } from 'react';
import { procesosAPI } from '../../api';
import '../../styles/catalogos/ProcesoSearchModal.css';

export default function ProcesoSearchModal({ isOpen, onClose, onSelect }) {
  const [procesos, setProcesos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    cprclave: '',
    cprdescri: ''
  });

  useEffect(() => {
    if (isOpen) {
      fetchProcesos();
    }
  }, [isOpen]);

  const fetchProcesos = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await procesosAPI.getAll();
      setProcesos(response.data);
    } catch (err) {
      console.error('Error al cargar procesos:', err);
      setError('Error al cargar los procesos');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleBuscar = async () => {
    if (!filters.cprclave.trim()) {
      fetchProcesos();
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await procesosAPI.buscarClave(filters.cprclave);
      setProcesos(response.data);
    } catch (err) {
      console.error('Error al buscar proceso:', err);
      setError('Error al buscar el proceso');
    } finally {
      setLoading(false);
    }
  };

  const handleLimpiarFiltros = () => {
    setFilters({
      cprclave: '',
      cprdescri: ''
    });
    fetchProcesos();
  };

  const handleSelectProceso = (proceso) => {
    onSelect(proceso);
    onClose();
  };

  const filteredProcesos = procesos.filter(proceso => {
    const matchClave = !filters.cprclave || 
      proceso.cprclave.toLowerCase().includes(filters.cprclave.toLowerCase());
    const matchDescri = !filters.cprdescri || 
      proceso.cprdescri.toLowerCase().includes(filters.cprdescri.toLowerCase());
    return matchClave && matchDescri;
  });

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content proceso-search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🔍 Buscar Proceso</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {error && (
            <div className="error-message">
              <span>⚠️ {error}</span>
              <button onClick={() => setError(null)}>✕</button>
            </div>
          )}

          <div className="search-filters">
            <div className="form-group">
              <label htmlFor="search-cprclave">Clave</label>
              <input
                type="text"
                id="search-cprclave"
                name="cprclave"
                value={filters.cprclave}
                onChange={handleFilterChange}
                placeholder="Buscar por clave..."
                maxLength="5"
              />
            </div>

            <div className="form-group">
              <label htmlFor="search-cprdescri">Descripción</label>
              <input
                type="text"
                id="search-cprdescri"
                name="cprdescri"
                value={filters.cprdescri}
                onChange={handleFilterChange}
                placeholder="Buscar por descripción..."
              />
            </div>

            <div className="filter-actions">
              <button className="btn btn-primary" onClick={handleBuscar}>
                🔍 Buscar
              </button>
              <button className="btn btn-outline" onClick={handleLimpiarFiltros}>
                🔄 Limpiar
              </button>
            </div>
          </div>

          <div className="search-results">
            {loading ? (
              <div className="loading">Cargando procesos...</div>
            ) : (
              <div className="table-container">
                <table className="proceso-table">
                  <thead>
                    <tr>
                      <th>Clave</th>
                      <th>Descripción</th>
                      <th>Observaciones</th>
                      <th>Activo</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProcesos.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center' }}>
                          No se encontraron procesos
                        </td>
                      </tr>
                    ) : (
                      filteredProcesos.map((proceso) => (
                        <tr key={proceso.cprclave}>
                          <td>{proceso.cprclave}</td>
                          <td>{proceso.cprdescri}</td>
                          <td>{proceso.cprobserv || '-'}</td>
                          <td>{proceso.cpractivo ? '✅' : '❌'}</td>
                          <td>
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() => handleSelectProceso(proceso)}
                            >
                              Seleccionar
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <p className="results-count">
            {filteredProcesos.length} proceso{filteredProcesos.length !== 1 ? 's' : ''} encontrado{filteredProcesos.length !== 1 ? 's' : ''}
          </p>
          <button className="btn btn-outline" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
