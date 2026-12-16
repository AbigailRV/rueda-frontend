import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { Moto } from '../componentes/moto';
import { Pie } from '../componentes/pie';
import { SesionService } from '../servicios/sesion.service';
import { mensajeDe } from '../servicios/tienda.service';

@Component({ selector: 'app-inicio', imports: [DecimalPipe, NgTemplateOutlet, RouterLink, Moto, Pie], templateUrl: './inicio.html', styleUrl: './inicio.css' })
export class Inicio {
  protected sesion = inject(SesionService);
  private router = inject(Router);
  protected cargando = signal(false);
  protected demora = signal(false);
  protected error = signal('');

  protected precio = 3200;
  protected unidades = [
    { serie: 'SU1000-0008', nombre: 'Azul', color: '#2f55d4' },
    { serie: 'SU1000-0009', nombre: 'Roja', color: '#d43d3d' },
    { serie: 'SU1000-0010', nombre: 'Verde', color: '#17845a' },
  ];
  protected pagos = [{ texto: 'Todo', monto: 3200 }, { texto: 'La mitad', monto: 1600 }, { texto: 'Una parte', monto: 500 }];
  protected elegida = signal(0);
  protected pago = signal(1);
  protected vendida = signal(false);
  protected cobrada = signal(false);
  protected unidad = computed(() => this.unidades[this.elegida()]);
  protected saldo = computed(() => this.precio - this.pagos[this.pago()].monto);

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

  reiniciar() {
    this.vendida.set(false);
    this.cobrada.set(false);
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
