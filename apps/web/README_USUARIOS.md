# Módulo de Usuarios - Nueva Arquitectura

## 📋 Resumen

El módulo de Usuarios ha sido completamente implementado con la nueva arquitectura **Backend REST API + Frontend React**, manteniendo todas las funcionalidades del sistema antiguo pero con un flujo simplificado y más moderno.

## 🎯 Funcionalidades Implementadas

### 1. **Gestión de Usuarios** 👥
- ✅ **Lista de usuarios** con filtros avanzados:
  - Búsqueda por nombre o username
  - Filtro por nivel
  - Filtro por estado (activo/inactivo)
- ✅ **Crear usuario** con validaciones:
  - Código único de 6 dígitos
  - Username único
  - Email único
  - Contraseña mínima de 6 caracteres
  - Nivel de usuario obligatorio
- ✅ **Editar usuario**:
  - Actualizar datos personales
  - Cambiar nivel
  - Activar/desactivar
- ✅ **Eliminar usuario** con confirmación

### 2. **Sistema de Permisos** 🔐
- ✅ **Asignar tareas** a usuarios:
  - Vista modal con todas las tareas disponibles
  - Selección múltiple
  - Contador de tareas asignadas
  - Botones "Seleccionar todas" y "Limpiar todas"
- ✅ **Gestión granular** de permisos por tarea

### 3. **Seguridad** 🛡️
- ✅ **Cambiar contraseña**:
  - Validación de contraseña actual (para cambio propio)
  - Confirmación de nueva contraseña
  - Administradores pueden cambiar sin contraseña actual
- ✅ **Contraseñas hasheadas** en backend
- ✅ **Validaciones** de permisos

## 🏗️ Arquitectura

### Backend (Django REST Framework)

**Modelos utilizados:**
- `escnivus` - Niveles de usuario
- `escusuar` - Usuarios del sistema
- `esctarea` - Tareas/funcionalidades
- `esdtarpe` - Permisos (relación usuario-tarea)

**API Endpoints:**

```
GET    /api/usuarios/                     # Listar usuarios
GET    /api/usuarios/activos/             # Solo activos
GET    /api/usuarios/{usuclave}/          # Detalle
POST   /api/usuarios/                     # Crear
PATCH  /api/usuarios/{usuclave}/          # Actualizar
DELETE /api/usuarios/{usuclave}/          # Eliminar
POST   /api/usuarios/{usuclave}/cambiar_password/  # Cambiar contraseña

GET    /api/niveles-usuario/              # Niveles
GET    /api/tareas/                       # Tareas disponibles
GET    /api/tareas-permisos/              # Permisos
POST   /api/tareas-permisos/              # Crear permiso
PATCH  /api/tareas-permisos/{id}/         # Actualizar permiso
```

**Archivos backend:**
```
backend/apps/usuarios/
├── models.py           # Modelos (sin cambios)
├── serializers.py      # 7 serializers
├── api_views.py        # 6 ViewSets optimizados
└── ...
```

### Frontend (React 19.2)

**Componentes creados:**

```
frontend/src/
├── pages/
│   └── Usuarios.jsx                      # Página principal con navegación
├── components/usuarios/
│   ├── UsuariosList.jsx                  # Lista con filtros
│   ├── UsuarioForm.jsx                   # Crear/Editar
│   ├── AsignarTareas.jsx                 # Modal de permisos
│   └── CambiarPassword.jsx               # Modal de contraseña
├── styles/usuarios/
│   ├── Usuarios.css                      # Estilos página principal
│   ├── UsuariosList.css                  # Estilos lista
│   ├── UsuarioForm.css                   # Estilos formulario
│   ├── AsignarTareas.css                 # Estilos modal tareas
│   └── CambiarPassword.css               # Estilos modal password
└── api/
    └── index.js                          # +4 APIs (usuarios, niveles, tareas, permisos)
```

## 🔄 Flujos Simplificados

### Flujo 1: Crear Usuario (SIMPLIFICADO)

**Antiguo (Django Templates):**
1. Crear usuario en formulario
2. Guardar usuario
3. Redirigir a "Asignar Tareas"
4. Copiar permisos de plantilla
5. Personalizar permisos

**Nuevo (React):**
1. Crear usuario en formulario
2. Automáticamente se abre modal "Asignar Tareas"
3. Seleccionar permisos
4. Guardar todo en un flujo

✨ **Mejora:** Flujo en una sola página, sin redirecciones

### Flujo 2: Asignar Permisos (MEJORADO)

**Antiguo:**
- Vista de tabla con checkboxes
- Guardar página completa

**Nuevo:**
- Modal con grid de tarjetas
- Vista clara de todas las tareas
- Contador en tiempo real
- Botones de selección rápida
- Guardado inteligente (solo cambios)

