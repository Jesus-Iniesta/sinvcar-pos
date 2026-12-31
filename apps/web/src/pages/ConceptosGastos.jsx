import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import ConceptoGastoForm from '../components/catalogos/ConceptoGastoForm';
import ConceptoGastoSearchModal from '../components/catalogos/ConceptoGastoSearchModal';
import '../styles/catalogos/gastos.css';

export default function ConceptosGastos() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState(false);
  const [alta, setAlta] = useState(0);
  const [limpiar, setLimpiar] = useState(0);
  const [role, setRole] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/sincronizacion/idocs/confirm-role/')
      .then(({ data }) => setRole(data.role))
      .catch(() => setError('No fue posible determinar el rol del servidor; edición deshabilitada.'));
  }, []);

  const reset = () => {
    setSelected(null);
    setLimpiar(value => value + 1);
  };

  return (
    <div className="gastos-page">
      <div className="page-header">
        <h1>Conceptos de gastos</h1>
        <div className="header-actions">
          <button className="btn btn-primary" disabled={role !== 'CENTRAL'} onClick={() => {
            setSelected(null);
            setAlta(value => value + 1);
          }}>Alta</button>
          <button className="btn btn-outline" onClick={reset}>Limpiar</button>
          <button className="btn btn-secondary" onClick={() => setSearch(true)}>Buscar</button>
          <button className="btn btn-outline" onClick={() => navigate('/dashboard')}>Regresar</button>
        </div>
      </div>
      <div className="page-content">
        {error && <p role="alert">{error}</p>}
        {role === 'TIENDA' && <p>La edición solo está disponible en el servidor central.</p>}
        <ConceptoGastoForm conceptoSeleccionado={selected} onGuardado={reset} onLimpiar={() => setSelected(null)}
          triggerAlta={alta} triggerLimpiar={limpiar} puedeEditar={role === 'CENTRAL'} />
      </div>
      {search && <ConceptoGastoSearchModal onClose={() => setSearch(false)} onSelect={concept => {
        setSelected(concept);
        setSearch(false);
      }} />}
    </div>
  );
}
