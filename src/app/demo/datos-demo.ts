import {
  Tramite, Categoria, Cliente, EstadoPlaca, EstadoVenta, MetodoPago, Pago, Producto, Proveedor, Rol, Unidad,
} from '../modelos/modelos';

export interface UsuarioDemo { id: number; activo: boolean; correo: string; clave: string; nombre: string; rol: Rol }
export interface UnidadDemo extends Unidad { productoId: number; ventaId: number | null }
export interface VentaDemo {
  id: number; fecha: string; clienteId: number; vendedor: string; estado: EstadoVenta; pagos: Pago[];
  detalles: { productoId: number; cantidad: number; precioUnitario: number; unidadIds: number[] }[];
}
export interface PlacaDemo { tramite?: Tramite; id: number; unidadId: number; estado: EstadoPlaca; numero: string | null; actualizadoEn: string }
export interface CompraDemo {
  id: number; fecha: string; proveedorId: number;
  detalles: { productoId: number; cantidad: number; costoUnitario: number }[];
}

export interface BaseDemo {
  usuarios: UsuarioDemo[]; categorias: Categoria[]; productos: Producto[]; unidades: UnidadDemo[];
  clientes: Cliente[]; proveedores: Proveedor[]; ventas: VentaDemo[]; placas: PlacaDemo[]; compras: CompraDemo[];
}

const COLORES = ['Rojo', 'Negro', 'Blanco', 'Azul', 'Gris'];
export const CATEGORIA_MOTOS = 1;

function hace(dias: number, hora = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  if (dias > 0) d.setHours(hora, (dias * 7) % 60, 0, 0);
  return d.toISOString();
}

