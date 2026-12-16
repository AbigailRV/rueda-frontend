import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pie } from '../componentes/pie';

@Component({
  selector: 'app-terminos',
  imports: [RouterLink, Pie],
  template: `
    <main>
      <a routerLink="/">Volver al inicio</a>
      <h1>Términos y privacidad</h1>
      <p>Última actualización: 16 de diciembre de 2026</p>
      <h2>Qué es esta página</h2>
      <p>Rueda es una demostración gratuita. La tienda, los clientes, los precios y las ventas que ves son inventados. No vende productos ni procesa pagos.</p>
      <h2>Qué puedes hacer</h2>
      <p>Puedes entrar como vendedor y probar el sistema. Otras personas usan la misma demostración, así que pueden ver lo que registres.</p>
      <h2>No escribas datos reales</h2>
      <p>No ingreses documentos, nombres ni teléfonos de personas reales. Para probar, usa los DNI 00000001 a 00000005.</p>
      <h2>Qué pasa con lo que escribes</h2>
      <p>Se guarda en la base de datos de la demostración y se borra cada vez que el servidor se reinicia. La página no usa cookies de publicidad.</p>
      <h2>Contacto</h2>
      <p>Si tienes una consulta, escribe a <a href="mailto:abigail.raymundo.v@gmail.com">abigail.raymundo.v&#64;gmail.com</a>.</p>
    </main>
    <app-pie />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100vh; background: #fff; }
    main { flex: 1; width: min(720px, 100% - 48px); margin: 0 auto; padding: 40px 0 80px; font-size: 17px; line-height: 1.65; }
    h1 { margin: 28px 0 6px; font-size: clamp(30px, 4vw, 40px); line-height: 1.1; }
    h2 { margin: 32px 0 6px; font-size: 20px; }
  `,
})
export class Terminos {
  constructor() { scrollTo(0, 0); }
}
