import { useState, useEffect } from 'react';
import { nivelesAPI, usuariosAPI } from '../../api';
import '../../styles/niveles/NivelesList.css';

export default function NivelesList({ onEdit }) {
  const [niveles, setNiveles] = useState([]);
  const [nivelesConUsuarios, setNivelesConUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedNivel, setExpandedNivel] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [nivelesRes, usuariosRes] = await Promise.all([
        nivelesAPI.getAll(),
        usuariosAPI.getAll()
      ]);

      const nivelesData = Array.isArray(nivelesRes.data) ? nivelesRes.data : (nivelesRes.data?.results || []);
      const usuariosData = Array.isArray(usuariosRes.data) ? usuariosRes.data : (usuariosRes.data?.results || []);

      console.log('Niveles:', nivelesData);
      console.log('Usuarios:', usuariosData);

      // Agrupar usuarios por nivel
      const nivelesConConteo = nivelesData.map(nivel => {
        const usuariosDelNivel = usuariosData.filter(u => u.codnive === nivel.nvlclave);
        return {
          ...nivel,
          cantidadUsuarios: usuariosDelNivel.length,
          usuarios: usuariosDelNivel
        };
      });

      setNiveles(nivelesData);
      setNivelesConUsuarios(nivelesConConteo);
    } catch (err) {
      console.error('Error al cargar niveles:', err);
      setError('Error al cargar los niveles');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (nvlclave) => {
    // Verificar si hay usuarios con este nivel
    const nivel = nivelesConUsuarios.find(n => n.nvlclave === nvlclave);
    if (nivel && nivel.cantidadUsuarios > 0) {
      alert(`No se puede eliminar el nivel "${nivel.nvldescr}" porque tiene ${nivel.cantidadUsuarios} usuario(s) asignado(s).`);
      return;
    }

    if (!confirm('¿Estás seguro de eliminar este nivel?')) return;

    try {
      await nivelesAPI.delete(nvlclave);
      alert('Nivel eliminado correctamente');
      fetchData();
    } catch (err) {
      console.error('Error al eliminar nivel:', err);
      alert('Error al eliminar el nivel: ' + (err.response?.data?.detail || err.message));
    }
  };

  const toggleExpand = (nvlclave) => {
    setExpandedNivel(expandedNivel === nvlclave ? null : nvlclave);
  };

  if (loading) {
    return (
      <div className="niveles-list">
        <div className="loading">Cargando niveles...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="niveles-list">
        <div className="error">{error}</div>
      </div>
    );
  }

  return (
    <div className="niveles-list">
      <div className="list-header">
        <h2>Niveles Registrados</h2>
        <p className="list-subtitle">
          Total de niveles: <strong>{nivelesConUsuarios.length}</strong>
        </p>
      </div>

      {nivelesConUsuarios.length === 0 ? (
        <div className="empty-state">
          <p>📋 No hay niveles registrados</p>
          <p className="empty-subtitle">Crea tu primer nivel para comenzar</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="niveles-table">
            <thead>
              <tr>
                <th className="col-codigo">Código</th>
                <th className="col-descripcion">Descripción</th>
                <th className="col-usuarios">Usuarios</th>
                <th className="col-acciones">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {nivelesConUsuarios.map((nivel) => (
                <>
                  <tr key={nivel.nvlclave} className="nivel-row">
                    <td className="col-codigo">
                      <span className="codigo-badge">{nivel.nvlclave}</span>
                    </td>
                    <td className="col-descripcion">
                      <strong>{nivel.nvldescr}</strong>
                    </td>
                    <td className="col-usuarios">
                      <div className="usuarios-info">
                        <span className="usuarios-count">
                          {nivel.cantidadUsuarios} {nivel.cantidadUsuarios === 1 ? 'usuario' : 'usuarios'}
                        </span>
                        {nivel.cantidadUsuarios > 0 && (
                          <button 
                            onClick={() => toggleExpand(nivel.nvlclave)}
                            className="btn-toggle-usuarios"
                            title={expandedNivel === nivel.nvlclave ? 'Ocultar usuarios' : 'Ver usuarios'}
                          >
                            {expandedNivel === nivel.nvlclave ? '▼' : '▶'}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="col-acciones">
                      <div className="acciones-group">
                        <button
                          onClick={() => onEdit(nivel)}
                          className="btn-action btn-edit"
                          title="Editar nivel"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(nivel.nvlclave)}
                          className="btn-action btn-delete"
                          title={nivel.cantidadUsuarios > 0 ? 'No se puede eliminar (tiene usuarios)' : 'Eliminar nivel'}
                          disabled={nivel.cantidadUsuarios > 0}
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expandedNivel === nivel.nvlclave && nivel.cantidadUsuarios > 0 && (
                    <tr key={`${nivel.nvlclave}-usuarios`} className="usuarios-expanded-row">
                      <td colSpan="4" className="usuarios-expanded-cell">
                        <div className="usuarios-expanded-content">
                          <h4>Usuarios asignados a "{nivel.nvldescr}"</h4>
                          <div className="usuarios-grid">
                            {nivel.usuarios.map((usuario) => (
                              <div key={usuario.usuclave} className="usuario-card">
                                <div className="usuario-avatar">
                                  {usuario.usunombr?.charAt(0)?.toUpperCase() || '?'}
                                </div>
                                <div className="usuario-details">
                                  <div className="usuario-nombre">
                                    {usuario.usunombr} {usuario.usuapell}
                                  </div>
                                  <div className="usuario-meta">
                                    <span className="usuario-username">@{usuario.usuusuar}</span>
                                    <span className="usuario-separator">•</span>
                                    <span className={`usuario-status ${usuario.usuactiv ? 'active' : 'inactive'}`}>
                                      {usuario.usuactiv ? '🟢 Activo' : '🔴 Inactivo'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
