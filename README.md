# ⚡ FlashFood · Comanda Digital

Sistema de pedidos para a **Dark Kitchen FlashFood**: o cliente vê o cardápio, monta o carrinho, paga (simulado) e acompanha o pedido em tempo real; a cozinha/admin gerencia pratos, fichas técnicas com custo e food cost, estoque, fornecedores, compras e dashboard.

> Trabalho Final — Desenvolvimento Full-Stack · UNASP SP · SRS v3.2

## 🌐 URLs de produção

| Camada | URL |
|---|---|
| Front-end (Angular · Vercel) | https://dark-kitchen-two.vercel.app |
| Back-end (Spring Boot · Render) | https://flashfood-api.onrender.com |
| Swagger | https://flashfood-api.onrender.com/swagger-ui.html |
| Banco | PostgreSQL gerenciado no Neon (região São Paulo) |
| Repositório | https://github.com/vcixy7/dark-kitchen |

> Planos gratuitos hibernam: abra a URL da API ~1 minuto antes de usar/gravar o vídeo.

### Contas de demonstração (seed do Flyway)

| Perfil | E-mail | Senha |
|---|---|---|
| ADMIN | `admin@email.com` | `senha123` |
| GERENTE | `gerente@email.com` | `senha123` |
| COZINHEIRO | `cozinheiro@email.com` | `senha123` |
| CLIENTE | `cliente@email.com` | `senha123` |

Na tela de login, escolha o perfil em **Acessar como** e clique em **Usar conta de demonstração**.

⚠️ São contas públicas de demonstração exigidas pelo SRS. Em uso real, troque as senhas em **Minha conta** / **Usuários**.

---

## 🧱 Stack

| Camada | Tecnologias |
|---|---|
| Back-end | Java 17 · Spring Boot 3.5 · Spring Data JPA/Hibernate · Spring Security + JWT (jjwt) · Bean Validation · Flyway · SpringDoc OpenAPI · Maven |
| Front-end | Angular 21 (standalone + signals) · TypeScript · Reactive Forms (FormArray na ficha técnica) · Bootstrap 5 + Bootstrap Icons · Chart.js (ng2-charts) |
| Banco | PostgreSQL 15+ (Flyway `V1__create_tables.sql`, `V2__seed_data.sql`, `V3__cardapio_ampliado.sql`: 10 categorias e 35 pratos com ficha técnica) |
| Deploy | Render (API, via Docker) · Vercel ou Netlify (front) · Neon/Render (Postgres) |

```
dark-kitchen/
├── backend/                     # API Spring Boot
│   └── src/main/java/br/com/flashfood/comanda/
│       ├── controller/          # endpoints REST (só recebem request e chamam o service)
│       ├── service/             # TODAS as regras de negócio (RN01–RN10)
│       ├── repository/          # interfaces JPA + queries do dashboard
│       ├── model/               # @Entity e enums
│       ├── dto/                 # request/response (nunca expõe Entity)
│       ├── config/              # SecurityConfig, CorsConfig, OpenApi, Jackson
│       ├── security/            # JWT, filtro, proteção contra força bruta
│       ├── exception/           # @RestControllerAdvice com erros padronizados
│       └── validation/          # @CNPJ (algoritmo dos dígitos)
├── frontend/                    # SPA Angular
│   └── src/app/
│       ├── core/                # AuthService, interceptors, guards, ApiService, carrinho
│       ├── shared/              # componentes reutilizáveis (modal, paginação, badges)
│       └── features/
│           ├── public/          # cardápio, carrinho, checkout, login, cadastro, pedidos
│           └── admin/           # dashboard, cozinha, pedidos, pratos/fichas, estoque...
├── docs/DER.png                 # diagrama entidade-relacionamento (fonte: DER.mmd)
├── docker-compose.yml           # Postgres + API locais
└── render.yaml                  # blueprint do Render
```

![DER](docs/DER.png)

---

## ▶️ Como rodar localmente

