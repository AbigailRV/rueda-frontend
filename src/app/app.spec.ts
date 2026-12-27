import { beforeEach, describe, expect, it } from 'vitest';
import { TiendaDemo } from './demo/api-demo';

describe('reglas de la tienda', () => {
  let t: TiendaDemo;
  const moto = 1,
    cargador = 7,
    olla = 6;
  beforeEach(() => {
    t = new TiendaDemo();
  });
  const stock = (id: number) => t.productos().find((p) => p.id === id)!.stock;
  const vender = (
    detalles: { productoId: number; cantidad: number; unidadIds: number[] }[],
    pagos: { metodo: 'YAPE'; monto: number }[] = [],
  ) => t.registrarVenta({ clienteId: 1, detalles, pagos }, 'prueba');

  it('la venta baja el stock y calcula el saldo', () => {
    const [u] = t.unidades(moto);
    const antes = stock(moto);
    const v = vender(
      [
        { productoId: moto, cantidad: 1, unidadIds: [u.id] },
        { productoId: cargador, cantidad: 2, unidadIds: [] },
      ],
      [{ metodo: 'YAPE', monto: 1000 }],
    );
    expect(v.total).toBe(3440);
    expect(v.saldo).toBe(2440);
    expect(stock(moto)).toBe(antes - 1);
    expect(v.placas.length).toBe(1);
  });

  it('no deja vender mas de lo que hay', () => {
    expect(() => vender([{ productoId: olla, cantidad: 2, unidadIds: [] }])).toThrow(
      'Solo quedan 1',
    );
    expect(stock(olla)).toBe(1);
  });

  it('no deja vender dos veces la misma serie', () => {
    const [u] = t.unidades(moto);
    vender([{ productoId: moto, cantidad: 1, unidadIds: [u.id] }]);
    expect(() => vender([{ productoId: moto, cantidad: 1, unidadIds: [u.id] }])).toThrow(
      'ya se vendió',
    );
  });

  it('si un producto falla no se guarda nada', () => {
    const antes = stock(cargador);
    expect(() =>
      vender([
        { productoId: cargador, cantidad: 1, unidadIds: [] },
        { productoId: olla, cantidad: 5, unidadIds: [] },
      ]),
    ).toThrow();
    expect(stock(cargador)).toBe(antes);
  });

  it('el pago no puede pasar del saldo', () => {
    const v = vender([{ productoId: cargador, cantidad: 1, unidadIds: [] }]);
    expect(() => t.agregarPago(v.id, { metodo: 'YAPE', monto: 120.01 })).toThrow('superan');
    expect(t.agregarPago(v.id, { metodo: 'YAPE', monto: 120 }).saldo).toBe(0);
  });

  it('anular devuelve el stock y libera la serie', () => {
    const [u] = t.unidades(moto);
    const antes = stock(moto);
    const v = vender([{ productoId: moto, cantidad: 1, unidadIds: [u.id] }]);
    t.anular(v.id);
    expect(stock(moto)).toBe(antes);
    expect(t.unidades(moto).some((x) => x.id === u.id)).toBe(true);
    expect(t.venta(v.id).estado).toBe('ANULADA');
    expect(() => t.anular(v.id)).toThrow('ya estaba anulada');
  });

  it('la compra suma stock y rechaza series repetidas', () => {
    const antes = stock(moto);
    const d = { productoId: moto, cantidad: 2, costoUnitario: 2400 };
    expect(() =>
      t.registrarCompra({ proveedorId: 1, detalles: [{ ...d, series: ['X-1'] }] }),
    ).toThrow('escribe 2');
    expect(() =>
      t.registrarCompra({ proveedorId: 1, detalles: [{ ...d, series: ['X-1', 'X-1'] }] }),
    ).toThrow('ya existe');
    t.registrarCompra({ proveedorId: 1, detalles: [{ ...d, series: ['X-1', 'X-2'] }] });
    expect(stock(moto)).toBe(antes + 2);
  });

  it('la placa avanza un paso a la vez y pide numero', () => {
    const p = t.placas().find((x) => x.estado === 'PENDIENTE')!;
    expect(() => t.cambiarPlaca(p.id, 'LISTA', '1234-AB')).toThrow('un paso');
    t.cambiarPlaca(p.id, 'EN_TRAMITE', null);
    expect(() => t.cambiarPlaca(p.id, 'LISTA', null)).toThrow('número de placa');
    expect(t.cambiarPlaca(p.id, 'LISTA', '1234-ab').numero).toBe('1234-AB');
  });

  it('un usuario desactivado ya no entra', () => {
    const u = t.crearUsuario(
      { nombre: 'Nuevo', correo: ' Nuevo@Demo.test ', clave: 'demo1234', rol: 'VENDEDOR' },
      1,
    );
    expect(t.ingresar('nuevo@demo.test', 'demo1234').rol).toBe('VENDEDOR');
    t.editarUsuario(u.id, { nombre: 'Nuevo', rol: 'VENDEDOR', activo: false, clave: null }, 1);
    expect(() => t.ingresar('nuevo@demo.test', 'demo1234')).toThrow('no son correctos');
    expect(() =>
      t.editarUsuario(1, { nombre: 'Admin', rol: 'VENDEDOR', activo: true, clave: null }, 1),
    ).toThrow('tu propio rol');
  });

  it('las series libres siempre cuadran con el stock', () => {
    for (const p of t.productos().filter((x) => x.conSerie))
      expect(t.unidades(p.id).length).toBe(p.stock);
  });
});

