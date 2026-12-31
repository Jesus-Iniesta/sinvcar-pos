export default function ResultRenderer({ data }) {
    if (!data || typeof data !== 'object') {
        return <p>{String(data)}</p>;
    }

    return (
        <div className="result-list">
        {Object.entries(data).map(([key, value]) => (
            <div key={key} className="result-row">
            <span className="result-key">{formatKey(key)}</span>
            <span className="result-value">{formatValue(value)}</span>
            </div>
        ))}
        </div>
    );
}

function formatKey(key) {
    return key
        .replace(/_/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase());
}

function formatValue(value) {
    if (value === null) return '—';
    if (typeof value === 'boolean') return value ? 'Sí' : 'No';
    if (typeof value === 'object')
        return <pre>{JSON.stringify(value, null, 2)}</pre>;

    return String(value);
}
