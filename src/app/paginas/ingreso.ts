import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { Moto } from '../componentes/moto';
import { SesionService } from '../servicios/sesion.service';
import { mensajeDe } from '../servicios/tienda.service';

@Component({ selector: 'app-ingreso', imports: [FormsModule, RouterLink, Moto], templateUrl: './ingreso.html', styleUrl: './ingreso.css' })
export class Ingreso {
  private sesion = inject(SesionService);
  private router = inject(Router);

  protected demo = environment.demo;
  protected correo = signal('');
  protected clave = signal('');
  protected error = signal('');
  protected cargando = signal(false);
  protected demora = signal(false);

  entrar(correo = this.correo(), clave = this.clave()) {
    this.error.set('');
    this.cargando.set(true);
    const aviso = setTimeout(() => this.demora.set(true), 4000);
    const listo = () => { clearTimeout(aviso); this.demora.set(false); this.cargando.set(false); };
    this.sesion.ingresar(correo, clave).subscribe({
      next: () => { listo(); this.router.navigateByUrl(this.sesion.inicio()); },
      error: (e) => { listo(); this.error.set(mensajeDe(e)); },
    });
  }
}
