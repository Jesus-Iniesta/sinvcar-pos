import { useState, useEffect } from 'react';
import * as articulosAPI from '../../api/articulos';
import '../../styles/inventarios/ArticulosList.css';

/**
 * Lista de artículos con búsqueda y tabla
 * Muestra todos los artículos del inventario con opciones de editar y eliminar
 */
export default function ArticulosList({ onEdit }) {
  const [articulos, setArticulos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredArticulos, setFilteredArticulos] = useState([]);

  // Cargar artículos al montar el componente
  useEffect(() => {
    fetchArticulos();
  }, []);

  // Filtrar artículos cuando cambia el término de búsqueda
  useEffect(() => {
    if (!Array.isArray(articulos)) {
      setFilteredArticulos([]);
      return;
    }
    
    if (searchTerm.trim() === '') {
      setFilteredArticulos(articulos);
    } else {
      const filtered = articulos.filter(articulo => 
        articulo.cardescri?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        articulo.carcodbar?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        articulo.carclave?.toString().includes(searchTerm)
      );
      setFilteredArticulos(filtered);
    }
  }, [searchTerm, articulos]);

  const fetchArticulos = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await articulosAPI.getAll();
      
      // Asegurar que data sea un array
      const articulosArray = Array.isArray(data) ? data : (data?.results || []);
      
      console.log('Artículos recibidos:', articulosArray);
      setArticulos(articulosArray);
      setFilteredArticulos(articulosArray);
    } catch (err) {
      console.error('Error al cargar artículos:', err);
      setError('Error al cargar los artículos. Intente nuevamente.');
      setArticulos([]);
      setFilteredArticulos([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, nombre) => {
    if (!window.confirm(`¿Está seguro de eliminar el artículo "${nombre}"?`)) {
      return;
    }

    try {
      await articulosAPI.remove(id);
      // Actualizar lista local
      setArticulos(prev => prev.filter(art => art.carclave !== id));
      alert('Artículo eliminado exitosamente');
    } catch (err) {
      console.error('Error al eliminar artículo:', err);
      alert('Error al eliminar el artículo. Verifique que no tenga movimientos asociados.');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    // El filtrado se hace automáticamente con el useEffect
  };

  const handleClearSearch = () => {
    setSearchTerm('');
  };

  if (loading) {
    return (
      <div className="articulos-list loading">
        <div className="loading-spinner">🔄 Cargando artículos...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="articulos-list error">
        <div className="error-message">
          ⚠️ {error}
          <button onClick={fetchArticulos} className="btn-retry">Reintentar</button>
        </div>
      </div>
    );
  }

  return (
    <div className="articulos-list">
      {/* Sección de búsqueda */}
      <div className="search-section">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Buscar por nombre, código o código de barras..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="btn-clear"
            >
              ✕ Limpiar
            </button>
          )}
        </form>
        <p className="search-results">
          Mostrando {filteredArticulos.length} de {articulos.length} artículos
        </p>
      </div>

      {/* Tabla de artículos */}
      {filteredArticulos.length === 0 ? (
        <div className="no-results">
          <p>📦 No se encontraron artículos</p>
          {searchTerm && (
            <button onClick={handleClearSearch} className="btn-secondary">
              Ver todos los artículos
            </button>
          )}
        </div>
      ) : (
        <div className="table-container">
          <table className="articulos-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Descripción</th>
                <th>Código Barras</th>
                <th>Marca</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredArticulos.map((articulo) => (
                <tr key={articulo.carclave}>
                  <td className="td-code">{articulo.carclave}</td>
                  <td className="td-description">{articulo.cardescri}</td>
                  <td className="td-barcode">{articulo.carcodbar || '-'}</td>
                  <td className="td-marca">{articulo.marca_nombre || '-'}</td>
                  <td className="td-actions">
                    <button
                      onClick={() => onEdit(articulo)}
                      className="btn-action btn-edit"
                      title="Editar"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDelete(articulo.carclave, articulo.cardescri)}
                      className="btn-action btn-delete"
                      title="Eliminar"
                    >
                      🗑️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}