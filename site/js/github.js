import { meses } from './calendario.js';

// Troca a cópia da página pelos números de agora, vindos do GitHub, e repete a cada 10 minutos
const secao = document.querySelector('.github'), aviso = secao.querySelector('.atualizado');
const [linhaMeses, linhaDias] = secao.querySelectorAll('.calendario div'), idioma = document.documentElement.lang;
const criar = (tag, dados) => Object.assign(document.createElement(tag), dados);

async function atualizar() {
    if (document.hidden) return;
    try {
        const resposta = await fetch('/api/github');
        if (!resposta.ok) return;
        const { total, dias, em } = await resposta.json();
        secao.querySelector('strong').textContent = total;
        linhaDias.replaceChildren(...dias.map(d => criar('i', { className: 'n' + d.nivel, title: `${d.dia}: ${d.vezes}` })));
        linhaMeses.replaceChildren(...meses(dias, idioma).map(m => {
            const mes = criar('b', { textContent: m.mes });
            mes.style.gridColumn = m.coluna;
            return mes;
        }));
        aviso.textContent = `${aviso.dataset.vivo} ${new Date(em).toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' })}`;
        aviso.classList.add('vivo');
    } catch { /* sem resposta, fica a cópia com a data dela */ }
}
atualizar();
setInterval(atualizar, 600000);
