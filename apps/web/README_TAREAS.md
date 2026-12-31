# Módulo de Gestión de Tareas

## 📋 Descripción General

El módulo de gestión de tareas permite administrar las tareas del sistema y crear plantillas de permisos para niveles de usuario. Las tareas son las acciones o funcionalidades que los usuarios pueden realizar en el sistema.

## ✨ Características Principales

### 1. **Gestión de Tareas**
- ✅ Crear nuevas tareas del sistema
- ✅ Editar tareas existentes
- ✅ Eliminar tareas
- ✅ Búsqueda de tareas por descripción
- ✅ Visualización en tabla moderna

### 2. **Mis Tareas**
- ✅ Visualización de tareas asignadas al usuario actual
- ✅ Vista de tarjetas con información detallada
- ✅ Estado de permisos (activo/inactivo)
- ✅ Filtrado automático por usuario

### 3. **Plantillas de Permisos**
- ✅ Creación de plantillas por nivel de usuario
- ✅ Selección múltiple de tareas
- ✅ Aplicación automática a todos los usuarios del nivel
- ✅ Actualización de usuarios existentes
- ✅ Herencia automática para nuevos usuarios

## 🗂️ Estructura del Módulo

### Backend

```
backend/apps/usuarios/
├── models.py              # Modelo esctarea (tareas)
├── serializers.py         # TareaSerializer
├── api_views.py          # TareaViewSet + endpoints de plantillas
└── API Endpoints:
    ├── GET    /api/usuarios/tareas/              # Listar todas las tareas
    ├── POST   /api/usuarios/tareas/              # Crear tarea
    ├── GET    /api/usuarios/tareas/{id}/         # Obtener tarea específica
    ├── PUT    /api/usuarios/tareas/{id}/         # Actualizar tarea
    ├── DELETE /api/usuarios/tareas/{id}/         # Eliminar tarea
    ├── GET    /api/usuarios/tareas-permisos/mis_tareas/        # Mis tareas
    └── POST   /api/usuarios/tareas-permisos/crear_plantilla/  # Crear plantilla
```

### Frontend

```
frontend/src/
├── pages/
│   └── Tareas.jsx                          # Página principal con tabs
├── components/tareas/
│   ├── TareasList.jsx                     # Lista de todas las tareas
│   ├── TareaForm.jsx                      # Formulario crear/editar tarea
│   ├── MisTareas.jsx                      # Tareas del usuario actual
│   └── PlantillaForm.jsx                  # Formulario crear plantilla
├── styles/tareas/
│   ├── Tareas.css                         # Estilos página principal
│   ├── TareasList.css                     # Estilos lista
│   ├── TareaForm.css                      # Estilos formulario tarea
│   ├── MisTareas.css                      # Estilos mis tareas
│   └── PlantillaForm.css                  # Estilos plantilla
└── api/
    └── tareas.js                          # Servicio API
```

## 🔐 Permisos

El módulo utiliza el siguiente permiso:

- **Tarea 012**: Gestionar Tareas
  - Crear nuevas tareas
  - Editar tareas existentes
  - Eliminar tareas
  - Crear plantillas de permisos

**Nota**: Todos los usuarios autenticados pueden ver sus propias tareas asignadas.

## 📊 Modelo de Datos

### Tabla: esctarea

| Campo      | Tipo         | Descripción                    |
|------------|--------------|--------------------------------|
| ctaclave   | CHAR(3) PK   | Código único de la tarea      |
| ctadescri  | VARCHAR(150) | Descripción de la tarea       |
| ctainterf  | VARCHAR(15)  | Interfaz asociada (opcional)  |
| ctaproces  | TEXT         | Proceso asociado (opcional)   |

### Campos del API (Frontend)

```javascript
{
  tarclave: string,    // Código de tarea (3 chars)
  tardescr: string,    // Descripción (150 chars max)
  tarinter: string     // Interfaz (15 chars max, opcional)
}
```

## 🚀 Uso del Módulo

### 1. Acceder al Módulo

Desde el Dashboard, hacer clic en el botón **"📋 Tareas"** (solo visible si tienes el permiso 012).

### 2. Ver Todas las Tareas

- Tab "Todas las Tareas" muestra la lista completa
- Usa el buscador para filtrar por descripción
- Tabla con columnas: Código, Descripción, Interfaz, Acciones

### 3. Ver Mis Tareas

- Tab "Mis Tareas" muestra solo tus tareas asignadas
- Vista de tarjetas con información detallada
- Muestra el estado del permiso (activo/inactivo)

### 4. Crear Nueva Tarea

1. Clic en botón **"➕ Nueva Tarea"**
2. Completar el formulario:
   - **Código**: Máximo 3 caracteres (obligatorio)
   - **Descripción**: Descripción clara (obligatorio, max 150 chars)
   - **Interfaz**: Ruta o nombre (opcional, max 15 chars)
3. Clic en **"Crear Tarea"**

### 5. Editar Tarea

1. Clic en botón ✏️ de editar
2. Modificar los campos necesarios
3. Clic en **"Guardar Cambios"**

**Nota**: El código de la tarea NO se puede modificar después de creada.

### 6. Crear Plantilla de Permisos

1. Clic en botón **"📋 Crear Plantilla"**
2. Seleccionar un **Nivel de Usuario**
3. Seleccionar las **Tareas** que deseas asignar
4. Revisar el resumen
5. Confirmar la creación

