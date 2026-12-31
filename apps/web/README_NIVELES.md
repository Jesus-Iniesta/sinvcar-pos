# 🎯 Módulo de Gestión de Niveles de Usuario

## Descripción

Sistema completo para administrar niveles de usuario, mostrando cada nivel con su código, descripción y usuarios asignados. Incluye funcionalidades para crear, editar y eliminar niveles.

## ✨ Características Principales

### 1. Lista de Niveles
- **Vista de tarjetas** con diseño moderno
- **Información de cada nivel**:
  - Código del nivel (2 caracteres)
  - Descripción del nivel
  - Cantidad de usuarios asignados
  - Lista expandible de usuarios
- **Estadísticas en tiempo real**
- **Acciones por nivel**: Editar y Eliminar

### 2. Vista de Usuarios por Nivel
- **Lista expandible/contraíble** de usuarios
- **Avatar circular** con inicial del nombre
- **Información del usuario**: Nombre completo y username
- **Estado visual**: 🟢 Activo / 🔴 Inactivo
- **Diseño responsivo** con scroll personalizado

### 3. Crear Nivel
- **Formulario simple** con 2 campos
- **Validaciones en tiempo real**:
  - Código: Máximo 2 caracteres, único
  - Descripción: Máximo 150 caracteres
- **Información contextual** sobre el uso de niveles
- **Contador de caracteres** en descripción

### 4. Editar Nivel
- **Mismos campos** que creación
- **Código bloqueado** (no editable)
- **Validaciones automáticas**
- **Actualización en tiempo real**

### 5. Eliminar Nivel
- **Validación de seguridad**: No se puede eliminar si tiene usuarios
- **Confirmación requerida** antes de eliminar
- **Botón deshabilitado** visualmente si tiene usuarios
- **Mensajes informativos** al usuario

## 🔐 Control de Acceso

### Permiso Requerido: Tarea 011
- **Descripción**: Gestión de Niveles
- **Restricción**: Si el usuario no tiene este permiso:
  - No ve el botón "🎯 Niveles" en el dashboard
  - No puede acceder a `/niveles`
  - Ve pantalla de "Acceso Denegado" si intenta acceder directamente

## 📁 Estructura de Archivos

### Componentes
```
frontend/src/
├── pages/
│   └── Niveles.jsx                    # Página principal con control de vistas
├── components/
│   └── niveles/
│       ├── NivelesList.jsx            # Lista de niveles con usuarios
│       └── NivelForm.jsx              # Formulario crear/editar
└── styles/
    └── niveles/
        ├── Niveles.css                # Estilos de página principal
        ├── NivelesList.css            # Estilos de lista de niveles
        └── NivelForm.css              # Estilos del formulario
```

### Rutas
- **`/niveles`**: Página principal protegida

## 🎨 Diseño Visual

### Tarjeta de Nivel
```
┌────────────────────────────────────┐
│  [01]  Administrador      3 usuarios│ ← Header con gradiente
├────────────────────────────────────┤
│  ▶ Ver usuarios                     │
│  ┌──────────────────────────────┐  │
│  │ [A] Admin Usuario    🟢      │  │ ← Lista expandible
│  │     @admin                   │  │
│  ├──────────────────────────────┤  │
│  │ [J] Juan Pérez       🟢      │  │
│  │     @juan.perez              │  │
│  └──────────────────────────────┘  │
├────────────────────────────────────┤
│  [✏️ Editar]  [🗑️ Eliminar]        │ ← Acciones
└────────────────────────────────────┘
```

### Formulario de Nivel
```
┌────────────────────────────────────┐
│  ➕ Nuevo Nivel                     │
│  Completa los datos...              │
├────────────────────────────────────┤
│  Código del Nivel *                │
│  [01]                              │
│                                    │
│  Descripción del Nivel *           │
│  [Administrador del Sistema______]│
│  (0/150 caracteres)                │
│                                    │
│  ℹ️ Información Importante          │
│  • El código debe ser único        │
│  • No se puede eliminar si tiene   │
│    usuarios                        │
│                                    │
│  [💾 Crear Nivel]  [✕ Cancelar]   │
└────────────────────────────────────┘
```

