// Mascote: um V de vidro fosco, em uma peça só, desenhado por um shader.
import { calmo as parado } from './calmo.js';
const VERTICE = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAGMENTO = `#version 300 es
precision highp float;
uniform vec2 tela, olhar, giro;
uniform float tempo, forca, raiva, piscar, alegria, piscadela, espiar, amasso, grao;
out vec4 saida;

float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + 1.), f.x), f.y);
}
float camadas(vec2 p) { return ruido(p) * .5 + ruido(p * 2.1 + 7.) * .3 + ruido(p * 4.3 + 3.) * .2; }

// Uma perna do V: paralelogramo de topo reto
float perna(vec2 p) {
    const float w = .230, h = .75, s = .394;
    p -= vec2(.414, .15);
    vec2 e = vec2(s, h);
    p = p.y < 0. ? -p : p;
    vec2 a = p - e; a.x -= clamp(a.x, -w, w);
    vec2 d = vec2(dot(a, a), -a.y);
    float c = p.x * e.y - p.y * e.x;
    p = c < 0. ? -p : p;
    vec2 b = p - vec2(w, 0); b -= e * clamp(dot(b, e) / dot(e, e), -1., 1.);
    d = min(d, vec2(dot(b, b), w * h - abs(c)));
    return sqrt(d.x) * sign(-d.y);
}
// O V inteiro, com os cantos macios e a dobra do meio arredondada
float letra(vec2 p) {
    float a = perna(p), b = perna(vec2(-p.x, p.y)), k = .17;
    float m = max(k - abs(a - b), 0.) / k;
    return min(a, b) - m * m * k * .25 - .165;
}
float cena(vec3 p) {
    float d = letra(p.xy), r = .165, h = .20 + .13 * exp(-dot(p.xy, p.xy) * 1.1);
    vec2 w = vec2(d + r, abs(p.z) - h + r);
    return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r;
}
vec3 normal(vec3 p) {
    vec2 e = vec2(.004, 0.);
    return normalize(vec3(cena(p + e.xyy) - cena(p - e.xyy), cena(p + e.yxy) - cena(p - e.yxy), cena(p + e.yyx) - cena(p - e.yyx)));
}
mat3 rotacao(vec2 g) {
    float a = cos(g.x), b = sin(g.x), c = cos(g.y), d = sin(g.y);
    return mat3(a, 0, -b, 0, 1, 0, b, 0, a) * mat3(1, 0, 0, 0, c, d, 0, -d, c);
}

// O que se vê através do vidro: manchas de cor grandes e desfocadas
vec3 fundo(vec2 q) {
    q += .05 * vec2(sin(tempo * .31), cos(tempo * .27));
    float eixo = dot(q, normalize(vec2(.50, .86)));
    float faixa = smoothstep(-.7, .8, sin(eixo * 8.5 + tempo * .22));
    vec3 menta = mix(vec3(.24, .72, .62), vec3(.62, .93, .84), faixa);
    vec3 azul = mix(vec3(.09, .27, .84), vec3(.48, .71, 1.), faixa);
    vec3 agua = mix(vec3(.20, .60, .90), vec3(.62, .90, .98), faixa);
    float curva = q.x * 1.05 - .10 + .28 * q.y * q.y;
    vec3 c = mix(menta, azul, smoothstep(-.34, .30, curva));
    c = mix(c, agua, smoothstep(.10, -.62, q.y) * .80);
    return mix(c, vec3(.05, .11, .52), smoothstep(.30, .92, q.x - q.y * .12) * .62);
}

void main() {
    vec2 uv = (gl_FragCoord.xy * 2. - tela) / min(tela.x, tela.y);
    uv.y += .10;
    // Amassa e estica sem mudar o volume
    uv = vec2(uv.x / (1. + amasso), (uv.y + .56) / (1. - amasso) - .56);
    // Na piscadela ele tomba a cabeça, apoiado no pé do V
    float tomba = piscadela * .10, ct = cos(tomba), st = sin(tomba);
    uv = mat2(ct, st, -st, ct) * (uv + vec2(0., .56)) * (1. + .10 * piscadela) - vec2(0., .56);
    float pixel = 2. / min(tela.x, tela.y);
    // Fora do alcance do V não há o que calcular
    if (abs(uv.x) > 1.02 || abs(uv.y) > .98) { saida = vec4(0); return; }
    mat3 R = rotacao(giro);
    vec3 ro = vec3(0, 0, 6.) * R, rd = normalize(vec3(uv * 1.36, -6.)) * R;

    float t = 5.2, perto = 1e3; bool bateu = false;
    for (int i = 0; i < 90; i++) {
        float d = cena(ro + rd * t);
        perto = min(perto, d);
        if (d < .0015) { bateu = true; break; }
        t += d * .85;
        if (t > 6.8) break;
    }
    float cobre = bateu ? 1. : 1. - smoothstep(0., pixel * 1.6, perto);
    if (cobre <= 0.) { saida = vec4(0); return; }
    if (!bateu) { t = 5.2; for (int i = 0; i < 32; i++) t += max(cena(ro + rd * t) - .012, 0.) * .85; }

    vec3 p = ro + rd * min(t, 7.), n = normal(p);
    // Fosco: grão fino, só o bastante para quebrar o reflexo
    vec2 q = p.xy + p.z * vec2(.83, .57);
    float fino = ruido(q * 230.) - .5;
    vec2 inclina = vec2(ruido(q * 130. + .4) - ruido(q * 130. - .4), ruido(q * 130. + 5.) - ruido(q * 130. + 4.2));
    vec3 liso = n * R;
    n = normalize(n + vec3(inclina * .07 * grao, 0.));
    vec3 v = n * R;

    // A borda curva desvia o que está atrás, como uma lente
    vec3 cor = fundo(p.xy - n.xy * .42);
    vec3 luz = normalize(vec3(-.45, .8, .75));
    float difusa = .5 + .5 * dot(v, luz);
    cor *= mix(.74, 1.06, difusa);
    // A borda clareia conforme o vidro vira de lado para quem olha
    float quina = 1. - clamp(dot(liso, -rd * R), 0., 1.);
    cor = mix(cor, cor * cor * 1.05, smoothstep(.02, .30, quina) * smoothstep(.75, .30, quina) * .40);
    cor += vec3(.55, .85, 1.) * pow(quina, 2.4) * mix(.55, .30, difusa);

    // Brilhos: um clarão largo e fosco e um reflexo mais definido na quina
    vec3 meio = normalize(luz + vec3(0, 0, 1));
    cor += pow(max(dot(v, meio), 0.), 9.) * .11;
    cor += pow(max(dot(liso, normalize(vec3(-.55, .95, .80))), 0.), 42.) * vec3(.95, 1., 1.) * .95;
    cor += pow(max(dot(liso, normalize(vec3(.75, -.70, .55))), 0.), 26.) * vec3(.55, .85, 1.) * .38;
    cor *= 1. + fino * .10 * grao;

    // Olhos
    float lado = p.x - olhar.x * .09 < 0. ? -1. : 1.;
    vec2 centro = vec2(lado * .215, -.20) + olhar * vec2(.09, .07);
    vec2 o = p.xy - centro;
    // Dormindo, só o olho da direita abre um pouco para espiar
    float fechado = piscar * (1. - (lado > 0. ? espiar : 0.) * .62);
    float abre = mix(1., .07, fechado);
    // O olho que fica aberto na piscadela cresce um pouco
    float vivo = lado < 0. ? piscadela * (1. - alegria) : 0.;
    vec2 raio = vec2(.092, .138 * abre) * (1. + .13 * vivo);
    float forma = (length(o / raio) - 1.) * min(raio.x, raio.y);
    // Alegre: o olho vira um arco. Na piscadela, só o da direita
    float feliz = max(alegria, lado > 0. ? piscadela : 0.);
    vec2 s = o + vec2(0, .03);
    float curva = .098 + .026 * piscadela;
    float arco = max(abs(length(s) - curva) - .030 - .005 * piscadela, -s.y - .012);
    forma = mix(forma, arco, feliz);
    // Na piscadela, a sobrancelha do olho aberto sobe bem arqueada
    if (piscadela > .01 && lado < 0.) {
        vec2 c = o - vec2(-.012, .085 + .075 * piscadela);
        float ponta = atan(c.x, c.y) * .15, sobe = abs(length(c) - .15) - .024 * piscadela * (1. - .45 * smoothstep(.04, .13, abs(ponta)));
        forma = min(forma, max(sobe, abs(ponta) - .125));
    }
    // Fazendo força: os olhos se fecham em > <
    vec2 m = vec2(o.x * lado + .075, abs(o.y)), h = vec2(.15, .088);
    float aperto = length(m - h * clamp(dot(m, h) / dot(h, h), 0., 1.)) - .027;
    forma = mix(forma, aperto, forca);
    // Irritado: a pálpebra desce torta e as sobrancelhas formam \ /
    vec2 z = vec2(o.x * lado, o.y);
    float corte = dot(z - vec2(0., .045), normalize(vec2(-.62, 1.)));
    vec2 sb = z - vec2(-.125, .015), se = vec2(.25, .155);
    float sobrancelha = length(sb - se * clamp(dot(sb, se) / dot(se, se), 0., 1.)) - .031;
    forma = mix(forma, min(max(forma, corte), sobrancelha), smoothstep(0., 1., raiva));
    float olho = (1. - smoothstep(-pixel, pixel * 1.3, forma)) * step(0., p.z);
    vec3 tinta = vec3(.025, .035, .12) + .10 * smoothstep(.10, -.16, o.y) * vec3(.2, .4, 1.);
    float brilho = 1. - smoothstep(.024, .036, length(o - vec2(-.030, .058 - raiva * .075)));
    tinta = mix(tinta, vec3(1), brilho * (1. - max(feliz, forca)) * (1. - smoothstep(.45, .9, fechado)));
    cor = mix(cor, tinta, olho);

    saida = vec4(clamp(cor, 0., 1.) * cobre, cobre);
}`;

