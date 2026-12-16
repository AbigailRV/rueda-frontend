import { Component, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cliente, TipoDocumento } from '../modelos/modelos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

@Component({
  selector: 'app-form-cliente',
  imports: [FormsModule],
  template: `
    <form class="pila" (ngSubmit)="guardar()">
      <div class="fila">
        <label class="campo" style="flex: 0 1 110px">Documento<select name="tipo" [(ngModel)]="tipoActual"><option>DNI</option><option>RUC</option><option>CE</option></select></label>
        <label class="campo" style="flex: 1 1 160px">Número<input name="numero" autocomplete="off" required [(ngModel)]="numero" /></label>
      </div>
      <label class="campo">Nombre o razón social<input name="nombre" autocomplete="off" required [(ngModel)]="nombre" /></label>
      <label class="campo">Teléfono, opcional<input type="tel" name="telefono" autocomplete="off" [(ngModel)]="telefono" /></label>
      @if (error()) { <p class="aviso" role="alert">{{ error() }}</p> }
      <button class="boton">Guardar cliente</button>
    </form>
  `,
})
export class FormCliente {
  private tienda = inject(TiendaService);
  tipo = input<TipoDocumento>('DNI');
  documento = input('');
  guardado = output<Cliente>();

  protected tipoActual = linkedSignal(() => this.tipo());
  protected numero = linkedSignal(() => this.documento());
  protected nombre = signal('');
  protected telefono = signal('');
  protected error = signal('');

  guardar() {
    this.error.set('');
    this.tienda.crearCliente({
      tipoDocumento: this.tipoActual(), numeroDocumento: this.numero().trim(), nombre: this.nombre(), telefono: this.telefono().trim() || null,
    }).subscribe({
      next: (c) => { this.nombre.set(''); this.numero.set(''); this.telefono.set(''); this.guardado.emit(c); },
      error: (e) => this.error.set(mensajeDe(e)),
    });
  }
}
