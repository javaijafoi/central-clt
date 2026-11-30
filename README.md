# Central CLT

Calculadoras trabalhistas brasileiras no navegador, com tabelas de 2026 e o passo a passo de cada conta: salário líquido, férias (e regras), 13º, rescisão, seguro-desemprego, gerador de escalas em modo básico e avançado (5x2, 6x1, 12x36, com a nova jornada de 42 horas da EC 141/2026), horas extras, CLT x PJ e aposentadoria (Tesouro Renda+), mais guias de CIPA e INSS e um bloco "Você sabia?".

**No ar:** https://clt.javaijafoi.dev

- Cada calculadora tem a sua página estática indexável (`/ferias/`, `/rescisao/`...), gerada por `node tools/gerar-paginas.js` a partir do `index.html` (rode de novo ao mudar o `index.html`, o `calc.js` ou os textos do script). Também gera o `sitemap.xml`.
- HTML + JavaScript puro, sem build e sem backend. Nada é enviado nem gravado.
- `calc.js` é o motor (sem dependências, funciona no navegador e no Node). `node test/calc.test.js` roda os testes.
- Base: INSS (Portaria Interministerial MPS/MF nº 13/2026), IRRF mensal com a redução da Lei 15.270/2025, Simples Nacional (LC 123/2006) e CLT.
- Resultados são estimativas: o holerite da empresa é o que vale.

## 🌴 Mais do Peter

| Projeto | Site | Código |
| --- | --- | --- |
| Pico Multitool | https://multitool.javaijafoi.dev | https://github.com/javaijafoi/pico-tools |
| Rede (teste de internet) | https://rede.javaijafoi.dev | https://github.com/javaijafoi/rede |
| Arena de Arton | https://arena.javaijafoi.dev | https://github.com/javaijafoi/arena-de-arton |
| Pico Faunetes | https://faunetes.javaijafoi.dev | https://github.com/javaijafoi/faunetes |
| Portfólio | https://javaijafoi.dev | |
