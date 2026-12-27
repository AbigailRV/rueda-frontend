import { Recibo } from '../componentes/recibo';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, ElementRef, effect, inject, input, numberAttribute, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { RouterLink } from '@angular/router';
import { PasosPlaca } from '../componentes/pasos-placa';
import { MetodoPago, Venta } from '../modelos/modelos';
import { METODOS, textoMetodo } from '../modelos/textos';
import { SesionService } from '../servicios/sesion.service';
import { TiendaService, mensajeDe } from '../servicios/tienda.service';

@Component({ selector: 'app-detalle-venta', imports: [Recibo,DatePipe, DecimalPipe, FormsModule, RouterLink, PasosPlaca], templateUrl: './detalle-venta.html' })
export class DetalleVentaPagina {
  private tienda = inject(TiendaService);
  protected sesion = inject(SesionService);
  id = input.required({ transform: numberAttribute });

  private ventanaPago = viewChild.required<ElementRef<HTMLDialogElement>>('ventanaPago');
  private ventanaAnular = viewChild.required<ElementRef<HTMLDialogElement>>('ventanaAnular');

  protected metodos = METODOS;
  protected textoMetodo = textoMetodo;
  protected venta = signal<Venta | null>(null);
  protected error = signal('');
  protected aviso = signal(history.state?.nueva ? 'Venta registrada. El stock ya se actualizó.' : '');
  protected errorForm = signal('');
  protected metodo = signal<MetodoPago>('EFECTIVO');
  protected monto = signal<number | null>(null);

  constructor() {
    effect(() => this.cargar(this.id()));
  }

  cargar(id = this.id()) {
    this.tienda.venta(id).subscribe({ next: (v) => this.venta.set(v), error: (e) => this.error.set(mensajeDe(e)) });
  }

  abrirPago() {
    this.errorForm.set('');
    this.monto.set(this.venta()?.saldo ?? null);
    this.ventanaPago().nativeElement.showModal();
  }
  abrirAnular() {
    this.errorForm.set('');
    this.ventanaAnular().nativeElement.showModal();
  }
  cerrar() {
    this.ventanaPago().nativeElement.close();
    this.ventanaAnular().nativeElement.close();
  }

  pagar() { this.enviar(this.tienda.agregarPago(this.id(), { metodo: this.metodo(), monto: Number(this.monto()) })); }
  anular() { this.enviar(this.tienda.anularVenta(this.id())); }

  private enviar(pedido: Observable<Venta>) {
    pedido.subscribe({
      next: (v) => { this.aviso.set(''); this.venta.set(v); this.cerrar(); },
      error: (e) => this.errorForm.set(mensajeDe(e)),
    });
  }
}
