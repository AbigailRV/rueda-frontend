import { EstadoPlaca, MetodoPago } from './modelos';

export const METODOS: { valor: MetodoPago; texto: string }[] = [
  { valor: 'EFECTIVO', texto: 'Efectivo' },
  { valor: 'YAPE', texto: 'Yape' },
  { valor: 'PLIN', texto: 'Plin' },
  { valor: 'TARJETA', texto: 'Tarjeta' },
  { valor: 'TRANSFERENCIA', texto: 'Transferencia' },
];

export const textoMetodo = (m: MetodoPago) => METODOS.find((x) => x.valor === m)?.texto ?? m;

export const PASOS_PLACA: { valor: EstadoPlaca; texto: string }[] = [
  { valor: 'PENDIENTE', texto: 'Pendiente' },
  { valor: 'EN_TRAMITE', texto: 'En trámite' },
  { valor: 'LISTA', texto: 'Lista' },
  { valor: 'ENTREGADA', texto: 'Entregada' },
];

export const textoPlaca = (e: EstadoPlaca) => PASOS_PLACA.find((x) => x.valor === e)?.texto ?? e;

export const siguientePaso = (e: EstadoPlaca) =>
  PASOS_PLACA[PASOS_PLACA.findIndex((x) => x.valor === e) + 1] ?? null;

export const redondear = (n: number) => Math.round(n * 100) / 100;

export function consultaPendiente(p: import('./modelos').Placa) {
  const t = p.tramite;
  if (!t?.titulo) return p.estado === 'PENDIENTE' || p.estado === 'EN_TRAMITE';
  return !/^(inscrit[oa]|tachad[oa])$/i.test(t.inscripcion.trim());
}
