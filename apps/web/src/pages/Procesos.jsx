import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProcesoForm from '../components/catalogos/ProcesoForm';
import ProcesoSearchModal from '../components/catalogos/ProcesoSearchModal';
import '../styles/catalogos/procesos.css';

export default function Procesos() {
  const navigate = useNavigate();
  const [procesoSeleccionado, setProcesoSeleccionado] = useState(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [triggerAlta, setTriggerAlta] = useState(0);
  const [triggerLimpiar, setTriggerLimpiar] = useState(0);

  const handleAlta = () => {
    setTriggerAlta(prev => prev + 1);
  };

  const handleLimpiar = () => {
    setProcesoSeleccionado(null);
    setTriggerLimpiar(prev => prev + 1);
  };

  const handleBuscar = () => {
    setShowSearchModal(true);
  };

  const handleSelectProceso = (proceso) => {
    setProcesoSeleccionado(proceso);
    setShowSearchModal(false);
  };

  const handleGuardado = () => {
    setProcesoSeleccionado(null);
  };

  const handleRegresar = () => {
    navigate('/');
  };

  return (
    <div className="procesos-container">
      <div className="procesos-header">
        <h1>⚙️ Procesos de Negocio</h1>
        <div className="procesos-actions">
          <button className="btn btn-success" onClick={handleAlta}>
            ➕ Alta
          </button>
          <button className="btn btn-secondary" onClick={handleLimpiar}>
            🔄 Limpiar
          </button>
          <button className="btn btn-primary" onClick={handleBuscar}>
            🔍 Buscar
          </button>
          <button className="btn btn-outline" onClick={handleRegresar}>
            ↩️ Regresar
          </button>
        </div>
      </div>

      <div className="procesos-content">
        <ProcesoForm
          procesoSeleccionado={procesoSeleccionado}
          onGuardado={handleGuardado}
          onLimpiar={handleLimpiar}
          triggerAlta={triggerAlta}
          triggerLimpiar={triggerLimpiar}
        />
      </div>

      <ProcesoSearchModal
        isOpen={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        onSelect={handleSelectProceso}
      />
    </div>
  );
}
