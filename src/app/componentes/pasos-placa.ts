import { SesionService } from '../servicios/sesion.service';
import { analizar } from '../servicios/lectura';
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
      <a
        href="https://siguelo.sunarp.gob.pe/siguelo/seguimiento"
        target="_blank"
        rel="noopener noreferrer"
        >Consultar en Síguelo ↗</a
      >
      <p class="suave">
        Registro manual de la demo. Usa solo ejemplos ficticios. No hay sincronización en vivo.
      </p>
      @if (placa().tramite; as t) {
        <p>
          {{ t.inscripcion || 'Sin consulta' }}
          @if (t.consultado) {
            · {{ t.consultado | date: 'dd/MM/yyyy HH:mm' }}<br />{{ t.oficina }} · {{ t.anio }}-{{
              t.titulo
            }}
          }
        </p>
        <strong>Adicional S/ {{ t.costo.toFixed(2) }}</strong>
      }
      @if (sesion.esAdmin() && sesion.local()) {
        <form class="pila" (ngSubmit)="guardar()">
          <label class="campo"
            >Adicional por placa (S/)<input
              type="number"
              min="0"
              step="0.01"
              required
              name="costo"
              [(ngModel)]="datos().costo"
          /></label>
          <small>Se suma al total y al saldo de la venta. Deja 0 si está incluido.</small>
          <label class="campo"
            >Oficina registral<input name="oficina" [(ngModel)]="datos().oficina" maxlength="70"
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
          <label class="lector"
            >Leer captura del resultado<input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              (change)="leer($event)"
              [disabled]="leyendo()"
          /></label>
          <small role="status">{{ aviso() }}</small>
          <label class="campo"
            >Estado consultado<input
              name="inscripcion"
              maxlength="80"
              placeholder="Ej. Inscrito"
              [(ngModel)]="datos().inscripcion"
          /></label>
          @if (fallo()) {
            <p class="aviso">{{ fallo() }}</p>
          }
          <button class="boton" [disabled]="leyendo()">Guardar trámite y costo</button>
        </form>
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
  leyendo = signal(false);
  async leer(e: Event) {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    if (!f) return;
    input.value = '';
    this.leyendo.set(true);
    this.aviso.set('Leyendo captura…');
    try {
      const { texto } = await analizar(f);
      const estado = texto.match(
        /estado(?: del t[ií]tulo)?[\s:.-]+(en calificaci[oó]n|observado|liquidado|inscrito|tachado|pendiente|suspendido|en tr[aá]mite)\b/i,
      )?.[1];
      if (estado) this.datos().inscripcion = estado;
      this.aviso.set(
        estado
          ? 'Verifica que el estado coincida con el título.'
          : 'Completa el estado manualmente.',
      );
    } catch {
      this.aviso.set('No se pudo leer la captura.');
    } finally {
      this.leyendo.set(false);
    }
  }
  guardar() {
    this.tienda.gestionarPlaca(this.placa().id, this.datos()).subscribe({
      next: (p) => this.cambio.emit(p),
      error: (e) => this.fallo.set(mensajeDe(e)),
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
