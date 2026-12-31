import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ClienteForm from '../components/catalogos/ClienteForm';
import ClienteSearchModal from '../components/catalogos/ClienteSearchModal';
import '../styles/catalogos/clientes.css';

/**
 * Componente para gestionar clientes
 */
export default function Clientes() {
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [triggerAlta, setTriggerAlta] = useState(0);
  const navigate = useNavigate();

  const handleSelectCliente = (cliente) => {
    setClienteSeleccionado(cliente);
    setIsSearchModalOpen(false);
  };

  const handleLimpiarFormulario = () => {
    setClienteSeleccionado(null);
  };

  const handleAlta = () => {
    setClienteSeleccionado(null);
    setTriggerAlta(prev => prev + 1);
  };

  const handleClienteGuardado = () => {
    console.log('Cliente guardado exitosamente');
  };

  return (
    <div className="clientes-page">
      <header className="page-header">
        <div className="header-content">
          <h1>👥 Clientes</h1>
        </div>
        
        <div className="header-actions">
          <button
            className="btn btn-alta"
            onClick={handleAlta}
            title="Nuevo cliente"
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
            title="Buscar cliente"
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
        <ClienteForm 
          clienteSeleccionado={clienteSeleccionado}
          onLimpiar={handleLimpiarFormulario}
          onGuardado={handleClienteGuardado}
          triggerAlta={triggerAlta}
        />
      </div>

      {/* Modal de Búsqueda */}
      <ClienteSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelect={handleSelectCliente}
      />
    </div>
  );
}
