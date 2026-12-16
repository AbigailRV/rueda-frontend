import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { environment } from '../../environments/environment';
import { SesionService } from '../servicios/sesion.service';
import { Icono } from './icono';
import { Moto } from './moto';

@Component({
  selector: 'app-marco',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icono, Moto],
  templateUrl: './marco.html',
  styleUrl: './marco.css',
})
export class Marco {
  protected sesion = inject(SesionService);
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
}
