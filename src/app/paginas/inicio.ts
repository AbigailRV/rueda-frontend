import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, inject, signal, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { Pie } from '../componentes/pie';
import { SesionService } from '../servicios/sesion.service';
import { mensajeDe } from '../servicios/tienda.service';

@Component({ selector: 'app-inicio', imports: [NgTemplateOutlet, RouterLink, Pie], templateUrl: './inicio.html', styleUrl: './inicio.css' })
export class Inicio implements AfterViewInit, OnDestroy {
  @ViewChild('pista') private pista!: ElementRef<HTMLElement>;
  protected rodando = signal(false);
  private observador?: IntersectionObserver;

  ngAfterViewInit() {
    if (typeof IntersectionObserver === 'undefined') {
      this.rodando.set(true);
      return;
    }
    this.observador = new IntersectionObserver(([entrada]) => {
      if (entrada.intersectionRatio >= 0.55) this.rodando.set(true);
      else if (!entrada.isIntersecting) this.rodando.set(false);
    }, { threshold: [0, 0.55] });
    this.observador.observe(this.pista.nativeElement);
  }

  ngOnDestroy() {
    this.observador?.disconnect();
  }

  protected sesion = inject(SesionService);
  private router = inject(Router);
  protected cargando = signal(false);
  protected demora = signal(false);
  protected error = signal('');

  protected pantallas = [
    { id: 'panel', titulo: 'Panel', texto: 'Cuánto vendiste esta semana, cuánto falta cobrar y qué hay que reponer.' },
    { id: 'inventario', titulo: 'Inventario', texto: 'Cada producto con su precio, su stock y un aviso cuando queda poco.' },
    { id: 'ventas', titulo: 'Ventas', texto: 'Todas las ventas en una lista, con lo que ya está pagado y lo que falta.' },
    { id: 'placas', titulo: 'Placas', texto: 'En qué paso va el trámite de cada moto vendida.' },
  ];
  protected vista = signal(0);
  protected toque = 0;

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

  mover(paso: number) {
    this.vista.update((v) => (v + paso + this.pantallas.length) % this.pantallas.length);
  }
  deslizar(fin: number) {
    if (Math.abs(fin - this.toque) > 50) this.mover(fin < this.toque ? 1 : -1);
  }

  ir(id: string) {
    const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: suave ? 'smooth' : 'auto' });
  }

  probar(admin=false) {
    this.error.set('');
    this.cargando.set(true);
    const aviso = setTimeout(() => this.demora.set(true), 4000);
    const listo = () => { clearTimeout(aviso); this.demora.set(false); this.cargando.set(false); };
    this.sesion.ingresar(admin?'admin@demo.test':'vendedor@demo.test', 'demo1234',true).subscribe({
      next: () => { listo(); this.router.navigateByUrl(this.sesion.inicio()); },
      error: (e) => { listo(); this.error.set(mensajeDe(e)); },
    });
  }
}
