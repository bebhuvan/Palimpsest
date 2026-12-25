import type { Coords, OpeningMaps } from "@palimpsest/schema";
import type { Frame } from "./home.ts";

/** Draws the globe's plaster and sea with the graphics chip: one square, and one sum for each dot. */
const VERTEX = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAGMENT = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 mid;uniform float R,dpr,night,lod;uniform mat3 rot;
uniform sampler2D relief,coast;uniform vec3 sea,ink;
const float PI=3.14159265;
// The coast picture keeps degrees to the shore as one grey, finest close to it (pipeline sheets/globe.ts).
float degrees_(float v){float s=(v*255.-128.)/127.;return sign(s)*pow(abs(s),1./.6)*6.;}
void main(){
  vec2 q=(gl_FragCoord.xy-mid)/R;float r2=dot(q,q);float edge=(1.-sqrt(r2))*R;
  if(edge<-1.){o=vec4(0.);return;}
  float front=sqrt(max(0.,1.-r2));
  vec3 v=rot*vec3(q,front);
  vec2 uv=vec2(atan(v.x,v.z)/(2.*PI)+.5,.5-asin(clamp(v.y,-1.,1.))/PI);
  float px=57.2958/R;
  float d=degrees_(textureLod(coast,uv,0.).r);
  float land=smoothstep(-.7,.7,d/px);
  float s=textureLod(relief,uv,lod).r*255.;
  float dark=max(0.,206.-s)/150.,lift=max(0.,s-206.)/49.;
  float k=clamp(pow(dark,.8)*(1.+lod*.28),0.,.8);
  vec3 plain=mix(vec3(.985),vec3(.17,.18,.21),night);
  vec3 low=mix(vec3(.45,.49,.54),vec3(.03,.03,.04),night);
  vec3 L=mix(plain,low,k*.9)+lift*mix(.015,.16,night);
  // Waterlines, as an engraver drew them: fine rules that follow the shore and fade out to sea.
  float w=-d/px/dpr,line=0.;
  for(int i=0;i<5;i++){float f=float(i);float at=3.5+f*4.2+f*f*.9;line+=(1.-smoothstep(.0,.62,abs(w-at)))*(.62-f*.115);}
  vec3 S=mix(sea,ink,line*smoothstep(.12,.5,front)*.55);
  vec3 c=mix(S,L,land);
  c=mix(c,ink,(1.-smoothstep(0.,1.4*dpr,abs(edge-.5*dpr)))*.765);
  o=vec4(c,1.)*smoothstep(-.7,.7,edge);
}`;

const NAMES = ["mid", "R", "dpr", "night", "lod", "rot", "relief", "coast", "sea", "ink"] as const;

interface Look {
  frame: Frame;
  middle: Coords;
  dpr: number;
  sea: readonly [number, number, number];
  deep: readonly [number, number, number];
  night: boolean;
}

export interface PlasterPen {
  /** False until its pictures have come. */
  draw: (look: Look) => boolean;
  destroy: () => void;
}

function programFor(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.error("The globe could not be prepared", gl.getProgramInfoLog(program));
  return null;
}

/** The world as the globe's own picture, at a size this screen can use. */
function pictureFor(gl: WebGL2RenderingContext, pictures: OpeningMaps["globe"]) {
  const most = Math.min(
    gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    window.innerWidth > 860 ? Number.POSITIVE_INFINITY : 2048,
  );
  return pictures.filter((p) => p.width <= most).at(-1) ?? pictures[0];
}

async function layPicture(gl: WebGL2RenderingContext, unit: number, src: string, small: boolean) {
  const img = new Image();
  img.src = src;
  await img.decode();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (small) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    small ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
  );
}

/** The globe's turn as the three axes a dot is turned by. */
function turnOf([lon, lat]: Coords): number[] {
  const [a, b] = [(lon * Math.PI) / 180, (lat * Math.PI) / 180];
  const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
  return [ca, 0, -sa, -sa * sb, cb, -ca * sb, sa * cb, sb, ca * cb];
}

/** Null where the browser has no WebGL 2; the globe is then drawn flat. */
export function plasterPen(
  canvas: HTMLCanvasElement,
  pictures: OpeningMaps["globe"],
  onReady: () => void,
): PlasterPen | null {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
  const program = gl && programFor(gl);
  const picture = gl && pictureFor(gl, pictures);
  if (!gl || !program || !picture) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const spot = Object.fromEntries(
    NAMES.map((n) => [n, gl.getUniformLocation(program, n)]),
  ) as Record<(typeof NAMES)[number], WebGLUniformLocation | null>;

  let ready = false;
  // A tab left alone long enough can have its drawing taken away; the flat globe stands in.
  const lost = (ev: Event) => {
    ev.preventDefault();
    ready = false;
    onReady();
  };
  canvas.addEventListener("webglcontextlost", lost);
  Promise.all([
    layPicture(gl, 0, picture.relief, true),
    layPicture(gl, 1, picture.coast, false),
  ]).then(
    () => {
      ready = !gl.isContextLost();
      onReady();
    },
    (err: unknown) => console.error("The globe's relief could not be read", err),
  );

  return {
    draw({ frame, middle, dpr, sea, deep, night }) {
      if (!ready) return false;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const r = frame.r * dpr;
      gl.uniform1i(spot.relief, 0);
      gl.uniform1i(spot.coast, 1);
      gl.uniform2f(spot.mid, frame.x * dpr, canvas.height - frame.y * dpr);
      gl.uniform1f(spot.R, r);
      gl.uniform1f(spot.dpr, dpr);
      gl.uniform1f(spot.night, night ? 1 : 0);
      gl.uniform1f(spot.lod, Math.max(0, Math.log2(picture.width / (2 * Math.PI * r)) + 0.35));
      gl.uniformMatrix3fv(spot.rot, false, turnOf(middle));
      gl.uniform3fv(spot.sea, sea);
      gl.uniform3fv(spot.ink, deep);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    destroy() {
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
