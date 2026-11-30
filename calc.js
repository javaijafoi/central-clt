/* Central CLT: motor de cálculo. Sem dependências. Valores de 2026. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CLT = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- Tabelas vigentes (2026) ---------- */
  const T = {
    ano: 2026,
    salarioMinimo: 1621.00,
    // Portaria Interministerial MPS/MF nº 13/2026
    inssFaixas: [[1621.00, 0.075], [2902.84, 0.09], [4354.27, 0.12], [8475.55, 0.14]],
    inssTeto: 8475.55,
    // Tabela progressiva mensal do IRRF (vigente desde mai/2025) + Lei 15.270/2025
    irrfFaixas: [
      [2428.80, 0, 0],
      [2826.65, 0.075, 182.16],
      [3751.05, 0.15, 394.16],
      [4664.68, 0.225, 675.49],
      [Infinity, 0.275, 908.73]
    ],
    irrfDependente: 189.59,
    irrfSimplificado: 607.20,
    reducaoIsentoAte: 5000.00,
    reducaoFim: 7350.00,
    reducaoA: 978.62,
    reducaoB: 0.133145,
    fgts: 0.08,
    anexoIII: [[180000, .06, 0], [360000, .112, 9360], [720000, .135, 17640], [1800000, .16, 35640], [3600000, .21, 125640], [4800000, .33, 648000]],
    anexoV: [[180000, .155, 0], [360000, .18, 4500], [720000, .195, 9900], [1800000, .205, 17100], [3600000, .23, 62100], [4800000, .305, 540000]],
    meiAnual: 81000,
    // Seguro-desemprego 2026 (reajuste INPC 3,90%, vigente desde 11/01/2026)
    sdFaixa1: 2222.17, sdFaixa2: 3703.99, sdBase2: 1777.74, sdTeto: 2518.65
  };

  const r2 = (x) => { const s = x < 0 ? -1 : 1; return s * Math.round(Math.abs(x) * 100 + 1e-6) / 100; };
  const n = (x) => (Number.isFinite(+x) ? +x : 0);

  /* ---------- Datas (sempre UTC, formato AAAA-MM-DD) ---------- */
  const D = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const iso = (d) => d.toISOString().slice(0, 10);
  const addDays = (d, k) => new Date(d.getTime() + k * 86400000);
  const dim = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); // m 0-11
  function addMonths(d, k) { // preserva o dia; se não existir, vai para o último dia do mês
    const y = d.getUTCFullYear(), m = d.getUTCMonth() + k, dd = d.getUTCDate();
    const yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
    return new Date(Date.UTC(yy, mm, Math.min(dd, dim(yy, mm))));
  }
  function addYears(d, k) { return addMonths(d, 12 * k); }
  function anosCompletos(ini, fim) {
    let a = fim.getUTCFullYear() - ini.getUTCFullYear();
    if (addYears(ini, a) > fim) a--;
    return Math.max(0, a);
  }
  // meses "cheios" entre duas datas (inclusive), com fração >= 15 dias contando como mês
  function mesesComFracao(ini, fim) {
    let m = 0, cur = ini;
    while (addMonths(ini, m + 1) <= addDays(fim, 1)) m++;
    cur = addMonths(ini, m);
    const resto = Math.round((addDays(fim, 1) - cur) / 86400000);
    if (resto >= 15) m++;
    return m;
  }
  // avos de 13º no ano: mês conta se trabalhou >= 15 dias nele
  function avos13(admissao, fim) {
    const ano = fim.getUTCFullYear();
    const ini = admissao > new Date(Date.UTC(ano, 0, 1)) ? admissao : new Date(Date.UTC(ano, 0, 1));
    if (ini > fim) return 0;
    let c = 0;
    for (let m = 0; m < 12; m++) {
      const a = new Date(Date.UTC(ano, m, 1)), b = new Date(Date.UTC(ano, m, dim(ano, m)));
      const i = ini > a ? ini : a, f = fim < b ? fim : b;
      if (f < i) continue;
      const dias = Math.round((f - i) / 86400000) + 1;
      if (dias >= 15) c++;
    }
    return c;
  }

  /* ---------- INSS e IRRF ---------- */
  function inss(base) {
    base = Math.min(Math.max(0, n(base)), T.inssTeto);
    let prev = 0, tot = 0;
    for (const [lim, al] of T.inssFaixas) {
      if (base > prev) tot += (Math.min(base, lim) - prev) * al;
      prev = lim;
    }
    return r2(tot);
  }
  function inssDetalhe(base) {
    const b = Math.min(Math.max(0, n(base)), T.inssTeto);
    let prev = 0; const out = [];
    for (const [lim, al] of T.inssFaixas) {
      if (b > prev) { const parte = Math.min(b, lim) - prev; out.push({ de: prev, ate: Math.min(b, lim), al, parte: r2(parte), valor: r2(parte * al) }); }
      prev = lim;
    }
    return out;
  }
  function impostoTabela(base) {
    for (const [lim, al, ded] of T.irrfFaixas) {
      if (base <= lim) return { imposto: Math.max(0, r2(base * al - ded)), al, ded };
    }
  }
  /* rend = rendimento tributável bruto; deduz INSS, dependentes, pensão ou o desconto simplificado (o que for melhor) */
  function irrf(rend, { inss: ps = 0, dependentes = 0, pensao = 0 } = {}) {
    rend = Math.max(0, n(rend));
    const legais = n(ps) + n(dependentes) * T.irrfDependente + n(pensao);
    const usaSimplificado = T.irrfSimplificado > legais;
    const ded = usaSimplificado ? T.irrfSimplificado : legais;
    const base = Math.max(0, r2(rend - ded));
    const t = impostoTabela(base);
    let reducao = 0;
    if (rend <= T.reducaoIsentoAte) reducao = t.imposto;
    else if (rend < T.reducaoFim) reducao = Math.min(t.imposto, Math.max(0, r2(T.reducaoA - T.reducaoB * rend)));
    const final = Math.max(0, r2(t.imposto - reducao));
    return { rend, deducao: r2(ded), usaSimplificado, base, aliquota: t.al, parcela: t.ded, impostoTabela: t.imposto, reducao: r2(reducao), valor: final };
  }

  /* ---------- Helpers de saída ---------- */
  const L = (t, v, nota) => ({ t, v, nota });

  function passosINSS(base) {
    const d = inssDetalhe(base), tot = inss(base);
    const p = d.map((x) => L(`INSS faixa ${(x.al * 100).toFixed(1).replace('.', ',')}%`, x.valor, `${money(x.parte)} × ${(x.al * 100).toFixed(1).replace('.', ',')}%`));
    if (n(base) > T.inssTeto) p.unshift(L('Base limitada ao teto do INSS', T.inssTeto, `salário ${money(base)} passa do teto`));
    return { passos: p, total: tot };
  }
  function passosIRRF(r) {
    const p = [];
    p.push(L(r.usaSimplificado ? 'Dedução: desconto simplificado' : 'Dedução: INSS + dependentes', r.deducao, r.usaSimplificado ? 'mais vantajoso que as deduções legais' : 'maior que o simplificado'));
    p.push(L('Base do IRRF', r.base, `${money(r.rend)} − ${money(r.deducao)}`));
    p.push(L('Imposto pela tabela', r.impostoTabela, r.aliquota ? `${money(r.base)} × ${(r.aliquota * 100).toFixed(1).replace('.', ',')}% − ${money(r.parcela)}` : 'faixa isenta'));
    if (r.reducao > 0) p.push(L('Redução da Lei 15.270/2025', -r.reducao, r.rend <= T.reducaoIsentoAte ? 'renda até R$ 5.000: zera o imposto' : `${money(T.reducaoA)} − 0,133145 × ${money(r.rend)}`));
    p.push(L('IRRF a pagar', r.valor));
    return p;
  }
  function money(x) { return 'R$ ' + ((Math.round(x * 100) / 100) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  /* ---------- Salário líquido ---------- */
  function salarioLiquido({ salario, dependentes = 0, vt = false, vtDescontoReal = 0, pensao = 0, outros = 0, mediaVar = 0 }) {
    const bruto = n(salario) + n(mediaVar);
    const i = passosINSS(bruto);
    const ir = irrf(bruto, { inss: i.total, dependentes, pensao });
    const vtd = vt ? Math.min(r2(n(salario) * 0.06), n(vtDescontoReal) > 0 ? n(vtDescontoReal) : Infinity) : 0;
    const liq = r2(bruto - i.total - ir.valor - vtd - n(pensao) - n(outros));
    const passos = [L('Salário bruto', bruto), ...i.passos, L('INSS total', -i.total), ...passosIRRF(ir)];
    if (vt) passos.push(L('Vale-transporte (até 6% do salário)', -vtd));
    if (n(pensao)) passos.push(L('Pensão alimentícia', -n(pensao)));
    if (n(outros)) passos.push(L('Outros descontos', -n(outros)));
    passos.push(L('Salário líquido', liq));
    return {
      resumo: [{ t: 'Salário líquido', v: liq, destaque: true }, { t: 'INSS', v: i.total }, { t: 'IRRF', v: ir.valor }, { t: 'FGTS depositado pela empresa (8%)', v: r2(bruto * T.fgts), nota: 'não sai do seu bolso' }],
      passos, avisos: [], liquido: liq, inss: i.total, irrf: ir.valor, bruto
    };
  }

  /* ---------- 13º salário ---------- */
  function decimoTerceiro({ salario, mediaVar = 0, avos = 12, dependentes = 0, pensao = 0 }) {
    avos = Math.min(12, Math.max(0, Math.round(n(avos))));
    const base = n(salario) + n(mediaVar);
    const total = r2(base * avos / 12);
    const primeira = r2(total / 2);
    const i = passosINSS(total);
    const ir = irrf(total, { inss: i.total, dependentes, pensao });
    const segunda = r2(total - primeira - i.total - ir.valor - n(pensao));
    return {
      resumo: [{ t: '1ª parcela (até 30/11, sem descontos)', v: primeira }, { t: '2ª parcela (até 20/12, líquida)', v: segunda }, { t: 'Total líquido do 13º', v: r2(primeira + segunda), destaque: true }],
      passos: [L('Remuneração base', base), L('13º bruto', total, `${money(base)} × ${avos}/12`), L('1ª parcela (50%)', primeira, 'paga sem INSS nem IRRF'), ...i.passos, L('INSS total', -i.total), ...passosIRRF(ir), L('2ª parcela líquida', segunda, `${money(total)} − ${money(primeira)} − INSS − IRRF`)],
      avisos: ['O IRRF do 13º é calculado separado do salário do mês, e o INSS também (com seu próprio teto).', 'Quem ganha até R$ 5.000 não paga IRRF no 13º, pela redução da Lei 15.270/2025 (aplicada aqui por analogia à regra mensal: confirme com o seu RH).'],
      liquido: r2(primeira + segunda), total
    };
  }

  /* ---------- Férias ---------- */
  function diasDeFerias(faltas) {
    faltas = Math.max(0, Math.floor(n(faltas)));
    if (faltas <= 5) return 30;
    if (faltas <= 14) return 24;
    if (faltas <= 23) return 18;
    if (faltas <= 32) return 12;
    return 0;
  }
  function ferias({ salario, mediaVar = 0, faltas = 0, abono = false, diasGozo, dependentes = 0, pensao = 0 }) {
    const direito = diasDeFerias(faltas);
    if (direito === 0) return { resumo: [{ t: 'Sem direito a férias neste período (mais de 32 faltas injustificadas)', v: 0 }], passos: [], avisos: ['Art. 130 da CLT: com mais de 32 faltas injustificadas no período aquisitivo o empregado perde o direito.'], liquido: 0 };
    const maxAbono = Math.floor(direito / 3);
    const diasAbono = abono ? maxAbono : 0;
    const gozo = diasGozo ? Math.min(Math.max(1, Math.floor(n(diasGozo))), direito - diasAbono) : direito - diasAbono;
    const base = n(salario) + n(mediaVar);
    const dia = base / 30;
    const vGozo = r2(dia * gozo), terco = r2(vGozo / 3);
    const vAbono = r2(dia * diasAbono), tercoAbono = r2(vAbono / 3);
    const trib = r2(vGozo + terco);
    const i = passosINSS(trib);
    const ir = irrf(trib, { inss: i.total, dependentes, pensao });
    const liq = r2(trib + vAbono + tercoAbono - i.total - ir.valor - n(pensao));
    const passos = [L('Remuneração base', base, 'salário + média de variáveis'), L('Valor do dia', r2(dia), `${money(base)} ÷ 30`), L(`Férias gozadas (${gozo} dias)`, vGozo), L('1/3 constitucional', terco, 'um terço sobre as férias gozadas')];
    if (diasAbono) passos.push(L(`Abono pecuniário (${diasAbono} dias vendidos)`, vAbono, 'isento de INSS e IRRF'), L('1/3 sobre o abono', tercoAbono, 'isento de INSS e IRRF'));
    passos.push(L('Base de INSS/IRRF', trib, 'férias gozadas + 1/3'), ...i.passos, L('INSS total', -i.total), ...passosIRRF(ir), L('Líquido das férias', liq));
    return {
      resumo: [{ t: 'Líquido das férias', v: liq, destaque: true }, { t: 'Bruto (com 1/3 e abono)', v: r2(trib + vAbono + tercoAbono) }, { t: 'Dias de direito', v: direito, fmt: 'dias' }, { t: 'Dias para descansar', v: gozo, fmt: 'dias' }],
      passos,
      avisos: ['Pagamento até 2 dias antes do início das férias (art. 145). Atraso gera pagamento em dobro (Súmula 450 do TST).', 'INSS e IRRF calculados só sobre as férias; o holerite real soma o salário do mês e pode mudar o resultado.'],
      liquido: liq, direito, maxAbono
    };
  }

  /* ---------- Regras de férias ---------- */
  function periodosFerias(admissao, hoje) {
    const a = D(admissao), h = D(hoje), out = [];
    for (let k = 0; k < 60; k++) {
      const ini = addYears(a, k), fim = addDays(addYears(a, k + 1), -1);
      if (ini > h) break;
      const concIni = addDays(fim, 1), concFim = addDays(addYears(concIni, 1), -1);
      const completo = fim < h;
      const limiteSemDobra = addDays(concFim, 0);
      let status;
      if (!completo) status = 'em curso (ainda adquirindo)';
      else if (concFim < h) status = 'concessivo vencido: se não gozou, a empresa deve pagar em dobro';
      else status = 'disponível para tirar';
      out.push({ n: k + 1, aquisIni: iso(ini), aquisFim: iso(fim), concIni: iso(concIni), concFim: iso(limiteSemDobra), status, completo, vencido: completo && concFim < h });
    }
    return out;
  }
  function pascoa(ano) {
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(Date.UTC(ano, mes - 1, dia));
  }
  function feriadosNacionais(ano) {
    const f = [['01-01', 'Confraternização Universal'], ['04-21', 'Tiradentes'], ['05-01', 'Dia do Trabalho'], ['09-07', 'Independência'], ['10-12', 'Nossa Sra. Aparecida'], ['11-02', 'Finados'], ['11-15', 'Proclamação da República'], ['11-20', 'Consciência Negra'], ['12-25', 'Natal']]
      .map(([md, nome]) => [`${ano}-${md}`, nome]);
    f.push([iso(addDays(pascoa(ano), -2)), 'Sexta-feira Santa']);
    return f;
  }
  function validaInicioFerias(inicioISO, { diaDSR = 0 } = {}) {
    const ini = D(inicioISO), motivos = [];
    const feriados = new Map([...feriadosNacionais(ini.getUTCFullYear()), ...feriadosNacionais(ini.getUTCFullYear() + 1)]);
    for (let k = 1; k <= 2; k++) {
      const d = addDays(ini, k);
      if (d.getUTCDay() === diaDSR) motivos.push(`${iso(d)} é dia de descanso semanal`);
      if (feriados.has(iso(d))) motivos.push(`${iso(d)} é feriado (${feriados.get(iso(d))})`);
    }
    if (feriados.has(iso(ini))) motivos.push(`${iso(ini)} é feriado (${feriados.get(iso(ini))}); em alguns casos aceitável, mas melhor evitar`);
    return { ok: motivos.length === 0, motivos };
  }
  function validaFracionamento(dias /* array */, total = 30) {
    const erros = [];
    const soma = dias.reduce((a, b) => a + b, 0);
    if (dias.length > 3) erros.push('No máximo 3 períodos.');
    if (soma !== total) erros.push(`Os períodos somam ${soma} dias, e o esperado é ${total}.`);
    if (dias.length > 1) {
      if (!dias.some((d) => d >= 14)) erros.push('Um dos períodos precisa ter pelo menos 14 dias corridos.');
      if (dias.some((d) => d < 5)) erros.push('Nenhum período pode ter menos de 5 dias corridos.');
    }
    return { ok: erros.length === 0, erros };
  }

  /* ---------- Rescisão ---------- */
  function rescisao({ admissao, demissao, salario, mediaVar = 0, tipo, aviso = 'indenizado', feriasVencidas = 0, saldoFGTS, dependentes = 0, pensao = 0 }) {
    const adm = D(admissao), dem = D(demissao);
    const base = n(salario) + n(mediaVar), dia = base / 30;
    const anos = anosCompletos(adm, dem);
    const avisoDias = Math.min(90, 30 + 3 * anos);
    const linhas = [], passos = [], avisos = [];
    const tipoNome = { sem_justa: 'Demissão sem justa causa', pedido: 'Pedido de demissão', justa: 'Justa causa', acordo: 'Acordo (art. 484-A)', experiencia: 'Fim do contrato de experiência' }[tipo];
    // data de projeção (aviso indenizado conta como tempo de serviço)
    let fimProj = dem, avisoValor = 0, avisoDesc = 0;
    const indeniza = aviso === 'indenizado';
    if (tipo === 'sem_justa' && indeniza) { avisoValor = r2(dia * avisoDias); fimProj = addDays(dem, avisoDias); }
    if (tipo === 'acordo' && indeniza) { avisoValor = r2(dia * avisoDias / 2); fimProj = addDays(dem, Math.floor(avisoDias / 2)); }
    if (tipo === 'pedido' && indeniza) { avisoDesc = r2(base); } // empregado não cumpriu: desconta 30 dias
    if (aviso === 'trabalhado') avisoDesc = 0;
    // saldo de salário
    const diasMes = dem.getUTCDate();
    const saldo = r2(dia * diasMes);
    passos.push(L('Tipo da rescisão', null, tipoNome), L('Remuneração base', base), L(`Saldo de salário (${diasMes} dias)`, saldo, `${money(base)} ÷ 30 × ${diasMes}`));
    let total = saldo;
    if (avisoValor) { passos.push(L(`Aviso prévio indenizado (${tipo === 'acordo' ? avisoDias / 2 : avisoDias} dias)`, avisoValor, `30 dias + 3 por ano completo (${anos} ${anos === 1 ? 'ano' : 'anos'})${tipo === 'acordo' ? ', pela metade no acordo' : ''}`)); total += avisoValor; }
    // 13º
    let decimo = 0, avosD = 0;
    if (tipo !== 'justa') {
      const fimAno = new Date(Date.UTC(dem.getUTCFullYear(), 11, 31));
      avosD = avos13(adm, fimProj > fimAno ? fimAno : fimProj);
      if (fimProj > fimAno) avosD += avos13(adm, fimProj); // aviso projetado que invade o ano seguinte
      decimo = r2(base * avosD / 12);
      passos.push(L(`13º proporcional (${avosD}/12)`, decimo, avisoValor ? 'inclui a projeção do aviso indenizado' : undefined));
      total += decimo;
    } else avisos.push('Na justa causa o empregado perde o 13º proporcional e as férias proporcionais.');
    // férias
    let feriasV = 0, feriasP = 0, mesesP = 0;
    const nv = Math.max(0, Math.floor(n(feriasVencidas)));
    if (nv > 0) {
      feriasV = r2(base * nv);
      passos.push(L(`Férias vencidas (${nv} ${nv === 1 ? 'período' : 'períodos'})`, feriasV, 'um salário por período')), passos.push(L('1/3 sobre férias vencidas', r2(feriasV / 3)));
      total += feriasV + r2(feriasV / 3);
    }
    if (tipo !== 'justa') {
      const anivUltimo = addYears(adm, anos + 0 - Math.max(0, 0));
      // início do período aquisitivo em curso: último aniversário, considerando férias vencidas já listadas
      mesesP = mesesComFracao(anivUltimo, fimProj);
      if (mesesP > 12) mesesP = 12;
      feriasP = r2(base * mesesP / 12);
      passos.push(L(`Férias proporcionais (${mesesP}/12)`, feriasP, 'meses desde o último aniversário de contrato'), L('1/3 sobre férias proporcionais', r2(feriasP / 3)));
      total += feriasP + r2(feriasP / 3);
    }
    if (avisoDesc) { passos.push(L('Desconto: aviso prévio não cumprido', -avisoDesc, 'pedido de demissão sem trabalhar o aviso')); total -= avisoDesc; }
    // descontos legais: INSS e IRRF no saldo e no 13º (separados). Férias e aviso indenizados não sofrem INSS/IRRF.
    const iSaldo = passosINSS(saldo);
    const irSaldo = irrf(saldo, { inss: iSaldo.total, dependentes, pensao });
    passos.push(L('INSS sobre saldo de salário', -iSaldo.total), L('IRRF sobre saldo de salário', -irSaldo.valor));
    let descontos = iSaldo.total + irSaldo.valor;
    if (decimo > 0) {
      const iD = passosINSS(decimo), irD = irrf(decimo, { inss: iD.total, dependentes, pensao });
      passos.push(L('INSS sobre 13º', -iD.total), L('IRRF sobre 13º (tributação separada)', -irD.valor));
      descontos += iD.total + irD.valor;
    }
    const liquido = r2(total - descontos);
    // FGTS
    const meses = Math.max(1, mesesComFracao(adm, dem));
    const estimado = r2(base * T.fgts * meses);
    const saldoUsado = saldoFGTS !== undefined && saldoFGTS !== '' && n(saldoFGTS) > 0 ? n(saldoFGTS) : estimado;
    const depRescisorio = r2(T.fgts * (saldo + decimo + avisoValor));
    let multa = 0, saque = 0;
    const baseFGTS = saldoUsado + depRescisorio;
    if (tipo === 'sem_justa') { multa = r2(baseFGTS * 0.4); saque = baseFGTS; }
    if (tipo === 'acordo') { multa = r2(baseFGTS * 0.2); saque = r2(baseFGTS * 0.8); }
    if (tipo === 'experiencia') { saque = baseFGTS; }
    if (multa || saque) {
      passos.push(L('Saldo FGTS considerado', saldoUsado, saldoFGTS ? 'informado por você' : 'estimativa: 8% × meses × remuneração (use o saldo do extrato)'), L('Depósito do FGTS sobre verbas rescisórias', depRescisorio, '8% de saldo + 13º + aviso indenizado'));
      if (multa) passos.push(L(`Multa do FGTS (${tipo === 'acordo' ? '20' : '40'}%)`, multa, `${money(baseFGTS)} × ${tipo === 'acordo' ? '20' : '40'}%`));
      if (saque) passos.push(L(tipo === 'acordo' ? 'Saque do FGTS (80%)' : 'Saque do FGTS', saque));
    }
    if (tipo === 'acordo') avisos.push('No acordo você NÃO tem direito ao seguro-desemprego, e o FGTS só libera 80% do saldo.');
    if (tipo === 'sem_justa' || tipo === 'experiencia') avisos.push('Você pode ter direito ao seguro-desemprego: calcule na aba Seguro-desemprego (prazo de 7 a 120 dias após a demissão).');
    if (tipo === 'sem_justa') avisos.push('A multa de 40% é paga pela empresa por fora do saldo e não entra no seu pagamento da rescisão.');
    avisos.push('A rescisão deve ser paga em até 10 dias corridos após o término do contrato (art. 477 §6º). Se você tem férias vencidas em dobro, horas extras ou outras verbas, o total muda.');
    const totalComFGTS = r2(liquido + (tipo === 'acordo' || tipo === 'sem_justa' || tipo === 'experiencia' ? saque : 0) + multa);
    return {
      resumo: [
        { t: 'Líquido da rescisão (a receber da empresa)', v: liquido, destaque: true },
        ...(multa ? [{ t: 'Multa do FGTS (paga pela empresa ao FGTS)', v: multa }] : []),
        ...(saque ? [{ t: 'Saque do FGTS', v: saque }] : []),
        { t: 'Total (rescisão + saque + multa)', v: totalComFGTS }
      ],
      passos, avisos, liquido, avisoDias, anos, avos13: avosD, mesesFerias: mesesP
    };
  }

  /* ---------- Horas extras ---------- */
  function horasExtras({ salario, jornada = 220, he50 = 0, he100 = 0, horasNoturnas = 0, diasUteis = 25, domingosFeriados = 5, dependentes = 0 }) {
    const hora = n(salario) / n(jornada);
    const v50 = r2(hora * 1.5 * n(he50)), v100 = r2(hora * 2 * n(he100));
    const adNot = r2(hora * 0.2 * n(horasNoturnas));
    const he = v50 + v100;
    const dsr = n(diasUteis) > 0 ? r2((he + adNot) / n(diasUteis) * n(domingosFeriados)) : 0;
    const bruto = r2(n(salario) + he + adNot + dsr);
    const s = salarioLiquido({ salario: bruto, dependentes });
    return {
      resumo: [{ t: 'Total de horas extras + DSR (bruto)', v: r2(he + adNot + dsr), destaque: true }, { t: 'Salário bruto do mês com extras', v: bruto }, { t: 'Líquido do mês', v: s.liquido }],
      passos: [L('Valor da hora normal', r2(hora), `${money(salario)} ÷ ${jornada} h`), L(`Horas extras 50% (${he50} h)`, v50, `${money(hora)} × 1,5`), L(`Horas extras 100% (${he100} h)`, v100, `${money(hora)} × 2`), L(`Adicional noturno 20% (${horasNoturnas} h)`, adNot, 'sobre as horas trabalhadas à noite (22h às 5h)'), L('DSR sobre extras', dsr, `(${money(he + adNot)} ÷ ${diasUteis} dias úteis) × ${domingosFeriados} domingos/feriados`), L('Bruto do mês', bruto), L('INSS', -s.inss), L('IRRF', -s.irrf), L('Líquido do mês', s.liquido)],
      avisos: ['Horas extras previstas em convenção coletiva podem pagar percentuais maiores que 50%.', 'A hora noturna é reduzida (52min30s); se a empresa não ajusta a jornada, o cálculo muda.'],
      liquido: s.liquido
    };
  }

  /* ---------- Seguro-desemprego ---------- */
  function valorSeguro(media) {
    media = n(media);
    let v;
    if (media <= T.sdFaixa1) v = media * 0.8;
    else if (media <= T.sdFaixa2) v = T.sdBase2 + (media - T.sdFaixa1) * 0.5;
    else v = T.sdTeto;
    return r2(Math.max(T.salarioMinimo, Math.min(v, T.sdTeto)));
  }
  function seguroDesemprego({ salario1, salario2, salario3, vez = 0, mesesCarencia = 0, meses36 = 0, motivo = 'sem_justa', demissao }) {
    const sal = [n(salario1), n(salario2) || n(salario1), n(salario3) || n(salario1)];
    const media = r2((sal[0] + sal[1] + sal[2]) / 3);
    const valor = valorSeguro(media);
    const vezN = Math.min(2, Math.max(0, Math.floor(n(vez))));
    const exigidos = [12, 9, 6][vezN], janela = [18, 12, 6][vezN];
    const motivos = [];
    if (motivo !== 'sem_justa') motivos.push(motivo === 'acordo' ? 'No acordo (art. 484-A) não há direito ao seguro-desemprego.' : 'Só quem é demitido sem justa causa (ou por rescisão indireta) tem direito. Pedido de demissão e justa causa não dão direito.');
    if (n(mesesCarencia) < exigidos) motivos.push(`Faltam meses de carteira: na ${['1ª', '2ª', '3ª ou mais'][vezN]} solicitação é preciso ter trabalhado ${exigidos} dos últimos ${janela} meses (você informou ${n(mesesCarencia)}).`);
    const m = Math.floor(n(meses36));
    let parcelas = m >= 24 ? 5 : m >= 12 ? 4 : m >= 6 && vezN >= 2 ? 3 : m >= 9 && vezN === 1 ? 3 : 0;
    if (!parcelas && !motivos.length) motivos.push('Pelo tempo de trabalho informado, não há parcelas para esta solicitação.');
    const elegivel = motivos.length === 0;
    const passos = [L('Média dos 3 últimos salários', media, `(${money(sal[0])} + ${money(sal[1])} + ${money(sal[2])}) ÷ 3`)];
    if (media <= T.sdFaixa1) passos.push(L('Faixa 1: 80% da média', r2(media * 0.8), `${money(media)} × 80%`));
    else if (media <= T.sdFaixa2) passos.push(L('Faixa 2: R$ 1.777,74 + 50% do que passa de R$ 2.222,17', r2(T.sdBase2 + (media - T.sdFaixa1) * 0.5), `${money(T.sdBase2)} + ${money(media - T.sdFaixa1)} × 50%`));
    else passos.push(L('Faixa 3: teto do benefício', T.sdTeto, `média acima de ${money(T.sdFaixa2)}`));
    passos.push(L('Valor de cada parcela', valor, `nunca menos que o salário mínimo (${money(T.salarioMinimo)}) nem mais que o teto (${money(T.sdTeto)})`));
    if (elegivel) passos.push(L(`Parcelas (${parcelas})`, r2(valor * parcelas), `${parcelas} × ${money(valor)}`));
    const avisos = [...motivos];
    if (demissao) { const d = D(demissao); avisos.push(`Prazo para pedir: de ${iso(addDays(d, 7)).split('-').reverse().join('/')} a ${iso(addDays(d, 120)).split('-').reverse().join('/')} (de 7 a 120 dias após a demissão), pelo app Carteira de Trabalho Digital, gov.br ou unidade do Sine.`); }
    avisos.push('Não pode ter renda própria suficiente para se manter nem outro benefício da Previdência (exceto auxílio-acidente e pensão por morte). As regras finais são conferidas pelo Ministério do Trabalho; o valor é estimado.');
    return {
      resumo: elegivel ? [{ t: 'Valor de cada parcela', v: valor, destaque: true }, { t: 'Número de parcelas', v: parcelas, fmt: 'parcelas' }, { t: 'Total estimado', v: r2(valor * parcelas) }] : [{ t: 'Pelos dados informados, sem direito', v: 0, destaque: true }, { t: 'Valor da parcela se tivesse direito', v: valor }],
      passos, avisos, valor, parcelas, elegivel, media
    };
  }

  /* ---------- Aposentadoria (Tesouro Renda+): simulação em reais de hoje, antes do IR ---------- */
  function aposentadoria({ aporte, anos, taxaReal = 6, rendaDesejada }) {
    const i = Math.pow(1 + n(taxaReal) / 100, 1 / 12) - 1, meses = Math.round(n(anos) * 12), N = 240;
    const fatorAcum = i === 0 ? meses : (Math.pow(1 + i, meses) - 1) / i;
    const fatorRenda = i === 0 ? 1 / N : i / (1 - Math.pow(1 + i, -N));
    const acumulado = r2(n(aporte) * fatorAcum);
    const renda = r2(acumulado * fatorRenda);
    const aporteNecessario = n(rendaDesejada) > 0 ? r2(n(rendaDesejada) / (fatorAcum * fatorRenda)) : 0;
    const investido = r2(n(aporte) * meses);
    return {
      resumo: [{ t: 'Renda mensal por 20 anos (240 meses)', v: renda, destaque: true }, { t: 'Acumulado ao começar a receber', v: acumulado }, { t: 'Total que você aportou', v: investido }, ...(aporteNecessario ? [{ t: `Aporte mensal para ter ${money(rendaDesejada)}/mês`, v: aporteNecessario }] : [])],
      passos: [L('Taxa real considerada', null, `${taxaReal}% ao ano acima da inflação (hipótese sua)`), L(`Acumulação (${meses} meses)`, acumulado, `${money(aporte)} por mês com juros compostos`), L('Renda mensal (240 parcelas)', renda, 'o saldo é pago em 240 meses, como no Tesouro Renda+')],
      avisos: ['Simulação em reais de hoje (já descontada a inflação), ANTES do imposto de renda (15% no longo prazo) e das taxas da B3. O rendimento real futuro é incerto e o título pode marcar a mercado se vendido antes do vencimento.', 'Não é recomendação de investimento.'],
      acumulado, renda, aporteNecessario
    };
  }

  /* ---------- CLT x PJ ---------- */
  function liquidoCLTAnual({ salario, beneficios = 0, dependentes = 0 }) {
    const sal = salarioLiquido({ salario, dependentes });
    const mensal12 = r2(sal.liquido * 12);
    const dec = decimoTerceiro({ salario, avos: 12, dependentes });
    // férias: o salário do mês continua sendo pago; o extra é o 1/3 líquido de IR/INSS
    const terco = r2(n(salario) / 3);
    const iT = inss(n(salario) + terco) - inss(n(salario));
    // aproximação conservadora: 1/3 sofre as mesmas alíquotas marginais do salário
    const irCom = irrf(n(salario) + terco, { inss: inss(n(salario) + terco), dependentes }).valor;
    const irSem = irrf(n(salario), { inss: inss(n(salario)), dependentes }).valor;
    const tercoLiq = r2(terco - iT - (irCom - irSem));
    const fgts = r2(T.fgts * (n(salario) * 13 + terco));
    const benef = r2(n(beneficios) * 12);
    return { mensal12, decimo: dec.liquido, tercoLiq, fgts, benef, total: r2(mensal12 + dec.liquido + tercoLiq + fgts + benef), liquidoMensal: sal.liquido, inss: sal.inss, irrf: sal.irrf };
  }
  function aliquotaEfetivaSimples(rbt12, tabela) {
    for (const [lim, al, ded] of tabela) if (rbt12 <= lim) return (rbt12 * al - ded) / rbt12;
    return null;
  }
  function pjSimples(fat, { anexo, contador = 0, dependentes = 0 }) {
    const rbt12 = fat * 12;
    if (rbt12 > 4800000) return null;
    const tab = anexo === 'III' ? T.anexoIII : T.anexoV;
    const ef = aliquotaEfetivaSimples(rbt12, tab);
    const das = r2(fat * ef);
    const prolabore = anexo === 'III' ? r2(Math.max(T.salarioMinimo, fat * 0.28)) : T.salarioMinimo;
    const plBase = Math.min(prolabore, fat);
    const inssPl = r2(Math.min(plBase, T.inssTeto) * 0.11);
    const irPl = irrf(plBase, { inss: inssPl, dependentes }).valor;
    const liquido = r2(fat - das - inssPl - irPl - contador);
    return { regime: `Simples Nacional, Anexo ${anexo}`, anexo, aliquotaEfetiva: ef, das, prolabore: plBase, inssPl, irPl, contador, liquido, fatorR: plBase / fat };
  }
  function pjMEI(fat, { contador = 0 }) {
    if (fat * 12 > T.meiAnual) return null;
    const das = r2(T.salarioMinimo * 0.05 + 5);
    return { regime: 'MEI (serviços)', das, prolabore: 0, inssPl: 0, irPl: 0, contador, liquido: r2(fat - das - contador), aliquotaEfetiva: das / fat };
  }
  function melhorPJ(fat, opts) {
    const c = [pjMEI(fat, opts), pjSimples(fat, { ...opts, anexo: 'III' }), pjSimples(fat, { ...opts, anexo: 'V' })].filter(Boolean);
    c.sort((a, b) => b.liquido - a.liquido);
    return { melhor: c[0], todas: c };
  }
  function cltXpj({ salario, beneficios = 0, dependentes = 0, faturamento, contador = 250, mesesSemFaturar = 1 }) {
    const clt = liquidoCLTAnual({ salario, beneficios, dependentes });
    const { melhor, todas } = melhorPJ(n(faturamento), { contador, dependentes });
    const fatores = 12 - n(mesesSemFaturar);
    const pjAnual = melhor ? r2(melhor.liquido * fatores) : 0;
    // faturamento necessário: busca binária
    let lo = 0, hi = Math.max(n(faturamento), n(salario)) * 4 + 1000, equal = null;
    for (let k = 0; k < 60; k++) {
      const mid = (lo + hi) / 2;
      const m = melhorPJ(mid, { contador, dependentes }).melhor;
      const v = m ? m.liquido * fatores : -Infinity;
      if (v < clt.total) lo = mid; else hi = mid;
      equal = hi;
    }
    const equiv = r2(clt.total / 12);
    const passos = [
      L('CLT: líquido mensal × 12', clt.mensal12, `${money(clt.liquidoMensal)} × 12`),
      L('CLT: 13º líquido', clt.decimo),
      L('CLT: 1/3 de férias (líquido aprox.)', clt.tercoLiq),
      L('CLT: FGTS depositado (8%)', clt.fgts, 'dinheiro seu, bloqueado até o saque'),
      ...(clt.benef ? [L('CLT: benefícios (VR/VA/saúde) × 12', clt.benef)] : []),
      L('CLT: total no ano', clt.total),
      L('CLT equivale a por mês', equiv, 'total ÷ 12')
    ];
    for (const m of todas) passos.push(L(`PJ ${m.regime}: líquido por mês`, m.liquido, `DAS ${money(m.das)}${m.inssPl ? ` · INSS pró-labore ${money(m.inssPl)}` : ''}${m.irPl ? ` · IRRF pró-labore ${money(m.irPl)}` : ''}${m.contador ? ` · contador ${money(m.contador)}` : ''}`));
    if (melhor) passos.push(L('PJ (melhor regime) no ano', pjAnual, `${money(melhor.liquido)} × ${fatores} meses faturando`));
    return {
      resumo: [
        { t: 'CLT equivale a (por mês)', v: equiv, destaque: true },
        { t: melhor ? `PJ líquido por mês (${melhor.regime})` : 'PJ indisponível neste faturamento', v: melhor ? melhor.liquido : 0 },
        { t: `Diferença anual (PJ − CLT)`, v: r2(pjAnual - clt.total) },
        { t: 'Faturamento PJ para igualar o CLT', v: r2(equal), nota: `${(equal / (n(salario) || 1)).toFixed(2).replace('.', ',')}× o salário bruto CLT` }
      ],
      passos,
      avisos: ['Comparação financeira, sem valorar estabilidade, seguro-desemprego, multa de 40% do FGTS, aviso prévio e plano de carreira, que só o CLT dá.', 'No Simples Anexo III o pró-labore é fixado em 28% do faturamento (fator R); no Anexo V, em 1 salário mínimo. Lucro distribuído é isento de IR até R$ 50 mil/mês por sócio.', 'O MEI só vale para atividades permitidas e faturamento até R$ 81 mil/ano; contribui só sobre 1 salário mínimo para o INSS.'],
      clt, pj: melhor, todas, equal: r2(equal), equiv
    };
  }


  /* ---------- Escalas de trabalho ---------- */
  const MODELOS = {
    '5x2': { nome: '5x2 (5 dias de trabalho, 2 de folga)', trab: 5, folga: 2, horas: 8.8, intervalo: 60, inicio: '08:00' },
    '6x1': { nome: '6x1 (6 dias de trabalho, 1 de folga)', trab: 6, folga: 1, horas: 7.3333, intervalo: 60, inicio: '08:00' },
    '6x2': { nome: '6x2 (6 dias de trabalho, 2 de folga)', trab: 6, folga: 2, horas: 8, intervalo: 60, inicio: '08:00' },
    '5x1': { nome: '5x1 (5 dias de trabalho, 1 de folga)', trab: 5, folga: 1, horas: 7.5, intervalo: 60, inicio: '08:00' },
    '4x2': { nome: '4x2 (4 dias de 6 horas, 2 de folga)', trab: 4, folga: 2, horas: 6, intervalo: 15, inicio: '08:00' },
    '12x36': { nome: '12x36 (12 horas de trabalho, 36 de descanso)', trab: 1, folga: 1, horas: 12, intervalo: 60, inicio: '07:00' }
  };
  /* EC 141/2026 (PEC 221/2019): 44 h até 15/12/2026, 42 h a partir de 16/12/2026, 40 h a partir de 16/12/2027 */
  const JORNADA = [['2000-01-01', 44], ['2026-12-16', 42], ['2027-12-16', 40]];
  const limiteSemanal = (data) => { const s = String(data || '').slice(0, 10); let l = 44; for (const [d, h] of JORNADA) if (s >= d) l = h; return l; };
  const divisorHora = (limite) => Math.round(n(limite) * 5);   // 44h→220, 42h→210, 40h→200
  /* Horas por dia que fecham o limite semanal em cada modelo (12x36 e 4x2 têm horas fixas) */
  function horasPara(chave, limite) {
    const m = MODELOS[chave]; if (!m) return 0;
    if (chave === '12x36' || chave === '4x2') return m.horas;
    return Math.round(limite * (m.trab + m.folga) / (7 * m.trab) * 60) / 60;
  }
  const money1 = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  const hm = (h) => { const m = Math.round(n(h) * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
  const hhmm = (min) => { min = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`; };
  function paraMin(t) { const [h, m] = String(t || '08:00').split(':').map(Number); return (h || 0) * 60 + (m || 0); }
  function diasEscala({ trab, folga, dataInicio, dias = 84, offset = 0 }) {
    const L = trab + folga, ini = D(dataInicio), out = [];
    for (let d = 0; d < dias; d++) {
      const dt = addDays(ini, d);
      out.push({ data: iso(dt), dow: dt.getUTCDay(), trabalha: ((d + offset) % L + L) % L < trab });
    }
    return out;
  }
  function analisaEscala({ trab, folga, horas, intervalo = 60, inicio = '08:00', setor = 'comercio', dataInicio = '2026-01-05', limite }) {
    limite = n(limite) || limiteSemanal(dataInicio);
    trab = Math.max(1, Math.round(n(trab))); folga = Math.max(0, Math.round(n(folga))); horas = n(horas); intervalo = n(intervalo);
    const L = trab + folga, is12x36 = trab === 1 && folga === 1;
    const dias = diasEscala({ trab, folga, dataInicio, dias: 84 });
    const span = horas + intervalo / 60;                 // da entrada à saída, em horas
    const iniMin = paraMin(inicio), fimMin = iniMin + span * 60;
    const horasSemana = horas * 7 * trab / L;
    const diasMes = r2(30.4375 * trab / L), folgasMes = r2(30.4375 * folga / L);
    // maior sequência de dias trabalhados e menor descanso entre jornadas
    let seq = 0, maxSeq = 0, ultimoTrab = null, minDescanso = Infinity, minFolgaGap = Infinity;
    dias.forEach((x, i) => {
      if (x.trabalha) {
        seq++; maxSeq = Math.max(maxSeq, seq);
        if (ultimoTrab !== null) { const gap = (i - ultimoTrab) * 24 - span; minDescanso = Math.min(minDescanso, gap); if (i - ultimoTrab > 1) minFolgaGap = Math.min(minFolgaGap, gap); }
        ultimoTrab = i;
      } else seq = 0;
    });
    if (!Number.isFinite(minDescanso)) minDescanso = 24 - span;
    // domingos
    const doms = dias.filter((x) => x.dow === 0), domTrab = doms.filter((x) => x.trabalha).length;
    let seqDom = 0, maxSeqDom = 0;
    doms.forEach((x) => { if (x.trabalha) { seqDom++; maxSeqDom = Math.max(maxSeqDom, seqDom); } else seqDom = 0; });
    // adicional noturno (22h às 5h)
    let noturnoMin = 0;
    for (const [a, b] of [[-120, 300], [1320, 1740], [2760, 3180]]) noturnoMin += Math.max(0, Math.min(fimMin, b) - Math.max(iniMin, a));
    const noturno = noturnoMin / 60;
    const C = [];
    const add = (nivel, t, nota, base) => C.push({ nivel, t, nota, base });
    // jornada diária
    const folgasSem = 7 * folga / L, novo = limite < 44;
    if (horas <= 8) add('ok', `Jornada de ${hm(horas)} por dia`, 'Dentro do limite de 8 horas.', 'CF art. 7º, XIII; CLT art. 58');
    else if (!is12x36 && trab === 5 && limite === 42 && horas <= 8.4 + 0.01) add('atencao', `Jornada de ${hm(horas)} por dia`, 'Passa de 8 horas, mas é a conta das 42 horas em 5 dias (8h24). Uma decisão do ministro Flávio Dino (STF, 12/11/2026) autoriza isso até 15/12/2027 sem pagar hora extra sobre os 24 minutos. Depois dessa data, a regra volta a ser 8 horas por dia.', 'EC 141/2026; liminar do STF (12/11/2026), ainda a ser confirmada pelo plenário');
    else if (horas <= 10 && !is12x36 && horasSemana <= limite + 0.01) add('atencao', `Jornada de ${hm(horas)} por dia`, `Passa de 8 horas por dia, mas a semana fecha em até ${limite} horas: vale como compensação (por exemplo, as horas do sábado distribuídas nos outros dias), com acordo individual escrito ou coletivo, sem pagar hora extra.`, 'CLT art. 59, §§ 2º a 6º; Súmula 85 do TST');
    else if (horas <= 10 && !is12x36) add('atencao', `Jornada de ${hm(horas)} por dia`, `Passa de 8 horas: o excedente (${hm(horas - 8)}) é hora extra, com no máximo 2 horas por dia e adicional de pelo menos 50%.`, 'CLT art. 59');
    else if (is12x36 && horas <= 12) add('atencao', `Jornada de ${hm(horas)}: só vale como 12x36`, 'Permitida por acordo individual escrito, convenção ou acordo coletivo. Sem esse documento a jornada é irregular.', 'CLT art. 59-A');
    else add('erro', `Jornada de ${hm(horas)} por dia`, is12x36 ? 'Passa de 12 horas, o máximo da escala 12x36.' : 'Passa de 10 horas por dia (8 normais + 2 extras). Só a escala 12x36 pode chegar a 12 horas.', 'CLT arts. 58, 59 e 59-A');
    // carga semanal
    if (horasSemana <= limite + 0.01) add('ok', `Média de ${hm(horasSemana)} por semana`, is12x36 ? `A 12x36 alterna semanas de 36 e 48 horas e dá média de 42 horas. Em meses de 31 dias a média pode passar de 42 horas: a diferença deve ser compensada ou paga como hora extra.` : `Dentro das ${limite} horas semanais${limite < 44 ? ' (regra da EC 141/2026)' : ''}.`, 'CF art. 7º, XIII (EC 141/2026)');
    else if (is12x36) add('atencao', `Média de ${hm(horasSemana)} por semana`, `A média da 12x36 passa de ${limite} horas. Segundo as regras da EC 141, a diferença do mês deve ser compensada ou paga como hora extra, conforme a convenção ou o acordo coletivo.`, 'EC 141/2026; Decreto 13.173/2026');
    else add('erro', `Média de ${hm(horasSemana)} por semana`, `Passa de ${limite} horas. As ${hm(horasSemana - limite)} excedentes por semana precisam ser pagas como hora extra ou compensadas em banco de horas.`, 'CF art. 7º, XIII; CLT art. 59');
    if (limite === 44 && horasSemana > 42.01) add('info', 'Muda em 16/12/2026', `A partir de 16/12/2026 o limite cai para 42 horas por semana, sem reduzir o salário. Esta escala (${hm(horasSemana)}) precisará ser ajustada.`, 'EC 141/2026');
    if (limite === 42 && horasSemana > 40.01) add('info', 'Muda em 16/12/2027', `A partir de 16/12/2027 o limite cai para 40 horas por semana. Esta escala (${hm(horasSemana)}) precisará ser ajustada.`, 'EC 141/2026');
    // dois dias de descanso semanal
    if (folgasSem >= 2 - 0.01) add('ok', `${money1(folgasSem)} folgas por semana (média)`, 'Cumpre os 2 dias de descanso semanal remunerado da EC 141, um deles preferencialmente no domingo e cada folga com pelo menos 24 horas seguidas.', 'EC 141/2026; Portaria MTE 2.041/2026');
    else add(novo ? 'erro' : 'info', `${money1(folgasSem)} folga por semana (média)`, novo ? 'A EC 141 exige 2 dias de descanso semanal remunerado (um deles preferencialmente no domingo). Escalas com 1 folga por semana, como a 6x1, não cumprem a regra.' : 'A partir de 16/12/2026 serão 2 dias de descanso por semana (um deles preferencialmente no domingo). Escalas com 1 folga por semana, como a 6x1, deixam de valer.', 'EC 141/2026');
    // intervalo intrajornada
    const minInt = horas > 6 ? 60 : horas > 4 ? 15 : 0;
    if (intervalo < minInt) add('erro', `Intervalo de ${intervalo} min é pouco`, horas > 6 ? 'Jornada acima de 6 horas exige pelo menos 1 hora de intervalo para refeição e descanso (a convenção coletiva pode reduzir até 30 min).' : 'Jornada entre 4 e 6 horas exige 15 minutos de intervalo.', 'CLT art. 71');
    else if (intervalo > 120) add('atencao', `Intervalo de ${intervalo} min`, 'Intervalo acima de 2 horas só com acordo escrito ou convenção coletiva.', 'CLT art. 71');
    else add('ok', `Intervalo de ${intervalo} min`, minInt ? 'Atende o mínimo legal.' : 'Jornada até 4 horas não exige intervalo.', 'CLT art. 71');
    // interjornada
    if (minDescanso < 11) add('erro', `Descanso entre jornadas de ${hm(minDescanso)}`, 'É preciso pelo menos 11 horas de descanso entre o fim de um dia de trabalho e o início do próximo.', 'CLT art. 66');
    else add('ok', `Descanso entre jornadas de ${hm(minDescanso)}`, 'Atende o mínimo de 11 horas.', 'CLT art. 66');
    // repouso semanal
    if (maxSeq > 6) add('erro', `${maxSeq} dias seguidos trabalhando`, 'Ninguém pode trabalhar mais de 6 dias seguidos sem uma folga (repouso semanal de 24 horas).', 'Lei 605/1949; CLT art. 67');
    else if (Number.isFinite(minFolgaGap) && minFolgaGap < 35) add('atencao', `Folga de ${hm(minFolgaGap)} corridas`, 'O repouso semanal (24 h) somado ao descanso entre jornadas (11 h) dá 35 horas seguidas. Folga menor pode gerar pagamento extra.', 'CLT arts. 66 e 67; Súmula 110 do TST');
    else add('ok', `Maior sequência de trabalho: ${maxSeq} dia${maxSeq > 1 ? 's' : ''}`, 'Há folga de pelo menos 24 horas em todas as semanas.', 'CLT art. 67');
    // domingos
    if (setor === 'comercio') {
      if (maxSeqDom >= 3) add('erro', `${maxSeqDom} domingos seguidos trabalhados`, 'No comércio, a folga precisa coincidir com o domingo pelo menos 1 vez a cada 3 semanas.', 'Lei 10.101/2000, art. 6º');
      else add('ok', `Domingos: ${domTrab} trabalhados em 12`, domTrab === 0 ? 'Folga todos os domingos.' : 'Pelo menos 1 domingo de folga a cada 3 semanas.', 'Lei 10.101/2000, art. 6º');
    } else add(domTrab > 0 ? 'atencao' : 'ok', `Domingos: ${domTrab} trabalhados em 12`, domTrab === 0 ? 'Folga todos os domingos.' : 'Trabalhar aos domingos depende da atividade estar autorizada e da convenção coletiva, que costuma fixar o revezamento. Mulheres têm revezamento quinzenal garantido (art. 386).', 'CLT arts. 67 e 386; Lei 605/1949');
    // noturno
    if (noturno > 0) add('atencao', `${hm(noturno)} em horário noturno por dia`, 'O trabalho entre 22h e 5h paga adicional de pelo menos 20% e a hora noturna vale 52min30s (na 12x36, a prorrogação da noite também conta).', 'CLT art. 73');
    if (is12x36) add('atencao', 'Pontos da 12x36', 'A remuneração mensal já inclui o DSR e os feriados (feriado trabalhado não gera dobra); intervalo suprimido tem de ser pago; em atividade insalubre a escala é permitida sem licença do Ministério do Trabalho.', 'CLT arts. 59-A e 60; Súmula 444 do TST');
    return { limite, folgasSemana: r2(folgasSem), trab, folga, ciclo: L, is12x36, horas, intervalo, inicio, fim: hhmm(fimMin), span, horasSemana: r2(horasSemana), diasMes, folgasMes, maxSeq, minDescanso: r2(minDescanso), domTrab, maxSeqDom, noturno: r2(noturno), dias, checks: C, erros: C.filter((c) => c.nivel === 'erro').length, infos: C.filter((c) => c.nivel === 'info').length, atencoes: C.filter((c) => c.nivel === 'atencao').length };
  }
  /* Quantas pessoas cobrem o funcionamento? Distribui as folgas (defasagem do ciclo) de forma gulosa. */
  function dimensionaEquipe({ trab, folga, horas, diasFunc = 7, horasFuncDia = 24, postos = 1, absenteismo = 5, atual = 0 }) {
    trab = Math.max(1, Math.round(n(trab))); folga = Math.max(0, Math.round(n(folga)));
    const L = trab + folga, H = L * 7, turnos = Math.max(1, Math.ceil(n(horasFuncDia) / n(horas))), need = Math.max(1, Math.round(n(postos))) * turnos;
    const dias = Math.min(7, Math.max(1, Math.round(n(diasFunc))));
    const cov = new Array(H).fill(0), oper = [];
    for (let d = 0; d < H; d++) oper.push(d % 7 < dias);
    const deficit = () => cov.reduce((a, c, d) => a + (oper[d] ? Math.max(0, need - c) : 0), 0);
    let minimo = 0, pessoas = [];
    for (let N = 1; N <= 200; N++) {
      let best = 0, bestDef = Infinity;
      for (let o = 0; o < L; o++) {
        let def = 0;
        for (let d = 0; d < H; d++) if (oper[d]) { const c = cov[d] + (((d + o) % L) < trab ? 1 : 0); def += Math.max(0, need - c); }
        if (def < bestDef) { bestDef = def; best = o; }
      }
      for (let d = 0; d < H; d++) if (((d + best) % L) < trab) cov[d]++;
      pessoas.push(best);
      if (deficit() === 0) { minimo = N; break; }
    }
    const reserva = 30 / 365 + n(absenteismo) / 100;
    const comReserva = Math.ceil(minimo * (1 + reserva) - 1e-9);
    const horasCobertas = n(horasFuncDia) * dias;
    return { turnos, porDia: need, minimo, reservaPct: r2(reserva * 100), comReserva, contratar: Math.max(0, comReserva - n(atual)), sobram: Math.max(0, n(atual) - comReserva), offsets: pessoas, horasCobertas };
  }

  /* ---------- Plano de equipe para sair da 6x1 (5x2 ou 12x36) ---------- */
  const DIAS_LONGO = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
  /* Padrões de 14 dias (Seg a Dom, duas vezes). true = trabalha. */
  function padroes(destino, setor, need7) {
    const out = [];
    if (destino === '12x36') { for (let o = 0; o < 2; o++) out.push(Array.from({ length: 14 }, (_, d) => (d + o) % 2 === 0)); return out; }
    const fechados = need7.map((x, d) => (x === 0 ? d : -1)).filter((d) => d >= 0);
    const forca = fechados.length > 0 && fechados.length <= 2;   // quem trabalha 5x2 folga nos dias em que o negócio fecha
    const pares = [];
    for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) if (!forca || fechados.every((d) => d === i || d === j)) pares.push([i, j]);
    const dom = need7[6] > 0;
    for (const a of pares) for (const b of pares) {
      const p = Array.from({ length: 14 }, (_, d) => { const w = d % 7, par = d < 7 ? a : b; return w !== par[0] && w !== par[1]; });
      let seq = 0, maxs = 0;
      for (let i = 0; i < 28; i++) { if (p[i % 14]) { seq++; maxs = Math.max(maxs, seq); } else seq = 0; }
      if (maxs > 6) continue;                                           // nunca mais de 6 dias seguidos
      if (setor === 'comercio' && dom && p[6] && p[13]) continue;       // comércio: 1 domingo de folga a cada 2 semanas (a lei pede 1 a cada 3)
      out.push(p);
    }
    return out;
  }
  function planoEquipe({ destino = '5x2', horasDia, postos = 1, absenteismo = 5, setor = 'comercio', limite = 42 }) {
    postos = Math.max(1, Math.round(n(postos)));
    const horas = horasPara(destino, limite);
    const need7 = (horasDia || []).map((h) => (n(h) > 0 ? postos * Math.ceil(n(h) / horas - 1e-9) : 0));
    while (need7.length < 7) need7.push(0);
    const need = Array.from({ length: 14 }, (_, d) => need7[d % 7]);
    const pats = padroes(destino, setor, need7), cov = new Array(14).fill(0), grade = [];
    const falta = () => need.reduce((a, x, d) => a + Math.max(0, x - cov[d]), 0);
    const escolhe = (soBalancear) => {
      let best = null, bd = Infinity, bs = Infinity;
      for (const p of pats) {
        let def = 0, sq = 0;
        for (let d = 0; d < 14; d++) { const c = cov[d] + (p[d] ? 1 : 0); def += Math.max(0, need[d] - c); sq += c * c; }
        if (soBalancear) def = 0;
        if (def < bd || (def === bd && sq < bs)) { bd = def; bs = sq; best = p; }
      }
      grade.push(best); best.forEach((w, d) => { if (w) cov[d]++; });
    };
    let minimo = 0;
    if (need.some((x) => x > 0)) for (let N = 1; N <= 80; N++) { escolhe(false); if (falta() === 0) { minimo = N; break; } }
    const reserva = 30 / 365 + n(absenteismo) / 100;
    const comReserva = minimo ? Math.ceil(minimo * (1 + reserva) - 1e-9) : 0;
    while (grade.length < comReserva) escolhe(true);
    return { destino, horas, need7, need, minimo, comReserva, reservaPct: r2(reserva * 100), grade, cov: cov.slice() };
  }
  /* Até 3 caminhos quando a equipe não basta */
  function caminhosMigracao(p) {
    const atual = Math.max(0, Math.round(n(p.atual)));
    const base = planoEquipe(p), falta = Math.max(0, base.comReserva - atual);
    if (!falta) return { base, falta: 0, sobra: atual - base.comReserva, caminhos: [] };
    const caminhos = [{ id: 'contratar', titulo: `Contratar ${falta} ${falta > 1 ? 'pessoas' : 'pessoa'}`, nota: `A equipe passa a ter ${base.comReserva}.`, cabe: true }];
    const hd = p.horasDia.map(n), abertos = hd.map((h, d) => (h > 0 ? d : -1)).filter((d) => d >= 0);
    const cabe = (q) => planoEquipe({ ...p, ...q }).comReserva <= atual;
    const corta = (arr, c) => arr.map((h) => (h > 0 ? h - c : 0));
    const cand = [];
    // 1) fechar mais cedo todos os dias
    for (let c = 0.5; c <= 6 && Math.min(...abertos.map((d) => hd[d])) - c >= 4; c += 0.5) if (cabe({ horasDia: corta(hd, c) })) { cand.push({ id: 'horario', titulo: `Fechar ${hm(c)} mais cedo todos os dias`, nota: `Abrir ${hm(Math.max(...hd) - c)} por dia em vez de ${hm(Math.max(...hd))}.`, cabe: true }); break; }
    // 2) não abrir um dia
    if (abertos.length > 1) for (const d of [6, 0, 1, 2, 3, 4, 5]) if (hd[d] > 0) { const q = hd.slice(); q[d] = 0; if (cabe({ horasDia: q })) { cand.push({ id: 'dia', titulo: `Não abrir ${d === 6 || d === 5 ? 'no' : 'na'} ${DIAS_LONGO[d]}`, nota: 'O resto da semana fica como está.', cabe: true }); break; } }
    // 3) menos gente por vez
    if (n(p.postos) > 1 && cabe({ postos: Math.round(n(p.postos)) - 1 })) cand.push({ id: 'postos', titulo: `Trabalhar com ${Math.round(n(p.postos)) - 1} por vez, não ${Math.round(n(p.postos))}`, nota: 'Por exemplo, nos horários de menos movimento.', cabe: true });
    // 4) outra escala
    const outro = p.destino === '5x2' ? '12x36' : '5x2', po = planoEquipe({ ...p, destino: outro });
    if (po.comReserva > 0 && po.comReserva < base.comReserva) cand.push({ id: 'escala', titulo: `Usar ${outro} em vez de ${p.destino}`, nota: po.comReserva <= atual ? `Pede ${po.comReserva} pessoas, e você tem ${atual}.` : `Pede ${po.comReserva} pessoas (${base.comReserva} na ${p.destino}).`, cabe: po.comReserva <= atual });
    // 5) fechar domingo e cortar horas
    if (abertos.length > 1 && hd[6] > 0 && cand.filter((x) => x.cabe).length < 2) {
      const q = hd.slice(); q[6] = 0;
      for (let c = 0.5; c <= 4 && Math.min(...q.filter((h) => h > 0)) - c >= 4; c += 0.5) if (cabe({ horasDia: corta(q, c) })) { cand.push({ id: 'combo', titulo: `Não abrir no domingo e fechar ${hm(c)} mais cedo`, nota: 'Combina as duas coisas.', cabe: true }); break; }
    }
    const ok = cand.filter((x) => x.cabe), parcial = cand.filter((x) => !x.cabe);
    return { base, falta, sobra: 0, caminhos: caminhos.concat(ok, parcial).slice(0, 3) };
  }
  function comparaEscalas(a, b, func) {
    const A = analisaEscala(a), B = analisaEscala(b);
    const dA = dimensionaEquipe({ ...a, ...func }), dB = dimensionaEquipe({ ...b, ...func });
    const notas = [];
    notas.push('Mudar a escala é alteração do contrato: precisa do acordo do empregado, por escrito. Mudança que piora a condição do trabalhador ou reduz o salário sem acordo é nula (CLT art. 468; CF art. 7º, VI, permite redução só por convenção ou acordo coletivo).');
    if (B.is12x36) notas.push('Para a 12x36 é obrigatório acordo individual escrito, convenção ou acordo coletivo (CLT art. 59-A).');
    if (A.is12x36 && !B.is12x36) notas.push('Saindo da 12x36, o salário deixa de incluir DSR e feriados de forma embutida: confira com o contador como fica o divisor da hora e o pagamento dos feriados.');
    if (B.horasSemana > A.horasSemana + 0.01) notas.push(`A carga sobe de ${hm(A.horasSemana)} para ${hm(B.horasSemana)} por semana: sem reajuste do salário, é aumento de jornada e a diferença acima de ${B.limite} horas vira hora extra.`);
    if (B.horasSemana < A.horasSemana - 0.01) notas.push(`A carga cai de ${hm(A.horasSemana)} para ${hm(B.horasSemana)} por semana: mantendo o salário, o valor da hora sobe; reduzir o salário junto só com negociação coletiva.`);
    notas.push('Na virada, garanta pelo menos 35 horas seguidas de folga entre a última jornada da escala antiga e a primeira da nova, e acerte por escrito a data de início, o banco de horas e as folgas pendentes.');
    if (dB.contratar > dA.contratar) notas.push(`A nova escala pede ${dB.comReserva - dA.comReserva} pessoa(s) a mais para cobrir o mesmo funcionamento.`);
    return { A, B, dA, dB, notas };
  }

  return { planoEquipe, caminhosMigracao, MODELOS, JORNADA, limiteSemanal, divisorHora, horasPara, analisaEscala, dimensionaEquipe, comparaEscalas, diasEscala, hm, hhmm, T, inss, inssDetalhe, irrf, impostoTabela, salarioLiquido, decimoTerceiro, ferias, diasDeFerias, periodosFerias, validaInicioFerias, validaFracionamento, feriadosNacionais, pascoa, rescisao, horasExtras, cltXpj, seguroDesemprego, valorSeguro, aposentadoria, pjMEI, pjSimples, avos13, mesesComFracao, anosCompletos, money, r2, D, iso };
});
