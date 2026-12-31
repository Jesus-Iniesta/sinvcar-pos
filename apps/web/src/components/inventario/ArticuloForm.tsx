import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as articulosAPI from '../../api/articulos';
import {
  articulosKeys,
  inventarioProductoQueryOptions,
  useInventarioProducto,
  useMarcas,
  useUnidadesMedida,
  type Articulo,
} from '../../features/articulos/api/queries';
import ArticuloAlmacenTable from './ArticuloAlmacenTable';
import '../../styles/inventarios/ArticuloForm.css';

interface ArticuloFormData {
  carclave: string;
  cardescri: string;
  carcodbar: string;
  carmarca: string;
  carjiro: string;
  cariva: string | number;
  carunimed: string;
  carfiltr1: boolean;
  carfiltr2: boolean;
  cardolar: boolean;
  cartipo: string;
  carultcos: string | number;
  carcospro: string | number;
  carsituac: boolean;
  carindexp: string;
  carproces: boolean;
  carescind: boolean;
}

interface ArticuloFormProps {
  articuloSeleccionado: Articulo | null;
  onLimpiar?: () => void;
  onGuardado?: (articulo: Articulo) => void;
  triggerAlta: number;
  triggerModificar: number;
}

const emptyForm = (): ArticuloFormData => ({
  carclave: '', cardescri: '', carcodbar: '', carmarca: '', carjiro: '',
  cariva: '', carunimed: '', carfiltr1: false, carfiltr2: false,
  cardolar: false, cartipo: '', carultcos: '', carcospro: '',
  carsituac: true, carindexp: '1.000', carproces: false, carescind: false
});

const articleForm = (articulo: Articulo): ArticuloFormData => ({
  ...emptyForm(),
  carclave: articulo.carclave ?? '',
  cardescri: articulo.cardescri ?? '',
  carcodbar: articulo.carcodbar ?? '',
  carmarca: articulo.carmarca ?? '',
  carjiro: articulo.carjiro ?? '',
  cariva: articulo.cariva ?? '',
  carunimed: articulo.carunimed ?? '',
  carfiltr1: articulo.carfiltr1 ?? false,
  carfiltr2: articulo.carfiltr2 ?? false,
  cardolar: articulo.cardolar ?? false,
  cartipo: articulo.cartipo ?? '',
  carultcos: articulo.carultcos ?? '',
  carcospro: articulo.carcospro ?? '',
  carsituac: articulo.carsituac,
  carindexp: articulo.carindexp,
  carproces: articulo.carproces,
  carescind: articulo.carescind
});

/**
 * Formulario de artículos con 3 estados:
 * - CONSULTA: Solo visualización, formulario deshabilitado
 * - ALTA: Crear nuevo artículo, formulario habilitado vacío
 * - EDICION: Editar artículo existente, formulario habilitado con datos
 */
