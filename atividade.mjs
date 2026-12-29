// Atualiza a cópia que aparece enquanto o GitHub não responde: node atividade.mjs
import { writeFileSync } from 'node:fs';
import { contribuicoes } from './contribuicoes.mjs';

const { total, dias } = await contribuicoes();
writeFileSync('textos/github.json', JSON.stringify({ total, dias }) + '\n');
console.log(total, 'contribuições em', dias.length, 'dias');
