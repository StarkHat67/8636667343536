# Brasa & Brito — Plataforma Full-Stack para Lanchonetes

Aplicação web progressiva (PWA) responsiva e minimalista para gestão completa de lanchonetes e hamburguerias artesanais, inspirada no layout editorial **Brasa & Brito**, otimizada para **Android, iOS e Desktop** e pronta para rodar 100% no plano gratuito.

---

## Arquitetura & Stack Tecnológica

### Frontend & Experiência Mobile (Android / iOS)
- **React 19 + TypeScript + Vite**: SPA modular, tipagem estrita e bundle otimizado.
- **Tailwind CSS v4 (`@tailwindcss/vite`)**: Estilização utilitária com suporte nativo a **Modo Escuro / Claro** (`@custom-variant dark`) preservando a paleta editorial carvão & creme (`#14110f` / `#f6efe1`) com destaque em brasa (`#d2541c`).
- **PWA (`vite-plugin-pwa`)**: Manifesto Web App, Service Worker com cache offline, ícones `192x192`, `512x512` e `apple-touch-icon.png` (180x180) para instalação nativa na tela inicial do Android e iOS Safari.
- **Notificações Push & Tempo Real**: Sincronização via Firestore `onSnapshot` aliada à `Notification API` e Service Worker para alertar clientes sobre mudanças de status do pedido e alertar a cozinha sobre novos pedidos.

### Backend & Checkout na Entrega / Retirada
- **Node.js + Express (`server.ts`)**: Servidor unificado (porta `3000`) servindo middleware Vite em desenvolvimento, build estático em produção e endpoint de verificação `/api/health`.
- **Pagamento na Entrega ou Retirada (Sem taxas de gateway)**:
  - **Cartão na maquininha (`card_delivery`)**: Débito ou crédito diretamente no recebimento ou balcão.
  - **Dinheiro (`cash`)**: Opção de informar valor para troco diretamente no checkout.
  - **Cópia opcional via WhatsApp**: Envio rápido do resumo completo do pedido pelo WhatsApp ao finalizar.

### Banco de Dados, Segurança & Autenticação
- **Firebase Authentication**: Login social seguro via Google (`signInWithPopup`) com verificação de e-mail e controle de acesso baseado em papéis (`customer` vs `admin`).
- **Cloud Firestore**:
  - `/products`: Cardápio digital e controle de estoque em tempo real.
  - `/orders`: Pedidos com transição de status (`received` → `preparing` → `ready` / `delivering` → `delivered`) e trava de estado terminal.
  - `/inventoryLogs`: Log imutável de entradas e baixas automáticas de estoque.
  - `/reviews`: Avaliações pós-venda verificadas (1 a 5 estrelas) vinculadas a pedidos entregues e sistema de **Pontos Brasa** de fidelidade.
  - `/users` e `/users/{uid}/private`: Isolamento estrito de dados pessoais (PII).
  - `/storeConfig`: Configurações dinâmicas da loja (status aberto/fechado, taxa de entrega, entrega grátis, tempo estimado).
- **Firestore Security Rules (`firestore.rules`)**: Validação rigorosa de esquema, limites de tamanho, integridade de identidade e auditoria automática via `@firebase/eslint-plugin-security-rules`.

---

## Estrutura de Pastas

```text
├── public/
│   ├── icon.svg                  # Ícone vetorial da marca
│   ├── apple-touch-icon.png      # Ícone iOS Safari (180x180)
│   ├── pwa-192x192.png           # Ícone PWA Android (192x192)
│   ├── pwa-512x512.png           # Ícone PWA Splash (512x512)
│   └── pwa-maskable-512x512.png  # Ícone adaptativo Android
├── src/
│   ├── assets/images/            # Fotografias gastronômicas geradas
│   ├── components/               # Componentes modulares (Header, Menu, Cart, Admin, etc.)
│   ├── contexts/                 # AppContext (Auth, Tema, Loja, Carrinho, Pedidos)
│   ├── data/                     # Seed inicial do cardápio Brasa & Brito
│   ├── services/                 # Firebase SDK e Push Notifications
│   ├── types/                    # Interfaces TypeScript do domínio
│   ├── App.tsx                   # Roteamento principal (Loja, Pedidos, Painel Admin)
│   └── index.css                 # Variáveis de tema e Tailwind v4
├── server.ts                     # Servidor Express + Vite
├── firebase-blueprint.json         # Esquema formal das coleções Firestore
├── firestore.rules               # Regras de segurança em produção
├── firestore.rules.test.ts       # Especificação TDD de segurança ("Dirty Dozen")
├── eslint.config.js              # Linter das regras do Firestore
├── vite.config.ts                # Configuração Vite + VitePWA
└── package.json                  # Scripts e dependências
```

---

## Scripts Disponíveis

| Script | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor Express + Vite em `http://localhost:3000` |
| `npm run build` | Gera o bundle de produção em `dist/` com Service Worker PWA |
| `npm run start` | Executa a aplicação em modo de produção via `tsx server.ts` |
| `npm run lint` | Verifica a tipagem TypeScript (`tsc --noEmit`) |
| `npm run lint:rules` | Audita `firestore.rules` com `@firebase/eslint-plugin-security-rules` |

---

## Configuração Inicial

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Configure as variáveis de ambiente seguindo `.env.example` e o arquivo `firebase-applet-config.json`.
3. Inicie o ambiente de desenvolvimento:
   ```bash
   npm run dev
   ```
