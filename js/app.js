/* =====================================================================
   ARMAZENAMENTO (camada pronta para trocar por Supabase)
   ===================================================================== */
const store = {
  get(k, d) { try { const v = localStorage.getItem('abt_' + k); return v ? JSON.parse(v) : d } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem('abt_' + k, JSON.stringify(v)) } catch (e) { } }
};
// sessão vale só enquanto o app está aberto: ao abrir de novo, começa no login
const sessao = {
  get() { try { return sessionStorage.getItem('abt_session') } catch (e) { return null } },
  set(v) { try { v ? sessionStorage.setItem('abt_session', v) : sessionStorage.removeItem('abt_session') } catch (e) { } }
};
try { localStorage.removeItem('abt_session') } catch (e) { }   // limpa a sessão antiga, que ficava salva para sempre
const api = {
  async login(user, pass, perfil = 'socio') {
    if (CONFIG.MODO_TESTE) {
      const norm = v => String(v).trim().toLowerCase().replace(/[.\-\s]/g, '');
      const u = USUARIOS_TESTE.find(t => t.login.some(l => norm(l) === norm(user)));
      if (u && u.senha === pass) {
        if (u.perfil !== perfil) throw new Error(perfil === 'admin' ? 'Esse usuário é de sócio. Toque em "Sócio" para entrar.' : 'Esse usuário é da diretoria. Toque em "Diretoria" para entrar.');
        sessao.set(perfil === 'admin' ? 'admin' : 'demo'); return u.dados;
      }
      if (u) throw new Error('Senha não confere.');
    }
    if (CONFIG.SUPABASE_URL && window.supabase) {
      const sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
      const email = user.includes('@') ? user : await resolveCpf(user);
      const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) throw new Error('CPF/e-mail ou senha não conferem.');
      return data.user;
    }
    throw new Error(perfil === 'admin' ? 'O login da diretoria ainda não foi ligado. Use o painel de demonstração.' : 'O login dos associados ainda não foi ligado. Por enquanto, entre na demonstração.');
  },
  async listBiz() { return store.get('biz2', null) || BIZ },
  async saveBiz(l) { store.set('biz2', l) },
  async listJobs() { return store.get('jobs2', null) || JOBS },
  async saveJobs(l) { store.set('jobs2', l) },
  async listCases() { return store.get('cases2', null) || DEFAULT_CASES },
  async saveCases(l) { store.set('cases2', l) },
  async getMed() { return store.get('med', null) || DEFAULT_MED },
  async saveMed(m) { store.set('med', m) },
  async irmaosPerto(lat, lng) {
    // Produção: consulta no servidor só de quem compartilha localização
    return IRMAOS.map(i => ({ ...i, km: distKm(lat, lng, i.lat, i.lng) }))
      .filter(i => i.km <= CONFIG.RAIO_IRMAOS_KM).sort((a, b) => a.km - b.km);
  }
};
async function resolveCpf() { throw new Error('Login por CPF precisa da consulta no Supabase.') }

let USER = null, MED = null, CASES = [], bizCat = 'Todas', jobType = 'Todas', caseArea = AREAS[0], caseFiles = [];

/* =====================================================================
   UTIL
   ===================================================================== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = iso => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}` };
const fmtPhone = p => { const d = p.replace(/\D/g, '').replace(/^55/, ''); return d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : p };
const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function distKm(a, b, c, d) {
  const R = 6371, r = x => x * Math.PI / 180, dLat = r(c - a), dLng = r(d - b);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// reduz a foto antes de guardar (lado maior = max px) e devolve um dataURL
function reduzImagem(file, max = 320, tipo = 'image/jpeg') {
  return new Promise((ok, erro) => {
    const r = new FileReader();
    r.onerror = erro;
    r.onload = () => { const im = new Image(); im.onerror = erro; im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const x = c.getContext('2d'); if (tipo === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height) }
      x.drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL(tipo, .85));
    }; im.src = r.result };
    r.readAsDataURL(file);
  });
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600) }
const ICONS = {
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  case: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.8-1.1-4.6-4-4.8-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.6 2.1 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 .9c.3.1.5.2.5.3.1.1.1.7-.1 1.4z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  ticket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9a3 3 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a3 3 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z"/><path d="M14 5v14" stroke-dasharray="2 2"/></svg>'
};
document.querySelectorAll('.ico-wa').forEach(e => e.outerHTML = ICONS.wa);

/* =====================================================================
   LOGIN
   ===================================================================== */
let PERFIL = 'socio';
function setPerfil(p) {
  PERFIL = p; const adm = p === 'admin';
  document.querySelectorAll('.perfil [data-perfil]').forEach(b => { const on = b.dataset.perfil === p; b.classList.toggle('on', on); b.setAttribute('aria-selected', on) });
  $('#login').classList.toggle('modo-admin', adm);
  $('#lgBtn').textContent = adm ? 'Entrar no painel' : 'Entrar';
  $('#lgSub').classList.toggle('hidden', !adm);
  $('#lgUserLbl').textContent = adm ? 'E-mail da diretoria' : 'CPF ou e-mail';
  $('#lgUser').placeholder = adm ? 'secretaria@abutres.com.br' : '000.000.000-00';
  
  $('#lgErr').classList.add('hidden');
}
$('.perfil').onclick = e => { const b = e.target.closest('[data-perfil]'); if (b) setPerfil(b.dataset.perfil) };
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#lgErr'); err.classList.add('hidden');
  try {
    const u = await api.login($('#lgUser').value.trim(), $('#lgPass').value, PERFIL);
    if (PERFIL === 'admin') startAdmin(u); else startApp({ ...DEMO_USER, ...u });
  } catch (ex) { err.textContent = ex.message; err.classList.remove('hidden') }
});
$('#lgDemo').onclick = () => {
  if (PERFIL === 'admin') { sessao.set('admin'); startAdmin() }
  else { sessao.set('demo'); startApp(DEMO_USER) }
};
$('#logoutBtn').onclick = () => { sessao.set(null); history.replaceState(null, '', location.pathname); location.reload() };
$('#esqueciBtn').onclick = () => toast('Peça ao secretário da sede para gerar uma senha nova.');

