import { SesionService } from '../servicios/sesion.service';
import { DatePipe } from '@angular/common';
import { Component, linkedSignal, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Placa, Tramite } from '../modelos/modelos';
import { PASOS_PLACA, siguientePaso } from '../modelos/textos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

@Component({
  selector: 'app-pasos-placa',
  imports: [DatePipe, FormsModule],
  template: `
    <section class="registro pila">
      <h3>Inscripción en SUNARP</h3>

      @if (placa().tramite; as t) {
        <div class="resumen">
          <strong>{{ t.inscripcion || 'Sin consulta registrada' }}</strong>
          @if (t.consultado) {
            <small
              >Última consulta registrada el {{ t.consultado | date: 'dd/MM/yyyy HH:mm' }}</small
            >
          }
          @if (t.titulo) {
            <span>{{ t.oficina }} · {{ t.anio }} · Título {{ t.titulo }}</span>
          }
          <small>Adicional S/ {{ t.costo.toFixed(2) }}</small>
        </div>
      }
      @if (sesion.esAdmin() && sesion.local()) {
        <form class="pila" (ngSubmit)="guardar()">
          <label class="campo"
            >Oficina registral<input
              name="oficina"
              [(ngModel)]="datos().oficina"
              maxlength="70"
              placeholder="Ej. Huancayo"
          /></label>
          <div class="fila">
            <label class="campo" style="flex:1"
              >Año<input name="anio" inputmode="numeric" maxlength="4" [(ngModel)]="datos().anio"
            /></label>
            <label class="campo" style="flex:2"
              >N.º de título<input
                name="titulo"
                inputmode="numeric"
                maxlength="12"
                [(ngModel)]="datos().titulo"
            /></label>
          </div>
          <label class="campo"
            >Adicional por placa (S/)<input
              type="number"
              min="0"
              step="0.01"
              required
              name="costo"
              [(ngModel)]="datos().costo"
            />
            <small>Se suma al saldo de la venta. Deja 0 si está incluido.</small>
          </label>
          @if (cambioTitulo() && placa().tramite?.consultado) {
            <p class="aviso">Al cambiar de título se borrará el estado anterior.</p>
          }
          <button class="boton claro" [disabled]="guardando() || !!resultado()">
            Guardar datos y costo
          </button>
          <div class="consulta pila">
            <small
              >Abre Síguelo en otra pestaña, verifica el título y vuelve aquí para registrar el
              resultado. En esta demo usa solo datos ficticios.</small
            >
            <div class="acciones">
              <a
                class="boton"
                href="https://siguelo.sunarp.gob.pe/siguelo/seguimiento"
                target="_blank"
                rel="noopener noreferrer"
                >Consultar SUNARP ↗</a
              >
              <button
                class="boton claro"
                type="button"
                (click)="copiar()"
                [disabled]="!datos().titulo"
              >
                Copiar título
              </button>
            </div>
            @if (aviso()) {
              <small role="status">{{ aviso() }}</small>
            }
            <label class="campo"
              >Resultado de la consulta
              <select name="estadoSunarp" [(ngModel)]="resultado">
                <option value="">Selecciona el estado que viste</option>
                @for (estado of estados; track estado) {
                  <option [value]="estado">{{ estado }}</option>
                }
                <option value="otro">Otro estado</option>
              </select>
            </label>
            @if (resultado() === 'otro') {
              <label class="campo"
                >Estado en Síguelo<input name="otro" maxlength="80" [(ngModel)]="otro"
              /></label>
            }
            <button
              type="button"
              class="boton"
              [disabled]="!estadoNuevo() || guardando()"
              (click)="guardar(true)"
            >
              Registrar consulta
            </button>
            <small>Se guardarán los datos, el costo y la fecha, aunque el estado siga igual.</small>
          </div>
          @if (fallo()) {
            <p class="aviso" role="alert">{{ fallo() }}</p>
          }
        </form>
      } @else {
        <a
          href="https://siguelo.sunarp.gob.pe/siguelo/seguimiento"
          target="_blank"
          rel="noopener noreferrer"
          >Consultar SUNARP ↗</a
        >
      }
    </section>
    <h3>Entrega de placa</h3>
    <ol>
      @for (p of pasos; track p.valor) {
        <li
          [class.hecho]="$index <= actual()"
          [attr.aria-current]="$index === actual() ? 'step' : null"
        >
          <span class="punto"></span>
          <span
            ><strong>{{ p.texto }}</strong>
            @if ($index === actual()) {
              <br /><span class="suave">Desde el {{ placa().actualizadoEn | date: 'd MMM' }}</span>
            }
          </span>
        </li>
      }
    </ol>
    @if (placa().numero) {
      <p class="numero">
        <span class="placa-numero">{{ placa().numero }}</span>
      </p>
    }
    @if (siguiente(); as s) {
      <form class="pila" (ngSubmit)="avanzar()">
        @if (s.valor === 'LISTA') {
          <label class="campo"
            >Número de placa<input
              name="numero"
              placeholder="1234-AB"
              autocomplete="off"
              required
              [(ngModel)]="numero"
          /></label>
        }
        @if (error()) {
          <p class="aviso" role="alert">{{ error() }}</p>
        }
        <button class="boton claro">Pasar a “{{ s.texto }}”</button>
      </form>
    }
  `,
  styles: `
    .resumen {
      display: grid;
      gap: 5px;
      background: var(--fila);
      padding: 14px;
      border-radius: 10px;
      overflow-wrap: anywhere;
    }
    .consulta {
      border-top: 1px solid var(--linea);
      padding-top: 16px;
    }
    .registro .campo {
      min-width: 0;
    }
    .registro select {
      width: 100%;
      min-width: 0;
    }
    .registro {
      margin-bottom: 18px;
      border-bottom: 1px solid var(--borde);
      padding-bottom: 18px;
    }
    .fila input {
      width: 100%;
      min-width: 0;
    }
    h3 {
      margin-bottom: 10px;
    }
    ol {
      display: grid;
      gap: 16px;
      margin-bottom: 18px;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      gap: 14px;
      color: var(--suave);
    }
    .punto {
      flex: none;
      width: 22px;
      height: 22px;
      border: 2px solid var(--borde);
      border-radius: 50%;
    }
    .hecho {
      color: var(--tinta);
    }
    .hecho .punto {
      background: var(--sol);
      border-color: var(--sol);
    }
    .numero {
      margin-bottom: 18px;
      font-size: 22px;
    }
  `,
})
export class PasosPlaca {
  private tienda = inject(TiendaService);
  placa = input.required<Placa>();
  cambio = output<Placa>();

