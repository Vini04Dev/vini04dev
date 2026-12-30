// O ano no GitHub em relevo: o calendário chega deitado, visto de cima, e as colunas crescem
// enquanto a câmera desce até a altura delas
import { calmo } from './calmo.js';
import { preparar } from './tela.js';
import { criarPrograma, ESTUDIO, girar, mover, placa, suave, vezes } from './malhas.js';

const VERTICE = `
layout(location = 0) in vec3 lugar;
layout(location = 1) in vec3 lado;
layout(location = 2) in vec3 dia; // coluna, linha e altura
uniform mat4 lente, vista;
uniform float sobe, colunas;
out vec3 mundo, normal;
out float altura, valor;
void main() {
    // A onda vai da esquerda para a direita
    float k = clamp(sobe * 1.9 - dia.x / colunas * .9, 0., 1.);
    k = k * k * (3. - 2. * k);
    altura = max(0., lugar.z) > 0. ? dia.z * k : 0.;
    valor = dia.z;
    mundo = vec3(dia.x - colunas * .5 + .5 + lugar.x, lugar.z + altura, dia.y - 3. + lugar.y);
    normal = lado.xzy;
    gl_Position = lente * vista * vec4(mundo, 1.);
}`;
const FRAGMENTO = ESTUDIO + `
in vec3 mundo, normal;
in float altura, valor;
uniform vec3 olho;
out vec4 saida;
void main() {
    vec3 n = normalize(normal), v = normalize(olho - mundo), r = reflect(-v, n);
    float raso = pow(1. - abs(dot(n, v)), 4.), cheio = smoothstep(0., 4.6, valor);
    // Quanto mais contribuições, mais prata; os dias vazios são o chão
    vec3 base = mix(mix(vec3(.010, .012, .016), vec3(.46, .52, .62), cheio), mix(vec3(.66, .69, .73), vec3(.045, .055, .08), cheio), claro);
    vec3 cor = base * (.34 + .66 * n.y + .25 * max(0., n.z)) + estudio(r, .34) * mix(mix(mix(.018, .30, cheio), mix(.16, .10, cheio), claro), 1., raso * .45);
    // Entre as colunas chega menos luz
    cor *= mix(mix(.35, .7, claro), 1., smoothstep(-.2, 1.7, mundo.y + step(valor, .01) * 1.1));
    cor += vec3(.80, .87, 1.) * cheio * smoothstep(valor - .5, valor, mundo.y) * .30 * (1. - claro);
    saida = vec4(pow(1. - exp(-cor * 1.35), vec3(1. / 2.2)), 1.);
}`;

const caixa = document.querySelector('.calendario'), canvas = document.createElement('canvas');
const gl = calmo ? null : canvas.getContext('webgl2', { alpha: true, antialias: true });
const temaClaro = () => document.documentElement.dataset.tema === 'claro' ? 1 : 0;

