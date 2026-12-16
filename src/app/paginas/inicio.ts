import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { SesionService } from '../servicios/sesion.service';
import { mensajeDe } from '../servicios/tienda.service';

@Component({ selector: 'app-inicio', imports: [RouterLink], templateUrl: './inicio.html', styleUrl: './inicio.css' })
export class Inicio {
  protected sesion = inject(SesionService);
  private router = inject(Router);
  protected cargando = signal(false);
  protected demora = signal(false);
  protected error = signal('');

  protected pasos = [
    { titulo: 'Llega', estado: 'Disponible', texto: 'El administrador registra la compra con el número de serie. La moto aparece en el inventario.' },
    { titulo: 'Se vende', estado: 'Vendida', texto: 'El vendedor elige esa unidad exacta. Sale del stock y nadie más puede venderla.' },
    { titulo: 'Se cobra', estado: 'Con saldo: S/ 1,200.00', texto: 'El cliente deja S/ 2,000.00 y paga el resto después. El saldo queda a la vista.' },
    { titulo: 'Sale su placa', estado: 'Placa lista', texto: 'El trámite avanza paso a paso hasta que el cliente recoge su placa.' },
  ];
  protected paso = signal(0);
  protected actual = computed(() => this.pasos[this.paso()]);

  constructor() {
    if (!environment.demo) fetch(environment.apiUrl.replace(/\/api$/, '/v3/api-docs'), { mode: 'no-cors' }).catch(() => {});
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
