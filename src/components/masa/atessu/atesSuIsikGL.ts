/**
 * Mağara karanlığı WebGL ile, tek çizim çağrısında (batch): her ışık ekranda kendi kare dörtgeni olarak çizilir ve
 * karışım (blend) ile karanlıktan oyulur — yalnız ışığın kapladığı pikseller işlenir, ışık sayısı sınırı yoktur.
 * Canvas2D yolunda her ışık ayrı bir "destination-out" drawImage'dı; mobil profilde mağara bölümlerinde kare süresinin
 * ~%35'i buradaydı. Formül aynıdır (destination-out'un karşılığı: hedef × (1 − kaynak alfa)):
 *   saydamlık = taban × Π (1 − güç_i × f(uzaklık_i / yarıçap_i)),  f: 0→1, 0,55→0,75, 1→0 (eski gradyanın aynısı)
 * Sonuç ayrı bir WebGL tuvalinde üretilir; çağıran onu 2B tuvale drawImage ile koyar (katman sırası değişmez).
 * WebGL yoksa ya da bağlam kaybolursa null döner: çağıran Canvas2D yoluna düşer.
 */
const VS = `attribute vec2 a_kose; attribute vec4 a_isik; uniform vec2 u_boy; varying vec2 v_kose; varying float v_guc;
void main(){
  v_kose = a_kose; v_guc = a_isik.w;
  vec2 p = (a_isik.xy + a_kose * a_isik.z) / u_boy * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
}`;
const FS = `precision mediump float; varying vec2 v_kose; varying float v_guc;
void main(){
  float t = length(v_kose);
  if (t >= 1.0) discard;
  float f = t < 0.55 ? 1.0 - 0.25 * (t / 0.55) : 0.75 * (1.0 - (t - 0.55) / 0.45);
  gl_FragColor = vec4(0.0, 0.0, 0.0, v_guc * f);
}`;

type GL = { c: HTMLCanvasElement; gl: WebGLRenderingContext; tampon: WebGLBuffer; boy: WebGLUniformLocation | null; aKose: number; aIsik: number };
let durum: GL | null | false = null; // null: denenmedi, false: kullanılamaz
let veri = new Float32Array(6 * 6 * 64);
const KOSE = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];

function kur(): GL | false {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
    if (!gl) return false;
    // Yazılım çizici (GPU kara listede / yok): WebGL tuvalini 2B tuvale kopyalamak CPU'da piksel okuma demek, Canvas2D yolu daha hızlı
    const bilgi = gl.getExtension('WEBGL_debug_renderer_info');
    const cizici = String(bilgi ? gl.getParameter(bilgi.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
    if (/swiftshader|llvmpipe|softpipe|software|basic render/.test(cizici) && !new URLSearchParams(location.search).has('glzorla')) return false;
    const derle = (tur: number, kaynak: string) => {
      const s = gl.createShader(tur)!; gl.shaderSource(s, kaynak); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'gölgelendirici');
      return s;
    };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, derle(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, derle(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    const tampon = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
    const aKose = gl.getAttribLocation(pr, 'a_kose'), aIsik = gl.getAttribLocation(pr, 'a_isik');
    gl.enableVertexAttribArray(aKose); gl.enableVertexAttribArray(aIsik);
    gl.vertexAttribPointer(aKose, 2, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(aIsik, 4, gl.FLOAT, false, 24, 8);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); // hedef × (1 − kaynak alfa) = destination-out
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); durum = false; });
    return { c, gl, tampon, boy: gl.getUniformLocation(pr, 'u_boy'), aKose, aIsik };
  } catch (e) {
    console.warn('Ateş ve Su: WebGL karanlık kullanılamıyor, Canvas2D yolu', e);
    return false;
  }
}

/** Işıklar ekran (cihaz) pikselinde: [x, y, yarıçap, güç] × n. W×H ekran; olcek: katman çözünürlüğü (1 tam, 0,5 yarım). */
export function karanlikGL(isiklar: Float32Array, n: number, alfa: number, W: number, H: number, olcek: number): HTMLCanvasElement | null {
  if (durum === null) durum = kur();
  if (!durum) return null;
  const { c, gl, boy } = durum;
  const kw = Math.max(1, Math.round(W * olcek)), kh = Math.max(1, Math.round(H * olcek));
  if (c.width !== kw || c.height !== kh) { c.width = kw; c.height = kh; }
  gl.viewport(0, 0, kw, kh);
  // karanlık zemin (önceden çarpılmış renk)
  gl.clearColor(6 / 255 * alfa, 4 / 255 * alfa, 14 / 255 * alfa, alfa);
  gl.clear(gl.COLOR_BUFFER_BIT);
  if (n > 0) {
    if (veri.length < n * 36) veri = new Float32Array(n * 36 * 2);
    let o = 0;
    for (let i = 0; i < n; i++) {
      const x = isiklar[i * 4] * olcek, y = isiklar[i * 4 + 1] * olcek, r = isiklar[i * 4 + 2] * olcek, g = isiklar[i * 4 + 3];
      for (let k = 0; k < 12; k += 2) { veri[o++] = KOSE[k]; veri[o++] = KOSE[k + 1]; veri[o++] = x; veri[o++] = y; veri[o++] = r; veri[o++] = g; }
    }
    gl.uniform2f(boy, kw, kh);
    gl.bufferData(gl.ARRAY_BUFFER, veri.subarray(0, o), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, n * 6);
  }
  return c;
}
