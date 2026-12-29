// Carrossel sem fim dos sistemas: arrastar, setas do teclado ou um toque em outro ícone.
// O WebGL desenha os ícones, e nas pontas uma lente de vidro os entorta, separa as cores e os dissolve
import { calmo } from './calmo.js';
import { criarPrograma, suave } from './malhas.js';

const secao = document.querySelector('.por-dentro'), anel = secao.querySelector('.anel'), canvas = anel.querySelector('canvas');
const originais = [...anel.querySelectorAll('.placa')], legendas = [...secao.querySelectorAll('.legenda')], n = originais.length;
const MENOR = .58;
let lugar = 0, alvo = 0, ritmo = 0, antes = 0, rodando = false, arrasto = null, frente = -1;
let largura = 1, altura = 1, lado = 1, passo = 1, lente = null, visivel = false;

const resto = (a, b) => ((a % b) + b) % b;
// Dois jogos de botões cobrem telas largas; cada um pula para o outro lado quando sai de vista
const placas = [...originais, ...originais.map(p => {
    const copia = p.cloneNode(true);
    anel.append(copia);
    return copia;
})], total = placas.length;
const volta = (o, t) => resto(o + t / 2, t) - t / 2;

/* A lente */
const VERTICE = `const vec2 C[3] = vec2[](vec2(-1), vec2(3, -1), vec2(-1, 3));
void main() { gl_Position = vec4(C[gl_VertexID], 0, 1); }`;
const FRAGMENTO = `precision highp sampler2DArray;
uniform sampler2DArray icones;
uniform vec2 tela;
uniform float dpr, lugar, passo, lado, centro, raio, sombra;
out vec4 cor;
// Todos os ícones no ponto p, com o do meio maior
vec4 cena(vec2 p, float turvo) {
    vec4 soma = vec4(0);
    float perto = floor(p.x / passo + lugar + .5);
    for (int i = -1; i <= 1; i++) {
        float k = perto + float(i), o = k - lugar, l = lado * mix(1., ${MENOR}, smoothstep(0., 1., abs(o)));
        vec2 q = (p - vec2(o * passo, 0)) / l, s = abs(q - vec2(0, .1)) - .2;
        float d = length(max(s, 0.)) - .24;
        soma = max(soma, vec4(0, 0, 0, sombra * smoothstep(.2, -.22, d)));
        if (max(abs(q.x), abs(q.y)) < .5) {
            float nivel = log2(480. / (l * dpr)) + turvo;
            vec4 c = textureLod(icones, vec3(q + .5, mod(k, ${n}.)), max(0., nivel));
            soma = c + soma * (1. - c.a);
        }
    }
    return soma;
}
void main() {
    vec2 p = (gl_FragCoord.xy / dpr - tela * .5) * vec2(1, -1);
    float ponta = p.x < 0. ? -centro : centro;
    vec2 d = (p - vec2(ponta, 0)) / raio;
    vec4 soma = vec4(0);
    // Dentro da lente a imagem se alarga e aperta no meio, como atrás de um vidro grosso
    float dentro = 1. - smoothstep(.55, 1., abs(d.x));
    vec2 curva = vec2(mix(1., .66, dentro), 1. + dentro * .55 * (1. - d.x * d.x));
    if (dentro > .001) {
        for (int i = 0; i < 3; i++) {
            float abre = 1. + (float(i) - 1.) * .07 * dentro;
            vec2 q = vec2(ponta, 0) + d * raio * curva * vec2(abre, mix(1., abre, .5));
            vec4 c = cena(q, dentro * .7);
            soma[i] = c[i];
            soma.a += c.a / 3.;
        }
    } else soma = cena(p, 0.);
    cor = soma * (1. - smoothstep(centro - raio * .1, tela.x * .5, abs(p.x)));
}`;
function criarLente() {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
    if (!gl) return null;
    const { programa, u } = criarPrograma(gl, VERTICE, FRAGMENTO);
    gl.useProgram(programa);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 9, gl.RGBA8, 480, 480, n);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    originais.forEach((p, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 480, 480, 1, gl.RGBA, gl.UNSIGNED_BYTE, p.firstElementChild));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const borda of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, borda, gl.CLAMP_TO_EDGE);
    return () => {
        const dpr = Math.min(devicePixelRatio, 2), w = Math.round(largura * dpr), h = Math.round(altura * dpr);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h);
        const raio = lado * .5, centro = Math.min(passo * 2, largura / 2 - raio * .2);
        gl.uniform2f(u.tela, w / dpr, h / dpr);
        for (const [nome, valor] of Object.entries({ dpr, lugar: resto(lugar, n), passo, lado, centro, raio, sombra: document.documentElement.dataset.tema === 'claro' ? .3 : .75 })) gl.uniform1f(u[nome], valor);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
}

