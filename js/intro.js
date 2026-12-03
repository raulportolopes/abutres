/* =====================================================================
   ABERTURA: estrada à noite em primeira pessoa
   Câmera no guidão, farol aceso, a moto acelera, inclina nas curvas,
   o brasão vem crescendo do fundo da estrada e a moto freia na frente dele.
   Toca uma vez por sessão. Toque na tela para pular.
   ===================================================================== */
(function () {
  const el = document.getElementById('intro');
  if (!el) return;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fixo = new URLSearchParams(location.search).get('introT'); // só para conferir um instante: ?introT=3.8
  if (!fixo && (sessionStorage.getItem('introVisto') || reduz)) { el.remove(); return }
  sessionStorage.setItem('introVisto', '1');

  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
  const logo = el.querySelector('.intro-logo'), vel = el.querySelector('.intro-vel b'), rpm = el.querySelector('.intro-rpm i');
  const titulo = el.querySelector('.intro-tit');
  if (fixo) titulo.style.transition = 'none';
  let W, H, dpr, t0 = null, ult = 0, dist = 0, fim = false, pousando = false;

  const DUR = 4.2;                        // segundos até começar a sumir
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = x => x * x * (3 - 2 * x);
  const ease = x => 1 - Math.pow(1 - x, 3);

  function tamanho() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  tamanho(); addEventListener('resize', tamanho);

  // velocidade normalizada: liga, acelera, cruza, freia
  function velocidade(t) {
    if (t < .5) return 0;
    if (t < 1.6) return ease((t - .5) / 1.1);
    if (t < 2.7) return 1;
    if (t < 3.5) return 1 - suave((t - 2.7) / .8);
    return 0;
  }
  // curvatura da estrada e inclinação da moto
  const curva = t => Math.sin(t * 1.25 + .6) * .9 * clamp((t - .7) / .8, 0, 1) * (1 - clamp((t - 2.9) / .6, 0, 1));

  // partículas de vento (riscos saindo do ponto de fuga)
  const vento = Array.from({ length: 70 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), s: .4 + Math.random() * .8 }));

  function quadro(ts) {
    if (t0 === null) t0 = ts;
    const t = fixo ? +fixo : (ts - t0) / 1000, v = velocidade(t), c = curva(t);
    const dt = Math.min(.05, t - ult); ult = t;
    dist += v * dt * 38;
    const hz = H * .44;                   // horizonte
    const farol = t < .25 ? 0 : t < .35 ? .4 : t < .42 ? .1 : clamp((t - .42) / .25, 0, 1); // farol pisca e acende
    const tremor = v * .9 * Math.sin(t * 61) * .6 + (t > .4 && t < .9 ? Math.sin(t * 90) * 1.2 : 0); // motor e arrancada
    const incl = -c * .11;                // inclinação da câmera

    ctx.save();
    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2, H * .95 + tremor); ctx.rotate(incl); ctx.translate(-W / 2, -H * .95);

    // céu: brilho frio da cidade no horizonte
    const g = ctx.createLinearGradient(0, hz - H * .3, 0, hz + 4);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(150,155,165,${.10 + farol * .06})`);
    ctx.fillStyle = g; ctx.fillRect(-W, hz - H * .3, W * 3, H * .3 + 4);
    // morros
    ctx.fillStyle = '#0a0a0b'; ctx.beginPath(); ctx.moveTo(-W, hz + 1);
    for (let x = -W; x <= W * 2; x += 20) ctx.lineTo(x, hz - 8 - 10 * Math.sin(x * .011 + 1) - 6 * Math.sin(x * .031));
    ctx.lineTo(W * 2, hz + 1); ctx.fill();

    // estrada, uma faixa por linha (pseudo 3D)
    const passo = 2;
    for (let y = hz + 1; y < H * 1.1; y += passo) {
      const s = (y - hz) / (H - hz);      // 0 no horizonte, 1 embaixo
      const z = 1 / Math.max(s, .002);
      const cx = W / 2 + c * Math.pow(1 - s, 2.2) * W * .9;
      const meia = s * W * .95;
      const luz = farol * clamp(1.15 - Math.abs(s - .55) * 1.6, 0, 1) * clamp(s * 3, 0, 1);
      const nevoa = clamp(s * 4, 0, 1);
      const asf = Math.round((10 + 34 * luz) * nevoa);
      // acostamento
      const acost = Math.max(asf * .45, 15 * (1 - s * 2.5)) | 0;
      ctx.fillStyle = `rgb(${acost},${acost},${acost + 1})`; ctx.fillRect(-W, y, W * 3, passo);
      // asfalto
      ctx.fillStyle = `rgb(${asf},${asf},${asf + 2})`; ctx.fillRect(cx - meia, y, meia * 2, passo);
      const fase = Math.floor((z + dist) * .5) % 2 === 0;
      const lb = Math.round((60 + 180 * luz) * nevoa);
      // linhas de borda contínuas
      const lw = Math.max(1, meia * .025);
      ctx.fillStyle = `rgb(${lb},${lb},${lb})`;
      ctx.fillRect(cx - meia * .92, y, lw, passo); ctx.fillRect(cx + meia * .92 - lw, y, lw, passo);
      // faixa central tracejada
      if (fase) ctx.fillRect(cx - lw * .7, y, lw * 1.4, passo);
      // tachões refletivos e postes de sinalização
      const poste = (z + dist) % 6;
      if (poste < .12 && s > .02) {
        const ph = s * H * .16, pw = Math.max(1, s * 7);
        const brilho = `rgba(244,244,244,${clamp(.25 + luz * 1.2, 0, 1) * nevoa})`;
        ctx.fillStyle = `rgba(40,40,42,${nevoa})`;
        ctx.fillRect(cx - meia * 1.12, y - ph, pw, ph); ctx.fillRect(cx + meia * 1.12 - pw, y - ph, pw, ph);
        ctx.fillStyle = brilho;
        ctx.fillRect(cx - meia * 1.12, y - ph, pw, ph * .18); ctx.fillRect(cx + meia * 1.12 - pw, y - ph, pw, ph * .18);
      }
    }

    // vento: riscos saindo do ponto de fuga, só com velocidade
    if (v > .15) {
      const fx = W / 2 + c * W * .9, fy = hz;
      ctx.lineCap = 'round';
      vento.forEach(p => {
        p.r += .012 * p.s * v * 3; if (p.r > 1) { p.r = .05; p.a = Math.random() * Math.PI * 2 }
        const r1 = Math.pow(p.r, 2) * W * 1.2, r2 = r1 + 30 * v * p.s * (1 + p.r * 3);
        const dx = Math.cos(p.a), dy = Math.sin(p.a) * .6;
        ctx.strokeStyle = `rgba(230,232,236,${.22 * v * p.r})`; ctx.lineWidth = .6 + p.r * 1.6;
        ctx.beginPath(); ctx.moveTo(fx + dx * r1, fy + dy * r1); ctx.lineTo(fx + dx * r2, fy + dy * r2); ctx.stroke();
      });
    }
    ctx.restore();

    // facho do farol
    if (farol > 0) {
      const fg = ctx.createRadialGradient(W / 2, H * .78, 10, W / 2, H * .62, W * .9);
      fg.addColorStop(0, `rgba(255,255,250,${.10 * farol})`); fg.addColorStop(.5, `rgba(255,255,250,${.04 * farol})`); fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
    }
    // vinheta mais fechada quanto mais rápido (visão de túnel)
    const vg = ctx.createRadialGradient(W / 2, H * .5, Math.min(W, H) * (.55 - v * .18), W / 2, H * .5, Math.max(W, H) * .8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.92)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    // painel: velocímetro e conta-giros
    const kmh = Math.round(v * 132 + (v > .9 ? Math.sin(t * 7) * 3 : 0));
    vel.textContent = String(Math.max(0, kmh)).padStart(3, '0');
    rpm.style.transform = `scaleX(${clamp(t < .5 ? 0 : t < .9 ? (t - .5) * 2.2 : v * .82 + .1 + Math.sin(t * 13) * .02, 0, 1)})`;

    // brasão vindo do fundo da estrada
    const lt = clamp((t - 1.9) / 1.5, 0, 1), le = ease(lt);
    const lx = c * W * .9 * (1 - le);
    // o brasão vem apagado (silhueta) e acende quando entra no facho do farol
    const aceso = clamp((lt - .4) / .4, 0, 1);
    const pulo = t > 3.35 ? 1 + Math.sin(clamp((t - 3.35) / .45, 0, 1) * Math.PI) * .045 : 1;   // tranco da freada
    if (!pousando) {
      logo.style.opacity = clamp(lt * 3, 0, 1);
      logo.style.transform = `translate(calc(-50% + ${lx.toFixed(1)}px), ${(-50 + (1 - le) * -18).toFixed(1)}%) scale(${((.04 + le * .96) * pulo).toFixed(3)}) rotate(${(incl * 57.3 * (1 - le)).toFixed(2)}deg)`;
      logo.style.filter = `blur(${((1 - le) * 3).toFixed(2)}px) brightness(${(.08 + aceso * .92).toFixed(2)}) contrast(${(1.6 - aceso * .6).toFixed(2)}) drop-shadow(0 0 ${(34 * aceso).toFixed(0)}px rgba(255,255,255,${(.2 * aceso).toFixed(2)}))`;
    }
    if (t > 3.35) logo.classList.add('brilha');
    if (t > 3.5) titulo.classList.add('on');

    if (t > DUR && !fixo) sair();
    if (!fim) requestAnimationFrame(quadro);
  }

  // saída: o brasão voa e pousa no lugar dele na tela de entrada
  function sair() {
    if (fim) return; fim = true;
    const ent = document.getElementById('login'), alvo = ent && ent.querySelector('.brasao-hero img');
    const visivel = ent && !ent.classList.contains('hidden') && alvo && alvo.offsetParent;
    if (!visivel || getComputedStyle(logo).opacity < .5) { el.classList.add('sai'); setTimeout(() => el.remove(), 650); return }
    pousando = true;
    const r1 = logo.getBoundingClientRect(), r2 = alvo.getBoundingClientRect();
    const dx = (r2.left + r2.width / 2) - (r1.left + r1.width / 2), dy = (r2.top + r2.height / 2) - (r1.top + r1.height / 2);
    const k = r2.width / r1.width, atual = new DOMMatrix(getComputedStyle(logo).transform).a || 1;
    document.body.classList.add('intro-pousa');
    el.classList.add('pousa');
    logo.style.transition = 'transform .9s cubic-bezier(.65,0,.25,1), filter .9s';
    logo.style.filter = 'drop-shadow(0 20px 40px rgba(0,0,0,.8))';
    requestAnimationFrame(() => { logo.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${(atual * k).toFixed(4)})` });
    setTimeout(() => { document.body.classList.remove('intro-pousa'); document.body.classList.add('intro-chegou'); el.remove(); setTimeout(() => document.body.classList.remove('intro-chegou'), 1400) }, 950);
  }
  el.addEventListener('click', sair);
  el.querySelector('.intro-pular').addEventListener('click', e => { e.stopPropagation(); sair() });
  requestAnimationFrame(quadro);
})();
