import api from './axios';

// Auth
export const authAPI = {
  login: (credentials) => api.post('/auth/token/', credentials),
  refresh: (refreshToken) => api.post('/auth/token/refresh/', { refresh: refreshToken }),
  verify: (token) => api.post('/auth/token/verify/', { token }),
};

// Usuarios
export const usuariosAPI = {
  getAll: (params) => api.get('/usuarios/', { params }),
  getActivos: () => api.get('/usuarios/activos/'),
  getMe: () => api.get('/usuarios/me/'),
  getById: (id) => api.get(`/usuarios/${id}/`),
  create: (data) => api.post('/usuarios/', data),
  update: (id, data) => api.patch(`/usuarios/${id}/`, data),
  delete: (id) => api.delete(`/usuarios/${id}/`),
  changePassword: (id, data) => api.post(`/usuarios/${id}/cambiar_password/`, data),
  validarSupervisor: (data) => api.post('/usuarios/validar-supervisor/', data),
};

// Niveles de Usuario
export const nivelesAPI = {
  getAll: (params) => api.get('/niveles-usuario/', { params }),
  getById: (id) => api.get(`/niveles-usuario/${id}/`),
  create: (data) => api.post('/niveles-usuario/', data),
  update: (id, data) => api.patch(`/niveles-usuario/${id}/`, data),
  delete: (id) => api.delete(`/niveles-usuario/${id}/`),
};

// Tareas
export const tareasAPI = {
  getAll: (params) => api.get('/tareas/', { params }),
  getById: (id) => api.get(`/tareas/${id}/`),
  create: (data) => api.post('/tareas/', data),
  update: (id, data) => api.patch(`/tareas/${id}/`, data),
  delete: (id) => api.delete(`/tareas/${id}/`),
};

// Permisos (Tarea-Permiso)
export const permisosAPI = {
  getAll: (params) => api.get('/tareas-permisos/', { params }),
  getByUsuario: (usuarioId) => api.get('/tareas-permisos/', { params: { codusu: usuarioId } }),
  create: (data) => api.post('/tareas-permisos/', data),
  update: (id, data) => api.patch(`/tareas-permisos/${id}/`, data),
  delete: (id) => api.delete(`/tareas-permisos/${id}/`),
  asignarPermisos: (usuarioId, tareas) => api.post('/tareas-permisos/asignar/', { usuario: usuarioId, tareas }),
  getNivelesPorTarea: (codtare) => api.get(`/tareas-permisos/niveles-por-tarea/${codtare}/`),
  getUsuariosPorTarea: (codtare) => api.get(`/tareas-permisos/usuarios-por-tarea/${codtare}/`),
};

// Inventario - Artículos
export const articulosAPI = {
  getAll: (params) => api.get('/inventario/articulos/', { params }),
  getById: (id) => api.get(`/inventario/articulos/${id}/`),
  getAlmacenes: (id) => api.get(`/inventario/articulos/${id}/almacenes/`),
  create: (data) => api.post('/inventario/articulos/', data),
  update: (id, data) => api.patch(`/inventario/articulos/${id}/`, data),
  delete: (id) => api.delete(`/inventario/articulos/${id}/`),
  getBajoStock: (minimo) => api.get('/inventario/articulos/bajo_stock/', { params: { minimo } }),
  getInactivos: () => api.get('/inventario/articulos/inactivos/'),
  buscarCodigo: (codigo) => api.get('/inventario/articulos/buscar_codigo/', { params: { codigo } }),
  ajustarStock: (id, data) => api.post(`/inventario/articulos/${id}/ajustar_stock/`, data),
  costoPorAlmacen: (articul, almacen) => api.get('/inventario/articulos/costo_por_almacen/', { params: { articul, almacen } }),
  inventarioPorAlmacen: (almacen) => api.get('/inventario/articulos-almacen/inventario-por-almacen/', { params: { almacen } }),
  catalogoPorAlmacen: (almacen) => api.get('/inventario/articulos-almacen/catalogo-por-almacen/', { params: { almacen } }),
  getInventarioProducto: (clave) => api.get('/inventario/articulos-almacen/inventario-producto/', { params: { clave } }).then((r) => r.data),
};

// Inventario - Marcas
export const marcasAPI = {
  getAll: (params) => api.get('/inventario/marcas/', { params }),
  getById: (id) => api.get(`/inventario/marcas/${id}/`),
  create: (data) => api.post('/inventario/marcas/', data),
  update: (id, data) => api.patch(`/inventario/marcas/${id}/`, data),
  delete: (id) => api.delete(`/inventario/marcas/${id}/`),
};

