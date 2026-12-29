// O básico de 3D: matrizes por coluna, programas de WebGL e placas de cantos redondos
export const vezes = (a, b) => {
    const r = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++)
        r[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3];
    return r;
};
export const mover = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
export const esticar = (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
export const girar = (eixo, graus) => {
    const c = Math.cos(graus * Math.PI / 180), s = Math.sin(graus * Math.PI / 180);
    return new Float32Array(eixo === 'x' ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]
        : eixo === 'y' ? [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
};
export const suave = (x, de = 0, ate = 1) => { const k = Math.max(0, Math.min(1, (x - de) / (ate - de))); return k * k * (3 - 2 * k); };

export function criarPrograma(gl, vertice, fragmento) {
    const programa = gl.createProgram();
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, vertice], [gl.FRAGMENT_SHADER, fragmento]]) {
        const shader = gl.createShader(tipo);
        gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + codigo);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(programa, shader);
    }
    gl.linkProgram(programa);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(programa, gl.ACTIVE_UNIFORMS); i++) {
        const { name } = gl.getActiveUniform(programa, i);
        u[name] = gl.getUniformLocation(programa, name);
    }
    return { programa, u };
}

// Placa centrada na origem, com a quina arredondada nas duas direções. Cada vértice leva posição e normal
export function placa(gl, largura, altura, fundo, raio, quina, voltas = 10, passos = 4) {
    const contorno = [], pontos = [], indices = [], q = Math.min(quina, fundo / 2);
    for (let canto = 0; canto < 4; canto++) for (let i = 0; i <= voltas; i++) {
        const t = (canto + i / voltas) * Math.PI / 2, sx = canto === 0 || canto === 3 ? 1 : -1, sy = canto < 2 ? 1 : -1;
        contorno.push([sx * (largura / 2 - raio), sy * (altura / 2 - raio), Math.cos(t), Math.sin(t)]);
    }
    const aneis = [];
    for (const lado of [-1, 1]) for (let i = 0; i <= passos; i++) {
        const f = (lado < 0 ? i / passos - 1 : i / passos) * Math.PI / 2;
        aneis.push([raio - q + q * Math.cos(f), lado * (fundo / 2 - q) + q * Math.sin(f), Math.cos(f), Math.sin(f)]);
    }
    for (const [r, z, plano, frente] of aneis) for (const [x, y, nx, ny] of contorno) pontos.push(x + nx * r, y + ny * r, z, nx * plano, ny * plano, frente);
    const n = contorno.length;
    for (let a = 0; a < aneis.length - 1; a++) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, p = a * n;
        indices.push(p + i, p + j, p + n + i, p + j, p + n + j, p + n + i);
    }
    // Tampas da frente e de trás
    const ultima = (aneis.length - 1) * n;
    for (let i = 1; i < n - 1; i++) indices.push(0, i + 1, i, ultima, ultima + i, ultima + i + 1);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pontos), gl.STATIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, quantos: indices.length, medida: [largura, altura, fundo], raio };
}

// Luz de estúdio, a mesma em todas as cenas: um teto largo e duas faixas prateadas que andam com a rolagem
export const ESTUDIO = `
uniform float luz, claro;
const vec3 PRATA = vec3(.80, .87, 1.);
float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 estudio(vec3 d, float fosco) {
    float ceu = .05 + .12 * smoothstep(-.7, 1., d.y);
    float teto = smoothstep(.30 - fosco * .5, .78 + fosco * .3, d.y) * .85;
    float faixa = smoothstep(.17 + fosco * .7, .02, abs(d.x + .58 - luz)) * 1.5;
    float lado = smoothstep(.12 + fosco * .6, .01, abs(d.x - .72 - luz * .5)) * .9;
    vec3 cor = PRATA * (ceu + teto + (faixa + lado) * (1. - fosco * .55));
    return mix(cor, cor * .55 + vec3(.52, .54, .57), claro);
}`;
