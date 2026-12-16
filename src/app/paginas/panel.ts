import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono } from '../componentes/icono';
import { Panel } from '../modelos/modelos';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

@Component({ selector: 'app-panel', imports: [DatePipe, DecimalPipe, RouterLink, Icono], templateUrl: './panel.html', styleUrl: './panel.css' })
export class PanelPagina {
  protected panel = signal<Panel | null>(null);
  protected error = signal('');
  protected maximo = computed(() => Math.max(1, ...(this.panel()?.porSemana.map((s) => s.total) ?? [])));

  constructor() {
    inject(TiendaService).panel().subscribe({ next: (p) => this.panel.set(p), error: (e) => this.error.set(mensajeDe(e)) });
  }
}
