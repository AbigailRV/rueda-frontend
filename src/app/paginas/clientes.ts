import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormCliente } from '../componentes/form-cliente';
import { SesionService } from '../servicios/sesion.service';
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
    return (this.clientes() ?? []).filter((c) => c.nombre.toLowerCase().includes(t) || c.numeroDocumento.includes(t)||c.telefono?.includes(t));
  });

  constructor() { this.cargar(); }

  private cargar() {
    this.tienda.clientes().subscribe({ next: (c) => this.clientes.set(c), error: (e) => this.error.set(mensajeDe(e)) });
  }
  sesion=inject(SesionService);
  aviso=signal('');
  editar=signal<Cliente|null>(null);
  abierto=signal(false);
  whatsapp(n:string){const numero=n.replace(/\D/g,'');return 'https://wa.me/'+(numero.length===9?'51':'')+numero}
  eliminar(c:Cliente){
    if(!confirm('¿Eliminar a '+c.nombre+' de clientes? Se conservará el historial de ventas.'))return;
    this.tienda.eliminar('clientes',c.id).subscribe({next:()=>this.cargar(),error:e=>this.error.set(mensajeDe(e))});
  }
  abrir(c:Cliente|null=null) {this.aviso.set('');this.editar.set(c);this.abierto.set(true); this.ventana().nativeElement.showModal(); }
  cerrar() { this.abierto.set(false);this.ventana().nativeElement.close(); }
  guardado(c:Cliente) {
    this.aviso.set((this.editar()?'Cliente actualizado · ':'Cliente registrado · ')+c.nombre);
    this.texto.set('');
    this.cerrar();
    this.cargar();
  }
}
