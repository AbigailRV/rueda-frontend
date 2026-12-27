import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  Tramite, Categoria, Cliente, ClienteNuevo, Compra, CompraNueva, EstadoPlaca, PagoNuevo, Panel, Placa,
  Producto, ProductoNuevo, Proveedor, Unidad, Usuario, UsuarioCambio, UsuarioNuevo, Venta, VentaNueva, VentaResumen,
} from '../modelos/modelos';

export function mensajeDe(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.error?.mensaje) return error.error.mensaje;
  return 'No se pudo conectar con el servidor. Inténtalo otra vez.';
}

@Injectable({ providedIn: 'root' })
export class TiendaService {
  private http = inject(HttpClient);
  private url = environment.apiUrl;

  panel() { return this.http.get<Panel>(`${this.url}/panel`); }

  categorias() { return this.http.get<Categoria[]>(`${this.url}/categorias`); }
  productos() { return this.http.get<Producto[]>(`${this.url}/productos`); }
  crearProducto(p: ProductoNuevo) { return this.http.post<Producto>(`${this.url}/productos`, p); }
  editarProducto(id: number, p: ProductoNuevo) { return this.http.put<Producto>(`${this.url}/productos/${id}`, p); }
  unidades(productoId: number) { return this.http.get<Unidad[]>(`${this.url}/productos/${productoId}/unidades`); }

  clientes(documento?: string) {
    const params = documento ? new HttpParams().set('documento', documento) : undefined;
    return this.http.get<Cliente[]>(`${this.url}/clientes`, { params });
  }
  crearCliente(c: ClienteNuevo) { return this.http.post<Cliente>(`${this.url}/clientes`, c); }

  editarCliente(id:number,c:ClienteNuevo){return this.http.put<Cliente>(this.url+'/clientes/'+id,c)}
  eliminar(tipo:'productos'|'clientes',id:number){return this.http.delete(this.url+'/'+tipo+'/'+id)}
  gestionarPlaca(id:number,datos:Tramite,confirmar=false){
    return this.http.put<Placa>(this.url+'/placas/'+id+'/tramite',{...datos,confirmar});
  }

  proveedores() { return this.http.get<Proveedor[]>(`${this.url}/proveedores`); }
  compras() { return this.http.get<Compra[]>(`${this.url}/compras`); }
  registrarCompra(c: CompraNueva) { return this.http.post<Compra>(`${this.url}/compras`, c); }

  ventas() { return this.http.get<VentaResumen[]>(`${this.url}/ventas`); }
  venta(id: number) { return this.http.get<Venta>(`${this.url}/ventas/${id}`); }
  registrarVenta(v: VentaNueva) { return this.http.post<Venta>(`${this.url}/ventas`, v); }
  agregarPago(id: number, p: PagoNuevo) { return this.http.post<Venta>(`${this.url}/ventas/${id}/pagos`, p); }
  anularVenta(id: number) { return this.http.post<Venta>(`${this.url}/ventas/${id}/anular`, {}); }

  usuarios() { return this.http.get<Usuario[]>(`${this.url}/usuarios`); }
  crearUsuario(u: UsuarioNuevo) { return this.http.post<Usuario>(`${this.url}/usuarios`, u); }
  editarUsuario(id: number, u: UsuarioCambio) { return this.http.put<Usuario>(`${this.url}/usuarios/${id}`, u); }

  placas() { return this.http.get<Placa[]>(`${this.url}/placas`); }
  cambiarPlaca(id: number, estado: EstadoPlaca, numero: string | null) {
    return this.http.patch<Placa>(`${this.url}/placas/${id}`, { estado, numero });
  }
}