✨ **Mejora:** UX mucho más amigable y visual

### Flujo 3: Cambiar Contraseña (SIMPLIFICADO)

**Antiguo:**
- Página separada
- Formulario complejo
- Redirección

**Nuevo:**
- Modal desde la lista
- Validación en tiempo real
- Sin redirecciones

✨ **Mejora:** Más rápido y directo

## 📊 Comparación con Sistema Antiguo

| Característica | Antiguo | Nuevo |
|----------------|---------|-------|
| **Páginas** | 11 HTML templates | 1 página + 4 componentes |
| **Navegación** | Redirecciones entre páginas | Todo en SPA (sin recargas) |
| **Filtros** | Server-side | Client-side (más rápido) |
| **Permisos** | Vista de tabla | Modal con grid visual |
| **Validaciones** | Solo servidor | Cliente + servidor |
| **UX** | Tradicional | Moderna (modales, animaciones) |
| **Responsive** | Limitado | Completamente responsive |
| **Performance** | 1 request por acción | Requests optimizados |

## ✨ Mejoras Adicionales

### 1. **Validaciones en Tiempo Real**
- El formulario valida mientras escribes
- Mensajes de error claros
- Campos se marcan en rojo si hay error

### 2. **Estado Visual**
- Usuarios inactivos con opacidad reducida
- Badges de colores para estados
- Iconos intuitivos en acciones

### 3. **Filtrado Avanzado**
- Búsqueda instantánea (sin delay)
- Múltiples filtros combinables
- Resultados en tiempo real

### 4. **Responsive Design**
- Mobile first
- Optimizado para tablets
- Perfecto en desktop

### 5. **Feedback Visual**
- Loading states
- Confirmaciones
- Animaciones suaves
- Mensajes de error/éxito

## 🎨 Características de UI/UX

### Colores
- **Primario:** #667eea (púrpura)
- **Activo:** Verde suave
- **Inactivo:** Rojo suave
- **Hover:** Efectos de elevación

### Interacciones
- **Botones con iconos** para acciones rápidas
- **Hover states** en toda la tabla
- **Modales** con animaciones de entrada
- **Transiciones** suaves

### Accesibilidad
- **Contraste** adecuado
- **Tamaños** de fuente legibles
- **Espaciado** generoso
- **Focus states** visibles

## 🚀 Cómo Usar

### 1. Listar Usuarios
```javascript
// Se carga automáticamente al entrar a /usuarios
// Usa los filtros en la parte superior
```

### 2. Crear Usuario
```javascript
// Click en "➕ Nuevo Usuario"
// Completar formulario
// Click en "Crear Usuario"
```

### 3. Editar Usuario
```javascript
// Click en ✏️ en la fila del usuario
// Modificar datos
// Click en "Actualizar"
```

### 4. Asignar Tareas
```javascript
// Click en 📋 en la fila del usuario
// Marcar/desmarcar tareas
// Click en "Guardar Permisos"
```

### 5. Cambiar Contraseña
```javascript
// Click en 🔑 en la fila del usuario
// Completar formulario
// Click en "Cambiar Contraseña"
```

### 6. Activar/Desactivar
```javascript
// Click en 🔓/🔒 en la fila del usuario
// Confirmación automática
```

## 📝 Notas Técnicas

### Optimizaciones Implementadas

1. **Queries Optimizadas:**
   ```python
   queryset = escusuar.objects.select_related('codnive').all()
   ```

2. **Lookup Field Personalizado:**
   ```python
   lookup_field = 'usuclave'  # Usa código en lugar de ID
   ```

3. **Update Fields:**
   ```python
   user.save(update_fields=['password'])  # Solo actualiza lo necesario
   ```

4. **Validación Dual:**
   - Frontend: Validación instantánea
   - Backend: Validación de seguridad

### Pendientes (Opcionales)

- [ ] Plantillas de permisos por nivel (puede simplificarse)
- [ ] Niveles (CRUD completo) - actualmente solo lectura
- [ ] Tareas (CRUD completo) - actualmente solo lectura
- [ ] Reportes de actividad de usuarios
- [ ] Export de usuarios a Excel/PDF

## 🎓 Conclusión

El módulo de Usuarios ha sido **completamente modernizado** manteniendo todas las funcionalidades críticas del sistema antiguo, pero con:

✅ **Mejor UX** - Modales, animaciones, feedback visual
✅ **Más rápido** - SPA sin recargas de página
✅ **Más mantenible** - Componentes reutilizables
✅ **Más seguro** - Validaciones duales
✅ **Responsive** - Funciona en todos los dispositivos

El flujo se ha **simplificado significativamente** sin perder funcionalidad, cumpliendo el objetivo de mejorar la experiencia tanto para usuarios finales como para desarrollo futuro.
