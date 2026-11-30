// Gera uma página estática e indexável por calculadora (/<slug>/index.html) a partir do index.html.
// Uso: node tools/gerar-paginas.js   (rode de novo quando mudar o index.html, o calc.js ou o texto abaixo)
const fs = require('fs'), path = require('path');
const C = require('../calc.js');
const root = path.join(__dirname, '..');
const SITE = 'https://clt.javaijafoi.dev';
const money = (v) => 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, '.');
const pct = (x) => (x * 100).toFixed(1).replace('.', ',') + '%';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const inssTb = () => '<table class="t"><tr><th>Salário de contribuição</th><th>Alíquota</th></tr>' + C.T.inssFaixas.map(([lim, al], i, a) => `<tr><td>${i === 0 ? 'até' : 'de ' + money(a[i - 1][0] + 0.01) + ' até'} ${money(lim)}</td><td>${pct(al)}</td></tr>`).join('') + '</table>';

const PAGES = [
  { slug: 'salario-liquido', tab: 'liquido', nome: 'Salário líquido', title: 'Calculadora de salário líquido 2026 (INSS e IRRF)',
    desc: 'Calcule o salário líquido de 2026 com INSS progressivo e IRRF, incluindo a isenção até R$ 5.000 (Lei 15.270/2025). Com o passo a passo, grátis.',
    lead: ['Informe o salário bruto, os dependentes e outros descontos e veja quanto cai na conta depois do INSS e do IRRF, com cada etapa da conta explicada.', 'O INSS é progressivo: cada alíquota só incide sobre a parte do salário que cai dentro da faixa, até o teto de contribuição de ' + money(C.T.inssTeto) + '. A tabela de 2026 vem da Portaria Interministerial MPS/MF nº 13/2026:'],
    extra: inssTb,
    faq: [['As tabelas são de qual ano?', 'INSS (Portaria Interministerial MPS/MF nº 13/2026, teto de R$ 8.475,55), IRRF mensal e a redução da Lei 15.270/2025, que zera o imposto até R$ 5.000 de renda mensal. Todos de 2026.'], ['As contas são exatas?', 'São estimativas feitas com as regras e tabelas vigentes, e mostram o passo a passo. O cálculo oficial é o da folha de pagamento da sua empresa.']] },
  { slug: 'ferias', tab: 'ferias', nome: 'Férias', title: 'Calculadora de férias 2026 com 1/3 e abono',
    desc: 'Calcule o valor líquido das férias com o terço constitucional, o abono pecuniário (vender dias) e os descontos de INSS e IRRF. Grátis, no navegador.',
    lead: ['Veja o valor líquido das suas férias com o terço constitucional e a opção de vender dias (abono pecuniário), com o passo a passo dos descontos de INSS e IRRF.', 'O abono pecuniário e o 1/3 sobre ele são isentos de INSS e IRRF. As férias devem ser pagas até 2 dias antes do início, com o acréscimo de 1/3.'],
    faq: [['Posso dividir as férias?', 'Sim, em até 3 períodos, desde que um tenha pelo menos 14 dias corridos e os outros pelo menos 5 dias cada.'], ['Quando posso tirar férias?', 'Depois de 12 meses de trabalho (período aquisitivo), a empresa tem os 12 meses seguintes (período concessivo) para conceder. Passou desse prazo, as férias devem ser pagas em dobro.']] },
  { slug: 'regras-de-ferias', tab: 'regras', nome: 'Regras de férias', title: 'Regras de férias na CLT: prazo, divisão e abono',
    desc: 'Descubra quando você pode tirar férias, se pode começar numa data e se a divisão em períodos vale (14 + 10 + 6). Prazos da CLT explicados, grátis.',
    lead: ['Confira o período aquisitivo e o concessivo a partir da data de admissão, se pode começar as férias numa data (não podem começar nos 2 dias que antecedem feriado ou dia de descanso semanal, art. 134, §3º da CLT) e se a divisão em períodos é válida.', 'Direito: 30 dias corridos depois de 12 meses de trabalho, reduzidos por faltas injustificadas (até 5 faltas: 30 dias; 6 a 14: 24; 15 a 23: 18; 24 a 32: 12; mais de 32: perde o direito).'],
    faq: [['Posso vender parte das férias?', 'Pode converter até 1/3 em dinheiro (abono pecuniário), pedindo até 15 dias antes do fim do período aquisitivo.'], ['Com quanto tempo de antecedência a empresa avisa a data?', 'Com pelo menos 30 dias de antecedência. Quem decide a data é a empresa, dentro do período concessivo.']] },
  { slug: 'decimo-terceiro', tab: 'decimo', nome: '13º salário', title: 'Calculadora de 13º salário 2026: 1ª e 2ª parcela',
    desc: 'Calcule o 13º salário de 2026 em duas parcelas, com os descontos de INSS e IRRF da segunda. Veja o passo a passo da conta. Grátis, no navegador.',
    lead: ['Calcule as duas parcelas do 13º e o que cada uma desconta. A primeira vem sem descontos, e a segunda leva INSS e IRRF.', 'O IRRF do 13º é calculado separado do salário do mês, e o INSS também, com seu próprio teto.'],
    faq: [['Quando o 13º é pago?', 'A primeira parcela, sem descontos, até 30 de novembro. A segunda, com INSS e IRRF, até 20 de dezembro.'], ['Quem ganha até R$ 5.000 paga IRRF no 13º?', 'Pela redução da Lei 15.270/2025, aplicada por analogia à regra mensal, não. Confirme com o RH da sua empresa.']] },
  { slug: 'rescisao', tab: 'rescisao', nome: 'Rescisão', title: 'Calculadora de rescisão CLT: o que entra em cada caso',
    desc: 'Simule a rescisão por demissão, pedido de demissão, acordo, justa causa ou fim do contrato de experiência e veja cada verba, com o passo a passo.',
    lead: ['Escolha o tipo de desligamento (demissão sem justa causa, pedido de demissão, acordo, justa causa ou fim da experiência) e veja o que entra em cada caso, verba por verba.', 'É uma estimativa: o valor oficial é o do termo de rescisão calculado pela empresa.'],
    faq: [['As contas são exatas?', 'São estimativas feitas com as regras e tabelas vigentes, e mostram o passo a passo. O cálculo oficial é o da folha de pagamento da sua empresa.'], ['Meus dados são enviados para algum servidor?', 'Não. Tudo é calculado no seu navegador e nada é gravado.']] },
  { slug: 'seguro-desemprego', tab: 'seguro', nome: 'Seguro-desemprego', title: 'Calculadora de seguro-desemprego 2026: valor e parcelas',
    desc: 'Calcule o valor e o número de parcelas do seguro-desemprego com a tabela de 2026 (teto de R$ 2.518,65). Passo a passo da conta, grátis, no navegador.',
    lead: ['Veja o valor de cada parcela e quantas parcelas você recebe, com a tabela de 2026. O valor nunca é menor que o salário mínimo (' + money(C.T.salarioMinimo) + ') nem maior que o teto (' + money(C.T.sdTeto) + ').'],
    faq: [['Qual é o teto do seguro-desemprego em 2026?', 'O teto de cada parcela é ' + money(C.T.sdTeto) + ', e o piso é o salário mínimo (' + money(C.T.salarioMinimo) + ').'], ['As contas são exatas?', 'São estimativas feitas com as regras e tabelas vigentes. O valor oficial é o do Ministério do Trabalho.']] },
  { slug: 'clt-x-pj', tab: 'cltpj', nome: 'CLT x PJ', title: 'CLT x PJ: quanto o PJ precisa faturar para valer o mesmo',
    desc: 'Compare CLT e PJ (MEI e Simples): quanto o PJ precisa faturar para equivaler ao CLT, contando 13º, férias, FGTS e benefícios. Grátis, no navegador.',
    lead: ['Descubra quanto o PJ precisa faturar para valer o mesmo que o CLT, contando 13º, férias, FGTS e benefícios, em MEI e Simples Nacional.', 'É uma comparação financeira: não valora estabilidade, seguro-desemprego, multa de 40% do FGTS, aviso prévio e plano de carreira, que só o CLT dá. O MEI só vale para atividades permitidas e faturamento até R$ 81 mil/ano.'],
    faq: [['O Simples Anexo III e V mudam a conta?', 'Sim. No Anexo III o pró-labore é fixado em 28% do faturamento (fator R); no Anexo V, em 1 salário mínimo. Lucro distribuído é isento de IR até R$ 50 mil/mês por sócio.']] },
  { slug: 'escalas', tab: 'escalas', nome: 'Gerador de escalas', title: 'Gerador de escalas 6x1, 5x2 e 12x36 com jornada de 42h',
    desc: 'Saindo da 6x1? Gere a escala 5x2 ou 12x36 com a nova jornada de 42 horas (EC 141/2026), confira a lei e dimensione a equipe. Grátis, no navegador.',
    lead: ['Diga o que você tem e o que quer e a escala sai pronta, com a checagem da lei e o dimensionamento da equipe para migrar da 6x1 para 5x2 ou 12x36.', 'A Emenda Constitucional nº 141/2026 reduz o limite semanal de 44 para 42 horas em 16/12/2026 e para 40 horas em 16/12/2027, sem redução de salário, com 2 dias de descanso por semana. Confirme as datas no Diário Oficial.'],
    faq: [['Quando a jornada de 42 horas começa a valer?', 'A EC 141/2026 reduz o limite semanal de 44 para 42 horas em 16/12/2026 e para 40 horas em 16/12/2027, sem redução de salário. Confirme as datas no Diário Oficial.']] },
  { slug: 'horas-extras', tab: 'extras', nome: 'Horas extras e DSR', title: 'Calculadora de horas extras, adicional noturno e DSR',
    desc: 'Calcule horas extras a 50% e 100%, adicional noturno e o DSR sobre elas, com o passo a passo da conta. Grátis e no navegador, sem cadastro.',
    lead: ['Informe salário e horas e veja o valor das extras a 50% e 100%, o adicional noturno e o DSR (descanso semanal remunerado) sobre elas, com a conta explicada.'],
    faq: [['As contas são exatas?', 'São estimativas feitas com as regras vigentes. O cálculo oficial é o da folha de pagamento da sua empresa.']] },
  { slug: 'aposentadoria', tab: 'aposentadoria', nome: 'Aposentadoria', title: 'Simulador de aposentadoria: INSS + Tesouro Renda+',
    desc: 'Simule um complemento à aposentadoria do INSS com o Tesouro Renda+ Aposentadoria Extra, em reais de hoje. Grátis, no navegador, sem recomendação.',
    lead: ['O INSS paga no máximo o teto (' + money(C.T.inssTeto) + ' em 2026), e a média das contribuições costuma render bem menos que o último salário. Quem é CLT pode complementar com um investimento próprio.', 'O simulador mostra o complemento em reais de hoje (já descontada a inflação) e antes do imposto de renda. Não é recomendação de investimento.'],
    faq: [['O Tesouro Renda+ substitui o INSS?', 'Não. Complementa o INSS e o FGTS, não substitui. Veja as condições atuais no site oficial do Tesouro Direto.']] },
  { slug: 'cipa-e-inss', tab: 'guias', nome: 'CIPA e INSS', title: 'CIPA e INSS: guia rápido e tabelas de 2026',
    desc: 'Guia rápido de CIPA (NR-5, estabilidade, eleição) e de INSS (tabela de 2026, aposentadoria por idade, auxílio, salário-maternidade). Grátis.',
    lead: ['Guia curto sobre a CIPA (NR-5), a comissão que cuida da prevenção de acidentes e assédio na empresa, e sobre o INSS: tabela progressiva de 2026, aposentadoria por idade, auxílio por incapacidade e salário-maternidade.', 'Tabela do INSS em 2026 (Portaria Interministerial MPS/MF nº 13/2026):'],
    extra: inssTb,
    faq: [['O membro da CIPA tem estabilidade?', 'O empregado eleito, titular ou suplente, não pode ser dispensado sem justa causa desde o registro da candidatura até 1 ano após o fim do mandato (art. 10, II, "a", do ADCT; Súmula 339 do TST). Os indicados pela empresa não têm essa garantia.']] },
];