  protected pasos = PASOS_PLACA;
  protected actual = computed(() => PASOS_PLACA.findIndex((p) => p.valor === this.placa().estado));
  protected siguiente = computed(() => siguientePaso(this.placa().estado));
  protected numero = signal('');
  protected error = signal('');

  sesion = inject(SesionService);
  datos = linkedSignal<Tramite>(() => ({
    costo: 0,
    oficina: '',
    anio: '',
    titulo: '',
    inscripcion: '',
    ...this.placa().tramite,
  }));
  fallo = signal('');
  aviso = signal('');

  estados = [
    'En calificación',
    'Observado',
    'Liquidado',
    'Inscrito',
    'Tachado',
    'Pendiente',
    'Suspendido',
    'En trámite',
  ];
  resultado = linkedSignal(() => {
    this.placa();
    return '';
  });
  otro = signal('');
  estadoNuevo = computed(() =>
    this.resultado() === 'otro' ? this.otro().trim() : this.resultado(),
  );
  guardando = signal(false);
  cambioTitulo() {
    const a = this.placa().tramite,
      d = this.datos();
    return (
      !a ||
      a.titulo !== d.titulo.trim() ||
      a.anio !== d.anio.trim() ||
      a.oficina !== d.oficina.trim()
    );
  }
  async copiar() {
    try {
      await navigator.clipboard.writeText(this.datos().titulo.trim());
      this.aviso.set('Número de título copiado.');
    } catch {
      this.aviso.set('Selecciona el número de título y cópialo manualmente.');
    }
  }
  guardar(confirmar = false) {
    if (this.guardando() || (confirmar ? !this.estadoNuevo() : !!this.resultado())) return;
    const d = this.datos();
    const oficina = d.oficina.trim(),
      anio = d.anio.trim(),
      titulo = d.titulo.trim();
    if (
      (confirmar || oficina || anio || titulo) &&
      (!oficina || !/^\d{4}$/.test(anio) || !/^\d{1,12}$/.test(titulo))
    ) {
      this.fallo.set('Completa la oficina, el año de cuatro cifras y el número de título.');
      return;
    }
    const inscripcion = confirmar ? this.estadoNuevo() : this.cambioTitulo() ? '' : d.inscripcion;
    this.guardando.set(true);
    this.fallo.set('');
    this.tienda
      .gestionarPlaca(
        this.placa().id,
        { oficina, anio, titulo, costo: d.costo, inscripcion },
        confirmar,
      )
      .subscribe({
        next: (p) => {
          this.guardando.set(false);
          this.cambio.emit(p);
        },
        error: (e) => {
          this.guardando.set(false);
          this.fallo.set(mensajeDe(e));
        },
      });
  }
  avanzar() {
    this.error.set('');
    this.tienda
      .cambiarPlaca(this.placa().id, this.siguiente()!.valor, this.numero() || null)
      .subscribe({
        next: (p) => this.cambio.emit(p),
        error: (e) => this.error.set(mensajeDe(e)),
      });
  }
}