/* telas de entrada, login e cadastro */
const TELAS = ['login', 'cadastro'];
function auth(tela) {
  TELAS.forEach(t => $('#' + t).classList.toggle('hidden', t !== tela));
  if (tela === 'cadastro') { $('#cadForm').classList.remove('hidden'); $('#cadOk').classList.add('hidden') }
  window.scrollTo({ top: 0 });
  const f = $('#' + tela + ' input'); if (f && tela !== 'login' && matchMedia('(pointer:fine)').matches) f.focus({ preventScroll: true });
}
document.addEventListener('click', e => { const t = e.target.closest('[data-auth]'); if (t) { e.preventDefault(); auth(t.dataset.auth) } });

/* ---------- CADASTRO ---------- */
const soDig = s => s.replace(/\D/g, '');
const mascaraCpf = v => { const d = soDig(v).slice(0, 11); return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2') };
const mascaraCel = v => { const d = soDig(v).slice(0, 11); if (d.length <= 2) return d; if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`; return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` };
function cpfValido(c) {
  c = soDig(c); if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  for (let t = 9; t < 11; t++) { let s = 0; for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i); if (((s * 10) % 11) % 10 !== +c[t]) return false }
  return true;
}
$('#cdCpf').oninput = e => e.target.value = mascaraCpf(e.target.value);
$('#cdCel').oninput = e => e.target.value = mascaraCel(e.target.value);
$('#lgUser').oninput = e => { const v = e.target.value; if (/^[\d.\-]+$/.test(v)) e.target.value = mascaraCpf(v) };
$('#cdSede').innerHTML = SEDES.map(s => `<option>${esc(s)}</option>`).join('');
$('#cdGrad').innerHTML = GRADUACOES.map(g => `<option ${g === 'Full Patch' ? 'selected' : ''}>${esc(g)}</option>`).join('');
let cdFotoUrl = null;
$('#cdFoto').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  reduzImagem(f, 360).then(u => { cdFotoUrl = u; $('#cdFotoPrev').innerHTML = `<img src="${u}" alt="Sua foto">` }).catch(() => toast('Não deu para abrir essa imagem.'));
};
$('#signupForm').onsubmit = e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target)), err = $('#cdErr'), falha = (m, campo) => { err.textContent = m; err.classList.remove('hidden'); if (campo) $(campo).focus(); return false };
  err.classList.add('hidden');
  if (!f.nome.trim() || f.nome.trim().split(/\s+/).length < 2) return falha('Escreva seu nome completo.', '#cdNome');
  if (!f.apelido.trim()) return falha('Qual é o seu nome de estrada?', '#cdApelido');
  if (!cpfValido(f.cpf)) return falha('Esse CPF não confere. Confira os números.', '#cdCpf');
  if (!f.nasc) return falha('Informe sua data de nascimento.', '#cdNasc');
  if (soDig(f.cel).length < 10) return falha('Confira o celular com DDD.', '#cdCel');
  if (!/^\S+@\S+\.\S+$/.test(f.email)) return falha('Confira o e-mail.', '#cdEmail');
  const ano = +f.ano; if (!(ano >= 1980 && ano <= new Date().getFullYear())) return falha('Ano de entrada no clube inválido.', '#cdAno');
  if (f.senha.length < 8) return falha('A senha precisa de pelo menos 8 caracteres.', '#cdSenha');
  if (f.senha !== $('#cdSenha2').value) return falha('As duas senhas estão diferentes.', '#cdSenha2');
  if (!$('#cdLgpd').checked) return falha('Para continuar, aceite o uso dos seus dados pelo clube.', '#cdLgpd');
  // Produção: criar o usuário no Supabase com status "pendente" e avisar o secretário da sede
  const pend = store.get('cadastros', []); delete f.senha;
  pend.push({ ...f, gps: $('#cdGps').checked, foto: cdFotoUrl, id: Date.now(), enviadoEm: new Date().toISOString(), status: 'pendente' }); store.set('cadastros', pend);
  $('#cadOkTxt').textContent = `${f.apelido.trim()}, o secretário da ${f.sede} vai conferir seus dados. Quando liberar, você recebe um aviso no WhatsApp ${f.cel}.`;
  $('#cadForm').classList.add('hidden'); $('#cadOk').classList.remove('hidden'); window.scrollTo({ top: 0 });
  e.target.reset(); cdFotoUrl = null;
};

async function startApp(user) {
  USER = user; MED = await api.getMed(); CASES = await api.listCases();
  BIZ = await api.listBiz(); JOBS = await api.listJobs();
  TELAS.forEach(t => $('#' + t).classList.add('hidden')); $('#shell').classList.remove('hidden');
  $('#barSede').textContent = (USER.cidade || '').split(' ')[0];
  renderHome(); renderBizFilters(); renderBiz(); renderJobFilters(); renderJobs(); renderJuridico(); renderCard();
  const h = location.hash.slice(1); go(h && document.getElementById('v-' + h) ? h : 'home');
}

/* =====================================================================
   NAVEGAÇÃO
   ===================================================================== */
function go(tab) {
  const v = document.getElementById('v-' + tab); if (!v) return;
  document.querySelectorAll('.view').forEach(x => x.classList.toggle('active', x === v));
  document.querySelectorAll('.nav button').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('active', on); b.toggleAttribute('aria-current', on) });
  history.replaceState(null, '', '#' + tab); window.scrollTo({ top: 0 });
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-go],[data-modal]'); if (!t) return;
  if (t.dataset.tab) go(t.dataset.tab);
  else if (t.dataset.go) go(t.dataset.go);
  else if (t.dataset.modal) openModal(t.dataset.modal);
});
addEventListener('hashchange', () => { if (USER) go(location.hash.slice(1) || 'home') });

/* =====================================================================
   INÍCIO
   ===================================================================== */