function desenhar() {
    placas.forEach((placa, i) => {
        const o = volta(i - lugar, total);
        placa.style.setProperty('--x', (o * passo).toFixed(2) + 'px');
        placa.style.setProperty('--e', (1 - (1 - MENOR) * suave(Math.abs(o))).toFixed(4));
    });
    lente?.();
    const agora = resto(Math.round(lugar), total);
    if (agora === frente) return;
    frente = agora;
    // No teclado, um só ponto de parada, o do meio; as setas trocam o sistema. Cada sistema é lido uma vez só
    placas.forEach((p, i) => {
        const o = volta(i - frente, total);
        p.tabIndex = o ? -1 : 0;
        if (o < -1 || o > 2) p.setAttribute('aria-hidden', 'true'); else p.removeAttribute('aria-hidden');
    });
    legendas.forEach((l, i) => { l.inert = i !== frente % n; l.classList.toggle('atual', i === frente % n); });
}
function quadro(agora) {
    const passou = Math.min(.034, (agora - antes) / 1000);
    antes = agora;
    if (!arrasto) {
        ritmo += ((alvo - lugar) * 95 - ritmo * 16) * passou;
        lugar += ritmo * passou;
    } else ritmo *= Math.exp(-passou * 6);
    const parou = !arrasto && Math.abs(alvo - lugar) < .0005 && Math.abs(ritmo) < .004;
    if (parou) { lugar = alvo; ritmo = 0; rodando = false; }
    if (visivel || parou) desenhar();
    if (!parou) requestAnimationFrame(quadro);
}
function acordar() {
    if (calmo) { lugar = alvo; ritmo = 0; return desenhar(); }
    if (rodando) return;
    rodando = true;
    antes = performance.now();
    requestAnimationFrame(quadro);
}
function medir() {
    largura = anel.clientWidth;
    altura = anel.clientHeight;
    lado = originais[0].offsetWidth;
    passo = Math.max(lado * .5 + lado * MENOR * .5 + lado * .24, Math.min(lado * 1.2, largura * .21));
    desenhar();
}
// Cada sistema tem dois botões; vale o mais perto do meio
const longe = p => Math.abs(volta(placas.indexOf(p) - lugar, total));
export const placaDe = id => placas.filter(p => p.dataset.id === id).sort((a, b) => longe(a) - longe(b))[0];
export const iconeDe = id => placaDe(id).firstElementChild;
// Traz um sistema para o meio; de uma vez quando ninguém está vendo
export function trazer(id, jaPronto = false) {
    alvo = Math.round(alvo) + volta(placas.indexOf(placaDe(id)) - Math.round(alvo), n);
    if (jaPronto) { lugar = alvo; ritmo = 0; desenhar(); } else acordar();
}

anel.addEventListener('keydown', e => {
    const sentido = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!sentido) return;
    e.preventDefault();
    alvo = Math.round(alvo) + sentido;
    acordar();
    const novo = placas[resto(alvo, total)];
    novo.tabIndex = 0;
    novo.focus({ preventScroll: true });
});
let moveu = false;
anel.addEventListener('pointerdown', e => {
    if (e.button) return;
    moveu = false;
    arrasto = { x: e.clientX, de: lugar, ultimo: e.clientX, em: e.timeStamp, id: e.pointerId };
});
addEventListener('pointermove', e => {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const andou = e.clientX - arrasto.x;
    if (!moveu && Math.abs(andou) < 6) return;
    if (!moveu) { moveu = true; anel.setPointerCapture(e.pointerId); anel.classList.add('puxando'); }
    const tempo = Math.max(1, e.timeStamp - arrasto.em) / 1000, veloz = -(e.clientX - arrasto.ultimo) / passo / tempo;
    ritmo += (Math.max(-14, Math.min(14, veloz)) - ritmo) * .4;
    Object.assign(arrasto, { ultimo: e.clientX, em: e.timeStamp });
    alvo = lugar = arrasto.de - andou / passo;
    if (calmo) desenhar(); else acordar();
});
function soltar(e) {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const { de } = arrasto;
    arrasto = null;
    anel.classList.remove('puxando');
    if (!moveu) return;
    // O embalo da mão decide quantos passam
    alvo = Math.round(lugar + ritmo * .2);
    if (alvo === Math.round(de) && Math.abs(lugar - de) > .2) alvo += Math.sign(lugar - de);
    acordar();
}
addEventListener('pointerup', soltar);
addEventListener('pointercancel', soltar);
anel.addEventListener('click', e => {
    const placa = e.target.closest('.placa');
    if (moveu) { moveu = false; return; }
    if (!placa) return;
    const o = Math.round(volta(placas.indexOf(placa) - alvo, total));
    if (!o) return placa.dispatchEvent(new CustomEvent('abrir', { bubbles: true }));
    alvo = Math.round(alvo) + o;
    acordar();
});
// Dois dedos para o lado no touchpad
let somado = 0;
anel.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    somado += e.deltaX;
    if (Math.abs(somado) < 60) return;
    if (Math.abs(alvo - lugar) < .6) { alvo = Math.round(alvo) + Math.sign(somado); acordar(); }
    somado = 0;
}, { passive: false });

medir();
new ResizeObserver(medir).observe(anel);
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) desenhar(); }).observe(anel);
new MutationObserver(desenhar).observe(document.documentElement, { attributeFilter: ['data-tema'] });
Promise.all(originais.map(p => p.firstElementChild.decode())).then(() => {
    lente = criarLente();
    anel.classList.toggle('com-lente', !!lente);
    canvas.addEventListener('webglcontextlost', () => { lente = null; anel.classList.remove('com-lente'); });
    desenhar();
}).catch(() => { /* sem WebGL ficam as próprias imagens */ });
