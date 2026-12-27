import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PasosPlaca } from '../componentes/pasos-placa';
import { EstadoPlaca, Placa } from '../modelos/modelos';
import { PASOS_PLACA, textoPlaca, consultaPendiente } from '../modelos/textos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

@Component({
  selector: 'app-placas',
  imports: [DatePipe, FormsModule, RouterLink, PasosPlaca],
  templateUrl: './placas.html',
})
export class Placas {
  private tienda = inject(TiendaService);
  private ventana = viewChild.required<ElementRef<HTMLDialogElement>>('ventana');

  protected pasos = PASOS_PLACA;
  protected textoPlaca = textoPlaca;
  protected placas = signal<Placa[] | null>(null);
  protected error = signal('');
  protected filtro = signal<EstadoPlaca | 'ABIERTAS' | 'TODAS' | 'SUNARP'>('ABIERTAS');
  protected abierta = signal<Placa | null>(null);
  protected pendientes = computed(() =>
    (this.placas() ?? [])
      .filter(consultaPendiente)
      .sort((a, b) => (a.tramite?.consultado ?? '').localeCompare(b.tramite?.consultado ?? '')),
  );
  protected visibles = computed(() => {
    const f = this.filtro();
    if (f === 'SUNARP') return this.pendientes();
    return (this.placas() ?? []).filter(
      (p) => f === 'TODAS' || (f === 'ABIERTAS' ? p.estado !== 'ENTREGADA' : p.estado === f),
    );
  });

  constructor() {
    this.cargar();
  }

  private cargar() {
    this.tienda
      .placas()
      .subscribe({ next: (p) => this.placas.set(p), error: (e) => this.error.set(mensajeDe(e)) });
  }
  abrir(p: Placa) {
    this.abierta.set(p);
    this.ventana().nativeElement.showModal();
  }
  cerrar() {
    this.ventana().nativeElement.close();
    this.abierta.set(null);
  }
  actualizar() {
    this.cerrar();
    this.cargar();
  }
}
