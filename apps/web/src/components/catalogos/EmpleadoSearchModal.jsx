import { useState, useEffect } from 'react';
import { empleadosAPI } from '../../api';
import '../../styles/catalogos/EmpleadoSearchModal.css';

export default function EmpleadoSearchModal({ onClose, onSelect }) {
  const [empleados, setEmpleados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterNomina, setFilterNomina] = useState('todos');

  useEffect(() => {
    cargarEmpleados();
  }, []);

  const cargarEmpleados = async () => {
    try {
      setLoading(true);
      const response = await empleadosAPI.getAll();
      setEmpleados(response.data);
      setError(null);
    } catch (err) {
      console.error('Error al cargar empleados:', err);
      setError('Error al cargar los empleados');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value.toUpperCase());
  };

  const handleFilterNomina = (e) => {
    setFilterNomina(e.target.value);
  };

  const empleadosFiltrados = empleados.filter(empleado => {
    const matchSearch = 
      empleado.emconsecu.includes(searchTerm) ||
      empleado.emnombre.toUpperCase().includes(searchTerm) ||
      (empleado.empuesto && empleado.empuesto.toUpperCase().includes(searchTerm));
    
    const matchNomina = 
      filterNomina === 'todos' ||
      (filterNomina === 'nomina' && empleado.emnomina) ||
      (filterNomina === 'sin-nomina' && !empleado.emnomina);

    return matchSearch && matchNomina;
  });

  const handleSelectEmpleado = (empleado) => {
    onSelect(empleado);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🔍 Buscar Empleado</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="search-filters">
            <div className="search-group">
              <label htmlFor="searchTerm">Buscar por Consecutivo, Nombre o Puesto:</label>
              <input
                type="text"
                id="searchTerm"
                placeholder="Ingrese consecutivo, nombre o puesto..."
                value={searchTerm}
                onChange={handleSearch}
                autoFocus
              />
            </div>

            <div className="filter-group">
              <label htmlFor="filterNomina">Nómina:</label>
              <select id="filterNomina" value={filterNomina} onChange={handleFilterNomina}>
                <option value="todos">Todos</option>
                <option value="nomina">En Nómina</option>
                <option value="sin-nomina">Sin Nómina</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="loading-message">⏳ Cargando empleados...</div>
          ) : error ? (
            <div className="error-message">⚠️ {error}</div>
          ) : empleadosFiltrados.length === 0 ? (
            <div className="no-results">No se encontraron empleados</div>
          ) : (
            <div className="table-container">
              <table className="results-table">
                <thead>
                  <tr>
                    <th>Consecutivo</th>
                    <th>Nombre</th>
                    <th>Puesto</th>
                    <th>Teléfono</th>
                    <th>Email</th>
                    <th>Nómina</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {empleadosFiltrados.map((empleado) => (
                    <tr key={empleado.emconsecu}>
                      <td>{empleado.emconsecu}</td>
                      <td>{empleado.emnombre}</td>
                      <td>{empleado.empuesto || '-'}</td>
                      <td>{empleado.emtelefon || '-'}</td>
                      <td>{empleado.ememail || '-'}</td>
                      <td>
                        <span className={`badge ${empleado.emnomina ? 'badge-active' : 'badge-inactive'}`}>
                          {empleado.emnomina ? 'Sí' : 'No'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => handleSelectEmpleado(empleado)}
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

          {!loading && !error && (
            <div className="results-summary">
              Mostrando {empleadosFiltrados.length} de {empleados.length} empleados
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
