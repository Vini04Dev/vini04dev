// Lê a página pública de contribuições do GitHub: total do último ano e um nível para cada dia
export async function contribuicoes() {
    const resposta = await fetch('https://github.com/users/Vini04Dev/contributions', { headers: { 'User-Agent': 'vini04dev-site' } });
    const pagina = await resposta.text();
    const quantos = new Map([...pagina.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>(\d+|No) contribution/g)].map(m => [m[1], +m[2] || 0]));
    const dias = [...pagina.matchAll(/<td[^>]*data-date[^>]*>/g)].map(([td]) => ({
        dia: td.match(/data-date="([^"]+)/)[1],
        nivel: +td.match(/data-level="(\d)/)[1],
        vezes: quantos.get(td.match(/ id="([^"]+)/)[1]) ?? 0,
    })).sort((a, b) => a.dia < b.dia ? -1 : 1);
    if (dias.length < 360) throw new Error('O GitHub mudou a página de contribuições');
    return { total: dias.reduce((soma, d) => soma + d.vezes, 0), dias };
}
