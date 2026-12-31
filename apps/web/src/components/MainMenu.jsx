import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/MainMenu.css';

/**
 * Componente de Menú Jerárquico
 * Soporta menús con submenús expandibles/colapsables
 */
export default function MainMenu({ menuItems, onNavigate }) {
  const navigate = useNavigate();
  const [expandedMenus, setExpandedMenus] = useState(new Set());

  const toggleMenu = (menuId) => {
    setExpandedMenus((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(menuId)) {
        newSet.delete(menuId);
      } else {
        newSet.add(menuId);
      }
      return newSet;
    });
  };

  const handleNavigation = (route) => {
    navigate(route);
    if (onNavigate) {
      onNavigate();
    }
  };

  const renderMenuItem = (item) => {
    const hasSubmenu = item.submenu && item.submenu.length > 0;
    const isExpanded = expandedMenus.has(item.id);

    return (
      <div key={item.id} className="menu-item-container">
        {/* Item principal */}
        <div
          className={`menu-item ${hasSubmenu ? 'has-submenu' : ''} ${isExpanded ? 'expanded' : ''}`}
          onClick={() => {
            if (hasSubmenu) {
              toggleMenu(item.id);
            } else if (item.route) {
              handleNavigation(item.route);
            }
          }}
        >
          <div className="menu-item-content">
            <span className="menu-icon">{item.icon}</span>
            <span className="menu-title">{item.title}</span>
          </div>
          {hasSubmenu && (
            <span className="menu-arrow">
              {isExpanded ? '▼' : '▶'}
            </span>
          )}
        </div>

        {/* Submenú */}
        {hasSubmenu && isExpanded && (
          <div className="submenu">
            {item.submenu.map((subitem) => (
              <div
                key={subitem.id}
                className="submenu-item"
                onClick={() => handleNavigation(subitem.route)}
              >
                <span className="submenu-icon">{subitem.icon}</span>
                <span className="submenu-title">{subitem.title}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="main-menu">
      {menuItems.map((item) => renderMenuItem(item))}
    </div>
  );
}
