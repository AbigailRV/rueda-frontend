import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { Moto } from '../componentes/moto';
import { Pie } from '../componentes/pie';
import { SesionService } from '../servicios/sesion.service';
import { mensajeDe } from '../servicios/tienda.service';

@Component({ selector: 'app-inicio', imports: [NgTemplateOutlet, RouterLink, Moto, Pie], templateUrl: './inicio.html', styleUrl: './inicio.css' })
export class Inicio {
  protected sesion = inject(SesionService);
  private router = inject(Router);
  protected cargando = signal(false);
  protected demora = signal(false);
  protected error = signal('');

  protected pasos = [
    { titulo: 'Compras', texto: 'Registras lo que llega del proveedor y el stock sube.' },
    { titulo: 'Vendes', texto: 'Eliges al cliente y sus productos. El stock baja al instante.' },
    { titulo: 'Cobras', texto: 'Todo junto o en partes. El saldo siempre está a la vista.' },
    { titulo: 'Entregas', texto: 'Sigues el trámite de la placa hasta que el cliente la recoge.' },
  ];
  protected colores = ['#2f55d4', '#d43d3d', '#17845a'];

  protected permisos = [
    { tarea: 'Buscar productos y ver el stock', vendedor: true },
    { tarea: 'Registrar ventas y pagos', vendedor: true },
    { tarea: 'Hacer avanzar las placas', vendedor: true },
    { tarea: 'Registrar compras y editar productos', vendedor: false },
    { tarea: 'Anular una venta', vendedor: false },
    { tarea: 'Ver el panel de ventas y saldos', vendedor: false },
    { tarea: 'Crear cuentas para el equipo', vendedor: false },
  ];

  constructor() {
    if (!environment.demo) fetch(environment.apiUrl.replace(/\/api$/, '/v3/api-docs'), { mode: 'no-cors' }).catch(() => {});
  }

  ir(id: string) {
    const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: suave ? 'smooth' : 'auto' });
  }

  probar() {
    this.error.set('');
    this.cargando.set(true);
    const aviso = setTimeout(() => this.demora.set(true), 4000);
    const listo = () => { clearTimeout(aviso); this.demora.set(false); this.cargando.set(false); };
    this.sesion.ingresar('vendedor@demo.test', 'demo1234').subscribe({
      next: () => { listo(); this.router.navigateByUrl(this.sesion.inicio()); },
      error: (e) => { listo(); this.error.set(mensajeDe(e)); },
    });
  }
}
