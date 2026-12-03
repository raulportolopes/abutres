/* =====================================================================
   CONFIGURAÇÃO — preencha antes de colocar no ar
   Telefones abaixo são FICTÍCIOS. Troque antes de testar o SOS de verdade.
   ===================================================================== */
const CONFIG = {
  SUPABASE_URL: '',          // ex: https://xxxx.supabase.co
  SUPABASE_ANON_KEY: '',
  SOS_WEBHOOK_URL: '',       // ex: webhook do n8n que avisa diretoria e irmãos por perto
  WHATS_DIRETORIA: '5516900000001',
  JURIDICO_TEL: '+5516900000002',
  JURIDICO_WHATS: '5516900000002',
  RAIO_IRMAOS_KM: 30,
  LOCAL_DEMO: { lat: -21.1775, lng: -47.8103, nome: 'Centro, Ribeirão Preto - SP (local de demonstração)' },
  MODO_TESTE: true            // libera os usuários de teste abaixo. Desligue (false) quando o Supabase estiver ligado.
};

/* =====================================================================
   USUÁRIOS DE TESTE (só para demonstração; senhas fictícias)
   ===================================================================== */
const USUARIOS_TESTE = [
  { perfil: 'socio', login: ['123.456.789-09', 'socio@abutres.teste'], senha: 'Socio@2026', dados: { apelidoEstrada: 'Sócio Teste' } },
  { perfil: 'admin', login: ['diretoria@abutres.teste'], senha: 'Diretoria@2026', dados: { nome: 'Marcos "Pistão" Andrade', cargo: 'Secretário', sede: 'Sede Ribeirão Preto' } }
];

/* =====================================================================
   DADOS DE DEMONSTRAÇÃO (nada aqui é real)
   ===================================================================== */
const DEMO_USER = {
  id: 'ABT-RP-0413', nome: 'Ivan Rodrigues da Silva', apelido: 'Ivan', apelidoEstrada: 'Sócio Teste',
  graduacao: 'Full Patch', sede: 'Sede Ribeirão Preto', cidade: 'Ribeirão Preto', uf: 'SP', admissao: '2017-03-18',
  foto: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 120'><rect width='96' height='120' fill='#26231F'/><circle cx='48' cy='44' r='22' fill='#57514A'/><path d='M8 120c4-28 20-40 40-40s36 12 40 40z' fill='#57514A'/><path d='M26 38c2-16 14-22 22-22s20 6 22 22c-6-6-14-8-22-8s-16 2-22 8z' fill='#17150F'/></svg>`)
};

const DEFAULT_MED = {
  sangue: 'O+', doador: true,
  alergias: ['Dipirona', 'Penicilina'],
  medicamentos: ['Losartana 50mg, 1x ao dia'],
  obs: 'Pressão alta controlada. Pino no tornozelo esquerdo desde 2019.',
  contatoNome: 'Mariana Rodrigues', contatoRel: 'Esposa', contatoTel: '+5516900000010',
  atualizado: '2026-11-02'
};

const NEWS = [
  { dia: '13', mes: 'DEZ', titulo: 'Bonde do aniversário', texto: 'Concentração às 6h no Posto da Anhanguera, km 312. Saída às 7h em ponto. Tanque cheio e colete completo.', autor: 'Diretoria', tag: 'Comboio' },
  { dia: '04', mes: 'DEZ', titulo: 'Reunião geral do mês', texto: 'Quinta, 20h, na sede. Pauta: calendário 2027, prestação de contas e segurança no comboio.', autor: 'Secretaria', tag: 'Reunião' },
  { dia: '20', mes: 'DEZ', titulo: 'Campanha do agasalho', texto: 'Traga agasalho e cobertor até dia 20. A entrega é no Natal Solidário, com o bonde inteiro.', autor: 'Social', tag: 'Ação social' }
];

const CATS = ['Todas', 'Oficina e moto', 'Comida', 'Serviços', 'Saúde e direito', 'Loja'];

