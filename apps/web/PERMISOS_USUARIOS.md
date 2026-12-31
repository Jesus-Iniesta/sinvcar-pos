# 🔐 Sistema de Permisos - Módulo de Usuarios

## 📋 Resumen

Sistema de validación de permisos basado en tareas para el módulo de gestión de usuarios.

## 🎯 Tareas Implementadas

### Tarea 009 - Administración de Usuarios
- **Descripción**: Acceso completo al módulo de usuarios
- **Validación**: Requerida para acceder a `/usuarios`
- **Comportamiento**: Si el usuario no tiene esta tarea, se muestra pantalla de "Acceso Denegado" con opción de volver al dashboard

### Tarea 010 - Gestión de Tareas
- **Descripción**: Asignar tareas y permisos a usuarios
- **Validación**: Requerida para ver el botón "Asignar Tareas" 📋
- **Comportamiento**: El botón se oculta si no tiene este permiso

### Tarea 011 - Gestión de Niveles
- **Descripción**: Cambiar niveles de usuario
- **Validación**: Requerida para modificar el campo "Nivel de Usuario"
- **Comportamiento**: El selector de niveles se deshabilita con mensaje informativo

## 🛠️ Implementación Técnica

### Hook `usePermisos()`
**Archivo**: `/frontend/src/hooks/usePermisos.js`

Hook personalizado para gestionar permisos del usuario actual:

```javascript
const { permisos, loading, hasPermiso, hasAnyPermiso, hasAllPermisos } = usePermisos();
```

**Funciones**:
- `hasPermiso(tareaId)`: Verifica si tiene una tarea específica
- `hasAnyPermiso([...tareaIds])`: Verifica si tiene al menos una tarea
- `hasAllPermisos([...tareaIds])`: Verifica si tiene todas las tareas
- `refetch()`: Recarga los permisos del usuario

### Componente `ProtectedByPermiso`
**Archivo**: `/frontend/src/components/ProtectedByPermiso.jsx`

Componente para proteger rutas completas basado en permisos:

```jsx
<ProtectedByPermiso tareaRequerida="009" redirectTo="/dashboard">
  <ComponenteProtegido />
</ProtectedByPermiso>
```

## 📄 Archivos Modificados

### 1. `/frontend/src/pages/Usuarios.jsx`
- ✅ Importa `usePermisos`
- ✅ Valida tarea 009 al inicio
- ✅ Muestra pantalla de "Acceso Denegado" si no tiene permiso
- ✅ Muestra "Cargando..." mientras verifica permisos

### 2. `/frontend/src/components/usuarios/UsuariosList.jsx`
- ✅ Importa `usePermisos`
- ✅ Oculta botón "Asignar Tareas" si no tiene tarea 010
- ✅ Los demás botones (editar, cambiar contraseña, activar/desactivar, eliminar) siempre visibles

### 3. `/frontend/src/components/usuarios/UsuarioForm.jsx`
- ✅ Importa `usePermisos`
- ✅ Deshabilita selector de nivel si no tiene tarea 011
- ✅ Muestra mensaje informativo cuando está deshabilitado
- ✅ Añade `title` tooltip explicativo

### 4. Estilos CSS
**`/frontend/src/styles/usuarios/Usuarios.css`**:
- ✅ Estilos para `.access-denied` (pantalla de acceso denegado)
- ✅ Estilos para `.loading-container` (cargando permisos)

**`/frontend/src/styles/usuarios/UsuarioForm.css`**:
- ✅ Estilos para `.info-text` (mensaje informativo)
- ✅ Estilos para `select:disabled` (selector deshabilitado)

## 🔄 Flujo de Validación

### Acceso al Módulo (Tarea 009)
```
Usuario accede a /usuarios
  ↓
usePermisos() carga permisos del usuario
  ↓
¿Tiene tarea 009?
  ├─ SÍ → Renderiza página de usuarios
  └─ NO → Muestra "Acceso Denegado" + botón volver
```

### Botón Asignar Tareas (Tarea 010)
```
Renderiza UsuariosList
  ↓
Por cada usuario en la tabla
  ↓
¿hasPermiso('010')?
  ├─ SÍ → Muestra botón 📋 "Asignar Tareas"
  └─ NO → Oculta botón
```

