import { useAuthStore } from "../store/authStore";
import { useNavigate } from "react-router-dom";
import "../styles/inventarios/menu-inventario.css";

export default function Inventario() {
  const navigate = useNavigate();
  
  return (
    <div className="inventario-container">
      <header className="inventario-header">
        <button 
          onClick={() => navigate('/dashboard')} 
          className="btn-back"
        >
          ← Volver al Dashboard
        </button>
        <h1>📦 Menú de Inventario</h1>
        <p className="header-subtitle">Selecciona una opción para gestionar el inventario</p>
      </header>
      
      <div className="inventario-cards">
        <div 
          className="inventario-card"
          onClick={() => navigate('/articulos')}
        >
          <div className="card-icon">📝</div>
          <h2>Alta de Artículos</h2>
          <p>Registra y gestiona nuevos artículos en el sistema</p>
          <span className="card-arrow">→</span>
        </div>
        
        <div 
          className="inventario-card"
          onClick={() => navigate('/precios-escala')}
        >
          <div className="card-icon">💰</div>
          <h2>Precios por Escala</h2>
          <p>Configura precios según cantidad o volumen</p>
          <span className="card-arrow">→</span>
        </div>
      </div>
    </div>
  );
}