let src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const ld = JSON.parse(src.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
const app = ld['@graph'].find((x) => x['@type'] === 'WebApplication');
const SR = '.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}';
if (!src.includes('.sr-only')) src = src.replace('<style>', '<style>\n' + SR);
const links = '<nav class="legal small" aria-label="Todas as calculadoras"><p><b>Calculadoras:</b> ' + PAGES.map((p) => `<a href="/${p.slug}/">${p.nome}</a>`).join(' · ') + '</p></nav>\n';
if (!src.includes('aria-label="Todas as calculadoras"')) src = src.replace('<div class="legal small">', links + '<div class="legal small">');
fs.writeFileSync(path.join(root, 'index.html'), src);

for (const p of PAGES) {
  let h = src.replace('<head>', '<head>\n<base href="/">');
  const url = `${SITE}/${p.slug}/`;
  const set = (re, v) => { if (!re.test(h)) throw new Error('sem ' + re); h = h.replace(re, v); };
  set(/<title>.*?<\/title>/, `<title>${esc(p.title)} | Central CLT</title>`);
  set(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(p.desc)}">`);
  set(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  set(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  set(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(p.title)}">`);
  set(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(p.desc)}">`);
  set(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(p.title)}">`);
  set(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(p.desc)}">`);
  set(/<h1>CENTRAL CLT\.P8.*?<\/h1>/, `<h1>CENTRAL CLT.P8<span class="sr-only"> · ${esc(p.title)}</span></h1>`);
  set(/<body>/, `<body data-t="${p.tab}">`);
  const graph = [
    Object.assign({}, app, { '@id': url + '#app', url, name: p.title, description: p.desc, featureList: undefined, isPartOf: { '@id': SITE + '/#app' } }),
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Central CLT', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: p.nome, item: url }] },
    { '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  set(/<script type="application\/ld\+json">.*?<\/script>/s, `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`);
  const block = `<section class="card guia seo" aria-labelledby="seo-h"><h2 id="seo-h">Sobre: ${esc(p.nome)}</h2>\n${p.lead.map((t) => `<p>${esc(t)}</p>`).join('\n')}\n${p.extra ? p.extra() : ''}\n<h3>Perguntas frequentes</h3>\n${p.faq.map(([q, a]) => `<p><b>${esc(q)}</b><br>${esc(a)}</p>`).join('\n')}\n<p class="small">Mais: ${PAGES.filter((x) => x !== p).map((x) => `<a href="/${x.slug}/">${x.nome}</a>`).join(' · ')}. <a href="/">Central CLT</a> é um projeto de <a href="https://javaijafoi.dev">Peter (javaijafoi.dev)</a>.</p></section>\n`;
  set(/<\/main>/, block + '</main>');
  fs.mkdirSync(path.join(root, p.slug), { recursive: true });
  fs.writeFileSync(path.join(root, p.slug, 'index.html'), h);
}
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [['', '1.0'], ...PAGES.map((p) => ['/' + p.slug + '/', '0.8'])].map(([u, pr]) => `<url><loc>${SITE}${u || '/'}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join('\n') + '\n</urlset>\n');
console.log(PAGES.length + ' páginas geradas');
