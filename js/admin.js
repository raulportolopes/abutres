/* =====================================================================
   PAINEL DA DIRETORIA
   Aprova cadastros de sócios e empresas aliadas, acompanha alertas de SOS
   e consulta a lista de sócios. Hoje usa o localStorage do aparelho;
   em produção, as mesmas ações viram consultas no Supabase com RLS
   (só usuários com papel "diretoria" da sede enxergam esses dados).
   ===================================================================== */
const CADASTROS_DEMO = [
  { id: 1, nome: 'Carlos Eduardo Prado', apelido: 'Corisco', cpf: '123.456.789-09', cel: '(16) 90000-1101', email: 'corisco@exemplo.com', sede: 'Sede Ribeirão Preto', grad: 'Prospect', ano: '2025', moto: 'Harley Iron 883', enviadoEm: '2026-12-01T19:20:00', status: 'pendente', demo: true },
  { id: 2, nome: 'Anderson Luiz Ferraz', apelido: 'Brasa', cpf: '987.654.321-00', cel: '(16) 90000-1102', email: 'brasa@exemplo.com', sede: 'Sede Ribeirão Preto', grad: 'Full Patch', ano: '2019', moto: 'Shadow 750', enviadoEm: '2026-11-30T08:45:00', status: 'pendente', demo: true },
  { id: 3, nome: 'Rogério Santana', apelido: 'Muralha', cpf: '111.444.777-35', cel: '(16) 90000-1103', email: 'muralha@exemplo.com', sede: 'Nômades', grad: 'Hang Around', ano: '2026', moto: 'Bandit 650', enviadoEm: '2026-11-28T21:10:00', status: 'pendente', demo: true }
];
const SOS_DEMO = [
  { timestamp: '2026-12-02T18:42:00', member: { apelido: 'Tiago "Lobo"', sede: 'Sede Ribeirão Preto' }, medical: { tipoSanguineo: 'A+' }, location: { maps_url: 'https://maps.google.com/?q=-21.2089,-47.7860', address: 'Anel Viário, km 12, Ribeirão Preto' }, nearby: [{ nome: 'Diego "Faísca"' }, { nome: 'Rafael "Mudo"' }], demo: true },
  { timestamp: '2026-11-29T07:15:00', member: { apelido: 'Edson "Velho"', sede: 'Sede Ribeirão Preto' }, medical: { tipoSanguineo: 'O-' }, location: { maps_url: 'https://maps.google.com/?q=-21.1406,-47.9907', address: 'SP-330, Cravinhos' }, nearby: [], atendido: true, demo: true }
];
const SOCIOS_DEMO = [
  { apelido: 'Sócio Teste', nome: 'Ivan Rodrigues da Silva', grad: 'Full Patch', mat: 'ABT-RP-0413', em_dia: true },
  { apelido: 'Faísca', nome: 'Diego Martins', grad: 'Full Patch', mat: 'ABT-RP-0388', em_dia: true },
  { apelido: 'Lobo', nome: 'Tiago Nogueira', grad: 'Full Patch', mat: 'ABT-RP-0201', em_dia: false },
  { apelido: 'Mudo', nome: 'Rafael Costa', grad: 'Prospect', mat: 'ABT-RP-0517', em_dia: true },
  { apelido: 'Velho', nome: 'Edson Pereira', grad: 'Fundador', mat: 'ABT-RP-0002', em_dia: true },
  { apelido: 'Gaiola', nome: 'Juninho Alves', grad: 'Full Patch', mat: 'ABT-RP-0466', em_dia: false },
  { apelido: 'Graxa', nome: 'Roberto Lima', grad: 'Full Patch', mat: 'ABT-RP-0290', em_dia: true }
];

let ADM_ABA = 'cadastros';
const admGet = {
  cadastros() { if (!store.get('cadastros_demo', false)) { store.set('cadastros', [...CADASTROS_DEMO, ...store.get('cadastros', [])]); store.set('cadastros_demo', true) } return store.get('cadastros', []) },
  sos() { return [...store.get('sos_log', []), ...SOS_DEMO] }
};
const quando = iso => { const d = new Date(iso); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) + ' · ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) };
const iniciais = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();

