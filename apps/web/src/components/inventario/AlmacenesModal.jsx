import { useState } from 'react';
import ResultRenderer from '../../utils/ResultRenderer.jsx';
import '../../styles/inventarios/AlmacenModal.css';

export default function AlmacenModal({
    isOpen,
    onClose,
    question,
    inputType = 'text', // 'text' | 'select'
    options = [],
    confirmText = '¿Seguro que deseas continuar?',
    apiCall, // función async que recibe el valor
    transform,
    action,
}) {
    const [value, setValue] = useState('');
    const [step, setStep] = useState('form'); // form | confirm | loading | result
    const [result, setResult] = useState(null);

    if (!isOpen) return null;

    const resetAndClose = () => {
        setValue('');
        setStep('form');
        setResult(null);
        if (action) action();
        onClose();
    };

    const handleConfirm = async () => {
        try {
            setStep('loading');
            const response = await apiCall(value);
            setResult(response);
            setStep('result');

        } catch (err) {
            try {
                const parsed = JSON.parse(err.request?.response || '{}');
                setResult({ error: parsed?.error || parsed?.message || 'Ocurrió un error.' });
            } catch {
                setResult({ error: 'Ocurrió un error.' });
            }
            setStep('result');
        }
    };

    const handleChange = (val) => {
        let newValue = val;

        if (transform === 'uppercase') {
            newValue = val.toUpperCase();
        }

        console.log(newValue);

        setValue(newValue);
    };

    return (
        <div className="modal-overlay">
        <div className="modal-window">
            <button className="modal-close" onClick={resetAndClose}>✕</button>

            {step === 'form' && (
            <>
                <h3>{question}</h3>

                {inputType === 'text' && (
                <input
                    type="text"
                    value={value}
                    onChange={e => handleChange(e.target.value)}
                />
                )}

                {inputType === 'select' && (
                <select value={value} onChange={e => handleChange(e.target.value)}>
                    <option value="">Selecciona una opción</option>
                    {options.map(opt => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                    ))}
                </select>
                )}

                <div className="modal-actions">
                <button className='primary' onClick={() => setStep('confirm')} disabled={!value}>
                    Aceptar
                </button>
                </div>
            </>
            )}

            {step === 'confirm' && (
            <>
                <h2>{confirmText}</h2>
                <div className="modal-actions">
                <button className='primary' onClick={handleConfirm}>Sí</button>
                <button className="secondary" onClick={resetAndClose}>No</button>
                </div>
            </>
            )}

            {step === 'loading' && (
            <p>Procesando...</p>
            )}

            {step === 'result' && (
            <>
                <h2>Resultado</h2>
                <ResultRenderer data={result} />
                <div className="modal-actions">
                <button className='primary' onClick={resetAndClose}>Aceptar</button>
                </div>
            </>
            )}
        </div>
        </div>
    );
}