// Inventario - Unidades de Medida
export const unidadesAPI = {
  getAll: (params) => api.get('/inventario/unidades-medida/', { params }),
  getById: (id) => api.get(`/inventario/unidades-medida/${id}/`),
  create: (data) => api.post('/inventario/unidades-medida/', data),
  update: (id, data) => api.patch(`/inventario/unidades-medida/${id}/`, data),
  delete: (id) => api.delete(`/inventario/unidades-medida/${id}/`),
};

// Inventario - Inventario Fisico (estinven)
export const inventarioFisicoAPI = {
  getAll: (params) => api.get('/inventario/fisico/', { params }),
  getById: (id) => api.get(`/inventario/fisico/${id}/`),
  create: (data) => api.post('/inventario/fisico/', data),
  update: (id, data) => api.patch(`/inventario/fisico/${id}/`, data),
  delete: (id) => api.delete(`/inventario/fisico/${id}/`),
};

// Inventario - Inventario Fisico Detalle (esdinven)
export const inventarioFisicoDetalleAPI = {
  getAll: (params) => api.get('/inventario/fisico-detalle/', { params }),
  getById: (id) => api.get(`/inventario/fisico-detalle/${id}/`),
  create: (data) => api.post('/inventario/fisico-detalle/', data),
  update: (id, data) => api.patch(`/inventario/fisico-detalle/${id}/`, data),
  delete: (id) => api.delete(`/inventario/fisico-detalle/${id}/`),
};

// Proveedores
export const proveedoresAPI = {
  getAll: (params) => api.get('/proveedores/', { params }),
  getById: (id) => api.get(`/proveedores/${id}/`),
  create: (data) => api.post('/proveedores/', data),
  update: (id, data) => api.patch(`/proveedores/${id}/`, data),
  delete: (id) => api.delete(`/proveedores/${id}/`),
  buscarRFC: (rfc) => api.get('/proveedores/buscar_rfc/', { params: { rfc } }),
};

// Clientes
export const clientesAPI = {
  getAll: (params) => api.get('/clientes/', { params }),
  getById: (id) => api.get(`/clientes/${id}/`),
  create: (data) => api.post('/clientes/', data),
  update: (id, data) => api.patch(`/clientes/${id}/`, data),
  delete: (id) => api.delete(`/clientes/${id}/`),
  buscarRFC: (rfc) => api.get('/clientes/buscar_rfc/', { params: { rfc } }),
};

// Conceptos de Gastos
export const conceptosGastosAPI = {
  getAll: (params) => api.get('/conceptos-gastos/', { params }),
  getById: (id) => api.get(`/conceptos-gastos/${id}/`),
  create: (data) => api.post('/conceptos-gastos/', data),
  update: (id, data) => api.patch(`/conceptos-gastos/${id}/`, data),
  delete: (id) => api.delete(`/conceptos-gastos/${id}/`),
  buscarClave: (clave) => api.get('/conceptos-gastos/buscar_clave/', { params: { clave } }),
};

// Empleados
export const empleadosAPI = {
  getAll: (params) => api.get('/empleados/', { params }),
  getById: (id) => api.get(`/empleados/${id}/`),
  create: (data) => api.post('/empleados/', data),
  update: (id, data) => api.patch(`/empleados/${id}/`, data),
  delete: (id) => api.delete(`/empleados/${id}/`),
  buscarConsecutivo: (consecutivo) => api.get('/empleados/buscar_consecutivo/', { params: { consecutivo } }),
};

// Claves de Hacienda
export const haciendaAPI = {
  getAll: (params) => api.get('/hacienda-catalogos/', { params }),
  getById: (id) => api.get(`/hacienda-catalogos/${id}/`),
  create: (data) => api.post('/hacienda-catalogos/', data),
  update: (id, data) => api.patch(`/hacienda-catalogos/${id}/`, data),
  delete: (id) => api.delete(`/hacienda-catalogos/${id}/`),
  buscarClave: (clave) => api.get('/hacienda-catalogos/buscar_clave/', { params: { clave } }),
};