let BIZ = [
  { id: 1, nome: 'Garagem 13 Custom', cat: 'Oficina e moto', dono: 'Marcos "Pistão" Andrade', cidade: 'Ribeirão Preto', desc: 'Revisão, customização e preparação de V-Twin. Harley e Indian são a casa deles.', beneficio: '15% na mão de obra e revisão de viagem grátis antes do comboio.', whats: '5516900000101', tags: ['Harley', 'Revisão', 'Custom'] },
  { id: 2, nome: 'Pneu Bom Moto Center', cat: 'Oficina e moto', dono: 'Roberto "Graxa" Lima', cidade: 'Sertãozinho', desc: 'Pneu de toda medida, balanceamento e troca de relação na hora.', beneficio: '10% em pneus Pirelli e Metzeler, montagem grátis.', whats: '5516900000102', tags: ['Pneus', 'Relação'] },
  { id: 3, nome: 'Churrascaria Rota 330', cat: 'Comida', dono: 'Anderson "Brasa" Costa', cidade: 'Ribeirão Preto', desc: 'Rodízio completo, estacionamento coberto só pra moto e ponto de apoio na Anhanguera.', beneficio: '20% no rodízio mostrando a carteirinha.', whats: '5516900000103', tags: ['Rodízio', 'Ponto de apoio'] },
  { id: 4, nome: 'Mendes Advocacia de Trânsito', cat: 'Saúde e direito', dono: 'Paulo "Doutor" Mendes', cidade: 'Ribeirão Preto', desc: 'Recurso de multa, CNH suspensa, defesa em acidente e liberação de moto apreendida.', beneficio: 'Primeira consulta grátis e 30% nos honorários.', whats: '5516900000104', tags: ['CNH', 'Multas', 'Acidentes'] },
  { id: 5, nome: 'Couro Bravo Selaria', cat: 'Loja', dono: 'Jefferson "Couro" Alves', cidade: 'Franca', desc: 'Colete, alforje, banco sob medida e bordado de patch. Couro de Franca, feito à mão.', beneficio: 'Bordado do nome grátis em colete novo.', whats: '5516900000105', tags: ['Coletes', 'Alforjes', 'Bordado'] },
  { id: 6, nome: 'Guincho Irmandade 24h', cat: 'Serviços', dono: 'Cláudio "Reboque" Souza', cidade: 'Cravinhos', desc: 'Reboque de moto em plataforma, com cinta própria. Atende toda a região de Ribeirão.', beneficio: 'Até 50 km sem custo para irmão em pane.', whats: '5516900000106', tags: ['Guincho', '24h'] },
  { id: 7, nome: 'Fisio Motion', cat: 'Saúde e direito', dono: 'Dra. Renata, esposa do irmão Tiago "Lobo"', cidade: 'Ribeirão Preto', desc: 'Fisioterapia ortopédica e reabilitação depois de acidente.', beneficio: 'Avaliação grátis e 25% no pacote de 10 sessões.', whats: '5516900000107', tags: ['Fisioterapia', 'Reabilitação'] },
  { id: 8, nome: 'Café do Abutre', cat: 'Comida', dono: 'Sérgio "Barba" Nogueira', cidade: 'Jardinópolis', desc: 'Café colonial na beira da estrada. Pátio coberto pra moto e banheiro aberto 24h.', beneficio: 'Café e pão na chapa por conta da casa no primeiro bonde do mês.', whats: '5516900000108', tags: ['Café', 'Parada'] },
  { id: 9, nome: 'Asfalto Seguros', cat: 'Serviços', dono: 'Fábio "Apólice" Ramos', cidade: 'Ribeirão Preto', desc: 'Seguro de moto e de vida, com guincho 24h. Cota com as maiores seguradoras.', beneficio: 'Até 12% abaixo do preço de balcão.', whats: '5516900000109', tags: ['Seguro moto', 'Vida'] },
  { id: 10, nome: 'Moto Peças Mogiana', cat: 'Loja', dono: 'Luciano "Gaúcho" Pereira', cidade: 'Batatais', desc: 'Peça original e paralela, óleo, filtro, capacete e acessório.', beneficio: '8% à vista e entrega grátis na sede.', whats: '5516900000110', tags: ['Peças', 'Capacetes'] }
];

const JOB_TYPES = ['Todas', 'CLT', 'PJ', 'Bico'];
let JOBS = [
  { id: 1, cargo: 'Mecânico de moto sênior', empresa: 'Garagem 13 Custom', cidade: 'Ribeirão Preto', uf: 'SP', tipo: 'CLT', salario: 'R$ 4.200 a R$ 5.500', desc: 'Experiência com V-Twin e injeção eletrônica. VT, VR e comissão por serviço.', contato: '5516900000101', data: '29/11/2026' },
  { id: 2, cargo: 'Motoboy de entrega', empresa: 'Churrascaria Rota 330', cidade: 'Ribeirão Preto', uf: 'SP', tipo: 'Bico', salario: 'R$ 180 por turno + taxa', desc: 'Sexta a domingo, à noite. Moto própria acima de 150cc e CNH A.', contato: '5516900000103', data: '27/11/2026' },
  { id: 3, cargo: 'Assistente jurídico', empresa: 'Mendes Advocacia', cidade: 'Ribeirão Preto', uf: 'SP', tipo: 'CLT', salario: 'R$ 2.800', desc: 'Estudante de Direito do 6º semestre em diante. Recurso de trânsito e protocolo no DETRAN.', contato: '5516900000104', data: '26/11/2026' },
  { id: 4, cargo: 'Motorista de guincho, CNH D', empresa: 'Guincho Irmandade 24h', cidade: 'Cravinhos', uf: 'SP', tipo: 'PJ', salario: '', desc: 'Escala 12x36. Precisa conhecer as rodovias da região.', contato: '5516900000106', data: '24/11/2026' },
  { id: 5, cargo: 'Vendedor de peças', empresa: 'Moto Peças Mogiana', cidade: 'Batatais', uf: 'SP', tipo: 'CLT', salario: 'R$ 2.400 + comissão', desc: 'Balcão de motopeças. Quem conhece catálogo sai na frente.', contato: '5516900000110', data: '20/11/2026' },
  { id: 6, cargo: 'Desenhista de patch e estampa', empresa: 'Couro Bravo Selaria', cidade: 'Remoto', uf: 'SP', tipo: 'Bico', salario: '', desc: 'Arte vetorial para bordado e camiseta. Mande o portfólio.', contato: '5516900000105', data: '18/11/2026' }
];