### Selector de Nivel (Tarea 011)
```
Renderiza UsuarioForm
  ↓
Campo "Nivel de Usuario"
  ↓
¿hasPermiso('011')?
  ├─ SÍ → Selector habilitado (editable)
  └─ NO → Selector deshabilitado + mensaje ⚠️
```

## 🧪 Pruebas Recomendadas

### Test 1: Usuario sin ningún permiso
1. Crear usuario sin tareas asignadas
2. Intentar acceder a `/usuarios`
3. ✅ Debe ver "Acceso Denegado"

### Test 2: Usuario solo con tarea 009
1. Asignar solo tarea 009 a un usuario
2. Acceder a `/usuarios`
3. ✅ Puede ver la lista de usuarios
4. ✅ NO ve botón "Asignar Tareas" 📋
5. ✅ Puede editar usuarios pero selector de nivel deshabilitado

### Test 3: Usuario con tarea 009 + 010
1. Asignar tareas 009 y 010
2. ✅ Ve botón "Asignar Tareas" 📋
3. ✅ Puede abrir modal y asignar tareas
4. ✅ Selector de nivel sigue deshabilitado

### Test 4: Usuario con tarea 009 + 011
1. Asignar tareas 009 y 011
2. ✅ Puede cambiar niveles en formulario
3. ✅ NO ve botón "Asignar Tareas" 📋

### Test 5: Usuario con todas las tareas (009 + 010 + 011)
1. Asignar las 3 tareas
2. ✅ Acceso completo al módulo
3. ✅ Puede asignar tareas
4. ✅ Puede cambiar niveles

## 📊 Matriz de Permisos

| Tarea | Usuario Sin 009 | Usuario Solo 009 | 009 + 010 | 009 + 011 | 009 + 010 + 011 |
|-------|----------------|-----------------|-----------|-----------|-----------------|
| Acceso al módulo | ❌ | ✅ | ✅ | ✅ | ✅ |
| Ver lista usuarios | ❌ | ✅ | ✅ | ✅ | ✅ |
| Crear usuario | ❌ | ✅ | ✅ | ✅ | ✅ |
| Editar usuario | ❌ | ✅ | ✅ | ✅ | ✅ |
| Cambiar contraseña | ❌ | ✅ | ✅ | ✅ | ✅ |
| Activar/Desactivar | ❌ | ✅ | ✅ | ✅ | ✅ |
| Eliminar usuario | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Asignar tareas** 📋 | ❌ | ❌ | ✅ | ❌ | ✅ |
| **Cambiar nivel** 🔄 | ❌ | ❌ | ❌ | ✅ | ✅ |

## 🔐 Seguridad Backend

**IMPORTANTE**: Este sistema valida permisos solo en el frontend. Para seguridad completa, implementar validaciones en el backend:

```python
# backend/apps/usuarios/api_views.py
from rest_framework.permissions import BasePermission

class TienePermiso009(BasePermission):
    def has_permission(self, request, view):
        # Verificar que el usuario tiene la tarea 009
        return esdtarpe.objects.filter(
            tpconsusu=request.user.cusclave,
            tpconstar='009',
            tppermis=True
        ).exists()

class UsuarioViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, TienePermiso009]
    # ...
```

## 📝 Notas de Desarrollo

1. **Caché de permisos**: Los permisos se cargan una vez al montar el componente
2. **Actualización**: Usa `refetch()` si necesitas recargar permisos
3. **Permisos vs Roles**: Este sistema usa permisos por tarea, no por roles
4. **Extensibilidad**: Fácil añadir nuevas validaciones con `hasPermiso()`

## 🚀 Próximos Pasos

1. Implementar validaciones backend (Django permissions)
2. Añadir caché de permisos con tiempo de expiración
3. Implementar sistema de auditoría (quién asignó qué permiso)
4. Crear página de gestión de tareas (CRUD de tareas)
5. Implementar permisos para otros módulos:
   - 001-008: Módulo de Ventas
   - 012: Módulo de Prenotas
   - 013: Módulo de Clientes
   - 014: Módulo de Proveedores
   - 015: Factura Electrónica

## 📚 Referencias

- **Modelos Backend**: `/backend/apps/usuarios/models.py`
- **API Permisos**: `/backend/apps/usuarios/api_views.py` (TareaPermisoViewSet)
- **Documentación Usuarios**: `/frontend/README_USUARIOS.md`
