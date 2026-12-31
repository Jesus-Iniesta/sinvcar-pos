/**
 * Estructura de Menú Jerárquico del Sistema SINVCAR
 * Organización por módulos y submódulos
 */

export const menuStructure = [
  {
    id: 'inventarios',
    title: 'Inventarios',
    icon: '📦',
    submenu: [
      {
        id: 'articulos',
        title: 'Artículos',
        icon: '📝',
        route: '/articulos',
        permiso: null, // TODO: Asignar código de tarea correspondiente
      },
      {
        id: 'precios-escala',
        title: 'Precios por escala',
        icon: '💰',
        route: '/precios-escala',
        permiso: null,
      },
      {
        id: 'inventario-fisico',
        title: 'Inventario físico',
        icon: '📊',
        route: '/inventario-fisico',
        permiso: null,
      },
    ],
  },
  {
    id: 'compras',
    title: 'Compras',
    icon: '🛒',
    submenu: [
      {
        id: 'compras',
        title: 'Compras',
        icon: '🛒',
        route: '/compras',
        permiso: null,
      },
      {
        id: 'cotizaciones',
        title: 'Cotizaciones',
        icon: '📋',
        route: '/cotizaciones',
        permiso: null,
      },
      {
        id: 'transferencias',
        title: 'Transferencias',
        icon: '🔄',
        route: '/transferencias',
        permiso: null,
      },
    ],
  },
  {
    id: 'ventas',
    title: 'Ventas',
    icon: '💳',
    submenu: [
      {
        id: 'ventas',
        title: 'Ventas',
        icon: '💳',
        route: '/ventas',
        permiso: null,
      },
      {
        id: 'devoluciones',
        title: 'Devoluciones',
        icon: '↩️',
        route: '/devoluciones',
        permiso: null,
      },
      {
        id: 'divisas',
        title: 'Divisas',
        icon: '💱',
        route: '/divisas',
        permiso: null,
      },
      {
        id: 'factura-electronica',
        title: 'Factura Electrónica',
        icon: '🧾',
        route: '/factura',
        permiso: '015',
      },
      {
        id: 'estadistica-ventas',
        title: 'Estadística de Ventas',
        icon: '📊',
        route: '/estadistica-ventas',
        permiso: null,
      },
    ],
  },
  {
    id: 'corte-caja',
    title: 'Corte de caja',
    icon: '💰',
    route: '/corte-caja',
    permiso: null,
  },
  {
    id: 'manufactura',
    title: 'Procesos de manufactura',
    icon: '🏭',
    route: '/manufactura',
    permiso: null,
  },
  {
    id: 'flujo-efectivo',
    title: 'Flujo de Efectivo',
    icon: '💵',
    submenu: [
      {
        id: 'pago-compras',
        title: 'Pago de Compras',
        icon: '💰',
        route: '/pago-compras',
        permiso: null,
      },
      {
        id: 'retiro-efectivo',
        title: 'Retiro de efectivo',
        icon: '🏧',
        route: '/retiro-efectivo',
        permiso: null,
      },
      {
        id: 'gastos-caja',
        title: 'Gastos de Caja',
        icon: '💸',
        route: '/gastos-caja',
        permiso: null,
      },
      {
        id: 'prestamos',
        title: 'Prestamos',
        icon: '🤝',
        route: '/prestamos',
        permiso: null,
      },
      {
        id: 'acreedores',
        title: 'Acreedores',
        icon: '📑',
        route: '/acreedores',
        permiso: null,
      },
    ],
  },
  {
    id: 'catalogos',
    title: 'Catálogos',
    icon: '📚',
    submenu: [
      {
        id: 'proveedores',
        title: 'Proveedores',
        icon: '🏢',
        route: '/proveedores',
        permiso: null,
      },
      {
        id: 'clientes',
        title: 'Clientes',
        icon: '👥',
        route: '/clientes',
        permiso: null,
      },
      {
        id: 'gastos',
        title: 'Gastos',
        icon: '💸',
        route: '/gastos',
        permiso: null,
      },
      {
        id: 'conceptos-gastos',
        title: 'Conceptos de gastos',
        icon: '📋',
        route: '/conceptos-gastos',
        permiso: null,
      },
      {
        id: 'procesos',
        title: 'Procesos',
        icon: '⚙️',
        route: '/procesos',
        permiso: null,
      },
      {
        id: 'hacienda',
        title: 'Hacienda',
        icon: '🏛️',
        route: '/hacienda',
        permiso: null,
      },
      {
        id: 'empleados',
        title: 'Empleados',
        icon: '👨‍💼',
        route: '/empleados',
        permiso: null,
      },
    ],
  },
  {
    id: 'prenotas',
    title: 'Prenotas',
    icon: '📝',
    route: '/prenotas',
    permiso: null,
  },
  {
    id: 'administracion',
    title: 'Administración',
    icon: '🏢',
    submenu: [
      {
        id: 'depuracion-proveedores',
        title: 'Depuracion de Proveedores',
        icon: '🧹',
        route: '/depuracion-proveedores',
        permiso: null,
      },
      {
        id: 'gastos-administrativos',
        title: 'Gastos Administrativos',
        icon: '💼',
        route: '/gastos-administrativos',
        permiso: null,
      },
    ],
  },
  {
    id: 'monitoreo',
    title: 'Monitoreo',
    icon: '📡',
    submenu: [
      {
        id: 'monitoreo-idocs',
        title: 'Flujo de IDocs',
        icon: '⇄',
        route: '/monitoreo',
        permiso: null,
      },
    ],
  },
  {
    id: 'usuarios',
    title: 'Usuarios',
    icon: '👥',
    submenu: [
      {
        id: 'usuarios',
        title: 'Usuarios',
        icon: '👤',
        route: '/usuarios',
        permiso: '009', // Gestión de Usuarios
      },
      {
        id: 'niveles',
        title: 'Niveles',
        icon: '🎯',
        route: '/niveles',
        permiso: '011', // Gestión de Niveles
        requiresNotPermiso: '009', // Solo si NO tiene permiso de usuarios
      },
      {
        id: 'tareas',
        title: 'Tareas',
        icon: '📄',
        route: '/tareas',
        permiso: '010', // Gestión de Tareas
        requiresNotPermiso: '009', // Solo si NO tiene permiso de usuarios
      },
    ],
  },
];

/**
 * Obtener items del menú filtrados por permisos del usuario
 * @param {Function} hasPermiso - Función que verifica si el usuario tiene un permiso
 * @returns {Array} Menú filtrado
 */
export const getFilteredMenu = (hasPermiso) => {
  return menuStructure
    .map((item) => {
      // Si tiene submenú, filtrar items del submenú
      if (item.submenu) {
        const filteredSubmenu = item.submenu.filter((subitem) => {
          // Verificar si tiene el permiso requerido
          const tienePermiso = !subitem.permiso || hasPermiso(subitem.permiso);
          
          // Verificar condición de NOT permiso (requiresNotPermiso)
          const cumpleNotPermiso = !subitem.requiresNotPermiso || !hasPermiso(subitem.requiresNotPermiso);
          
          return tienePermiso && cumpleNotPermiso;
        });

        // Si no hay items en el submenú después de filtrar, no mostrar el menú principal
        if (filteredSubmenu.length === 0) return null;

        return {
          ...item,
          submenu: filteredSubmenu,
        };
      }

      // Si es un item simple, verificar permiso
      if (item.permiso && !hasPermiso(item.permiso)) {
        return null;
      }

      return item;
    })
    .filter(Boolean); // Eliminar nulls
};
