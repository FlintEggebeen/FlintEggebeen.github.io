import { useEffect, useRef } from "react";

/*
 * PointCloudScan: de foto als volumetrische 3D-scan (zoals een LiDAR/depth-scan in een XR-headset).
 * - Elke pixel-sample wordt een punt in 3D; de diepte komt uit een eenvoudige dieptekaart van de foto.
 * - Bij het laden vliegen de punten bij elkaar, een scanlijn loopt er doorheen,
 *   en met de muis kijk je er een beetje omheen. De persoon is in scarlet gemarkeerd.
 * - "Reduce motion": geen animatie, één stilstaand beeld.
 * Afgestemd op /images/hero-bg.jpg (923x1600, duotone).
 */

// Dieptekaart (0 = ver weg, 1 = dichtbij) in foto-coördinaten u,v (0..1, v van boven naar beneden)
const PERSON = { u: 0.488, v: 0.578, ru: 0.04, rv: 0.065 };
function depthAt(u, v) {
  const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const stairs = Math.min(1, Math.max(0, (v - 0.58) / 0.22));
  const ground = Math.min(1, Math.max(0, (v - 0.8) / 0.2));
  const d = 0.3 * smooth(0.42, 0.48, v) + 0.55 * stairs + 0.15 * ground;
  const q = Math.hypot((u - PERSON.u) / PERSON.ru, (v - PERSON.v) / PERSON.rv);
  const person = 1 - smooth(0.7, 1.0, q);
  return { d: Math.max(d, 0.55 * person), person };
}

const VERT = `
attribute vec3 aPos;
attribute float aLum;
attribute float aHot;
attribute float aSeed;
uniform vec2 uMouse;
uniform float uTime;
uniform float uIntro;
uniform float uAspect;
uniform vec2 uOffset;
uniform float uScale;
uniform float uDpr;
uniform float uScanY;
varying float vAlpha;
varying vec3 vColor;

void main() {
  // Intro: punten komen vanuit een verspreide wolk naar hun plek (gestaffeld per punt)
  vec3 scatter = vec3(sin(aSeed * 91.7) * 2.6, cos(aSeed * 47.3) * 2.6, sin(aSeed * 13.1) * 2.0 + 1.2);
  float e = clamp(uIntro * 1.4 - aSeed * 0.4, 0.0, 1.0);
  e = e * e * (3.0 - 2.0 * e);
  vec3 p = mix(scatter, aPos, e);

  // Zacht "ademen" van de scan
  p.z += sin(uTime * 0.9 + aPos.x * 4.0 + aPos.y * 3.0) * 0.012;

  // Rondkijken: draaien om Y en X (muis + langzame drift)
  float ry = uMouse.x * 0.45 + sin(uTime * 0.15) * 0.12;
  float rx = -uMouse.y * 0.2 + 0.04;
  float cy = cos(ry), sy = sin(ry);
  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
  float cx = cos(rx), sx = sin(rx);
  p = vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);

  // Perspectief
  float camZ = 3.4;
  float zc = camZ - p.z;
  vec2 ndc = p.xy * (3.0 / zc) * uScale;
  ndc.x /= uAspect;
  ndc += uOffset;
  gl_Position = vec4(ndc, 0.0, 1.0);

  // Scanlijn die van boven naar beneden door de wolk loopt
  float scan = exp(-pow((aPos.y - uScanY) * 14.0, 2.0));

  gl_PointSize = (0.8 + aLum * 1.8 + scan * 1.6 + aHot * 1.4) * uDpr * (camZ / zc);

  vec3 stone = vec3(0.388, 0.612, 0.773);
  vec3 white = vec3(0.933, 0.953, 0.973);
  vec3 red = vec3(0.922, 0.184, 0.2);
  vColor = mix(mix(stone, white, aLum * aLum), red, aHot);
  vColor = mix(vColor, white, scan * 0.6);
  // Donkere delen wijken terug (lum^1.6), zodat de vormen van het paleis en de trap uitkomen
  vAlpha = (0.1 + pow(aLum, 1.6) * 0.85 + scan * 0.5 + aHot * 0.6) * e;
}`;

const FRAG = `
precision mediump float;
varying float vAlpha;
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float a = smoothstep(0.5, 0.1, r) * clamp(vAlpha, 0.0, 1.0);
  gl_FragColor = vec4(vColor * a, a);
}`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || "shader error");
  return sh;
}

