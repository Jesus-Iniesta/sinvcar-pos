import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, PublicRoute } from '../auth/ProtectedRoute';
import ProtectedByPermiso from '../components/ProtectedByPermiso';

// Pages - lazy loading
import { lazy, Suspense } from 'react';

const Login = lazy(() => import('../pages/Login'));
const Dashboard = lazy(() => import('../pages/Dashboard'));
const Perfil = lazy(() => import('../pages/Perfil'));

// Inventarios
const Inventario = lazy(() => import('../pages/Inventario'));
const Articulos = lazy(() => import('../pages/Articulos'));
const PreciosEscala = lazy(() => import('../pages/PreciosEscala'));
const InventarioFisico = lazy(() => import('../pages/InventarioFisico'));

// Compras
const Compras = lazy(() => import('../pages/Compras'));
const Cotizaciones = lazy(() => import('../pages/Cotizaciones'));
const Transferencias = lazy(() => import('../pages/Transferencias'));

// Ventas
const Ventas = lazy(() => import('../pages/Ventas'));
const Devoluciones = lazy(() => import('../pages/Devoluciones'));
const Divisas = lazy(() => import('../pages/Divisas'));
const FacturaElectronica = lazy(() => import('../pages/FacturaElectronica'));

// Manufactura (eager – evita flash de layout al navegar)
import Manufactura from '../pages/Manufactura';

// Flujo de Efectivo
const PagoCompras = lazy(() => import('../pages/PagoCompras'));
const RetiroEfectivo = lazy(() => import('../pages/RetiroEfectivo'));
const GastosCaja = lazy(() => import('../pages/GastosCaja'));
const Prestamos = lazy(() => import('../pages/Prestamos'));
const Acreedores = lazy(() => import('../pages/Acreedores'));

// Catálogos
const Proveedores = lazy(() => import('../pages/Proveedores'));
const Clientes = lazy(() => import('../pages/Clientes'));
const Gastos = lazy(() => import('../pages/Gastos'));
const ConceptosGastos = lazy(() => import('../pages/ConceptosGastos'));
const Procesos = lazy(() => import('../pages/Procesos'));
const Hacienda = lazy(() => import('../pages/Hacienda'));
const Empleados = lazy(() => import('../pages/Empleados'));

// Prenotas
const Prenotas = lazy(() => import('../pages/Prenotas'));

// Estadística de Ventas
const EstadisticaVentas = lazy(() => import('../pages/EstadisticaVentas'));

// Administración
const GastosAdministrativos = lazy(() => import('../pages/GastosAdministrativos'));
const DepuracionProveedores = lazy(() => import('../pages/DepuracionProveedores'));

// Usuarios
const Usuarios = lazy(() => import('../pages/Usuarios'));
const Niveles = lazy(() => import('../pages/Niveles'));
const Tareas = lazy(() => import('../pages/Tareas'));

// Monitoreo de sincronización
const Monitoreo = lazy(() => import('../pages/Monitoreo/Monitoreo'));

// Loading component
const Loading = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
    <div>Cargando...</div>
  </div>
);

export const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          {/* Rutas públicas */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          {/* Rutas protegidas */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/perfil"
            element={
              <ProtectedRoute>
                <Perfil />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/menu"
            element={
              <ProtectedRoute>
                <Inventario />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/articulos"
            element={
              <ProtectedRoute>
                <Articulos />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/precios-escala"
            element={
              <ProtectedRoute>
                <PreciosEscala />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/proveedores"
            element={
              <ProtectedRoute>
                <Proveedores />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/compras"
            element={
              <ProtectedRoute>
                <Compras />
              </ProtectedRoute>
            }
          />
          
          {/* Inventarios */}
          <Route path="/inventario-fisico" element={<ProtectedRoute><InventarioFisico /></ProtectedRoute>} />
          
          {/* Compras */}
          <Route path="/cotizaciones" element={<ProtectedRoute><Cotizaciones /></ProtectedRoute>} />
          <Route path="/transferencias" element={<ProtectedRoute><Transferencias /></ProtectedRoute>} />
          
          {/* Ventas */}
          <Route path="/ventas" element={<ProtectedRoute><Ventas /></ProtectedRoute>} />
          <Route path="/devoluciones" element={<ProtectedRoute><Devoluciones /></ProtectedRoute>} />
          <Route path="/divisas" element={<ProtectedRoute><Divisas /></ProtectedRoute>} />
          <Route
            path="/factura"
            element={
              <ProtectedRoute>
                <ProtectedByPermiso tareaRequerida="015">
                  <FacturaElectronica />
                </ProtectedByPermiso>
              </ProtectedRoute>
            }
          />
          
          {/* Manufactura */}
          <Route path="/manufactura" element={<ProtectedRoute><Manufactura /></ProtectedRoute>} />
          
          {/* Flujo de Efectivo */}
          <Route path="/pago-compras" element={<ProtectedRoute><PagoCompras /></ProtectedRoute>} />
          <Route path="/retiro-efectivo" element={<ProtectedRoute><RetiroEfectivo /></ProtectedRoute>} />
          <Route path="/gastos-caja" element={<ProtectedRoute><GastosCaja /></ProtectedRoute>} />
          <Route path="/prestamos" element={<ProtectedRoute><Prestamos /></ProtectedRoute>} />
          <Route path="/acreedores" element={<ProtectedRoute><Acreedores /></ProtectedRoute>} />
          
          {/* Catálogos */}
          <Route path="/clientes" element={<ProtectedRoute><Clientes /></ProtectedRoute>} />
          <Route path="/gastos" element={<ProtectedRoute><Gastos /></ProtectedRoute>} />
          <Route path="/conceptos-gastos" element={<ProtectedRoute><ConceptosGastos /></ProtectedRoute>} />
          <Route path="/procesos" element={<ProtectedRoute><Procesos /></ProtectedRoute>} />
          <Route path="/hacienda" element={<ProtectedRoute><Hacienda /></ProtectedRoute>} />
          <Route path="/empleados" element={<ProtectedRoute><Empleados /></ProtectedRoute>} />
          
          {/* Prenotas */}
          <Route path="/prenotas" element={<ProtectedRoute><Prenotas /></ProtectedRoute>} />

          {/* Estadística de Ventas */}
          <Route path="/estadistica-ventas" element={<ProtectedRoute><EstadisticaVentas /></ProtectedRoute>} />
          
          {/* Administración */}
          <Route path="/gastos-administrativos" element={<ProtectedRoute><GastosAdministrativos /></ProtectedRoute>} />
          <Route path="/depuracion-proveedores" element={<ProtectedRoute><DepuracionProveedores /></ProtectedRoute>} />
          
          {/* Usuarios */}
          <Route
            path="/usuarios"
            element={
              <ProtectedRoute>
                <Usuarios />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/niveles"
            element={
              <ProtectedRoute>
                <Niveles />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/tareas"
            element={
              <ProtectedRoute>
                <Tareas />
              </ProtectedRoute>
            }
          />

          <Route
            path="/monitoreo"
            element={
              <ProtectedRoute>
                <Monitoreo />
              </ProtectedRoute>
            }
          />

          {/* Redirecciones */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};
