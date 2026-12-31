/**
 * Configuración de Páginas Placeholder
 * Define el contenido para cada módulo en desarrollo
 */

export const placeholderPages = {
  inventarioFisico: {
    title: 'Inventario Físico',
    icon: '📊',
    description: 'Módulo para gestión de inventario físico',
    features: [
      'Realizar conteos físicos de inventario',
      'Ajustar diferencias entre sistema y conteo',
      'Generar reportes de inventario físico',
      'Historial de movimientos',
    ],
  },
  cotizaciones: {
    title: 'Cotizaciones',
    icon: '📋',
    description: 'Módulo para gestión de cotizaciones de compra',
    features: [
      'Crear y gestionar cotizaciones',
      'Comparar precios de proveedores',
      'Convertir cotizaciones en órdenes de compra',
      'Historial de cotizaciones',
    ],
  },
  transferencias: {
    title: 'Transferencias',
    icon: '🔄',
    description: 'Módulo para transferencias entre almacenes',
    features: [
      'Crear transferencias entre sucursales',
      'Seguimiento de transferencias en tránsito',
      'Confirmación de recepción',
      'Reportes de transferencias',
    ],
  },
  ventas: {
    title: 'Ventas',
    icon: '💳',
    description: 'Módulo para gestión de ventas',
    features: [
      'Registrar ventas y facturación',
      'Gestión de clientes',
      'Control de inventario en tiempo real',
      'Reportes de ventas',
    ],
  },
  devoluciones: {
    title: 'Devoluciones',
    icon: '↩️',
    description: 'Módulo para gestión de devoluciones',
    features: [
      'Procesar devoluciones de clientes',
      'Notas de crédito',
      'Ajustes de inventario',
      'Reportes de devoluciones',
    ],
  },
  divisas: {
    title: 'Divisas',
    icon: '💱',
    description: 'Módulo para gestión de divisas y tipos de cambio',
    features: [
      'Configurar tipos de cambio',
      'Operaciones multi-moneda',
      'Historial de tasas de cambio',
      'Reportes de conversión',
    ],
  },
  facturaElectronica: {
    title: 'Factura Electrónica',
    icon: '🧾',
    description: 'Módulo para gestión de facturación electrónica',
    features: [
      'Emisión de facturas CFDI',
      'Cancelación de facturas',
      'Consulta de folios y estatus SAT',
      'Reimpresión y descarga de XML/PDF',
    ],
  },
  manufactura: {
    title: 'Procesos de Manufactura',
    icon: '🏭',
    description: 'Módulo para gestión de procesos de manufactura',
    features: [
      'Órdenes de producción',
      'Control de materias primas',
      'Seguimiento de procesos',
      'Costos de producción',
    ],
  },
  pagoCompras: {
    title: 'Pago de Compras',
    icon: '💰',
    description: 'Módulo para gestión de pagos a proveedores',
    features: [
      'Registrar pagos a proveedores',
      'Control de cuentas por pagar',
      'Programación de pagos',
      'Reportes de pagos',
    ],
  },
  retiroEfectivo: {
    title: 'Retiro de Efectivo',
    icon: '🏧',
    description: 'Módulo para control de retiros de efectivo',
    features: [
      'Registrar retiros de caja',
      'Control de efectivo disponible',
      'Autorización de retiros',
      'Reportes de movimientos',
    ],
  },
  gastosCaja: {
    title: 'Gastos de Caja',
    icon: '💸',
    description: 'Módulo para gestión de gastos menores',
    features: [
      'Registrar gastos de caja chica',
      'Categorización de gastos',
      'Comprobantes y evidencias',
      'Reportes de gastos',
    ],
  },
  prestamos: {
    title: 'Préstamos',
    icon: '🤝',
    description: 'Módulo para gestión de préstamos',
    features: [
      'Registrar préstamos otorgados/recibidos',
      'Tabla de amortización',
      'Control de pagos',
      'Reportes de préstamos',
    ],
  },
  acreedores: {
    title: 'Acreedores',
    icon: '📑',
    description: 'Módulo para gestión de acreedores',
    features: [
      'Registro de acreedores',
      'Control de cuentas por pagar',
      'Historial de transacciones',
      'Reportes de acreedores',
    ],
  },
  clientes: {
    title: 'Clientes',
    icon: '👥',
    description: 'Módulo para gestión de clientes',
    features: [
      'Registro y gestión de clientes',
      'Historial de compras',
      'Créditos y límites',
      'Reportes de clientes',
    ],
  },
  gastos: {
    title: 'Catálogo de Gastos',
    icon: '💸',
    description: 'Módulo para categorización de gastos',
    features: [
      'Definir categorías de gastos',
      'Subcategorías y clasificaciones',
      'Presupuestos por categoría',
      'Reportes de gastos',
    ],
  },
  procesos: {
    title: 'Procesos',
    icon: '⚙️',
    description: 'Módulo para gestión de procesos de negocio',
    features: [
      'Definir procesos de negocio',
      'Workflows y automatizaciones',
      'Seguimiento de procesos',
      'Optimización de procesos',
    ],
  },
  hacienda: {
    title: 'Hacienda',
    icon: '🏛️',
    description: 'Módulo para integración con Hacienda',
    features: [
      'Facturación electrónica',
      'Reportes fiscales',
      'Integración con sistema tributario',
      'Declaraciones',
    ],
  },
  empleados: {
    title: 'Empleados',
    icon: '👨‍💼',
    description: 'Módulo para gestión de empleados',
    features: [
      'Registro de empleados',
      'Nómina y pagos',
      'Control de asistencia',
      'Reportes de recursos humanos',
    ],
  },
  prenotas: {
    title: 'Prenotas',
    icon: '📝',
    description: 'Módulo para gestión de prenotas',
    features: [
      'Crear y gestionar prenotas',
      'Seguimiento de documentos',
      'Aprobaciones',
      'Reportes de prenotas',
    ],
  },
  gastosAdministrativos: {
    title: 'Gastos Administrativos',
    icon: '💼',
    description: 'Módulo para gestión de gastos administrativos',
    features: [
      'Registrar gastos administrativos',
      'Presupuestos departamentales',
      'Control de gastos',
      'Reportes financieros',
    ],
  },
};
