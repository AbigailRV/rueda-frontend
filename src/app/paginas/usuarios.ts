import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Icono } from '../componentes/icono';
import { Rol, Usuario } from '../modelos/modelos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

@Component({ selector: 'app-usuarios', imports: [FormsModule, Icono], templateUrl: './usuarios.html' })
export class Usuarios {
  private tienda = inject(TiendaService);
  private ventana = viewChild.required<ElementRef<HTMLDialogElement>>('ventana');

  protected usuarios = signal<Usuario[] | null>(null);
  protected error = signal('');
  protected editando = signal<Usuario | null>(null);
  protected errorForm = signal('');
  protected form = { nombre: '', correo: '', clave: '', rol: 'VENDEDOR' as Rol, activo: true };

  constructor() { this.cargar(); }

  private cargar() {
    this.tienda.usuarios().subscribe({ next: (u) => this.usuarios.set(u), error: (e) => this.error.set(mensajeDe(e)) });
  }

  abrir(u?: Usuario) {
    this.editando.set(u ?? null);
    this.form = { nombre: u?.nombre ?? '', correo: u?.correo ?? '', clave: '', rol: u?.rol ?? 'VENDEDOR', activo: u?.activo ?? true };
    this.errorForm.set('');
    this.ventana().nativeElement.showModal();
  }
  cerrar() { this.ventana().nativeElement.close(); }

  guardar() {
    const { nombre, correo, clave, rol, activo } = this.form;
    const u = this.editando();
    const pedido = u
      ? this.tienda.editarUsuario(u.id, { nombre, rol, activo, clave: clave || null })
      : this.tienda.crearUsuario({ nombre, correo, clave, rol });
    pedido.subscribe({
      next: () => { this.cerrar(); this.cargar(); },
      error: (e) => this.errorForm.set(mensajeDe(e)),
    });
  }
}
