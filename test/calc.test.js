const assert = require('assert');
const C = require('../calc.js');
let ok = 0;
const eq = (a, b, m) => { assert.strictEqual(Math.round(a * 100) / 100, b, m + ` (obtido ${a})`); ok++; };
const t = (c, m) => { assert.ok(c, m); ok++; };

// INSS 2026: faixas 7,5/9/12/14, teto 8.475,55
eq(C.inss(1621), 121.58, 'INSS 1 salário mínimo');
eq(C.inss(3000), 248.6, 'INSS 3000');
eq(C.inss(8475.55), 988.09, 'INSS no teto');
eq(C.inss(20000), 988.09, 'INSS acima do teto');
// IRRF: exemplo oficial do portal Senior (Lei 15.270): bruto 5900, INSS 635,60 -> 345,92
const e = C.irrf(5900, { inss: 635.60 });
eq(e.impostoTabela, 538.98, 'imposto tabela'); eq(e.reducao, 193.06, 'redução'); eq(e.valor, 345.92, 'IRRF final');
eq(C.irrf(5000, { inss: C.inss(5000) }).valor, 0, 'até 5000 isento');
eq(C.irrf(2428.80, { inss: 0 }).valor, 0, 'faixa isenta');
eq(C.irrf(7350, { inss: C.inss(7350) }).reducao, 0, 'redução some em 7350');
t(C.irrf(8000, { inss: C.inss(8000) }).valor > 900, 'acima de 7350 sem redução');
t(C.irrf(3000, { inss: 0, dependentes: 0 }).usaSimplificado, 'simplificado quando melhor');
// 13º e salário
eq(C.salarioLiquido({ salario: 3000 }).liquido, 2751.4, 'líquido 3000');
eq(C.decimoTerceiro({ salario: 3000 }).resumo[0].v, 1500, '1ª parcela');
eq(C.decimoTerceiro({ salario: 3000, avos: 6 }).liquido, 1387.5, '13º 6/12 líquido');
// férias
eq(C.diasDeFerias(5), 30, 'faltas 5'); eq(C.diasDeFerias(6), 24, 'faltas 6'); eq(C.diasDeFerias(15), 18, 'faltas 15'); eq(C.diasDeFerias(24), 12, 'faltas 24'); eq(C.diasDeFerias(33), 0, 'faltas 33');
const f = C.ferias({ salario: 3000, abono: true });
eq(f.maxAbono, 10, 'abono 10 dias');
t(f.liquido > 3000 + 1000 - 400, 'férias com abono');
const f2 = C.ferias({ salario: 3000, abono: false });
eq(f2.passos.find((p) => p.t.startsWith('1/3')).v, 1000, '1/3 de férias');
// períodos
const p = C.periodosFerias('2024-03-10', '2026-11-29');
eq(p.length, 3, 'três períodos'); t(p[0].vencido && !p[1].vencido && p[1].completo && !p[2].completo, 'status dos períodos');
eq(p[1].concFim === '2027-03-09' ? 1 : 0, 1, 'fim do concessivo');
// início de férias
t(!C.validaInicioFerias('2026-12-18').ok, 'sexta antes de domingo'); // 20/12 é domingo
t(C.validaInicioFerias('2026-12-14').ok, 'segunda ok');
t(!C.validaInicioFerias('2026-12-23').ok, 'véspera de Natal 2 dias antes');
t(C.iso(C.pascoa(2026)) === '2026-04-05', 'páscoa 2026');
t(C.feriadosNacionais(2026).some(([d, n]) => d === '2026-04-03' && /Sexta/.test(n)), 'sexta santa 2026');
t(C.validaFracionamento([14, 5, 11]).ok && !C.validaFracionamento([10, 10, 10]).ok && !C.validaFracionamento([20, 4, 6]).ok && !C.validaFracionamento([10, 5, 5, 10]).ok, 'fracionamento');
// datas
eq(C.anosCompletos(C.D('2022-03-10'), C.D('2026-11-27')), 4, 'anos completos');
eq(C.avos13(C.D('2022-03-10'), C.D('2026-11-27')), 11, 'avos 13 (nov com 27 dias conta, dez não)');
eq(C.avos13(C.D('2026-10-20'), C.D('2026-12-31')), 2, 'admissão em 20/10: out tem 12 dias e não conta');
// rescisão
const r = C.rescisao({ admissao: '2022-03-10', demissao: '2026-11-27', salario: 3000, tipo: 'sem_justa', aviso: 'indenizado' });
eq(r.avisoDias, 42, 'aviso 30+3×4'); eq(r.avos13, 12, 'avos 13º com projeção do aviso');
const rj = C.rescisao({ admissao: '2022-03-10', demissao: '2026-11-27', salario: 3000, tipo: 'justa' });
t(!rj.passos.some((x) => /13º proporcional/.test(x.t)) && rj.resumo.length === 2 - 1 + 1, 'justa causa sem 13º');
const ra = C.rescisao({ admissao: '2022-03-10', demissao: '2026-11-27', salario: 3000, tipo: 'acordo', aviso: 'indenizado', saldoFGTS: 10000 });
t(ra.passos.some((x) => /20%/.test(x.t)), 'acordo: multa 20%');
const rp = C.rescisao({ admissao: '2022-03-10', demissao: '2026-11-27', salario: 3000, tipo: 'pedido', aviso: 'trabalhado' });
t(!rp.passos.some((x) => /Multa/.test(x.t)), 'pedido: sem multa');
// CLT x PJ
const x = C.cltXpj({ salario: 6000, beneficios: 0, faturamento: 9000 });
t(x.equal > 6000, 'PJ precisa faturar mais que o bruto CLT');
t(C.pjMEI(10000, {}) === null && C.pjMEI(5000, {}).das === 86.05, 'MEI limites e DAS');
eq(C.pjSimples(10000, { anexo: 'III' }).aliquotaEfetiva * 100, 6, 'Anexo III RBT12 120k: 6%');
// horas extras
const h = C.horasExtras({ salario: 2200, jornada: 220, he50: 10, diasUteis: 25, domingosFeriados: 5 });
eq(h.passos[1].v, 150, 'HE 50%: 10 h × 15');
eq(h.passos[4].v, 30, 'DSR: 150/25×5');
// aposentadoria
const a = C.aposentadoria({ aporte: 500, anos: 30, taxaReal: 0 });
eq(a.renda, 750, '0% real: 180000/240');
// seguro-desemprego 2026
eq(C.valorSeguro(2000), 1621, '80% de 2000 = 1600, sobe para o salário mínimo');
eq(C.valorSeguro(2222.17), 1777.74, 'fim da faixa 1');
eq(C.valorSeguro(3000), 2166.66, 'faixa 2: 1777,74 + 50% de 777,83');
eq(C.valorSeguro(3703.99), 2518.65, 'início do teto');
eq(C.valorSeguro(9000), 2518.65, 'teto');
const sd = C.seguroDesemprego({ salario1: 3000, vez: 0, mesesCarencia: 18, meses36: 30 });
t(sd.elegivel && sd.parcelas === 5, '1ª vez, 30 meses: 5 parcelas');
t(C.seguroDesemprego({ salario1: 3000, vez: 0, mesesCarencia: 11, meses36: 11 }).elegivel === false, '1ª vez com 11 meses: sem direito');
eq(C.seguroDesemprego({ salario1: 3000, vez: 2, mesesCarencia: 6, meses36: 8 }).parcelas, 3, '3ª vez, 6 a 11 meses: 3 parcelas');
t(!C.seguroDesemprego({ salario1: 3000, motivo: 'pedido', mesesCarencia: 18, meses36: 30 }).elegivel, 'pedido de demissão não tem direito');
// escalas
const e52 = C.analisaEscala({ ...C.MODELOS['5x2'], dataInicio: '2026-12-07' });
eq(e52.horasSemana, 44, '5x2 de 8h48 fecha 44 h'); eq(e52.erros, 0, '5x2 sem erro'); eq(e52.minDescanso, 14.2, 'descanso 5x2 (24 - 9h48)');
const e61 = C.analisaEscala({ ...C.MODELOS['6x1'], dataInicio: '2026-12-07' });
eq(e61.horasSemana, 44, '6x1 de 7h20 fecha 44 h'); eq(e61.maxSeq, 6, '6x1 sequência 6');
const e1236 = C.analisaEscala({ ...C.MODELOS['12x36'], dataInicio: '2026-12-07' });
eq(e1236.horasSemana, 42, '12x36 média 42 h'); eq(e1236.minDescanso, 35, '12x36 descansa 35 h'); t(e1236.is12x36 && e1236.erros === 0, '12x36 ok com acordo');
t(C.analisaEscala({ trab: 7, folga: 1, horas: 6, intervalo: 15, dataInicio: '2026-12-07' }).checks.some((c) => c.nivel === 'erro' && /seguidos/.test(c.t)), '7 dias seguidos é erro');
t(C.analisaEscala({ trab: 5, folga: 2, horas: 11, intervalo: 60, dataInicio: '2026-12-07' }).erros > 0, 'jornada de 11 h fora da 12x36 é erro');
t(C.analisaEscala({ trab: 5, folga: 2, horas: 8, intervalo: 30, dataInicio: '2026-12-07' }).checks.some((c) => c.nivel === 'erro' && /Intervalo/.test(c.t)), 'intervalo de 30 min em jornada de 8 h');
eq(C.analisaEscala({ trab: 5, folga: 2, horas: 8, intervalo: 60, inicio: '22:00', dataInicio: '2026-12-07' }).noturno, 7, 'noturno das 22h às 5h = 7 h');
t(C.analisaEscala({ ...C.MODELOS['6x2'], dataInicio: '2026-12-07' }).checks.some((c) => c.nivel === 'erro' && /domingos seguidos/.test(c.t)), 'comércio: 3 domingos seguidos');
// plano de equipe para sair da 6x1 (variações do mercado brasileiro)
{
  const H = (dias, h) => [0, 1, 2, 3, 4, 5, 6].map((i) => (dias.includes(i) ? h : 0));
  const neg = { loja: [H([0, 1, 2, 3, 4, 5], 10), 'comercio'], shopping: [H([0, 1, 2, 3, 4, 5, 6], 12), 'comercio'], restaurante: [H([0, 1, 2, 3, 4, 5, 6], 12), 'comercio'], mercado: [H([0, 1, 2, 3, 4, 5, 6], 14), 'comercio'], academia: [H([0, 1, 2, 3, 4, 5, 6], 16), 'comercio'], escritorio: [H([0, 1, 2, 3, 4], 9), 'outros'], portaria: [H([0, 1, 2, 3, 4, 5, 6], 24), 'outros'], clinica: [H([0, 1, 2, 3, 4, 5], 6), 'outros'] };
  let falhas = 0, total = 0;
  for (const [nome, [hd, setor]] of Object.entries(neg)) for (const destino of ['5x2', '12x36']) for (const postos of [1, 2, 3]) for (const atual of [0, 2, 4, 6, 10]) {
    const p = { destino, horasDia: hd, postos, setor, atual, absenteismo: 5, limite: 42 };
    const pl = C.planoEquipe(p), r = C.caminhosMigracao(p); total++;
    const cov = new Array(14).fill(0); pl.grade.slice(0, pl.minimo).forEach((g) => g.forEach((w, d) => { if (w) cov[d]++; }));
    let ok = pl.minimo > 0 && pl.comReserva >= pl.minimo && cov.every((c, d) => c >= pl.need[d]);
    for (const g of pl.grade) { let seq = 0, mx = 0; for (let i = 0; i < 28; i++) { if (g[i % 14]) { seq++; mx = Math.max(mx, seq); } else seq = 0; } if (mx > 6) ok = false; if (setor === 'comercio' && destino === '5x2' && pl.need7[6] > 0 && g[6] && g[13]) ok = false; if (destino === '5x2' && (g.slice(0, 7).filter(Boolean).length > 5 || g.slice(7).filter(Boolean).length > 5)) ok = false; }
    if (r.falta > 0 && (r.caminhos.length === 0 || r.caminhos[0].id !== 'contratar')) ok = false;
    if (r.falta === 0 && atual < pl.comReserva) ok = false;
    if (!ok) { falhas++; console.error('FALHA plano', nome, destino, postos, atual); }
  }
  eq(falhas, 0, `${total} cenários de equipe sem violação (cobertura, 6 dias seguidos, domingos, 5 dias por semana)`);
  eq(C.planoEquipe({ destino: '12x36', horasDia: neg.portaria[0], postos: 1, setor: 'outros' }).minimo, 4, 'portaria 24h em 12x36: 4 pessoas');
  eq(C.planoEquipe({ destino: '5x2', horasDia: neg.loja[0], postos: 1, setor: 'comercio' }).minimo, 3, 'loja seg-sáb 10h em 5x2: 3 pessoas');
  eq(C.planoEquipe({ destino: '5x2', horasDia: neg.escritorio[0], postos: 1, setor: 'outros' }).minimo, 2, 'escritório seg-sex 9h em 5x2 (2 turnos de 8h24): 2 pessoas');
  const cm = C.caminhosMigracao({ destino: '5x2', horasDia: neg.mercado[0], postos: 1, setor: 'comercio', atual: 3, absenteismo: 5, limite: 42 });
  t(cm.falta > 0 && cm.caminhos.length >= 1 && cm.caminhos.length <= 3, 'mercado com equipe curta: até 3 caminhos');
  for (const c of cm.caminhos) if (c.id !== 'contratar' && c.cabe) t(true, 'caminho viável');
}

