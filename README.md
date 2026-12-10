<div align="center">

<img src="https://ik.imagekit.io/z46iokdm7/Gemini_Generated_Image_c4yfw5c4yfw5c4yf.png" alt="Logo do Vizin" width="420" />

### Rede de Empreendedores Locais de Niterói e Região

**O melhor do seu bairro, a um toque.**

Uma plataforma full-stack para aproximar moradores de empreendedores locais, dar visibilidade a pequenos negócios e facilitar a descoberta de produtos e serviços na região.

[![CI — Vizin Fullstack](https://github.com/danielnascimen-to/vizin/actions/workflows/ci.yml/badge.svg)](https://github.com/danielnascimen-to/vizin/actions/workflows/ci.yml)

[![Aplicação](https://img.shields.io/badge/Acessar-Vizin-2563EB?style=for-the-badge)](https://vizin-rho.vercel.app/mural)
[![Frontend](https://img.shields.io/badge/Frontend-Vercel-000000?style=for-the-badge&logo=vercel)](https://vizin-rho.vercel.app)
[![API](https://img.shields.io/badge/API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=102820)](https://vizin-api-z26s.onrender.com/swagger-ui/index.html)
[![Java](https://img.shields.io/badge/Java-25-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5.x-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=111827)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

[Aplicação publicada](https://vizin-rho.vercel.app/mural) ·
[Documentação da API](https://vizin-api-z26s.onrender.com/swagger-ui/index.html) ·
[Repositório](https://github.com/danielnascimen-to/vizin)

</div>

---

## Sumário

- [Sobre o projeto](#-sobre-o-projeto)
- [Alinhamento com os ODS da ONU](#-alinhamento-com-os-objetivos-de-desenvolvimento-sustentável-ods)
- [Galeria da aplicação](#-galeria-da-aplicação)
- [Funcionalidades](#-funcionalidades)
- [Perfis e permissões](#-perfis-e-permissões)
- [Tecnologias utilizadas](#-tecnologias-utilizadas)
- [Arquitetura](#-arquitetura)
- [Banco de dados e migrations](#-banco-de-dados-e-migrations)
- [Segurança e privacidade](#-segurança-e-privacidade)
- [Documentação da API](#-documentação-da-api)
- [Executar localmente](#-executar-localmente)
- [Testes e qualidade](#-testes-e-qualidade)
- [Deploy e infraestrutura](#-deploy-e-infraestrutura)
- [Roadmap](#-roadmap)
- [Licença](#-licença)
- [Autor](#-autor)

---

## 💡 Sobre o projeto

O **Vizin** é uma aplicação web full-stack criada para conectar moradores a empreendedores e prestadores de serviços locais. A plataforma reúne negócios em um mural pesquisável, permite explorar serviços e produtos, consultar avaliações e localizar estabelecimentos por bairro ou proximidade no mapa interativo.

Além da experiência pública, o sistema oferece recursos para que empreendedores gerenciem seus negócios e para que a equipe administrativa conduza processos de aprovação, moderação, suporte e governança com separação de privilégios.

A cobertura regional contempla os bairros de Niterói e localidades próximas, incluindo São Gonçalo, Maricá, Itaboraí e Rio de Janeiro.

### Acesse a aplicação

- **Mural:** https://vizin-rho.vercel.app/mural
- **Swagger / OpenAPI:** https://vizin-api-z26s.onrender.com/swagger-ui/index.html *(disponível quando `SWAGGER_ENABLED=true` no ambiente)*

> **Nota sobre hospedagem:** a API está publicada no Render. Dependendo do plano e do período de inatividade, a primeira requisição pode levar alguns instantes para responder enquanto o serviço é inicializado.

---

## 🌍 Alinhamento com os Objetivos de Desenvolvimento Sustentável (ODS)

O **Vizin** foi desenvolvido como uma solução tecnológica alinhada aos princípios do **Programa Transforma Futuros**, conectando tecnologia, inovação, empreendedorismo e impacto social.

A proposta busca fortalecer o comércio local, ampliar a visibilidade de pequenos empreendedores e facilitar a conexão entre consumidores e prestadores de serviços de sua região, contribuindo principalmente para os seguintes Objetivos de Desenvolvimento Sustentável da ONU:

### ODS 8 — Trabalho Decente e Crescimento Econômico

O Vizin contribui para o fortalecimento do empreendedorismo local, oferecendo ferramentas digitais para divulgação de produtos e serviços, aproximação de potenciais clientes e ampliação das oportunidades de geração de renda.

### ODS 11 — Cidades e Comunidades Sustentáveis

Com o mapa interativo, a busca por bairros e o filtro por raio de proximidade em Niterói e região, a plataforma estimula o consumo local e fortalece a economia de bairro.

### ODS 10 — Redução das Desigualdades

A plataforma busca democratizar o acesso à divulgação digital, proporcionando aos pequenos empreendedores uma alternativa para apresentar seus negócios e competir por oportunidades no ambiente digital.

### ODS 4 — Educação de Qualidade

Por meio de sua área de cursos e capacitação, o Vizin também contempla o incentivo à aprendizagem e ao desenvolvimento de conhecimentos que contribuem para a evolução profissional dos empreendedores.

**Impacto esperado:** contribuir para o fortalecimento da economia local, ampliar oportunidades para pequenos empreendedores e incentivar a inclusão digital e o desenvolvimento profissional.

---

## 🖼️ Galeria da aplicação

<details open>
<summary><strong>01 · Mural e descoberta de negócios</strong></summary>

| Mural — tema claro | Mural — tema escuro |
|:---:|:---:|
| ![Mural no tema claro](docs/screenshots/mural-claro.png) | ![Mural no tema escuro](docs/screenshots/mural-escuro.png) |

| Filtros e pesquisa | Destaques e cards de empreendedores |
|:---:|:---:|
| ![Filtros do mural](docs/screenshots/filtros-mural.png) | ![Cards de empreendedores](docs/screenshots/cards-empreendedores.png) |

</details>

<details>
<summary><strong>02 · Mapa e localização</strong></summary>

| Mapa interativo de Niterói e região | Pesquisa por bairro e raio |
|:---:|:---:|
| ![Mapa interativo](docs/screenshots/mapa-interativo.png) | ![Filtros de localização](docs/screenshots/filtros-localizacao.png) |

</details>

<details>
<summary><strong>03 · Negócios, produtos e serviços</strong></summary>

| Detalhes do negócio | Catálogo de serviços |
|:---:|:---:|
| ![Detalhes do negócio](docs/screenshots/detalhes-negocio.png) | ![Catálogo de serviços](docs/screenshots/catalogo-servicos.png) |

| Cadastro / edição de serviço | Avaliações e comentários |
|:---:|:---:|
| ![Cadastro de serviço](docs/screenshots/cadastro-servico.png) | ![Avaliações](docs/screenshots/avaliacoes.png) |

</details>

<details>
<summary><strong>04 · Conta e área do empreendedor</strong></summary>

| Login | Cadastro de usuário |
|:---:|:---:|
| ![Login](docs/screenshots/login.png) | ![Cadastro](docs/screenshots/cadastro.png) |

| Meus Negócios | Formulário de negócio e privacidade de endereço |
|:---:|:---:|
| ![Meus negócios](docs/screenshots/meus-negocios.png) | ![Formulário de negócio](docs/screenshots/formulario-negocio.png) |

| Meu Perfil e segurança da conta |
|:---:|
| ![Meu perfil](docs/screenshots/meu-perfil.png) |

</details>

<details>
<summary><strong>05 · Moderação, governança e suporte</strong></summary>

| Painel administrativo | Fila de aprovação |
|:---:|:---:|
| ![Painel administrativo](docs/screenshots/painel-admin.png) | ![Fila de aprovação](docs/screenshots/fila-aprovacao.png) |

| Chat de moderação | Central de suporte |
|:---:|:---:|
| ![Chat de moderação](docs/screenshots/chat-moderacao.png) | ![Central de suporte](docs/screenshots/central-suporte.png) |

| Gestão de equipe e governança Master |
|:---:|
| ![Painel de equipe](docs/screenshots/painel-equipe.png) |

</details>

<details>
<summary><strong>06 · Cursos, notificações e experiência mobile</strong></summary>

| Cursos e capacitação | Central de notificações |
|:---:|:---:|
| ![Cursos](docs/screenshots/cursos.png) | ![Notificações](docs/screenshots/notificacoes.png) |

| Experiência mobile — tema claro | Experiência mobile — tema escuro |
|:---:|:---:|
| ![Mural mobile claro](docs/screenshots/mobile-claro.jpeg) | ![Mural mobile escuro](docs/screenshots/mobile-escuro.jpeg) |

</details>

<details>
<summary><strong>07 · Documentação da API</strong></summary>

| Swagger UI / OpenAPI |
|:---:|
| ![Documentação Swagger](docs/screenshots/swagger-ui.png) |

[Abrir documentação interativa da API](https://vizin-api-z26s.onrender.com/swagger-ui/index.html)

</details>

---

## ✨ Funcionalidades

### Para visitantes e clientes

- **Mural de empreendedores:** listagem de negócios aprovados com paginação, pesquisa textual e filtros por ramo de atuação, bairro/região e tipo de atendimento (`PRESENCIAL`, `DOMICILIO`, `ONLINE` e `HIBRIDO`).
- **Descoberta por localização:** mapa interativo com cobertura ampliada de bairros de Niterói e região, geolocalização do navegador, filtros por raio de proximidade (`3 km`, `5 km`, `10 km`, `25 km`) e diferenciação visual entre pino de bairro aproximado e pino exato.
- **Contato direto:** atalhos para WhatsApp, telefone, e-mail, Instagram, site/portfólio e Google Maps, conforme os dados disponibilizados pelo negócio.
- **Catálogo de produtos e serviços:** consulta de ofertas vinculadas aos empreendimentos aprovados.
- **Avaliações:** notas de 1 a 5 estrelas e comentários em negócios e serviços.
- **Tema claro e escuro:** alternância persistente da interface sem bloqueio de CSP.

### Para usuários cadastrados e empreendedores

- **Gestão de negócios:** cadastro e edição de empreendimentos próprios, com escolha entre exibir apenas o bairro ou informar endereço completo geocodificado via Nominatim/OpenStreetMap.
- **Gestão de serviços:** inclusão, edição e remoção de produtos/serviços vinculados a negócios aprovados.
- **Acompanhamento de avaliações:** visualização de notas e comentários recebidos e solicitação de análise para exclusão de avaliações mediante justificativa.
- **Gestão de perfil:** atualização de informações pessoais e troca de senha com validação de complexidade.
- **Alteração de e-mail:** solicitação sujeita à aprovação administrativa (com bloqueio de auto-aprovação).
- **Chat com a moderação:** comunicação direta com a equipe administrativa sobre cada cadastro.
- **Notificações:** acompanhamento de atualizações, pendências e solicitações.
- **Cursos e conteúdos:** acesso à área de capacitação disponível para usuários autenticados.
- **Central de suporte:** consulta de orientações e envio de solicitações de ajuda.

### Para administradores

- **Moderação de empreendedores:** análise, aprovação ou rejeição de cadastros pendentes, com justificativa e baixa automática das notificações ao resolver.
- **Denúncias de serviços:** análise de denúncias e tratamento de anúncios irregulares.
- **Moderação de avaliações:** análise de solicitações de exclusão com limpeza de registros órfãos.
- **Solicitações de exclusão de negócios:** aprovação ou rejeição de pedidos e fluxo de encaminhamento ao Admin Master para negócios já aprovados.
- **Suporte:** acompanhamento e resposta a tickets com isolamento de notificações por administrador (*fan-out*).
- **Gestão de usuários e equipe:** administração de permissões e papéis, com promoção e rebaixamento de administradores restritos exclusivamente ao **Admin Master**.
- **Governança:** registro de `decidido_por_usuario_id` para rastreabilidade das decisões administrativas.

---

## 👥 Perfis e permissões

| Perfil | Principais permissões |
|:---|:---|
| **Visitante** | Consultar mural, mapa, negócios, serviços, avaliações e informações públicas. |
| **Usuário autenticado** | Gerenciar perfil, avaliar, comentar, utilizar suporte e acessar a área de cursos. |
| **Empreendedor** | Cadastrar e gerenciar negócios próprios, controlar privacidade de endereço, administrar serviços e acompanhar avaliações e solicitações. |
| **Administrador** | Moderar cadastros pendentes, denúncias, solicitações e suporte; solicitar ao Admin Master ações sensíveis (exclusão direta ou remoção de negócios já aprovados). |
| **Administrador principal (Master)** | Único perfil autorizado a promover/rebaixar administradores, executar exclusões diretas e aprovar solicitações sensíveis, com conta protegida contra rebaixamento e troca de e-mail via fluxo comum. |

---

## 🧰 Tecnologias utilizadas

| Camada | Tecnologias |
|:---|:---|
| **Back-end** | Java 25 (LTS), Spring Boot 3.5.x |
| **Segurança** | Spring Security, JWT, refresh tokens rotativos, BCrypt |
| **Persistência** | Spring Data JPA, Hibernate |
| **Banco de dados** | MySQL 8 |
| **Migrations** | Flyway — V1 a V21 |
| **Validação** | Bean Validation e `PasswordPolicy` centralizada |
| **Documentação da API** | Springdoc OpenAPI / Swagger UI (controlado via `SWAGGER_ENABLED`) |
| **Front-end** | React 18, TypeScript 5.9, Vite |
| **Mapas** | Leaflet / OpenStreetMap / Nominatim |
| **Testes back-end** | JUnit 5, Mockito, Spring Security Test, Testcontainers (MySQL 8) |
| **Testes front-end** | Vitest, Playwright, ESLint e TypeScript |
| **CI/CD e manutenção** | GitHub Actions e Dependabot |
| **Hospedagem front-end** | Vercel |
| **Hospedagem back-end** | Render |

---

## 🏗️ Arquitetura

O projeto utiliza uma arquitetura full-stack separada em duas aplicações:

- **Front-end:** aplicação web SPA responsável pela interface, navegação, formulários, mapa interativo e comunicação com a API.
- **Back-end:** API REST responsável por autenticação, autorização, validações, regras de negócio, persistência e governança.
- **Banco de dados:** armazenamento relacional versionado por migrations Flyway.

### Visão simplificada

```text
┌──────────────────────────────┐
│          Navegador           │
│       React + TypeScript     │
│          Vercel              │
└──────────────┬───────────────┘
               │ HTTPS / REST
               ▼
┌──────────────────────────────┐
│           API REST           │
│      Java 25 + Spring Boot   │
│           Render             │
├──────────────────────────────┤
│ Controllers · Services       │
│ DTOs · Security · Repositories│
└──────────────┬───────────────┘
               │ JPA / Hibernate
               ▼
┌──────────────────────────────┐
│           MySQL 8            │
│       Flyway migrations      │
└──────────────────────────────┘
```

### Organização do repositório

```text
vizin/
├── backend/
│   └── src/main/
│       ├── java/com/vizin/
│       │   ├── config/
│       │   ├── controller/
│       │   ├── dto/
│       │   ├── exception/
│       │   ├── model/
│       │   ├── repository/
│       │   ├── security/
│       │   ├── service/
│       │   └── util/
│       └── resources/
│           └── db/migration/
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── services/
│       ├── types/
│       └── utils/
├── docs/
│   └── screenshots/
└── .github/
    ├── dependabot.yml
    └── workflows/
```

---

## 🗄️ Banco de dados e migrations

A estrutura do banco é controlada pelo **Flyway** (**V1 a V21**), permitindo versionar e aplicar alterações de esquema de forma reproduzível entre ambiente local, testes de integração com Testcontainers e produção.

As migrations cobrem:

- Usuários, autenticação, `token_version` e flag `admin_principal`.
- Empreendedores, negócios e campos opcionais de endereço completo com coordenadas.
- Produtos e serviços.
- Avaliações e comentários (com constraint `CHECK` para notas entre 1 e 5).
- Notificações isoladas por usuário/administrador.
- Mensagens de moderação.
- Denúncias de serviços.
- Solicitações de exclusão de avaliações, negócios, ações Master e alteração de e-mail com coluna de auditoria `decidido_por_usuario_id`.
- Suporte e conteúdos de cursos.
- Refresh tokens persistidos via hash SHA-256.

---

## 🔐 Segurança e privacidade

A aplicação possui mecanismos de segurança distribuídos entre autenticação, autorização, validação de dados e governança administrativa:

### Autenticação e sessões

- Autenticação baseada em JWT *stateless* com exigência explícita de `JWT_SECRET` (mínimo de 32 caracteres fora do profile `dev`).
- Validação de `uid`, `role` e `tokenVersion` nas requisições protegidas.
- Refresh tokens com rotação atômica, armazenamento em hash SHA-256, detecção de reuso com revogação global de sessões e limpeza agendada de registros expirados/revogados antigos.
- Senhas protegidas com BCrypt e política única de complexidade (`PasswordPolicy`: 8 a 72 bytes, com maiúscula, minúscula, número e símbolo, sem espaços).

### Autorização e governança

- Identificação do administrador principal pela flag `admin_principal` no banco combinada com `ROLE_ADMIN`.
- Promoção/rebaixamento de administradores, rejeição/exclusão direta de negócios aprovados e exclusão direta de contas restritos ao **Admin Master**.
- Proteção contra troca de e-mail da conta Master e bloqueio de auto-aprovação de solicitações.
- Registro do decisor (`decidido_por_usuario_id`) nas tabelas de solicitações administrativas.

### Validação, erros e cabeçalhos HTTP

- Limite de payload no filtro HTTP (`RequestBodySizeLimitFilter`) e validação de tamanho de imagem antes de processamento.
- Tratamento centralizado no `GlobalExceptionHandler` para falhas 4xx (`400`, `401`, `403`, `404`, `405`, `413`, `415`) sem mascará-las como `500`, e retorno `400` para senha atual incorreta no perfil sem derrubar a sessão ativa.
- Remoção automática de avaliações órfãs ao excluir negócios, serviços ou usuários e ocultação de `usuarioId` (`@JsonIgnore`) nas respostas públicas de avaliações.
- Cabeçalhos de segurança no `frontend/vercel.json`, incluindo `Content-Security-Policy` (sem scripts inline), `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` e `Permissions-Policy`.

### Privacidade da localização

O empreendedor escolhe entre divulgar **apenas o bairro/região** ou informar o **endereço completo**. Quando a opção de endereço completo não está habilitada, o front-end limpa o campo e o back-end descarta e zera `enderecoCompleto`, `latitude` e `longitude` (com higienização retroativa na migration `V21`), utilizando apenas o centro aproximado do bairro no mapa. Quando coordenadas são informadas no modo completo, o back-end valida se estão dentro da área de cobertura de Niterói e região metropolitana do Rio de Janeiro (`lat ∈ [-23.1, -22.6]`, `lng ∈ [-43.8, -42.5]`).

---

## 📚 Documentação da API

A API possui documentação interativa baseada em OpenAPI / Swagger UI (desativada por padrão em produção por segurança e habilitável via `SWAGGER_ENABLED=true` ou profile `dev`).

**[Acessar Swagger UI](https://vizin-api-z26s.onrender.com/swagger-ui/index.html)**

| Módulo | Exemplos de operações |
|:---|:---|
| Autenticação e perfil | Cadastro, login, refresh token, logout e gerenciamento de perfil |
| Empreendedores | Consulta pública, filtros e gerenciamento de negócios |
| Serviços | Consulta pública e gerenciamento de produtos/serviços |
| Avaliações | Consulta, resumos, publicação e solicitações de exclusão |
| Cursos | Consulta e gestão de conteúdos de capacitação |
| Administração | Moderação, denúncias, solicitações Master e gestão de equipe |
| Notificações | Consulta, leitura individual/geral e baixa automática |
| Suporte | Abertura e atendimento de solicitações |

---

## 🚀 Executar localmente

### Pré-requisitos

- Java 25 (LTS)
- Maven 3.9 ou superior
- Node.js 20 ou superior e npm
- MySQL 8 (ou Docker para usar o `compose.yaml`)

### 1. Clonar o repositório

```bash
git clone https://github.com/danielnascimen-to/vizin.git
cd vizin
```

### 2. Subir o banco de dados MySQL 8

Você pode usar uma instância local do MySQL ou subir via Docker Compose (vinculado a `127.0.0.1`):

```bash
export MYSQL_ROOT_PASSWORD="root_local_dev"
export MYSQL_DATABASE="vizin"
export MYSQL_USER="vizin_user"
export MYSQL_PASSWORD="vizin_local_password"
docker compose up -d
```

### 3. Configurar as variáveis de ambiente do back-end

```bash
export DB_URL="jdbc:mysql://localhost:3306/vizin?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
export DB_USER="vizin_user"
export DB_PASSWORD="vizin_local_password"
export JWT_SECRET="substitua-por-um-segredo-forte-com-pelo-menos-32-caracteres"
export CORS_ALLOWED_ORIGINS="http://localhost:5173"
export SWAGGER_ENABLED="true"
```

Para criar o administrador principal no primeiro boot (a senha deve atender à `PasswordPolicy` — mínimo de 8 caracteres com maiúscula, minúscula, número e símbolo):

```bash
export ADMIN_NOME="Administrador Vizin"
export ADMIN_EMAIL="admin@vizin.org"
export ADMIN_PASSWORD="AdminForte@123"
```

**Nunca publique senhas, tokens ou segredos reais no repositório.**

### 4. Iniciar o back-end

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

A API ficará disponível em:

- API: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`

As migrations do Flyway (`V1` a `V21`) são aplicadas automaticamente na inicialização.

### 5. Configurar e iniciar o front-end

Em outro terminal:

```bash
cd frontend
npm install
```

Crie o arquivo `frontend/.env`:

```env
VITE_API_URL=http://localhost:8080
```

Inicie a aplicação:

```bash
npm run dev
```

O front-end ficará disponível em `http://localhost:5173`.

---

## 🧪 Testes e qualidade

### Back-end

```bash
cd backend
mvn test
```

A suíte reúne **22 testes automatizados** (12 unitários com JUnit 5/Mockito e 10 de integração ponta a ponta com Spring Security Test + **Testcontainers MySQL 8**), cobrindo JWT, rotação concorrente de refresh tokens, governança Master/Admin, privacidade de endereço, validação de coordenadas regionais, notificações e tratamento de erros 4xx. *(Os testes de integração com Testcontainers requerem Docker ativo.)*

### Front-end

```bash
cd frontend
npm run typecheck
npm run lint
npm run test:run
npm run build
npm run test:e2e
```

Valida tipagem TypeScript (`tsc --noEmit`), ESLint (`eslint .` com zero erros e zero warnings), testes unitários no Vitest (componentes, helpers, contexto de toast e privacidade em formulários), build de produção com Vite e testes E2E no Playwright.

### Integração contínua e dependências

O workflow `.github/workflows/ci.yml` (com permissão mínima `contents: read`) executa toda a suíte de back-end e front-end automaticamente em pushes e pull requests. O `.github/dependabot.yml` mantém atualizações semanais seguras (*minor/patch* e GitHub Actions) para Maven, npm e workflows.

---

## ☁️ Deploy e infraestrutura

| Componente | Serviço |
|:---|:---|
| Aplicação web | [Vercel](https://vercel.com/) |
| API REST | [Render](https://render.com/) |
| Banco de dados | MySQL 8 |
| Repositório, CI e Dependabot | [GitHub](https://github.com/danielnascimen-to/vizin) |

- **Front-end publicado:** https://vizin-rho.vercel.app
- **API publicada:** https://vizin-api-z26s.onrender.com
- **Swagger UI:** https://vizin-api-z26s.onrender.com/swagger-ui/index.html

---

## 🛣️ Roadmap

Evoluções planejadas para cenários de maior escala em nuvem:

- [ ] Verificação real de posse de e-mail por token de confirmação via provedor transacional (ex.: Amazon SES).
- [ ] Armazenamento de imagens em Object Storage com CDN e URLs pré-assinadas (ex.: Amazon S3 + CloudFront).
- [ ] Migração de sessão para cookies seguros `HttpOnly` quando front-end e API compartilharem o mesmo domínio raiz.
- [ ] Ampliação de rate limiting distribuído/WAF na borda e cotas por conta.
- [ ] Melhorias de observabilidade, métricas e alertas.
- [ ] Paginação completa e cache de leitura em consultas administrativas de alto volume.

---

## 📄 Licença

Este projeto está licenciado sob a licença **MIT**. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 👨‍💻 Autor

**Daniel Nascimento**

Desenvolvimento full-stack do projeto Vizin.

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/danielnascimen-to)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/daniel-nascimento01/)
[![Portfólio](https://img.shields.io/badge/Portfólio-12B76A?style=for-the-badge&logo=googlechrome&logoColor=white)](https://danielnascimen-to.github.io/portfolio_tjs13/)
[![E-mail](https://img.shields.io/badge/E--mail-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:nasciimento.d@gmail.com)

---

<div align="center">

**Vizin — Fortalecendo negócios locais e aproximando pessoas.**

</div>
