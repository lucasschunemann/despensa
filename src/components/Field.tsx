import { useEffect, useRef } from 'react'

/**
 * O fundo vinho do app: seda desenhada na placa de vídeo, em resolução baixa porque é tudo suave.
 * Só corre depois de um gesto e para sozinho em alguns segundos, para não gastar bateria.
 */

const flow = { time: 4, energy: 0, ripple: { x: 0.5, y: 0.5, age: 9 } }
const wakers = new Set<() => void>()
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Mexe o fundo. Com um elemento, uma onda de luz sai do centro dele. */
export function stir(amount: number, from?: Element | null) {
  if (still()) return
  flow.energy = Math.min(1.6, flow.energy + amount)
  if (from) {
    const box = from.getBoundingClientRect()
    flow.ripple = { x: (box.left + box.width / 2) / innerWidth, y: 1 - (box.top + box.height / 2) / innerHeight, age: 0 }
  }
  wakers.forEach((wake) => wake())
}

const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'
const FRAGMENT = `precision highp float;
uniform vec2 res;uniform float t;uniform float dark;uniform vec3 rip;
void main(){
  vec2 uv=gl_FragCoord.xy/res;
  float ar=min(res.y/res.x,2.4);
  vec2 k=vec2(1.,ar);
  vec2 p=uv*k*1.05;
  vec2 d=p-rip.xy*k*1.05;
  float r=length(d);
  float ring=exp(-pow((r-rip.z*1.5)*5.,2.))*exp(-rip.z*1.9);
  p+=d/(r+.001)*ring*.16;
  vec2 q=p;
  for(int i=1;i<5;i++){
    float n=float(i);
    q.x+=.62/n*sin(n*1.35*q.y+t+n*1.3);
    q.y+=.5/n*cos(n*1.2*q.x+t*.8+n*2.1);
  }
  float f=.5+.5*sin(q.x*1.5+q.y*1.1);
  float fold=pow(.5+.5*sin(q.x*2.6-q.y*1.9+1.2),5.);
  vec3 deep=mix(vec3(.275,.027,.105),vec3(.135,.012,.052),dark);
  vec3 wine=mix(vec3(.495,.072,.200),vec3(.340,.040,.130),dark);
  vec3 ruby=mix(vec3(.700,.135,.300),vec3(.540,.085,.215),dark);
  vec3 c=mix(deep,wine,smoothstep(.0,.95,f));
  c=mix(c,ruby,fold*.62);
  c+=ring*vec3(.30,.08,.13);
  c*=mix(.80,1.06,uv.y);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
  gl_FragColor=vec4(c,1.);
}`

export function Field() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const node = canvas.current!
    // sem WebGL (ou em teste), fica o degradê do CSS
    const gl = node.getContext?.('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
    if (!gl) return
    const program = gl.createProgram()!
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const corner = gl.getAttribLocation(program, 'a')
    gl.enableVertexAttribArray(corner)
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
    const at = (name: string) => gl.getUniformLocation(program, name)
    const [res, time, dark, rip] = [at('res'), at('t'), at('dark'), at('rip')]

    const draw = () => {
      gl.viewport(0, 0, node.width, node.height)
      gl.uniform2f(res, node.width, node.height)
      gl.uniform1f(time, flow.time)
      gl.uniform1f(dark, document.documentElement.dataset.theme === 'dark' ? 1 : 0)
      gl.uniform3f(rip, flow.ripple.x, flow.ripple.y, flow.ripple.age)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      node.dataset.ready = ''
    }

    let frame = 0
    let last = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      flow.time += dt * flow.energy * 0.85
      flow.energy *= Math.exp(-dt * 0.95)
      flow.ripple.age += dt
      draw()
      frame = flow.energy > 0.015 || flow.ripple.age < 2.4 ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (frame || document.hidden) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const fit = () => {
      const wide = Math.min(320, Math.max(120, Math.round(node.clientWidth / 2.6)))
      node.width = wide
      node.height = Math.max(1, Math.round((wide * node.clientHeight) / Math.max(1, node.clientWidth)))
      draw()
    }
    const size = new ResizeObserver(fit)
    size.observe(node)
    const theme = new MutationObserver(draw)
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    wakers.add(wake)
    if (!still()) { flow.energy = Math.max(flow.energy, 0.9); wake() }
    return () => {
      cancelAnimationFrame(frame)
      wakers.delete(wake)
      size.disconnect()
      theme.disconnect()
    }
  }, [])

  return <div className="field-wine" aria-hidden><canvas ref={canvas} /></div>
}
