// O corredor dos sistemas: cada projeto é um grupo de aparelhos de verdade, com espessura, reflexo no chão
// e camadas de vidro. A câmera anda de um até o outro conforme a rolagem
import { criarPrograma, ESTUDIO, esticar, girar, mover, placa, suave, vezes } from './malhas.js';

const LARGO = 3.2, CHAO = -1.36, PASSO = 13, DESVIO = 4.6;
// De onde vem cada projeto em relação ao anterior: da direita, de baixo, de cima
export const RUMOS = [[1, 0], [0, 1], [0, -1]];
const CORPO = 0, TELA = 1, VIDRO = 2, FIO = 3, POCA = 4;

const VERTICE = `
layout(location = 0) in vec3 lugar;
layout(location = 1) in vec3 lado;
uniform mat4 lente, vista, forma;
out vec3 mundo, normal, local;
void main() {
    vec4 m = forma * vec4(lugar, 1.);
    mundo = m.xyz; local = lugar; normal = mat3(forma) * lado;
    gl_Position = lente * vista * m;
}`;
const FRAGMENTO = ESTUDIO + `
in vec3 mundo, normal, local;
uniform sampler2D imagem;
uniform vec3 olho, medida;
uniform int tipo;
uniform float raio, espelho, forca, tempo, nevoa, chao;
out vec4 saida;
void main() {
    vec3 n = normalize(normal), v = normalize(olho - mundo), r = reflect(-v, n);
    float raso = pow(1. - abs(dot(n, v)), 4.), longe = distance(olho, mundo);
    vec2 uv = local.xy / medida.xy + .5;
    vec3 cor; float a = 1.;
    if (tipo == ${CORPO}) {
        cor = mix(vec3(.055, .060, .070), vec3(.30, .31, .33), claro) * (.5 + .5 * n.y) + estudio(r, .18) * mix(.34, 1., raso);
    } else if (tipo == ${TELA}) {
        vec2 q = abs(local.xy) - medida.xy * .5 + raio;
        float borda = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - raio;
        a = 1. - smoothstep(-fwidth(borda), 0., borda);
        // Longe do foco e no reflexo do chão, a imagem perde nitidez
        float turva = clamp((longe - 11.) * .32, 0., 4.) + espelho * 2.2;
        cor = pow(texture(imagem, vec2(uv.x, 1. - uv.y), turva).rgb, vec3(2.2));
        cor += estudio(r, .02) * mix(.035, .7, raso) * (1. - espelho);
    } else if (tipo == ${VIDRO}) {
        vec2 b = medida.xy * .5 - abs(local.xy);
        float beira = exp(-min(b.x, b.y) * 16.);
        float grao = acaso(floor(gl_FragCoord.xy)) - .5;
        vec3 leite = mix(vec3(.014, .017, .023), vec3(.72, .75, .80), claro);
        float brilho = smoothstep(.55, 0., abs(uv.x + uv.y * .35 - .42 - luz * .8));
        cor = leite * (.7 + .6 * uv.y) + PRATA * brilho * mix(.030, .16, claro) + estudio(r, .5) * mix(.012, .12, claro) + PRATA * beira * .34 + grao * mix(.004, .02, claro);
        a = mix(.72, .96, beira);
        vec4 letra = texture(imagem, vec2(uv.x, 1. - uv.y));
        cor = mix(cor, mix(vec3(3.), vec3(.010, .012, .016), claro), letra.a * step(0., local.z));
        a = max(a, letra.a) * forca;
    } else if (tipo == ${FIO}) {
        float pulso = pow(.5 + .5 * sin((local.z / medida.z) * 6.283 + tempo * 3.4), 6.);
        cor = mix(PRATA, vec3(.10, .13, .2), claro) * (.35 + 2.2 * pulso);
        a = (.35 + .65 * pulso) * forca;
    } else {
        // Luz do estúdio no chão e a sombra de contato
        float d = length(local.xy / medida.xy * 2.);
        float roda = pow(max(0., 1. - d), 2.);
        cor = mix(PRATA * .30, vec3(.05, .06, .09), claro);
        a = roda * mix(.55, .5, claro) * forca + (acaso(gl_FragCoord.xy) - .5) * .012 * step(.002, roda);
    }
    // O reflexo some conforme se afasta do chão; a distância apaga tudo no fundo da página
    if (espelho > 0.) a *= .34 * espelho * exp(-max(0., chao - mundo.y) * 1.25);
    if (tipo <= ${TELA}) a *= forca;
    a = max(a, 0.) * (1. - smoothstep(14., nevoa, longe));
    a *= smoothstep(.9, 2.4, longe);
    cor = pow(1. - exp(-cor * 1.25), vec3(1. / 2.2));
    if (tipo == ${TELA}) cor = mix(cor, pow(texture(imagem, vec2(uv.x, 1. - uv.y), clamp((longe - 11.) * .32, 0., 4.) + espelho * 2.2).rgb, vec3(1.)), .72);
    saida = vec4(cor * a, a);
}`;

