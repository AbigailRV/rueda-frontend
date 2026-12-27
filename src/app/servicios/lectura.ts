import type { Page, Worker as MotorOCR } from 'tesseract.js';
import type { ProductoNuevo } from '../modelos/modelos';

function partesDni(texto: string) {
  const lineas = texto
    .toUpperCase()
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const normalizado = texto.replace(/(\d)[ \t]+(?=\d)/g, '$1');
  const numero =
    normalizado.match(/I\s*<\s*PER\s*(\d{8})\s*</i)?.[1] ??
    normalizado.match(/(?:DNI|CUI|PER)[\s:.-]*(\d{8})(?!\d)/i)?.[1] ??
    normalizado.match(/(?:^|\D)(\d{8})(?!\d)/)?.[1] ??
    '';
  function valor(re: RegExp) {
    const i = lineas.findIndex((l) => re.test(l));
    if (i < 0) return '';
    const dato = (
      lineas[i].replace(re, '').replace(/^[\s:.-]+/, '') ||
      lineas[i + 1] ||
      ''
    ).replace(/\s+/g, ' ');
    return /^[A-ZÑÁÉÍÓÚÜ '-]+$/.test(dato) &&
      !/APELLIDO|NOMBRE|FECHA|SEXO|ESTADO|NACIMIENTO|DIRECCI/.test(dato)
      ? dato
      : '';
  }
  const nombres = valor(/^.*?(?:PRE\s*)?NOMBRES?\b/);
  const juntos = valor(/^APELLIDOS\b/);
  const paterno = valor(/^.*?(?:PRIMER APELLIDO|APELLIDO PATERNO)\b/);
  const materno = valor(/^.*?(?:SEGUNDO APELLIDO|APELLIDO MATERNO)\b/);
  const apellidos = juntos || [paterno, materno].filter(Boolean).join(' ');
  return {
    numero,
    nombre: [nombres, apellidos].filter(Boolean).join(' '),
    completo: Boolean(nombres && (juntos.split(' ').length >= 2 || (paterno && materno))),
  };
}

export function leerDni(texto: string) {
  const { numero, nombre } = partesDni(texto);
  return { numero, nombre };
}

export function validarDni(texto: string, segunda: string, confianza: number) {
  const a = partesDni(texto),
    b = partesDni(segunda);
  // Un fragmento de una columna no es el nombre del cliente.
  const discrepancia = a.numero && b.numero && a.numero !== b.numero;
  const campos = {
    nombre: discrepancia ? '' : a.completo ? a.nombre : b.completo ? b.nombre : '',
    numero: discrepancia ? '' : a.numero || b.numero,
  };
  const completo = (t: string) =>
    /(?:DNI|CUI|IDENTIDAD)\b|I\s*<\s*PER\s*\d{8}</i.test(t) &&
    /\b(?:PRE\s*)?NOMBRES?\b/i.test(t) &&
    (/\bAPELLIDOS\b/i.test(t) ||
      (/PRIMER APELLIDO|APELLIDO PATERNO/i.test(t) &&
        /SEGUNDO APELLIDO|APELLIDO MATERNO/i.test(t))) &&
    new Set(t.replace(/(\d)[ \t]+(?=\d)/g, '$1').match(/(?<!\d)\d{8}(?!\d)/g)).size === 1;
  const seguro =
    a.completo &&
    b.completo &&
    confianza >= 85 &&
    completo(texto) &&
    completo(segunda) &&
    !!a.numero &&
    a.numero === b.numero &&
    a.nombre === b.nombre &&
    a.nombre.split(' ').length >= 3;
  return { ...campos, seguro };
}

// Los DNI azules tienen las tres etiquetas alineadas entre el retrato y las fechas.
// Medimos esa columna con las cajas del OCR, sin asumir una resolución ni un margen fijos.
export function zonaNombres(bloques: Page['blocks']) {
  const lineas = bloques?.flatMap((b) => b.paragraphs.flatMap((p) => p.lines)) ?? [];
  const caja = (patron: RegExp) => lineas.find((l) => patron.test(l.text.trim()))?.bbox;
  const a = caja(/^primer apellido\s*:?$/i),
    b = caja(/^segundo apellido\s*:?$/i),
    c = caja(/^pre\s*nombres\s*:?$/i);
  if (!a || !b || !c) return null;
  const paso = (c.y0 - a.y0) / 2,
    ancho = b.x1 - b.x0;
  if (
    paso < 12 ||
    Math.abs(b.y0 - a.y0 - paso) > paso * 0.3 ||
    Math.abs(a.x0 - c.x0) > paso * 0.5 ||
    Math.abs(b.x0 - c.x0) > paso * 0.5 ||
    ancho < paso ||
    ancho > paso * 3.5
  )
    return null;
  return {
    x: Math.round(Math.min(a.x0, b.x0, c.x0) - ancho * 0.05),
    y: Math.round(a.y0 - paso * 0.16),
    w: Math.round(ancho * 2.9),
    h: Math.round(paso * 2.98),
  };
}

async function releerColumna(
  worker: MotorOCR,
  lienzo: HTMLCanvasElement,
  primera: Page,
  otra: Page,
) {
  const zona = zonaNombres(primera.blocks);
  if (!zona) return null;
  const { x, y, w, h } = zona;
  if (x < 0 || y < 0 || x + w > lienzo.width || y + h > lienzo.height) return null;
  const panel = document.createElement('canvas');
  panel.width = w;
  panel.height = h;
  const ctx = panel.getContext('2d')!;
  ctx.drawImage(lienzo, -x, -y);
  const pix = ctx.getImageData(0, 0, w, h);
  // El canal verde separa mejor la tinta oscura del fondo celeste.
  const verde = new Uint8Array(w * h);
  let suma = 0;
  for (let i = 0; i < verde.length; i++) {
    verde[i] = pix.data[4 * i + 1];
    suma += verde[i];
  }
  const fondo = suma / verde.length;
  async function leer(modo: '6' | '11', fraccion: number) {
    const umbral = Math.round(fondo * fraccion);
    for (let i = 0; i < verde.length; i++) {
      const valor = verde[i] < umbral ? 0 : 255;
      pix.data[4 * i] = pix.data[4 * i + 1] = pix.data[4 * i + 2] = valor;
    }
    ctx.putImageData(pix, 0, 0);
    await worker.setParameters({ tessedit_pageseg_mode: modo as import('tesseract.js').PSM });
    return (await worker.recognize(panel)).data;
  }
  try {
    const uno = await leer('6', 0.64),
      dos = await leer('11', 0.68);
    if (!partesDni(uno.text).completo && !partesDni(dos.text).completo) return null;
    // Conservar la línea de identificación de cada pasada por separado.
    const combinar = (pagina: Page, nombres: Page) => {
      const id = pagina.text
        .split('\n')
        .filter((l) => /I\s*<\s*PER|(?:DNI|CUI)\s*[:.-]?\s*\d/i.test(l));
      return [nombres.text, ...id].join('\n');
    };
    const texto = combinar(primera, uno),
      segunda = combinar(otra, dos);
    if (!partesDni(texto).numero && !partesDni(segunda).numero) return null;
    return { texto, segunda, confianza: Math.min(uno.confidence, dos.confidence) };
  } finally {
    panel.width = 0;
  }
}

export function leerProducto(texto: string) {
  const resultado: Partial<ProductoNuevo> = {};
  const lineas = texto.replace(
    /[ \t]+(?=(?:marca|producto|modelo|descripci[oó]n|c[oó]digo|sku|precio)\s*:)/gi,
    '\n',
  );
  const captura = (exp: RegExp) => lineas.match(exp)?.[1]?.trim();
  const marca = captura(/\bmarca[\s:.-]+([^\n|]+)/i);
  const codigo = captura(/\b(?:c[oó]digo|sku|ref\.?)[\s:]+([\w.-]+)/i);
  const nombre =
    captura(/\b(?:nombre|producto|modelo|descripci[oó]n)[\s:.-]+([^\n|]+)/i) ||
    captura(
      /^\s*((?:moto|scooter|bater[ií]a|cargador|casco|repuesto|licuadora|olla|microondas|lavadora|televisor|hervidor|plancha|refrigeradora|ventilador|neum[aá]tico|retrovisor)\b[^\n|]*)/im,
    );
  const precio = captura(/(?:precio(?: de venta)?[ :]*|s\/)\s*(?:s\/\.?\s*)?([\d.,]+)/i);
  if (nombre) resultado.nombre = nombre.slice(0, 140);
  if (marca) resultado.marca = marca.slice(0, 60);
  if (codigo) resultado.codigo = codigo.slice(0, 30);
  if (precio) {
    const n = Number(precio.replace(/[.,](?=\d{3}(?:[.,]|$))/g, '').replace(',', '.'));
    if (n > 0 && Number.isFinite(n)) resultado.precioVenta = n;
  }
  const tipo = (nombre || texto).toLowerCase();
  if (/cargador|casco|repuesto|neum[aá]tico|retrovisor/.test(tipo)) resultado.categoriaId = 4;
  else if (/bater[ií]a/.test(tipo)) resultado.categoriaId = 2;
  else if (/moto|scooter/.test(tipo)) {
    resultado.categoriaId = 1;
    resultado.conSerie = true;
  } else if (
    /olla|licuadora|electrodom|microondas|lavadora|televisor|hervidor|plancha|refrigeradora|ventilador/.test(
      tipo,
    )
  )
    resultado.categoriaId = 3;
  return resultado;
}

type Sugerencia = { nombre: string; categoriaId: number };

function reconocer(lienzo: HTMLCanvasElement): Promise<Sugerencia | null> {
  return new Promise((resolve) => {
    let worker: Worker | undefined;
    const fin = (dato: Sugerencia | null) => {
      clearTimeout(timer);
      worker?.terminate();
      resolve(dato);
    };
    const timer = setTimeout(() => fin(null), 45000);
    try {
      const mini = document.createElement('canvas');
      mini.width = mini.height = 224;
      const ctx = mini.getContext('2d')!;
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, 224, 224);
      const k = 224 / Math.max(lienzo.width, lienzo.height);
      const w = lienzo.width * k,
        h = lienzo.height * k;
      ctx.drawImage(lienzo, (224 - w) / 2, (224 - h) / 2, w, h);
      worker = new Worker(new URL('ia/lector.js', document.baseURI).href);
      worker.onmessage = (e) => fin(e.data);
      worker.onerror = () => fin(null);
      worker.postMessage(ctx.getImageData(0, 0, 224, 224).data);
    } catch {
      fin(null);
    }
  });
}

