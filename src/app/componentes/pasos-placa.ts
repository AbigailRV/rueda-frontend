import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Placa } from '../modelos/modelos';
import { PASOS_PLACA, siguientePaso } from '../modelos/textos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

@Component({
  selector: 'app-pasos-placa',
  imports: [DatePipe, FormsModule],
  template: `
    <ol>
      @for (p of pasos; track p.valor) {
        <li [class.hecho]="$index <= actual()" [attr.aria-current]="$index === actual() ? 'step' : null">
          <span class="punto"></span>
          <span><strong>{{ p.texto }}</strong>@if ($index === actual()) {<br /><span class="suave">Desde el {{ placa().actualizadoEn | date: 'd MMM' }}</span>}</span>
        </li>
      }
    </ol>
    @if (placa().numero) { <p class="numero">{{ placa().numero }}</p> }
    @if (siguiente(); as s) {
      <form class="pila" (ngSubmit)="avanzar()">
        @if (s.valor === 'LISTA') { <label class="campo">Número de placa<input name="numero" placeholder="1234-AB" autocomplete="off" required [(ngModel)]="numero" /></label> }
        @if (error()) { <p class="aviso" role="alert">{{ error() }}</p> }
        <button class="boton claro">Pasar a “{{ s.texto }}”</button>
      </form>
    }
  `,
  styles: `
    ol { display: grid; gap: 16px; margin-bottom: 18px; padding: 0; list-style: none; }
    li { display: flex; gap: 14px; color: var(--suave); }
    .punto { flex: none; width: 22px; height: 22px; border: 2px solid #8b95ad; border-radius: 50%; }
    .hecho { color: var(--tinta); }
    .hecho .punto { background: var(--azul); border-color: var(--azul); }
    .numero { display: inline-block; margin-bottom: 16px; padding: 6px 16px; border: 2px solid var(--tinta); border-radius: 8px; font-size: 20px; font-weight: 800; letter-spacing: 0.06em; }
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

  avanzar() {
    this.error.set('');
    this.tienda.cambiarPlaca(this.placa().id, this.siguiente()!.valor, this.numero() || null).subscribe({
      next: (p) => this.cambio.emit(p),
      error: (e) => this.error.set(mensajeDe(e)),
    });
  }
}
