import api from "./axios";

/**
 * API para gestión de artículos en el inventario
*/

// Obtener todos los artículos (con soporte para paginación)
export const getAll = async (params = {}) => {
  const response = await api.get('/inventario/articulos/', { params });
  return response.data;
};

// Obtener un artículo por ID
export const getById = async (id) => {
  const response = await api.get(`/inventario/articulos/${encodeURIComponent(id)}/`);
  return response.data;
};

// Crear nuevo artículo
export const create = async (articuloData) => {
  const response = await api.post('/inventario/articulos/', articuloData);
  return response.data;
};

// Actualizar artículo existente
export const update = async (id, articuloData) => {
  const response = await api.put(`/inventario/articulos/${encodeURIComponent(id)}/`, articuloData);
  return response.data;
};

// Actualizar parcialmente un artículo
export const partialUpdate = async (id, articuloData) => {
  const response = await api.patch(`/inventario/articulos/${encodeURIComponent(id)}/`, articuloData);
  return response.data;
};

// Eliminar artículo
export const remove = async (id) => {
  const response = await api.delete(`/inventario/articulos/${encodeURIComponent(id)}/`);
  return response.data;
};

// Buscar artículos (usa search_fields del backend)
export const search = async (query) => {
  const response = await api.get('/inventario/articulos/', {
    params: { search: query }
  });
  return response.data;
};

// Buscar por código de barras
export const buscarPorCodigo = async (codigo) => {
  const response = await api.get('/inventario/articulos/buscar_codigo/', {
    params: { codigo }
  });
  return response.data;
};

// Obtener artículos con stock bajo
export const getStockBajo = async (minimo = 10) => {
  const response = await api.get('/inventario/articulos/bajo_stock/', {
    params: { minimo }
  });
  return response.data;
};

// Obtener artículos inactivos
export const getInactivos = async () => {
  const response = await api.get('/inventario/articulos/inactivos/');
  return response.data;
};

// Obtener todas las marcas
export const getMarcas = async () => {
  const response = await api.get('/inventario/marcas/');
  return response.data;
};

// Obtener unidades de medida
export const getUnidadesMedida = async () => {
  const response = await api.get('/inventario/unidades-medida/');
  return response.data;
};

// Gestionar código de hacienda 
export const gestionarCodigoHacienda = async (articuloId, codigoHacienda) => {
  const response = await api.post(
    `/inventario/articulos/${articuloId}/gestionar_codigo_hacienda/`, 
    { codigo_hacienda: codigoHacienda }
  );
  return response.data;
};

// Obtener escalas de precios por almacén
export const getEscalasPreciosAlmacen = async () => {
  const response = await api.get('/inventario/escalas-precios/');
  return response.data;
};

// Obtener almacenes de un artículo específico
export const getAlmacenesArticulo = async (articuloId) => {
  const response = await api.get(`/inventario/articulos/${articuloId}/almacenes/`);
  return response.data;
};

// Obtener datos de almacenes
export const getAlmacenes = async () => {
  const response = await api.get('/inventario/escalas-precios/resumen/');
  return response.data;
}

export const guardarModificacionesAlmacenes = async (almacenes, expandir) => {
  const response = await api.post('/inventario/escalas-precios/guardar-modificaciones/', { almacenes, expandir });
  return response.data;
};

// Obtener el total de almacenes
export const getTotalAlmacenes = async () => {
  const response = await api.get('/inventario/escalas-precios/total/');
  return response.data.total;
}

// Crear un nuevo almacén
export const crearAlmacen = async (codigo) => {
  const response = await api.post('/inventario/escalas-precios/crear-almacen/', { codigo: codigo });
  return response.data;
};

// Eliminar un almacén
export const eliminarAlmacen = async (almacenId) => {
  const response = await api.delete('/inventario/escalas-precios/eliminar-almacen/', { data: { codigo: almacenId } });
  return response.data;
};

// Crear nueva marca
export const crearMarca = async (descripcion) => {
  const response = await api.post('/inventario/marcas/crear-marca/', { descripcion });
  return response.data;
};

// Crear nuevo artículo con datos de almacén
export const crearArticulo = async (articuloData) => {
  const response = await api.post('/inventario/articulos/crear_articulos/', articuloData);
  return response.data;
};

// Obtener inventario de un producto por clave
export const getInventarioProducto = async (clave) => {
  const response = await api.get('/inventario/articulos-almacen/inventario-producto/', {
    params: { clave }
  });
  return response.data;
};

// Actualizar stock de un artículo en un almacén específico (tabla esdartal)
export const updateStock = async (stockData) => {
  const response = await api.post('/inventario/articulos-almacen/actualizar-stock/', stockData);
  return response.data;
};

export const updateIndiceArticulo = async (data) => {
  const response = await api.post('/inventario/articulos-almacen/actualizar-indice-articulo/', data);
  return response.data;
};

export const updateEscalaIndependiente = async (data) => {
  const response = await api.post('/inventario/articulos-almacen/actualizar-escala-independiente/', data);
  return response.data;
};

export default {
  getAll,
  getById,
  create,
  update,
  partialUpdate,
  remove,
  search,
  buscarPorCodigo,
  getStockBajo,
  getInactivos,
  getMarcas,
  getUnidadesMedida,
  gestionarCodigoHacienda,
  getEscalasPreciosAlmacen,
  getAlmacenesArticulo,
  getAlmacenes,
  guardarModificacionesAlmacenes,
  crearAlmacen,
  eliminarAlmacen,
  crearMarca,
  crearArticulo,
  getInventarioProducto,
  updateStock,
  updateIndiceArticulo,
  updateEscalaIndependiente
};