## 🔄 Flujos de Usuario

### Crear Nivel
1. Usuario hace clic en "➕ Nuevo Nivel"
2. Se muestra formulario vacío
3. Usuario ingresa código (2 caracteres)
4. Usuario ingresa descripción (hasta 150 caracteres)
5. Sistema valida en tiempo real
6. Usuario hace clic en "Crear Nivel"
7. Sistema valida y envía POST a `/api/niveles-usuario/`
8. Muestra mensaje de éxito
9. Vuelve a la lista actualizada

### Editar Nivel
1. Usuario hace clic en "✏️ Editar" en una tarjeta
2. Se muestra formulario con datos precargados
3. Campo código está deshabilitado (no editable)
4. Usuario modifica descripción
5. Usuario hace clic en "Actualizar Nivel"
6. Sistema valida y envía PATCH a `/api/niveles-usuario/{id}/`
7. Muestra mensaje de éxito
8. Vuelve a la lista actualizada

### Eliminar Nivel
1. Usuario hace clic en "🗑️ Eliminar"
2. Sistema verifica si tiene usuarios asignados
3. **Si tiene usuarios**: Muestra alerta y no permite eliminar
4. **Si no tiene usuarios**: Muestra confirmación
5. Usuario confirma eliminación
6. Sistema envía DELETE a `/api/niveles-usuario/{id}/`
7. Muestra mensaje de éxito
8. Actualiza lista

### Ver Usuarios de un Nivel
1. Usuario hace clic en "▶ Ver usuarios"
2. Lista se expande mostrando usuarios
3. Cada usuario muestra:
   - Avatar con inicial
   - Nombre completo
   - Username (@usuario)
   - Estado (activo/inactivo)
4. Usuario puede hacer clic nuevamente para contraer

## 📊 Modelo de Datos

### Tabla: escnivus
```sql
cnuclave    VARCHAR(2)   PRIMARY KEY
cnudescri   VARCHAR(150) NOT NULL
```

### Relaciones
- **escusuar.cunivusu** → **escnivus.cnuclave** (ForeignKey)
  - Un nivel puede tener múltiples usuarios
  - Un usuario tiene un solo nivel

## 📡 Endpoints API

### GET `/api/niveles-usuario/`
Obtiene todos los niveles.

**Response:**
```json
[
  {
    "nvlclave": "01",
    "nvldescr": "Administrador"
  },
  {
    "nvlclave": "02",
    "nvldescr": "Vendedor"
  }
]
```

### GET `/api/niveles-usuario/{id}/`
Obtiene un nivel específico.

**Response:**
```json
{
  "nvlclave": "01",
  "nvldescr": "Administrador"
}
```

### POST `/api/niveles-usuario/`
Crea un nuevo nivel.

**Request:**
```json
{
  "nvlclave": "03",
  "nvldescr": "Supervisor"
}
```

### PATCH `/api/niveles-usuario/{id}/`
Actualiza un nivel (solo descripción).

**Request:**
```json
{
  "nvldescr": "Administrador del Sistema"
}
```

### DELETE `/api/niveles-usuario/{id}/`
Elimina un nivel (solo si no tiene usuarios).

## ✅ Validaciones

### Frontend
1. **Código del nivel**:
   - Requerido
   - Máximo 2 caracteres
   - Solo se puede establecer al crear
   - Validación en tiempo real

2. **Descripción**:
   - Requerida
   - Máximo 150 caracteres
   - Contador visible
   - Validación en tiempo real

3. **Eliminación**:
   - Botón deshabilitado si tiene usuarios
   - Mensaje informativo
   - Confirmación requerida

### Backend
1. **Código único**: Django valida en la base de datos
2. **Integridad referencial**: No permite eliminar si tiene usuarios (ForeignKey)
3. **Longitud de campos**: Validación automática del modelo

## 🎯 Estados de Componentes

### Niveles.jsx
```javascript
{
  view: 'list' | 'create' | 'edit',
  selectedNivel: null | { nvlclave, nvldescr }
}
```

