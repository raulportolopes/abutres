/* =====================================================================
   LOGOS DOS ALIADOS (fictícios, só para demonstração)
   Cada empresa ganha um emblema em SVG no estilo de patch de motoclube.
   Em produção, troque por o arquivo de logo que a empresa enviar.
   ===================================================================== */
const ICONES = {
  chave: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  pneu: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  chama: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-4 5-4 7-1-1-2-2-2-4-2 2-3 5-3 9 0 4 3 7 7 7z"/><path d="M12 22c-2 0-3-1.5-3-3.5S12 14 12 14s3 2.5 3 4.5-1 3.5-3 3.5z"/>',
  balanca: '<path d="M12 3v18M7 21h10M5 7h14M7 7l-3 7a3 3 0 0 0 6 0L7 7zM17 7l-3 7a3 3 0 0 0 6 0l-3-7z"/>',
  agulha: '<path d="M20 4 7 17M17 4h3v3"/><circle cx="18.5" cy="5.5" r=".8"/><path d="M7 17c-2 1-3 3-4 4 1-1 3-2 4-4z"/><path d="M4 9c3-1 5 1 4 4s-4 3-5 1"/>',
  gancho: '<path d="M12 2v8"/><path d="M12 10a5 5 0 1 1-5 5"/><path d="M5 15l2-2 2 2"/>',
  xicara: '<path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 2c-1 1.5 1 2.5 0 4M12 2c-1 1.5 1 2.5 0 4"/>',
  escudo: '<path d="M12 2l8 3v6c0 5.5-3.5 9.5-8 11-4.5-1.5-8-5.5-8-11V5z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  mao: '<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 11V3.5a1.5 1.5 0 0 1 3 0V11M14 11V5a1.5 1.5 0 0 1 3 0v8"/><path d="M17 9.5a1.5 1.5 0 0 1 3 0V14a8 8 0 0 1-8 8h-1a7 7 0 0 1-5.6-2.8L3 16a1.5 1.5 0 0 1 2.3-2L8 16"/>',
  pistao: '<rect x="6" y="3" width="12" height="9" rx="1"/><path d="M6 6h12M6 9h12M10 12l-1 5h6l-1-5"/><circle cx="12" cy="19" r="2"/>'
};
function arcoTexto(id, txt, r, cima, tam) {
  const d = cima ? `M ${50 - r} 50 A ${r} ${r} 0 0 1 ${50 + r} 50` : `M ${50 - r} 50 A ${r} ${r} 0 0 0 ${50 + r} 50`;
  return `<path id="${id}" d="${d}" fill="none"/><text font-size="${tam}" text-anchor="middle" ${cima ? '' : 'dy="' + (tam * .75).toFixed(1) + '"'}><textPath href="#${id}" startOffset="50%">${txt}</textPath></text>`;
}
const caber = (t, larg, base) => Math.min(base, (larg / String(t).replace(/&\w+;/g, 'x').length - 1) / .62).toFixed(1);
function logoEmpresa(b) {
  const L = b.logo || {}, id = 'lg' + b.id, ic = ICONES[L.icone] || ICONES.chave, cor = '#F4F4F4', fundo = '#0A0A0A';
  const tx = `font-family="Alfa Slab One,serif" fill="${cor}" letter-spacing="1"`;
  const icone = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${cor}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ic}</g>`;
  let c = '';
  if (L.forma === 'circulo') {
    c = `<circle cx="50" cy="50" r="47" fill="${fundo}" stroke="${cor}" stroke-width="3"/><circle cx="50" cy="50" r="30" fill="none" stroke="${cor}" stroke-width="1"/>
      <g ${tx}>${arcoTexto(id + 'a', L.topo, 37, true, caber(L.topo, 100, 10))}${arcoTexto(id + 'b', L.base, 37, false, caber(L.base, 95, 8))}</g>
      <circle cx="14" cy="50" r="1.6" fill="${cor}"/><circle cx="86" cy="50" r="1.6" fill="${cor}"/>${icone(32, 32, 1.5)}`;
  } else if (L.forma === 'escudo') {
    c = `<path d="M50 3 L92 14 V48 C92 74 74 90 50 97 C26 90 8 74 8 48 V14 Z" fill="${fundo}" stroke="${cor}" stroke-width="3"/>
      <path d="M50 10 L86 19 V48 C86 70 70 84 50 90 C30 84 14 70 14 48 V19 Z" fill="none" stroke="${cor}" stroke-width="1"/>
      <text x="50" y="58" text-anchor="middle" font-size="30" ${tx}>${L.ini}</text>
      <rect x="18" y="64" width="64" height="12" fill="${cor}"/><text x="50" y="73.5" text-anchor="middle" font-size="8" font-family="Alfa Slab One,serif" fill="${fundo}" letter-spacing="1">${L.base}</text>${icone(41, 16, .75)}`;
  } else if (L.forma === 'losango') {
    c = `<path d="M50 3 L97 50 L50 97 L3 50 Z" fill="${fundo}" stroke="${cor}" stroke-width="3"/><path d="M50 12 L88 50 L50 88 L12 50 Z" fill="none" stroke="${cor}" stroke-width="1"/>
      ${icone(36, 24, 1.15)}<text x="50" y="64" text-anchor="middle" font-size="${caber(L.topo, 54, 12)}" ${tx}>${L.topo}</text><text x="50" y="75" text-anchor="middle" font-size="${caber(L.base, 50, 7)}" ${tx}>${L.base}</text>`;
  } else if (L.forma === 'hex') {
    c = `<path d="M50 3 L91 26 V74 L50 97 L9 74 V26 Z" fill="${fundo}" stroke="${cor}" stroke-width="3"/><path d="M50 11 L84 30 V70 L50 89 L16 70 V30 Z" fill="none" stroke="${cor}" stroke-width="1"/>
      ${icone(37, 20, 1.1)}<text x="50" y="62" text-anchor="middle" font-size="${caber(L.topo, 58, 13)}" ${tx}>${L.topo}</text><line x1="28" y1="67" x2="72" y2="67" stroke="${cor}"/><text x="50" y="77" text-anchor="middle" font-size="${caber(L.base, 58, 7.5)}" ${tx}>${L.base}</text>`;
  } else { // faixa, igual à caixa "Raça em Extinção"
    c = `<rect x="3" y="22" width="94" height="56" fill="${fundo}" stroke="${cor}" stroke-width="3"/><rect x="8" y="27" width="84" height="46" fill="none" stroke="${cor}" stroke-width="1"/>
      <text x="50" y="50" text-anchor="middle" font-size="${caber(L.topo, 78, 14)}" ${tx}>${L.topo}</text><text x="50" y="64" text-anchor="middle" font-size="${caber(L.base, 76, 8)}" ${tx}>${L.base}</text>${icone(42, 4, .65)}`;
  }
  return `<svg class="logo-emp" viewBox="0 0 100 100" role="img" aria-label="Logo ${b.nome.replace(/"/g, '')}">${c}</svg>`;
}
