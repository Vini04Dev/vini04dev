import { meses } from './calendario.js';
import { CONTA, repositorios, resumo } from './numeros.js';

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
const ler = url => fetch(url).then(r => r.ok ? r.json() : Promise.reject(r.status));

// O GitHub Pages não tem servidor, e o GitHub não deixa outro site ler o calendário:
// ali os dias vêm de um serviço aberto, que os guarda por até uma hora
async function semServidor() {
    const [calendario, conta] = await Promise.all([
        ler('https://github-contributions-api.jogruber.de/v4/Vini04Dev?y=last'),
        ler(`${CONTA}/repos?per_page=100`).then(repositorios).catch(() => ({})),
    ]);
    const dias = calendario.contributions.map(d => ({ dia: d.date, nivel: d.level, vezes: d.count }));
    if (dias.length < 360) throw new Error('Calendário incompleto');
    return { ...resumo(dias), ...conta, dias, em: new Date() };
}
async function atualizar() {
    if (document.hidden) return;
    try {
        dados = await (location.hostname.endsWith('.github.io') ? semServidor() : ler('/api/github'));
        mostrar();
    } catch { /* sem resposta, fica a cópia com a data dela */ }
}
addEventListener('idioma', mostrar);
atualizar();
setInterval(atualizar, 600000);
