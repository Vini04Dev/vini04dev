import { meses } from './calendario.js';

// Troca a cópia da página pelos números de agora, vindos do GitHub, e repete a cada 10 minutos
const secao = document.querySelector('.github'), aviso = secao.querySelector('.atualizado');
const [linhaMeses, linhaDias] = secao.querySelectorAll('.calendario div');
let dados;
const criar = (tag, dados) => Object.assign(document.createElement(tag), dados);

// O número sobe até o total quando a seção aparece
const numero = secao.querySelector('strong');
let alvo = +numero.textContent, contou = matchMedia('(prefers-reduced-motion: reduce)').matches;
function contar(total) {
    alvo = total;
    if (contou) numero.textContent = total;
}
if (!contou) new IntersectionObserver((avisos, olho) => {
    if (!avisos.at(-1).isIntersecting) return;
    olho.disconnect();
    const inicio = performance.now();
    requestAnimationFrame(function subir(agora) {
        const k = Math.min(1, Math.max(0, agora - inicio) / 1500);
        numero.textContent = Math.round(alvo * (1 - (1 - k) ** 4));
        if (k < 1) requestAnimationFrame(subir); else contou = true;
    });
}, { threshold: .8 }).observe(numero);

function mostrar() {
    if (!dados) return;
    const { total, dias, em } = dados, idioma = document.documentElement.lang;
    contar(total);
    linhaDias.replaceChildren(...dias.map(d => criar('i', { className: 'n' + d.nivel, title: `${d.dia}: ${d.vezes}` })));
    linhaMeses.replaceChildren(...meses(dias, idioma).map(m => {
        const mes = criar('b', { textContent: m.mes });
        mes.style.gridColumn = m.coluna;
        return mes;
    }));
    aviso.textContent = `${aviso.dataset.vivo} ${new Date(em).toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' })}`;
    aviso.classList.add('vivo');
}
async function atualizar() {
    if (document.hidden) return;
    try {
        const resposta = await fetch('/api/github');
        if (!resposta.ok) return;
        dados = await resposta.json();
        mostrar();
    } catch { /* sem resposta, fica a cópia com a data dela */ }
}
addEventListener('idioma', mostrar);
atualizar();
setInterval(atualizar, 600000);
