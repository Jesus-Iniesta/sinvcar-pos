# 👤 Módulo de Perfil de Usuario

## Descripción

Página completa de perfil de usuario que permite visualizar y editar información personal, cambiar contraseña, y ver datos de la cuenta.

## ✨ Características

### 1. Visualización del Perfil
- **Avatar con inicial**: Círculo con la primera letra del nombre
- **Información personal**: Nombre, apellidos, email, teléfono
- **Datos de cuenta**: Código de usuario, nivel, fecha de ingreso, último acceso
- **Estado**: Badge visual (Activo/Inactivo)

### 2. Edición de Datos
- Modo edición con validaciones en tiempo real
- Campos editables:
  - Nombre (requerido)
  - Apellidos
  - Email (requerido, con validación de formato)
  - Teléfono
- Botones Guardar/Cancelar

### 3. Cambio de Contraseña
- Modal dedicado para cambiar contraseña
- Requiere contraseña actual
- Validación de coincidencia de nuevas contraseñas
- Mínimo 6 caracteres

### 4. Dashboard Mejorado
- **Avatar circular** con inicial del usuario
- **Nombre completo** del usuario
- **Nivel de usuario** (ej: "Administrador", "Vendedor")
- **Botón de perfil** (👤) para acceso rápido
- **Validación de permisos**: Botón de usuarios solo visible si tiene permiso 009

## 📁 Archivos Creados/Modificados

### Nuevos Archivos
1. **`/frontend/src/pages/Perfil.jsx`**
   - Componente principal del perfil
   - Gestión de estados (ver, editar, cambiar contraseña)
   - Integración con API

2. **`/frontend/src/styles/Perfil.css`**
   - Estilos del perfil con diseño moderno
   - Gradientes morados
   - Totalmente responsive
   - Modal para cambio de contraseña

### Archivos Modificados
1. **`/frontend/src/pages/Dashboard.jsx`**
   - Integración de datos del usuario con `usuariosAPI.getMe()`
   - Componente de avatar y nombre
   - Botón de perfil
   - Validación de permisos para módulo de usuarios

2. **`/frontend/src/styles/Dashboard.css`**
   - Estilos para avatar circular
   - Nuevos estilos para información de usuario
   - Botón de perfil circular
   - Media queries mejoradas

3. **`/frontend/src/routes/index.jsx`**
   - Nueva ruta `/perfil` protegida

4. **`/frontend/src/store/authStore.js`**
   - Nueva función `updateUser()` para actualizar datos del usuario en el store

## 🎨 Diseño

