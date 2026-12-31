import { useState, useEffect } from 'react';
import { usuariosAPI, nivelesAPI } from '../../api';
import { usePermisos } from '../../hooks/usePermisos';
import '../../styles/usuarios/UsuariosList.css';

export default function UsuariosList({ onEdit, onAssignTasks, onChangePassword }) {
  const [usuarios, setUsuarios] = useState([]);
  const [niveles, setNiveles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    nivel: '',
    activos: 'all'
  });
  const { hasPermiso } = usePermisos();

  useEffect(() => {
    fetchData();
  }, [filters]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [usuariosRes, nivelesRes] = await Promise.all([
        filters.activos === 'active' 
          ? usuariosAPI.getActivos() 
          : usuariosAPI.getAll({ 
              search: filters.search,
              codnive: filters.nivel 
            }),
        nivelesAPI.getAll()
      ]);
      
      // Manejar diferentes formatos de respuesta (array directo o dentro de data)
      const usuariosData = Array.isArray(usuariosRes.data) ? usuariosRes.data : (usuariosRes.data?.results || []);
      const nivelesData = Array.isArray(nivelesRes.data) ? nivelesRes.data : (nivelesRes.data?.results || []);
      
      console.log('Usuarios:', usuariosData);
      console.log('Niveles:', nivelesData);
      
      setUsuarios(usuariosData);
      setNiveles(nivelesData);
      setError(null);
    } catch (err) {
      console.error('Error al cargar datos:', err);
      setError('Error al cargar usuarios: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const toggleActivo = async (usuario) => {
    try {
      await usuariosAPI.update(usuario.usuclave, {
        usuactiv: !usuario.usuactiv
      });
      fetchData();
    } catch (err) {
      alert('Error al cambiar estado: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Está seguro de eliminar este usuario?')) return;
    
    try {
      await usuariosAPI.delete(id);
      fetchData();
    } catch (err) {
      alert('Error al eliminar: ' + (err.response?.data?.detail || err.message));
    }
  };

  if (loading) return <div className="loading">Cargando usuarios...</div>;
  if (error) return <div className="error-message">{error}</div>;

  return (
    <div className="usuarios-list">
      <div className="filters">
        <input
          type="text"
          placeholder="Buscar por nombre o usuario..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          className="search-input"
        />
        
        <select
          value={filters.nivel}
          onChange={(e) => setFilters({ ...filters, nivel: e.target.value })}
          className="filter-select"
        >
          <option value="">Todos los niveles</option>
          {Array.isArray(niveles) && niveles.map(nivel => (
            <option key={nivel.nvlclave} value={nivel.nvlclave}>
              {nivel.nvldescr}
            </option>
          ))}
        </select>

        <select
          value={filters.activos}
          onChange={(e) => setFilters({ ...filters, activos: e.target.value })}
          className="filter-select"
        >
          <option value="all">Todos</option>
          <option value="active">Solo activos</option>
        </select>
      </div>

      <div className="table-container">
        <table className="usuarios-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Usuario</th>
              <th>Nombre</th>
              <th>Nivel</th>
              <th>Almacén</th>
              <th>Email</th>
              <th>Teléfono</th>
              <th>Estado</th>
              <th>Última Actividad</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {Array.isArray(usuarios) && usuarios.map(usuario => (
              <tr key={usuario.usuclave} className={!usuario.usuactiv ? 'inactive' : ''}>
                <td>{usuario.usuclave}</td>
                <td>{usuario.usuusuar}</td>
                <td>{usuario.usunombr} {usuario.usuapell}</td>
                <td>{usuario.nivel_nombre}</td>
                <td>{usuario.usualmac || 'A'}</td>
                <td>{usuario.usuemail}</td>
                <td>{usuario.usutelef}</td>
                <td>
                  <span className={`status-badge ${usuario.usuactiv ? 'active' : 'inactive'}`}>
                    {usuario.usuactiv ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td>{usuario.usuultac ? new Date(usuario.usuultac).toLocaleString() : 'Nunca'}</td>
                <td className="actions">
                  <button
                    onClick={() => onEdit(usuario)}
                    className="btn-edit"
                    title="Editar usuario"
                  >
                    ✏️
                  </button>
                  {hasPermiso('010') && (
                    <button
                      onClick={() => onAssignTasks(usuario)}
                      className="btn-tasks"
                      title="Asignar tareas"
                    >
                      📋
                    </button>
                  )}
                  <button
                    onClick={() => onChangePassword(usuario)}
                    className="btn-password"
                    title="Cambiar contraseña"
                  >
                    🔑
                  </button>
                  <button
                    onClick={() => toggleActivo(usuario)}
                    className={`btn-toggle ${usuario.usuactiv ? 'active' : 'inactive'}`}
                    title={usuario.usuactiv ? 'Desactivar' : 'Activar'}
                  >
                    {usuario.usuactiv ? '🔓' : '🔒'}
                  </button>
                  <button
                    onClick={() => handleDelete(usuario.usuclave)}
                    className="btn-delete"
                    title="Eliminar usuario"
                  >
                    🗑️
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {usuarios.length === 0 && (
        <div className="no-data">No se encontraron usuarios</div>
      )}
    </div>
  );
}