function comecar() {
    const { programa, u } = criarPrograma(gl, VERTICE, FRAGMENTO), bloco = placa(gl, .84, .84, .3, .15, .07, 4, 3);
    const etiqueta = document.createElement('span'), cursor = { x: 0, ax: 0 };
    let dias = [], colunas = 53, camera = null, claro = temaClaro(), subiu = 0, visivel = false, antes = 0;
    etiqueta.className = 'dia';
    canvas.className = 'relevo';
    caixa.append(canvas, etiqueta);
    caixa.classList.add('em-relevo');
    gl.useProgram(programa);
    gl.enable(gl.DEPTH_TEST);
    gl.bindVertexArray(bloco.vao);
    const lista = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lista);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);

    function ler() {
        // No celular cabem os últimos seis meses
        const todos = [...caixa.querySelectorAll('i')], semanas = Math.ceil(todos.length / 7);
        colunas = innerWidth <= 760 ? 26 : semanas;
        dias = todos.map((el, i) => {
            const [dia, vezes] = el.title.split(': ');
            return { dia, vezes: +vezes, x: Math.floor(i / 7) - (semanas - colunas), y: i % 7, alto: vezes > 0 ? .5 + Math.min(6, Math.sqrt(vezes) * 1.05) : 0 };
        }).filter(d => d.x >= 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, lista);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dias.flatMap(d => [d.x, d.y, d.alto])), gl.STATIC_DRAW);
    }
    function medir() {
        const r = canvas.getBoundingClientRect(), escala = Math.min(devicePixelRatio, 2, Math.sqrt(5e6 / (r.width * r.height)));
        canvas.width = Math.round(r.width * escala);
        canvas.height = Math.round(r.height * escala);
        gl.viewport(0, 0, canvas.width, canvas.height);
        ler();
    }
    function desenhar(agora) {
        const passou = Math.min(.05, (agora - antes) / 1000), r = canvas.getBoundingClientRect();
        antes = agora;
        const alvo = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * .5 + r.height * .5)));
        subiu += (alvo - subiu) * (1 - Math.exp(-passou * 8));
        cursor.ax += (cursor.x - cursor.ax) * (1 - Math.exp(-passou * 4));
        claro += (temaClaro() - claro) * (1 - Math.exp(-passou * 8));
        const k = suave(subiu, .1, 1), estreito = colunas < 40;
        // A largura do relevo acompanha a coluna de texto da página
        const vao = caixa.clientWidth / r.width, S = 2.6, longe = colunas * S / 2 / vao * (estreito ? .98 : 1.0);
        const desce = 78 - k * 50, vira = (1 - k) * -16 + 9 * k * (1 - subiu) + cursor.ax * 7;
        const a = S * r.width / r.height, perto = 1, fim = 400;
        const lente = new Float32Array([S, 0, 0, 0, 0, a, 0, 0, 0, 0, -(fim + perto) / (fim - perto), -1, 0, 0, -2 * fim * perto / (fim - perto), 0]);
        const giro = vezes(girar('x', desce), girar('y', vira)), vista = vezes(mover(0, estreito ? -1.5 : -1.2, -longe), giro);
        // Posição da câmera: o caminho de volta da vista
        const t = [0, estreito ? -1.5 : -1.2, -longe], olho = [0, 1, 2].map(c => -(giro[c * 4] * t[0] + giro[c * 4 + 1] * t[1] + giro[c * 4 + 2] * t[2]));
        camera = vezes(lente, vista);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(u.lente, false, lente);
        gl.uniformMatrix4fv(u.vista, false, vista);
        gl.uniform3fv(u.olho, olho);
        gl.uniform1f(u.sobe, suave(subiu, .25, 1));
        gl.uniform1f(u.colunas, colunas);
        gl.uniform1f(u.claro, claro);
        gl.uniform1f(u.luz, (subiu - .5) * .9 + cursor.ax * .35);
        gl.drawElementsInstanced(gl.TRIANGLES, bloco.quantos, gl.UNSIGNED_SHORT, 0, dias.length);
        if (visivel) requestAnimationFrame(desenhar);
    }
    // O dia mais perto do cursor diz a data e o número
    canvas.addEventListener('pointermove', e => {
        cursor.x = e.pointerType === 'mouse' ? e.clientX / innerWidth * 2 - 1 : 0;
        if (!camera) return;
        const r = canvas.getBoundingClientRect(), dentro = caixa.getBoundingClientRect();
        let melhor = null, menor = 24;
        for (const d of dias) {
            const p = [d.x - colunas / 2 + .5, d.alto * suave(subiu, .25, 1), d.y - 3, 1], q = l => p.reduce((s, v, c) => s + v * camera[c * 4 + l], 0), w = q(3);
            const x = r.x + (q(0) / w * .5 + .5) * r.width, y = r.y + (.5 - q(1) / w * .5) * r.height, perto = Math.hypot(x - e.clientX, y - e.clientY);
            if (perto < menor) { menor = perto; melhor = { d, x, y }; }
        }
        etiqueta.style.opacity = melhor ? 1 : 0;
        if (!melhor) return;
        const data = new Date(melhor.d.dia).toLocaleDateString(document.documentElement.lang, { day: 'numeric', month: 'long', timeZone: 'UTC' });
        etiqueta.textContent = `${melhor.d.vezes} ${caixa.dataset.contribuicoes} ${data}`;
        const x = Math.max(0, Math.min(dentro.width - etiqueta.offsetWidth, melhor.x - dentro.x - etiqueta.offsetWidth / 2));
        etiqueta.style.translate = `${x}px ${melhor.y - dentro.y - 52}px`;
    });
    canvas.addEventListener('pointerleave', () => { etiqueta.style.opacity = 0; });
    addEventListener('github', ler);
    new ResizeObserver(medir).observe(canvas);
    new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !visivel) { antes = performance.now(); requestAnimationFrame(desenhar); }
        visivel = e.isIntersecting;
    }).observe(canvas);
    preparar(() => { if (!visivel) desenhar(performance.now()); });
}
if (gl) comecar();
