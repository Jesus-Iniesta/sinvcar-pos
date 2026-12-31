import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import GastoForm from '../components/catalogos/GastoForm';
import GastoSearchModal from '../components/catalogos/GastoSearchModal';
import '../styles/catalogos/gastos.css';

export default function Gastos() {
  const navigate = useNavigate();
  const [gastoSeleccionado, setGastoSeleccionado] = useState(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [triggerAlta, setTriggerAlta] = useState(0);
  const [triggerLimpiar, setTriggerLimpiar] = useState(0);

  const handleAlta = () => {
    setGastoSeleccionado(null);
    setTriggerAlta(prev => prev + 1);
  };

  const handleLimpiar = () => {
    setGastoSeleccionado(null);
    setTriggerLimpiar(prev => prev + 1);
  };

  const handleSelectGasto = (gasto) => {
    setGastoSeleccionado(gasto);
    setShowSearchModal(false);
  };

  const handleGuardado = () => {
    setGastoSeleccionado(null);
  };

  return (
    <div className="gastos-page">
      <div className="page-header">
        <h1>Catálogo de Gastos</h1>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={handleAlta}>
            ➕ Alta
          </button>
          <button className="btn btn-outline" onClick={handleLimpiar}>
            🧹 Limpiar
          </button>
          <button className="btn btn-secondary" onClick={() => setShowSearchModal(true)}>
            🔍 Buscar
          </button>
          <button className="btn btn-outline" onClick={() => navigate('/')}>
            ← Regresar
          </button>
        </div>
      </div>

      <div className="page-content">
        <GastoForm
          gastoSeleccionado={gastoSeleccionado}
          onGuardado={handleGuardado}
          onLimpiar={handleLimpiar}
          triggerAlta={triggerAlta}
          triggerLimpiar={triggerLimpiar}
        />
      </div>

      {showSearchModal && (
        <GastoSearchModal
          isOpen={showSearchModal}
          onClose={() => setShowSearchModal(false)}
          onSelect={handleSelectGasto}
        />
      )}
    </div>
  );
}
