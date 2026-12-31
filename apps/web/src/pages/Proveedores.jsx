import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProveedorForm from '../components/catalogos/ProveedorForm';
import ProveedorSearchModal from '../components/catalogos/ProveedorSearchModal';
import '../styles/catalogos/proveedores.css';

/**
 * Componente para gestionar proveedores
 * 
 * FUNCIONALIDAD:
 * 1. ✅ Botón de búsqueda que abre modal con proveedores
 * 2. ✅ Al seleccionar proveedor del modal, se cargan datos en formulario
 * 3. ✅ Formulario con 3 estados:
 *    - CONSULTA: Solo visualización
 *    - ALTA: Crear nuevo proveedor
 *    - EDICION: Editar proveedor existente con botones guardar/cancelar/limpiar
 */
export default function Proveedores() {
  const [proveedorSeleccionado, setProveedorSeleccionado] = useState(null);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [triggerAlta, setTriggerAlta] = useState(0);
  const navigate = useNavigate();

  const handleSelectProveedor = (proveedor) => {
    setProveedorSeleccionado(proveedor);
    setIsSearchModalOpen(false);
  };

  const handleLimpiarFormulario = () => {
    setProveedorSeleccionado(null);
  };

  const handleAlta = () => {
    setProveedorSeleccionado(null);
    setTriggerAlta(prev => prev + 1);
  };

  const handleProveedorGuardado = () => {
    console.log('Proveedor guardado exitosamente');
  };

  return (
    <div className="proveedores-page">
      <header className="page-header">
        <div className="header-content">
          <h1>🏢 Proveedores</h1>

        </div>
        
        <div className="header-actions">
          <button
            className="btn btn-alta"
            onClick={handleAlta}
            title="Nuevo proveedor"
          >
            ➕ Alta
          </button>
          <button
            className="btn btn-limpiar"
            onClick={handleLimpiarFormulario}
            title="Limpiar formulario"
          >
            🧹 Limpiar
          </button>
          <button
            className="btn btn-search"
            onClick={() => setIsSearchModalOpen(true)}
            title="Buscar proveedor"
          >
            🔍
          </button>
          <button 
            onClick={() => navigate('/')} 
            className="btn btn-back-header"
          >
            🔙 Volver al Menú
          </button>
        </div>
      </header>

      <div className="page-content">
        <ProveedorForm 
          proveedorSeleccionado={proveedorSeleccionado}
          onLimpiar={handleLimpiarFormulario}
          onGuardado={handleProveedorGuardado}
          triggerAlta={triggerAlta}
        />
      </div>

      {/* Modal de Búsqueda */}
      <ProveedorSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelect={handleSelectProveedor}
      />
    </div>
  );
}
