// Busca as contribuições públicas do GitHub e guarda em textos/github.json: node atividade.mjs
import { writeFileSync } from 'node:fs';

const pagina = await (await fetch('https://github.com/users/Vini04Dev/contributions')).text();
const quantos = new Map([...pagina.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>(\d+|No) contribution/g)].map(m => [m[1], +m[2] || 0]));
const dias = [...pagina.matchAll(/<td[^>]*data-date[^>]*>/g)].map(([td]) => ({
    dia: td.match(/data-date="([^"]+)/)[1],
    nivel: +td.match(/data-level="(\d)/)[1],
    vezes: quantos.get(td.match(/ id="([^"]+)/)[1]) ?? 0,
})).sort((a, b) => a.dia < b.dia ? -1 : 1);
if (dias.length < 360) throw new Error('O GitHub mudou a página de contribuições');

const total = dias.reduce((soma, d) => soma + d.vezes, 0);
writeFileSync('textos/github.json', JSON.stringify({ total, dias }) + '\n');
console.log(total, 'contribuições em', dias.length, 'dias');
