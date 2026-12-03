# Abutres MC · App dos Associados (protótipo)

PWA em HTML, CSS e JavaScript puros. Sem build e sem dependências para instalar.
Sede de referência: Ribeirão Preto (cerca de 2.800 associados).

## Arquivos
- `index.html`: telas
- `css/app.css`: identidade visual oficial do clube (preto e branco, cromado)
- `js/dados.js`: `CONFIG` e todos os dados de demonstração (telefones fictícios, DDD 16)
- `js/app.js`: lógica (entrada, login, cadastro, SOS, aliados, vagas, jurídico, carteirinha)
- `js/logos.js`: emblemas em SVG das empresas aliadas fictícias
- `js/intro.js`: abertura animada (estrada à noite em primeira pessoa). Para conferir um instante: `?introT=3.0`
- `js/admin.js`: painel da diretoria
- `manifest.json`, `sw.js`: instalação como app e cache offline (ao publicar mudanças, troque o nome em `CACHE`)
- `logo.png` (original) e `logo-t.png` (fundo transparente, usado nas telas)

## Como rodar
`python -m http.server 5180` dentro da pasta e abra http://localhost:5180.
GPS e service worker exigem HTTPS (ou localhost).

## Usuários de teste
Com `CONFIG.MODO_TESTE = true` (em `js/dados.js`), o login aceita dois usuários fictícios:

| Perfil | Login | Senha |
|---|---|---|
| Sócio | CPF `123.456.789-09` ou `socio@abutres.teste` | `Socio@2026` |
| Diretoria | `diretoria@abutres.teste` | `Diretoria@2026` |

Escolha o perfil certo (Sócio ou Diretoria) antes de entrar. Desligue o modo de teste antes de publicar com dados reais.

## Identidade visual
Segue o site e o Instagram oficiais: preto e branco, títulos em Alfa Slab One com efeito cromado, texto em Roboto Slab, caixa "Raça em Extinção" com borda dupla.
Não usar vermelho em nenhum lugar (pedido do clube).
Elemento assinatura: o botão de SOS em forma de conta-giros. A carteirinha é um patch com rockers, o tipo sanguíneo fica numa plaqueta de aço e a ficha médica é uma folha de papel.

## O que mudou em relação ao protótipo
- SOS: depois de capturar o GPS, mostra os **irmãos por perto** (raio em `CONFIG.RAIO_IRMAOS_KM`), com motoboys marcados, e um botão de WhatsApp para cada um com o link do mapa.
- Carteirinha: QR dinâmico removido (o clube achou desnecessário).
- Dados de exemplo trocados para a região de Ribeirão Preto. Filtro de parceiros por cidade.
- Login é a primeira tela (brasão, perfil Sócio ou Diretoria e formulário). A sessão de demonstração vale só enquanto o app está aberto. Cadastro em 3 passos (CPF validado, foto, sede, graduação, consentimento LGPD). O cadastro fica pendente de aprovação da diretoria.
- Aliados com logo (empresas fictícias, emblemas gerados em `js/logos.js`; em produção, usar o logo enviado pela empresa).
- Abertura animada: farol acende, moto acelera e inclina nas curvas, o brasão acende no farol, a moto freia e o brasão pousa na tela de entrada. Uma vez por sessão, toque para pular, desligada para quem pede menos animação.
- Login com dois perfis: **Sócio** e **Diretoria**. A diretoria entra num painel próprio: aprova ou recusa cadastros e empresas aliadas, acompanha alertas de SOS e consulta sócios.
- Cadastro de empresa exige logo ou foto da fachada (a imagem é reduzida antes de salvar). Empresa nova só aparece depois que a diretoria aprova.
- Jurídico com plantão em destaque e pedido em formato de papel timbrado, com carimbo de status nos processos.

## O que falta para produção
1. **Papéis:** no Supabase, criar o papel `diretoria` por sede e proteger com RLS tudo o que o painel lê e altera.
2. **Login e cadastro:** incluir `supabase-js`, autenticar de verdade e mandar o cadastro para aprovação. Hoje o login entra com `DEMO_USER` e o cadastro fica no localStorage (`cadastros`).
2. **Dados:** os métodos de `api` usam localStorage. Trocar por tabelas Supabase com RLS.
3. **Irmãos por perto:** hoje vem da lista fixa `IRMAOS`. Em produção, o app precisa guardar a última posição de quem aceitou compartilhar e o servidor devolve quem está no raio. Avisar todos automaticamente exige push (Web Push ou WhatsApp API), não dá para fazer só com links `wa.me`.
4. **Anexos do Jurídico:** os arquivos não são enviados, só a quantidade. Implementar upload em bucket privado.
5. **SOS:** preencher `SOS_WEBHOOK_URL` (n8n) e proteger o webhook. Trocar os telefones de `CONFIG`. Remover o botão "Usar local demo".
6. **Endereço do SOS:** usa Nominatim (OpenStreetMap). Verificar a política de uso ou trocar de provedor.
7. **LGPD:** dados de saúde e localização. Definir consentimento, acesso e retenção.
8. **Instalação:** ícones 192, 512 e maskable já estão em `icons/`. Para instalar no celular o site precisa estar publicado em HTTPS.

## Ainda não testado
GPS em celular real, instalação como app, service worker (o navegador embutido usado nos testes bloqueia), WhatsApp em aparelho.
