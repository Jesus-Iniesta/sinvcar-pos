import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';
import { usuariosAPI } from '../api';
import { usePermisos } from '../hooks/usePermisos';
import MainMenu from '../components/MainMenu';
import { menuStructure, getFilteredMenu } from '../utils/menuStructure';
import '../styles/Dashboard.css';

export default function Dashboard() {
  const { user, logout } = useAuthStore();
  const { hasPermiso } = usePermisos();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      const response = await usuariosAPI.getMe();
      setUserData(response.data);
    } catch (err) {
      console.error('Error al cargar datos del usuario:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Obtener menú filtrado por permisos
  const filteredMenu = getFilteredMenu(hasPermiso);

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>LA TAPATIA Central de Abastos Toluca</h1>
        <div className="user-info">
          {loading ? (
            <span>Cargando...</span>
          ) : (
            <div className="user-details">
              <div className="user-avatar">
                {userData?.usunombr?.charAt(0)?.toUpperCase() || user?.username?.charAt(0)?.toUpperCase() || '?'}
              </div>
              <div className="user-text">
                <span className="user-name">
                  {userData?.usunombr || user?.username || 'Usuario'}
                </span>
                <span className="user-level">
                  {userData?.nivel_nombre || 'Sin nivel'}
                </span>
              </div>
            </div>
          )}
          <div className="user-actions">
            <button onClick={() => navigate('/perfil')} className="btn-perfil" title="Mi Perfil">
              👤
            </button>
            <button onClick={handleLogout} className="btn-logout">Cerrar Sesión</button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        
        {/* Menú Jerárquico */}
        <MainMenu menuItems={filteredMenu} />

        {/* Estadísticas */}
        <div className="stats-section">
          <h2>Estadísticas</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Artículos</h3>
              <p className="stat-value">-</p>
              <p className="stat-label">En inventario</p>
            </div>
            
            <div className="stat-card">
              <h3>Proveedores</h3>
              <p className="stat-value">-</p>
              <p className="stat-label">Activos</p>
            </div>
            
            <div className="stat-card">
              <h3>Compras</h3>
              <p className="stat-value">-</p>
              <p className="stat-label">Este mes</p>
            </div>
            
            <div className="stat-card">
              <h3>Usuarios</h3>
              <p className="stat-value">-</p>
              <p className="stat-label">Registrados</p>
            </div>
          </div>
        </div>

        <div className="recent-activity">
          <h2>Actividad Reciente</h2>
          <p>No hay actividad reciente</p>
        </div>
      </main>
    </div>
  );
}