// EC 141/2026: 42 h
eq(C.limiteSemanal('2026-12-15'), 44, 'limite 44 h até 15/12/2026'); eq(C.limiteSemanal('2026-12-16'), 42, 'limite 42 h em 16/12/2026'); eq(C.limiteSemanal('2027-12-16'), 40, 'limite 40 h em 16/12/2027');
eq(C.divisorHora(44), 220, 'divisor 220'); eq(C.divisorHora(42), 210, 'divisor 210'); eq(C.divisorHora(40), 200, 'divisor 200');
eq(C.horasPara('5x2', 42), 8.4, '5x2 a 42 h = 8h24'); eq(C.horasPara('6x1', 42), 7, '6x1 a 42 h = 7 h'); eq(C.horasPara('5x2', 40), 8, '5x2 a 40 h = 8 h');
const n52 = C.analisaEscala({ ...C.MODELOS['5x2'], horas: 8.4, limite: 42 });
eq(n52.horasSemana, 42, '5x2 de 8h24 fecha 42 h'); eq(n52.erros, 0, '5x2 de 8h24 sem erro em 42 h'); eq(n52.folgasSemana, 2, '5x2 tem 2 folgas por semana');
t(C.analisaEscala({ ...C.MODELOS['5x2'], limite: 42 }).erros > 0, '5x2 de 8h48 passa de 42 h');
const n61 = C.analisaEscala({ ...C.MODELOS['6x1'], horas: 7, limite: 42 });
t(n61.checks.some((c) => c.nivel === 'erro' && /folga por semana/.test(c.t)), '6x1 não cumpre 2 dias de descanso em 42 h');
t(C.analisaEscala({ ...C.MODELOS['6x1'], limite: 44 }).checks.some((c) => c.nivel === 'info' && /folga por semana/.test(c.t)), '6x1 só avisa antes de 16/12/2026');
t(C.analisaEscala({ ...C.MODELOS['5x2'], horas: 8.4, limite: 40 }).checks.some((c) => c.nivel === 'erro' && /Média/.test(c.t)), '8h24 em 5x2 passa de 40 h');
eq(C.analisaEscala({ ...C.MODELOS['12x36'], limite: 42 }).erros, 0, '12x36 ok em 42 h');
eq(C.dimensionaEquipe({ ...C.MODELOS['12x36'], diasFunc: 7, horasFuncDia: 24, postos: 1 }).minimo, 4, '12x36 24x7 com 1 posto: 4 pessoas');
eq(C.dimensionaEquipe({ ...C.MODELOS['5x2'], diasFunc: 5, horasFuncDia: 8, postos: 1 }).minimo, 1, '5x2 segunda a sexta, 1 posto: 1 pessoa');
eq(C.dimensionaEquipe({ ...C.MODELOS['5x2'], diasFunc: 6, horasFuncDia: 8, postos: 1 }).minimo, 2, '5x2 segunda a sábado precisa de 2');
eq(C.dimensionaEquipe({ ...C.MODELOS['12x36'], diasFunc: 7, horasFuncDia: 24, postos: 1, atual: 2, absenteismo: 0 }).contratar, 3, '12x36: 5 com férias, tem 2, contratar 3');
console.log(`OK: ${ok} verificações passaram`);