**Importante**: 
- La plantilla se aplicará a **TODOS** los usuarios con ese nivel
- Los usuarios existentes se actualizarán
- Los nuevos usuarios heredarán automáticamente los permisos
- Los permisos no incluidos en la plantilla se desactivarán

## 🎨 Características de UI

### Tabs
- **Todas las Tareas**: Vista general con tabla moderna
- **Mis Tareas**: Vista personalizada con tarjetas

### Búsqueda
- Búsqueda en tiempo real por descripción
- Botón para limpiar búsqueda

### Tabla de Tareas
- Header con gradiente morado
- Badges para códigos
- Tags para interfaces
- Botones de acción con iconos
- Hover effects y animaciones

### Formularios
- Validaciones en tiempo real
- Contador de caracteres
- Info boxes con ayuda contextual
- Mensajes de error claros

### Plantilla de Permisos
- Selección visual de niveles
- Checkboxes para tareas múltiples
- Botón "Seleccionar todas"
- Resumen antes de confirmar
- Alertas de advertencia

## 📱 Responsive

El módulo es completamente responsive:

- **Desktop**: Vista completa con todas las funcionalidades
- **Tablet**: Grid adaptable, tabla con scroll horizontal
- **Mobile**: 
  - Botones apilados verticalmente
  - Tabs en columna
  - Formularios de ancho completo
  - Tarjetas en una columna

## 🔄 Flujo de Trabajo

### Crear Sistema de Permisos para un Nuevo Nivel

1. **Crear el Nivel** (Módulo Niveles)
   - Definir código y descripción del nivel

2. **Crear las Tareas** (Módulo Tareas)
   - Definir todas las tareas del sistema
   - Cada tarea representa una funcionalidad

3. **Crear Plantilla** (Módulo Tareas)
   - Seleccionar el nivel
   - Elegir las tareas permitidas
   - Aplicar la plantilla

4. **Crear Usuarios** (Módulo Usuarios)
   - Asignar el nivel al usuario
   - Automáticamente hereda permisos de la plantilla

### Actualizar Permisos de un Nivel

1. Ir a **Crear Plantilla**
2. Seleccionar el nivel a actualizar
3. Modificar las tareas seleccionadas
4. Aplicar cambios
5. Todos los usuarios del nivel se actualizan automáticamente

## 🔍 Validaciones

### Formulario de Tarea
- ✅ Código: Obligatorio, máximo 3 caracteres, único
- ✅ Descripción: Obligatorio, máximo 150 caracteres
- ✅ Interfaz: Opcional, máximo 15 caracteres

### Formulario de Plantilla
- ✅ Nivel: Obligatorio, debe existir
- ✅ Tareas: Al menos una tarea seleccionada
- ✅ Confirmación antes de aplicar cambios

## 🐛 Manejo de Errores

- Mensajes de error claros y específicos
- Validación en frontend y backend
- Confirmaciones para acciones destructivas
- Feedback visual de éxito/error
- Console logs para debugging

## 📈 Mejoras Futuras

- [ ] Paginación para muchas tareas
- [ ] Filtros avanzados (por interfaz, etc.)
- [ ] Historial de cambios en plantillas
- [ ] Exportar/importar plantillas
- [ ] Duplicar plantillas entre niveles
- [ ] Vista de dependencias entre tareas
- [ ] Reportes de uso de tareas

## 🔗 Relación con Otros Módulos

- **Niveles**: Las plantillas se aplican por nivel
- **Usuarios**: Los usuarios heredan permisos según su nivel
- **Dashboard**: Muestra el botón de acceso si hay permiso
- **Permisos**: Sistema base para control de acceso

## 💡 Tips

1. **Códigos de Tarea**: Usa números secuenciales (009, 010, 011, 012...)
2. **Descripciones**: Sé claro y conciso sobre la funcionalidad
3. **Plantillas**: Revisa cuidadosamente antes de aplicar
4. **Pruebas**: Crea un nivel de prueba antes de aplicar a producción
5. **Documentación**: El campo "interfaz" ayuda a documentar rutas

## 🎯 Casos de Uso

### Caso 1: Nuevo Rol de "Supervisor"
1. Crear nivel "SV" - "Supervisor"
2. Crear tareas específicas de supervisión
3. Crear plantilla con tareas: ver inventario, generar reportes
4. Crear usuarios con nivel SV

### Caso 2: Actualizar Permisos de "Administrador"
1. Ir a Crear Plantilla
2. Seleccionar nivel "AD"
3. Agregar nueva tarea "013 - Gestionar Reportes"
4. Aplicar plantilla
5. Todos los administradores obtienen el nuevo permiso

### Caso 3: Restringir Acceso Temporal
1. Ir a Crear Plantilla
2. Seleccionar nivel afectado
3. Deseleccionar tareas a restringir
4. Aplicar plantilla
5. Los usuarios pierden acceso a esas funcionalidades

## 📚 Referencias

- Modelo Backend: `backend/apps/usuarios/models.py`
- API Views: `backend/apps/usuarios/api_views.py`
- Página Principal: `frontend/src/pages/Tareas.jsx`
- Documentación Permisos: `frontend/PERMISOS_USUARIOS.md`

---

**Desarrollado como parte del Sistema SINVCAR**
