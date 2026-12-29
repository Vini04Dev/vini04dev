import { meses } from './calendario.js';

// Troca a cópia da página pelos números de agora, vindos do GitHub, e repete a cada 10 minutos
const secao = document.querySelector('.github'), aviso = secao.querySelector('.atualizado');
const [linhaMeses, linhaDias] = secao.querySelectorAll('.calendario div');
let dados;
const criar = (tag, dados) => Object.assign(document.createElement(tag), dados);

function mostrar() {
    if (!dados) return;
    const { total, dias, em } = dados, idioma = document.documentElement.lang;
    secao.querySelector('strong').textContent = total;
    for (const n of secao.querySelectorAll('[data-numero]')) n.textContent = dados[n.dataset.numero] ?? n.textContent;
    linhaDias.replaceChildren(...dias.map(d => criar('i', { className: 'n' + d.nivel, title: `${d.dia}: ${d.vezes}` })));
    linhaMeses.replaceChildren(...meses(dias, idioma).map(m => {
        const mes = criar('b', { textContent: m.mes });
        mes.style.gridColumn = m.coluna;
        return mes;
    }));
    aviso.textContent = `${aviso.dataset.vivo} ${new Date(em).toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' })}`;
    aviso.classList.add('vivo');
    dispatchEvent(new Event('github'));
}
async function atualizar() {
    if (document.hidden) return;
    try {
        const resposta = await fetch('/vini04dev/api/github');
        if (!resposta.ok) return;
        dados = await resposta.json();
        mostrar();
    } catch { /* sem resposta, fica a cópia com a data dela */ }
}
addEventListener('idioma', mostrar);
atualizar();
setInterval(atualizar, 600000);
