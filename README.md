# Rueda

Sistema de inventario y ventas para una tienda de motos eléctricas, hecho con Angular. Controla el stock, las ventas con pagos en partes, las compras y el trámite de la placa de cada moto.

Todos los datos son inventados.

## Cómo correrlo

Necesitas Node 22 o superior.

```
npm ci
npm start
```

Se abre en http://localhost:4200. Para entrar:

- admin@demo.test / demo1234
- vendedor@demo.test / demo1234

Así funciona en modo demo: las respuestas salen de `src/app/demo` y los cambios se borran al recargar la página.

## Con el servidor real

Enciende `rueda-backend` y después corre:

```
npm run start:api
```

La versión publicada usa la dirección de `src/environments/environment.nube.ts`.

## Pruebas

```
npm test
```

## Lectura local de fotos en la demo

En Clientes, Tesseract.js usa el modelo neuronal en español con dos modos de segmentación. El alta automática es opcional y requiere coincidencia de nombre completo y DNI con suficiente confianza. Es una ayuda para transcribir datos ficticios, sin validación de identidad.

En Inventario se lee primero la etiqueta. Si no se reconoce la categoría, el navegador ejecuta TinyCLIP en un trabajador web y compara la foto con descripciones de productos. La foto del producto se conserva como JPEG en la memoria de la demo. Las sugerencias requieren revisión. No se deduce el precio de la apariencia.

El archivo public/ia/vision.onnx contiene el codificador visual cuantizado de [TinyCLIP de Microsoft](https://huggingface.co/onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX/tree/9463a9c508a344c837ffefe9d724f3827bf2dc79), bajo licencia MIT. Se extrajo la ruta desde pixel_values hasta image_embeds. clases.bin contiene vectores de texto de 512 valores float32 en el orden de clases.json, incluyendo ejemplos negativos. [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) ejecuta la inferencia en CPU con WebAssembly.
