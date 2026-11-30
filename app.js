(function () {
  'use strict';
  const C = window.CLT, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const money = C.money;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hoje = new Date().toISOString().slice(0, 10);

  /* ---------- Você sabia? (lista fixa, escrita antes) ---------- */
  const FATOS = [
    ['CIPA', 'Quem é eleito para a CIPA (titular ou suplente) não pode ser demitido sem justa causa desde o registro da candidatura até 1 ano depois do fim do mandato.'],
    ['CIPA', 'A CIPA se chama hoje Comissão Interna de Prevenção de Acidentes e de Assédio: desde a Lei 14.457/2022 ela também ajuda a prevenir assédio e violência no trabalho.'],
    ['CIPA', 'Os representantes dos empregados na CIPA são eleitos por voto secreto, e os do empregador são indicados. Só os eleitos têm a estabilidade.'],
    ['INSS', 'O INSS é progressivo: cada alíquota (7,5%, 9%, 12%, 14%) só incide sobre a parte do salário dentro da faixa. Em 2026, o desconto máximo é R$ 988,09.'],
    ['INSS', 'Para a aposentadoria por idade, a regra geral hoje é 65 anos para homens e 62 para mulheres, com 20 e 15 anos de contribuição, respectivamente (quem entrou depois de 2019).'],
    ['INSS', 'Confira seu CNIS no Meu INSS (gov.br). Se faltar contribuição ou vínculo, é muito mais fácil corrigir enquanto você ainda trabalha.'],
    ['INSS', 'A trabalhadora CLT tem salário-maternidade de 120 dias sem exigir carência, e a empresa paga e compensa com o INSS.'],
    ['IR', 'Em 2026, quem ganha até R$ 5.000 por mês não paga IRRF (Lei 15.270/2025). Entre R$ 5.000,01 e R$ 7.350 o desconto é parcial.'],
    ['13º', 'O 13º tem duas parcelas: a primeira até 30 de novembro (sem descontos) e a segunda até 20 de dezembro, já com INSS e IRRF.'],
    ['Férias', 'As férias têm que ser pagas até 2 dias antes de começar. Atrasou, a empresa paga em dobro (Súmula 450 do TST).'],
    ['Férias', 'Você pode vender até 1/3 das férias (abono pecuniário), e esse dinheiro não paga INSS nem IRRF.'],
    ['Férias', 'As férias podem ser divididas em até 3 períodos, desde que um tenha pelo menos 14 dias e os outros pelo menos 5 dias cada.'],
    ['Férias', 'Faltas injustificadas reduzem os dias de férias: até 5 faltas, 30 dias; de 6 a 14, 24 dias; de 15 a 23, 18; de 24 a 32, 12.'],
    ['FGTS', 'O FGTS de 8% é depositado pela empresa e não sai do seu salário. Na demissão sem justa causa a empresa ainda paga multa de 40% sobre o saldo.'],
    ['Rescisão', 'O aviso prévio tem 30 dias mais 3 dias por ano de empresa, até o máximo de 90 dias.'],
    ['Rescisão', 'A empresa tem até 10 dias corridos depois do fim do contrato para pagar a rescisão.'],
    ['Jornada', 'A EC 141/2026 reduz a jornada máxima de 44 para 42 horas por semana em 16/12/2026 e para 40 horas em 16/12/2027, sem cortar o salário, e garante 2 dias de descanso semanal.'],
    ['Jornada', 'A hora extra paga no mínimo 50% a mais, e o descanso semanal remunerado (DSR) também entra no cálculo delas.'],
    ['Estabilidade', 'A gestante tem estabilidade desde a confirmação da gravidez até 5 meses depois do parto.'],
    ['Seguro', 'Demitido sem justa causa? O prazo para pedir o seguro-desemprego é de 7 a 120 dias depois da demissão, e em 2026 a parcela vai de R$ 1.621,00 a R$ 2.518,65.'],
    ['Aposentadoria', 'O Tesouro Renda+ é um título do governo para quem quer uma renda mensal na aposentadoria. Dá para começar com poucos reais por mês. Veja na aba Aposentadoria.']
  ];
  let fi = Math.floor(Math.random() * FATOS.length);
  function mostraFato() { const [t, f] = FATOS[fi]; $('#fatoTag').textContent = t; $('#fatoTxt').textContent = f; }
  $('#fatoBtn').addEventListener('click', () => { fi = (fi + 1) % FATOS.length; mostraFato(); });
  mostraFato();

  /* ---------- Especificação dos formulários ---------- */
  const F = {
    num: (id, label, def, extra = {}) => ({ id, label, type: 'number', def, ...extra }),
    sel: (id, label, opts, def) => ({ id, label, type: 'select', opts, def }),
    chk: (id, label, def = false, hint) => ({ id, label, type: 'check', def, hint }),
    date: (id, label, def, hint) => ({ id, label, type: 'date', def, hint })
  };
  const dep = F.num('dependentes', 'Dependentes (IRRF)', 0, { step: 1, min: 0 });
  const tools = {
    liquido: {
      fields: [F.num('salario', 'Salário bruto (R$)', 3500, { step: 0.01 }), F.num('mediaVar', 'Média de variáveis: comissão, extras (R$)', 0), dep, F.num('pensao', 'Pensão alimentícia (R$)', 0), F.chk('vt', 'Desconto de vale-transporte (6%)', false), F.num('outros', 'Outros descontos (plano, empréstimo) (R$)', 0)],
      run: (v) => C.salarioLiquido(v)
    },
    ferias: {
      fields: [F.num('salario', 'Salário bruto (R$)', 3500), F.num('mediaVar', 'Média de variáveis (R$)', 0), F.num('faltas', 'Faltas injustificadas no período', 0, { step: 1, min: 0 }), F.chk('abono', 'Vender 1/3 das férias (abono pecuniário)', false), dep],
      run: (v) => C.ferias(v)
    },
    decimo: {
      fields: [F.num('salario', 'Salário bruto (R$)', 3500), F.num('mediaVar', 'Média de variáveis (R$)', 0), F.num('avos', 'Meses trabalhados no ano (avos, 1 a 12)', 12, { step: 1, min: 0, max: 12, hint: 'Cada mês com 15 dias ou mais trabalhados conta.' }), dep],
      run: (v) => C.decimoTerceiro(v)
    },
    rescisao: {
      fields: [F.sel('tipo', 'Tipo de desligamento', [['sem_justa', 'Demissão sem justa causa'], ['pedido', 'Pedido de demissão'], ['acordo', 'Acordo empresa-empregado (art. 484-A)'], ['justa', 'Demissão por justa causa'], ['experiencia', 'Fim do contrato de experiência']], 'sem_justa'), F.date('admissao', 'Data de admissão', '2022-03-10'), F.date('demissao', 'Último dia trabalhado / data da rescisão', hoje), F.num('salario', 'Salário bruto (R$)', 3500), F.num('mediaVar', 'Média de variáveis (R$)', 0), F.sel('aviso', 'Aviso prévio', [['indenizado', 'Indenizado (não trabalhado)'], ['trabalhado', 'Trabalhado (cumprido)']], 'indenizado'), F.num('feriasVencidas', 'Períodos de férias vencidas não gozadas', 0, { step: 1, min: 0, max: 3 }), F.num('saldoFGTS', 'Saldo do FGTS (R$, opcional: veja no app FGTS)', '', { hint: 'Em branco, o cálculo estima.' }), dep],
      run: (v) => C.rescisao(v)
    },
    cltpj: {
      fields: [F.num('salario', 'Salário bruto CLT (R$)', 6000), F.num('beneficios', 'Benefícios mensais CLT: VR, VA, saúde (R$)', 0), dep, F.num('faturamento', 'Faturamento mensal PJ proposto (R$)', 9000), F.num('contador', 'Contador / custos do PJ por mês (R$)', 250), F.num('mesesSemFaturar', 'Meses por ano sem faturar (férias, folgas)', 1, { step: 1, min: 0, max: 6 })],
      run: (v) => C.cltXpj(v)
    },
    extras: {
      fields: [F.num('salario', 'Salário bruto (R$)', 2200), F.num('jornada', 'Horas mensais da jornada (divisor)', C.limiteSemanal(hoje) * 5, { hint: 'Divisor: 220 (44 h por semana, até 15/12/2026), 210 (42 h, a partir de 16/12/2026) e 200 (40 h, a partir de 16/12/2027).' }), F.num('he50', 'Horas extras a 50%', 10), F.num('he100', 'Horas extras a 100% (domingos e feriados)', 0), F.num('horasNoturnas', 'Horas noturnas (adicional de 20%)', 0), F.num('diasUteis', 'Dias úteis no mês (para o DSR)', 25), F.num('domingosFeriados', 'Domingos e feriados no mês', 5), dep],
      run: (v) => C.horasExtras(v)
    },
    seguro: {
      fields: [F.sel('motivo', 'Como foi o desligamento?', [['sem_justa', 'Demissão sem justa causa'], ['pedido', 'Pedi demissão'], ['justa', 'Justa causa'], ['acordo', 'Acordo empresa-empregado']], 'sem_justa'), F.date('demissao', 'Data da demissão', hoje), F.num('salario1', 'Último salário (R$)', 3500), F.num('salario2', 'Penúltimo salário (R$)', 3500), F.num('salario3', 'Antepenúltimo salário (R$)', 3500), F.sel('vez', 'Quantas vezes já recebeu seguro-desemprego?', [['0', 'Nenhuma (1ª vez)'], ['1', 'Uma vez (2ª vez)'], ['2', 'Duas ou mais vezes']], '0'), F.num('mesesCarencia', 'Meses de carteira no período de carência', 18, { step: 1, min: 0, max: 36, hint: '1ª vez: 12 dos últimos 18 meses. 2ª vez: 9 dos últimos 12. Depois: 6 dos últimos 6.' }), F.num('meses36', 'Meses de carteira nos últimos 36 meses', 24, { step: 1, min: 0, max: 36, hint: 'Define o número de parcelas: 4 com 12 meses ou mais, 5 com 24 meses ou mais.' })],
      run: (v) => C.seguroDesemprego({ ...v, vez: +v.vez })
    },
    aposentadoria: {
      fields: [F.num('aporte', 'Quanto guardar por mês (R$)', 400), F.num('anos', 'Quantos anos até começar a receber', 30, { step: 1, min: 1 }), F.num('taxaReal', 'Rendimento acima da inflação (% ao ano)', 6, { step: 0.1, hint: 'Hipótese sua. O Tesouro Renda+ paga IPCA + uma taxa que varia por vencimento (confira no site do Tesouro).' }), F.num('rendaDesejada', 'Renda mensal que você quer (R$, opcional)', 3000)],
      run: (v) => C.aposentadoria(v)
    }
  };

  /* ---------- Render genérico ---------- */
  function renderForm(key) {
    const sec = $(`#t-${key}`), box = $('.form', sec), out = $('.out', sec), spec = tools[key];
    box.innerHTML = spec.fields.map((f) => {
      const id = `${key}-${f.id}`;
      if (f.type === 'check') return `<label class="chk"><input type="checkbox" id="${id}" ${f.def ? 'checked' : ''}> <span>${esc(f.label)}</span></label>`;
      if (f.type === 'select') return `<label for="${id}">${esc(f.label)}</label><select id="${id}">${f.opts.map(([v, l]) => `<option value="${v}" ${v === f.def ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      const attrs = f.type === 'number' ? `type="number" inputmode="decimal" step="${f.step || 0.01}" ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? `max="${f.max}"` : ''}` : 'type="date"';
      return `<label for="${id}">${esc(f.label)}</label><input ${attrs} id="${id}" value="${f.def}">${f.hint ? `<small>${esc(f.hint)}</small>` : ''}`;
    }).join('');
    const read = () => {
      const v = {};
      for (const f of spec.fields) {
        const el = $(`#${key}-${f.id}`);
        v[f.id] = f.type === 'check' ? el.checked : f.type === 'number' ? (el.value === '' ? '' : parseFloat(el.value)) : el.value;
      }
      return v;
    };
    const go = () => {
      let r;
      try { r = spec.run(read()); } catch (e) { out.innerHTML = `<div class="card bad">Confira os campos: ${esc(e.message)}</div>`; return; }
      const val = (x) => (x.fmt === 'dias' ? `${x.v} dias` : x.fmt === 'parcelas' ? `${x.v} parcelas` : money(x.v));
      out.innerHTML = `<div class="s1"><div class="card res">${r.resumo.map((x) => `<div class="hl ${x.destaque ? 'big' : ''}"><span>${esc(x.t)}</span><b>${val(x)}</b>${x.nota ? `<small>${esc(x.nota)}</small>` : ''}</div>`).join('')}</div>
      ${r.avisos.length ? `<div class="card aviso"><b>Atenção</b><ul>${r.avisos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}</div>
      <details class="card" open><summary>Passo a passo da conta</summary><table class="steps">${r.passos.map((p) => `<tr><td>${esc(p.t)}${p.nota ? `<small>${esc(p.nota)}</small>` : ''}</td><td class="n ${p.v < 0 ? 'neg' : ''}">${p.v === null || p.v === undefined ? '' : money(p.v)}</td></tr>`).join('')}</table></details>
      <p class="small estim">Estimativa informativa, não substitui o cálculo da folha nem orientação jurídica ou contábil. Tabelas de ${C.T.ano}.</p>`;
    };
    box.addEventListener('input', go); box.addEventListener('change', go); go();
  }
  Object.keys(tools).forEach(renderForm);


  /* ---------- Gerador de escalas (básico e avançado) ---------- */
  (function escalas() {
    const form = $('#esc-form'), out = $('#esc-out'), lei = $('#esc-lei');
    const prox = new Date(); prox.setUTCDate(prox.getUTCDate() + ((8 - prox.getUTCDay()) % 7 || 7));
    const opts = Object.entries(C.MODELOS).map(([k, m]) => `<option value="${k}">${esc(m.nome)}</option>`).join('');
    const num = (id, l, v, extra = '', cls = '') => `<div class="${cls}"><label for="${id}">${l}</label><input type="number" inputmode="decimal" id="${id}" value="${v}" step="1" min="0" ${extra}></div>`;
    const NEG = { 'seg-sex': [5, 10, 'Segunda a sexta, 10 horas por dia'], 'seg-sab': [6, 10, 'Segunda a sábado, 10 horas por dia'], 'todos12': [7, 12, 'Todos os dias, 12 horas por dia'], 'todos24': [7, 24, 'Todos os dias, 24 horas por dia'] };
    let modo = 'basico', reg = C.limiteSemanal(hoje > '2026-12-16' ? hoje : '2026-12-16');
    form.dataset.modo = modo;
    const so6 = [['6x1', '6x1 (6 dias de trabalho, 1 de folga)'], ['6x2', '6x2 (6 dias de trabalho, 2 de folga)'], ['5x1', '5x1 (5 dias de trabalho, 1 de folga)']];
    form.innerHTML = `<div class="bas"><h3>Sua migração</h3>
      <label for="e-hoje">Hoje a equipe trabalha em</label><select id="e-hoje">${so6.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
      <label for="e-para">Quero migrar para</label><select id="e-para"><option value="5x2">5x2 (5 dias de trabalho, 2 de folga)</option><option value="12x36">12x36 (12 horas de trabalho, 36 de descanso)</option></select>
      <label for="e-sal">Salário mensal de cada pessoa (R$)</label><input type="number" inputmode="decimal" id="e-sal" value="2500" step="50" min="0"><small>Só para estimar o custo da equipe. Não conta encargos.</small></div>
      <div class="adv"><h3>Sua escala</h3>
      <label for="e-mod">Qual escala?</label><select id="e-mod">${opts}<option value="custom" id="e-custom" hidden>Personalizada</option></select></div>
      <label for="e-setor">Tipo de negócio</label><select id="e-setor"><option value="comercio">Comércio</option><option value="outros">Indústria, serviços e outros</option></select>
      <div class="adv"><h3>Detalhes da escala</h3>
      <label for="e-trab">Dias seguidos de trabalho</label><input type="number" inputmode="numeric" id="e-trab" value="5" step="1" min="1" max="14">
      <label for="e-folga">Dias seguidos de folga</label><input type="number" inputmode="numeric" id="e-folga" value="2" step="1" min="0" max="14">
      <label for="e-horas">Horas trabalhadas por dia</label><input type="number" inputmode="decimal" id="e-horas" value="8.4" step="0.05" min="1" max="24"><small id="e-horas-dica"></small>
      ${num('e-int', 'Intervalo para refeição (minutos)', 60)}
      <label for="e-ini">Horário de entrada</label><input type="time" id="e-ini" value="08:00">
      <label for="e-data">Primeiro dia do calendário</label><input type="date" id="e-data" value="${prox.toISOString().slice(0, 10)}"></div>
      <h3>Sua equipe</h3>
      <div class="bas"><label for="e-neg">Como o negócio funciona?</label><select id="e-neg">${Object.entries(NEG).map(([k, v]) => `<option value="${k}" ${k === 'todos12' ? 'selected' : ''}>${v[2]}</option>`).join('')}</select></div>
      <div class="adv"><label for="e-dias">Dias de funcionamento por semana</label><select id="e-dias"><option value="5">5 (segunda a sexta)</option><option value="6">6 (segunda a sábado)</option><option value="7" selected>7 (todos os dias)</option></select>
      <label for="e-hf">Horas de funcionamento por dia</label><input type="number" inputmode="decimal" id="e-hf" value="12" step="0.5" min="1" max="24"></div>
      ${num('e-pos', 'Pessoas trabalhando ao mesmo tempo', 1, 'min="1"')}${num('e-atual', 'Pessoas que você tem hoje', 4, 'min="0"')}
      <div class="adv"><label for="e-abs">Faltas e atestados (% do tempo)</label><input type="number" inputmode="decimal" id="e-abs" value="5" step="0.5" min="0" max="50"><small>As férias (30 dias por ano) já entram na conta.</small>
      <h3>Migrar para outra escala</h3>
      <label for="e-dest">Escala de destino</label><select id="e-dest"><option value="">Não simular</option>${opts}</select></div>`;
    const g = (id) => $('#' + id, form);
    const neg = () => (modo === 'basico' ? NEG[g('e-neg').value] : [g('e-dias').value, g('e-hf').value]);
    function preenche() {
      const k = g('e-mod').value, m = C.MODELOS[k]; if (!m) return;
      g('e-trab').value = m.trab; g('e-folga').value = m.folga; g('e-horas').value = +C.horasPara(k, reg).toFixed(3); g('e-int').value = m.intervalo; g('e-ini').value = m.inicio;
      const dica = k === '12x36' || k === '4x2' ? '' : `Ajustado para fechar ${reg} horas por semana.`; g('e-horas-dica').textContent = dica;
    }
    const sync = () => { const v = NEG[g('e-neg').value]; g('e-dias').value = v[0]; g('e-hf').value = v[1]; };
    g('e-mod').addEventListener('change', () => { preenche(); run(); });
    g('e-neg').addEventListener('change', () => { sync(); run(); });
    ['e-trab', 'e-folga', 'e-horas', 'e-int'].forEach((id) => g(id).addEventListener('input', () => { g('e-mod').value = 'custom'; }));
    // modo básico / avançado
    function setModo(m) {
      modo = m; form.dataset.modo = m; g('e-custom').hidden = m === 'basico';
      $$('[data-modo]', $('#t-escalas')).forEach((b) => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', b.dataset.modo === m); });
      if (m === 'basico' && g('e-mod').value === 'custom') g('e-mod').value = '5x2';
      if (m === 'basico') { sync(); preenche(); }
      run();
    }
    $$('button[data-modo]', $('#t-escalas')).forEach((b) => b.addEventListener('click', () => setModo(b.dataset.modo)));
    // regra: 44, 42 ou 40 horas
    function setReg(r) {
      reg = r; $$('button[data-reg]', lei).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.reg === r));
      if (g('e-mod').value !== 'custom') preenche(); run();
    }
    $$('button[data-reg]', lei).forEach((b) => b.addEventListener('click', () => setReg(+b.dataset.reg)));
    const DW = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    const lab = { ok: 'OK', atencao: 'ATENÇÃO', erro: 'FORA DA LEI', info: 'AVISO' };
    const money2 = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
    const fmtd = (s) => s.split('-').reverse().join('/');
    function calendario(a, dias) {
      const pad = (a.dias[0].dow + 6) % 7;
      let h = DW.map((d) => `<div class="dw"><span class="l">${d}</span><span class="s">${d[0]}</span></div>`).join('') + '<div></div>'.repeat(pad);
      for (const x of a.dias.slice(0, dias)) {
        const d = x.data.split('-')[2];
        h += `<div class="c ${x.trabalha ? 't' : 'f'} ${x.dow === 0 ? 'dom' : ''}" title="${x.data}"><b>${d}</b><small>${x.trabalha ? a.inicio : 'folga'}</small></div>`;
      }
      return `<div class="cal">${h}</div><div class="leg small"><span><i style="background:var(--azul)"></i>trabalho (entrada ${a.inicio}, saída ${a.fim})</span><span><i style="background:var(--areia)"></i>folga</span><span><i style="background:var(--ouro)"></i>faixa dourada: domingo</span></div>`;
    }
    const lista = (checks) => checks.map((c) => `<div class="chk-i"><span class="b ${c.nivel}">${lab[c.nivel]}</span><div><b>${esc(c.t)}</b><p>${esc(c.nota)}</p><small>${esc(c.base)}</small></div></div>`).join('');

    const brl = (x) => C.money(x);
    function migra(v) {
      const kA = g('e-hoje').value, kB = g('e-para').value, mA = C.MODELOS[kA], mB = C.MODELOS[kB];
      const setor = g('e-setor').value, dataInicio = prox.toISOString().slice(0, 10), sal = v('e-sal');
      const baseA = { trab: mA.trab, folga: mA.folga, horas: C.horasPara(kA, 44), intervalo: mA.intervalo, inicio: mA.inicio, setor, dataInicio, limite: 44 };
      const baseB = { trab: mB.trab, folga: mB.folga, horas: C.horasPara(kB, reg), intervalo: mB.intervalo, inicio: mB.inicio, setor, dataInicio, limite: reg };
      const nf = neg();
      const func = { diasFunc: +nf[0], horasFuncDia: +nf[1], postos: v('e-pos'), absenteismo: 5, atual: v('e-atual') };
      const c = C.comparaEscalas(baseA, baseB, func), A = c.A, B = c.B, dA = c.dA, dB = c.dB;
      const hojeNova = C.analisaEscala({ ...baseA, limite: Math.min(reg, 42) });
      const cls = B.erros ? 'erro' : B.atencoes ? 'atencao' : 'ok';
      const sit = B.erros ? `${kB} NÃO cumpre a regra de ${reg} horas` : `${kA} → ${kB}: a nova escala cumpre a regra de ${reg} horas`;
      const dif = dB.comReserva - dA.comReserva;
      const contr = dB.contratar > 0 ? `Contratar ${dB.contratar} ${dB.contratar > 1 ? 'pessoas' : 'pessoa'}` : dB.sobram > 0 ? `Sobram ${dB.sobram} ${dB.sobram > 1 ? 'pessoas' : 'pessoa'}` : 'Equipe na medida';
      const row = (t, x, y, fmt = (z) => z, pior = 1) => { const dlt = y - x; const cl = Math.abs(dlt) < 0.005 ? '' : (dlt * pior > 0 ? 'up' : 'down'); return `<tr><td>${t}</td><td>${fmt(x)}</td><td class="${cl}">${fmt(y)}</td></tr>`; };
      const divA = 220, divB = C.divisorHora(reg);
      const custo = sal > 0 ? `${row('Custo mensal da equipe (salários)', dA.comReserva * sal, dB.comReserva * sal, brl)}${row('Valor da hora, mantendo o salário', sal / divA, sal / divB, brl, -1)}` : '';
      const step = [];
      step.push(`<b>Veja a convenção ou o acordo coletivo da categoria.</b> Se houver cláusula de jornada, ela manda. Segundo a liminar do STF (12/11/2026), cláusulas incompatíveis com a nova jornada perdem efeito em 16/12/2026, com 90 dias para renegociar. Procure o sindicato.`);
      step.push(kB === '12x36' ? `<b>12x36 exige acordo escrito.</b> Pode ser acordo individual escrito, convenção ou acordo coletivo (CLT art. 59-A). Sem o papel, a jornada de 12 horas é irregular. A remuneração mensal já inclui o descanso semanal e os feriados.` : `<b>Combine a mudança por escrito com cada pessoa.</b> Mudar a escala é alteração do contrato: precisa de acordo, sem prejuízo ao empregado (CLT art. 468). A 5x2 de 42 horas dá ${C.hm(B.horas)} por dia, o que a liminar do STF permite até 15/12/2027 sem hora extra sobre os 24 minutos acima de 8 horas.`);
      step.push(`<b>Não reduza o salário.</b> A EC 141 garante a redução da jornada sem corte de salário. Mantendo o salário, o valor da hora sobe (divisor de ${divA} para ${divB}).`);
      if (dB.contratar > 0) step.push(`<b>Contrate antes da virada.</b> A nova escala pede ${dB.comReserva} pessoa${dB.comReserva > 1 ? 's' : ''} (${dif > 0 ? `${dif} a mais que hoje` : 'o mesmo número de hoje'}), e você tem ${func.atual}. Faltam ${dB.contratar}.`);
      step.push(`<b>Escolha a data da virada e garanta a folga.</b> Entre a última jornada da escala antiga e a primeira da nova deve haver pelo menos 35 horas seguidas de descanso. Acerte por escrito a data de início, o banco de horas e as folgas pendentes.`);
      step.push(`<b>Dois dias de descanso por semana, um preferencialmente no domingo.</b> ${setor === 'comercio' ? 'No comércio, a folga deve cair no domingo pelo menos 1 vez a cada 3 semanas (Lei 10.101/2000). ' : ''}Cada folga tem pelo menos 24 horas seguidas, e empregadas que trabalham aos domingos têm revezamento quinzenal.`);
      step.push(`<b>Guarde o registro.</b> Adendo ao contrato assinado, escala afixada, controle de ponto e comunicação ao sindicato quando a convenção pedir.`);
      let html = `<div class="s1"><div class="card verdict ${cls}"><span class="vt">${B.erros ? 'FORA DA LEI' : B.atencoes ? 'COM RESSALVAS' : 'DENTRO DA LEI'}</span><h3>${esc(sit)}</h3>
        <div class="fatos"><div><span>por dia</span><b>${C.hm(B.horas)}</b></div><div><span>por semana</span><b>${C.hm(B.horasSemana)}</b></div><div><span>folgas por semana</span><b>${money2(B.folgasSemana)}</b></div><div><span>limite da lei</span><b>${reg} h</b></div></div>
        ${hojeNova.erros ? `<p class="dica"><b>Por que migrar:</b> a escala de hoje (${kA}) tem ${money2(A.folgasSemana)} folga por semana e deixa de cumprir a lei a partir de 16/12/2026.</p>` : ''}
        ${B.checks.filter((x) => x.nivel !== 'ok').length ? `<div class="probs">${lista(B.checks.filter((x) => x.nivel !== 'ok').sort((x, y) => ({ erro: 0, atencao: 1, info: 2 }[x.nivel] - { erro: 0, atencao: 1, info: 2 }[y.nivel])))}</div>` : ''}</div>
        <div class="card res"><div class="hl big"><span>Pessoas que você vai precisar</span><b>${dB.comReserva}</b><small>Hoje na ${kA}: ${dA.comReserva}. ${dB.minimo} no mínimo, mais ${money2(dB.reservaPct)}% para férias e faltas.</small></div>
        <div class="hl"><span>Você tem ${func.atual}</span><b>${contr}</b></div></div></div>
        <div class="card c2"><b>Antes e depois</b><table class="cmp"><tr><th></th><th>Hoje (${kA})</th><th>Depois (${kB})</th></tr>
        ${row('Horas por dia', A.horas, B.horas, C.hm, 0)}${row('Horas por semana (média)', A.horasSemana, B.horasSemana, C.hm)}${row('Folgas por semana', A.folgasSemana, B.folgasSemana, money2, -1)}${row('Dias trabalhados por mês', A.diasMes, B.diasMes, money2, 0)}${row('Domingos trabalhados em 12', A.domTrab, B.domTrab)}${row('Descanso entre jornadas', A.minDescanso, B.minDescanso, C.hm, -1)}${row('Pessoas necessárias', dA.comReserva, dB.comReserva)}${custo}</table></div>
        <div class="card c2"><b>Como fica a escala em ${kB}</b>${calendario(B, 28)}</div>
        <div class="card c2 guia"><b>Passo a passo da transição</b><ol class="passos">${step.map((x) => `<li>${x}</li>`).join('')}</ol></div>
        <details class="card c2"><summary>Ver todas as checagens da lei (${kB})</summary>${lista(B.checks)}</details>
        <div class="card c2"><b>Quer montar ou conferir outra escala?</b><p>O modo Avançado deixa configurar horário, intervalo, escala personalizada e faltas.</p><button class="sec" type="button" id="esc-vai-adv">Abrir modo avançado</button></div>
        <p class="small estim">Ferramenta de apoio ao planejamento, não substitui a análise do seu advogado ou contador nem a convenção coletiva da categoria, que pode ter regras próprias.</p>`;
      out.innerHTML = html;
      $('#esc-vai-adv').addEventListener('click', () => setModo('avancado'));
    }
    function run() {
      const v = (id) => parseFloat(g(id).value) || 0;
      if (modo === 'basico') { migra(v); return; }
      const k = g('e-mod').value, basico = false;
      const m = C.MODELOS[k];
      const base = basico && m
        ? { trab: m.trab, folga: m.folga, horas: C.horasPara(k, reg), intervalo: m.intervalo, inicio: m.inicio, setor: g('e-setor').value, dataInicio: prox.toISOString().slice(0, 10), limite: reg }
        : { trab: v('e-trab'), folga: v('e-folga'), horas: v('e-horas'), intervalo: v('e-int'), inicio: g('e-ini').value, setor: g('e-setor').value, dataInicio: g('e-data').value || undefined, limite: reg };
      const nf = neg();
      const func = { diasFunc: +nf[0], horasFuncDia: +nf[1], postos: v('e-pos'), absenteismo: basico ? 5 : v('e-abs'), atual: v('e-atual') };
      if (base.trab < 1 || base.horas <= 0) { out.innerHTML = '<div class="card">Preencha os dias de trabalho e as horas por dia.</div>'; return; }
      const a = C.analisaEscala(base), d = C.dimensionaEquipe({ ...base, ...func });
      const nome = m && basico ? m.nome.split(' (')[0] : `${a.trab}x${a.folga}`;
      const cls = a.erros ? 'erro' : a.atencoes ? 'atencao' : 'ok';
      const regTxt = `${reg} horas`;
      const sit = a.erros ? `${nome} NÃO cumpre a regra de ${regTxt}` : a.atencoes ? `${nome} cumpre, com ressalvas` : `${nome} cumpre a regra de ${regTxt}`;
      const contr = d.contratar > 0 ? `Contratar ${d.contratar} ${d.contratar > 1 ? 'pessoas' : 'pessoa'}` : d.sobram > 0 ? `Sobram ${d.sobram} ${d.sobram > 1 ? 'pessoas' : 'pessoa'}` : 'Equipe na medida';
      const regLabel = reg === 44 ? 'regra de hoje (até 15/12/2026)' : reg === 42 ? 'regra de 16/12/2026' : 'regra de 16/12/2027';
      const fatos = `<div class="fatos"><div><span>por dia</span><b>${C.hm(a.horas)}</b></div><div><span>por semana</span><b>${C.hm(a.horasSemana)}</b></div><div><span>folgas por semana</span><b>${money2(a.folgasSemana)}</b></div><div><span>limite da lei</span><b>${reg} h</b></div></div>`;
      const ordem = { erro: 0, atencao: 1, info: 2 }, probs = a.checks.filter((c) => c.nivel !== 'ok').sort((x, y) => ordem[x.nivel] - ordem[y.nivel]);
      const sug = a.erros ? `<p class="dica"><b>Escalas que cumprem a regra de ${regTxt}:</b> ${['5x2', '6x2', '12x36'].filter((q) => { const mm = C.MODELOS[q]; return C.analisaEscala({ ...mm, horas: C.horasPara(q, reg), limite: reg, setor: base.setor }).erros === 0; }).join(', ') || 'nenhuma desta lista'}. Troque no campo "Qual escala?".</p>` : '';
      let html;
      if (basico) {
        html = `<div class="s1"><div class="card verdict ${cls}"><span class="vt">${a.erros ? 'FORA DA LEI' : a.atencoes ? 'COM RESSALVAS' : 'DENTRO DA LEI'}</span><h3>${esc(sit)}</h3>${fatos}${sug}
          ${probs.length ? `<div class="probs">${lista(probs)}</div>` : '<p>Nenhum problema encontrado nesta escala.</p>'}</div>
          <div class="card res"><div class="hl big"><span>Pessoas que você precisa</span><b>${d.comReserva}</b><small>${d.minimo} no mínimo, mais ${money2(d.reservaPct)}% para férias e faltas. Cada dia precisa de ${d.porDia} (${d.turnos} turno${d.turnos > 1 ? 's' : ''} × ${func.postos || 1}).</small></div>
          <div class="hl"><span>Você tem ${func.atual}</span><b>${contr}</b></div></div></div>
          <div class="card c2"><b>Calendário de 4 semanas</b>${calendario(a, 28)}</div>
          <details class="card c2"><summary>Ver todas as checagens da lei</summary>${lista(a.checks)}</details>
          <div class="card c2 guia"><b>Precisa de mais?</b><p>Horário de entrada, intervalo, escala personalizada, faltas e migração de uma escala para outra estão no modo Avançado.</p><button class="sec" type="button" id="esc-vai-adv">Abrir modo avançado</button></div>`;
      } else {
        html = `<div class="s1"><div class="card verdict ${cls}"><span class="vt">${a.erros ? 'FORA DA LEI' : a.atencoes ? 'COM RESSALVAS' : 'DENTRO DA LEI'}</span><h3>${esc(sit)}</h3>${fatos}${sug}</div>
          <div class="card res">
          <div class="hl"><span>Pessoas para cobrir o funcionamento</span><b>${d.comReserva}</b><small>${d.minimo} no mínimo, mais ${money2(d.reservaPct)}% para férias e faltas. Cada dia precisa de ${d.porDia} (${d.turnos} turno${d.turnos > 1 ? 's' : ''} × ${func.postos || 1}).</small></div>
          <div class="hl"><span>Você tem ${func.atual}</span><b>${contr}</b></div>
          <div class="hl"><span>Por mês (média)</span><b>${money2(a.diasMes)} dias trabalhados</b><small>${money2(a.folgasMes)} folgas · ${a.domTrab} domingos trabalhados em 12</small></div></div>
          <div class="card"><b>Checagem da lei</b>${lista(a.checks)}</div></div>
          <div class="card c2"><b>Calendário: ${fmtd(a.dias[0].data)} a ${fmtd(a.dias[55].data)}</b>${calendario(a, 56)}</div>`;
        const dest = g('e-dest').value;
        if (dest) {
          const mm = C.MODELOS[dest], bB = { ...base, trab: mm.trab, folga: mm.folga, horas: C.horasPara(dest, reg), intervalo: mm.intervalo, inicio: mm.inicio };
          const c = C.comparaEscalas(base, bB, func), A = c.A, B = c.B;
          const row = (t, x, y, fmt = (z) => z, pior = 1) => { const dlt = y - x; const cl = Math.abs(dlt) < 0.005 ? '' : (dlt * pior > 0 ? 'up' : 'down'); return `<tr><td>${t}</td><td>${fmt(x)}</td><td class="${cl}">${fmt(y)}</td></tr>`; };
          html += `<div class="card c2"><b>Migração: ${esc(mm.nome)}</b><table class="cmp"><tr><th></th><th>Hoje</th><th>Destino</th></tr>
            ${row('Horas por dia', A.horas, B.horas, C.hm, 0)}${row('Horas por semana (média)', A.horasSemana, B.horasSemana, C.hm)}${row('Folgas por semana', A.folgasSemana, B.folgasSemana, money2, -1)}${row('Dias trabalhados por mês', A.diasMes, B.diasMes, money2, 0)}${row('Folgas por mês', A.folgasMes, B.folgasMes, money2, -1)}${row('Domingos trabalhados em 12', A.domTrab, B.domTrab)}${row('Descanso entre jornadas', A.minDescanso, B.minDescanso, C.hm, -1)}${row('Pontos fora da lei', A.erros, B.erros)}${row('Pessoas necessárias', c.dA.comReserva, c.dB.comReserva)}
            <tr><td>Contratar</td><td>${c.dA.contratar}</td><td class="${c.dB.contratar > c.dA.contratar ? 'up' : ''}">${c.dB.contratar}</td></tr></table>
            <ul>${c.notas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            ${B.erros ? `<p class="badt">A escala de destino, do jeito que está, tem ${B.erros} ponto(s) fora da lei: ${B.checks.filter((q) => q.nivel === 'erro').map((q) => esc(q.t)).join('; ')}.</p>` : ''}</div>`;
        }
      }
      html += '<p class="small estim">Ferramenta de apoio ao planejamento, não substitui a análise do seu advogado ou contador nem a convenção coletiva da categoria, que pode ter regras próprias.</p>';
      out.innerHTML = html;
      const bt = $('#esc-vai-adv'); if (bt) bt.addEventListener('click', () => setModo('avancado'));
    }
    form.addEventListener('input', run); form.addEventListener('change', run);
    setReg(reg); setModo('basico'); preenche(); run();
  })();
  /* ---------- Regras de férias ---------- */
  function regras() {
    const adm = $('#rf-adm'), plan = $('#rf-ini'), dsr = $('#rf-dsr'), frac = $('#rf-frac');
    const p = () => {
      const per = C.periodosFerias(adm.value || hoje, hoje);
      const fmt = (s) => s.split('-').reverse().join('/');
      $('#rf-per').innerHTML = `<table class="steps">${per.map((x) => `<tr><td>${x.n}º período aquisitivo<small>${fmt(x.aquisIni)} a ${fmt(x.aquisFim)}</small></td><td>${x.completo ? `Pode tirar de ${fmt(x.concIni)} até <b>${fmt(x.concFim)}</b>` : 'Ainda em curso'}<small class="${x.vencido ? 'badt' : ''}">${x.status}</small></td></tr>`).join('')}</table>`;
      const v = C.validaInicioFerias(plan.value || hoje, { diaDSR: +dsr.value });
      $('#rf-ini-out').innerHTML = v.ok ? '<span class="goodt">Data permitida: não há feriado nem descanso semanal nos 2 dias seguintes ao início.</span>' : `<span class="badt">Não pode começar nesta data:</span><ul>${v.motivos.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>`;
      const dias = frac.value.split(/[ ,+]+/).map(Number).filter((x) => x > 0);
      const fv = dias.length ? C.validaFracionamento(dias) : { ok: true, erros: [] };
      $('#rf-frac-out').innerHTML = !dias.length ? '' : fv.ok ? '<span class="goodt">Divisão permitida.</span>' : `<span class="badt">${fv.erros.map(esc).join('<br>')}</span>`;
    };
    adm.value = '2024-03-10'; plan.value = '2026-12-14';
    [adm, plan, dsr, frac].forEach((e) => e.addEventListener('input', p)); p();
  }
  regras();

  /* ---------- Tabelas na página ---------- */
  const pct = (x) => (x * 100).toFixed(1).replace('.', ',') + '%';
  $('#tbInss').innerHTML = '<tr><th>Salário de contribuição</th><th>Alíquota</th></tr>' + C.T.inssFaixas.map(([lim, al], i, a) => `<tr><td>${i === 0 ? 'até' : 'de ' + money(a[i - 1][0] + 0.01) + ' até'} ${money(lim)}</td><td>${pct(al)}</td></tr>`).join('');
  $('#tbIrrf').innerHTML = '<tr><th>Base de cálculo mensal</th><th>Alíquota</th><th>Parcela a deduzir</th></tr>' + C.T.irrfFaixas.map(([lim, al, d], i, a) => `<tr><td>${i === 0 ? 'até' : i === a.length - 1 ? 'acima de ' + money(a[i - 1][0]) : 'de ' + money(a[i - 1][0] + 0.01) + ' até'} ${lim === Infinity ? '' : money(lim)}</td><td>${al ? pct(al) : 'isento'}</td><td>${d ? money(d) : '-'}</td></tr>`).join('');

  /* ---------- Abas ---------- */
  const abas = $$('.tab');
  function abre(id, push) {
    if (!$(`#t-${id}`)) id = 'liquido';
    abas.forEach((b) => { const on = b.dataset.t === id; b.setAttribute('aria-selected', on); });
    $$('.panel').forEach((p) => { p.hidden = p.id !== `t-${id}`; });
    if (push) history.replaceState(null, '', '#' + id);
  }
  abas.forEach((b) => b.addEventListener('click', () => abre(b.dataset.t, true)));
  abre(location.hash.slice(1) || 'liquido');
  window.addEventListener('hashchange', () => abre(location.hash.slice(1)));
})();
