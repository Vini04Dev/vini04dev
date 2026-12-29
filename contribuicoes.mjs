// Lê do GitHub o total do último ano, um nível para cada dia e os números públicos da conta
const CABECALHO = { headers: { 'User-Agent': 'vini04dev-site' } }, CONTA = 'https://api.github.com/users/Vini04Dev';
const ler = url => fetch(url, CABECALHO).then(r => r.ok ? r.json() : Promise.reject(r.status));

// Repositórios públicos e as linguagens mais presentes neles
async function repositorios() {
    const lista = (await ler(`${CONTA}/repos?per_page=100`)).filter(r => !r.fork), quantas = {};
    for (const { language: l } of lista) if (l) quantas[l] = (quantas[l] ?? 0) + 1;
    return { repositorios: lista.length, linguagens: Object.keys(quantas).sort((a, b) => quantas[b] - quantas[a]).slice(0, 3).join(', ') };
}
function sequencia(dias) {
    let maior = 0, atual = 0;
    for (const d of dias) maior = Math.max(maior, atual = d.vezes ? atual + 1 : 0);
    return maior;
}
export async function contribuicoes() {
    // Sem os repositórios, a página fica com os da cópia; sem o calendário, com a cópia inteira
    const [pagina, conta] = await Promise.all([
        fetch('https://github.com/users/Vini04Dev/contributions', CABECALHO).then(r => r.text()),
        repositorios().catch(() => ({})),
    ]);
    const quantos = new Map([...pagina.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>(\d+|No) contribution/g)].map(m => [m[1], +m[2] || 0]));
    const dias = [...pagina.matchAll(/<td[^>]*data-date[^>]*>/g)].map(([td]) => ({
        dia: td.match(/data-date="([^"]+)/)[1],
        nivel: +td.match(/data-level="(\d)/)[1],
        vezes: quantos.get(td.match(/ id="([^"]+)/)[1]) ?? 0,
    })).sort((a, b) => a.dia < b.dia ? -1 : 1);
    if (dias.length < 360) throw new Error('O GitHub mudou a página de contribuições');
    return { total: dias.reduce((soma, d) => soma + d.vezes, 0), ativos: dias.filter(d => d.vezes).length, sequencia: sequencia(dias), ...conta, dias };
}
