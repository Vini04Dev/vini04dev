// Fundo do banner: dobras de tecido escuro com luz nas bordas. Desenha uma vez só.
const FRAGMENTO = `#version 300 es
precision highp float;
uniform vec2 tela; uniform vec3 luzA, luzB; out vec4 saida;
float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

// Distância até a borda de uma dobra; positivo é o lado de dentro do tecido
float dobra(vec2 p, vec2 centro, float angulo, vec3 onda, vec3 fina) {
    p -= centro;
    float c = cos(angulo), s = sin(angulo);
    p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
    float f = onda.x * sin(p.x * onda.y + onda.z) + fina.x * sin(p.x * fina.y + fina.z);
    float inclina = onda.x * onda.y * cos(p.x * onda.y + onda.z) + fina.x * fina.y * cos(p.x * fina.y + fina.z);
    return (p.y - f) / sqrt(1. + inclina * inclina);
}
// Perto do mascote a luz varia entre duas cores; longe, quase apaga
vec3 corDaLuz(vec2 p) {
    float perto = smoothstep(1.7, 3.0, p.x);
    vec3 fria = mix(luzA, luzB, smoothstep(.25, .95, sin(p.x * 2.1 + p.y * 2.4) * .5 + .5) * .55);
    return mix(vec3(.42, .50, .62), fria, perto);
}
void cobrir(inout vec3 cor, vec2 p, float d, float forca, float largura, float listras) {
    float pixel = 1. / tela.y;
    cor *= 1. - .60 * exp(min(d, 0.) / .10) * step(d, 0.);
    // Pontos quentes: a luz não é igual ao longo da borda
    float quente = .80 + 1.0 * pow(.5 + .5 * sin(p.x * 3.3 + p.y * 5.2 + 1.2), 3.);
    float fundo = max(d, 0.);
    float luz = (exp(-fundo / (largura * .11)) * 1.5 + exp(-fundo / largura) * .42) * quente;
    // O brilho também vaza um pouco para fora da borda
    cor += corDaLuz(p) * forca * quente * .16 * exp(min(d, 0.) / .035) * step(d, 0.);
    float pano = .020 + .030 * exp(-fundo / .30) + .012 * sin(d * 26. + p.x * 2.);
    vec3 tecido = vec3(.92, .97, 1.1) * max(pano, .008) + corDaLuz(p) * luz * forca;
    // Listras finas que acompanham a curva da dobra e somem para dentro do tecido
    float passo = .030, linha = abs(fract(d / passo) - .5) * passo;
    float risco = (1. - smoothstep(.0010, .0010 + pixel * 1.4, linha)) * step(passo * .9, d) * exp(-fundo / .20);
    tecido += mix(vec3(.62, .68, .78), corDaLuz(p), .5) * risco * listras;
    cor = mix(cor, tecido, smoothstep(-pixel, pixel, d));
}
void main() {
    vec2 p = vec2(gl_FragCoord.x, tela.y - gl_FragCoord.y) / tela.y;
    float aceso = .10 + .16 * smoothstep(.9, .0, p.x) + 1.35 * smoothstep(2.1, 3.1, p.x);
    vec3 cor = vec3(.022, .024, .030);
    // De trás para a frente
    cobrir(cor, p, dobra(p, vec2(3.1, .05), -.35, vec3(.34, 1.7, .4), vec3(.03, 5., 1.)), aceso * .35, .13, 0.);
    cobrir(cor, p, dobra(p, vec2(2.6, .34), -.12, vec3(.30, 1.9, 2.6), vec3(.03, 4.2, 0.)), aceso * .55, .11, .42 * smoothstep(2.75, 3.25, p.x));
    cobrir(cor, p, dobra(p, vec2(2.9, .62), .16, vec3(.30, 2.2, 1.1), vec3(.02, 5.1, 2.)), aceso * .95, .10, 0.);
    cobrir(cor, p, dobra(p, vec2(2.7, .80), .05, vec3(.20, 2.0, 1.9), vec3(.02, 4.4, .5)), aceso * .50, .08, .26 * (1. - smoothstep(.75, 1.25, p.x)));
    cobrir(cor, p, dobra(p, vec2(2.2, 1.02), -.06, vec3(.17, 1.6, 3.4), vec3(.02, 3.8, 1.)), aceso * .70, .09, 0.);
    cor = 1. - exp(-cor * 1.35);
    cor += (acaso(gl_FragCoord.xy) - .5) / 160.;
    saida = vec4(pow(max(cor, 0.), vec3(.92)), 1.);
}`;

let gl, programa;
function preparar() {
    const canvas = Object.assign(document.createElement('canvas'), { width: 3168, height: 792 });
    gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true });
    programa = gl.createProgram();
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
        const shader = gl.createShader(tipo);
        gl.shaderSource(shader, codigo); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(programa, shader);
    }
    gl.linkProgram(programa); gl.useProgram(programa);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(programa, 'p');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(gl.getUniformLocation(programa, 'tela'), 3168, 792);
}

// luzA e luzB: vermelho, verde e azul de 0 a 1
export function desenharSeda(canvas, luzA, luzB) {
    if (!gl) preparar();
    gl.uniform3fv(gl.getUniformLocation(programa, 'luzA'), luzA);
    gl.uniform3fv(gl.getUniformLocation(programa, 'luzB'), luzB);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.width = 3168; canvas.height = 792;
    canvas.getContext('2d').drawImage(gl.canvas, 0, 0);
}
