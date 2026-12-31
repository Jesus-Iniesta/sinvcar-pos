import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import '../styles/PlaceholderPage.css';

/**
 * Componente genérico para páginas en desarrollo
 */
export default function PlaceholderPage({ 
  title, 
  icon, 
  description, 
  features = [] 
}) {
  const navigate = useNavigate();

  return (
    <div className="placeholder-page">
      <div className="placeholder-content">
        <button onClick={() => navigate('/dashboard')} className="btn-back">
          ← Volver al Dashboard
        </button>
        
        <div className="placeholder-icon">{icon}</div>
        <h1>{title}</h1>
        <p className="placeholder-description">{description}</p>
        
        {features.length > 0 && (
          <div className="placeholder-info">
            <p>Este módulo permitirá:</p>
            <ul>
              {features.map((feature, index) => (
                <li key={index}>{feature}</li>
              ))}
            </ul>
          </div>
        )}
        
        <div className="placeholder-status">
          <span className="status-badge">🚧 En Desarrollo</span>
        </div>
      </div>
    </div>
  );
}

PlaceholderPage.propTypes = {
  title: PropTypes.string.isRequired,
  icon: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  features: PropTypes.arrayOf(PropTypes.string),
};
