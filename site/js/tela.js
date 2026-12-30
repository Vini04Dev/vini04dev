// Tamanho da tela que não muda quando as barras do navegador somem na rolagem (medirAltura está no modelo.html)
export const tela = { largura: innerWidth, altura: medirAltura() };

// "tela" só avisa quando o tamanho muda de verdade: giro do aparelho ou janela redimensionada
addEventListener('resize', () => {
    const largura = innerWidth, altura = medirAltura();
    if (largura === tela.largura && altura === tela.altura) return;
    Object.assign(tela, { largura, altura });
    dispatchEvent(new Event('tela'));
});

// Faz uma lista de tarefas pesadas, uma por vez, com a página parada: cada cena 3D é montada pela placa de
// vídeo na primeira vez que aparece, e isso não pode acontecer no meio da rolagem
const fila = [];
let quieto = 0, ligado = false;
addEventListener('scroll', () => { quieto = performance.now(); }, { passive: true });
export function preparar(...tarefas) {
    fila.push(...tarefas);
    if (ligado) return;
    ligado = true;
    const vez = () => {
        if (performance.now() - quieto > 150) requestAnimationFrame(() => fila.shift()?.());
        if (fila.length) setTimeout(vez, 90); else ligado = false;
    };
    setTimeout(vez, 300);
}

// Grava uma variável de CSS só quando ela muda
export function por(el, nome, valor) {
    const v = valor.toFixed(4), gravado = el.gravado ??= {};
    if (gravado[nome] !== v) el.style.setProperty(nome, gravado[nome] = v);
}