// Onde cada tela descansa e de onde ela vem para se juntar às outras
function arrumar(img, celulares) {
    const { classList: c } = img, forma = img.naturalHeight / img.naturalWidth;
    const lugar = { x: 0, y: 0, z: 0, gira: 0, l: LARGO, de: [-1.4, .5, -3.2] };
    if (celulares) {
        lugar.l = .82; lugar.y = .1;
        lugar.de = [0, -.5, 3.4];
        if (c.contains('esq')) Object.assign(lugar, { x: -.76, y: 0, z: -.34, gira: 8, de: [-3.4, .7, 1.2] });
        if (c.contains('dir')) Object.assign(lugar, { x: .76, y: 0, z: -.34, gira: -8, de: [3.4, 1, -1.6] });
    } else if (c.contains('sobre')) Object.assign(lugar, { l: 1.92, x: .78, y: -.72, z: .55, de: [2.6, 1.2, 2.6] });
    else if (c.contains('celular')) Object.assign(lugar, { l: .72, x: 1.2, y: -.6, z: .6, de: [2.4, 1.6, 2.8] });
    lugar.a = lugar.l * forma;
    lugar.fino = lugar.l < 1;
    return lugar;
}

// Nome e tecnologia de cada camada, escritos no canto da placa
function escrever(item) {
    const c = document.createElement('canvas'), nome = item.querySelector('b').textContent;
    c.width = 1280; c.height = 800;
    const x = c.getContext('2d');
    x.textBaseline = 'alphabetic';
    x.font = '600 104px Figtree, sans-serif';
    x.letterSpacing = '-4px';
    x.fillText(nome, 62, 726);
    const fim = 62 + x.measureText(nome).width + 34;
    x.font = '500 58px Figtree, sans-serif';
    x.letterSpacing = '-1px';
    x.globalAlpha = .78;
    x.fillText(item.textContent.replace(nome, '').trim(), fim, 726, 1230 - fim);
    return c;
}

