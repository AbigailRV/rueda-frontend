import { Recibo } from '../componentes/recibo';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Icono } from '../componentes/icono';
import { Compra, Producto, Proveedor } from '../modelos/modelos';
import { redondear } from '../modelos/textos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

interface Linea { producto: Producto; cantidad: number; costo: number; series: string }

@Component({ selector: 'app-compras', imports: [Recibo,DatePipe, DecimalPipe, FormsModule, Icono], templateUrl: './compras.html' })
export class Compras {
  private tienda = inject(TiendaService);
  protected compras = signal<Compra[] | null>(null);
  protected proveedores = signal<Proveedor[]>([]);
  protected productos = signal<Producto[]>([]);
  protected proveedor = signal(0);
  protected elegido = signal(0);
  protected lineas = signal<Linea[]>([]);
  protected error = signal('');
  protected aviso = signal('');

  protected libres = computed(() => this.productos().filter((p) => !this.lineas().some((l) => l.producto.id === p.id)));
  protected total = computed(() => redondear(this.lineas().reduce((s, l) => s + l.cantidad * l.costo, 0)));

  constructor() {
    this.tienda.proveedores().subscribe((p) => this.proveedores.set(p));
    this.cargar();
  }

  private cargar() {
    this.tienda.compras().subscribe({ next: (c) => this.compras.set(c), error: (e) => this.error.set(mensajeDe(e)) });
    this.tienda.productos().subscribe((p) => this.productos.set(p));
  }

  agregar() {
    const producto = this.productos().find((p) => p.id === this.elegido());
    if (!producto) return;
    this.aviso.set('');
    this.lineas.update((l) => [...l, { producto, cantidad: 1, costo: 0, series: '' }]);
    this.elegido.set(0);
  }
  cambiar(id: number, datos: Partial<Linea>) {
    this.lineas.update((ls) => ls.map((l) => (l.producto.id === id ? { ...l, ...datos } : l)));
  }
  quitar(id: number) { this.lineas.update((ls) => ls.filter((l) => l.producto.id !== id)); }

  registrar() {
    this.error.set('');
    this.tienda.registrarCompra({
      proveedorId: this.proveedor(),
      detalles: this.lineas().map((l) => ({
        productoId: l.producto.id, cantidad: Number(l.cantidad), costoUnitario: Number(l.costo),
        series: l.producto.conSerie ? l.series.split('\n').map((s) => s.trim().toUpperCase()).filter(Boolean) : [],
      })),
    }).subscribe({
      next: (c) => { this.lineas.set([]); this.proveedor.set(0); this.aviso.set(`Compra ${c.id} registrada. El stock ya se actualizó.`); this.cargar(); },
      error: (e) => this.error.set(mensajeDe(e)),
    });
  }
}
