// Números da conta no GitHub, usados pelo site e pelo servidor
export const CONTA = 'https://api.github.com/users/Vini04Dev';

export function resumo(dias) {
    let maior = 0, atual = 0;
    for (const d of dias) maior = Math.max(maior, atual = d.vezes ? atual + 1 : 0);
    return { total: dias.reduce((soma, d) => soma + d.vezes, 0), ativos: dias.filter(d => d.vezes).length, sequencia: maior };
}
// Repositórios públicos e as linguagens mais presentes neles
export function repositorios(todos) {
    const lista = todos.filter(r => !r.fork), quantas = {};
    for (const { language: l } of lista) if (l) quantas[l] = (quantas[l] ?? 0) + 1;
    return { repositorios: lista.length, linguagens: Object.keys(quantas).sort((a, b) => quantas[b] - quantas[a]).slice(0, 3).join(', ') };
}