const cursor = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener('pointermove', e => { cursor.x = e.clientX; cursor.y = e.clientY; }, { passive: true });

export function criarMascote(canvas, { grao = 1, atento = true, olhar = [0, 0] } = {}) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;

    const programa = gl.createProgram();
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
        const shader = gl.createShader(tipo);
        gl.shaderSource(shader, codigo);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(programa, shader);
    }
    gl.linkProgram(programa);
    gl.useProgram(programa);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(programa, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(programa, 'p'), 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['tela', 'olhar', 'giro', 'tempo', 'forca', 'raiva', 'piscar', 'alegria', 'piscadela', 'espiar', 'amasso', 'grao']
        .map(nome => [nome, gl.getUniformLocation(programa, nome)]));

    const atual = { x: 0, y: 0, piscar: 0, alegria: 0, forca: 0, raiva: 0, piscadela: 0, espiar: 0, amasso: 0, impulso: 0 };
    let humor = 'normal', proximaPiscada = 1.6, felizAte = 0, piscadelaAte = 0, espiarAte = 0, cliques = 0, ultimoClique = -9, bravoAte = 0, visivel = true, rodando = true, inicio = performance.now(), antes = inicio;

    function desenhar(agora) {
        const t = (agora - inicio) / 1000, passo = Math.min(.05, (agora - antes) / 1000);
        antes = agora;
        // Pequeno, é desenhado no dobro do tamanho para a borda sair lisa
        const lado = Math.round(canvas.clientWidth * (canvas.clientWidth < 320 ? 2 : Math.min(devicePixelRatio, 2)));
        if (canvas.width !== lado) canvas.width = canvas.height = lado;

        const r = canvas.getBoundingClientRect();
        let [x, y] = olhar;
        if (humor === 'pensando') { x = Math.sin(t * 1.6) * .8; y = .9; }
        else if (humor === 'forca') { x = 0; y = -.2; }
        else if (t < bravoAte) { x = 0; y = .12; }
        // Espiando da beirada: olha para dentro da página, de um lado ao outro
        else if (humor === 'espiando') { x = -.75 + Math.sin(t * 3.2) * .25; y = .1; }
        else if (humor === 'dormindo') {
            y = -.5;
            // Espiando, olha para um lado, depois para o outro
            if (t < espiarAte) { x = espiarAte - t > 1.2 ? -.7 : .7; y = -.15; }
        }
        else if (atento) {
            x = Math.max(-1, Math.min(1, (cursor.x - r.x - r.width / 2) / (innerWidth * .35)));
            y = Math.max(-1, Math.min(1, -(cursor.y - r.y - r.height / 2) / (innerHeight * .35)));
        }
        const ir = (chave, alvo, forca) => { atual[chave] += (alvo - atual[chave]) * (parado ? 1 : Math.min(1, passo * forca)); };
        ir('x', x, 7); ir('y', y, 7);

        if (t > proximaPiscada + .16) {
            proximaPiscada = t + 2 + Math.random() * 3.5;
            // De vez em quando, no lugar da próxima piscada vem uma piscadela
            if (humor === 'normal' && atento && Math.random() < .18) { atual.impulso += 1.2; piscadelaAte = t + 1.15; }
        }
        const piscando = humor === 'piscadela' || (humor !== 'dormindo' && t < piscadelaAte);
        const fecha = !piscando && t > bravoAte && t > proximaPiscada ? Math.sin((t - proximaPiscada) / .16 * Math.PI) : 0;
        atual.piscar = humor === 'dormindo' ? Math.min(1, atual.piscar + passo * 3) : fecha;
        ir('alegria', humor === 'alegre' || t < felizAte ? 1 : 0, 16);

        ir('forca', humor === 'forca' ? 1 : 0, 26);
        // Vai fechando a cara antes de perder a paciência
        const insistindo = t - ultimoClique < 1.2 ? Math.max(0, cliques - 12) / 13 * .55 : 0;
        ir('raiva', t < bravoAte ? 1 : insistindo, t < bravoAte ? 18 : 5);
        ir('piscadela', piscando ? 1 : 0, piscando ? 17 : 11);
        ir('espiar', humor === 'dormindo' && t < espiarAte ? 1 : 0, 7);

        // Mola do amasso
        atual.impulso += (-atual.amasso * 260 - atual.impulso * 9) * passo;
        atual.amasso += atual.impulso * passo;
        const respira = Math.sin(t * (humor === 'dormindo' ? 1.2 : 1.9)) * .012;

        gl.viewport(0, 0, lado, lado);
        gl.uniform2f(u.tela, lado, lado);
        gl.uniform2f(u.olhar, atual.x, atual.y);
        const treme = parado || t > bravoAte ? 0 : Math.sin(t * 46) * .11 * Math.min(1, (bravoAte - t) * 1.6);
        gl.uniform2f(u.giro, atual.x * .34 + Math.sin(t * .7) * .05 + treme, -atual.y * .22 + Math.sin(t * .9) * .03);
        gl.uniform1f(u.tempo, t);
        gl.uniform1f(u.piscar, atual.piscar);
        gl.uniform1f(u.forca, atual.forca);
        gl.uniform1f(u.raiva, atual.raiva);
        gl.uniform1f(u.alegria, atual.alegria);
        gl.uniform1f(u.piscadela, atual.piscadela);
        gl.uniform1f(u.espiar, atual.espiar);
        gl.uniform1f(u.amasso, atual.amasso + respira);
        gl.uniform1f(u.grao, grao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        rodando = visivel && !parado;
        if (rodando) requestAnimationFrame(desenhar);
    }

    // Em um pulo longo, "saiu" e "voltou" chegam juntos: vale o último
    new IntersectionObserver(avisos => {
        visivel = avisos.at(-1).isIntersecting;
        if (visivel && !rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(desenhar); }
    }).observe(canvas);
    requestAnimationFrame(desenhar);

    const mascote = {
        humor(novo) { humor = novo; if (parado) requestAnimationFrame(desenhar); },
        piscadela() {
            const agora = (performance.now() - inicio) / 1000;
            if (humor === 'dormindo') { espiarAte = agora + 2.4; return; }
            atual.impulso += 1.5; piscadelaAte = agora + 1.15;
        },
        pousar(peso = 1) { atual.impulso += 1.7 * peso; },
        sair() { visivel = false; canvas.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
        cutucar() { atual.impulso += 2.6; felizAte = (performance.now() - inicio) / 1000 + 1.1; },
    };
    // Um clique alegra. Mais de 25 seguidos irritam, e ele só se acalma quando param
    canvas.addEventListener('click', () => {
        const t = (performance.now() - inicio) / 1000;
        cliques = t - ultimoClique < 1.2 ? cliques + 1 : 1;
        ultimoClique = t;
        if (cliques <= 12) return mascote.cutucar();
        felizAte = 0;
        atual.impulso += cliques > 25 ? 3.4 : 1.6;
        if (cliques > 25) bravoAte = t + 1.3;
        if (parado) requestAnimationFrame(desenhar);
    });
    return mascote;
}
