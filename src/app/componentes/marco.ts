import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { environment } from '../../environments/environment';
import { SesionService } from '../servicios/sesion.service';
import { TemaService } from '../servicios/tema.service';
import { Icono } from './icono';

@Component({
  selector: 'app-marco',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icono],
  templateUrl: './marco.html',
  styleUrl: './marco.css',
})
export class Marco implements OnDestroy {
  protected sesion = inject(SesionService);
  protected tema = inject(TemaService);
  protected demo = environment.demo;
  protected abierto = signal(false);

  private todas = [
    { ruta: '/panel', texto: 'Panel', icono: 'panel', admin: true },
    { ruta: '/inventario', texto: 'Inventario', icono: 'inventario', admin: false },
    { ruta: '/ventas', texto: 'Ventas', icono: 'ventas', admin: false },
    { ruta: '/compras', texto: 'Compras', icono: 'compras', admin: true },
    { ruta: '/clientes', texto: 'Clientes', icono: 'clientes', admin: false },
    { ruta: '/placas', texto: 'Placas', icono: 'placas', admin: false },
    { ruta: '/usuarios', texto: 'Usuarios', icono: 'usuarios', admin: true },
  ] as const;
  protected opciones = computed(() => this.todas.filter((o) => !o.admin || this.sesion.esAdmin()));

  constructor() { this.tema.aplicar(); }
  ngOnDestroy() { this.tema.quitar(); }
}