import { leerProducto, leerDni } from './servicios/lectura';
import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { SesionService } from './servicios/sesion.service';
import { TiendaService } from './servicios/tienda.service';
import { firstValueFrom } from 'rxjs';

describe('administración de prueba', () => {
  it('lee una etiqueta y un DNI ficticio', () => {
    expect(
      leerProducto('Producto: Scooter X7\nMarca: Prueba\nCódigo: MOT-99\nPrecio: S/ 3,499.00'),
    ).toMatchObject({
      nombre: 'Scooter X7',
      marca: 'Prueba',
      codigo: 'MOT-99',
      precioVenta: 3499,
      conSerie: true,
    });
    expect(
      leerDni('DNI 00000000\nPrimer Apellido\nPRUEBA\nSegundo Apellido\nDEMO\nPrenombres\nANA'),
    ).toEqual({ numero: '00000000', nombre: 'ANA PRUEBA DEMO' });
  });
  it('recalcula el adicional sin duplicarlo y conserva la venta', () => {
    const t = new TiendaDemo();
    const v = t.registrarVenta(
      {
        clienteId: 1,
        detalles: [{ productoId: 1, cantidad: 1, unidadIds: [t.unidades(1)[0].id] }],
        pagos: [],
      },
      'prueba',
    );
    const datos = {
      costo: 30,
      oficina: 'Demo',
      anio: '2026',
      titulo: '111',
      inscripcion: 'Inscrito',
    };
    t.tramite(v.placas[0].id, datos);
    t.tramite(v.placas[0].id, { ...datos, costo: 50 });
    expect(t.venta(v.id).saldo).toBe(v.total + 50);
    t.agregarPago(v.id, { metodo: 'YAPE', monto: v.total + 50 });
    expect(() => t.tramite(v.placas[0].id, datos)).toThrow();
    t.eliminarCliente(1);
    t.eliminarProducto(1);
    expect(t.venta(v.id).saldo).toBe(0);
    expect(t.productos().some((p) => p.id === 1)).toBe(false);
  });
  it('permite administrar productos y clientes en la sesión local', async () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const s = TestBed.inject(SesionService),
      api = TestBed.inject(TiendaService);
    await firstValueFrom(s.ingresar('admin@demo.test', 'demo1234', true));
    expect(s.local() && s.esAdmin()).toBe(true);
    const p = await firstValueFrom(
      api.crearProducto({
        nombre: 'Prueba',
        codigo: 'ZZ99',
        marca: 'Demo',
        precioVenta: 200,
        stockMinimo: 0,
        categoriaId: 1,
        conSerie: true,
        evidencia: 'foto',
      }),
    );
    expect(
      (await firstValueFrom(api.editarProducto(p.id, { ...p, precioVenta: 210 }))).evidencia,
    ).toBe('foto');
    await firstValueFrom(api.eliminar('productos', p.id));
    const c = await firstValueFrom(
      api.crearCliente({
        tipoDocumento: 'DNI',
        numeroDocumento: '00000009',
        nombre: 'Ejemplo',
        telefono: null,
      }),
    );
    expect(
      (await firstValueFrom(api.editarCliente(c.id, { ...c, telefono: '900000000' }))).telefono,
    ).toBe('900000000');
    await firstValueFrom(api.eliminar('clientes', c.id));
    expect(await firstValueFrom(api.clientes('00000009'))).toHaveLength(0);
  });
});

import { consultaPendiente } from './modelos/textos';
import { vi } from 'vitest';
it('distingue una nueva consulta de un cambio de costo y filtra pendientes', () => {
  const t = new TiendaDemo();
  const p = t.placas().find((p) => p.estado === 'EN_TRAMITE')!;
  expect(consultaPendiente(p)).toBe(true);
  const d = { oficina: 'Demo', anio: '2026', titulo: '000123', costo: 0, inscripcion: 'Observado' };
  vi.useFakeTimers();
  try {
    const inicial = t.tramite(p.id, d)!.tramite!.consultado;
    vi.advanceTimersByTime(60000);
    expect(t.tramite(p.id, { ...d, costo: 10 })!.tramite!.consultado).toBe(inicial);
    const nueva = t.tramite(p.id, { ...d, confirmar: true })!;
    expect(nueva.tramite!.consultado).toBe(new Date().toISOString());
    expect(consultaPendiente(nueva)).toBe(true);
    expect(
      consultaPendiente(t.tramite(p.id, { ...d, inscripcion: 'Inscrito', confirmar: true })!),
    ).toBe(false);
    expect(
      t.tramite(p.id, { ...d, titulo: '000124', inscripcion: '' })!.tramite!.consultado,
    ).toBeUndefined();
  } finally {
    vi.useRealTimers();
  }
});