// Procesos
export const procesosAPI = {
  getAll: (params) => api.get('/procesos/', { params }),
  getById: (id) => api.get(`/procesos/${id}/`),
  create: (data) => api.post('/procesos/', data),
  update: (id, data) => api.patch(`/procesos/${id}/`, data),
  delete: (id) => api.delete(`/procesos/${id}/`),
  buscarClave: (clave) => api.get('/procesos/buscar_clave/', { params: { clave } }),
};

// Catálogo de Gastos (esdgasto)
export const gastosCatalogoAPI = {
  getAll: (params) => api.get('/gastos-catalogo/', { params }),
  getById: (id) => api.get(`/gastos-catalogo/${id}/`),
  create: (data) => api.post('/gastos-catalogo/', data),
  update: (id, data) => api.patch(`/gastos-catalogo/${id}/`, data),
  delete: (id) => api.delete(`/gastos-catalogo/${id}/`),
  buscarConsecutivo: (consecutivo) => api.get('/gastos-catalogo/buscar_consecutivo/', { params: { consecutivo } }),
};

// Catálogo de Traspaso (escalmtr)
export const almacenesTraspasoAPI = {
  getAll: (params) => api.get('/almacenes-traspaso/', { params }),
  compararMastloc: (origen, destino) => api.get('/inventario/escalas-precios/comparar-mastloc/', { params: { origen, destino } }),
};

// Catalogos para Factu (prenotas)
export const usosFacturaAPI = {
  getAll: (params) => api.get('/usos-factura/', { params }),
};

export const formasPagoFacturaAPI = {
  getAll: (params) => api.get('/formas-pago-factura/', { params }),
};

// Compras
export const comprasAPI = {
  getAll: (params) => api.get('/compras/', { params }),
  getById: (id) => api.get(`/compras/${id}/`),
  create: (data) => api.post('/compras/', data),
  update: (id, data) => api.patch(`/compras/${id}/`, data),
  delete: (id) => api.delete(`/compras/${id}/`),
  getPendientes: () => api.get('/compras/pendientes/'),
  getCanceladas: () => api.get('/compras/canceladas/'),
  getPorProveedor: (proveedorId) => api.get('/compras/por_proveedor/', { params: { proveedor: proveedorId } }),
  cerrar: (id, data = {}) => api.post(`/compras/${id}/cerrar/`, data),
  cancelar: (id, data) => api.post(`/compras/${id}/cancelar/`, data),
  reabrir: (id) => api.post(`/compras/${id}/reabrir/`),
  getAlmacenes: () => api.get('/compras/almacenes/'),
  busqueda: (data) => api.post('/compras/busqueda/', data),
};

// Compras - Detalles
export const detallesCompraAPI = {
  getAll: (params) => api.get('/compras/detalles/', { params }),
  getByCompra: (caconscom) => api.get('/compras/detalles/por-compra/', { params: { caconscom } }),
  getById: (id) => api.get(`/compras/detalles/${id}/`),
  create: (data) => api.post('/compras/detalles/', data),
  update: (id, data) => api.patch(`/compras/detalles/${id}/`, data),
  delete: (id) => api.delete(`/compras/detalles/${id}/`),
  replaceByCompra: (caconscom, detalles) => api.post('/compras/detalles/reemplazar-por-compra/', { caconscom, detalles }),
};

// Compras - Caja (EstChequCompra)
export const cajaCompraAPI = {
  getByCompra: (coconsecu) => api.get('/compras/caja/', { params: { chconsven: coconsecu } }),
  create: (data) => api.post('/compras/caja/', data),
  delete: (id, almacen) => api.delete(`/compras/caja/${id},${almacen}/`),
};

// Manufactura - Procesos (estproce)
export const manufacturaAPI = {
  getAll: (params) => api.get('/manufactura/procesos/', { params }),
  getById: (id) => api.get(`/manufactura/procesos/${id}/`),
  create: (data) => api.post('/manufactura/procesos/', data),
  update: (id, data) => api.patch(`/manufactura/procesos/${id}/`, data),
  delete: (id) => api.delete(`/manufactura/procesos/${id}/`),
  asignamaestro: (id, data = {}) => api.post(`/manufactura/procesos/${id}/asignamaestro/`, data),
  cerrar: (id, data = {}) => api.post(`/manufactura/procesos/${id}/cerrar/`, data),
  getAlmacenes: () => api.get('/manufactura/procesos/almacenes/'),
  busqueda: (data) => api.post('/manufactura/procesos/busqueda/', data),
};