const AREAS = ['Multa e trânsito', 'Acidente e seguro', 'Trabalhista', 'Consumidor', 'Outro'];
const DEFAULT_CASES = [
  { proto: 'JUR-2026-0187', area: 'Multa e trânsito', resumo: 'Multa por escapamento "em desacordo" na Anhanguera, dia 03/11.', status: 'Respondido', data: '05/11/2026', resposta: 'Dr. Paulo: defesa prévia protocolada. O escapamento é homologado, conforme a nota fiscal. O órgão tem 30 dias para responder.', anexos: 2 },
  { proto: 'JUR-2026-0211', area: 'Consumidor', resumo: 'Concessionária recusa garantia do câmbio dizendo que foi "uso em competição".', status: 'Em análise', data: '24/11/2026', anexos: 3 }
];

/* Irmãos que deixaram a localização ligada no app (demonstração).
   Em produção isso vem do servidor, só de quem aceitou compartilhar. */
const IRMAOS = [
  { nome: 'Tiago "Lobo"', moto: 'Harley Fat Boy', lat: -21.1902, lng: -47.7987, whats: '5516900000201', motoboy: false },
  { nome: 'Diego "Faísca"', moto: 'CG 160, motoboy', lat: -21.1688, lng: -47.8235, whats: '5516900000202', motoboy: true },
  { nome: 'Rafael "Mudo"', moto: 'Fazer 250, motoboy', lat: -21.2101, lng: -47.8302, whats: '5516900000203', motoboy: true },
  { nome: 'Edson "Velho"', moto: 'Shadow 750', lat: -21.2570, lng: -47.8150, whats: '5516900000204', motoboy: false },
  { nome: 'Wagner "Pneu"', moto: 'Bros 160, motoboy', lat: -21.1370, lng: -47.9900, whats: '5516900000205', motoboy: true },
  { nome: 'Alemão', moto: 'BMW R 1250 GS', lat: -21.3400, lng: -47.7290, whats: '5516900000206', motoboy: false },
  { nome: 'Juninho "Gaiola"', moto: 'Titan 160, motoboy', lat: -21.0180, lng: -47.7640, whats: '5516900000207', motoboy: true }
];

/* Emblema e destaque do cupom de cada aliado (fictícios) */
const LOGOS = {
  1: { forma: 'circulo', icone: 'pistao', topo: 'GARAGEM 13', base: 'CUSTOM · RP', pct: '15%' },
  2: { forma: 'hex', icone: 'pneu', topo: 'PNEU BOM', base: 'MOTO CENTER', pct: '10%' },
  3: { forma: 'faixa', icone: 'chama', topo: 'ROTA 330', base: 'CHURRASCARIA', pct: '20%' },
  4: { forma: 'escudo', icone: 'balanca', ini: 'PM', base: 'ADVOCACIA', pct: '30%' },
  5: { forma: 'losango', icone: 'agulha', topo: 'COURO', base: 'BRAVO SELARIA', pct: 'GRÁTIS' },
  6: { forma: 'hex', icone: 'gancho', topo: 'GUINCHO', base: 'IRMANDADE 24H', pct: '50 KM' },
  7: { forma: 'circulo', icone: 'mao', topo: 'FISIO MOTION', base: 'REABILITAÇÃO', pct: '25%' },
  8: { forma: 'faixa', icone: 'xicara', topo: 'CAFÉ DO', base: 'ABUTRE', pct: 'GRÁTIS' },
  9: { forma: 'escudo', icone: 'escudo', ini: 'AS', base: 'SEGUROS', pct: '12%' },
  10: { forma: 'losango', icone: 'chave', topo: 'MOGIANA', base: 'MOTO PEÇAS', pct: '8%' }
};

const SEDES = ['Sede Ribeirão Preto', 'Nômades', 'Outra sede'];
const GRADUACOES = ['Prospect', 'Full Patch', 'Road Captain', 'Sargento de Armas', 'Secretário', 'Tesoureiro', 'Vice-presidente', 'Presidente', 'Veterano'];
