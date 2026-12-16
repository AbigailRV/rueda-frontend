import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Icono } from '../componentes/icono';
import { VentaResumen } from '../modelos/modelos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

type Filtro = 'TODAS' | 'SALDO' | 'PAGADAS' | 'ANULADAS';

@Component({ selector: 'app-ventas', imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, Icono], templateUrl: './ventas.html' })
export class Ventas {
  protected ventas = signal<VentaResumen[] | null>(null);
  protected error = signal('');
  protected texto = signal('');
  protected filtro = signal<Filtro>('TODAS');

  protected visibles = computed(() => {
    const t = this.texto().trim().toLowerCase();
    const f = this.filtro();
    return (this.ventas() ?? []).filter((v) =>
      (!t || v.cliente.toLowerCase().includes(t) || String(v.id) === t) &&
      (f === 'TODAS' || (f === 'ANULADAS' ? v.estado === 'ANULADA' : v.estado === 'REGISTRADA' && (f === 'SALDO') === v.saldo > 0)));
  });

  constructor() {
    inject(TiendaService).ventas().subscribe({ next: (v) => this.ventas.set(v), error: (e) => this.error.set(mensajeDe(e)) });
  }
}
