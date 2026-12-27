import { analizar, fichaFoto } from '../servicios/lectura';
import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Icono } from '../componentes/icono';
import { Categoria, Producto, ProductoNuevo } from '../modelos/modelos';
import { SesionService } from '../servicios/sesion.service';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

const VACIO: ProductoNuevo = {
  codigo: '',
  nombre: '',
  marca: '',
  categoriaId: 1,
  precioVenta: 0,
  conSerie: false,
  stockMinimo: 1,
};

@Component({
  selector: 'app-inventario',
  imports: [DecimalPipe, FormsModule, Icono],
  templateUrl: './inventario.html',
})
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
    return (this.productos() ?? []).filter(
      (p) =>
        (!t || p.nombre.toLowerCase().includes(t) || p.codigo.toLowerCase().includes(t)) &&
        (!this.categoria() || p.categoriaId === this.categoria()) &&
        (!this.soloBajo() || p.stock <= p.stockMinimo),
    );
  });
  protected bajos = computed(() => this.visibles().filter((p) => p.stock <= p.stockMinimo).length);

  constructor() {
    this.tienda.categorias().subscribe((c) => this.categorias.set(c));
    this.cargar();
  }

  private cargar() {
    this.tienda.productos().subscribe({
      next: (p) => this.productos.set(p),
      error: (e) => this.error.set(mensajeDe(e)),
    });
  }

  estadoFoto = signal('');
  leyendo = signal(false);
  private turno = 0;
  private sugerencias: Partial<ProductoNuevo> = {};
  async foto(event: Event) {
    const entrada = event.target as HTMLInputElement;
    const file = entrada.files?.[0];
    if (!file) return;
    entrada.value = '';
    const turno = ++this.turno;
    this.leyendo.set(true);
    this.estadoFoto.set(
      'Analizando la foto con IA… La primera vez puede tardar mientras se descarga el modelo.',
    );
    const anterior = { ...this.form };
    try {
      const { texto, evidencia, visual } = await analizar(file, true);
      if (turno !== this.turno) return;
      const { campos, sugerido } = fichaFoto(texto, visual);
      if (this.editando()) {
        delete campos.conSerie;
        if (sugerido) {
          delete campos.nombre;
          delete campos.categoriaId;
        }
      }
      const nuevo = { ...this.form, evidencia };
      // No arrastrar el precio o código de una foto anterior al reemplazarla.
      for (const clave of Object.keys(this.sugerencias)) {
        const k = clave as keyof ProductoNuevo;
        if (nuevo[k] === this.sugerencias[k]) Object.assign(nuevo, { [k]: VACIO[k] });
      }
      this.sugerencias = {};
      for (const [clave, valor] of Object.entries(campos)) {
        const k = clave as keyof ProductoNuevo;
        if (this.form[k] === anterior[k]) {
          Object.assign(nuevo, { [k]: valor });
          if (!this.editando()) Object.assign(this.sugerencias, { [k]: valor });
        }
      }
      if (!this.editando() && nuevo.nombre && !nuevo.codigo) {
        const prefijo = ['', 'MOT', 'BAT', 'ELE', 'REP'][nuevo.categoriaId] || 'PRO';
        nuevo.codigo = prefijo + '-' + Date.now().toString(36).toUpperCase();
        this.sugerencias.codigo = nuevo.codigo;
      }
      this.form = nuevo;
      const mensaje =
        sugerido && !this.editando()
          ? 'La IA sugiere ' + visual!.nombre + '.'
          : Object.keys(campos).length
            ? 'Se leyeron datos de la etiqueta.'
            : 'No se identificó el producto con certeza.';
      this.estadoFoto.set(
        mensaje +
          ' Foto adjunta. Revisa los datos antes de guardar.' +
          (!nuevo.precioVenta ? ' Ingresa el precio de venta.' : ''),
      );
    } catch {
      if (turno === this.turno)
        this.estadoFoto.set('Elige una imagen JPG, PNG o WebP de hasta 16 MB.');
    } finally {
      if (turno === this.turno) this.leyendo.set(false);
    }
  }
  eliminar(p: Producto) {
    if (
      !confirm(
        '¿Eliminar ' +
          p.nombre +
          ' y su foto del inventario? Se retirarán ' +
          p.stock +
          ' unidades de la lista. Se conservarán las operaciones anteriores.',
      )
    )
      return;
    this.error.set('');
    this.tienda
      .eliminar('productos', p.id)
      .subscribe({ next: () => this.cargar(), error: (e) => this.error.set(mensajeDe(e)) });
  }
  abrir(p?: Producto) {
    this.turno++;
    this.sugerencias = {};
    this.leyendo.set(false);
    this.estadoFoto.set('');
    this.editando.set(p?.id ?? null);
    this.form = p
      ? {
          evidencia: p.evidencia,
          codigo: p.codigo,
          nombre: p.nombre,
          marca: p.marca,
          categoriaId: p.categoriaId,
          precioVenta: p.precioVenta,
          conSerie: p.conSerie,
          stockMinimo: p.stockMinimo,
        }
      : { ...VACIO };
    this.errorForm.set('');
    this.ventana().nativeElement.showModal();
  }

  cerrar() {
    this.ventana().nativeElement.close();
  }

  guardar() {
    if (this.leyendo()) return;
    const id = this.editando();
    const pedido = id
      ? this.tienda.editarProducto(id, this.form)
      : this.tienda.crearProducto(this.form);
    pedido.subscribe({
      next: () => {
        this.cerrar();
        this.cargar();
      },
      error: (e) => this.errorForm.set(mensajeDe(e)),
    });
  }
}
