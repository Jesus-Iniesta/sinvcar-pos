import { useEffect, useState, useCallback } from 'react';
import { getAlmacenes } from '../api/articulos';


export default function usePreciosEscala() {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async () => {
        try {
            const data = await getAlmacenes();

            setRows(data);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return {
        rows,
        setRows,      // para edición local
        loading,
        error,
        refresh: fetchData
    };
}
