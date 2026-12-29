// Seda preta com luz prata nas bordas. A luz nasce no mascote e o tecido balança devagar.
const FRAGMENTO = `#version 300 es
precision highp float;
uniform vec2 tela, foco, cursor;
uniform float tempo, base, esticada, claro, abre;
// Quanto da tela já está coberto por tecido: o resto deixa ver o que vem atrás
float coberto;
out vec4 saida;
float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

// Distância até a borda de uma dobra; positivo é o lado de dentro do tecido
float dobra(vec2 p, float altura, float inclina, vec3 onda, vec3 fina) {
    float f = altura + inclina * p.x + onda.x * sin(p.x * onda.y + onda.z) + fina.x * sin(p.x * fina.y + fina.z);
    float d = inclina + onda.x * onda.y * cos(p.x * onda.y + onda.z) + fina.x * fina.y * cos(p.x * fina.y + fina.z);
    return (p.y - f) / sqrt(1. + d * d);
}
const vec3 PRATA = vec3(.76, .80, .89);

void cobrir(inout vec3 cor, inout vec3 perola, vec2 p, float d, float forca, float largura, float listras) {
    float pixel = 1. / tela.y, dentro = max(d, 0.), fora = step(d, 0.);
    // A luz do mascote cai com a distância; longe, só um fio frio
    vec2 longe = p - foco;
    // Para o lado do texto ela cai mais rápido
    float perto = exp(-longe.x * longe.x * (longe.x < 0. ? 4.2 : 1.9) - longe.y * longe.y * 1.9);
    float aceso = (.13 + 1.35 * perto) * forca;
    float quente = .8 + pow(.5 + .5 * sin(p.x * 3.3 + p.y * 5.2 + 1.2 + tempo * .25), 3.);
    vec3 luz = mix(vec3(.42, .50, .62), PRATA, perto);
    cor *= 1. - .6 * exp(min(d, 0.) / .10) * fora;
    cor += luz * aceso * quente * .16 * exp(min(d, 0.) / .035) * fora;
    float pano = .018 + .028 * exp(-dentro / .30) + .010 * sin(d * 26. + p.x * 2.);
    vec3 tecido = vec3(.92, .97, 1.1) * max(pano, .007);
    tecido += luz * aceso * quente * (exp(-dentro / (largura * .11)) * 1.5 + exp(-dentro / largura) * .42);
    // Listras finas, como costura, que acompanham a curva
    float passo = .030, linha = abs(fract(d / passo) - .5) * passo;
    float risco = (1. - smoothstep(.0008, .0008 + pixel * 1.4, linha)) * step(passo * .9, d) * exp(-dentro / .22);
    tecido += mix(vec3(.62, .68, .78), luz, .5) * risco * listras;
    float borda = smoothstep(-pixel, pixel, d);
    cor = mix(cor, tecido, borda);
    coberto = max(coberto, borda);
    // Tema claro: seda pérola, com sombra na dobra de trás e brilho branco na borda
    perola *= 1. - (.10 + .16 * perto) * exp(min(d, 0.) / .07) * fora;
    vec3 cetim = vec3(.865, .885, .915) + .012 * sin(d * 26. + p.x * 2.) - vec3(.055, .050, .040) * (1. - exp(-dentro / .28));
    cetim += (exp(-dentro / (largura * .16)) * .16 + exp(-dentro / largura) * .07) * (.45 + .55 * perto);
    cetim -= vec3(.17, .16, .14) * risco * listras * 2.2;
    perola = mix(perola, cetim, borda);
}
void main() {
    vec2 p = vec2(gl_FragCoord.x, tela.y - gl_FragCoord.y) / tela.y;
    p.x = (p.x - foco.x) * esticada + foco.x;
    vec2 q = p - vec2(foco.x, 0.);
    float t = tempo;
    vec3 cor = vec3(.020, .022, .028), perola = vec3(.865, .885, .915);
    coberto = 1. - smoothstep(0., .3, abre);
    // De trás para a frente; as da frente respondem mais ao cursor e, ao abrir, caem primeiro
    #define QUEDA(fundo) (abre * abre * (.9 + fundo * 1.5) + abre * .16 * sin(q.x * (2. + fundo * 2.) + fundo * 7.))
    #define CAMADA(fundo) vec2(q.x + cursor.x * .05 * fundo, q.y + cursor.y * .025 * fundo - QUEDA(fundo))
    vec2 a = CAMADA(.2), b = CAMADA(.4), c = CAMADA(.6), d = CAMADA(.8);
    cobrir(cor, perola, p, dobra(a, .20, -.05, vec3(.13, 2.1, 3.9 + t * .05), vec3(.02, 5.0, t * .11)), .45, .12, 0.);
    cobrir(cor, perola, p, dobra(b, base - .52, -.16, vec3(.24, 1.9, 5.0 - t * .04), vec3(.02, 4.2, t * .09)), .60, .12, .34 * smoothstep(-.35, .12, q.x));
    cobrir(cor, perola, p, dobra(c, base - .20, .10, vec3(.22, 2.2, 1.5 + t * .045), vec3(.02, 5.1, -t * .08)), .90, .10, 0.);
    cobrir(cor, perola, p, dobra(d, base - .02, -.10, vec3(.13, 2.6, 2.3 - t * .05), vec3(.015, 4.4, t * .1)), .55, .09, .20 * (1. - smoothstep(-1.15, -.75, q.x)));
    // A da frente sustenta o mascote, então só balança de leve
    cobrir(cor, perola, p, dobra(q - vec2(0., QUEDA(1.)), base + .11, 0., vec3(.115, 1.9, -1.571 + sin(t * .16) * .10), vec3(.008, 4.1, t * .07)), .75, .10, 0.);
    cor = 1. - exp(-cor * 1.35);
    cor = pow(max(cor, 0.), vec3(.92));
    // Embaixo o tecido se desfaz na cor da página
    float fim = smoothstep(.76, 1., p.y);
    cor = mix(mix(cor, vec3(.0314, .0353, .0431), fim), mix(perola, vec3(.9255, .9373, .9529), fim), claro);
    cor += (acaso(gl_FragCoord.xy) - .5) / 160.;
    saida = vec4(cor, 1.) * coberto * (1. - fim * smoothstep(0., .25, abre));
}`;

