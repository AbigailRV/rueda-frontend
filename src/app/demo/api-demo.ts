import { HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { delay, of, throwError } from 'rxjs';
import {
  Tramite, Cliente, ClienteNuevo, Compra, CompraNueva, EstadoPlaca, PagoNuevo, Panel, Placa, Producto, ProductoNuevo,
  Usuario, UsuarioCambio, UsuarioNuevo, Venta, VentaNueva, VentaResumen,
} from '../modelos/modelos';
import { PASOS_PLACA, redondear } from '../modelos/textos';
import { BaseDemo, CATEGORIA_MOTOS, PlacaDemo, UsuarioDemo, VentaDemo, crearBase } from './datos-demo';

class ErrorApi extends Error {
  constructor(readonly estado: number, mensaje: string) { super(mensaje); }
}
const exigir = (condicion: unknown, mensaje: string, estado = 400): void => {
  if (!condicion) throw new ErrorApi(estado, mensaje);
};
const siguienteId = (lista: { id: number }[]) => Math.max(0, ...lista.map((x) => x.id)) + 1;
const suma = (n: number[]) => redondear(n.reduce((a, b) => a + b, 0));

export class TiendaDemo {
  constructor(private db: BaseDemo = crearBase()) {}

  ingresar(correo: string, clave: string) {
    const u = this.db.usuarios.find((x) => x.correo === correo?.trim().toLowerCase() && x.clave === clave && x.activo);
    exigir(u, 'El correo o la contraseña no son correctos.', 401);
    return { token: `demo-${u!.id}`, nombre: u!.nombre, rol: u!.rol };
  }

  activo(id: number) { return this.db.usuarios.find((u) => u.id === id && u.activo); }
  usuarios(yo: number) { return this.db.usuarios.map((u) => this.verUsuario(u, yo)); }

  crearUsuario(datos: UsuarioNuevo, yo: number): Usuario {
    const correo = datos.correo?.trim().toLowerCase();
    exigir(datos.nombre?.trim(), 'Escribe el nombre.');
    exigir(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo ?? ''), 'Revisa el correo.');
    this.revisarClave(datos.clave);
    exigir(!this.db.usuarios.some((u) => u.correo === correo), 'Ya existe un usuario con ese correo.', 409);
    const u: UsuarioDemo = { id: siguienteId(this.db.usuarios), nombre: datos.nombre.trim(), correo, clave: datos.clave, rol: datos.rol, activo: true };
    this.db.usuarios.push(u);
    return this.verUsuario(u, yo);
  }

  editarUsuario(id: number, datos: UsuarioCambio, yo: number): Usuario {
    const u = this.db.usuarios.find((x) => x.id === id);
    exigir(u, 'No se encontró el usuario.', 404);
    exigir(datos.nombre?.trim(), 'Escribe el nombre.');
    exigir(id !== yo || (datos.rol === u!.rol && datos.activo), 'No puedes cambiar tu propio rol ni desactivarte.', 409);
    if (datos.clave !== null) this.revisarClave(datos.clave);
    Object.assign(u!, { nombre: datos.nombre.trim(), rol: datos.rol, activo: datos.activo, clave: datos.clave ?? u!.clave });
    return this.verUsuario(u!, yo);
  }

  categorias() { return this.db.categorias; }
  proveedores() { return this.db.proveedores; }
  private retirados=new Set<number>();
  private bajas=new Set<number>();
  productos() { return this.db.productos.filter(p=>!this.retirados.has(p.id)); }
  eliminarProducto(id:number){
    const p=this.producto(id);
    this.retirados.add(id);
    delete p.evidencia;
  }
  eliminarCliente(id:number){
    exigir(this.clientes(null).some(c=>c.id===id),'No se encontró el cliente.');
    this.bajas.add(id);
  }

  guardarProducto(datos: ProductoNuevo, id?: number): Producto {
    const codigo = datos.codigo?.trim().toUpperCase();
    exigir(codigo && datos.nombre?.trim(), 'Escribe el código y el nombre.');
    exigir(datos.precioVenta > 0, 'El precio debe ser mayor que cero.');
    exigir(Number.isInteger(datos.stockMinimo) && datos.stockMinimo >= 0, 'El stock mínimo debe ser un número entero.');
    const categoria = this.db.categorias.find((c) => c.id === datos.categoriaId);
    exigir(categoria, 'Elige una categoría.');
    exigir(!this.db.productos.some((p) => p.codigo === codigo && p.id !== id), `Ya existe un producto con el código ${codigo}.`, 409);
    const limpio = { ...datos, codigo, nombre: datos.nombre.trim(), categoria: categoria!.nombre };
    if (id) {
      const actual = this.producto(id);
      return Object.assign(actual, limpio, { conSerie: actual.conSerie });
    }
    const nuevo: Producto = { ...limpio, id: siguienteId(this.db.productos), stock: 0 };
    this.db.productos.push(nuevo);
    return nuevo;
  }

  unidades(productoId: number) {
    return this.db.unidades.filter((u) => u.productoId === productoId && u.ventaId === null)
      .map(({ id, numeroSerie, color }) => ({ id, numeroSerie, color }));
  }

  clientes(documento: string | null) {
    return this.db.clientes.filter(c=>!this.bajas.has(c.id)&&(!documento||c.numeroDocumento===documento));
  }

  crearCliente(datos: ClienteNuevo,id?:number): Cliente {
    const reglas = { DNI: /^\d{8}$/, RUC: /^\d{11}$/, CE: /^[A-Za-z0-9]{9,12}$/ };
    const ayudas = { DNI: 'El DNI debe tener 8 dígitos.', RUC: 'El RUC debe tener 11 dígitos.', CE: 'El carné debe tener entre 9 y 12 caracteres.' };
    exigir(reglas[datos.tipoDocumento]?.test(datos.numeroDocumento ?? ''), ayudas[datos.tipoDocumento]);
    exigir(datos.nombre?.trim(), 'Escribe el nombre del cliente.');
    exigir(!this.clientes(null).some((c) => c.id!==id && c.tipoDocumento === datos.tipoDocumento && c.numeroDocumento === datos.numeroDocumento), 'Ese documento ya está registrado.', 409);
    if(id){
      const c=this.clientes(null).find(c=>c.id===id);
      exigir(c,'No se encontró el cliente.');
      return Object.assign(c!,{...datos,id,nombre:datos.nombre.trim()});
    }
    const nuevo = { ...datos, id: siguienteId(this.db.clientes), nombre: datos.nombre.trim() };
    this.db.clientes.push(nuevo);
    return nuevo;
  }

  compras(): Compra[] {
    return [...this.db.compras].reverse().map((c) => ({
      id: c.id, fecha: c.fecha, proveedor: this.db.proveedores.find((p) => p.id === c.proveedorId)!.nombre,
      detalles: c.detalles.map((d) => ({ producto: this.producto(d.productoId).nombre, cantidad: d.cantidad, costoUnitario: d.costoUnitario })),
      total: suma(c.detalles.map((d) => d.cantidad * d.costoUnitario)),
    }));
  }

  registrarCompra(datos: CompraNueva): Compra {
    exigir(this.db.proveedores.some((p) => p.id === datos.proveedorId), 'Elige un proveedor.');
    exigir(datos.detalles?.length, 'Agrega al menos un producto.');
    const series: string[] = [];
    for (const d of datos.detalles) {
      exigir(!this.retirados.has(d.productoId),'El producto ya se eliminó.');
      const p = this.producto(d.productoId);
      exigir(Number.isInteger(d.cantidad) && d.cantidad > 0, `Revisa la cantidad de ${p.nombre}.`);
      exigir(d.costoUnitario >= 0, `Revisa el costo de ${p.nombre}.`);
      if (p.conSerie) {
        exigir(d.series.length === d.cantidad, `${p.nombre}: escribe ${d.cantidad} números de serie, uno por unidad.`);
        series.push(...d.series);
      }
    }
    const repetida = series.find((s, i) => series.indexOf(s) !== i || this.db.unidades.some((u) => u.numeroSerie === s));
    exigir(!repetida, `La serie ${repetida} ya existe.`, 409);
    for (const d of datos.detalles) {
      const p = this.producto(d.productoId);
      p.stock += d.cantidad;
      if (p.conSerie) d.series.forEach((numeroSerie) => this.db.unidades.push({ id: siguienteId(this.db.unidades), productoId: p.id, numeroSerie, color: null, ventaId: null }));
    }
    this.db.compras.push({
      id: siguienteId(this.db.compras), fecha: new Date().toISOString(), proveedorId: datos.proveedorId,
      detalles: datos.detalles.map(({ productoId, cantidad, costoUnitario }) => ({ productoId, cantidad, costoUnitario })),
    });
    return this.compras()[0];
  }

  ventas(): VentaResumen[] {
    return [...this.db.ventas].reverse().map((v) => this.resumen(v));
  }

  venta(id: number): Venta {
    const v = this.ventaDemo(id);
    return {
      ...this.resumen(v), cliente: this.db.clientes.find((c) => c.id === v.clienteId)!, vendedor: v.vendedor, pagos: v.pagos,
      detalles: v.detalles.map((d) => ({
        productoId: d.productoId, producto: this.producto(d.productoId).nombre, cantidad: d.cantidad, precioUnitario: d.precioUnitario,
        series: d.unidadIds.map((u) => this.db.unidades.find((x) => x.id === u)!.numeroSerie), subtotal: redondear(d.cantidad * d.precioUnitario),
      })),
      placas: this.placas().filter((p) => p.ventaId === id),
    };
  }

  registrarVenta(datos: VentaNueva, vendedor: string): Venta {
    exigir(this.clientes(null).some((c) => c.id === datos.clienteId), 'Elige un cliente.');
    exigir(datos.detalles?.length, 'Agrega al menos un producto.');
    exigir(new Set(datos.detalles.map((d) => d.productoId)).size === datos.detalles.length, 'Hay un producto repetido.');
    for (const d of datos.detalles) {
      exigir(!this.retirados.has(d.productoId),'El producto ya se eliminó.');
      const p = this.producto(d.productoId);
      exigir(Number.isInteger(d.cantidad) && d.cantidad > 0, `Revisa la cantidad de ${p.nombre}.`);
      exigir(d.cantidad <= p.stock, p.stock ? `Solo quedan ${p.stock} de ${p.nombre}.` : `Ya no queda stock de ${p.nombre}.`, 409);
      if (p.conSerie) {
        exigir(new Set(d.unidadIds).size === d.cantidad, `Elige el número de serie de ${p.nombre}.`);
        const libres = this.unidades(p.id).map((u) => u.id);
        exigir(d.unidadIds.every((u) => libres.includes(u)), `Una de las series de ${p.nombre} ya se vendió. Elige otra.`, 409);
      }
    }
    const total = suma(datos.detalles.map((d) => d.cantidad * this.producto(d.productoId).precioVenta));
    this.revisarPagos(datos.pagos ?? [], total);

    const id = siguienteId(this.db.ventas);
    const fecha = new Date().toISOString();
    for (const d of datos.detalles) {
      const p = this.producto(d.productoId);
      p.stock -= d.cantidad;
      for (const u of p.conSerie ? d.unidadIds : []) {
        this.db.unidades.find((x) => x.id === u)!.ventaId = id;
        if (p.categoriaId === CATEGORIA_MOTOS) this.db.placas.push({ id: siguienteId(this.db.placas), unidadId: u, estado: 'PENDIENTE', numero: null, actualizadoEn: fecha });
      }
    }
    this.db.ventas.push({
      id, fecha, vendedor, clienteId: datos.clienteId, estado: 'REGISTRADA', pagos: (datos.pagos ?? []).map((p) => ({ ...p, fecha })),
      detalles: datos.detalles.map((d) => {
        const p = this.producto(d.productoId);
        return { productoId: d.productoId, cantidad: d.cantidad, precioUnitario: p.precioVenta, unidadIds: p.conSerie ? d.unidadIds : [] };
      }),
    });
    return this.venta(id);
  }

  agregarPago(id: number, pago: PagoNuevo): Venta {
    const v = this.ventaDemo(id);
    exigir(v.estado === 'REGISTRADA', 'La venta está anulada.', 409);
    this.revisarPagos([pago], this.resumen(v).saldo);
    v.pagos.push({ ...pago, fecha: new Date().toISOString() });
    return this.venta(id);
  }

  anular(id: number): Venta {
    const v = this.ventaDemo(id);
    exigir(v.estado === 'REGISTRADA', 'La venta ya estaba anulada.', 409);
    const entregada = this.placas().some((p) => p.ventaId === id && p.estado !== 'PENDIENTE');
    exigir(!entregada, 'No se puede anular: la placa ya está en trámite o entregada.', 409);
    const resultado = this.venta(id);
    for (const d of v.detalles) {
      this.retirados.delete(d.productoId); this.producto(d.productoId).stock += d.cantidad;
      for (const u of d.unidadIds) {
        this.db.unidades.find((x) => x.id === u)!.ventaId = null;
        this.db.placas = this.db.placas.filter((p) => p.unidadId !== u);
      }
    }
    v.estado = 'ANULADA';
    return { ...resultado, estado: 'ANULADA', saldo: 0, placas: [] };
  }

  placas(): Placa[] {
    return this.db.placas.map((p) => {
      const u = this.db.unidades.find((x) => x.id === p.unidadId)!;
      const v = this.ventaDemo(u.ventaId!);
      return {
        id: p.id, ventaId: v.id, cliente: this.db.clientes.find((c) => c.id === v.clienteId)!.nombre, moto: this.producto(u.productoId).nombre,
        tramite:p.tramite, numeroSerie: u.numeroSerie, estado: p.estado, numero: p.numero, actualizadoEn: p.actualizadoEn,
      };
    }).reverse();
  }

  cambiarPlaca(id: number, estado: EstadoPlaca, numero: string | null): Placa {
    const p = this.db.placas.find((x) => x.id === id) as PlacaDemo;
    exigir(p, 'No se encontró la placa.', 404);
    const orden = PASOS_PLACA.map((x) => x.valor);
    exigir(orden.indexOf(estado) === orden.indexOf(p.estado) + 1, 'La placa avanza un paso a la vez.', 409);
    if (estado === 'LISTA') {
      const limpio = numero?.trim().toUpperCase() ?? '';
      exigir(/^[A-Z0-9-]{5,8}$/.test(limpio), 'Escribe el número de placa, por ejemplo 1234-AB.');
      exigir(!this.db.placas.some((x) => x.numero === limpio), 'Ese número de placa ya está registrado.', 409);
      p.numero = limpio;
    }
    p.estado = estado;
    p.actualizadoEn = new Date().toISOString();
    return this.placas().find((x) => x.id === id)!;
  }

  tramite(id:number,datos:Tramite & { confirmar?: boolean }){
    const p=this.db.placas.find(p=>p.id===id);
    exigir(p,'Placa no encontrada.');
    const venta=this.placas().find(x=>x.id===id)!;
    const {costo,oficina,anio,titulo,inscripcion}=datos;
    exigir(Number.isFinite(costo)&&costo>=0&&redondear(costo)===costo,'Indica un adicional válido.');
    exigir(!inscripcion||(oficina.trim()&&/^\d{4}$/.test(anio)&&/^\d+$/.test(titulo)),'Completa oficina, año y título antes de registrar la consulta.');
    exigir(redondear(this.venta(venta.ventaId).saldo+costo-(p!.tramite?.costo??0))>=0,'Los pagos superarían el nuevo total.');
    const anterior = p!.tramite;
    const mismo = anterior && anterior.oficina === oficina && anterior.anio === anio &&
      anterior.titulo === titulo && anterior.inscripcion === inscripcion;
    const consultado = !inscripcion ? undefined : mismo && !datos.confirmar ? anterior.consultado : new Date().toISOString();
    p!.tramite = { costo, oficina, anio, titulo, inscripcion, consultado };
    return this.placas().find(x=>x.id===id);
  }

  panel(): Panel {
    const activas = this.ventas().filter((v) => v.estado === 'REGISTRADA');
    const lunes = new Date();
    lunes.setHours(0, 0, 0, 0);
    lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
    const porSemana = [5, 4, 3, 2, 1, 0].map((n) => {
      const desde = new Date(lunes); desde.setDate(desde.getDate() - n * 7);
      const hasta = new Date(desde); hasta.setDate(hasta.getDate() + 7);
      const ventas = activas.filter((v) => new Date(v.fecha) >= desde && new Date(v.fecha) < hasta);
      return { desde: desde.toISOString(), total: suma(ventas.map((v) => v.total)), cantidad: ventas.length };
    });
    const conSaldo = activas.filter((v) => v.saldo > 0);
    return {
      ventasSemana: { cantidad: porSemana[5].cantidad, total: porSemana[5].total },
      porCobrar: { cantidad: conSaldo.length, total: suma(conSaldo.map((v) => v.saldo)) },
      stockBajo: this.productos().filter((p) => p.stock <= p.stockMinimo),
      placasEnTramite: this.db.placas.filter((p) => p.estado === 'EN_TRAMITE').length,
      porSemana: porSemana.map(({ desde, total }) => ({ desde, total })),
      ultimas: this.ventas().slice(0, 4),
    };
  }

  private verUsuario({ id, nombre, correo, rol, activo }: UsuarioDemo, yo: number): Usuario {
    return { id, nombre, correo, rol, activo, propio: id === yo };
  }
  private revisarClave(clave: string) {
    exigir(clave?.length >= 8 && clave.length <= 60, 'La contraseña debe tener entre 8 y 60 caracteres.');
  }
  private revisarPagos(pagos: PagoNuevo[], maximo: number) {
    exigir(pagos.every((p) => p.monto > 0), 'El monto del pago debe ser mayor que cero.');
    exigir(suma(pagos.map((p) => p.monto)) <= maximo, `Los pagos superan lo que falta cobrar (S/ ${maximo.toFixed(2)}).`);
  }
  private producto(id: number): Producto {
    const p = this.db.productos.find((x) => x.id === id);
    exigir(p, 'No se encontró el producto.', 404);
    return p!;
  }
  private ventaDemo(id: number): VentaDemo {
    const v = this.db.ventas.find((x) => x.id === id);
    exigir(v, 'No se encontró la venta.', 404);
    return v!;
  }
  private resumen(v: VentaDemo): VentaResumen {
    const total = suma([...v.detalles.map(d=>d.cantidad*d.precioUnitario),...this.placas().filter(p=>p.ventaId===v.id).map(p=>p.tramite?.costo??0)]);
    const saldo = v.estado === 'ANULADA' ? 0 : redondear(total - suma(v.pagos.map((p) => p.monto)));
    return { id: v.id, fecha: v.fecha, cliente: this.db.clientes.find((c) => c.id === v.clienteId)!.nombre, total, saldo, estado: v.estado };
  }
}

