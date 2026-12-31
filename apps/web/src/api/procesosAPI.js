import axios from './axios';

const procesosAPI = {
  getAll: async () => {
    try {
      const response = await axios.get('/api/procesos/?limit=500');
      // Devuelve un array de procesos (escproce)
      return response.data.results || response.data || [];
    } catch (error) {
      console.error('Error al obtener procesos:', error);
      return [];
    }
  },
};

export { procesosAPI };