function renderHome() {
  $('#hAvatar').src = USER.foto;
  $('#hGreet').textContent = `Salve, ${USER.apelidoEstrada || USER.apelido}`;
  $('#hSede').textContent = USER.sede;
  $('#newsList').innerHTML = NEWS.map((n, i) => `
    <article class="card aviso entra" style="--i:${i + 4}">
      <div class="data"><b>${esc(n.dia)}</b><span>${esc(n.mes)}</span></div>
      <div><span class="tag">${esc(n.tag)}</span>
        <h3>${esc(n.titulo)}</h3><p>${esc(n.texto)}</p>
        <div class="por rot">${esc(n.autor)}</div></div>
    </article>`).join('');
}

/* ---------- SOS: conta-giros, segurar 3 segundos ---------- */
(function () {
  // marcas do mostrador
  const g = $('#giroMarcas'); let s = '';
  for (let i = 0; i <= 30; i++) {
    const a = Math.PI + (i / 30) * Math.PI, forte = i % 10 === 0, r1 = forte ? 100 : 106, r2 = 114;
    const x1 = 150 + r1 * Math.cos(a), y1 = 150 + r1 * Math.sin(a), x2 = 150 + r2 * Math.cos(a), y2 = 150 + r2 * Math.sin(a);
    s += `<line class="marca${forte ? ' forte' : ''}${i >= 25 ? ' zona' : ''}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    if (forte) { const rx = 150 + 132 * Math.cos(a), ry = 150 + 132 * Math.sin(a) + 4; s += `<text class="num" x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" text-anchor="middle">${i / 10}</text>` }
  }
  g.innerHTML = s;

  const btn = $('#sosBtn'), prog = $('#giroProg'), agulha = $('#giroAgulha'), timer = $('#sosTimer'), lbl = $('#sosLbl');
  const HOLD = 3000; let start = 0, raf = 0, active = false, last = -1;
  function pinta(p) {
    prog.setAttribute('stroke-dasharray', `${(p * 100).toFixed(2)} 100`);
    agulha.style.transform = `rotate(${-90 + p * 180}deg)`;
  }
  function volta() {
    // agulha cai suave de volta ao zero
    const from = last < 0 ? 0 : last, t0 = performance.now();
    if (reduz() || from === 0) { pinta(0); return }
    (function f(now) { const k = Math.min((now - t0) / 350, 1), p = from * (1 - (1 - (1 - k) ** 3)); pinta(p); if (k < 1 && !active) requestAnimationFrame(f) })(t0);
  }
  function reset() { active = false; cancelAnimationFrame(raf); btn.classList.remove('segurando'); timer.textContent = '3.0s'; lbl.textContent = 'SEGURE'; volta(); last = -1 }
  function tick(now) {
    if (!active) return;
    const p = Math.min((now - start) / HOLD, 1); last = p;
    pinta(p); timer.textContent = Math.max(0, (HOLD - (now - start)) / 1000).toFixed(1) + 's';
    if (p >= 1) { active = false; btn.classList.remove('segurando'); if (navigator.vibrate) navigator.vibrate([200, 80, 200]); triggerSOS(); setTimeout(() => { last = 1; volta(); last = -1; timer.textContent = '3.0s'; lbl.textContent = 'SEGURE' }, 600); return }
    raf = requestAnimationFrame(tick);
  }
  function down(e) { e.preventDefault(); if (active) return; active = true; start = performance.now(); btn.classList.add('segurando'); lbl.textContent = 'SEGURANDO'; if (navigator.vibrate) navigator.vibrate(40); raf = requestAnimationFrame(tick) }
  function up() { if (active) { reset(); toast('Segure por 3 segundos para acionar') } }
  btn.addEventListener('pointerdown', down);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, up));
  btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) down(e) });
  btn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') up() });
})();

