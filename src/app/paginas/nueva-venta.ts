import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FormCliente } from '../componentes/form-cliente';
import { Icono } from '../componentes/icono';
import { Moto, tonoMoto } from '../componentes/moto';
import { Cliente, MetodoPago, PagoNuevo, Producto, TipoDocumento, Unidad } from '../modelos/modelos';
import { METODOS, redondear, textoMetodo } from '../modelos/textos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

interface Linea { producto: Producto; cantidad: number; unidades: Unidad[]; elegidas: number[] }

@Component({ selector: 'app-nueva-venta', imports: [DecimalPipe, FormsModule, RouterLink, Icono, FormCliente, Moto], templateUrl: './nueva-venta.html', styleUrl: './nueva-venta.css' })
export class NuevaVenta {
  private tienda = inject(TiendaService);
  private router = inject(Router);

  protected metodos = METODOS;
  protected tono = tonoMoto;
  protected textoMetodo = textoMetodo;

  protected tipo = signal<TipoDocumento>('DNI');
  protected documento = signal('');
  protected cliente = signal<Cliente | null>(null);
  protected noEncontrado = signal(false);

  protected productos = signal<Producto[]>([]);
  protected elegido = signal(0);
  protected lineas = signal<Linea[]>([]);

  protected pagos = signal<PagoNuevo[]>([]);
  protected metodo = signal<MetodoPago>('EFECTIVO');
  protected monto = signal<number | null>(null);

  protected error = signal('');
  protected guardando = signal(false);

  protected libres = computed(() => this.productos().filter((p) => p.stock > 0 && !this.lineas().some((l) => l.producto.id === p.id)));
  protected total = computed(() => redondear(this.lineas().reduce((s, l) => s + this.cantidad(l) * l.producto.precioVenta, 0)));
  protected saldo = computed(() => redondear(this.total() - this.pagos().reduce((s, p) => s + p.monto, 0)));

  constructor() {
    this.tienda.productos().subscribe({ next: (p) => this.productos.set(p), error: (e) => this.error.set(mensajeDe(e)) });
  }

  cantidad(l: Linea) { return l.producto.conSerie ? l.elegidas.length : l.cantidad; }

  buscarCliente() {
    this.error.set('');
    this.tienda.clientes(this.documento().trim() || '-').subscribe({
      next: (lista) => {
        const c = lista.find((x) => x.tipoDocumento === this.tipo()) ?? null;
        this.cliente.set(c);
        this.noEncontrado.set(!c);
      },
      error: (e) => this.error.set(mensajeDe(e)),
    });
  }

  usarCliente(c: Cliente) { this.cliente.set(c); this.noEncontrado.set(false); }
  cambiarCliente() { this.cliente.set(null); this.documento.set(''); }

  agregarProducto() {
    const producto = this.productos().find((p) => p.id === this.elegido());
    if (!producto) return;
    this.elegido.set(0);
    if (!producto.conSerie) {
      this.lineas.update((l) => [...l, { producto, cantidad: 1, unidades: [], elegidas: [] }]);
      return;
    }
    this.tienda.unidades(producto.id).subscribe({
      next: (unidades) => this.lineas.update((l) => [...l, { producto, cantidad: 1, unidades, elegidas: unidades.slice(0, 1).map((u) => u.id) }]),
      error: (e) => this.error.set(mensajeDe(e)),
    });
  }

  cambiar(id: number, datos: Partial<Linea>) {
    this.lineas.update((ls) => ls.map((l) => (l.producto.id === id ? { ...l, ...datos } : l)));
  }
  marcar(l: Linea, unidadId: number) {
    const elegidas = l.elegidas.includes(unidadId) ? l.elegidas.filter((x) => x !== unidadId) : [...l.elegidas, unidadId];
    this.cambiar(l.producto.id, { elegidas });
  }
  quitar(id: number) { this.lineas.update((ls) => ls.filter((l) => l.producto.id !== id)); }

  agregarPago() {
    const monto = redondear(Number(this.monto()));
    if (!(monto > 0) || monto > this.saldo()) {
      this.error.set(this.saldo() > 0 ? `El pago debe ser mayor que cero y no pasar de S/ ${this.saldo().toFixed(2)}.` : 'No queda saldo por pagar.');
      return;
    }
    this.error.set('');
    this.pagos.update((p) => [...p, { metodo: this.metodo(), monto }]);
    this.monto.set(null);
  }
  quitarPago(i: number) { this.pagos.update((p) => p.filter((_, k) => k !== i)); }

  registrar() {
    const cliente = this.cliente();
    if (!cliente) { this.error.set('Busca o registra al cliente antes de continuar.'); return; }
    this.error.set('');
    this.guardando.set(true);
    this.tienda.registrarVenta({
      clienteId: cliente.id,
      detalles: this.lineas().map((l) => ({ productoId: l.producto.id, cantidad: Number(this.cantidad(l)), unidadIds: l.elegidas })),
      pagos: this.pagos(),
    }).subscribe({
      next: (v) => this.router.navigate(['/ventas', v.id], { state: { nueva: true } }),
      error: (e) => { this.error.set(mensajeDe(e)); this.guardando.set(false); },
    });
  }
}