### Paleta de Colores
- **Primario**: Gradiente morado (#667eea → #764ba2)
- **Secundario**: Gris claro (#f8f9fa)
- **Texto**: #333 (títulos), #666 (labels)
- **Activo**: Verde (#2ecc71)
- **Inactivo**: Rojo (#e74c3c)

### Layout del Perfil
```
┌─────────────────────────────────────────┐
│  ← Volver al Dashboard   👤 Mi Perfil   │
├─────────────────┬───────────────────────┤
│                 │                       │
│   [Avatar]      │  Información Personal │
│                 │  ┌─────────────────┐ │
│   Nombre        │  │ Código: 000001  │ │
│   @username     │  │ Nivel: Admin    │ │
│   🟢 Activo     │  │ Nombre: [edit]  │ │
│                 │  │ Email:  [edit]  │ │
│                 │  └─────────────────┘ │
│                 │                       │
│                 │  Información de Cuenta│
│                 │  ┌─────────────────┐ │
│                 │  │ Fecha ingreso   │ │
│                 │  │ Último acceso   │ │
│                 │  └─────────────────┘ │
│                 │                       │
│                 │  [✏️ Editar] [🔑 Pass]│
└─────────────────┴───────────────────────┘
```

### Header del Dashboard
```
┌──────────────────────────────────────────────────┐
│  Dashboard - Canarios Tienda                     │
│                                                  │
│  [Avatar] Nombre Usuario      [👤] [Cerrar]     │
│           Nivel Usuario                          │
└──────────────────────────────────────────────────┘
```

## 🔄 Flujo de Usuario

### Ver Perfil
1. Usuario hace clic en botón 👤 en el dashboard
2. Navega a `/perfil`
3. Se cargan datos con `usuariosAPI.getMe()`
4. Se muestra información en layout de 2 columnas

### Editar Perfil
1. Usuario hace clic en "✏️ Editar Perfil"
2. Campos se vuelven editables (excepto código y nivel)
3. Usuario modifica datos
4. Hace clic en "💾 Guardar Cambios"
5. Se validan datos
6. Se envía PUT a `/api/usuarios/{id}/`
7. Se actualiza vista y store
8. Se muestra mensaje de éxito

### Cambiar Contraseña
1. Usuario hace clic en "🔑 Cambiar Contraseña"
2. Se abre modal con 3 campos
3. Usuario ingresa contraseñas
4. Se valida formato y coincidencia
5. Se envía POST a `/api/usuarios/{id}/cambiar_password/`
6. Se cierra modal
7. Se muestra mensaje de éxito

## 🔒 Validaciones

### Perfil
- **Nombre**: Requerido, no puede estar vacío
- **Email**: Requerido, formato de email válido (`/\S+@\S+\.\S+/`)

### Contraseña
- **Contraseña actual**: Requerida
- **Nueva contraseña**: Requerida, mínimo 6 caracteres
- **Confirmar contraseña**: Debe coincidir con nueva contraseña

## 📡 Endpoints Utilizados

### GET `/api/usuarios/me/`
Obtiene datos del usuario autenticado actual.

**Response:**
```json
{
  "usuclave": "000001",
  "usuusuar": "admin",
  "usunombr": "Administrador",
  "usuapell": "Sistema",
  "usuemail": "admin@canarios.com",
  "usutelef": "1234567890",
  "codnive": "01",
  "nivel_nombre": "Administrador",
  "usuactiv": true,
  "usufecing": "2025-01-01T00:00:00Z",
  "usuultac": "2025-12-30T10:30:00Z"
}
```

### PUT `/api/usuarios/{id}/`
Actualiza datos del usuario.

**Request:**
```json
{
  "usunombr": "Nuevo Nombre",
  "usuapell": "Nuevos Apellidos",
  "usuemail": "nuevo@email.com",
  "usutelef": "9876543210"
}
```

### POST `/api/usuarios/{id}/cambiar_password/`
Cambia la contraseña del usuario.

**Request:**
```json
{
  "password_actual": "actual123",
  "password_nueva": "nueva123",
  "password_confirmar": "nueva123"
}
```

## 🎯 Integración con Sistema de Permisos

El dashboard ahora valida permisos antes de mostrar módulos:

```javascript
{hasPermiso('009') && (
  <button onClick={() => navigate('/usuarios')}>👥 Usuarios</button>
)}
```

- **Tarea 009 requerida**: Para acceder al módulo de usuarios
- Si no tiene el permiso, el botón no se muestra en el dashboard

## 🚀 Uso

### Acceder al Perfil
```javascript
// Desde cualquier componente
import { useNavigate } from 'react-router-dom';

const navigate = useNavigate();
navigate('/perfil');
```

### Actualizar Usuario en Store
```javascript
import { useAuthStore } from '../store/authStore';

const { updateUser } = useAuthStore();

// Después de actualizar perfil
updateUser(nuevosDatosUsuario);
```

### Obtener Datos del Usuario
```javascript
import { useAuthStore } from '../store/authStore';

const { user } = useAuthStore();
console.log(user.usunombr); // Nombre del usuario
console.log(user.nivel_nombre); // Nivel del usuario
```

## 📱 Responsive

### Desktop (> 768px)
- Layout de 2 columnas
- Avatar lateral izquierdo
- Información en columna derecha

### Tablet (768px - 480px)
- Layout de 1 columna
- Avatar arriba
- Información abajo
- Grid de 2 columnas para datos

### Mobile (< 480px)
- Layout completamente vertical
- Grid de 1 columna
- Botones de ancho completo

## ✅ Testing Checklist

- [ ] Cargar perfil correctamente
- [ ] Editar nombre y guardar
- [ ] Editar email y validar formato
- [ ] Cambiar contraseña con validaciones
- [ ] Cancelar edición restaura datos
- [ ] Modal de contraseña se cierra correctamente
- [ ] Dashboard muestra nombre y nivel
- [ ] Avatar muestra inicial correcta
- [ ] Botón de perfil navega correctamente
- [ ] Responsive en mobile
- [ ] Botón de usuarios solo visible con permiso 009

## 🔮 Mejoras Futuras

1. **Subir foto de perfil** (actualmente solo inicial)
2. **Historial de cambios** (log de modificaciones)
3. **Preferencias de usuario** (tema, idioma, notificaciones)
4. **Sesiones activas** (ver dispositivos conectados)
5. **Autenticación de 2 factores** (2FA)
6. **Exportar datos** (GDPR compliance)
7. **Eliminar cuenta** (con confirmación)

## 📚 Referencias

- **Componente**: `/frontend/src/pages/Perfil.jsx`
- **Estilos**: `/frontend/src/styles/Perfil.css`
- **Dashboard**: `/frontend/src/pages/Dashboard.jsx`
- **API**: `/frontend/src/api/index.js` (usuariosAPI)
- **Store**: `/frontend/src/store/authStore.js`