export function crearBase(): BaseDemo {
  const categorias: Categoria[] = [
    { id: 1, nombre: 'Motos eléctricas' }, { id: 2, nombre: 'Baterías' },
    { id: 3, nombre: 'Electrodomésticos' }, { id: 4, nombre: 'Repuestos' },
  ];
  const filas: [string, string, number, number, number, boolean, number, number, string][] = [
    ['MOT-001', 'Scooter Urbano 1000 W', 1, 3200, 2400, true, 3, 2, 'SU1000'],
    ['MOT-002', 'Scooter Carga 1500 W', 1, 4500, 3500, true, 2, 2, 'SC1500'],
    ['BAT-001', 'Batería 60 V 20 Ah', 2, 650, 430, true, 6, 3, 'B60'],
    ['BAT-002', 'Batería 72 V 20 Ah', 2, 780, 520, true, 4, 3, 'B72'],
    ['ELE-001', 'Licuadora 1.5 L', 3, 180, 115, false, 10, 4, ''],
    ['ELE-002', 'Olla arrocera 1.8 L', 3, 210, 140, false, 1, 3, ''],
    ['REP-001', 'Cargador 60 V', 4, 120, 70, false, 7, 5, ''],
    ['REP-002', 'Casco abierto', 4, 95, 55, false, 12, 5, ''],
  ];
  const productos: Producto[] = filas.map((f, i) => ({
    id: i + 1, codigo: f[0], nombre: f[1], marca: 'Demo', categoriaId: f[2],
    categoria: categorias[f[2] - 1].nombre, precioVenta: f[3], conSerie: f[5], stock: f[6], stockMinimo: f[7],
  }));
  const clientes: Cliente[] = ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco'].map((n, i) => ({
    id: i + 1, tipoDocumento: 'DNI', numeroDocumento: `0000000${i + 1}`, nombre: `Cliente Demo ${n}`, telefono: `90000000${i + 1}`,
  }));
  clientes.push({ id: 6, tipoDocumento: 'RUC', numeroDocumento: '20000000001', nombre: 'Empresa Demo SAC', telefono: '900000006' });

  const base: BaseDemo = {
    categorias, productos, clientes, unidades: [], ventas: [], placas: [], compras: [],
    usuarios: [
      { id: 1, activo: true, correo: 'admin@demo.test', clave: 'demo1234', nombre: 'Usuario administrador', rol: 'ADMIN' },
      { id: 2, activo: true, correo: 'vendedor@demo.test', clave: 'demo1234', nombre: 'Usuario vendedor', rol: 'VENDEDOR' },
    ],
    proveedores: [{ id: 1, ruc: '20000000002', nombre: 'Proveedor Demo SAC' }, { id: 2, ruc: '20000000003', nombre: 'Importadora Demo EIRL' }],
  };

  const historial: [number, number, [number, number][], number][] = [
    [40, 1, [[1, 1], [8, 1]], 0], [39, 3, [[2, 1]], 0], [37, 4, [[3, 2]], 0],
    [33, 2, [[2, 1], [7, 1]], 0], [31, 5, [[1, 1]], 0], [30, 3, [[5, 2], [6, 1]], 0],
    [26, 6, [[2, 2]], 0], [24, 1, [[4, 1]], 0],
    [20, 4, [[1, 1], [8, 2]], 0], [18, 2, [[1, 1]], 0], [17, 5, [[6, 2], [5, 1]], 0],
    [12, 6, [[2, 2]], 0], [11, 3, [[1, 1], [7, 1]], 0], [9, 1, [[3, 1]], 0],
    [6, 4, [[1, 1]], 1700], [5, 2, [[5, 2]], 0], [2, 5, [[4, 1], [7, 1]], 0], [1, 6, [[2, 1]], 0],
    [0, 1, [[1, 1], [7, 1]], 320],
  ];
  const metodos: MetodoPago[] = ['EFECTIVO', 'YAPE', 'TRANSFERENCIA', 'TARJETA'];
  const vendidos = new Map<number, number>();
  let idUnidad = 1;
  const nuevaUnidad = (p: Producto, n: number, ventaId: number | null) => {
    const prefijo = filas[p.id - 1][8];
    const u: UnidadDemo = {
      id: idUnidad++, productoId: p.id, ventaId, numeroSerie: `${prefijo}-${String(n).padStart(4, '0')}`,
      color: p.categoriaId === CATEGORIA_MOTOS ? COLORES[n % COLORES.length] : null,
    };
    base.unidades.push(u);
    return u;
  };

  historial.forEach(([dias, clienteId, items, saldo], i) => {
    const id = i + 30;
    const fecha = hace(dias, 9 + (i % 8));
    const detalles = items.map(([productoId, cantidad]) => {
      const p = productos[productoId - 1];
      const antes = vendidos.get(productoId) ?? 0;
      vendidos.set(productoId, antes + cantidad);
      const unidadIds: number[] = [];
      for (let k = 1; p.conSerie && k <= cantidad; k++) {
        const u = nuevaUnidad(p, antes + k, id);
        unidadIds.push(u.id);
        if (p.categoriaId === CATEGORIA_MOTOS) {
          const estado: EstadoPlaca = dias > 16 ? 'ENTREGADA' : dias > 10 ? 'LISTA' : dias > 0 ? 'EN_TRAMITE' : 'PENDIENTE';
          base.placas.push({
            id: base.placas.length + 1, unidadId: u.id, estado, actualizadoEn: fecha,
            numero: estado === 'ENTREGADA' || estado === 'LISTA' ? `DEMO-${String(base.placas.length + 1).padStart(2, '0')}` : null,
          });
        }
      }
      return { productoId, cantidad, precioUnitario: p.precioVenta, unidadIds };
    });
    const total = detalles.reduce((s, d) => s + d.cantidad * d.precioUnitario, 0);
    base.ventas.push({
      id, fecha, clienteId, vendedor: 'Usuario vendedor', estado: 'REGISTRADA', detalles,
      pagos: [{ metodo: metodos[i % metodos.length], monto: total - saldo, fecha }],
    });
  });

  productos.forEach((p) => {
    const antes = vendidos.get(p.id) ?? 0;
    for (let k = 1; p.conSerie && k <= p.stock; k++) nuevaUnidad(p, antes + k, null);
  });
  base.compras.push({
    id: 1, fecha: hace(45), proveedorId: 1,
    detalles: productos.map((p) => ({ productoId: p.id, cantidad: p.stock + (vendidos.get(p.id) ?? 0), costoUnitario: filas[p.id - 1][4] })),
  });
  return base;
}
