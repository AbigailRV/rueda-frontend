import { beforeEach, describe, expect, it } from 'vitest';
import { TiendaDemo } from './demo/api-demo';

describe('reglas de la tienda', () => {
  let t: TiendaDemo;
  const moto = 1, cargador = 7, olla = 6;
  beforeEach(() => { t = new TiendaDemo(); });
  const stock = (id: number) => t.productos().find((p) => p.id === id)!.stock;
  const vender = (detalles: { productoId: number; cantidad: number; unidadIds: number[] }[], pagos: { metodo: 'YAPE'; monto: number }[] = []) =>
    t.registrarVenta({ clienteId: 1, detalles, pagos }, 'prueba');

  it('la venta baja el stock y calcula el saldo', () => {
    const [u] = t.unidades(moto);
    const antes = stock(moto);
    const v = vender([{ productoId: moto, cantidad: 1, unidadIds: [u.id] }, { productoId: cargador, cantidad: 2, unidadIds: [] }], [{ metodo: 'YAPE', monto: 1000 }]);
    expect(v.total).toBe(3440);
    expect(v.saldo).toBe(2440);
    expect(stock(moto)).toBe(antes - 1);
    expect(v.placas.length).toBe(1);
  });

  it('no deja vender mas de lo que hay', () => {
    expect(() => vender([{ productoId: olla, cantidad: 2, unidadIds: [] }])).toThrow('Solo quedan 1');
    expect(stock(olla)).toBe(1);
  });

  it('no deja vender dos veces la misma serie', () => {
    const [u] = t.unidades(moto);
    vender([{ productoId: moto, cantidad: 1, unidadIds: [u.id] }]);
    expect(() => vender([{ productoId: moto, cantidad: 1, unidadIds: [u.id] }])).toThrow('ya se vendió');
  });

  it('si un producto falla no se guarda nada', () => {
    const antes = stock(cargador);
    expect(() => vender([{ productoId: cargador, cantidad: 1, unidadIds: [] }, { productoId: olla, cantidad: 5, unidadIds: [] }])).toThrow();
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
    expect(() => t.registrarCompra({ proveedorId: 1, detalles: [{ ...d, series: ['X-1'] }] })).toThrow('escribe 2');
    expect(() => t.registrarCompra({ proveedorId: 1, detalles: [{ ...d, series: ['X-1', 'X-1'] }] })).toThrow('ya existe');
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
    const u = t.crearUsuario({ nombre: 'Nuevo', correo: ' Nuevo@Demo.test ', clave: 'demo1234', rol: 'VENDEDOR' }, 1);
    expect(t.ingresar('nuevo@demo.test', 'demo1234').rol).toBe('VENDEDOR');
    t.editarUsuario(u.id, { nombre: 'Nuevo', rol: 'VENDEDOR', activo: false, clave: null }, 1);
    expect(() => t.ingresar('nuevo@demo.test', 'demo1234')).toThrow('no son correctos');
    expect(() => t.editarUsuario(1, { nombre: 'Admin', rol: 'VENDEDOR', activo: true, clave: null }, 1)).toThrow('tu propio rol');
  });

  it('las series libres siempre cuadran con el stock', () => {
    for (const p of t.productos().filter((x) => x.conSerie)) expect(t.unidades(p.id).length).toBe(p.stock);
  });
});
