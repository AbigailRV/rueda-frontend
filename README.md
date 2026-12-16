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