Pré-requisitos: **Java 17+**, **Maven 3.9+**, **Node 22+**, **PostgreSQL 15+** (ou Docker).

### 1. Banco + API

Com Docker (mais simples):

```bash
docker compose up --build
```

Ou com um PostgreSQL local (banco `comanda`, usuário/senha `comanda`):

```bash
cd backend
mvn spring-boot:run
```

Variáveis opcionais: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS` (veja `backend/.env.example`). Sem `JWT_SECRET` em desenvolvimento, a API gera um segredo aleatório a cada start; **no perfil `prod` ela se recusa a subir sem ele**.

API em `http://localhost:8080` · Swagger em `http://localhost:8080/swagger-ui.html`. O Flyway cria as tabelas e o seed na primeira execução.

### 2. Front-end

```bash
cd frontend
npm install
npm start
```

Abra `http://localhost:4200`.

### 3. Testes

```bash
cd backend
mvn test
```

Roda os testes unitários (custo/food cost com o exemplo do SRS, CNPJ). Com `SPRING_DATASOURCE_URL` apontando para um Postgres, roda também o teste de integração do fluxo completo (pedido → baixa → cancelamento com estorno → RBAC). O GitHub Actions (`.github/workflows/ci.yml`) executa tudo com um Postgres de serviço e faz o build de produção do front.

---

## 🚀 Deploy (passo a passo)

### Banco: Neon (ou Render PostgreSQL)

