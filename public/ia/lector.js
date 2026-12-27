// El modelo y los vectores de referencia se cargan desde el mismo sitio.
importScripts('./ort.wasm.min.js');
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('./', self.location.href).href;
async function recurso(nombre) {
  const r = await fetch(nombre);
  if (!r.ok) throw Error('Modelo no disponible');
  return r;
}
self.onmessage = async ({ data: rgba }) => {
  try {
    const [session, clases, vectores] = await Promise.all([
      ort.InferenceSession.create('./vision.onnx', { executionProviders: ['wasm'] }),
      recurso('./clases.json').then((r) => r.json()),
      recurso('./clases.bin')
        .then((r) => r.arrayBuffer())
        .then((b) => new Float32Array(b)),
    ]);
    const n = 224 * 224,
      datos = new Float32Array(n * 3);
    const media = [0.48145466, 0.4578275, 0.40821073],
      desv = [0.26862954, 0.26130258, 0.27577711];
    for (let i = 0; i < n; i++)
      for (let c = 0; c < 3; c++) datos[c * n + i] = (rgba[4 * i + c] / 255 - media[c]) / desv[c];
    const salida = await session.run({
      pixel_values: new ort.Tensor('float32', datos, [1, 3, 224, 224]),
    });
    const foto = salida.image_embeds.data;
    const scores = clases
      .map(([nombre, categoriaId], idx) => {
        let valor = 0;
        for (let i = 0; i < foto.length; i++) valor += foto[i] * vectores[idx * foto.length + i];
        return { nombre, categoriaId, valor };
      })
      .sort((a, b) => b.valor - a.valor);
    const mejor = scores[0],
      rival = scores.find((s) => s.nombre !== mejor.nombre);
    self.postMessage(
      mejor.nombre && mejor.valor >= 0.4 && mejor.valor - rival.valor >= 0.026 ? mejor : null,
    );
  } catch {
    self.postMessage(null);
  }
};
