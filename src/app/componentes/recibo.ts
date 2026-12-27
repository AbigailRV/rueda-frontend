import { Component, input } from '@angular/core';
import { DecimalPipe, DatePipe } from '@angular/common';
import { Compra, Venta } from '../modelos/modelos';

@Component({
  selector: 'app-recibo',
  imports: [DecimalPipe, DatePipe],
  template: ` <button type="button" class="boton claro" (click)="dialogo.showModal()">
      Generar recibo
    </button>
    <dialog #dialogo aria-label="Recibo interno" class="recibo">
      <div class="acciones no-imprimir">
        <button type="button" class="boton claro" (click)="dialogo.close()">Cerrar</button>
        <button type="button" class="boton" (click)="imprimir()">Imprimir o guardar PDF</button>
      </div>
      <article>
        <header><img src="logo.svg" width="102" height="28" alt="Rueda" /><span>RECIBO INTERNO · DEMO</span></header>
        @if (venta(); as v) {
          <h2>Venta N.º {{ v.id }}</h2>
          <p>{{ v.fecha | date: 'dd/MM/yyyy HH:mm' }} · {{ v.vendedor }}</p>
          <h3>{{ v.cliente.nombre }}</h3>
          <p>{{ v.cliente.tipoDocumento }} {{ v.cliente.numeroDocumento }}</p>
          @for (d of v.detalles; track d.productoId) {
            <div class="par">
              <span
                >{{ d.cantidad }} × {{ d.producto }} · S/ {{ d.precioUnitario | number: '1.2-2'
                }}<br />{{ d.series.join(', ') }}</span
              ><b>S/ {{ d.subtotal | number: '1.2-2' }}</b>
            </div>
          }
          @for (p of v.placas; track p.id) {
            @if (p.tramite?.costo) {
              <div class="par">
                <span>Adicional de placa · {{ p.numero || p.numeroSerie }}</span
                ><b>S/ {{ p.tramite?.costo | number: '1.2-2' }}</b>
              </div>
            }
          }
          <div class="par total">
            <strong>Total</strong><strong>S/ {{ v.total | number: '1.2-2' }}</strong>
          </div>
          @for (pago of v.pagos; track $index) {
            <div class="par">
              <span>{{ pago.metodo }} · {{ pago.fecha | date: 'dd/MM/yyyy' }}</span
              ><span>S/ {{ pago.monto | number: '1.2-2' }}</span>
            </div>
          }
          <div class="par">
            <b>Saldo pendiente</b><b>S/ {{ v.saldo | number: '1.2-2' }}</b>
          </div>
        }
        @if (compra(); as c) {
          <h2>Compra N.º {{ c.id }}</h2>
          <p>{{ c.fecha | date: 'dd/MM/yyyy HH:mm' }}</p>
          <h3>Proveedor · {{ c.proveedor }}</h3>
          @for (d of c.detalles; track $index) {
            <div class="par">
              <span
                >{{ d.cantidad }} × {{ d.producto }} · S/
                {{ d.costoUnitario | number: '1.2-2' }}</span
              ><b>S/ {{ d.cantidad * d.costoUnitario | number: '1.2-2' }}</b>
            </div>
          }
          <div class="par total">
            <strong>Total</strong><strong>S/ {{ c.total | number: '1.2-2' }}</strong>
          </div>
        }
        <p class="nota">Uso interno · Sin validez tributaria</p>
      </article>
    </dialog>`,
  styles: `
    dialog {
      width: min(94vw, 620px);
    }
    article {
      background: white;
      color: #171717;
      padding: 22px;
      margin-top: 14px;
      border-radius: 10px;
    }
    header {
      display: flex;
      justify-content: space-between;
      border-bottom: 4px solid #ffc52e;
      padding-bottom: 14px;
      align-items: center;
      gap: 8px;
      font-size: 12px;
    }
    header strong {
      font-size: 24px;
    }
    h2,
    h3 {
      margin: 16px 0 6px;
    }
    .par {
      padding: 12px 0;
      gap: 12px;
      border-bottom: 1px solid #ddd;
      break-inside: avoid;
    }
    .par b,
    .par strong {
      white-space: nowrap;
    }
    .total {
      font-size: 19px;
    }
    .nota {
      text-align: center;
      margin-top: 28px;
      font-size: 13px;
    }
  `,
})
export class Recibo {
  venta = input<Venta>();
  compra = input<Compra>();
  imprimir() {
    window.print();
  }
}
