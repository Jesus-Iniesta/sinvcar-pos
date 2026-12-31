# React + Vite

## Artículos por almacén

En **Modificar Artículo**, la columna **Exp/Art** se guarda al salir de la
celda y admite valores de 1 a 2.999 con hasta tres decimales. **Exp/Tienda**
es de solo lectura. El guardado de Exp/Art es independiente del botón Guardar
del formulario, como el de Estock.

Para editar las diez escalas y ganancias, activa **Escala independiente** y
guarda primero el artículo. Después, en **Modificar Artículo**, cada celda se
guarda al salir de ella, independientemente del botón Guardar del formulario.
Las ganancias deben ser de al menos 1.001 y los valores admiten tres decimales.
Los precios son de solo lectura y su recálculo depende de los triggers del
servidor central. La expansión de precios por almacén existente puede sobrescribir
estas escalas y ganancias, incluso en artículos con escala independiente.

## Precios por escala

En **Modificar alta**, edita los campos de los almacenes y bloquea la edición antes de guardar. **Guardar y Expandir Mod.** envía los cambios con `petriger=false`; **Guardar S/Expandir Mod.** los envía con `petriger=true`. Solo se envían los campos modificados y todos los almacenes se guardan en una transacción. La clave del almacén no se modifica desde esta pantalla.

La expansión y los pre-IDocs dependen de los triggers y del rol del servidor PostgreSQL. En el central, el trigger puede restablecer `petriger=true`; si cambia el índice de expansión, una ganancia o una escala, propaga el índice, las diez ganancias y las diez escalas a `esdartal`. También genera el pre-IDoc ALMACEN para almacenes desconcentrados.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