import { validarDni, fichaFoto, zonaNombres } from './servicios/lectura';

describe('fotos de la demo', () => {
  const dni = 'DNI 00000009\nPrimer apellido: PRUEBA\nSegundo apellido: DEMO\nPrenombres: ANA';
  it('solo activa el registro con lecturas completas y consistentes', () => {
    expect(validarDni(dni, dni, 94).seguro).toBe(true);
    expect(validarDni(dni, dni, 54).seguro).toBe(false);
    expect(validarDni(dni, dni.replace('09', '08'), 95).seguro).toBe(false);
    const parcial = dni.replace('DEMO', '').replace('ANA', 'ANA SOFIA');
    expect(validarDni(parcial, parcial, 99).seguro).toBe(false);
  });
  it('prioriza el texto de la etiqueta y no asigna un precio por apariencia', () => {
    const visual = { categoriaId: 1, nombre: 'Moto eléctrica' };
    expect(fichaFoto('', visual).campos).toEqual({ ...visual, conSerie: true });
    expect(
      fichaFoto('Producto: Casco de moto Marca: Demo SKU: C12 Precio: S/ 89,90', visual).campos,
    ).toEqual({
      categoriaId: 4,
      nombre: 'Casco de moto',
      marca: 'Demo',
      codigo: 'C12',
      precioVenta: 89.9,
      conSerie: false,
    });
    expect(fichaFoto('', null).campos).toEqual({});
  });
});

import { FormCliente, LECTOR_DNI } from './componentes/form-cliente';

import { of } from 'rxjs';

it('registra un DNI ficticio una vez sin guardar la foto y permite desactivar el alta', async () => {
  const texto = 'DNI 00000009\nPrimer apellido: PRUEBA\nSegundo apellido: DEMO\nPrenombres: ANA';
  const crearCliente = vi.fn((datos) => of({ ...datos, id: 88 }));
  TestBed.configureTestingModule({
    providers: [...appConfig.providers, { provide: TiendaService, useValue: { crearCliente } }],
  });
  TestBed.overrideProvider(LECTOR_DNI, {
    useValue: async () => ({ texto, segunda: texto, confianza: 96, evidencia: '', visual: null }),
  });
  const f = TestBed.createComponent(FormCliente);
  const evento = {
    target: { files: [new File(['demo'], 'prueba.png')], value: '' },
  } as unknown as Event;
  await f.componentInstance.leer(evento);
  expect(crearCliente).toHaveBeenCalledWith({
    nombre: 'ANA PRUEBA DEMO',
    tipoDocumento: 'DNI',
    numeroDocumento: '00000009',
    telefono: null,
  });
  f.componentInstance.autoDni.set(false);
  await f.componentInstance.leer(evento);
  expect(crearCliente).toHaveBeenCalledTimes(1);
});

describe('DNI con etiquetas y fechas en columnas separadas', () => {
  const id = 'I<PER00000009<0<<<<<<<<<<<<<<';
  const nombres = 'Primer Apellido\nPRUEBA\nSegundo Apellido\nEJEMPLO\nPre Nombres\nANA LUCIA';
  it('no rellena el nombre con un apellido truncado', () => {
    const fragmento = 'Primer Apellido\nPRU\nFecha Emisión\n' + id;
    expect(validarDni(fragmento, fragmento, 95)).toEqual({
      nombre: '',
      numero: '00000009',
      seguro: false,
    });
  });
  it('conserva el segundo apellido y ambos nombres al leer el número de la banda inferior', () => {
    const a = nombres + '\n' + id;
    expect(validarDni(a, a.replaceAll('\n', '\n\n'), 91)).toEqual({
      numero: '00000009',
      nombre: 'ANA LUCIA PRUEBA EJEMPLO',
      seguro: true,
    });
    expect(validarDni(a, a.replace('00000009', '00000008'), 98).numero).toBe('');
    expect(validarDni('Primer Apellido\nPRU\n' + id, a, 90)).toEqual({
      numero: '00000009',
      nombre: 'ANA LUCIA PRUEBA EJEMPLO',
      seguro: false,
    });
  });
  it('encuentra las etiquetas por posición sin depender del orden en el texto', () => {
    const bloque = (text: string, y0: number) => ({
      text,
      bbox: { x0: 230, x1: 350, y0, y1: y0 + 15 },
    });
    const lines = [
      bloque('Pre Nombres', 203),
      bloque('Primer Apellido', 103),
      bloque('Segundo Apellido', 153),
    ];
    const blocks = [{ paragraphs: [{ lines }] }] as import('tesseract.js').Block[];
    expect(zonaNombres(blocks)).toEqual({ x: 224, y: 95, w: 348, h: 149 });
    lines.pop();
    expect(zonaNombres(blocks)).toBeNull();
  });
});
