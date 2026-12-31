import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EmpleadoForm from '../components/catalogos/EmpleadoForm';
import EmpleadoSearchModal from '../components/catalogos/EmpleadoSearchModal';
import '../styles/catalogos/empleados.css';

export default function Empleados() {
  const navigate = useNavigate();
  const [empleadoSeleccionado, setEmpleadoSeleccionado] = useState(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [triggerAlta, setTriggerAlta] = useState(0);
  const [triggerLimpiar, setTriggerLimpiar] = useState(0);

  const handleAlta = () => {
    setEmpleadoSeleccionado(null);
    setTriggerAlta(prev => prev + 1);
  };

  const handleLimpiar = () => {
    setEmpleadoSeleccionado(null);
    setTriggerLimpiar(prev => prev + 1);
  };

  const handleSelectEmpleado = (empleado) => {
    setEmpleadoSeleccionado(empleado);
    setShowSearchModal(false);
  };

  const handleGuardado = () => {
    setEmpleadoSeleccionado(null);
  };

  return (
    <div className="empleados-page">
      <div className="page-header">
        <h1>Empleados</h1>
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
        <EmpleadoForm
          empleadoSeleccionado={empleadoSeleccionado}
          onGuardado={handleGuardado}
          onLimpiar={handleLimpiar}
          triggerAlta={triggerAlta}
          triggerLimpiar={triggerLimpiar}
        />
      </div>

      {showSearchModal && (
        <EmpleadoSearchModal
          onClose={() => setShowSearchModal(false)}
          onSelect={handleSelectEmpleado}
        />
      )}
    </div>
  );
}
