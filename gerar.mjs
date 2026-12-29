// Monta as páginas em inglês e português: modelo.html + textos/*.json -> publico/
// node gerar.mjs gera uma vez; com --servir, gera a cada visita em http://localhost:5095
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('.', import.meta.url)), publico = join(raiz, 'publico');

// {{chave}} vira o texto; {{#lista}}...{{/lista}} repete o trecho para cada item
function preencher(trecho, dados, lingua) {
    const ler = chave => {
        if (!(chave in dados)) throw new Error(`Falta "${chave}" em textos/${lingua}.json`);
        return dados[chave];
    };
    return trecho
        .replace(/{{#(\w+)}}([\s\S]*?){{\/\1}}/g, (_, chave, miolo) => ler(chave)
            .map(item => preencher(miolo, typeof item === 'object' ? { ...dados, ...item } : { ...dados, item }, lingua)).join(''))
        .replace(/{{(\w+)}}/g, (_, chave) => ler(chave));
}

// Em qual coluna do calendário cada mês começa
function meses(dias, idioma) {
    const nome = new Intl.DateTimeFormat(idioma, { month: 'short', timeZone: 'UTC' });
    return dias.map((d, i) => ({ d, coluna: Math.floor(i / 7) + 1 }))
        .filter(({ d, coluna }) => d.dia.endsWith('-01') && coluna < 52)
        .map(({ d, coluna }) => ({ mes: nome.format(new Date(d.dia)).replace('.', ''), coluna }));
}

function gerar() {
    cpSync(join(raiz, 'site'), publico, { recursive: true });
    const modelo = readFileSync(join(raiz, 'modelo.html'), 'utf8');
    const github = JSON.parse(readFileSync(join(raiz, 'textos/github.json'), 'utf8'));
    for (const lingua of ['en', 'pt']) {
        const textos = JSON.parse(readFileSync(join(raiz, 'textos', lingua + '.json'), 'utf8'));
        // Link com url vazia ainda não tem botão: o site mostra "em breve" até ela ser preenchida
        textos.sites = textos.sites.map(s => {
            const links = s.links.filter(l => l.url);
            return { ...s, links, espera: links.length ? [] : [textos.embreve] };
        });
        const pagina = preencher(modelo, { ...textos, ...github, meses: meses(github.dias, textos.idioma) }, lingua);
        const pasta = join(publico, textos.caminho);
        mkdirSync(pasta, { recursive: true });
        writeFileSync(join(pasta, 'index.html'), pagina);
    }
}

gerar();
if (process.argv.includes('--servir')) {
    const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp' };
    createServer((pedido, resposta) => {
        let caminho = normalize(decodeURIComponent(new URL(pedido.url, 'http://local').pathname));
        if (/[\\/]$/.test(caminho)) {
            try { gerar(); } catch (erro) { return resposta.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(erro.message); }
            caminho = join(caminho, 'index.html');
        }
        const arquivo = join(publico, caminho);
        if (!arquivo.startsWith(publico) || !existsSync(arquivo) || !extname(arquivo)) return resposta.writeHead(404).end();
        resposta.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
        resposta.end(readFileSync(arquivo));
    }).listen(5095, '127.0.0.1', () => console.log('http://localhost:5095'));
}
