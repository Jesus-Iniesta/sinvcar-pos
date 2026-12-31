import api from './axios';

/**
 * API para gestión de niveles de usuario
 */

// Obtener todos los niveles
export const getAll = async () => {
  const response = await api.get('/niveles-usuario/');
  return response.data;
};

// Obtener un nivel por código
export const getOne = async (nvlclave) => {
  const response = await api.get(`/niveles-usuario/${nvlclave}/`);
  return response.data;
};

// Crear nuevo nivel
export const create = async (nivelData) => {
  const response = await api.post('/niveles-usuario/', nivelData);
  return response.data;
};

// Actualizar nivel existente
export const update = async (nvlclave, nivelData) => {
  const response = await api.put(`/niveles-usuario/${nvlclave}/`, nivelData);
  return response.data;
};

// Eliminar nivel
export const remove = async (nvlclave) => {
  const response = await api.delete(`/niveles-usuario/${nvlclave}/`);
  return response.data;
};

// Buscar niveles
export const search = async (query) => {
  const response = await api.get('/niveles-usuario/', {
    params: { search: query }
  });
  return response.data;
};

const nivelesAPI = {
  getAll,
  getOne,
  create,
  update,
  remove,
  search
};

export default nivelesAPI;