// Prenotas - Encabezado (EstVenta)
export const prenotasAPI = {
  getAll: (params) => api.get('/prenotas/ventas/', { params }).then((response) => response.data),
  getById: (id) => api.get(`/prenotas/ventas/${id}/`).then((response) => response.data),
  create: (data) => api.post('/prenotas/ventas/', data).then((response) => response.data),
  update: (id, data) => api.patch(`/prenotas/ventas/${id}/`, data).then((response) => response.data),
  actualizarFactuDatos: (id, data) => api.patch(`/prenotas/ventas/${id}/factu-datos/`, data).then((response) => response.data),
  delete: (id) => api.delete(`/prenotas/ventas/${id}/`).then((response) => response.data),
  cerrarVenta: (id, data = {}) => api.post(`/prenotas/ventas/${id}/cerrar/`, data).then((response) => response.data),
  getAlmacenes: () => api.get('/prenotas/ventas/almacenes/').then((response) => response.data),
  busqueda: (data) => api.post('/prenotas/ventas/busqueda/', data).then((response) => response.data),
};

// Prenotas - Detalle (EsdVenar)
export const detallesPrenotaAPI = {
  getAll: (params) => api.get('/prenotas/detalles/', { params }).then((response) => response.data),
  getByPk: (vaconsven, vaconsecu) => api.get(`/prenotas/detalles/${vaconsven},${vaconsecu}/`).then((response) => response.data),
  getByVenta: (veconsecu) => api.get('/prenotas/detalles/', { params: { vaconsven: veconsecu } }).then((response) => response.data),
  create: (data) => api.post('/prenotas/detalles/', data).then((response) => response.data),
  update: (vaconsven, vaconsecu, data) => api.patch(`/prenotas/detalles/${vaconsven},${vaconsecu}/`, data).then((response) => response.data),
  delete: (vaconsven, vaconsecu) => api.delete(`/prenotas/detalles/${vaconsven},${vaconsecu}/`).then((response) => response.data),
};

// Prenotas - Pagarés (EsdPagar)
export const pagaresPrenotaAPI = {
  getByVenta: (veconsecu) => api.get('/prenotas/pagares/', { params: { paconsven: veconsecu } }).then((response) => response.data),
  create: (data) => api.post('/prenotas/pagares/', data).then((response) => response.data),
  update: (id, almacen, data) => api.patch(`/prenotas/pagares/${id},${almacen}/`, data).then((response) => response.data),
  delete: (id, almacen) => api.delete(`/prenotas/pagares/${id},${almacen}/`).then((response) => response.data),
  imprimirPagare: (data) => api.post('/prenotas/pagares/imprimir-pagare/', data).then((response) => response.data),
};

// Prenotas - Caja (EstChequ)
export const cajaPrenotaAPI = {
  getByVenta: (veconsecu) => api.get('/prenotas/caja/', { params: { chconsven: veconsecu } }).then((response) => response.data),
  create: (data) => api.post('/prenotas/caja/', data).then((response) => response.data),
  delete: (id, almacen) => api.delete(`/prenotas/caja/${id},${almacen}/`).then((response) => response.data),
};

// Prenotas - Traspasos (EstTraspa)
export const traspasosPrenotaAPI = {
  getByVenta: (veconsecu) => api.get('/prenotas/traspasos/', { params: { trconsven: veconsecu } }).then((response) => response.data),
  create: (data) => api.post('/prenotas/traspasos/', data).then((response) => response.data),
};

// Estadísticas de Ventas (EstEstve)
export const estadisticasAPI = {
  getAll: (params) => api.get('/estadisticas/', { params }),
  getById: (id) => api.get(`/estadisticas/${id}/`),
  create: (data) => api.post('/estadisticas/', data),
  update: (id, data) => api.patch(`/estadisticas/${id}/`, data),
  delete: (id) => api.delete(`/estadisticas/${id}/`),
  cerrar: (id) => api.post(`/estadisticas/${id}/cerrar/`),
  recalculo: (id, data = {}) => api.post(`/estadisticas/${id}/recalculo/`, data),
  reasignarPrecios: (id) => api.post(`/estadisticas/${id}/reasignar-precios/`),
};

