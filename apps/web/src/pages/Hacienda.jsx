import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HaciendaForm from '../components/catalogos/HaciendaForm';
import HaciendaSearchModal from '../components/catalogos/HaciendaSearchModal';
import '../styles/catalogos/hacienda.css';

export default function Hacienda() {
  const navigate = useNavigate();
  const [haciendaSeleccionada, setHaciendaSeleccionada] = useState(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [triggerAlta, setTriggerAlta] = useState(0);
  const [triggerLimpiar, setTriggerLimpiar] = useState(0);

  const handleAlta = () => {
    setHaciendaSeleccionada(null);
    setTriggerAlta(prev => prev + 1);
  };

  const handleLimpiar = () => {
    setHaciendaSeleccionada(null);
    setTriggerLimpiar(prev => prev + 1);
  };

  const handleSelectHacienda = (hacienda) => {
    setHaciendaSeleccionada(hacienda);
    setShowSearchModal(false);
  };

  const handleGuardado = () => {
    setHaciendaSeleccionada(null);
  };

  return (
    <div className="hacienda-page">
      <div className="page-header">
        <h1>Claves de Hacienda</h1>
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
        <HaciendaForm
          haciendaSeleccionada={haciendaSeleccionada}
          onGuardado={handleGuardado}
          onLimpiar={handleLimpiar}
          triggerAlta={triggerAlta}
          triggerLimpiar={triggerLimpiar}
        />
      </div>

      <HaciendaSearchModal
        isOpen={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        onSelect={handleSelectHacienda}
      />
    </div>
  );
}
