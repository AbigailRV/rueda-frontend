import { Routes } from '@angular/router';
import { Inicio } from './paginas/inicio';
import { Marco } from './componentes/marco';
import { Ingreso } from './paginas/ingreso';
import { conSesion, soloAdmin } from './servicios/sesion.service';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: Inicio, title: 'Rueda, inventario y ventas' },
  { path: 'terminos', title: 'Términos y privacidad | Rueda', loadComponent: () => import('./paginas/terminos').then((m) => m.Terminos) },
  { path: 'ingreso', component: Ingreso, title: 'Ingresar | Rueda' },
  {
    path: '', component: Marco, canActivate: [conSesion],
    children: [
      { path: 'panel', canActivate: [soloAdmin], title: 'Panel | Rueda', loadComponent: () => import('./paginas/panel').then((m) => m.PanelPagina) },
      { path: 'inventario', title: 'Inventario | Rueda', loadComponent: () => import('./paginas/inventario').then((m) => m.Inventario) },
      { path: 'ventas', title: 'Ventas | Rueda', loadComponent: () => import('./paginas/ventas').then((m) => m.Ventas) },
      { path: 'ventas/nueva', title: 'Nueva venta | Rueda', loadComponent: () => import('./paginas/nueva-venta').then((m) => m.NuevaVenta) },
      { path: 'ventas/:id', title: 'Detalle de la venta | Rueda', loadComponent: () => import('./paginas/detalle-venta').then((m) => m.DetalleVentaPagina) },
      { path: 'compras', canActivate: [soloAdmin], title: 'Compras | Rueda', loadComponent: () => import('./paginas/compras').then((m) => m.Compras) },
      { path: 'clientes', title: 'Clientes | Rueda', loadComponent: () => import('./paginas/clientes').then((m) => m.Clientes) },
      { path: 'usuarios', canActivate: [soloAdmin], title: 'Usuarios | Rueda', loadComponent: () => import('./paginas/usuarios').then((m) => m.Usuarios) },
      { path: 'placas', title: 'Placas | Rueda', loadComponent: () => import('./paginas/placas').then((m) => m.Placas) },
    ],
  },
  { path: '**', redirectTo: '' },
];
