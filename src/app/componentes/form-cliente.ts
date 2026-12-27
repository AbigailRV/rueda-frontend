import { analizar, validarDni } from '../servicios/lectura';
import { SesionService } from '../servicios/sesion.service';
import {
  Component,
  InjectionToken,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cliente, TipoDocumento } from '../modelos/modelos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

export const LECTOR_DNI = new InjectionToken<typeof analizar>('Lector DNI', {
  factory: () => analizar,
});

@Component({
  selector: 'app-form-cliente',
  imports: [FormsModule],
  template: `
    <form class="pila" (ngSubmit)="guardar()">
      @if (sesion.local() && tipoActual() === 'DNI') {
        <label class="lector"
          >Registrar DNI con IA
          <small>Solo DNI ficticios. La foto se lee en este equipo y se descarta.</small>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            (change)="leer($event)"
            [disabled]="leyendo() || guardando()"
          />
        </label>
        @if (!cliente()) {
          <label class="marca"
            ><input
              type="checkbox"
              name="autoDni"
              [(ngModel)]="autoDni"
              [disabled]="leyendo() || guardando()"
            />
            Guardar automáticamente si ambas lecturas coinciden</label
          >
        }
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
      <button [disabled]="leyendo() || guardando()" class="boton">Guardar cliente</button>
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
  private analizar = inject(LECTOR_DNI);
  private vida = inject(DestroyRef);
  autoDni = signal(true);
  guardando = signal(false);
  leyendo = signal(false);
  estado = signal('');
  async leer(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    const inicial = [this.numero(), this.nombre(), this.telefono()];
    this.error.set('');
    this.leyendo.set(true);
    this.estado.set('Leyendo el DNI y comprobando los datos…');
    try {
      const { texto, segunda, confianza } = await this.analizar(file);
      if (this.vida.destroyed || this.tipoActual() !== 'DNI') return;
      const { nombre, numero, seguro } = validarDni(texto, segunda, confianza);
      if (
        this.numero() !== inicial[0] ||
        this.nombre() !== inicial[1] ||
        this.telefono() !== inicial[2]
      ) {
        this.estado.set('Conservamos lo que escribiste durante la lectura. Revisa los datos.');
        return;
      }
      if (inicial[0] && numero && inicial[0] !== numero) {
        this.estado.set('El número leído no coincide con el ingresado. Revisa el documento.');
        return;
      }
      if (nombre) this.nombre.set(nombre);
      if (numero) this.numero.set(numero);
      if (seguro && this.autoDni() && !this.cliente() && !inicial[1]) {
        this.leyendo.set(false);
        this.estado.set('Datos verificados en dos lecturas. Registrando…');
        this.guardar();
      } else
        this.estado.set(
          seguro
            ? 'Revisa los datos antes de guardar.'
            : !nombre
              ? 'No se leyó el nombre completo. Prueba otra foto de frente y sin reflejos o escríbelo manualmente.'
              : 'Revisa los datos antes de guardar. La lectura requiere confirmación manual.',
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
    if (this.leyendo() || this.guardando()) return;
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
    this.guardando.set(true);
    const id = this.cliente()?.id;
    (id ? this.tienda.editarCliente(id, datos) : this.tienda.crearCliente(datos)).subscribe({
      next: (c) => {
        this.guardando.set(false);
        this.nombre.set('');
        this.numero.set('');
        this.telefono.set('');
        this.guardado.emit(c);
      },
      error: (e) => {
        this.guardando.set(false);
        this.estado.set('');
        this.error.set(mensajeDe(e));
      },
    });
  }
}
