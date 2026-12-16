import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Icono } from '../componentes/icono';
import { Categoria, Producto, ProductoNuevo } from '../modelos/modelos';
import { SesionService } from '../servicios/sesion.service';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

const VACIO: ProductoNuevo = { codigo: '', nombre: '', marca: '', categoriaId: 1, precioVenta: 0, conSerie: false, stockMinimo: 1 };

@Component({ selector: 'app-inventario', imports: [DecimalPipe, FormsModule, Icono], templateUrl: './inventario.html' })
export class Inventario {
  private tienda = inject(TiendaService);
  protected sesion = inject(SesionService);
  private ventana = viewChild.required<ElementRef<HTMLDialogElement>>('ventana');

  protected productos = signal<Producto[] | null>(null);
  protected categorias = signal<Categoria[]>([]);
  protected texto = signal('');
  protected categoria = signal(0);
  protected soloBajo = signal(false);
  protected error = signal('');

  protected editando = signal<number | null>(null);
  protected form: ProductoNuevo = { ...VACIO };
  protected errorForm = signal('');

  protected visibles = computed(() => {
    const t = this.texto().trim().toLowerCase();
    return (this.productos() ?? []).filter((p) =>
      (!t || p.nombre.toLowerCase().includes(t) || p.codigo.toLowerCase().includes(t)) &&
      (!this.categoria() || p.categoriaId === this.categoria()) &&
      (!this.soloBajo() || p.stock <= p.stockMinimo));
  });
  protected bajos = computed(() => this.visibles().filter((p) => p.stock <= p.stockMinimo).length);

  constructor() {
    this.tienda.categorias().subscribe((c) => this.categorias.set(c));
    this.cargar();
  }

  private cargar() {
    this.tienda.productos().subscribe({ next: (p) => this.productos.set(p), error: (e) => this.error.set(mensajeDe(e)) });
  }

  abrir(p?: Producto) {
    this.editando.set(p?.id ?? null);
    this.form = p
      ? { codigo: p.codigo, nombre: p.nombre, marca: p.marca, categoriaId: p.categoriaId, precioVenta: p.precioVenta, conSerie: p.conSerie, stockMinimo: p.stockMinimo }
      : { ...VACIO };
    this.errorForm.set('');
    this.ventana().nativeElement.showModal();
  }

  cerrar() { this.ventana().nativeElement.close(); }

  guardar() {
    const id = this.editando();
    const pedido = id ? this.tienda.editarProducto(id, this.form) : this.tienda.crearProducto(this.form);
    pedido.subscribe({
      next: () => { this.cerrar(); this.cargar(); },
      error: (e) => this.errorForm.set(mensajeDe(e)),
    });
  }
}