function triggerSOS() {
  openSheet(`<div class="pegador"></div>
    <div class="alerta-sos">${ICONS.pin}<div><b>SOS acionado</b><span class="small">Pegando sua localização</span></div></div>
    <div class="girando"></div><p class="muted small" style="text-align:center">Deixe o GPS ligado. Leva poucos segundos.</p>`, { lock: true });
  if (!navigator.geolocation) { sosResult(null, 'Este aparelho não tem GPS disponível.'); return }
  navigator.geolocation.getCurrentPosition(
    pos => sosResult(pos),
    err => sosResult(null, { 1: 'A localização está bloqueada. Libere o GPS para o app nas configurações.', 2: 'Não deu para achar sua posição agora.', 3: 'O GPS demorou demais para responder.' }[err.code] || err.message),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

async function sosResult(pos, error) {
  const lat = pos ? pos.coords.latitude : null, lng = pos ? pos.coords.longitude : null, acc = pos ? Math.round(pos.coords.accuracy) : null;
  const maps = pos ? `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}` : '';
  const irmaos = pos ? await api.irmaosPerto(lat, lng) : [];
  const payload = {
    event: 'sos.triggered', version: 1, timestamp: new Date().toISOString(),
    member: { id: USER.id, nome: USER.nome, apelido: USER.apelidoEstrada, sede: USER.sede, graduacao: USER.graduacao },
    medical: { tipoSanguineo: MED.sangue, alergias: MED.alergias, medicamentos: MED.medicamentos, obs: MED.obs, contatoEmergencia: { nome: MED.contatoNome, parentesco: MED.contatoRel, telefone: MED.contatoTel } },
    location: pos ? { lat, lng, accuracy_m: acc, maps_url: maps, address: pos.demo ? CONFIG.LOCAL_DEMO.nome : null } : null,
    location_error: pos ? null : String(error),
    nearby: irmaos.map(i => ({ nome: i.nome, km: +i.km.toFixed(1), motoboy: i.motoboy })),
    device: { online: navigator.onLine, battery: null }
  };
  try { if (navigator.getBattery) { const b = await navigator.getBattery(); payload.device.battery = Math.round(b.level * 100) } } catch (e) { }

  const buildMsg = () => [
    '*SOS ESTRADA · ABUTRES MC*', '',
    `*Irmão:* ${USER.apelidoEstrada} (${USER.nome})`,
    `*Sede:* ${USER.sede}`,
    `*Sangue:* ${MED.sangue}`,
    MED.alergias.length ? `*Alergias:* ${MED.alergias.join(', ')}` : null,
    pos ? `*Onde:* ${maps}` : '*Onde:* GPS não pegou, vou mandar por mensagem',
    payload.location && payload.location.address ? `*Endereço aprox.:* ${payload.location.address}` : null,
    `*Família:* ${MED.contatoNome} (${MED.contatoRel}) ${fmtPhone(MED.contatoTel)}`,
    `*Hora:* ${new Date().toLocaleString('pt-BR')}`, '',
    'Preciso de apoio agora.'
  ].filter(Boolean).join('\n');
  const msgIrmao = i => `Salve ${i.nome}, aqui é o ${USER.apelidoEstrada} (${USER.sede}). Sofri um acidente e estou a ${i.km.toFixed(1)} km de você. Consegue vir? ${maps}`;

  const render = () => {
    const wa = `https://wa.me/${CONFIG.WHATS_DIRETORIA}?text=${encodeURIComponent(buildMsg())}`;
    const lista = irmaos.length ? irmaos.slice(0, 5).map(i => `
      <div class="irmao"><div class="km">${i.km < 10 ? i.km.toFixed(1) : Math.round(i.km)}<small>KM</small></div>
        <div class="q"><b>${esc(i.nome)}</b><span>${esc(i.moto)}</span></div>
        <a href="https://wa.me/${esc(i.whats)}?text=${encodeURIComponent(msgIrmao(i))}" target="_blank" rel="noopener" aria-label="Chamar ${esc(i.nome)} no WhatsApp">${ICONS.wa}</a></div>`).join('')
      : `<p class="small muted">Nenhum irmão com localização ligada num raio de ${CONFIG.RAIO_IRMAOS_KM} km.</p>`;
    $('#sheet').innerHTML = `<div class="pegador"></div>
      <div class="folha-cab" style="margin-bottom:10px"><span class="rot" style="color:var(--prata)">SOS Estrada</span><button class="fechar" onclick="closeModal(true)" aria-label="Fechar">${ICONS.x}</button></div>
      <div class="alerta-sos">${ICONS.pin}<div><b>Emergência registrada</b><span class="small">${pos ? `Precisão de uns ${acc} m${pos.demo ? ' (local de demonstração)' : ''}` : esc(error)}</span></div></div>
      ${pos ? `<div class="coords"><div><small>Latitude</small><b>${lat.toFixed(6)}</b></div><div><small>Longitude</small><b>${lng.toFixed(6)}</b></div></div>
      <div class="endereco"><small>Endereço aproximado</small><span id="sosAddr">${payload.location.address ? esc(payload.location.address) : '<span class="dim">Procurando o endereço</span>'}</span></div>`
        : `<div class="endereco"><small>Localização</small>Sem GPS. Mande o alerta mesmo assim e escreva onde você está.<div class="dois" style="margin-top:10px"><button class="btn btn-linha btn-sm" onclick="triggerSOS()">Tentar de novo</button><button class="btn btn-linha btn-sm" onclick="sosDemo()">Usar local demo</button></div></div>`}
      <div class="pilha">
        <a class="btn btn-branco" href="${wa}" target="_blank" rel="noopener">${ICONS.wa} Avisar a diretoria no WhatsApp</a>
        <div class="dois"><a class="btn btn-cromo" href="tel:192">${ICONS.phone} SAMU 192</a><a class="btn btn-cromo" href="tel:191">${ICONS.phone} PRF 191</a></div>
        ${pos ? `<a class="btn btn-linha btn-sm" href="${maps}" target="_blank" rel="noopener">Abrir no Google Maps</a>` : ''}
      </div>
      ${pos ? `<div class="irmaos"><div class="cab-ir"><h3>Irmãos por perto</h3><span class="rot cinza">até ${CONFIG.RAIO_IRMAOS_KM} km</span></div>${lista}
        <p class="nota">Aparecem só os irmãos que deixaram a localização ligada no app. Toque no verde para chamar no WhatsApp.</p></div>` : ''}
      <details class="payload"><summary>Dados do alerta (para o servidor)</summary><pre>${esc(JSON.stringify(payload, null, 2))}</pre></details>
      <div class="hookst" id="hookSt"></div>`;
  };
  render();
  dispatchSOS(payload);

  if (pos && !pos.demo) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=pt-BR&zoom=17`);
      const j = await r.json(); const a = j.address || {};
      payload.location.address = [a.road, a.house_number, a.suburb || a.neighbourhood, a.city || a.town || a.village, a.state].filter(Boolean).join(', ') || j.display_name || null;
    } catch (e) { payload.location.address = null }
    if (!payload.location.address) payload.location.address = 'Endereço não encontrado. Use o link do mapa.';
    if ($('#sheet .alerta-sos')) { const st = $('#hookSt').innerHTML; render(); $('#hookSt').innerHTML = st }
  }
}
function sosDemo() { if (!$('#overlay').classList.contains('open')) openSheet('', { lock: true }); sosResult({ coords: { latitude: CONFIG.LOCAL_DEMO.lat, longitude: CONFIG.LOCAL_DEMO.lng, accuracy: 12 }, demo: true }) }

async function dispatchSOS(payload) {
  window.dispatchEvent(new CustomEvent('abutres:sos', { detail: payload }));
  const log = store.get('sos_log', []); log.unshift(payload); store.set('sos_log', log.slice(0, 20));
  const st = () => $('#hookSt');
  if (!CONFIG.SOS_WEBHOOK_URL) { if (st()) st().textContent = 'Alerta salvo neste aparelho. O envio automático liga quando o servidor estiver configurado.'; return }
  try {
    const r = await fetch(CONFIG.SOS_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (st()) st().innerHTML = r.ok ? '<span style="color:var(--branco)">Alerta entregue ao servidor da diretoria.</span>' : 'O servidor não respondeu (' + r.status + '). Use o WhatsApp.';
  } catch (e) {
    const q = store.get('sos_queue', []); q.push(payload); store.set('sos_queue', q);
    if (st()) st().textContent = 'Sem internet. O alerta fica guardado e sai quando a conexão voltar. Use o WhatsApp ou ligue.';
  }
}
addEventListener('online', async () => {
  const q = store.get('sos_queue', []); if (!q.length || !CONFIG.SOS_WEBHOOK_URL) return;
  for (const p of q) { try { await fetch(CONFIG.SOS_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...p, resent: true }) }) } catch (e) { return } }
  store.set('sos_queue', []); toast('Alertas pendentes reenviados');
});

/* =====================================================================
   PARCEIROS
   ===================================================================== */
function renderBizFilters() {
  $('#bizCats').innerHTML = CATS.map(c => `<button class="chip ${c === bizCat ? 'on' : ''}" data-c="${esc(c)}" aria-pressed="${c === bizCat}">${esc(c)}</button>`).join('');
  $('#bizCats').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; bizCat = b.dataset.c; renderBizFilters(); renderBiz() };
  const sel = $('#bizCity'), cur = sel.value, cidades = [...new Set(BIZ.map(b => b.cidade))].sort();
  sel.innerHTML = '<option value="">Todas as cidades</option>' + cidades.map(c => `<option ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('');
}
$('#bizSearch').oninput = renderBiz; $('#bizCity').onchange = renderBiz;
function renderBiz() {
  const q = $('#bizSearch').value.toLowerCase().trim(), cid = $('#bizCity').value;
  const list = BIZ.filter(b => (!b.status || b.status === 'aprovado') && (bizCat === 'Todas' || b.cat === bizCat) && (!cid || b.cidade === cid) && (!q || [b.nome, b.desc, b.cat, b.dono, b.cidade, ...(b.tags || [])].join(' ').toLowerCase().includes(q)));
  $('#bizCount').textContent = `${list.length} ${list.length !== 1 ? 'lugares' : 'lugar'}`;
  $('#bizList').innerHTML = list.length ? list.map((b, i) => {
    const L = LOGOS[b.id] || { forma: 'faixa', icone: 'chave', topo: esc(b.nome.toUpperCase().slice(0, 12)), base: esc(b.cat.toUpperCase()), pct: (b.beneficio.match(/\d+\s?%/) || ['PRA IRMÃO'])[0] };
    const msg = `Salve! Sou o ${USER.apelidoEstrada}, da ${USER.sede} do Abutre's MC. Vi a ${b.nome} no app e queria saber mais.`;
    return `<article class="card emp entra" style="--i:${Math.min(i, 6) + 4}">
      <div class="vitrine">${b.foto ? `<img class="logo-emp logo-foto" src="${b.foto}" alt="Logo ${esc(b.nome)}">` : logoEmpresa({ ...b, logo: L })}
        <div style="flex:1;min-width:0"><h3>${esc(b.nome)}</h3><div class="dono">${esc(b.dono)}</div>
        <div class="tags"><span class="tag">${esc(b.cat)}</span><span class="tag">${esc(b.cidade)}</span></div></div></div>
      <div class="corpo-emp">
        <p class="desc">${esc(b.desc)}</p>
        <div class="cupom"><span class="pct tit cromado">${esc(L.pct)}</span><span>${esc(b.beneficio)}</span></div>
        <a class="btn btn-branco btn-sm" target="_blank" rel="noopener" href="https://wa.me/${esc(b.whats)}?text=${encodeURIComponent(msg)}">${ICONS.wa} Chamar no WhatsApp</a>
      </div>
    </article>`
  }).join('') : '<div class="vazio">Nada com esses filtros. Tente outra palavra.</div>';
}

/* =====================================================================
   VAGAS
   ===================================================================== */
function renderJobFilters() {
  $('#jobTypes').innerHTML = JOB_TYPES.map(c => `<button class="chip ${c === jobType ? 'on' : ''}" data-c="${c}" aria-pressed="${c === jobType}">${c}</button>`).join('');
  $('#jobTypes').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; jobType = b.dataset.c; renderJobFilters(); renderJobs() };
}
$('#jobSearch').oninput = renderJobs;
function renderJobs() {
  const q = $('#jobSearch').value.toLowerCase().trim();
  const list = JOBS.filter(j => (jobType === 'Todas' || j.tipo === jobType) && (!q || [j.cargo, j.empresa, j.cidade, j.uf, j.desc].join(' ').toLowerCase().includes(q)));
  $('#jobList').innerHTML = list.length ? list.map((j, i) => `<article class="card vaga entra" style="--i:${Math.min(i, 6) + 3}">
      <div class="linha-flex entre" style="align-items:flex-start"><div><h3>${esc(j.cargo)}</h3><div class="co">${esc(j.empresa)}</div></div><span class="tag cheia">${esc(j.tipo)}</span></div>
      <div class="info"><span>${ICONS.pin}${esc(j.cidade)}</span><span>${ICONS.case}${esc(j.data)}</span></div>
      <p class="small muted" style="margin-bottom:12px">${esc(j.desc)}</p>
      <div class="linha-flex entre"><span class="salario">${j.salario ? esc(j.salario) : '<span class="cinza" style="font-size:11px">Salário a combinar</span>'}</span>
      <button class="btn btn-cromo btn-sm" style="width:auto" onclick="applyJob(${j.id})">Quero</button></div>
    </article>`).join('') : '<div class="vazio">Nenhuma vaga com esse filtro.</div>';
}
function applyJob(id) {
  const j = JOBS.find(x => x.id === id);
  openSheet(`<div class="pegador"></div><div class="folha-cab"><h2>Quero a vaga</h2><button class="fechar" onclick="closeModal()" aria-label="Fechar">${ICONS.x}</button></div>
    <div class="card" style="margin-bottom:14px"><b class="tit" style="font-size:20px">${esc(j.cargo)}</b><div class="small muted">${esc(j.empresa)} · ${esc(j.cidade)}</div></div>
    <form class="pilha" id="applyForm">
      <div class="campo"><label class="rot" for="apName">Seu nome</label><input class="input" id="apName" value="${esc(USER.nome)}" required></div>
      <div class="campo"><label class="rot" for="apMsg">Sua experiência</label><textarea class="input" id="apMsg" placeholder="Onde trabalhou, o que sabe fazer e quando pode começar." required></textarea></div>
      <a class="btn btn-branco" id="apSend" target="_blank" rel="noopener">${ICONS.wa} Mandar no WhatsApp</a>
    </form>`);
  const upd = () => {
    const msg = `Salve! Sou ${$('#apName').value} (${USER.apelidoEstrada}, ${USER.sede}, Abutres MC).\nTenho interesse na vaga *${j.cargo}* que vi no app.\n\n${$('#apMsg').value}`;
    $('#apSend').href = `https://wa.me/${j.contato}?text=${encodeURIComponent(msg)}`
  };
  upd(); $('#applyForm').oninput = upd; $('#applyForm').onsubmit = e => e.preventDefault();
  $('#apSend').onclick = () => setTimeout(() => { closeModal(); toast('Abrimos o WhatsApp pra você') }, 300);
}

/* =====================================================================
   JURÍDICO
   ===================================================================== */
function renderJuridico() {
  $('#jurCall').href = 'tel:' + CONFIG.JURIDICO_TEL;
  $('#jurNum').textContent = fmtPhone(CONFIG.JURIDICO_TEL);
  $('#jurWa').href = `https://wa.me/${CONFIG.JURIDICO_WHATS}?text=${encodeURIComponent(`PLANTÃO JURÍDICO · ${USER.apelidoEstrada} (${USER.sede}), matrícula ${USER.id}. Preciso de ajuda urgente.`)}`;
  $('#caseAreas').innerHTML = AREAS.map(a => `<button type="button" class="chip ${a === caseArea ? 'on' : ''}" data-a="${esc(a)}" aria-pressed="${a === caseArea}">${esc(a)}</button>`).join('');
  $('#caseAreas').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; caseArea = b.dataset.a; renderJuridico() };
  renderThumbs(); renderCases();
}
function renderThumbs() {
  $('#caseThumbs').innerHTML = caseFiles.map((f, i) => `<div class="thumb">${f.url ? `<img src="${f.url}" alt="">` : esc(f.name.slice(0, 18))}<button type="button" data-i="${i}" aria-label="Remover anexo">×</button></div>`).join('');
  $('#caseThumbs').onclick = e => { const b = e.target.closest('button'); if (!b) return; caseFiles.splice(+b.dataset.i, 1); renderThumbs() };
}
$('#caseFiles').onchange = e => {
  [...e.target.files].slice(0, 5 - caseFiles.length).forEach(f => caseFiles.push({ name: f.name, size: f.size, type: f.type, file: f, url: f.type.startsWith('image/') ? URL.createObjectURL(f) : null }));
  e.target.value = ''; renderThumbs();
};
$('#caseForm').onsubmit = async e => {
  e.preventDefault();
  const n = String(200 + CASES.length + Math.floor(Math.random() * 20)).padStart(4, '0');
  const c = { proto: `JUR-2026-${n}`, area: caseArea, resumo: $('#caseText').value.trim(), status: 'Em análise', data: new Date().toLocaleDateString('pt-BR'), anexos: caseFiles.length };
  // Produção: subir os anexos para um bucket privado e gravar o chamado no servidor
  CASES.unshift(c); await api.saveCases(CASES);
  $('#caseText').value = ''; caseFiles = []; renderThumbs(); renderCases();
  toast(`Pedido protocolado: ${c.proto}`);
};
function renderCases() {
  $('#caseCount').textContent = `${CASES.length}`;
  $('#caseList').innerHTML = CASES.length ? CASES.map(c => `<article class="processo">
    <span class="proto">PROTOCOLO ${esc(c.proto)}</span>
    <span class="carimbo ${c.status === 'Respondido' ? '' : 'analise'}">${esc(c.status)}</span>
    <h3>${esc(c.area)}</h3><p>${esc(c.resumo)}</p>
    <div class="meta">Aberto em ${esc(c.data)}${c.anexos ? ` · ${c.anexos} anexo${c.anexos > 1 ? 's' : ''}` : ''}</div>
    ${c.resposta ? `<div class="resposta">${esc(c.resposta)}</div>` : ''}
  </article>`).join('') : '<div class="vazio">Nenhum pedido ainda.</div>';
}