export default function ArticuloForm({
  articuloSeleccionado,
  onLimpiar,
  onGuardado,
  triggerAlta,
  triggerModificar,
}: ArticuloFormProps) {
  const queryClient = useQueryClient();
  const [modo, setModo] = useState('CONSULTA'); // CONSULTA | ALTA | EDICION
  const [loading, setLoading] = useState(false);
  const [claveInventario, setClaveInventario] = useState<string | undefined>();
  const [nuevaMarca, setNuevaMarca] = useState('');
  const [mostrarNuevaMarca, setMostrarNuevaMarca] = useState(false);
  const [formData, setFormData] = useState<ArticuloFormData>(emptyForm);

  const marcasQuery = useMarcas();
  const unidadesQuery = useUnidadesMedida();
  const inventarioQuery = useInventarioProducto(claveInventario, Boolean(claveInventario));
  const marcas = marcasQuery.data ?? [];
  const unidades = unidadesQuery.data ?? [];
  const inventarioData = inventarioQuery.data ?? null;

  useEffect(() => {
    if (triggerAlta > 0) {
      handleAltaArticulo();
    }
  }, [triggerAlta]);

  useEffect(() => {
    if (triggerModificar > 0) {
      handleModificarArticulo();
    }
  }, [triggerModificar]);

  useEffect(() => {
    if (articuloSeleccionado) {
      setFormData(articleForm(articuloSeleccionado));
      setModo('CONSULTA');
      setClaveInventario(articuloSeleccionado.carclave);
    } else {
      setClaveInventario(undefined);
    }
  }, [articuloSeleccionado]);

  const loadCatalogos = async () => {
    try {
      await Promise.all([marcasQuery.refetch(), unidadesQuery.refetch()]);
    } catch (err) {
      console.error('Error al cargar catálogos:', err);
    }
  };

  const loadInventarioProducto = async (clave: string) => {
    try {
      setClaveInventario(clave);
      await queryClient.fetchQuery(inventarioProductoQueryOptions(clave));
    } catch (err) {
      console.error('Error al cargar inventario del producto:', err);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = e.target instanceof HTMLInputElement ? e.target.checked : false;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }) as ArticuloFormData);
  };

  const handleAltaArticulo = () => {
    setFormData(emptyForm());
    setModo('ALTA');
  };

  const handleGuardar = async () => {
    if (!formData.cardescri.trim()) {
      alert('La descripción es obligatoria');
      return;
    }
    if (!/^\d+(?:\.\d{1,3})?$/.test(String(formData.carindexp)) ||
        Number(formData.carindexp) < 1 || Number(formData.carindexp) >= 3) {
      alert('El índice de expansión debe estar entre 1 y 2.999, con hasta tres decimales.');
      return;
    }

    try {
      setLoading(true);
      if (modo === 'ALTA') {
        // Preparar datos para crear artículo
        const dataToSend: Record<string, unknown> = {
          carclave: formData.carclave,
          cardescri: formData.cardescri,
          carcodbar: formData.carcodbar,
          carjiro: formData.carjiro,
          cariva: formData.cariva || 0,
          carunimed: formData.carunimed,
          cardolar: formData.cardolar,
          cartipo: formData.cartipo,
          carultcos: formData.carultcos || 0,
          carsituac: formData.carsituac,
          carindexp: formData.carindexp,
          carproces: formData.carproces,
          carescind: formData.carescind
        };

        // Manejar marca nueva o existente
        if (mostrarNuevaMarca && nuevaMarca.trim()) {
          dataToSend.nuevamarca = nuevaMarca.trim();
        } else {
          dataToSend.carmarca = formData.carmarca;
        }

        const response = await articulosAPI.crearArticulo(dataToSend);

        await queryClient.invalidateQueries({ queryKey: articulosKeys.lists() });

        // Extraer datos del artículo creado desde la respuesta del backend
        const articuloCreado = response.articulo || {};
        const claveArticulo = articuloCreado.carclave || formData.carclave;
        console.log('Artículo creado con clave:', claveArticulo);

        // Preparar datos actualizados del artículo usando lo que devolvió el backend
        const articuloActualizado: ArticuloFormData = {
          ...formData,
          ...articuloCreado,
          carclave: claveArticulo
        };
        
        // Recargar marcas si se creó una nueva
        if (mostrarNuevaMarca && nuevaMarca.trim()) {
          await loadCatalogos();
        }
        
        // Actualizar formData con todos los cambios
        setFormData(articuloActualizado);
        
        // Resetear estado de nueva marca
        setMostrarNuevaMarca(false);
        setNuevaMarca('');
        
        // Cargar inventario del artículo recién creado
        if (claveArticulo) {
          try {
            console.log('Intentando cargar inventario para:', claveArticulo);
            await loadInventarioProducto(claveArticulo);
            console.log('Inventario cargado exitosamente');
          } catch (err) {
            console.error('Error al cargar inventario:', err);
          }
        }
        
        // Cambiar a modo CONSULTA sin limpiar
        setModo('CONSULTA');
        
        alert(response.mensaje || 'Artículo creado exitosamente');
        
        if (onGuardado) {
          onGuardado(articuloActualizado as unknown as Articulo);
        }
        
      } else if (modo === 'EDICION') {
        // Preparar datos para actualización parcial, limpiando valores vacíos
        const dataToSend: Record<string, unknown> = { ...formData, cartriger: false };
        delete dataToSend.carclave; // No enviar la PK en el body
        delete dataToSend.carcospro;

        // Convertir cadenas vacías a null para campos numéricos
        if (dataToSend.cariva === '' || dataToSend.cariva === undefined) dataToSend.cariva = null;
        if (dataToSend.carultcos === '' || dataToSend.carultcos === undefined) dataToSend.carultcos = null;

        // Si se está creando una marca nueva, crearla primero y usar su clave
        if (mostrarNuevaMarca && nuevaMarca.trim()) {
          const marcaResp = await articulosAPI.crearMarca(nuevaMarca.trim());
          dataToSend.carmarca = marcaResp.marca.cmaclave;
        }

        const articuloGuardado = await articulosAPI.partialUpdate(formData.carclave, dataToSend);

        await queryClient.invalidateQueries({ queryKey: articulosKeys.lists() });

        // Recargar marcas si se creó una nueva
        if (mostrarNuevaMarca && nuevaMarca.trim()) {
          await loadCatalogos();
        }

        // Resetear estado de nueva marca
        setMostrarNuevaMarca(false);
        setNuevaMarca('');

        // Actualizar formData con los datos enviados (incluye nueva marca si se creó)
        const formActualizado: ArticuloFormData = {
          ...formData,
          ...articuloGuardado
        };
        setFormData(formActualizado);
        
        // Recargar inventario actualizado
        await loadInventarioProducto(formData.carclave);
        
        // Cambiar a modo CONSULTA sin limpiar
        setModo('CONSULTA');
        
        alert('Artículo actualizado exitosamente');
        
        // Notificar al padre con los datos actualizados
        if (onGuardado) {
          onGuardado(formActualizado as unknown as Articulo);
        }
      }
    } catch (err: unknown) {
      console.error('Error al guardar:', err);
      const apiError = err as {
        response?: { data?: { error?: string; detail?: string } };
        message?: string;
      };
      const errorMsg = apiError.response?.data?.error
        || apiError.response?.data?.detail
        || apiError.message;
      alert('Error al guardar el artículo: ' + errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelar = () => {
    if (articuloSeleccionado) {
      // Si había un artículo seleccionado, volver a modo CONSULTA con los datos originales
      setFormData(articleForm(articuloSeleccionado));
      setModo('CONSULTA'); // Cambiar a CONSULTA al cancelar
    } else {
      handleLimpiar();
    }
  };

  const handleModificarArticulo = () => {
    // Cambiar de CONSULTA a EDICION para permitir modificar el artículo
    setModo('EDICION');
  };

  const handleLimpiar = () => {
    setFormData(emptyForm());
    setClaveInventario(undefined);
    setNuevaMarca('');
    setMostrarNuevaMarca(false);
    setModo('CONSULTA');
    if (onLimpiar) onLimpiar();
  };

  const isEditable = modo === 'ALTA' || modo === 'EDICION';

  return (
    <div className="articulo-form">
      {/* Header con botones de acción */}
      <div className="form-header">
        <div className="form-actions">
          {(modo === 'ALTA' || modo === 'EDICION') && (
            <>
              <button
                onClick={handleGuardar}
                className="btn btn-success"
                disabled={loading}
              >
                💾 {loading ? 'Guardando...' : 'Guardar'}
              </button>
              <button
                onClick={handleCancelar}
                className="btn btn-warning"
                disabled={loading}
              >
                ↩️ Cancelar
              </button>
              <button
                onClick={handleLimpiar}
                className="btn btn-secondary"
                disabled={loading}
              >
                🗑️ Limpiar
              </button>
            </>
          )}
        </div>
      </div>

      {/* Formulario */}
      <div className="form-body">
        <div className="form-grid">
          {/* Primera fila: Descripción y campos a la derecha */}
          <div className="form-row-flex">
            <div className="form-group form-group-wide">
              <label>Descripción *</label>
              <input
                type="text"
                name="cardescri"
                value={formData.cardescri}
                onChange={handleChange}
                disabled={!isEditable}
                className="form-input"
                placeholder="Descripción del producto"
                required
              />
            </div>

            <div className="form-group form-group-narrow">
              <label>Clave del producto</label>
              <input
                type="text"
                name="carclave"
                value={formData.carclave}
                onChange={handleChange}
                disabled={modo === 'CONSULTA' || modo === 'EDICION'}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label>Código de barras</label>
              <input
                type="text"
                name="carcodbar"
                value={formData.carcodbar}
                onChange={handleChange}
                disabled={!isEditable}
                className="form-input"
                placeholder="Código de barras"
              />
            </div>

            <div className="form-group form-group-narrow">
              <label>Último costo</label>
              <input
                type="number"
                name="carultcos"
                value={formData.carultcos}
                onChange={handleChange}
                disabled={!isEditable}
                className="form-input"
                placeholder="0.000"
                step="0.001"
              />
            </div>
          </div>

          {/* Segunda fila: Marca, Jiro, IVA, Unidad, Clave hacienda, Tipo */}
          <div className="form-row-flex">
            <div className="form-group">
              <label>Marca</label>
              {!mostrarNuevaMarca ? (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <select
                    name="carmarca"
                    value={formData.carmarca}
                    onChange={handleChange}
                    disabled={!isEditable}
                    className="form-input"
                    style={{ flex: 1 }}
                  >
                    <option value="">Seleccione una marca</option>
                    {marcas.map(marca => (
                      <option key={marca.cmaclave} value={marca.cmaclave}>
                        {marca.cmadescri}
                      </option>
                    ))}
                  </select>
                  {isEditable && (
                    <button
                      type="button"
                      onClick={() => setMostrarNuevaMarca(true)}
                      className="btn btn-sm btn-info"
                      title="Crear nueva marca"
                    >
                      +
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    value={nuevaMarca}
                    onChange={(e) => setNuevaMarca(e.target.value.toUpperCase())}
                    className="form-input"
                    placeholder="Nueva marca"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setMostrarNuevaMarca(false);
                      setNuevaMarca('');
                    }}
                    className="btn btn-sm btn-warning"
                    title="Cancelar nueva marca"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>

            <div className="form-group form-group-small">
              <label>Jiro</label>
              <input
                type="text"
                name="carjiro"
                value={formData.carjiro}
                onChange={handleChange}
                disabled={!isEditable}
                className="form-input"
              />
            </div>

            <div className="form-group form-group-small">
              <label>IVA</label>
              <input
                type="number"
                name="cariva"
                value={formData.cariva}
                onChange={handleChange}
                disabled={!isEditable}
                className="form-input"
                placeholder="1.16"
                step="0.01"
              />
            </div>

            <div className="form-group">
              <label>Unidad de medida</label>
              <select
                name="carunimed"
                value={formData.carunimed}
                onChange={handleChange}
                disabled={!isEditable}
                className="form-input"
              >
                <option value="">Seleccione</option>
                {unidades.map(unidad => (
                  <option key={unidad.cumclave} value={unidad.cumclave}>
                    {unidad.cumdescri}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Clave hacienda</label>
              <input
                type="text"
                disabled
                className="form-input"
                placeholder="Clave hacienda"
              />
            </div>

            <div className="form-group form-group-small">
              <label>Tipo</label>
              <input
                type="text"
                name="cartipo"
                value={formData.cartipo}
                onChange={handleChange}
                disabled={!isEditable}
                className="form-input"
              />
            </div>
          </div>
          <div className="form-row-flex articulo-extra-row">
            <label className="form-group">
              Costo promedio
              <input type="number" name="carcospro" value={formData.carcospro} readOnly
                className="form-input" step="0.001" />
            </label>
            <label className="checkbox-label">
              <input type="checkbox" name="carsituac" checked={formData.carsituac}
                onChange={handleChange} disabled={!isEditable} />
              Costo promedio automático
            </label>
            <label className="form-group">
              Índice de expansión
              <input type="number" name="carindexp" value={formData.carindexp}
                onChange={handleChange} disabled={!isEditable} className="form-input"
                min="1" max="2.999" step="0.001" />
            </label>
            <label className="checkbox-label">
              <input type="checkbox" name="carproces" checked={formData.carproces}
                onChange={handleChange} disabled={!isEditable} />
              Artículo de proceso
            </label>
            <label className="checkbox-label">
              <input type="checkbox" name="carescind" checked={formData.carescind}
                onChange={handleChange} disabled={!isEditable} />
              Escala independiente
            </label>
          </div>
        </div>
      </div>

     
      {/* Tabla de inventario por almacén */}
      <ArticuloAlmacenTable 
        inventarioData={inventarioData} 
        isEditable={isEditable}
        escalaIndependiente={articuloSeleccionado?.carescind === true}
        articuloClave={formData.carclave}
        onStockUpdated={loadInventarioProducto}
      />
    </div>
  );
}