export function atender(t: TiendaDemo, req: HttpRequest<unknown>): unknown {
  const ruta = new URL(req.url, 'http://demo').pathname.replace(/^.*\/api/, '');
  const b = structuredClone(req.body) as any;
  const clave = `${req.method} ${ruta.replace(/\/\d+/g, '/:id')}`;
  const id = Number(ruta.match(/\/(\d+)/)?.[1]);
  if (clave === 'POST /auth/ingresar') return t.ingresar(b.correo, b.clave);

  const yo = t.activo(Number(req.headers.get('Authorization')?.replace('Bearer demo-', '')));
  exigir(yo, 'Vuelve a ingresar.', 401);
  const soloAdmin = ['DELETE /productos/:id','DELETE /clientes/:id','PUT /clientes/:id','PUT /placas/:id/tramite','GET /usuarios', 'POST /usuarios', 'PUT /usuarios/:id', 'GET /panel', 'GET /compras', 'GET /proveedores', 'POST /productos', 'PUT /productos/:id', 'POST /compras', 'POST /ventas/:id/anular'];
  exigir(yo!.rol === 'ADMIN' || !soloAdmin.includes(clave), 'Tu usuario no tiene permiso para hacer esto.', 403);

  switch (clave) {
    case 'DELETE /productos/:id': return t.eliminarProducto(id);
    case 'DELETE /clientes/:id': return t.eliminarCliente(id);
    case 'PUT /clientes/:id': return t.crearCliente(b,id);
    case 'PUT /placas/:id/tramite': return t.tramite(id,b);
    case 'GET /panel': return t.panel();
    case 'GET /categorias': return t.categorias();
    case 'GET /productos': return t.productos();
    case 'POST /productos': return t.guardarProducto(b);
    case 'PUT /productos/:id': return t.guardarProducto(b, id);
    case 'GET /productos/:id/unidades': return t.unidades(id);
    case 'GET /clientes': return t.clientes(req.params.get('documento'));
    case 'POST /clientes': return t.crearCliente(b);
    case 'GET /proveedores': return t.proveedores();
    case 'GET /compras': return t.compras();
    case 'POST /compras': return t.registrarCompra(b);
    case 'GET /ventas': return t.ventas();
    case 'GET /ventas/:id': return t.venta(id);
    case 'POST /ventas': return t.registrarVenta(b, yo!.nombre);
    case 'POST /ventas/:id/pagos': return t.agregarPago(id, b);
    case 'POST /ventas/:id/anular': return t.anular(id);
    case 'GET /usuarios': return t.usuarios(yo!.id);
    case 'POST /usuarios': return t.crearUsuario(b, yo!.id);
    case 'PUT /usuarios/:id': return t.editarUsuario(id, b, yo!.id);
    case 'GET /placas': return t.placas();
    case 'PATCH /placas/:id': return t.cambiarPlaca(id, b.estado, b.numero);
    default: throw new ErrorApi(404, 'La ruta no existe.');
  }
}

const tienda = new TiendaDemo();
export const demoInterceptor: HttpInterceptorFn = (req) => {
  try {
    return of(new HttpResponse({ status: 200, body: structuredClone(atender(tienda, req)) })).pipe(delay(180));
  } catch (e) {
    const estado = e instanceof ErrorApi ? e.estado : 500;
    const mensaje = e instanceof ErrorApi ? e.message : 'Ocurrió un error inesperado.';
    return throwError(() => new HttpErrorResponse({ status: estado, error: { mensaje }, url: req.url }));
  }
};