export function fichaFoto(texto: string, visual: Sugerencia | null) {
  const campos = leerProducto(texto);
  const sugerido = !!visual && !campos.categoriaId;
  if (visual && sugerido) {
    campos.categoriaId = visual.categoriaId;
    campos.nombre = campos.nombre ? visual.nombre + ' ' + campos.nombre : visual.nombre;
    campos.conSerie = visual.categoriaId <= 2;
  }
  if (campos.categoriaId) campos.conSerie = campos.categoriaId <= 2;
  return { campos, sugerido };
}

export async function analizar(file: File, producto = false) {
  if (file.size > 16000000 || !/^image\/(jpeg|png|webp)$/.test(file.type))
    throw Error('Elige una foto JPG, PNG o WebP de hasta 16 MB.');
  const foto = await createImageBitmap(file);
  const lienzo = document.createElement('canvas');
  const escala = Math.min(1, 2000 / Math.max(foto.width, foto.height));
  lienzo.width = Math.round(foto.width * escala);
  lienzo.height = Math.round(foto.height * escala);
  const ctx = lienzo.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(foto, 0, 0, lienzo.width, lienzo.height);
  foto.close();
  const evidencia = producto ? lienzo.toDataURL('image/jpeg', 0.87) : '';
  let visual: Sugerencia | null = null;
  let texto = '',
    segunda = '',
    confianza = 0;
  try {
    const { createWorker, PSM } = (await import('tesseract.js')).default;
    const base = new URL('ocr/', document.baseURI).href;
    const worker = await createWorker('spa', 1, {
      workerPath: base + 'worker.min.js',
      corePath: base,
      langPath: base,
      cacheMethod: 'none',
    });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
      const primera = (await worker.recognize(lienzo, {}, { text: true, blocks: !producto })).data;
      texto = primera.text;
      if (!producto) {
        await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
        const otra = (await worker.recognize(lienzo)).data;
        segunda = otra.text;
        confianza = Math.min(primera.confidence, otra.confidence);
        if (!validarDni(texto, segunda, confianza).seguro) {
          const lectura = await releerColumna(worker, lienzo, primera, otra).catch(() => null);
          if (lectura) ({ texto, segunda, confianza } = lectura);
        }
      }
    } finally {
      await worker.terminate();
    }
  } catch {
    if (!producto) throw Error('No se pudo leer la foto. Intenta de nuevo o escribe los datos.');
  } finally {
    if (producto && !leerProducto(texto).categoriaId) visual = await reconocer(lienzo);
    lienzo.width = 0;
  }
  return { texto, evidencia, segunda, confianza, visual };
}