async function startAdmin(u) {
  const quem = u || (USUARIOS_TESTE.find(t => t.perfil === 'admin') || {}).dados || {};
  if (quem.sede) $('#admSede').textContent = quem.sede;
  if (quem.cargo) $('#admQuem').textContent = `${quem.cargo} · ${quem.nome}`;
  BIZ = await api.listBiz();
  TELAS.forEach(t => $('#' + t).classList.add('hidden'));
  $('#shell').classList.add('hidden'); $('#admin').classList.remove('hidden');
  window.scrollTo({ top: 0 });
  renderAdmin();
}
function renderAdmin() {
  const cad = admGet.cadastros(), pend = cad.filter(c => c.status === 'pendente');
  const bizPend = BIZ.filter(b => b.status === 'pendente'), bizOk = BIZ.filter(b => !b.status || b.status === 'aprovado');
  const sos = admGet.sos(), sosAbertos = sos.filter(a => !a.atendido && !store.get('sos_atendidos', []).includes(a.timestamp));
  $('#admStats').innerHTML = [
    ['2.8 mil', 'Sócios ativos'], [pend.length, 'Cadastros na fila'], [bizOk.length, 'Aliados ativos'], [sosAbertos.length, 'SOS em aberto']
  ].map(([n, l], i) => `<div class="adm-num ${i === 3 && sosAbertos.length ? 'alerta' : ''}"><b class="tit">${n}</b><span>${l}</span></div>`).join('');
  document.querySelectorAll('#admAbas .chip').forEach(c => {
    c.classList.toggle('on', c.dataset.aba === ADM_ABA);
    const n = { cadastros: pend.length, empresas: bizPend.length, sos: sosAbertos.length }[c.dataset.aba];
    c.innerHTML = c.textContent.replace(/\s*\d+$/, '') + (n ? ` <em class="bolinha">${n}</em>` : '');
  });
  const L = $('#admLista');
  if (ADM_ABA === 'cadastros') {
    L.innerHTML = pend.length ? pend.map(c => `
      <article class="adm-card">
        <div class="adm-pessoa">${c.foto ? `<img src="${c.foto}" alt="">` : `<span class="ini">${iniciais(c.nome)}</span>`}
          <div><b class="tit">${esc(c.apelido)}</b><span>${esc(c.nome)}</span><small class="rot">${quando(c.enviadoEm)}</small></div></div>
        <dl class="adm-dados">
          <div><dt>CPF</dt><dd>${esc(String(c.cpf).replace(/^(\d{3})\.\d{3}\.\d{3}/, '$1.•••.•••'))}</dd></div>
          <div><dt>Sede</dt><dd>${esc(c.sede)}</dd></div>
          <div><dt>Graduação</dt><dd>${esc(c.grad)}</dd></div>
          <div><dt>No clube desde</dt><dd>${esc(c.ano)}</dd></div>
          <div><dt>Moto</dt><dd>${esc(c.moto || '—')}</dd></div>
          <div><dt>Celular</dt><dd>${esc(c.cel)}</dd></div>
        </dl>
        <div class="dois"><button class="btn btn-linha btn-sm" data-cad="${c.id}" data-acao="recusado">Recusar</button><button class="btn btn-cromo btn-sm" data-cad="${c.id}" data-acao="aprovado">Aprovar</button></div>
      </article>`).join('') : '<div class="vazio">Nenhum cadastro esperando. Fila zerada.</div>';
  }
  if (ADM_ABA === 'empresas') {
    L.innerHTML = (bizPend.length ? bizPend.map(b => `
      <article class="adm-card">
        <div class="adm-pessoa">${b.foto ? `<img class="quadrado" src="${b.foto}" alt="">` : `<span class="ini">${iniciais(b.nome)}</span>`}
          <div><b class="tit">${esc(b.nome)}</b><span>${esc(b.cat)} · ${esc(b.cidade)}</span><small class="rot">Enviada por ${esc(b.autor || b.dono)}</small></div></div>
        <p class="small prata" style="margin:12px 0">${esc(b.desc)}</p>
        <div class="cupom" style="margin-bottom:12px"><span>${esc(b.beneficio)}</span></div>
        <div class="dois"><button class="btn btn-linha btn-sm" data-biz="${b.id}" data-acao="recusado">Recusar</button><button class="btn btn-cromo btn-sm" data-biz="${b.id}" data-acao="aprovado">Publicar</button></div>
      </article>`).join('') : '<div class="vazio">Nenhuma empresa esperando aprovação.</div>')
      + `<h3 class="adm-sub">No ar (${bizOk.length})</h3>` + bizOk.map(b => `<div class="adm-linha"><span>${esc(b.nome)}</span><small>${esc(b.cidade)}</small></div>`).join('');
  }
  if (ADM_ABA === 'sos') {
    const at = store.get('sos_atendidos', []);
    L.innerHTML = sos.length ? sos.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).map(a => {
      const ok = a.atendido || at.includes(a.timestamp);
      return `<article class="adm-card sos-card ${ok ? 'ok' : ''}">
        <div class="sos-topo"><span class="selo-sos">${ok ? 'Atendido' : 'Em aberto'}</span><small class="rot">${quando(a.timestamp)}</small></div>
        <b class="tit" style="font-size:22px">${esc(a.member.apelido || a.member.nome)}</b>
        <p class="small prata">${esc(a.location ? (a.location.address || 'Posição no mapa') : 'Sem GPS')} · Sangue <b style="color:var(--branco)">${esc(a.medical.tipoSanguineo)}</b></p>
        <p class="small cinza" style="margin:6px 0 12px">${a.nearby && a.nearby.length ? 'Irmãos por perto: ' + a.nearby.map(n => esc(n.nome)).join(', ') : 'Nenhum irmão no raio'}</p>
        <div class="dois">${a.location ? `<a class="btn btn-linha btn-sm" href="${esc(a.location.maps_url)}" target="_blank" rel="noopener">Ver no mapa</a>` : '<span></span>'}
          ${ok ? '<span></span>' : `<button class="btn btn-cromo btn-sm" data-sos="${esc(a.timestamp)}">Marcar atendido</button>`}</div>
      </article>` }).join('') : '<div class="vazio">Nenhum alerta.</div>';
  }
  if (ADM_ABA === 'socios') {
    L.innerHTML = `<div class="busca" style="margin-bottom:12px"><input class="input" id="admBusca" placeholder="Nome, apelido ou matrícula"></div><div id="admSocios"></div>
      <p class="small cinza" style="text-align:center;margin-top:14px">Mostrando uma amostra. Em produção, a lista vem do banco com os 2.800 sócios.</p>`;
    const pinta = () => { const q = $('#admBusca').value.toLowerCase();
      $('#admSocios').innerHTML = SOCIOS_DEMO.filter(s => !q || [s.apelido, s.nome, s.mat].join(' ').toLowerCase().includes(q)).map(s => `
        <div class="adm-linha"><span><b>${esc(s.apelido)}</b> · ${esc(s.nome)}<br><small class="cinza">${esc(s.mat)} · ${esc(s.grad)}</small></span><em class="mens ${s.em_dia ? '' : 'atraso'}">${s.em_dia ? 'Em dia' : 'Atrasado'}</em></div>`).join('') || '<div class="vazio">Ninguém com esse nome.</div>' };
    $('#admBusca').oninput = pinta; pinta();
  }
}
$('#admAbas').onclick = e => { const c = e.target.closest('.chip'); if (!c) return; ADM_ABA = c.dataset.aba; renderAdmin() };
$('#admLista').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.cad) {
    const l = admGet.cadastros(), c = l.find(x => String(x.id) === b.dataset.cad); if (!c) return;
    c.status = b.dataset.acao; store.set('cadastros', l); renderAdmin();
    toast(c.status === 'aprovado' ? `${c.apelido} aprovado. Ele recebe o aviso para entrar.` : `Cadastro de ${c.apelido} recusado.`);
  }
  if (b.dataset.biz) {
    const x = BIZ.find(y => String(y.id) === b.dataset.biz); if (!x) return;
    x.status = b.dataset.acao; await api.saveBiz(BIZ); renderAdmin();
    toast(x.status === 'aprovado' ? `${x.nome} publicada nos aliados.` : `${x.nome} recusada.`);
  }
  if (b.dataset.sos) { const at = store.get('sos_atendidos', []); at.push(b.dataset.sos); store.set('sos_atendidos', at); renderAdmin(); toast('Alerta marcado como atendido') }
};
$('#admSair').onclick = () => { sessao.set(null); history.replaceState(null, '', location.pathname); location.reload() };
if (sessao.get() === 'admin') startAdmin();
