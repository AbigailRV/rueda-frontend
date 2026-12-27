import { analizar, leerDni } from '../servicios/lectura';
import { SesionService } from '../servicios/sesion.service';
import { Component, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cliente, TipoDocumento } from '../modelos/modelos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

@Component({
  selector: 'app-form-cliente',
  imports: [FormsModule],
  template: `
    <form class="pila" (ngSubmit)="guardar()">
      @if (sesion.local() && tipoActual() === 'DNI') {
        <label class="lector"
          >Leer foto del DNI
          <small>Solo documentos ficticios. La foto se procesa en este equipo y se descarta.</small>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            (change)="leer($event)"
            [disabled]="leyendo()"
          />
        </label>
        <p class="suave" role="status">{{ estado() }}</p>
      }
      <div class="fila">
        <label class="campo" style="flex: 0 1 110px"
          >Documento<select name="tipo" [(ngModel)]="tipoActual">
            <option>DNI</option>
            <option>RUC</option>
            <option>CE</option>
          </select></label
        >
        <label class="campo" style="flex: 1 1 160px"
          >Número<input name="numero" autocomplete="off" required [(ngModel)]="numero"
        /></label>
      </div>
      <label class="campo"
        >Nombre o razón social<input name="nombre" autocomplete="off" required [(ngModel)]="nombre"
      /></label>
      <label class="campo"
        >WhatsApp, opcional<input
          placeholder="Ej. 900 000 000"
          type="tel"
          name="telefono"
          autocomplete="off"
          [(ngModel)]="telefono"
      /></label>
      @if (error()) {
        <p class="aviso" role="alert">{{ error() }}</p>
      }
      <button [disabled]="leyendo()" class="boton">Guardar cliente</button>
    </form>
  `,
})
export class FormCliente {
  private tienda = inject(TiendaService);
  tipo = input<TipoDocumento>('DNI');
  documento = input('');
  guardado = output<Cliente>();

  protected sesion = inject(SesionService);
  cliente = input<Cliente | null>(null);
  leyendo = signal(false);
  estado = signal('');
  async leer(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    this.leyendo.set(true);
    this.estado.set('Leyendo DNI…');
    try {
      const { nombre, numero } = leerDni((await analizar(file)).texto);
      if (this.tipoActual() !== 'DNI') return;
      if (nombre) this.nombre.set(nombre);
      if (numero) this.numero.set(numero);
      this.estado.set(
        nombre && numero
          ? 'Revisa los datos antes de guardar.'
          : 'Lectura parcial. Revisa los campos o prueba otra foto.',
      );
    } catch {
      this.estado.set('No se pudo leer. Usa una foto frontal nítida o completa los campos.');
    } finally {
      this.leyendo.set(false);
    }
  }
  protected tipoActual = linkedSignal(() => this.cliente()?.tipoDocumento ?? this.tipo());
  protected numero = linkedSignal(() => this.cliente()?.numeroDocumento ?? this.documento());
  protected nombre = linkedSignal(() => this.cliente()?.nombre ?? '');
  protected telefono = linkedSignal(() => this.cliente()?.telefono ?? '');
  protected error = signal('');

  guardar() {
    this.error.set('');
    if (this.leyendo()) return;
    const tel = this.telefono().replace(/[ +()-]/g, '');
    if (tel && !/^\d{9,15}$/.test(tel)) {
      this.error.set('Revisa el número de WhatsApp.');
      return;
    }
    const datos = {
      tipoDocumento: this.tipoActual(),
      numeroDocumento: this.numero().trim(),
      nombre: this.nombre(),
      telefono: tel || null,
    };
    const id = this.cliente()?.id;
    (id ? this.tienda.editarCliente(id, datos) : this.tienda.crearCliente(datos)).subscribe({
      next: (c) => {
        this.nombre.set('');
        this.numero.set('');
        this.telefono.set('');
        this.guardado.emit(c);
      },
      error: (e) => this.error.set(mensajeDe(e)),
    });
  }
}