// Estadísticas de Ventas - Detalle (EsdVeear)
export const estadisticasDetalleAPI = {
  getAll: (params) => api.get('/estadisticas/detalles/', { params }),
  getByEstadistica: (eaconsest, params = {}) => api.get('/estadisticas/detalles/', { params: { eaconsest, ...params } }),
  create: (data) => api.post('/estadisticas/detalles/', data),
  update: (eaconsest, eadescri, eaarticul, data) =>
    api.patch(`/estadisticas/detalles/${eaconsest},${eadescri},${eaarticul}/`, data),
  delete: (eaconsest, eadescri, eaarticul) =>
    api.delete(`/estadisticas/detalles/${eaconsest},${eadescri},${eaarticul}/`),
};

// Ventas - Divisas (EstDivisa)
export const divisasAPI = {
  getAll: (params) => api.get('/ventas/divisas/', { params }).then((response) => response.data),
  getById: (id) => api.get(`/ventas/divisas/${id}/`).then((response) => response.data),
  create: (data) => api.post('/ventas/divisas/', data).then((response) => response.data),
  update: (id, data) => api.patch(`/ventas/divisas/${id}/`, data).then((response) => response.data),
  delete: (id) => api.delete(`/ventas/divisas/${id}/`).then((response) => response.data),
};

// Ventas - Precios Divisa (EsdPrecio)
export const preciosDivisaAPI = {
  getAll: (params) => api.get('/ventas/precios-divisa/', { params }).then((response) => response.data),
  getById: (id) => api.get(`/ventas/precios-divisa/${id}/`).then((response) => response.data),
  getByDivisa: (divisa) => api.get('/ventas/precios-divisa/por-divisa/', { params: { divisa } }).then((response) => response.data),
  create: (data) => api.post('/ventas/precios-divisa/', data).then((response) => response.data),
  update: (id, data) => api.patch(`/ventas/precios-divisa/${id}/`, data).then((response) => response.data),
  delete: (id) => api.delete(`/ventas/precios-divisa/${id}/`).then((response) => response.data),
};

// Ventas - Factura Electrónica (EstFacel)
export const facturaElectronicaAPI = {
  getAll: (params) => api.get('/ventas/facturas-electronicas/', { params }).then((response) => response.data),
  filtrar: (params) => api.get('/ventas/facturas-electronicas/filtrar/', { params }).then((response) => response.data),
  getById: (id) => api.get(`/ventas/facturas-electronicas/${id}/`).then((response) => response.data),
  create: (data) => api.post('/ventas/facturas-electronicas/', data).then((response) => response.data),
  update: (id, data) => api.patch(`/ventas/facturas-electronicas/${id}/`, data).then((response) => response.data),
  delete: (id) => api.delete(`/ventas/facturas-electronicas/${id}/`).then((response) => response.data),
  timbrar: (id) => api.post(`/ventas/facturas-electronicas/${id}/timbrar/`).then((response) => response.data),
  imprimir: (id) => api.post(`/ventas/facturas-electronicas/${id}/imprimir/`).then((response) => response.data),
  enviarEmail: (id) => api.post(`/ventas/facturas-electronicas/${id}/enviar-email/`).then((response) => response.data),
  cancelar: (id) => api.post(`/ventas/facturas-electronicas/${id}/cancelar/`).then((response) => response.data),
  borrarNoTimbrada: (id) => api.delete(`/ventas/facturas-electronicas/${id}/borrar-no-timbrada/`).then((response) => response.data),
  verificarCerKey: () => api.post('/ventas/facturas-electronicas/verificar-cer-key/').then((response) => response.data),
};

// Administración
export const administracionAPI = {
  depurarProveedores: (data) => api.post('/administracion/depuracion-proveedores/', data),
};

export default {
  authAPI,
  usuariosAPI,
  nivelesAPI,
  tareasAPI,
  permisosAPI,
  articulosAPI,
  marcasAPI,
  unidadesAPI,
  inventarioFisicoAPI,
  inventarioFisicoDetalleAPI,
  proveedoresAPI,
  clientesAPI,
  conceptosGastosAPI,
  empleadosAPI,
  haciendaAPI,
  procesosAPI,
  gastosCatalogoAPI,
  almacenesTraspasoAPI,
  usosFacturaAPI,
  formasPagoFacturaAPI,
  comprasAPI,
  detallesCompraAPI,
  manufacturaAPI,
  prenotasAPI,
  detallesPrenotaAPI,
  pagaresPrenotaAPI,
  cajaPrenotaAPI,
  traspasosPrenotaAPI,
  facturaElectronicaAPI,
  divisasAPI,
  preciosDivisaAPI,
  administracionAPI,
};