export function criarMundo(canvas, itens) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    const { programa, u } = criarPrograma(gl, VERTICE, FRAGMENTO), afiado = gl.getExtension('EXT_texture_filter_anisotropic');
    gl.useProgram(programa);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const vidro = placa(gl, LARGO, 2, .05, .16, .022), fio = placa(gl, .035, .035, .45, .017, .01, 3, 1), poca = placa(gl, 1, 1, .001, .01, .0005, 1, 1);
    const mundo = { pronto: false, claro: 0 }, grupos = itens.map(() => ({ telas: [], letras: [] }));
    const CHEIO = 6e6;
    let pixels = CHEIO;
    const caixa = { x: 0, y: 0, l: 1, L: 1, A: 1 };

    function textura(fonte) {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (afiado) gl.texParameterf(gl.TEXTURE_2D, afiado.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        return t;
    }
    function rotular() {
        itens.forEach((item, i) => {
            grupos[i].letras.forEach(t => gl.deleteTexture(t));
            grupos[i].letras = [...item.querySelectorAll('.camadas li')].map(li => textura(escrever(li)));
        });
    }
    async function carregar() {
        await document.fonts.load('600 20px Figtree').catch(() => {});
        rotular();
        await Promise.all(itens.map(async (item, i) => {
            const celulares = item.querySelector('.celulares') !== null;
            grupos[i].telas = await Promise.all([...item.querySelectorAll('.mostra img')].map(async img => {
                img.loading = 'eager';
                await img.decode();
                const t = arrumar(img, celulares), aro = t.fino ? .035 : .045, fundo = t.fino ? .085 : .06, raio = t.fino ? .13 : .085;
                t.fundo = fundo;
                t.corpo = placa(gl, t.l + aro * 2, t.a + aro * 2, fundo, raio + aro, .028, 12);
                t.vista = placa(gl, t.l, t.a, .002, raio, .0005, 12, 1);
                t.imagem = textura(img);
                return t;
            }));
        }));
        mundo.pronto = true;
        mundo.aoCarregar?.();
    }

    // Encaixa a cena no espaço que a página reserva: mesmo centro e mesma largura
    mundo.medir = (area, alvo) => {
        const escala = Math.min(devicePixelRatio, 2, Math.sqrt(pixels / (area.width * area.height)));
        canvas.width = Math.round(area.width * escala);
        canvas.height = Math.round(area.height * escala);
        gl.viewport(0, 0, canvas.width, canvas.height);
        Object.assign(caixa, { L: area.width, A: area.height, l: alvo.width, x: (alvo.x - area.x + alvo.width / 2) / area.width * 2 - 1, y: 1 - (alvo.y - area.y + alvo.height / 2) / area.height * 2 });
    };
    // Placa de vídeo fraca: menos pixels, o mesmo movimento
    mundo.aliviar = () => { pixels = Math.min(pixels, canvas.width * canvas.height) * .5; };
    mundo.restaurar = () => { pixels = CHEIO; };
    mundo.rotular = rotular;

    const usar = (malha, tipo, forma, extra = {}) => {
        gl.uniformMatrix4fv(u.forma, false, forma);
        gl.uniform1i(u.tipo, tipo);
        gl.uniform3fv(u.medida, malha.medida);
        gl.uniform1f(u.raio, malha.raio);
        gl.uniform1f(u.forca, extra.forca ?? 1);
        if (extra.imagem) gl.bindTexture(gl.TEXTURE_2D, extra.imagem);
        gl.bindVertexArray(malha.vao);
        gl.drawElements(gl.TRIANGLES, malha.quantos, gl.UNSIGNED_SHORT, 0);
    };

    // onde: -1 é longe, 0 é o primeiro projeto. abertos: quanto cada um está separado em camadas
    mundo.desenhar = ({ onde, aberto, frente, mx, my, tempo, claro }) => {
        const em = caixa.l / caixa.L > .6, C = em ? 7.4 : 8.6, S = 2 * C * caixa.l / (LARGO * caixa.L);
        const perto = .3, fim = 80, vao = em ? .41 : .5; // no celular as camadas ficam mais juntas, para não cobrir o texto
        const lente = new Float32Array([S, 0, 0, 0, 0, S * caixa.L / caixa.A, 0, 0, -caixa.x, -caixa.y, -(fim + perto) / (fim - perto), -1, 0, 0, -2 * fim * perto / (fim - perto), 0]);
        const queda = suave(-onde, 0, 1), i = Math.floor(Math.max(0, onde)), entre = suave(onde - i), anda = onde < 0 ? onde : i + entre;
        // Os projetos ficam um fora da vista do outro, qualquer que seja o formato da tela; do último a câmera segue em frente
        const largura = LARGO * caixa.L / caixa.l, altura = largura * caixa.A / caixa.L, lugares = [[0, 0, 0]], fundo = (C + 3) / C;
        for (const [dx, dy] of RUMOS.slice(0, grupos.length - 1)) {
            const [px, py, pz] = lugares.at(-1);
            lugares.push([px + dx * (largura / 2 * (1 - caixa.x) * fundo + 2.4), py - dy * (altura / 2 * (1 + dy * caixa.y) * fundo + 2.4), pz - 3]);
        }
        const ultimo = lugares.at(-1), daqui = lugares[i];
        const depois = lugares[i + 1] ?? [ultimo[0] + DESVIO, ultimo[1], ultimo[2] - PASSO], rumo = RUMOS[i] ?? [.4, 0];
        const [cx, cy, cz] = onde < 0 ? [0, 0, -onde * PASSO] : daqui.map((v, k) => v + (depois[k] - v) * entre);
        // No caminho a câmera recua um pouco e se inclina para o lado aonde vai
        const arco = onde < 0 ? 0 : Math.sin(entre * Math.PI), z = cz + C + arco * 1.4, x = cx + mx * .55, y = cy + queda * 4.2 + my * -.3;
        const vista = vezes(girar('z', arco * rumo[0] * -2.2), vezes(girar('x', queda * 13 + arco * rumo[1] * 9 + my * -1.2), vezes(girar('y', arco * rumo[0] * 11 + mx * 3.2), mover(-x, -y, -z))));
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        if (!mundo.pronto) return;
        gl.uniformMatrix4fv(u.lente, false, lente);
        gl.uniformMatrix4fv(u.vista, false, vista);
        gl.uniform3f(u.olho, x, y, z);
        gl.uniform1f(u.claro, claro);
        gl.uniform1f(u.tempo, tempo);
        gl.uniform1f(u.nevoa, em ? 21 : 27);
        gl.uniform1f(u.luz, Math.sin(anda * 2.1 + aberto * 1.3) * .34 + mx * .22);

        const ordem = grupos.map((_, j) => j).filter(j => j > anda - 1.02 && j < anda + (onde < 0 ? 2.1 : 1.02)).sort((a, b) => b - a);
        const poses = new Map(ordem.map(j => {
            const a = j === frente ? aberto : 0, junta = 1 - suave(1 - Math.max(0, j - anda) * 1.15, 0, 1);
            const boia = Math.sin(tempo * .8 + j) * .018 * (1 - a);
            const [px, py, pz] = lugares[j];
            // Visto muito de cima ou de baixo, o chão some
            const presente = onde < 0 || j === frente ? 1 - suave(entre, .8, 1) * (j < lugares.length - 1) : suave(entre, 0, .1);
            return [j, { a, junta, presente, chao: py + CHAO, rente: Math.max(0, 1 - Math.abs(cy - py) / 1.8), base: [[mover(px, py + boia + a * (em ? .34 : .1), pz), girar('x', -(3 + a * 51)), girar('y', -14 * (1 - a) - 10 * junta), girar('z', -1 + a * 30 - mx * a * 9), esticar(1 - a * (em ? .2 : .3))]].map(m => m.reduce(vezes))[0] }];
        }));
        const aparelhos = (j, espelhar) => {
            const { a, junta, base, presente: forca } = poses.get(j);
            grupos[j].telas.forEach((t, k) => {
                const solto = junta * junta, vai = c => t.de[c] * solto;
                const lugar = [base, mover(t.x + vai(0), t.y + vai(1), t.z * (1 - a * .4) + vai(2) + a * (1.02 + k * .05)), girar('y', solto * (t.l > 2 ? 14 : t.x >= 0 ? -38 : 38)), girar('z', t.gira + solto * 12 + Math.sin(tempo * .7 + k * 2) * .5 * (1 - a))].reduce(vezes);
                const m = espelhar ? vezes(espelhar, lugar) : lugar;
                usar(t.corpo, CORPO, m, { forca });
                usar(t.vista, TELA, vezes(m, mover(0, 0, t.fundo / 2 + .003)), { imagem: t.imagem, forca });
            });
        };
        // Primeiro o chão: a poça de luz e o reflexo. Depois os aparelhos, e por fim o vidro, de trás para a frente
        gl.disable(gl.DEPTH_TEST);
        for (const j of ordem) usar(poca, POCA, [mover(lugares[j][0], poses.get(j).chao, lugares[j][2]), girar('x', -90), esticar(11, 6.5, 1)].reduce(vezes), { forca: (1 - poses.get(j).a * .5) * poses.get(j).rente * poses.get(j).presente });
        gl.enable(gl.DEPTH_TEST);
        for (const j of ordem) {
            const { a, chao, rente } = poses.get(j);
            if (a >= .5 || rente < .01) continue;
            gl.uniform1f(u.chao, chao);
            gl.uniform1f(u.espelho, (em ? .4 : 1) * rente);
            aparelhos(j, vezes(mover(0, chao * 2, 0), esticar(1, -1, 1)));
        }
        gl.uniform1f(u.espelho, 0);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        for (const j of ordem) aparelhos(j);
        gl.depthMask(false);
        for (const j of ordem) {
            const { a, base } = poses.get(j);
            if (a < .01) continue;
            for (let k = 3; k >= 0; k--) {
                // Quase fechadas, as placas ficam atrás das telas
                const alto = a * (1.02 - (k + 1) * vao) - .5 * (1 - a), forca = suave(a, .05 + k * .1, .4 + k * .12);
                if (k < 3) for (const [fx, fy] of [[-1.1, .55], [.55, .1], [1.15, .62]]) usar(fio, FIO, [base, mover(fx, fy, alto - a * .25), esticar(1, 1, a * 2.04 * vao)].reduce(vezes), { forca });
                usar(vidro, VIDRO, vezes(base, mover(0, 0, alto)), { imagem: grupos[j].letras[k], forca });
            }
        }
        gl.depthMask(true);
    };
    carregar();
    return mundo;
}
