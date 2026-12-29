// Atualiza a cópia que aparece enquanto o GitHub não responde: node atividade.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { contribuicoes } from './contribuicoes.mjs';

const COPIA = 'textos/github.json', dados = { ...JSON.parse(readFileSync(COPIA, 'utf8')), ...await contribuicoes() };
writeFileSync(COPIA, JSON.stringify(dados) + '\n');
console.log({ ...dados, dias: dados.dias.length });
