import { useState } from 'react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../components/inventario/DataTable.jsx';
import SmallInfoCard from '../components/inventario/SmallIfoCard.jsx';
import '../styles/inventarios/articulos.css';
import usePreciosEscala from '../hooks/usePreciosEscala.js';
import useTotalAlmacenes from '../hooks/useTotalAlmacenes.js';
import AlmacenModal from '../components/inventario/AlmacenesModal.jsx';
import api from '../api/articulos.js';

/**
 * Componente para gestionar precios por escala
 * 
 * OBJETIVO: Configurar precios diferentes según cantidad comprada
 * Ejemplo: 1-10 unidades = $100, 11-50 = $90, 51+ = $80
 * 
 * PASOS PARA PROGRAMAR:
 * 1. Crear el servicio API en /src/api/preciosEscala.js
 * 2. Crear componentes:
 *    - EscalasList.jsx: Lista de artículos con escalas configuradas
 *    - EscalaForm.jsx: Formulario para definir rangos de precio
 * 3. Implementar lógica de rangos:
 *    - cantidad_desde (ej: 1)
 *    - cantidad_hasta (ej: 10)
 *    - precio (ej: 100.00)
 * 4. Validar que los rangos no se traslapen
 * 5. Permitir agregar múltiples escalas por artículo
*/
export default function PreciosEscala() {

	const [view, setView] = useState('list');
	const navigate = useNavigate();
	const [editable, setEditable] = useState(false);

	const [openCrear, setOpenCrear] = useState(false);
	const [openEliminar, setOpenEliminar] = useState(false);
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState('');
	const [saveMessage, setSaveMessage] = useState('');

	const [pendingUpdates, setPendingUpdates] = useState(() => new Map());
	const hasPendingChanges = pendingUpdates.size > 0;

	const handleTableChange = ({ row, key, value, previousValue, data }) => {
		setRows(data);
		setSaveMessage('');
		setPendingUpdates(prev => {
			const next = new Map(prev);
			const entry = next.get(row.id) || { changes: {}, originals: {} };
			const changes = { ...entry.changes };
			const originals = { ...entry.originals };
			const original = Object.hasOwn(originals, key) ? originals[key] : previousValue;
			const unchanged = typeof value === 'number' && original !== null && original !== ''
				? Number(original) === value : original === value;
			if (unchanged) {
				delete changes[key];
				delete originals[key];
			} else {
				changes[key] = value;
				originals[key] = original;
			}
			if (Object.keys(changes).length) next.set(row.id, { changes, originals });
			else next.delete(row.id);
			return next;
		});
	};

	const safeNavigate = (to) => {
		if (hasPendingChanges) {
			const ok = window.confirm(
			"Tienes cambios sin guardar. ¿Seguro que quieres salir?"
			);
			if (!ok) return;
		}
		navigate(to);
	};

	const {
		rows,
		setRows,
		loading,
		error,
		refresh
	} = usePreciosEscala();

	const { total: totalAlmacenes } = useTotalAlmacenes(10000); // refresca cada 10s

	const toggleEditable = () => {
		setEditable(prev => !prev);
	};

	const saveChanges = async (expandir) => {
		if (!hasPendingChanges || saving) return;
		const accion = expandir ? 'guardar y expandir' : 'guardar sin expandir';
		if (!window.confirm(`¿Deseas ${accion} los cambios de ${pendingUpdates.size} almacén(es)?`)) return;
		setSaving(true);
		setSaveError('');
		setSaveMessage('');
		try {
			const cambios = Array.from(pendingUpdates, ([id, entry]) => ({ id, cambios: entry.changes }));
			const result = await api.guardarModificacionesAlmacenes(cambios, expandir);
			setPendingUpdates(new Map());
			setSaveMessage(result.mensaje);
			await refresh();
		} catch (err) {
			const detail = err.response?.data;
			setSaveError(detail ? `${detail.error || 'No se pudieron guardar los cambios.'}${detail.detalles ? ` ${JSON.stringify(detail.detalles)}` : ''}` : 'No se pudieron guardar los cambios. Revisa la conexión e intenta de nuevo.');
		} finally {
			setSaving(false);
		}
	};

	useEffect(() => {
		const hasPending = pendingUpdates.size > 0;

		const handleBeforeUnload = (e) => {
			if (!hasPending) return;

			e.preventDefault();
			e.returnValue = ""; // requerido por el navegador
		};

		window.addEventListener("beforeunload", handleBeforeUnload);

		return () => {
			window.removeEventListener("beforeunload", handleBeforeUnload);
		};
	}, [pendingUpdates]);

	useEffect(() => {
		const handlePopState = (e) => {
			e.preventDefault();
			if (pendingUpdates.size > 0) {
				const ok = window.confirm(
					"Tienes cambios sin guardar. ¿Seguro que quieres salir?"
				);
				if (!ok) {
					// “Cancela” la navegación regresando al lugar actual
					window.history.pushState(null, "", window.location.pathname);
				}
			}
		};

		window.addEventListener("popstate", handlePopState);

		// Inicializa un estado en history para poder manipularlo
		window.history.pushState(null, "", window.location.pathname);

		return () => {
			window.removeEventListener("popstate", handlePopState);
		};
	}, [pendingUpdates]);


	if (loading) {
		return <p style={{ padding: 20 }}>⏳ Cargando precios por escala...</p>;
	}

	if (error) {
		return <p style={{ padding: 20, color: 'red' }}>❌ {error}</p>;
	}

	

	return (
		<div className="precios-escala-page">
			<header className="page-header">
				<button 
					onClick={() => safeNavigate('/inventario')} 
					className="btn-back-header"
				>
					← Volver al Menú de Inventario
				</button>
				<div className="header-content">
					<h1>💰 Precios por Escala</h1>
					<p className="header-subtitle">
						Configura precios según cantidad o volumen de compra
					</p>
				</div>
				
				{view === 'list' && (
					<div className="header-actions">
						<button
							className="btn btn-primary"
							onClick={() => setView('configure')}
						>
							⚙️ Configurar Escalas
						</button>
					</div>
				)}
			</header>

			<div className="page-content">
				{/* TODO: Implementar vista según el estado 'view' */}
				{view === 'list' && (
					<div>
						<div className="header-actions">
							<button
								className="btn-primary"
								onClick={() => setOpenCrear(true)}
								disabled={hasPendingChanges || saving}
							>
								➕ Alta almacén
							</button>
							
							<button
								className="btn-primary"
								onClick={() => setOpenEliminar(true)}
								disabled={hasPendingChanges || saving}
							>
								➖ Baja almacén
							</button>

							<button
								className={editable ? "btn-secondary" : "btn-primary"}
								onClick={() => saveChanges(true)}
								disabled={editable || !hasPendingChanges || saving}
							>
								📑 Guardar y Expandir Mod.
							</button>

							<button
								className={editable ? "btn-secondary" : "btn-primary"}
								onClick={() => saveChanges(false)}
								disabled={editable || !hasPendingChanges || saving}
							>
								🗂️ Guardar S/Expandir Mod.
							</button>
							
							<button
								className="btn-primary"
								onClick={toggleEditable}
								disabled={saving}
							>
								{editable ? "🔒 Bloquear edición" : "🛠️ Modificar alta"}
							</button>


						</div>
						<div className="actions">
							{saveError && <p role="alert">{saveError}</p>}
							{saveMessage && <p role="status">{saveMessage}</p>}

							<DataTable
								columns={[
									{ key: "id", label: "Almacen", type: "text", readOnly: true },
									{ key: "aplicacion_nube", label: "Aplicación Nube", type: "select", options: ["CONCENTRADO", "DESCONCENTRADO"] },
									{ key: "master_nube", label: "Su Master Nube", type: "text" },
									{ key: "master_local", label: "Su Master Local", type: "text" },
									{ key: "estado", label: "Estado", type: "boolean" },
									{ key: "peindiexp", label: "Ind/Exp", type: "text" },
									{ key: "fecha", label: "Fecha", type: "date" },
									{ key: "escala1", label: "Escala 1", type: "number" },
									{ key: "ganancia1", label: "Ganancia 1", type: "number"},
									{ key: "escala2", label: "Escala 2", type: "number"},
									{ key: "ganancia2", label: "Ganancia 2", type: "number"},
									{ key: "escala3", label: "Escala 3", type: "number"},
									{ key: "ganancia3", label: "Ganancia 3", type: "number"},
									{ key: "escala4", label: "Escala 4", type: "number"},
									{ key: "ganancia4", label: "Ganancia 4", type: "number"},
									{ key: "escala5", label: "Escala 5", type: "number"},
									{ key: "ganancia5", label: "Ganancia 5", type: "number"},
									{ key: "escala6", label: "Escala 6", type: "number"},
									{ key: "ganancia6", label: "Ganancia 6", type: "number"},
									{ key: "escala7", label: "Escala 7", type: "number"},
									{ key: "ganancia7", label: "Ganancia 7", type: "number"},
									{ key: "escala8", label: "Escala 8", type: "number"},
									{ key: "ganancia8", label: "Ganancia 8", type: "number"},
									{ key: "escala9", label: "Escala 9", type: "number"},
									{ key: "ganancia9", label: "Ganancia 9", type: "number"},
									{ key: "escala10", label: "Escala 10", type: "number"},
									{ key: "ganancia10", label: "Ganancia 10", type: "number"},
									{ key: "monedero1", label: "Monedero 1", type: "number"},
									{ key: "monedero2", label: "Monedero 2", type: "number"},
									{ key: "monedero3", label: "Monedero 3", type: "number"},
									{ key: "monedero4", label: "Monedero 4", type: "number"},
									{ key: "monedero5", label: "Monedero 5", type: "number"},
									{ key: "monedero6", label: "Monedero 6", type: "number"},
									{ key: "monedero7", label: "Monedero 7", type: "number"},
									{ key: "monedero8", label: "Monedero 8", type: "number"},
									{ key: "monedero9", label: "Monedero 9", type: "number"},
									{ key: "monedero10", label: "Monedero 10", type: "number"},
								]}
								data={rows}
								editable={editable}
								onChange={handleTableChange}
							/>

							<div className="footer-actions">
								<SmallInfoCard
									title="Total de almacenes"
									icon="📈"
									value={totalAlmacenes}
								/>
								
								<SmallInfoCard
									title="Escalas configuradas"
									icon="💰" 
									value="---"
								/>
								
								<SmallInfoCard
									title="Estado del sistema"
									icon="⚙️"
									value="Activo"
									valueColor="#28a745"
								/>

							</div>
							
							<AlmacenModal
								isOpen={openCrear}
								onClose={() => setOpenCrear(false)}
								question="Ingresa el identificador del nuevo almacén:"
								inputType="text"
								confirmText='¿Seguro que deseas crear el nuevo almacén?'
								transform="uppercase"
								apiCall={api.crearAlmacen}
								action={refresh}
							/>

							<AlmacenModal
								isOpen={openEliminar}
								onClose={() => setOpenEliminar(false)}
								question="Ingresa el identificador del almacén a eliminar:"
								inputType="select"
								options={rows.map(r => ({ value: r.id, label: r.id }))}
								confirmText='¿Seguro que deseas eliminar el almacén?'
								transform="uppercase"
								apiCall={api.eliminarAlmacen}
								action={refresh}
							/>

						</div>
					</div>
				)}
				
				{view === 'configure' && (
					<div className="placeholder">
						<p>⚙️ Aquí irá el formulario de escalas (EscalaForm)</p>
						<p>Estructura:</p>
						<ul style={{ textAlign: 'left', display: 'inline-block' }}>
							<li>Seleccionar artículo</li>
							<li>Agregar rangos: Desde - Hasta - Precio</li>
							<li>Validar que no se traslapen rangos</li>
							<li>Guardar múltiples escalas</li>
						</ul>
						<br />
						<button 
							className="btn btn-secondary"
							onClick={() => setView('list')}
						>
							Cancelar
						</button>
					</div>
				)}
			</div>
		</div>
	);
}
