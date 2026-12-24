# Saludo de Navidad

Tarjeta virtual en 3D (Three.js): el Viejito Pascuero llega en su trineo y deja regalos con buenos deseos junto al árbol.

- **Ver:** abrir `docs/index.html`, o `npm run dev` (también muestra una dirección para probar en el teléfono con el mismo wifi).
- **Cambiar los deseos o la firma:** `src/mensaje.js`, y luego `npm run build`.
- **Personalizar cada envío:** agregar el nombre al enlace: `?para=Tía-Rosa&de=Los-Pérez` (los guiones se muestran como espacios).

## Publicar en GitHub Pages

1. Subir esta carpeta a un repositorio público llamado `saludo-navidad`.
2. En el repositorio: Settings, Pages, "Deploy from a branch", rama `main`, carpeta `/docs`.

Si el repositorio tiene otro nombre, cambiar `SITIO` en `vite.config.js` y compilar: WhatsApp necesita la dirección completa para mostrar la imagen.

`npm run captura` rehace esa imagen (`public/saludo.jpg`; requiere macOS y Chrome). Después hay que compilar de nuevo.
