import type { ProductoNuevo } from '../modelos/modelos';

export function leerDni(texto: string) {
  const lineas = texto
    .toUpperCase()
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const numero =
    texto.match(/(?:DNI|CUI|PER)[ :.-]*(\d{8})(?!\d)/i)?.[1] ??
    texto.match(/(?:^|\D)(\d{8})(?!\d)/)?.[1] ??
    '';
  function valor(re: RegExp) {
    const i = lineas.findIndex((l) => re.test(l));
    if (i < 0) return '';
    const dato = lineas[i].replace(re, '').replace(/^[\s:.-]+/, '') || lineas[i + 1] || '';
    return /^[A-ZÑÁÉÍÓÚÜ '-]+$/.test(dato) &&
      !/APELLIDO|NOMBRE|FECHA|SEXO|ESTADO|NACIMIENTO|DIRECCI/.test(dato)
      ? dato
      : '';
  }
  const nombres = valor(/^.*?(?:PRE\s*)?NOMBRES?\b/);
  const apellidos =
    valor(/^APELLIDOS\b/) ||
    [
      valor(/^.*?(?:PRIMER APELLIDO|APELLIDO PATERNO)\b/),
      valor(/^.*?(?:SEGUNDO APELLIDO|APELLIDO MATERNO)\b/),
    ]
      .filter(Boolean)
      .join(' ');
  return { numero, nombre: [nombres, apellidos].filter(Boolean).join(' ') };
}

export function leerProducto(texto: string) {
  const resultado: Partial<ProductoNuevo> = {};
  const captura = (exp: RegExp) => texto.match(exp)?.[1]?.trim();
  const marca = captura(/\bmarca[\s:.-]+([^\n|]+)/i);
  const codigo = captura(/\b(?:c[oó]digo|sku|ref\.?)[\s:]+([\w.-]+)/i);
  const nombre =
    captura(/\b(?:nombre|producto|modelo|descripci[oó]n)[\s:.-]+([^\n|]+)/i) ||
    captura(/^\s*((?:moto|scooter|bater[ií]a|cargador|casco|repuesto|licuadora|olla)\b[^\n|]*)/im);
  const precio = captura(/(?:precio(?: de venta)?[ :]*|s\/)\s*(?:s\/\.?\s*)?([\d.,]+)/i);
  if (nombre) resultado.nombre = nombre.slice(0, 140);
  if (marca) resultado.marca = marca.slice(0, 60);
  if (codigo) resultado.codigo = codigo.slice(0, 30);
  if (precio) {
    const n = Number(precio.replace(/[.,](?=\d{3}(?:[.,]|$))/g, '').replace(',', '.'));
    if (n > 0 && Number.isFinite(n)) resultado.precioVenta = n;
  }
  const tipo = (nombre || texto).toLowerCase();
  if (/moto|scooter/.test(tipo)) {
    resultado.categoriaId = 1;
    resultado.conSerie = true;
  } else if (/bater[ií]a/.test(tipo)) resultado.categoriaId = 2;
  else if (/olla|licuadora|electrodom/.test(tipo)) resultado.categoriaId = 3;
  else if (/repuesto|cargador|casco/.test(tipo)) resultado.categoriaId = 4;
  return resultado;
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
  let texto = '';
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
      texto = (await worker.recognize(lienzo)).data.text;
    } finally {
      await worker.terminate();
    }
  } catch {
    if (!producto) throw Error('No se pudo leer la foto. Intenta de nuevo o escribe los datos.');
  } finally {
    lienzo.width = 0;
  }
  return { texto, evidencia };
}