// Pixels van de foto → punten (x, y, z, lum, hot, seed)
function buildPoints(image) {
  const W = image.naturalWidth;
  const H = image.naturalHeight;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const px = ctx.getImageData(0, 0, W, H).data;

  const V0 = 0.32, V1 = 0.84; // uitsnede: lucht-paleis-trap
  const cols = 240;
  const step = W / cols;
  const rows = Math.round(((V1 - V0) * H) / step);
  const cy = ((V0 + V1) / 2) * H;
  const out = [];
  let seed = 12345;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = (i + 0.5 + (rand() - 0.5) * 0.8) * step;
      const y = V0 * H + (j + 0.5 + (rand() - 0.5) * 0.8) * step;
      const u = x / W, v = y / H;
      // Lucht dunner maken, zodat het onderwerp de aandacht krijgt
      if (v < 0.44 && rand() > 0.35) continue;
      const k = (Math.min(H - 1, Math.floor(y)) * W + Math.min(W - 1, Math.floor(x))) * 4;
      const lum = Math.min(1, Math.max(0, (px[k + 2] - 61) / 136)); // blauwkanaal van de duotone
      const { d, person } = depthAt(u, v);
      out.push((u - 0.5) * 2, (-(y - cy) / W) * 2, (d - 0.4) * 1.1, lum, person > 0.5 ? 1 : 0, rand());
    }
  }
  return new Float32Array(out);
}

export default function PointCloudScan({ src, className = "", onReady }) {
  const canvasRef = useRef(null);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let program;
    try {
      program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("link error");
    } catch (err) {
      console.warn("PointCloudScan: WebGL faalde.", err);
      return;
    }
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const U = (n) => gl.getUniformLocation(program, n);
    const uMouse = U("uMouse"), uTime = U("uTime"), uIntro = U("uIntro"), uAspect = U("uAspect");
    const uOffset = U("uOffset"), uScale = U("uScale"), uDpr = U("uDpr"), uScanY = U("uScanY");

    const buf = gl.createBuffer();
    let count = 0;
    let raf = 0;
    let visible = true;
    let startTime = 0;
    const mouse = { tx: 0, ty: 0, x: 0, y: 0 };

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      const aspect = w / h;
      gl.uniform1f(uAspect, aspect);
      gl.uniform1f(uDpr, dpr);
      if (aspect > 1.1) {
        // Breed scherm: scan in de rechterhelft, naast de tekst
        gl.uniform1f(uScale, 0.7);
        gl.uniform2f(uOffset, 0.45, 0.02);
      } else {
        // Smal scherm: scan bovenin, tekst eronder
        gl.uniform1f(uScale, Math.min(0.85, (0.8 * aspect) / 0.88));
        gl.uniform2f(uOffset, 0.0, 0.46);
      }
    };

    const draw = (t) => {
      layout();
      const intro = reduceMotion ? 1 : Math.min(1, t / 2.4);
      // Scanlijn: 5 s van boven naar beneden, dan 2 s rust
      const cycle = (t % 7) / 5;
      const scanY = reduceMotion ? -9 : cycle <= 1 ? 1.15 - cycle * 2.3 : -9;
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uTime, reduceMotion ? 0 : t);
      gl.uniform1f(uIntro, intro);
      gl.uniform1f(uScanY, scanY);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
    };

    const loop = (now) => {
      raf = 0;
      if (!visible || !count) return;
      if (!startTime) startTime = now;
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      draw((now - startTime) / 1000);
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && visible && count && !reduceMotion) raf = requestAnimationFrame(loop);
    };

    const onPointer = (e) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const image = new Image();
    image.onload = () => {
      const data = buildPoints(image);
      count = data.length / 6;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const F = 4;
      const attr = (name, size, offset) => {
        const loc = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 6 * F, offset * F);
      };
      attr("aPos", 3, 0);
      attr("aLum", 1, 3);
      attr("aHot", 1, 4);
      attr("aSeed", 1, 5);
      onReadyRef.current?.(count);
      if (reduceMotion) draw(0);
      else kick();
    };
    image.src = src;

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      kick();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      if (count && reduceMotion) draw(0);
    });
    ro.observe(canvas);
    if (finePointer && !reduceMotion) window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      image.onload = null;
      // Geen loseContext(): React StrictMode draait effects twee keer
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, [src]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
