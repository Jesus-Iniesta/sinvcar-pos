import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ArticuloForm from '../components/inventario/ArticuloForm';
import ArticuloSearchModal from '../components/inventario/ArticuloSearchModal';
import '../styles/inventarios/articulos.css';

/**
 * Componente para dar de alta artículos en el inventario
 * 
 * FUNCIONALIDAD IMPLEMENTADA:
 * 1. ✅ Botón de búsqueda que abre modal con artículos (limitados a 20)
 * 2. ✅ Al seleccionar artículo del modal, se cargan datos en formulario
 * 3. ✅ Formulario con 3 estados:
 *    - CONSULTA: Solo visualización
 *    - ALTA: Crear nuevo artículo
 *    - EDICION: Editar artículo existente con botones guardar/cancelar/limpiar
 */
export default function Articulos() {
  const [articuloSeleccionado, setArticuloSeleccionado] = useState(null);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [triggerAlta, setTriggerAlta] = useState(0);
  const [triggerModificar, setTriggerModificar] = useState(0);
  const navigate = useNavigate();

  const handleSelectArticulo = (articulo) => {
    setArticuloSeleccionado(articulo);
    setIsSearchModalOpen(false);
  };

  const handleLimpiarFormulario = () => {
    setArticuloSeleccionado(null);
  };

  const handleArticuloGuardado = (articuloData) => {
    console.log('Artículo guardado exitosamente', articuloData);
    // Actualizar el artículo seleccionado con los datos guardados
    if (articuloData) {
      setArticuloSeleccionado(articuloData);
    }
  };

  const handleAlta = () => {
    setArticuloSeleccionado(null);
    setTriggerAlta(prev => prev + 1);
  };

  const handleModificar = () => {
    if (articuloSeleccionado) {
      setTriggerModificar(prev => prev + 1);
    }
  };

  return (
    <div className="articulos-page">
      <header className="page-header">
        <div className="header-content">
          <h1>Inventarios</h1>
        </div>
        
        <div className="header-actions">
          <button
            className="btn btn-warning"
            onClick={handleModificar}
            disabled={!articuloSeleccionado}
            title="Modificar artículo seleccionado"
          >
            ✏️ Modificar Artículo
          </button>
          <button
            className="btn btn-primary"
            onClick={handleAlta}
            title="Alta de nuevo producto"
          >
            ➕ Alta de Nuevo Producto
          </button>
          <button
            className="btn btn-search"
            onClick={() => setIsSearchModalOpen(true)}
            title="Buscar producto"
          >
            🔍
          </button>
          <button 
            onClick={() => navigate('/inventario')} 
            className="btn btn-back-header"
          >
            🔙 Volver al Menú
          </button>
        </div>
      </header>

      <div className="page-content">
        <ArticuloForm 
          articuloSeleccionado={articuloSeleccionado}
          onLimpiar={handleLimpiarFormulario}
          onGuardado={handleArticuloGuardado}
          triggerAlta={triggerAlta}
          triggerModificar={triggerModificar}
        />
      </div>

      {/* Modal de Búsqueda */}
      <ArticuloSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelect={handleSelectArticulo}
      />
    </div>
  );
}