const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
const toque = matchMedia('(hover: none) and (pointer: coarse)').matches;

export function criarSeda(canvas, mascote) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const programa = gl.createProgram();
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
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
    const posicao = gl.getAttribLocation(programa, 'p');
    gl.enableVertexAttribArray(posicao);
    gl.vertexAttribPointer(posicao, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['tela', 'foco', 'cursor', 'tempo', 'base', 'esticada', 'claro', 'abre'].map(n => [n, gl.getUniformLocation(programa, n)]));

    const alvo = { x: 0, y: 0 }, atual = { x: 0, y: 0 };
    const temaClaro = () => document.documentElement.dataset.tema === 'claro' ? 1 : 0;
    const topo = canvas.parentElement;
    let visivel = true, ultimo = 0, claro = temaClaro(), abre = 0;

    function medir() {
        const area = canvas.getBoundingClientRect(), v = mascote.getBoundingClientRect();
        // Limite de pixels para não pesar em tela grande nem no celular
        const limite = toque ? 1.3e6 : 5.2e6;
        const escala = Math.min(devicePixelRatio, 2, Math.sqrt(limite / (area.width * area.height)));
        canvas.width = area.width * escala;
        canvas.height = area.height * escala;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(u.tela, canvas.width, canvas.height);
        gl.uniform2f(u.foco, (v.x + v.width / 2 - area.x) / area.height, (v.y + v.height * .6 - area.y) / area.height);
        gl.uniform1f(u.base, (v.y + v.height * .845 - area.y) / area.height);
        gl.uniform1f(u.esticada, Math.max(1, 1.15 * area.height / area.width));
        ultimo = 0;
        if (parado) requestAnimationFrame(desenhar);
    }
    function desenhar(agora) {
        // O tecido é lento: 30 quadros por segundo bastam, menos quando ele está caindo
        const novo = Math.min(1, (parseFloat(topo.style.getPropertyValue('--q')) || 0) / .78), caindo = novo !== abre;
        if (caindo || (agora - ultimo > 30 && abre < 1)) {
            abre = novo;
            gl.uniform1f(u.abre, abre);
            ultimo = agora;
            atual.x += (alvo.x - atual.x) * .06;
            atual.y += (alvo.y - atual.y) * .06;
            claro = parado ? temaClaro() : claro + (temaClaro() - claro) * .14;
            gl.uniform1f(u.claro, claro);
            gl.uniform2f(u.cursor, atual.x, atual.y);
            gl.uniform1f(u.tempo, parado ? 0 : agora / 1000);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        if (visivel && !parado) requestAnimationFrame(desenhar);
    }
    if (!toque && !parado) addEventListener('pointermove', e => {
        alvo.x = e.clientX / innerWidth * 2 - 1;
        alvo.y = e.clientY / innerHeight * 2 - 1;
    }, { passive: true });
    if (parado) new MutationObserver(() => { ultimo = 0; requestAnimationFrame(desenhar); }).observe(document.documentElement, { attributeFilter: ['data-tema'] });
    new ResizeObserver(medir).observe(canvas);
    new IntersectionObserver(([e]) => {
        const volta = e.isIntersecting && !visivel;
        visivel = e.isIntersecting;
        if (volta) requestAnimationFrame(desenhar);
    }).observe(canvas);
    medir();
    if (!parado) requestAnimationFrame(desenhar);
}
