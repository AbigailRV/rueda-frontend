import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-pie',
  imports: [RouterLink],
  template: `
    <div class="columnas-pie">
      <div class="marca-pie"><img src="logo-oscuro.svg" width="124" height="34" alt="Rueda" /><p>Inventario, ventas y placas para tiendas de motos eléctricas.</p></div>
      <nav aria-label="Producto"><h2>Producto</h2>
        <a href="#/" (click)="$event.preventDefault(); ir('como')">Cómo funciona</a><a href="#/" (click)="$event.preventDefault(); ir('ayuda')">Qué resuelve</a><a href="#/" (click)="$event.preventDefault(); ir('equipo')">Roles del equipo</a></nav>
      <nav aria-label="Soporte"><h2>Soporte</h2>
        <a href="#/" (click)="$event.preventDefault(); ir('preguntas')">Preguntas frecuentes</a><a href="mailto:abigail.raymundo.v@gmail.com?subject=Rueda">Escribir un correo</a></nav>
      <nav aria-label="Cuenta"><h2>Cuenta</h2>
        <a routerLink="/ingreso">Ingresar</a><a routerLink="/terminos">Términos y privacidad</a></nav>
    </div>
    <div class="base"><p>© 2026 Rueda. Todos los derechos reservados.</p><p>Demostración con datos inventados, creada por Abigail Raymundo en Lima, Perú.</p></div>
  `,
  styles: `
    :host { display: block; padding: 64px max(24px, calc((100vw - clamp(1160px, 78vw, 1680px)) / 2)) 28px; background: var(--tinta); color: #c9d2e6; }
    .columnas-pie { display: grid; grid-template-columns: 1.7fr 1fr 1fr 1fr; gap: 40px; }
    strong { font-size: 26px; font-weight: 800; color: #fff; }
    .marca-pie p { max-width: 28ch; margin-top: 8px; line-height: 1.55; }
    h2 { margin-bottom: 8px; font-size: 15px; color: #fff; }
    a { display: flex; align-items: center; min-height: 40px; color: #c9d2e6; font-weight: 500; text-decoration: none; }
    a:hover { color: #fff; text-decoration: underline; }
    .base { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 32px; margin-top: 48px; padding-top: 24px; border-top: 1px solid #34436b; font-size: 14px; }
    @media (max-width: 760px) { .columnas-pie { grid-template-columns: 1fr 1fr; gap: 32px 20px; } .marca-pie { grid-column: 1 / -1; } a { min-height: 44px; } }
  `,
})
export class Pie {
  private router = inject(Router);

  async ir(id: string) {
    await this.router.navigateByUrl('/');
    setTimeout(() => document.getElementById(id)?.scrollIntoView(), 60);
  }
}
