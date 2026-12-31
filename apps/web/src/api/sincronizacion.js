import api from './axios';

export const sincronizacionAPI = {
  getIdocs: (params, config = {}) => api.get('/sincronizacion/idocs/', { ...config, params }),
};