### NivelesList.jsx
```javascript
{
  niveles: Array,
  nivelesConUsuarios: Array,  // Niveles con usuarios agrupados
  loading: boolean,
  error: string | null,
  expandedNivel: string | null  // Código del nivel expandido
}
```

### NivelForm.jsx
```javascript
{
  formData: {
    nvlclave: string,
    nvldescr: string
  },
  loading: boolean,
  errors: {
    nvlclave?: string,
    nvldescr?: string
  }
}
```

## 🚀 Integración con Usuarios

El módulo se integra automáticamente con el módulo de usuarios:

1. **Al listar niveles**: Cuenta y muestra usuarios por nivel
2. **Al crear usuario**: Puede seleccionar el nivel
3. **Al editar usuario**: Puede cambiar el nivel (si tiene permiso 011)
4. **Validación**: No permite eliminar niveles con usuarios

## 📱 Responsive Design

### Desktop (> 768px)
- Grid de 3 columnas para tarjetas
- Botones horizontales
- Lista de usuarios con scroll

### Tablet (768px - 480px)
- Grid de 2 columnas
- Botones ajustados
- Tarjetas más compactas

### Mobile (< 480px)
- Grid de 1 columna
- Botones apilados verticalmente
- Avatares más pequeños
- Formulario de ancho completo

## 🎨 Paleta de Colores

- **Primario**: Gradiente morado (#667eea → #764ba2)
- **Header de tarjeta**: Gradiente morado con overlay
- **Badges**: Fondo semitransparente con blur
- **Botón editar**: Azul morado (#667eea)
- **Botón eliminar**: Rojo (#e74c3c)
- **Estado activo**: Verde (#2ecc71)
- **Estado inactivo**: Rojo (#e74c3c)

## ⚡ Optimizaciones

1. **Carga única**: Los datos se cargan una vez al montar
2. **Agrupación eficiente**: Usuarios agrupados por nivel en memoria
3. **Expansión local**: No hace peticiones adicionales al expandir
4. **Validaciones en tiempo real**: Feedback inmediato al usuario
5. **Lazy loading**: Componente cargado bajo demanda

## 🧪 Testing Checklist

- [ ] Listar todos los niveles correctamente
- [ ] Mostrar cantidad de usuarios por nivel
- [ ] Expandir/contraer lista de usuarios
- [ ] Crear nuevo nivel con validaciones
- [ ] Editar descripción de nivel existente
- [ ] Código deshabilitado en edición
- [ ] No permitir eliminar nivel con usuarios
- [ ] Permitir eliminar nivel sin usuarios
- [ ] Confirmar eliminación antes de proceder
- [ ] Validación de acceso con permiso 011
- [ ] Botón en dashboard solo visible con permiso
- [ ] Responsive en móvil y tablet
- [ ] Contador de caracteres funcionando
- [ ] Mensajes de error claros
- [ ] Actualización automática de lista

## 🔮 Mejoras Futuras

1. **Filtros y búsqueda**: Buscar niveles por código o descripción
2. **Ordenamiento**: Por código, nombre o cantidad de usuarios
3. **Exportar**: Lista de niveles y usuarios en CSV/PDF
4. **Permisos por nivel**: Asignar permisos a nivel completo
5. **Historial**: Ver cambios históricos de niveles
6. **Iconos personalizados**: Asignar icono a cada nivel
7. **Colores personalizados**: Color distintivo por nivel
8. **Migración de usuarios**: Cambiar usuarios de nivel masivamente

## 📚 Referencias

- **Página principal**: `/frontend/src/pages/Niveles.jsx`
- **Lista**: `/frontend/src/components/niveles/NivelesList.jsx`
- **Formulario**: `/frontend/src/components/niveles/NivelForm.jsx`
- **API**: `/frontend/src/api/index.js` (nivelesAPI)
- **Modelo backend**: `/backend/apps/usuarios/models.py` (escnivus)
- **Permisos**: Tarea 011 - Gestión de Niveles
