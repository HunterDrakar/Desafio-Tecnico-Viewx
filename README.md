# VIEWX — Instagram Reels Intelligence

Aplicação full-stack que extrai os **20 Reels mais recentes** de qualquer perfil público do Instagram, com métricas, analytics, comparação de posts e exportação CSV/PDF.

## Como rodar

```bash
docker compose up
```

Acessa http://localhost:3000. Só isso.

Para desenvolvimento local (sem Docker):

```bash
# Backend
cd backend
pip install -r requirements.txt
playwright install chromium
uvicorn app.main:app --port 8000

# Frontend (outro terminal)
cd frontend
npm install
npm run dev
```

## Onde investi mais e por quê

Priorizei o frontend. Tenho experiência full-stack com Python e React, então consegui fazer os dois lados de maneira bem simples, mas entre front e back, decidi investir mais tempo no frontend porque o diferencial pra quem vai avaliar é a experiência do usuário. A ferramenta resolve um problema de time de marketing que hoje faz tudo manual numa planilha. Se a interface não for clara e usável, o produto não resolve o problema real.

No backend foquei em robustez: duas camadas de scraping (REST direto + Playwright como fallback), cache in-memory e tratamento de rate limiting. Funcional e resiliente, sem over-engineering.

No frontend investi em dashboard de analytics com métricas agregadas, ordenação e filtros, badges de performance relativa ao perfil, comparação lado a lado de até 4 reels, exportação CSV e PDF com relatório completo, design system alinhado com os tokens do viewx.com.br (Geist, paleta escura, accent laranja), animações e responsividade.

## Stack e decisões técnicas

**Backend:** Python + FastAPI. Escolhi pelo ecossistema forte de scraping (curl_cffi pra emular fingerprint TLS, Playwright como fallback). Async nativo.

**Scraper primário:** curl_cffi fazendo requests direto nos endpoints REST internos do Instagram (`/api/v1/clips/user/`). Rápido, ~2-3s. Precisa visitar a página do perfil antes pra pegar cookies de sessão.

**Scraper fallback:** Playwright com Chromium headless. Intercepta as respostas GraphQL da rede (não depende de CSS selectors que mudam toda hora). Mais lento (~15-30s) mas robusto.

**Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4. Design tokens extraídos do viewx.com.br (fontes Geist/Geist Mono, paleta de cores, border radius).

**Infra:** Docker Compose com nginx no frontend (proxy reverso pro /api/) e uvicorn no backend. Health check no backend com depends_on no compose.

## API

`POST /api/reels` com body `{ "username": "coringa" }`

Retorna pra cada Reel: url, data de publicação, views, likes, comentários, legenda, thumbnail e flag de cross-post pro Facebook.

Status codes: 200 ok, 404 perfil privado ou inexistente, 429 rate limited, 500 erro interno.

## Como o scraping funciona

Não usa API oficial do Instagram nem serviços terceiros.

O fluxo é: visita a página do perfil com curl_cffi (que emula o fingerprint TLS do Chrome pra não ser bloqueado), pega os cookies de sessão (csrftoken, datr, ig_did), busca o user_id pelo endpoint interno de profile info, e depois busca os reels pelo endpoint de clips com paginação. Se isso falhar por qualquer motivo (rate limit, fingerprint detectado), o Playwright abre um Chromium headless, navega pra página de reels do perfil, e intercepta as respostas da rede enquanto faz scroll.

Tem cache in-memory com TTL de 5 minutos pra não ficar re-scraping o mesmo perfil. Se o Instagram retorna 401 ou 429, a API retorna HTTP 429 com mensagem amigável (não tenta fallback pro Playwright porque se tá rate limited, os dois seriam bloqueados).

## Features do frontend

Dashboard com totais, médias, engagement rate, frequência de posts, melhor reel e top hashtags (tudo com count-up animado). Barra de ordenação por views, likes, comentários, data e engagement, com filtro por texto na legenda/hashtag e toggle pra mostrar só posts do Facebook. Badges de performance relativa ao perfil (Top = acima de 2x a média, Acima = acima da média) e engagement rate em cada card. Comparação de até 4 reels lado a lado com barras visuais proporcionais. Exportação CSV com todos os dados e PDF com relatório completo (métricas, tabela, hashtags). Responsivo.

## Bônus

**Legenda de cada Reel:** vem no campo caption.text da API interna do Instagram. Fiz limpeza de encoding pra emojis que vinham com surrogates quebrados. No frontend a legenda aparece truncada em 2 linhas com botão pra expandir.

**Detecção de cross-post pro Facebook:** o Instagram não expõe um campo explícito de cross-post. A detecção usa heurísticas nos metadados retornados pela API interna: crosspost_metadata, share_to_facebook, is_fb_post_from_ig_story, fb_like_count, fb_play_count, fb_aggregated_like_count e fb_aggregated_comment_count. Retorna true (detectado), false (campos existem mas não indicam) ou null (dados insuficientes). No frontend, reels com cross-post detectado mostram um badge azul "FB". É uma heurística, pode ter falsos negativos sem acesso a conta logada.

## Uso de IA

Usei Claude Code com Opus 4.6 durante todo o desenvolvimento.

**O que a IA gerou:** estrutura do projeto e boilerplate, código base dos scrapers, componentes React com Tailwind, design system, animações, exportadores CSV/PDF, Dockerfiles e configuração do nginx.

**O que eu mudei e guiei:** as decisões de arquitetura foram minhas (Python + FastAPI pro backend, React pro frontend, priorizar o frontend). A IA inicialmente tentou usar GraphQL com doc_ids que estavam expirados. Testei manualmente no DevTools os endpoints internos do Instagram e identifiquei que o /api/v1/clips/user/ era mais estável. O scraper falhava com 401/403 até eu pesquisar que precisava visitar a página do perfil antes pra pegar os cookies. Comparei os números retornados pelo scraper com o que aparece no Instagram real pra garantir que os dados estavam corretos. Identifiquei que as captions vinham com encoding quebrado nos emojis e orientei a correção. Decidi migrar de CSS Modules pra Tailwind v4 e depois alinhar os design tokens com o site da Viewx.

**O que pesquisei por conta própria:** usei o Claude no Chrome pra extrair os design tokens do viewx.com.br (fontes, cores, border radius) e alinhar o visual do projeto com a marca. Pesquisei endpoints internos do Instagram via DevTools (Network tab), testei diferentes rotas e vi como o fingerprinting TLS funcionava. Também pesquisei os campos de cross-post do Facebook nos metadados dos reels pra montar a heurística de detecção.

## Limitações conhecidas

O Instagram pode bloquear IPs que fazem muitas requisições (o cache de 5 minutos mitiga). Funciona apenas com perfis públicos. As URLs de thumbnail expiram após algumas horas. A detecção de cross-post pro Facebook é heurística e pode ter falsos negativos.
