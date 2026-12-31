import api from './axios';

/**
 * API para gestión de tareas
 */

// Obtener todas las tareas
export const getAll = async (params = {}) => {
  const response = await api.get('/tareas/', { params });
  return response.data;
};

// Obtener una tarea por código
export const getOne = async (tarclave) => {
  const response = await api.get(`/tareas/${tarclave}/`);
  return response.data;
};

// Crear nueva tarea
export const create = async (tareaData) => {
  const response = await api.post('/tareas/', tareaData);
  return response.data;
};

// Actualizar tarea existente
export const update = async (tarclave, tareaData) => {
  const response = await api.put(`/tareas/${tarclave}/`, tareaData);
  return response.data;
};

// Eliminar tarea
export const remove = async (tarclave) => {
  const response = await api.delete(`/tareas/${tarclave}/`);
  return response.data;
};

// Buscar tareas
export const search = async (query) => {
  const response = await api.get('/tareas/', {
    params: { search: query }
  });
  return response.data;
};

// Obtener mis tareas (tareas asignadas al usuario actual)
export const getMisTareas = async () => {
  const response = await api.get('/tareas-permisos/mis_tareas/');
  return response.data;
};

// Crear plantilla de permisos para un nivel
export const crearPlantilla = async (plantillaData) => {
  const response = await api.post('/tareas-permisos/crear_plantilla/', plantillaData);
  return response.data;
};

// Obtener tareas de la plantilla de un nivel específico
export const obtenerPlantilla = async (codnive) => {
  const response = await api.get(`/tareas-permisos/plantilla/${codnive}/`);
  return response.data;
};

const tareasAPI = {
  getAll,
  getOne,
  create,
  update,
  remove,
  search,
  getMisTareas,
  crearPlantilla,
  obtenerPlantilla
};

export default tareasAPI;