/* =====================================================================
   CARTEIRINHA + FICHA MÉDICA
   ===================================================================== */
function renderCard() {
  $('#cPhoto').src = USER.foto; $('#cNick').textContent = USER.apelidoEstrada; $('#cName').textContent = USER.nome;
  $('#cRank').textContent = USER.graduacao; $('#cAdm').textContent = fmtDate(USER.admissao); $('#cSede').textContent = USER.sede; $('#cId').textContent = USER.id;
  $('#cRocker').textContent = (USER.cidade || 'Brasil').toUpperCase();
  renderMed();
}
function renderMed() {
  $('#mBlood').textContent = MED.sangue; $('#mDonor').textContent = MED.doador ? 'Doador' : 'Não doador';
  $('#plNome').textContent = USER.apelidoEstrada;
  $('#plAlergia').textContent = MED.alergias.length ? 'Alergia: sim' : 'Alergia: não';
  $('#mUpdated').textContent = 'Atualizada em ' + fmtDate(MED.atualizado);
  $('#mAllergy').textContent = MED.alergias.length ? MED.alergias.join(', ') : 'Nada conhecido';
  $('#mMeds').textContent = MED.medicamentos.length ? MED.medicamentos.join('; ') : 'Nenhum';
  $('#mNotes').textContent = MED.obs || 'Nada a declarar';
  $('#mEName').textContent = `${MED.contatoNome} (${MED.contatoRel})`; $('#mEPhone').textContent = fmtPhone(MED.contatoTel);
  $('#mECall').href = 'tel:' + MED.contatoTel.replace(/[^\d+]/g, '');
}

