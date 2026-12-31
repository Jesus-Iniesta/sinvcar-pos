import { Fragment, useState, useEffect, useRef } from 'react';
import * as articulosAPI from '../../api/articulos';
import '../../styles/inventarios/ArticuloAlmacenTable.css';

/**
 * Componente de tabla para mostrar el inventario de un artículo por almacén
 * Muestra información detallada de escalas, precios, ganancias y monederos
 */
export default function ArticuloAlmacenTable({ inventarioData, isEditable, escalaIndependiente, articuloClave, onStockUpdated }) {
  const [almacenes, setAlmacenes] = useState([]);
  const [producto, setProducto] = useState(null);
  const [editingStock, setEditingStock] = useState({});
  const [stockValues, setStockValues] = useState({});
  const [editingIndex, setEditingIndex] = useState(null);
  const [indexValue, setIndexValue] = useState('');
  const [editingScale, setEditingScale] = useState(null);
  const [scaleValue, setScaleValue] = useState('');
  const [savingScale, setSavingScale] = useState(false);
  const savingScaleRef = useRef(false);

  useEffect(() => {
    if (inventarioData) {
      setProducto(inventarioData.producto || null);
      const almacenesData = inventarioData.inventario_almacenes || [];
      setAlmacenes(almacenesData);
      
      // Inicializar valores de stock
      const initialStocks = {};
      almacenesData.forEach((alm, idx) => {
        initialStocks[idx] = alm.stock;
      });
      setStockValues(initialStocks);
    } else {
      setProducto(null);
      setAlmacenes([]);
      setStockValues({});
    }
  }, [inventarioData]);

  const handleStockClick = (index) => {
    if (!isEditable) return;
    setEditingStock({ ...editingStock, [index]: true });
  };

  const handleStockChange = (index, value) => {
    setStockValues({ ...stockValues, [index]: parseFloat(value) || 0 });
  };

  const handleStockBlur = async (index, almacen) => {
    setEditingStock({ ...editingStock, [index]: false });
    
    const newStock = stockValues[index];
    const oldStock = almacen.stock;
    
    if (newStock === oldStock) return;
    
    try {
      // Actualizar stock en la BD (tabla esdartal)
      await articulosAPI.updateStock({
        carclave: articuloClave,
        almacen: almacen.almacen,
        stock: newStock
      });
      
      // Recargar inventario
      if (onStockUpdated) {
        await onStockUpdated(articuloClave);
      }
    } catch (err) {
      console.error('Error al actualizar stock:', err);
      alert('Error al actualizar el stock: ' + (err.response?.data?.error || err.message));
      // Restaurar valor original
      setStockValues({ ...stockValues, [index]: oldStock });
    }
  };

  const handleStockKeyPress = (e, index, almacen) => {
    if (e.key === 'Enter') {
      handleStockBlur(index, almacen);
    }
  };

  const handleIndexBlur = async (almacen) => {
    setEditingIndex(null);
    if (Number(indexValue) === almacen.aaindiexp && indexValue.trim() !== '') return;
    if (!/^(?:\d+)(?:\.\d{1,3})?$/.test(indexValue) || Number(indexValue) < 1 || Number(indexValue) >= 3) {
      alert('El índice de artículo debe estar entre 1 y 2.999, con hasta tres decimales.');
      return;
    }
    try {
      await articulosAPI.updateIndiceArticulo({
        carclave: articuloClave,
        almacen: almacen.almacen,
        aaindiexp: indexValue,
      });
      if (onStockUpdated) await onStockUpdated(articuloClave);
    } catch (err) {
      console.error('Error al actualizar índice de artículo:', err);
      alert('Error al actualizar el índice de artículo: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleScaleBlur = async (almacen, campo, valorAnterior) => {
    setEditingScale(null);
    if (scaleValue.trim() !== '' && Number(scaleValue) === valorAnterior) return;
    const ganancia = campo.startsWith('aagan');
    if (!/^-?\d+(?:\.\d{1,3})?$/.test(scaleValue) ||
        (ganancia && Number(scaleValue) < 1.001)) {
      alert(ganancia
        ? 'La ganancia debe ser al menos 1.001 y tener hasta tres decimales.'
        : 'La escala debe ser un número con hasta tres decimales.');
      return;
    }
    savingScaleRef.current = true;
    setSavingScale(true);
    try {
      await articulosAPI.updateEscalaIndependiente({
        carclave: articuloClave, almacen: almacen.almacen, campo, valor: scaleValue,
      });
      if (onStockUpdated) await onStockUpdated(articuloClave);
    } catch (err) {
      console.error('Error al actualizar escala o ganancia:', err);
      alert('Error al actualizar escala o ganancia: ' + (err.response?.data?.error || err.message));
    } finally {
      savingScaleRef.current = false;
      setSavingScale(false);
    }
  };

  const renderScaleCells = (almacen, numero) => {
    const escalaKey = numero === 10 ? 'peescal10' : `peescala${numero}`;
    const gananciaKey = numero === 10 ? 'peganan10' : `pegananc${numero}`;
    const precioKey = numero === 10 ? 'pepreci10' : `peprecio${numero}`;
    const scaleField = numero === 10 ? 'aaescal10' : `aaescala${numero}`;
    const gainField = numero === 10 ? 'aaganan10' : `aagananc${numero}`;
    const editable = isEditable && escalaIndependiente && !savingScale;
    const cell = (field, value, label) => {
      const active = editingScale?.almacen === almacen.almacen && editingScale?.campo === field;
      return (
        <td className={`number ${editable ? 'editable-cell' : ''}`}
          onClick={() => {
            if (editable && !savingScaleRef.current && !active) {
              setScaleValue(String(value));
              setEditingScale({ almacen: almacen.almacen, campo: field });
            }
          }}>
          {active && editable ? (
            <input type="number" className="stock-input" value={scaleValue}
              aria-label={`${label} ${numero} almacén ${almacen.almacen}`}
              onChange={(event) => setScaleValue(event.target.value)}
              onBlur={() => handleScaleBlur(almacen, field, value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
              autoFocus step="0.001" min={label === 'Ganancia' ? '1.001' : undefined} />
          ) : value.toFixed(3)}
        </td>
      );
    };
    return (
      <Fragment key={numero}>
        {cell(scaleField, almacen[escalaKey], 'Escala')}
        {cell(gainField, almacen[gananciaKey], 'Ganancia')}
        <td className="number price">${almacen[precioKey].toFixed(2)}</td>
      </Fragment>
    );
  };

  if (!inventarioData) {
    return (
      <div className="articulo-almacen-table-container">
        <div className="empty-state">
          <p>Seleccione o cree un artículo para ver su inventario por almacén</p>
        </div>
      </div>
    );
  }

  return (
    <div className="articulo-almacen-table-container">
      {/* Información del producto */}
      
      {/* Tabla de almacenes */}
      <div className="table-responsive">
        <table className="articulo-almacen-table">
          <thead>
            <tr>
              <th rowSpan="2">Almacén</th>
              <th rowSpan="2">Inventario</th>
              <th rowSpan="2">Estock</th>
              <th rowSpan="2">Costo Prom.</th>
              <th rowSpan="2">Último Costo</th>
              <th rowSpan="2">Exp/Art</th>
              <th rowSpan="2">Exp/Tienda</th>
              <th colSpan="3">Escala 1</th>
              <th colSpan="3">Escala 2</th>
              <th colSpan="3">Escala 3</th>
              <th colSpan="3">Escala 4</th>
              <th colSpan="3">Escala 5</th>
            </tr>
            <tr>
              {/* Escala 1 */}
              <th>Escala</th>
              <th>Ganancia</th>
              <th>Precio</th>
              {/* Escala 2 */}
              <th>Escala</th>
              <th>Ganancia</th>
              <th>Precio</th>
              {/* Escala 3 */}
              <th>Escala</th>
              <th>Ganancia</th>
              <th>Precio</th>
              {/* Escala 4 */}
              <th>Escala</th>
              <th>Ganancia</th>
              <th>Precio</th>
              {/* Escala 5 */}
              <th>Escala</th>
              <th>Ganancia</th>
              <th>Precio</th>
            </tr>
          </thead>
          <tbody>
            {almacenes.length === 0 ? (
              <tr>
                <td colSpan="22" className="text-center">
                  No hay datos de almacenes para este artículo
                </td>
              </tr>
            ) : (
              almacenes.map((almacen, index) => (
                <tr key={index}>
                  <td className="almacen-code">{almacen.almacen}</td>
                  <td className="number">{almacen.inventario.toFixed(2)}</td>
                  <td 
                    className={`number ${isEditable ? 'editable-cell' : ''}`}
                    onClick={() => handleStockClick(index)}
                  >
                    {editingStock[index] ? (
                      <input
                        type="number"
                        className="stock-input"
                        value={stockValues[index] || 0}
                        onChange={(e) => handleStockChange(index, e.target.value)}
                        onBlur={() => handleStockBlur(index, almacen)}
                        onKeyPress={(e) => handleStockKeyPress(e, index, almacen)}
                        autoFocus
                        step="0.01"
                      />
                    ) : (
                      <span>{(stockValues[index] !== undefined ? stockValues[index] : almacen.stock).toFixed(2)}</span>
                    )}
                  </td>
                  <td className="number">${almacen.costo_promedio.toFixed(2)}</td>
                  <td className="number">${almacen.ultimo_costo.toFixed(2)}</td>
                  <td
                    className={`number ${isEditable ? 'editable-cell' : ''}`}
                    onClick={() => {
                      if (isEditable && editingIndex !== index) {
                        setIndexValue(String(almacen.aaindiexp));
                        setEditingIndex(index);
                      }
                    }}
                  >
                    {editingIndex === index && isEditable ? (
                      <input
                        type="number"
                        aria-label={`Exp/Art almacén ${almacen.almacen}`}
                        className="stock-input"
                        value={indexValue}
                        onChange={(event) => setIndexValue(event.target.value)}
                        onBlur={() => handleIndexBlur(almacen)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') event.currentTarget.blur();
                        }}
                        autoFocus
                        min="1"
                        max="2.999"
                        step="0.001"
                      />
                    ) : almacen.aaindiexp.toFixed(3)}
                  </td>
                  <td className="number">{almacen.aainditie.toFixed(3)}</td>
                  
                  {[1, 2, 3, 4, 5].map((numero) => renderScaleCells(almacen, numero))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Tabla adicional con escalas 6-10 */}
      {almacenes.length > 0 && (
        <div className="table-responsive mt-3">
          <table className="articulo-almacen-table">
            <thead>
              <tr>
                <th>Almacén</th>
                <th colSpan="3">Escala 6</th>
                <th colSpan="3">Escala 7</th>
                <th colSpan="3">Escala 8</th>
                <th colSpan="3">Escala 9</th>
                <th colSpan="3">Escala 10</th>
              </tr>
              <tr>
                <th></th>
                {/* Repetir para escalas 6-10 */}
                <th>Escala</th>
                <th>Ganancia</th>
                <th>Precio</th>
                <th>Escala</th>
                <th>Ganancia</th>
                <th>Precio</th>
                <th>Escala</th>
                <th>Ganancia</th>
                <th>Precio</th>
                <th>Escala</th>
                <th>Ganancia</th>
                <th>Precio</th>
                <th>Escala</th>
                <th>Ganancia</th>
                <th>Precio</th>
              </tr>
            </thead>
            <tbody>
              {almacenes.map((almacen, index) => (
                <tr key={index}>
                  <td className="almacen-code">{almacen.almacen}</td>
                  
                  {[6, 7, 8, 9, 10].map((numero) => renderScaleCells(almacen, numero))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Información adicional */}
      {almacenes.length > 0 && (
        <div className="tabla-info-adicional mt-3">
          <h4>Información Adicional</h4>
          <table className="articulo-almacen-table">
            <thead>
              <tr>
                <th>Almacén</th>
                <th>Cant. Comprada</th>
                <th>Cant. Comprada SF</th>
                <th>Cant. Vendida</th>
                <th>Cant. Vendida SF</th>
                <th>Utilidad</th>
                <th>Pérdida</th>
                <th>Situación</th>
              </tr>
            </thead>
            <tbody>
              {almacenes.map((almacen, index) => (
                <tr key={index}>
                  <td className="almacen-code">{almacen.almacen}</td>
                  <td className="number">{almacen.cantidad_comprada.toFixed(2)}</td>
                  <td className="number">{almacen.cantidad_comprada_sf.toFixed(2)}</td>
                  <td className="number">{almacen.cantidad_vendida.toFixed(2)}</td>
                  <td className="number">{almacen.cantidad_vendida_sf.toFixed(2)}</td>
                  <td className="number">${almacen.utilidad.toFixed(2)}</td>
                  <td className="number">${almacen.perdida.toFixed(2)}</td>
                  <td className="text-center">
                    {almacen.situacion === 'checked' ? '✓' : '✗'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
