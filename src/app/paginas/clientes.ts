import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormCliente } from '../componentes/form-cliente';
import { Icono } from '../componentes/icono';
import { Cliente } from '../modelos/modelos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

@Component({ selector: 'app-clientes', imports: [FormsModule, FormCliente, Icono], templateUrl: './clientes.html' })
export class Clientes {
  private tienda = inject(TiendaService);
  private ventana = viewChild.required<ElementRef<HTMLDialogElement>>('ventana');
  protected clientes = signal<Cliente[] | null>(null);
  protected error = signal('');
  protected texto = signal('');
  protected visibles = computed(() => {
    const t = this.texto().trim().toLowerCase();
    return (this.clientes() ?? []).filter((c) => c.nombre.toLowerCase().includes(t) || c.numeroDocumento.includes(t));
  });

  constructor() { this.cargar(); }

  private cargar() {
    this.tienda.clientes().subscribe({ next: (c) => this.clientes.set(c), error: (e) => this.error.set(mensajeDe(e)) });
  }
  abrir() { this.ventana().nativeElement.showModal(); }
  cerrar() { this.ventana().nativeElement.close(); }
  guardado() { this.cerrar(); this.cargar(); }
}