/* =====================================================================
   FOLHAS (MODAIS)
   ===================================================================== */
let lockModal = false, lastFocus = null;
function openSheet(html, opt = {}) {
  lockModal = !!opt.lock; lastFocus = document.activeElement;
  $('#sheet').innerHTML = html; $('#overlay').classList.add('open'); document.body.style.overflow = 'hidden';
  setTimeout(() => { const f = $('#sheet').querySelector('input,textarea,select,button,a'); if (f) f.focus({ preventScroll: true }) }, 60);
}
function closeModal(force) {
  if (lockModal && !force) return; lockModal = false;
  $('#overlay').classList.remove('open'); document.body.style.overflow = '';
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
$('#overlay').addEventListener('click', e => { if (e.target.id === 'overlay') closeModal() });
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal() });

function openModal(kind) {
  if (kind === 'biz') {
    openSheet(`<div class="pegador"></div><div class="folha-cab"><h2>Minha empresa</h2><button class="fechar" onclick="closeModal()" aria-label="Fechar">${ICONS.x}</button></div>
    <form class="pilha" id="bizForm">
      <div class="campo"><span class="rot">Logo ou foto da fachada</span>
        <label class="logo-up" for="bizLogo"><span class="moldura-logo" id="bizLogoPrev"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg></span>
        <span><b>Enviar imagem</b><br><span class="small prata">Obrigatório. Logo em fundo liso ou foto da fachada, quadrada de preferência.</span></span></label>
        <input type="file" id="bizLogo" accept="image/*" class="hidden"></div>
      <div class="campo"><label class="rot">Nome da empresa</label><input class="input" name="nome" required></div>
      <div class="campo"><label class="rot">Ramo</label><select class="input" name="cat" required>${CATS.slice(1).map(c => `<option>${c}</option>`).join('')}</select></div>
      <div class="campo"><label class="rot">Dono</label><input class="input" name="dono" value="${esc(USER.apelidoEstrada)}" required></div>
      <div class="campo"><label class="rot">Cidade</label><input class="input" name="cidade" value="${esc(USER.cidade || '')}" required></div>
      <div class="campo"><label class="rot">O que vocês fazem</label><textarea class="input" name="desc" required placeholder="Serviço, diferencial, horário."></textarea></div>
      <div class="campo"><label class="rot">Desconto pra irmão</label><input class="input" name="beneficio" required placeholder="Ex: 15% na mão de obra"></div>
      <div class="campo"><label class="rot">WhatsApp com DDD</label><input class="input" name="whats" inputmode="tel" required placeholder="(16) 90000-0000"></div>
      <div class="campo"><label class="rot">Palavras-chave</label><input class="input" name="tags" placeholder="Separe por vírgula"></div>
      <button class="btn btn-cromo" type="submit">Publicar</button>
      <div id="bizErr" class="erro hidden" role="alert"></div>
      <p class="small dim" style="text-align:center">A diretoria da sede confere antes de aparecer pra todos.</p>
    </form>`);
    let logoUrl = null;
    $('#bizLogo').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      reduzImagem(f, 240, 'image/png').then(u => { logoUrl = u; $('#bizLogoPrev').innerHTML = `<img src="${u}" alt="Logo enviado">`; $('#bizErr').classList.add('hidden') }).catch(() => toast('Não deu para abrir essa imagem.'));
    };
    $('#bizForm').onsubmit = async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const w = f.whats.replace(/\D/g, '');
      if (!logoUrl) { const er = $('#bizErr'); er.textContent = 'Envie o logo ou uma foto do estabelecimento.'; er.classList.remove('hidden'); $('.logo-up').scrollIntoView({ block: 'center', behavior: 'smooth' }); return }
      BIZ.unshift({ ...f, id: Date.now(), foto: logoUrl, status: 'pendente', autor: USER.apelidoEstrada, whats: w.startsWith('55') ? w : '55' + w, tags: f.tags ? f.tags.split(',').map(s => s.trim()).filter(Boolean) : [] });
      await api.saveBiz(BIZ); closeModal(); toast('Enviada! A diretoria aprova e ela aparece aqui.')
    };
  }
  if (kind === 'job') {
    openSheet(`<div class="pegador"></div><div class="folha-cab"><h2>Publicar vaga</h2><button class="fechar" onclick="closeModal()" aria-label="Fechar">${ICONS.x}</button></div>
    <form class="pilha" id="jobForm">
      <div class="campo"><label class="rot">Cargo</label><input class="input" name="cargo" required></div>
      <div class="campo"><label class="rot">Empresa</label><input class="input" name="empresa" required></div>
      <div class="campo"><label class="rot">Cidade</label><input class="input" name="cidade" value="${esc(USER.cidade || '')}" required></div>
      <div class="campo"><label class="rot">Contratação</label><select class="input" name="tipo">${JOB_TYPES.slice(1).map(t => `<option>${t}</option>`).join('')}</select></div>
      <div class="campo"><label class="rot">Salário (opcional)</label><input class="input" name="salario" placeholder="Ex: R$ 3.000"></div>
      <div class="campo"><label class="rot">O que precisa saber</label><textarea class="input" name="desc" required></textarea></div>
      <div class="campo"><label class="rot">WhatsApp para contato</label><input class="input" name="contato" inputmode="tel" required placeholder="(16) 90000-0000"></div>
      <button class="btn btn-cromo" type="submit">Publicar vaga</button>
    </form>`);
    $('#jobForm').onsubmit = async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const w = f.contato.replace(/\D/g, '');
      JOBS.unshift({ ...f, uf: USER.uf || 'SP', id: Date.now(), contato: w.startsWith('55') ? w : '55' + w, data: new Date().toLocaleDateString('pt-BR') });
      await api.saveJobs(JOBS); jobType = 'Todas'; renderJobFilters(); renderJobs(); closeModal(); toast('Vaga publicada')
    };
  }
  if (kind === 'med') {
    const BT = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    openSheet(`<div class="pegador"></div><div class="folha-cab"><h2>Ficha médica</h2><button class="fechar" onclick="closeModal()" aria-label="Fechar">${ICONS.x}</button></div>
    <form class="pilha" id="medForm">
      <div class="dois"><div class="campo"><label class="rot">Sangue</label><select class="input" name="sangue">${BT.map(b => `<option ${b === MED.sangue ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
      <div class="campo"><label class="rot">Doador?</label><select class="input" name="doador"><option value="1" ${MED.doador ? 'selected' : ''}>Sim</option><option value="0" ${!MED.doador ? 'selected' : ''}>Não</option></select></div></div>
      <div class="campo"><label class="rot">Alergia a remédio</label><input class="input" name="alergias" value="${esc(MED.alergias.join(', '))}" placeholder="Separe por vírgula"></div>
      <div class="campo"><label class="rot">Remédio de uso contínuo</label><input class="input" name="medicamentos" value="${esc(MED.medicamentos.join(', '))}" placeholder="Separe por vírgula"></div>
      <div class="campo"><label class="rot">Observações</label><textarea class="input" name="obs">${esc(MED.obs)}</textarea></div>
      <div class="campo"><label class="rot">Contato de emergência</label><input class="input" name="contatoNome" value="${esc(MED.contatoNome)}" required></div>
      <div class="dois"><div class="campo"><label class="rot">Parentesco</label><input class="input" name="contatoRel" value="${esc(MED.contatoRel)}"></div>
      <div class="campo"><label class="rot">Telefone</label><input class="input" name="contatoTel" inputmode="tel" value="${esc(fmtPhone(MED.contatoTel))}" required></div></div>
      <button class="btn btn-cromo" type="submit">Salvar ficha</button>
      <p class="small dim" style="text-align:center">Fica salva no celular e abre mesmo sem internet.</p>
    </form>`);
    $('#medForm').onsubmit = async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const split = s => s.split(',').map(x => x.trim()).filter(Boolean);
      const t = f.contatoTel.replace(/\D/g, '');
      MED = { ...MED, sangue: f.sangue, doador: f.doador === '1', alergias: split(f.alergias), medicamentos: split(f.medicamentos), obs: f.obs, contatoNome: f.contatoNome, contatoRel: f.contatoRel, contatoTel: '+' + (t.startsWith('55') ? t : '55' + t), atualizado: new Date().toISOString().slice(0, 10) };
      await api.saveMed(MED); renderMed(); closeModal(); toast('Ficha médica salva')
    };
  }
}

/* =====================================================================
   INÍCIO DO APP + PWA
   ===================================================================== */
if (sessao.get() === 'demo') startApp(DEMO_USER);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
const setGps = () => { const b = $('#barGps'); if (b) { b.classList.toggle('off', !navigator.onLine); b.title = navigator.onLine ? 'Online' : 'Sem rede' } };

/* ---------- SAIR ---------- */
function sair() { sessao.set(null); history.replaceState(null, '', location.pathname); location.reload() }
$('#sairBar').onclick = () => openSheet(`<div class="pegador"></div>
  <div class="folha-cab"><h2>Sair do app?</h2><button class="fechar" onclick="closeModal()" aria-label="Fechar">${ICONS.x}</button></div>
  <p class="prata" style="margin-bottom:18px">Você volta para a tela de login. Sua ficha médica continua salva neste celular.</p>
  <div class="dois"><button class="btn btn-linha" onclick="closeModal()">Ficar</button><button class="btn btn-cromo" onclick="sair()">Sair</button></div>`);

/* ---------- INSTALAR NO CELULAR ----------
   Android e computador (Chrome, Edge, Samsung Internet): usa o pedido de instalação do navegador.
   iPhone (Safari): não existe botão automático, então mostramos o passo a passo. */
let pedidoInstalar = null;
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const mostraInstalar = () => document.querySelectorAll('[data-instalar]').forEach(b => b.classList.toggle('hidden', instalado()));
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; mostraInstalar() });
addEventListener('appinstalled', () => { pedidoInstalar = null; mostraInstalar(); closeModal(true); toast('App instalado. Procure o brasão na tela do celular.') });
document.addEventListener('click', async e => {
  if (!e.target.closest('[data-instalar]')) return;
  if (pedidoInstalar) { pedidoInstalar.prompt(); const r = await pedidoInstalar.userChoice; if (r.outcome === 'accepted') pedidoInstalar = null; return }
  const passo = (n, t) => `<li><span class="num tit">${n}</span><span>${t}</span></li>`;
  const ios = ehIphone();
  openSheet(`<div class="pegador"></div>
    <div class="folha-cab"><h2>Ter o app no celular</h2><button class="fechar" onclick="closeModal()" aria-label="Fechar">${ICONS.x}</button></div>
    <div class="instala-topo"><img src="icons/icon-192.png" alt=""><div><b class="tit">Abutre's MC</b><span class="small prata">Abre em tela cheia, com o brasão na tela inicial, e a ficha médica funciona sem internet.</span></div></div>
    <ol class="passos">${ios
      ? passo(1, 'Abra este endereço no <b>Safari</b>.') + passo(2, 'Toque em <b>Compartilhar</b> (o quadrado com a seta para cima, na barra de baixo).') + passo(3, 'Role e toque em <b>Adicionar à Tela de Início</b>.') + passo(4, 'Toque em <b>Adicionar</b>. Pronto, o brasão aparece junto dos seus apps.')
      : passo(1, 'Abra este endereço no <b>Chrome</b> (ou no Samsung Internet).') + passo(2, 'Toque no menu <b>⋮</b> no canto de cima.') + passo(3, 'Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.') + passo(4, 'Confirme. O brasão aparece junto dos seus apps.')}</ol>
    <button class="btn btn-cromo" onclick="closeModal()">Entendi</button>`);
});
mostraInstalar();
addEventListener('online', setGps); addEventListener('offline', setGps); setGps();
