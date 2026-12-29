// Capas dos sistemas: a seda da abertura com a cor de cada marca. Um só canvas, que passa de uma capa para a outra
import { calmo } from './calmo.js';
import { criarPrograma } from './malhas.js';

const VERTICE = `const vec2 C[3] = vec2[](vec2(-1), vec2(3, -1), vec2(-1, 3));
void main() { gl_Position = vec4(C[gl_VertexID], 0, 1); }`;
const FRAGMENTO = `uniform vec2 tela, foco;
uniform float tempo, base, claro, risca, morros;
uniform vec3 fundo, pano, longe, perto, extra;
// Cada dobra: altura, inclinação, onda e frequência; fase, força da luz, largura da luz e riscas; cor extra
uniform vec4 forma[5], luzes[5];
uniform float mistura[5];
out vec4 cor;
float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float morro(float x, float c, float l) { return exp(-pow(abs((x - c) / l), 3.2)); }

vec3 cobrir(vec3 c, vec2 p, int i) {
    float n = float(i), balanco = tempo * (.05 - .012 * n) * (mod(n, 2.) < 1. ? 1. : -1.);
    vec4 f = forma[i], l = luzes[i];
    // A da frente sustenta o ícone, então só balança de leve
    float fase = l.x + (i == 4 ? sin(tempo * .16) * .1 : balanco);
    float y = base + f.x + f.y * p.x + f.z * sin(p.x * f.w + fase) + .012 * sin(p.x * 4.6 + n * 2. + tempo * .1);
    float inclina = f.y + f.z * f.w * cos(p.x * f.w + fase);
    if (i == 1 && morros > .5) {
        // O contorno do Rio: dois morros de lados íngremes
        #define RIO(x) (.40 * morro(x, -1.04, x < -1.04 ? .30 : .21) + .17 * morro(x, -1.60, .30))
        y -= RIO(p.x);
        inclina -= (RIO(p.x + .01) - RIO(p.x - .01)) / .02;
    }
    float d = (p.y - y) / sqrt(1. + inclina * inclina), pixel = 1. / tela.y, dentro = max(d, 0.), fora = step(d, 0.);
    vec2 r = p - vec2(0, foco.y);
    float junto = exp(-r.x * r.x * (r.x < 0. ? 1.1 : 1.9) - r.y * r.y * 1.4), aceso = (.24 + 1.2 * junto) * l.y;
    float quente = .8 + pow(.5 + .5 * sin(p.x * 3.3 + p.y * 5.2 + 1.2 + tempo * .25), 3.);
    vec3 luz = mix(mix(longe, perto, junto), extra, mistura[i]);
    float borda = smoothstep(-pixel, pixel, d);
    // Riscas que acompanham a curva: fios, faixa de estrada ou raias de pista
    float risco = 0.;
    if (l.w > 0.) {
        if (risca < .5) {
            float s = .034, x = abs(fract(d / s) - .5) * s;
            risco = (1. - smoothstep(.0008, .0008 + pixel * 1.4, x)) * step(s * .9, d) * exp(-dentro / .24);
        } else if (risca < 1.5) {
            float x = abs(d - .085) - .0085, t = abs(fract(p.x * 4.2 - tempo * .06) - .5) - .29;
            risco = (1. - smoothstep(0., pixel * 1.6, x)) * (1. - smoothstep(0., pixel * 6.5, t)) * 2.2;
        } else {
            float s = .058, x = abs(fract(d / s) - .5) * s;
            risco = (1. - smoothstep(.0022, .0022 + pixel * 1.5, x)) * step(s * .9, d) * (1. - smoothstep(s * 6.4, s * 6.5, d));
        }
        risco *= l.w;
    }
    if (claro > .5) {
        c *= 1. - (1. - extra) * (.34 + .30 * junto) * exp(min(d, 0.) / .08) * fora;
        vec3 cetim = pano + .014 * sin(d * 24. + p.x * 2.) - (1. - longe) * .30 * (1. - exp(-dentro / .30));
        cetim += (exp(-dentro / (l.z * .14)) * .22 + exp(-dentro / l.z) * .08) * (.5 + .5 * junto);
        return mix(c, mix(cetim, perto, risco), borda);
    }
    c *= 1. - .62 * exp(min(d, 0.) / .10) * fora;
    c += luz * aceso * quente * .18 * exp(min(d, 0.) / .035) * fora;
    vec3 tecido = pano * max(.55 + 1.05 * exp(-dentro / .30) + .30 * sin(d * 26. + p.x * 2.), .2);
    tecido += luz * aceso * quente * (exp(-dentro / (l.z * .11)) * 1.5 + exp(-dentro / l.z) * .42);
    tecido += mix(vec3(.8), luz, .45) * risco * (.35 + .65 * junto);
    return mix(c, tecido, borda);
}
void main() {
    vec2 p = vec2(gl_FragCoord.x, tela.y - gl_FragCoord.y) / tela.y;
    p.x -= foco.x;
    vec3 c = fundo;
    if (morros > .5) {
        // O sol se põe atrás dos morros
        float s = length(p - vec2(-.60, base - .40));
        c = mix(c, vec3(.95, .20, .26), smoothstep(-.1, base, p.y) * .55);
        c += extra * .75 * exp(-s * 2.4) + extra * 1.4 * (1. - smoothstep(.215, .22, s));
    }
    for (int i = 0; i < 5; i++) c = cobrir(c, p, i);
    if (claro < .5) c = pow(1. - exp(-c * 1.35), vec3(.92));
    cor = vec4(c + (acaso(gl_FragCoord.xy) - .5) / 160., 1);
}`;

