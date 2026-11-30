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


  /* ---------- Sair da 6x1: escala da equipe (básico e avançado) ---------- */
  (function escalas() {
    const form = $('#esc-form'), out = $('#esc-out'), raiz = $('#t-escalas');
    const reg = C.limiteSemanal(hoje > '2026-12-16' ? hoje : '2026-12-16');
    const seg = new Date(); seg.setUTCDate(seg.getUTCDate() + ((8 - seg.getUTCDay()) % 7 || 7));
    const H = (dias, h) => [0, 1, 2, 3, 4, 5, 6].map((i) => (dias.includes(i) ? h : 0));
    const NEG = {
      loja: ['Loja (segunda a sábado, 10 h por dia)', H([0, 1, 2, 3, 4, 5], 10), 'comercio', '09:00'],
      shopping: ['Shopping ou loja de rua (todos os dias, 12 h)', H([0, 1, 2, 3, 4, 5, 6], 12), 'comercio', '10:00'],
      restaurante: ['Restaurante ou bar (todos os dias, 12 h)', H([0, 1, 2, 3, 4, 5, 6], 12), 'comercio', '11:00'],
      mercado: ['Mercado ou farmácia (todos os dias, 14 h)', H([0, 1, 2, 3, 4, 5, 6], 14), 'comercio', '07:00'],
      academia: ['Academia (todos os dias, 16 h)', H([0, 1, 2, 3, 4, 5, 6], 16), 'comercio', '06:00'],
      escritorio: ['Escritório ou indústria (segunda a sexta, 9 h)', H([0, 1, 2, 3, 4], 9), 'outros', '08:00'],
      h24: ['24 horas (portaria, vigilância, hospital)', H([0, 1, 2, 3, 4, 5, 6], 24), 'outros', '00:00']
    };
    const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    let modo = 'basico', dest = '5x2', ver = 'form';
    const val = (id) => $('#' + id, raiz);
    const hhmmMin = (t) => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
    const linhas = () => DIAS.map((d, i) => `<div class="dia" data-d="${i}"><label class="chk"><input type="checkbox" id="d-on-${i}"> <span>${d}</span></label><input type="time" id="d-a-${i}" aria-label="${d}: abre"><span class="as">às</span><input type="time" id="d-f-${i}" aria-label="${d}: fecha"></div>`).join('');
    form.innerHTML = `<h3>Sua equipe</h3>
      <p class="de">Hoje: <b>6x1</b> (6 dias de trabalho, 1 de folga)</p>
      <label>Quero migrar para</label>
      <div class="destb" role="group" aria-label="Escala de destino"><button type="button" data-dest="5x2" aria-pressed="true">5x2<small>5 dias de trabalho, 2 de folga</small></button><button type="button" data-dest="12x36" aria-pressed="false">12x36<small>12 horas de trabalho, 36 de descanso</small></button></div>
      <label for="e-atual">Quantas pessoas você tem hoje?</label><input type="number" inputmode="numeric" id="e-atual" value="4" min="0" step="1">
      <div class="bas"><label for="e-neg">Como o negócio funciona?</label><select id="e-neg">${Object.entries(NEG).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></div>
      <div class="adv"><label>Horário de cada dia</label><div class="dias">${linhas()}</div><label for="e-setor">Tipo de negócio</label><select id="e-setor"><option value="comercio">Comércio</option><option value="outros">Indústria, serviços e outros</option></select></div>
      <label for="e-pos">Quantas pessoas ao mesmo tempo?</label><input type="number" inputmode="numeric" id="e-pos" value="1" min="1" step="1">
      <div class="acoes"><button type="button" id="e-gerar">Gerar escala</button><button type="button" class="sec" id="e-limpa">Limpar</button></div>`;
    form.dataset.modo = modo;
    function carregaDia(k) { const v = NEG[k], ini = hhmmMin(v[3]); v[1].forEach((h, i) => { val(`d-on-${i}`).checked = h > 0; const f = (ini + h * 60) % 1440; val(`d-a-${i}`).value = v[3]; val(`d-f-${i}`).value = `${String(Math.floor(f / 60)).padStart(2, '0')}:${String(f % 60).padStart(2, '0')}`; }); val('e-setor').value = v[2]; }
    carregaDia('loja');
    function horasDia() {
      if (modo === 'basico') return NEG[val('e-neg').value][1].slice();
      return DIAS.map((_, i) => { if (!val(`d-on-${i}`).checked) return 0; let h = (hhmmMin(val(`d-f-${i}`).value) - hhmmMin(val(`d-a-${i}`).value)) / 60; if (h <= 0) h += 24; return Math.round(h * 4) / 4; });
    }
    const setor = () => (modo === 'basico' ? NEG[val('e-neg').value][2] : val('e-setor').value);
    function setDest(d) { dest = d; $$('button[data-dest]', form).forEach((b) => b.setAttribute('aria-pressed', b.dataset.dest === d)); }
    $$('button[data-dest]', form).forEach((b) => b.addEventListener('click', () => setDest(b.dataset.dest)));
    function setModo(m) {
      if (m === 'avancado' && modo === 'basico') carregaDia(val('e-neg').value);
      modo = m; form.dataset.modo = m;
      $$('button[data-modo]', raiz).forEach((b) => b.setAttribute('aria-pressed', b.dataset.modo === m));
      mostra('form');
    }
    $$('button[data-modo]', raiz).forEach((b) => b.addEventListener('click', () => setModo(b.dataset.modo)));
    function mostra(v) { ver = v; form.hidden = v !== 'form'; out.hidden = v !== 'out'; if (v === 'form') out.innerHTML = ''; }
    $('#e-limpa', form).addEventListener('click', () => { setDest('5x2'); val('e-atual').value = 4; val('e-pos').value = 1; val('e-neg').value = 'loja'; carregaDia('loja'); mostra('form'); });
    const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
    const hm = C.hm;
    function grade(pl) {
      const cab = DIAS.concat(DIAS).map((d, i) => `<span class="gh ${i % 7 === 6 ? 'dom' : ''}">${d[0]}</span>`).join('');
      const rows = pl.grade.map((g, i) => `<span class="gn">Pessoa ${i + 1}</span>${g.map((w, d) => `<span class="gc ${w ? 't' : 'f'} ${d % 7 === 6 ? 'dom' : ''}" title="${DIAS[d % 7]}: ${w ? 'trabalha' : 'folga'}"></span>`).join('')}`).join('');
      const cob = pl.cov.map((c, d) => `<span class="gc n ${c < pl.need[d] ? 'ruim' : ''}">${pl.need[d] ? c : '-'}</span>`).join('');
      return `<div class="grade"><span></span>${cab}${rows}<span class="gn">Por dia</span>${cob}</div><p class="small">Azul trabalha, bege folga. A grade vale para 2 semanas e se repete. "Por dia" mostra quantas pessoas trabalham em cada dia.</p>`;
    }
    function gera() {
      const atual = Math.max(0, Math.round(parseFloat(val('e-atual').value) || 0)), postos = Math.max(1, Math.round(parseFloat(val('e-pos').value) || 1));
      const hd = horasDia();
      if (!hd.some((h) => h > 0)) { alert_('Marque pelo menos um dia de funcionamento.'); return; }
      const p = { destino: dest, horasDia: hd, postos, setor: setor(), atual, absenteismo: 5, limite: reg };
      const r = C.caminhosMigracao(p), pl = r.base;
      const m = C.MODELOS[dest], B = C.analisaEscala({ trab: m.trab, folga: m.folga, horas: pl.horas, intervalo: m.intervalo, inicio: m.inicio, setor: p.setor, dataInicio: seg.toISOString().slice(0, 10), limite: reg });
      const probs = B.checks.filter((c) => c.nivel === 'erro');
      const falta = r.falta;
      const msg = falta > 0 ? `Faltam ${plural(falta, 'pessoa', 'pessoas')}` : r.sobra > 0 ? `Sobram ${plural(r.sobra, 'pessoa', 'pessoas')}` : 'Equipe na medida';
      const lab = { ok: 'OK', atencao: 'ATENÇÃO', erro: 'FORA DA LEI', info: 'AVISO' };
      const lista = (cs) => cs.map((c) => `<div class="chk-i"><span class="b ${c.nivel}">${lab[c.nivel]}</span><div><b>${esc(c.t)}</b><p>${esc(c.nota)}</p><small>${esc(c.base)}</small></div></div>`).join('');
      const nomeNeg = modo === 'basico' ? NEG[val('e-neg').value][0].split(' (')[0] : 'Horário próprio';
      out.innerHTML = `<div class="card resumo"><span><b>6x1 → ${dest}</b> · ${plural(atual, 'pessoa', 'pessoas')} · ${esc(nomeNeg)} · ${plural(postos, 'por vez', 'por vez')}</span><span class="acoes"><button type="button" id="o-refaz">Refazer</button><button type="button" class="sec" id="o-limpa">Limpar</button></span></div>
        <div class="card verdict ${falta > 0 ? 'atencao' : 'ok'}"><span class="vt">${falta > 0 ? 'FALTA GENTE' : 'EQUIPE OK'}</span>
          <div class="grande"><b>${pl.comReserva}</b><span>pessoas na ${dest}</span></div>
          <p class="linha">Você tem ${atual}. <b>${msg}.</b></p>
          <p class="mini">${pl.minimo} para cobrir a semana, mais ${pl.comReserva - pl.minimo} para férias e faltas.</p>
          <details class="expl"><summary>Como contamos</summary><p>Cada dia aberto precisa de turnos de ${hm(pl.horas)} (${dest}) para cobrir as horas de funcionamento, vezes as pessoas ao mesmo tempo. As folgas são distribuídas para cobrir todos os dias. Somamos 30 dias de férias por ano e 5% de faltas.</p></details></div>
        ${falta > 0 ? `<div class="card"><h3>${r.caminhos.length > 1 ? 'Caminhos possíveis' : 'Caminho'}</h3><div class="cams">${r.caminhos.map((c, i) => `<div class="cam ${c.cabe ? '' : 'parcial'}"><span class="num">${i + 1}</span><div><b>${esc(c.titulo)}</b><small>${esc(c.nota)}${c.cabe ? '' : ' Ainda não resolve.'}</small></div></div>`).join('')}</div></div>` : ''}
        <div class="card"><h3>Escala da equipe</h3><div class="fatos"><div><span>por dia</span><b>${hm(pl.horas)}</b></div><div><span>por semana</span><b>${hm(B.horasSemana)}</b></div><div><span>folgas por semana</span><b>${String(B.folgasSemana).replace('.', ',')}</b></div></div>${grade(pl)}</div>
        <details class="card expl"><summary>Como fazer a mudança</summary><ol class="passos">
          <li>Veja a convenção coletiva da categoria: ela pode ter regra própria.</li>
          <li>${dest === '12x36' ? 'A 12x36 exige acordo escrito (individual ou coletivo), art. 59-A da CLT.' : 'Combine por escrito com cada pessoa, sem prejuízo (art. 468 da CLT).'}</li>
          <li>Não reduza o salário: a lei nova mantém o mesmo salário com menos horas.</li>
          <li>Contrate antes da data da virada, se faltar gente.</li>
          <li>Entre a última jornada da 6x1 e a primeira da nova, dê pelo menos 35 horas de descanso.</li>
          <li>Garanta 2 folgas por semana, uma preferencialmente no domingo${p.setor === 'comercio' ? ' (comércio: domingo de folga pelo menos 1 vez a cada 3 semanas)' : ''}.</li></ol></details>
        <details class="card expl"><summary>A lei está cumprida?</summary>${probs.length ? lista(probs) : '<p>Sim: a escala escolhida respeita a regra de ' + reg + ' horas.</p>'}<p class="small">Veja todos os pontos no cabeçalho "Nova lei".</p>${lista(B.checks)}</details>
        <p class="small estim">Estimativa de apoio ao planejamento. Não substitui seu contador, advogado ou a convenção coletiva.</p>`;
      mostra('out');
      $('#o-refaz').addEventListener('click', () => mostra('form'));
      $('#o-limpa').addEventListener('click', () => { $('#e-limpa', form).click(); });
      out.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    const alert_ = (t) => { let e = $('#e-erro', form); if (!e) { e = document.createElement('p'); e.id = 'e-erro'; e.className = 'badt'; $('.acoes', form).before(e); } e.textContent = t; };
    $('#e-gerar', form).addEventListener('click', () => { const e = $('#e-erro', form); if (e) e.remove(); gera(); });
    setModo('basico');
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
  const SLUG = { liquido: 'salario-liquido', ferias: 'ferias', regras: 'regras-de-ferias', decimo: 'decimo-terceiro', rescisao: 'rescisao', seguro: 'seguro-desemprego', cltpj: 'clt-x-pj', escalas: 'escalas', extras: 'horas-extras', aposentadoria: 'aposentadoria', guias: 'cipa-e-inss' };
  const abas = $$('.tab');
  function abre(id, push) {
    if (!$(`#t-${id}`)) id = 'liquido';
    abas.forEach((b) => { const on = b.dataset.t === id; b.setAttribute('aria-selected', on); });
    $$('.panel').forEach((p) => { p.hidden = p.id !== `t-${id}`; });
    if (push) history.replaceState(null, '', SLUG[id] ? '/' + SLUG[id] + '/' : '#' + id);
  }
  abas.forEach((b) => b.addEventListener('click', () => abre(b.dataset.t, true)));
  abre(document.body.dataset.t || location.hash.slice(1) || 'liquido');
  window.addEventListener('hashchange', () => abre(location.hash.slice(1)));
})();
