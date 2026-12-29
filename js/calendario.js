// Em qual coluna do calendário cada mês começa. Usado para gerar a página e para atualizar no navegador
export function meses(dias, idioma) {
    const nome = new Intl.DateTimeFormat(idioma, { month: 'short', timeZone: 'UTC' });
    return dias.map((d, i) => ({ d, coluna: Math.floor(i / 7) + 1 }))
        .filter(({ d, coluna }) => d.dia.endsWith('-01') && coluna < 52)
        .map(({ d, coluna }) => ({ mes: nome.format(new Date(d.dia)).replace('.', ''), coluna }));
}
