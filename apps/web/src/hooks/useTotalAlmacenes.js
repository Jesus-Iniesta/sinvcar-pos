import { useEffect, useState, useCallback } from 'react';
import { getTotalAlmacenes } from '../api/articulos';

export default function useTotalAlmacenes(intervalMs = 5000) {
    const [total, setTotal] = useState(0);
    const [error, setError] = useState(null);

    const fetchTotal = useCallback(async () => {
        try {
            const totalAlmacenes = await getTotalAlmacenes();
            
            setTotal(totalAlmacenes);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            // no loading state needed for total
        }
    }
    , []);
    
    useEffect(() => {
        fetchTotal(); // carga inicial
        const interval = setInterval(fetchTotal, intervalMs);
        
        return () => clearInterval(interval);
    }, [fetchTotal, intervalMs]);
    
    return {
        total,
        error,
        refresh: fetchTotal
    };
}