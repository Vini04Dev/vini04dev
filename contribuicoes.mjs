// Lê do GitHub o total do último ano, um nível para cada dia e os números públicos da conta
import { CONTA, repositorios, resumo } from './site/js/numeros.js';

const CABECALHO = { headers: { 'User-Agent': 'vini04dev-site' } };
const ler = url => fetch(url, CABECALHO).then(r => r.ok ? r.json() : Promise.reject(r.status));

export async function contribuicoes() {
    // Sem os repositórios, a página fica com os da cópia; sem o calendário, com a cópia inteira
    const [pagina, conta] = await Promise.all([
        fetch('https://github.com/users/Vini04Dev/contributions', CABECALHO).then(r => r.text()),
        ler(`${CONTA}/repos?per_page=100`).then(repositorios).catch(() => ({})),
    ]);
    const quantos = new Map([...pagina.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>(\d+|No) contribution/g)].map(m => [m[1], +m[2] || 0]));
    const dias = [...pagina.matchAll(/<td[^>]*data-date[^>]*>/g)].map(([td]) => ({
        dia: td.match(/data-date="([^"]+)/)[1],
        nivel: +td.match(/data-level="(\d)/)[1],
        vezes: quantos.get(td.match(/ id="([^"]+)/)[1]) ?? 0,
    })).sort((a, b) => a.dia < b.dia ? -1 : 1);
    if (dias.length < 360) throw new Error('O GitHub mudou a página de contribuições');
    return { ...resumo(dias), ...conta, dias };
}