1. Crie um projeto gratuito no [Neon](https://neon.tech) e copie host, banco, usuário e senha.
2. Monte a URL JDBC: `jdbc:postgresql://<host>/<banco>?sslmode=require`

### API: Render

1. No Render, faça **New → Blueprint** apontando para este repositório (usa o `render.yaml`), ou **New → Web Service → Docker** com *Root Directory* `backend`.
2. Defina as variáveis de ambiente:

| Variável | Exemplo |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://ep-xxx.neon.tech/neondb?sslmode=require` |
| `SPRING_DATASOURCE_USERNAME` | usuário do Neon |
| `SPRING_DATASOURCE_PASSWORD` | senha do Neon |
| `JWT_SECRET` | 32+ caracteres aleatórios (`openssl rand -base64 48`); o blueprint gera sozinho |
| `CORS_ALLOWED_ORIGINS` | `https://SEU-PROJETO.vercel.app,http://localhost:4200` |
| `APP_TIMEZONE` | `America/Sao_Paulo` |
| `APP_AUTO_FINALIZAR_MINUTOS` | opcional, padrão `60`: pedidos em "Saiu para entrega" há mais tempo que isso são finalizados pelo sistema (`0` desliga) |
| `RATE_LIMIT_GENERAL` / `RATE_LIMIT_AUTH` / `RATE_LIMIT_ORDERS` | opcionais, padrão `300` / `20` / `10` requisições por minuto por IP |

3. Health check: `/actuator/health`. Teste em `https://SEU-SERVICO.onrender.com/swagger-ui.html`.

### Front-end: Firebase Hosting (alternativa à Vercel)

O site Angular é estático e pode ficar no Firebase Hosting do projeto `flashfood-5956a-4f1e8` (já configurado em `frontend/firebase.json`). A API e o banco continuam no Render/Neon: o Firebase não roda Spring Boot nem PostgreSQL no plano gratuito.

```bash
cd frontend
npm install
npm install -g firebase-tools
firebase login
# edite src/environments/environment.prod.ts com a URL da API (…onrender.com/api)
npx ng build --configuration production
firebase deploy --only hosting
```

Depois coloque `https://flashfood-5956a-4f1e8.web.app` em `CORS_ALLOWED_ORIGINS` na API.

### Front-end: Vercel (ou Netlify)

1. Importe o repositório com **Root Directory = `frontend`** (o `vercel.json`/`netlify.toml` já configura build, saída e rotas SPA).
2. Variável de ambiente: `API_URL=https://SEU-SERVICO.onrender.com/api`. O script `scripts/set-env.mjs` grava essa URL no `environment.prod.ts` durante o build.
3. Depois do deploy, coloque a URL do front em `CORS_ALLOWED_ORIGINS` na API e preencha a tabela de URLs no topo deste README.

---

## ✅ Requisitos atendidos

| Bloco (SRS §9.2) | Requisitos | Onde |
|---|---|---|
| 1. Cardápio público e carrinho | RF-001 a RF-003 | `GET /api/cardapio` (filtro por categoria e busca) · `features/public/cardapio.ts` (detalhe em modal) · `core/carrinho.service.ts` (signal + localStorage, quantidade, observações e subtotais) |
| 2. Jornada do cliente | RF-004 a RF-008 | cadastro e login com JWT e redirecionamento para o checkout · checkout com pagamento simulado · timeline com atualização automática · histórico paginado |
| 3. CRUD de cardápio | RF-009, RF-010, RF-014 | categorias, pratos (ATIVO/INATIVO/PAUSADO) e modo de preparo |
| 4. Ficha técnica e custos | RF-011 a RF-013 | `FichaTecnicaService`: `custo = Σ(qtd × FC × custo_unitário) ÷ rendimento`, com conversão G↔KG e ML↔L · simulação em tempo real (`POST /api/admin/pratos/custo/simular`) · food cost verde/amarelo/vermelho |
| 5. Pedidos e cozinha | RF-015, RF-016, RF-019, RF-020 | quadro da cozinha (atualiza a cada 10s) · ciclo de status validado no service · lista paginada com filtros de status, canal e período · detalhe com timeline |
| 6. Integração pedido-estoque | RF-017, RF-018 | `EstoqueService.baixarPorPedido` (@Transactional + `SELECT … FOR UPDATE`) · cancelamento com motivo cria movimentações `ESTORNO` |
| 7. Fornecedores e compras | RF-021 a RF-026 | CNPJ validado · catálogo · cotação ordenada por preço · compra RASCUNHO → ENVIADO → RECEBIDO · entrada no estoque, novo custo e gráfico de histórico de preços |
| 8. Estoque | RF-027 a RF-033 | ingredientes · entrada manual/automática com lote e validade · saídas com motivo · saldo = entradas − saídas · alertas (badge no menu) · movimentações |
| 9. Dashboard | RF-034 a RF-037 | KPIs do dia · top 5 por período · estoque crítico · gráfico de linha + tabela por dia |
| 10. Autenticação e RBAC | RF-038 a RF-043 | `/api/auth/login` e `/register` · 4 perfis com `@PreAuthorize` + regras por URL · CRUD de usuários (ADMIN) · `HttpInterceptor` (Bearer + 401 → login) · `authGuard`/`roleGuard` |

**Regras de negócio** (todas no Service): RN01 prato ATIVO exige ficha · RN02 alerta de food cost > 35% · RN03 falta de estoque → 422 com o que falta · RN04 após EM_PREPARO só GERENTE/ADMIN cancelam · RN05 custo atualizado no recebimento · RN06 exclusão lógica · RN07 CNPJ · RN08 FC ≥ 1,0 · RN09 só pratos ativos no cardápio · RN10 e-mail único → 409.

### Permissões por perfil

Segue a tabela de perfis do SRS (§1.3): o **ADMIN** (dono) tem poder total. O **GERENTE** cuida da operação (pedidos, estoque, fornecedores e dashboard), mas não mexe em cardápio, custos nem usuários. O **COZINHEIRO** só toca o preparo.

| Área | ADMIN (dono) | GERENTE | COZINHEIRO | CLIENTE |
|---|:-:|:-:|:-:|:-:|
| Cardápio público, carrinho, checkout, meus pedidos | | | | ✅ |
| Cozinha: Recebido → Confirmado → Em preparo → Pronto | ✅ | ✅ | ✅ | |
| Saiu para entrega / Finalizado | ✅ | ✅ | | |
| Cancelar pedido antes de EM_PREPARO | ✅ | ✅ | ✅ | ✅ (o próprio) |
| Cancelar pedido depois de EM_PREPARO (RN04) | ✅ | ✅ | | |
| Dashboard | ✅ | ✅ | | |
| Estoque (saldo, alertas, perdas, ajustes) | ✅ | ✅ | | |
| Fornecedores, catálogo, cotação e compras | ✅ | ✅ | | |
| Pratos, fichas técnicas, categorias | ✅ | | | |
| Ingredientes: cadastro e custo | ✅ | só consulta | | |
| Usuários | ✅ | | | |

**Compras:** cada fornecedor só oferece os produtos do próprio catálogo, com preço e prazo de entrega dele. A cotação mostra lado a lado o fornecedor **mais barato** e o **mais rápido**.

## 🚚 Ciclo do pedido

O sistema é de **delivery** (Dark Kitchen sem salão, SRS §1.1): não existe "consumir no local".
`RECEBIDO → CONFIRMADO → EM_PREPARO → PRONTO → SAIU_ENTREGA → FINALIZADO` (ou `CANCELADO`).
**FINALIZADO** significa entregue ao cliente. O gerente pode marcar manualmente, ou o sistema finaliza sozinho depois de `APP_AUTO_FINALIZAR_MINUTOS` em "Saiu para entrega" (SRS §8.2, passo 6: "automático ou manual").

## 🔒 Segurança

- Senhas com **BCrypt**; nenhuma resposta contém senha ou hash (DTOs em todas as respostas).
- **JWT HS256** com expiração de 8h, emissor validado e segredo só por variável de ambiente (obrigatório em `prod`). A cada requisição a API confere no banco se o usuário continua **ATIVO**, então quem é desativado perde o acesso na hora.
- **RBAC em duas camadas**: regras por URL no `SecurityConfig` e `@PreAuthorize` em cada controller; guards no Angular.
- **IDOR**: o cliente só acessa os próprios pedidos (pedido de outra pessoa responde 404).
- **Preços nunca vêm do cliente**: o valor do pedido é calculado no servidor.
- **Força bruta**: depois de 5 logins errados do mesmo IP para um e-mail, ou de 10 erros na mesma conta vindos de qualquer IP, a API responde 429 por 15 minutos. O tempo de resposta é o mesmo para e-mail inexistente, o que evita descobrir contas.
- **Rate limit por IP** (janela de 1 minuto): 300 requisições no geral, 20 em login/cadastro e 10 pedidos novos. O excesso recebe 429 com o cabeçalho `Retry-After`.
- **CORS** restrito aos domínios configurados, sessão stateless e headers de segurança (HSTS, X-Frame-Options, nosniff, Referrer-Policy) na API e no front.
- **Concorrência de estoque**: os ingredientes ficam travados (`PESSIMISTIC_WRITE`) durante a baixa. No teste, 20 confirmações simultâneas disputando 5 unidades resultaram em exatamente 5 aceitas e 15 recusadas (422), e o estoque nunca ficou negativo.
- **RLS (Row Level Security)**: não é necessário. O banco só é acessado pela API, com um único usuário de banco; o isolamento por usuário é feito no back-end (RBAC + verificação de dono do pedido), e o banco não fica exposto ao navegador como no Supabase/Firebase.
- Erros padronizados pelo `@RestControllerAdvice`, sem stack trace; validações com Bean Validation e mensagens em pt-BR.
- `ddl-auto=validate` (o schema é só do Flyway) e paginação com tamanho máximo em todas as listagens.
- O front aceita só `returnUrl` interno (sem open redirect) e sanitiza o carrinho lido do `localStorage`.

## 📜 Histórico

A primeira versão do FlashFood (Angular + Firebase, marketplace multi-restaurante com motoboy) continua no histórico do Git. Ela foi reestruturada para a stack obrigatória do SRS (Spring Boot + Angular + PostgreSQL). Da versão antiga ficaram a identidade visual (cores, logo, cartão de login e vídeo promocional). O arquivo com logins e senhas dos restaurantes e a configuração do Firebase saíram do código.
