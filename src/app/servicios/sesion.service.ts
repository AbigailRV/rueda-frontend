import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Sesion } from '../modelos/modelos';

@Injectable({ providedIn: 'root' })
export class SesionService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly sesion = signal<Sesion | null>(null);
  readonly esAdmin = computed(() => this.sesion()?.rol === 'ADMIN');

  readonly local = computed(()=>this.sesion()?.token.startsWith('demo-') ?? environment.demo);
  ingresar(correo: string, clave: string, prueba=false) {
    return this.http
      .post<Sesion>(`${prueba ? '/api' : environment.apiUrl}/auth/ingresar`, { correo, clave })
      .pipe(tap((s) => this.sesion.set(s)));
  }

  salir() {
    this.sesion.set(null);
    this.router.navigateByUrl('/ingreso');
  }

  inicio() {
    return this.esAdmin() ? '/panel' : '/ventas';
  }
}

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const sesion = inject(SesionService);
  const token = sesion.sesion()?.token;
  if (!token || req.url.endsWith('/auth/ingresar')) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401) sesion.salir();
      return throwError(() => e);
    }),
  );
};

export const conSesion: CanActivateFn = () =>
  inject(SesionService).sesion() ? true : inject(Router).parseUrl('/ingreso');

export const soloAdmin: CanActivateFn = () => {
  const s = inject(SesionService);
  return s.esAdmin() ? true : inject(Router).parseUrl(s.sesion() ? '/ventas' : '/ingreso');
};
