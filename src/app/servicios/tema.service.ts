import { Injectable, signal } from '@angular/core';

const CLAVE = 'rueda-tema';

@Injectable({ providedIn: 'root' })
export class TemaService {
  readonly oscuro = signal(this.leer() !== 'claro');

  aplicar() {
    document.documentElement.dataset['tema'] = this.oscuro() ? 'oscuro' : 'claro';
    this.barra(this.oscuro() ? '#0b1226' : '#14213d');
  }

  quitar() {
    delete document.documentElement.dataset['tema'];
    this.barra('#ffd23f');
  }

  cambiar() {
    this.oscuro.update((o) => !o);
    try { localStorage.setItem(CLAVE, this.oscuro() ? 'oscuro' : 'claro'); } catch {}
    this.aplicar();
  }

  private leer() {
    try { return localStorage.getItem(CLAVE); } catch { return null; }
  }
  private barra(color: string) {
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', color);
  }
}
