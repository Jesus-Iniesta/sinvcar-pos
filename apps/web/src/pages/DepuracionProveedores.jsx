import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { administracionAPI, proveedoresAPI } from '../api';
import '../styles/administracion/depuracion-proveedores.css';

const extractPayload = (response) => response?.data ?? response;

const extractList = (response) => {
  const payload = extractPayload(response);
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const ProveedorCompacto = ({ proveedor }) => {
  if (!proveedor) {
    return (
      <div className="depuracion-card vacio">
        <p>No hay proveedor seleccionado.</p>
      </div>
    );
  }

  return (
    <div className="depuracion-card">
      <div className="depuracion-grid">
        <span><strong>Clave:</strong> {proveedor.cprclave || '-'}</span>
        <span><strong>Nombre:</strong> {proveedor.cprnombre || '-'}</span>
        <span><strong>RFC:</strong> {proveedor.cprrfc || '-'}</span>
        <span><strong>Tel:</strong> {proveedor.cprtelefo || '-'}</span>
        <span><strong>Email:</strong> {proveedor.cpremail || '-'}</span>
        <span><strong>Dirección:</strong> {proveedor.cprdirecc || '-'}</span>
        <span><strong>Banco:</strong> {proveedor.cprbanco || '-'}</span>
        <span><strong>Cuenta:</strong> {proveedor.cprcuenta || '-'}</span>
        <span><strong>Clabe:</strong> {proveedor.cprclabe || '-'}</span>
        <span><strong>Obs:</strong> {proveedor.cprobserv || '-'}</span>
      </div>
    </div>
  );
};

export default function DepuracionProveedores() {
  const navigate = useNavigate();

  const [busquedaUno, setBusquedaUno] = useState('');
  const [busquedaDos, setBusquedaDos] = useState('');
  const [opcionesUno, setOpcionesUno] = useState([]);
  const [opcionesDos, setOpcionesDos] = useState([]);
  const [seleccionUno, setSeleccionUno] = useState(null);
  const [seleccionDos, setSeleccionDos] = useState(null);
  const [loadingUno, setLoadingUno] = useState(false);
  const [loadingDos, setLoadingDos] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const buscarProveedores = async (term, setter, setLoading, excludedClave = null) => {
    if (!term.trim()) {
      setter([]);
      return;
    }

    setLoading(true);
    try {
      const response = await proveedoresAPI.getAll({ search: term.trim() });
      const lista = extractList(response);
      const filtrada = excludedClave
        ? lista.filter((item) => item.cprclave !== excludedClave)
        : lista;
      setter(filtrada.slice(0, 12));
    } catch (err) {
      console.error('Error al buscar proveedores:', err);
      setter([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      buscarProveedores(busquedaUno, setOpcionesUno, setLoadingUno);
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [busquedaUno]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      buscarProveedores(busquedaDos, setOpcionesDos, setLoadingDos, seleccionUno?.cprclave || null);
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [busquedaDos, seleccionUno]);

  useEffect(() => {
    if (!seleccionUno?.cprclave) return;

    setOpcionesDos((prev) => prev.filter((item) => item.cprclave !== seleccionUno.cprclave));

    if (seleccionDos?.cprclave === seleccionUno.cprclave) {
      setSeleccionDos(null);
      setBusquedaDos('');
      setMensaje('');
      setError('El proveedor del segundo buscador no puede ser el mismo del primero.');
    }
  }, [seleccionUno, seleccionDos]);

  const cargarProveedorCompleto = async (clave) => {
    const response = await proveedoresAPI.getById(clave);
    return extractPayload(response);
  };

  const seleccionarProveedorUno = async (proveedor) => {
    setError('');
    setMensaje('');
    setBusquedaUno(proveedor.cprclave);
    setOpcionesUno([]);
    try {
      const completo = await cargarProveedorCompleto(proveedor.cprclave);
      setSeleccionUno(completo);
    } catch (err) {
      console.error('Error al obtener proveedor 1:', err);
      setError('No se pudo cargar el proveedor seleccionado.');
    }
  };

  const seleccionarProveedorDos = async (proveedor) => {
    setError('');
    setMensaje('');
    setBusquedaDos(proveedor.cprclave);
    setOpcionesDos([]);
    try {
      const completo = await cargarProveedorCompleto(proveedor.cprclave);
      setSeleccionDos(completo);
    } catch (err) {
      console.error('Error al obtener proveedor 2:', err);
      setError('No se pudo cargar el proveedor seleccionado.');
    }
  };

  const depurar = async () => {
    setError('');
    setMensaje('');

    if (!seleccionUno || !seleccionDos) {
      setError('Debes seleccionar ambos proveedores.');
      return;
    }

    if (seleccionUno.cprclave === seleccionDos.cprclave) {
      setError('Debes seleccionar proveedores distintos.');
      return;
    }

    const confirmar = window.confirm(
      `Se cambiarán las compras del proveedor ${seleccionDos.cprclave} al proveedor ${seleccionUno.cprclave}. ¿Deseas continuar?`
    );

    if (!confirmar) return;

    setProcesando(true);
    try {
      const response = await administracionAPI.depurarProveedores({
        proveedor_destino: seleccionUno.cprclave,
        proveedor_reemplazo: seleccionDos.cprclave,
      });
      const payload = extractPayload(response);
      setMensaje(`Depuración completada. Compras actualizadas: ${payload.compras_actualizadas || 0}`);
    } catch (err) {
      const apiError = err?.response?.data?.error;
      setError(apiError || 'Ocurrió un error al depurar proveedores.');
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="depuracion-page proveedores-page">
      <header className="page-header">
        <div className="header-content">
          <h1>🧹 Depuracion de Proveedores</h1>
        </div>

        <div className="header-actions">
          <button className="btn btn-limpiar" onClick={() => navigate('/')}>
            🚪 Salida
          </button>
          <button className="btn btn-alta" onClick={depurar} disabled={procesando}>
            {procesando ? '⏳ Procesando...' : '✅ Depurar'}
          </button>
        </div>
      </header>

      <div className="page-content depuracion-content">
        {error && <div className="error-message">⚠️ {error}</div>}
        {mensaje && <div className="success-message">✅ {mensaje}</div>}

        <div className="depuracion-searches">
          <div className="search-block">
            <label>Este proveedor</label>
            <input
              type="text"
              value={busquedaUno}
              onChange={(event) => setBusquedaUno(event.target.value)}
              onBlur={() => setTimeout(() => setOpcionesUno([]), 120)}
              placeholder="Buscar por clave, nombre o RFC"
            />
            {loadingUno && <small>Buscando...</small>}
            {opcionesUno.length > 0 && (
              <ul className="search-results-list">
                {opcionesUno.map((item) => (
                  <li key={`uno-${item.cprclave}`} onMouseDown={() => seleccionarProveedorUno(item)}>
                    {item.cprclave} - {item.cprnombre}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="search-block">
            <label>En lugar de este proveedor</label>
            <input
              type="text"
              value={busquedaDos}
              onChange={(event) => setBusquedaDos(event.target.value)}
              onBlur={() => setTimeout(() => setOpcionesDos([]), 120)}
              placeholder="Buscar por clave, nombre o RFC"
            />
            {loadingDos && <small>Buscando...</small>}
            {opcionesDos.length > 0 && (
              <ul className="search-results-list">
                {opcionesDos.map((item) => (
                  <li key={`dos-${item.cprclave}`} onMouseDown={() => seleccionarProveedorDos(item)}>
                    {item.cprclave} - {item.cprnombre}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="depuracion-cards">
          <ProveedorCompacto proveedor={seleccionUno} />
          <ProveedorCompacto proveedor={seleccionDos} />
        </div>
      </div>
    </div>
  );
}
