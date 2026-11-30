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
      fields: [F.num('salario', 'Salário bruto (R$)', 2200), F.num('jornada', 'Horas mensais da jornada', 220, { hint: '220 h é a jornada de 44 h semanais.' }), F.num('he50', 'Horas extras a 50%', 10), F.num('he100', 'Horas extras a 100% (domingos e feriados)', 0), F.num('horasNoturnas', 'Horas noturnas (adicional de 20%)', 0), F.num('diasUteis', 'Dias úteis no mês (para o DSR)', 25), F.num('domingosFeriados', 'Domingos e feriados no mês', 5), dep],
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
