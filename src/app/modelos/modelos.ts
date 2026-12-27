export type Rol = 'ADMIN' | 'VENDEDOR';
export type TipoDocumento = 'DNI' | 'RUC' | 'CE';
export type MetodoPago = 'EFECTIVO' | 'YAPE' | 'PLIN' | 'TARJETA' | 'TRANSFERENCIA';
export type EstadoVenta = 'REGISTRADA' | 'ANULADA';
export type EstadoPlaca = 'PENDIENTE' | 'EN_TRAMITE' | 'LISTA' | 'ENTREGADA';

export interface Sesion {
  token: string;
  nombre: string;
  rol: Rol;
}

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
  activo: boolean;
  propio: boolean;
}

export interface UsuarioNuevo {
  nombre: string;
  correo: string;
  clave: string;
  rol: Rol;
}

export interface UsuarioCambio {
  nombre: string;
  rol: Rol;
  activo: boolean;
  clave: string | null;
}

export interface Categoria {
  id: number;
  nombre: string;
}

export interface Producto {
  id: number;
  codigo: string;
  nombre: string;
  marca: string;
  categoriaId: number;
  categoria: string;
  precioVenta: number;
  conSerie: boolean;
  stock: number;
  stockMinimo: number;
  evidencia?: string;
}

export type ProductoNuevo = Omit<Producto, 'id' | 'categoria' | 'stock'>;

export interface Unidad {
  id: number;
  numeroSerie: string;
  color: string | null;
}

export interface Cliente {
  id: number;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombre: string;
  telefono: string | null;
}

export type ClienteNuevo = Omit<Cliente, 'id'>;

export interface Proveedor {
  id: number;
  ruc: string;
  nombre: string;
}

export interface Pago {
  metodo: MetodoPago;
  monto: number;
  fecha: string;
}

export type PagoNuevo = Omit<Pago, 'fecha'>;

export interface VentaResumen {
  id: number;
  fecha: string;
  cliente: string;
  total: number;
  saldo: number;
  estado: EstadoVenta;
}

export interface DetalleVenta {
  productoId: number;
  producto: string;
  series: string[];
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Tramite {
  costo: number;
  oficina: string;
  anio: string;
  titulo: string;
  inscripcion: string;
  consultado?: string;
}

export interface Placa {
  tramite?: Tramite;
  id: number;
  ventaId: number;
  cliente: string;
  moto: string;
  numeroSerie: string;
  estado: EstadoPlaca;
  numero: string | null;
  actualizadoEn: string;
}

export interface Venta extends Omit<VentaResumen, 'cliente'> {
  cliente: Cliente;
  vendedor: string;
  detalles: DetalleVenta[];
  pagos: Pago[];
  placas: Placa[];
}

export interface VentaNueva {
  clienteId: number;
  detalles: { productoId: number; cantidad: number; unidadIds: number[] }[];
  pagos: PagoNuevo[];
}

export interface Compra {
  id: number;
  fecha: string;
  proveedor: string;
  detalles: { producto: string; cantidad: number; costoUnitario: number }[];
  total: number;
}

export interface CompraNueva {
  proveedorId: number;
  detalles: { productoId: number; cantidad: number; costoUnitario: number; series: string[] }[];
}

export interface Panel {
  ventasSemana: { cantidad: number; total: number };
  porCobrar: { cantidad: number; total: number };
  stockBajo: Producto[];
  placasEnTramite: number;
  porSemana: { desde: string; total: number }[];
  ultimas: VentaResumen[];
}