const MARCAS = {
    // Asfalto com a faixa amarela da estrada
    'no-corre': {
        risca: 1, fundo: [.020, .018, .016], pano: [.028, .026, .024], longe: [.42, .33, .20], perto: [1, .66, .14], extra: [1, 1, 1],
        forma: [[-.62, -.06, .13, 2.0], [-.40, -.22, .20, 1.6], [-.12, .16, .24, 1.9], [.05, -.10, .12, 2.6], [.11, 0, .115, 1.9]],
        luzes: [[3.9, .45, .12, 0], [5.0, .8, .13, .8], [1.2, .9, .11, 0], [2.3, .5, .09, 0], [-1.571, .85, .10, 1]],
    },
    // Cetim claro, em pregas largas como as pétalas
    casualsoft: {
        claro: 1, risca: 0, fundo: [.950, .915, .962], pano: [.957, .925, .968], longe: [.70, .52, .75], perto: [.64, .31, .71], extra: [.62, .38, .68],
        forma: [[-.70, -.10, .10, 1.9], [-.52, -.30, .13, 2.2], [-.26, .20, .17, 2.3], [-.02, -.03, .10, 2.5], [.11, 0, .115, 1.9]],
        luzes: [[1.2, 1, .14, 0], [2.0, 1, .14, .5], [3.7, 1, .12, 0], [2.7, 1, .10, .45], [-1.571, 1, .12, 0]],
    },
    // Azul do município, raias de pista e a fita verde
    sesspsoft: {
        risca: 2, fundo: [.004, .040, .115], pano: [.006, .075, .210], longe: [.05, .30, .62], perto: [.10, .68, 1], extra: [.30, .85, .06],
        forma: [[-.66, .02, .10, 2.2], [-.36, -.26, .16, 1.5], [-.20, .14, .20, 2.1], [.03, -.12, .14, 2.3], [.11, 0, .115, 1.9]],
        luzes: [[1.9, .5, .12, 0], [4.6, .7, .13, .75], [1.6, .9, .11, 0], [2.6, .7, .08, 0], [-1.571, .85, .10, 0]],
        mistura: [0, 0, 0, .9, 0],
    },
    // O pôr do sol do Rio atrás dos morros, na cor do açaí
    'carioca-acai': {
        morros: 1, risca: 0, fundo: [.150, .012, .130], pano: [.100, .004, .100], longe: [.62, .10, .55], perto: [1, .42, .62], extra: [1, .52, .10],
        forma: [[-.34, -.03, .05, 2.4], [-.10, 0, .02, 2.0], [-.08, .12, .12, 2.4], [.02, -.08, .11, 2.7], [.11, 0, .115, 1.9]],
        luzes: [[1.0, .5, .10, 0], [.4, 1, .10, 0], [1.2, .7, .10, .4], [2.3, .7, .09, 0], [-1.571, .9, .10, .5]],
    },
};

const canvas = Object.assign(document.createElement('canvas'), { className: 'seda-da-capa' });
canvas.setAttribute('aria-hidden', 'true');
let gl, u, atual = null, ultimo = 0;

function criar() {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return;
    const { programa, u: usos } = criarPrograma(gl, VERTICE, FRAGMENTO);
    gl.useProgram(programa);
    u = nome => usos[nome] ?? usos[nome + '[0]'] ?? gl.getUniformLocation(programa, nome);
    canvas.addEventListener('webglcontextlost', () => { gl = null; canvas.remove(); });
}
function medir() {
    if (!gl || !atual?.offsetWidth) return;
    const escala = Math.min(devicePixelRatio, 2), icone = atual.querySelector('.icone'), a = atual.clientHeight;
    canvas.width = Math.round(atual.clientWidth * escala);
    canvas.height = Math.round(a * escala);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u('tela'), canvas.width, canvas.height);
    gl.uniform2f(u('foco'), (icone.offsetLeft + icone.offsetWidth / 2) / a, (icone.offsetTop + icone.offsetHeight * .6) / a);
    gl.uniform1f(u('base'), (icone.offsetTop + icone.offsetHeight * .985) / a);
    desenhar();
}
function desenhar() {
    gl.uniform1f(u('tempo'), calmo ? 0 : performance.now() / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function quadro(agora) {
    if (!gl || !atual) return;
    // O tecido é lento: 30 quadros por segundo bastam
    if (agora - ultimo > 30 && atual.parentElement.parentElement.scrollTop < atual.offsetHeight) { ultimo = agora; desenhar(); }
    requestAnimationFrame(quadro);
}
// Veste a capa de um sistema; sem nada, para de desenhar
export function vestir(capa, id) {
    const parado = !atual;
    atual = capa ?? null;
    if (!capa) return;
    if (!u) criar();
    if (!gl) return;
    const m = { claro: 0, morros: 0, mistura: [0, 0, 0, 0, 0], ...MARCAS[id] };
    for (const nome of ['claro', 'risca', 'morros']) gl.uniform1f(u(nome), m[nome]);
    for (const nome of ['fundo', 'pano', 'longe', 'perto', 'extra']) gl.uniform3fv(u(nome), m[nome]);
    gl.uniform4fv(u('forma'), m.forma.flat());
    gl.uniform4fv(u('luzes'), m.luzes.flat());
    gl.uniform1fv(u('mistura'), m.mistura);
    capa.prepend(canvas);
    medir();
    if (parado && !calmo) requestAnimationFrame(quadro);
}
new ResizeObserver(medir).observe(canvas);
