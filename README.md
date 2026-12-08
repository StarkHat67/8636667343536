# Brasa & Brito — Cardápio Digital, Pedidos e Painel Administrativo

Aplicação web progressiva (PWA) para lanchonete, **100% independente do Firebase** e pronta para rodar gratuitamente no **Cloudflare Pages + Cloudflare D1**, com suporte nativo a **múltiplas lanchonetes em 1 único banco D1**.

Qualquer alteração feita no **Painel Administrativo** (preços, itens pausados, taxa de entrega, status dos pedidos e avaliações) é gravada no **Cloudflare D1** via Pages Functions (`functions/api/[[path]].ts`) e atualizada para todos os clientes daquela loja.

---

## Principais Recursos

- **1 único banco D1 para todas as lanchonetes**: você pode criar **apenas 1 banco D1** na sua conta Cloudflare e ligá-lo em quantos sites quiser. Cada lanchonete fica isolada automaticamente pelo domínio (ou pela variável `STORE_ID`), sem misturar pedidos, cardápio ou senha.
- **Zero Firebase**: sem SDK do Firebase, sem login Google obrigatório para clientes e sem risco de cobranças externas.
- **Pedidos com validação no servidor**: o cliente finaliza em poucos cliques, o total é recalculado no servidor com os preços oficiais e ele acompanha o status em tempo real ou envia o resumo no WhatsApp.
- **Painel Administrativo protegido por senha**: acesse pelo link **Área do proprietário** no rodapé. Cada lanchonete define sua própria senha no primeiro acesso (salva com hash `PBKDF2` isolado por loja no D1) ou via variável `ADMIN_PASSWORD`.
- **Personalização centralizada (`src/config/restaurant.ts`)**: altere marca, textos, cores do tema claro/escuro, categorias, cardápio inicial, imagens `.webp`, WhatsApp e SEO local em um único arquivo.

---

## Como publicar no Cloudflare Pages + D1 (grátis)

1. **Crie o banco D1 (uma única vez na sua conta Cloudflare)**:
   - Acesse **Storage & Databases → D1 SQL Database → Create**.
   - Dê o nome que preferir (ex.: `sistema-lanchonetes-db`).
   - As tabelas e o cardápio inicial de cada loja são criados automaticamente na primeira visita.
2. **Publique o site da lanchonete no Cloudflare Pages**:
   - Conecte o repositório no **Cloudflare Pages**.
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. **Vincule o banco D1 (`DB`) no projeto**:
   - No projeto do Cloudflare Pages, abra **Settings → Bindings → + Add → D1 database**.
   - **Variable name**: **`DB`** *(exatamente `DB`)*.
   - Selecione o mesmo banco criado no passo 1 e salve.
   - Em **Deployments**, clique em **Retry deployment** no último deploy para aplicar a ligação.
4. **Identificador da loja (`STORE_ID`, opcional)**:
   - Sem configurar nada, cada domínio (`.pages.dev` ou domínio próprio) já ganha um banco lógico separado automaticamente.
   - Se a loja mudar de endereço no futuro (ex.: migrar de `.pages.dev` para domínio próprio), defina `STORE_ID` em **Settings → Variables and Secrets** com um nome fixo (ex.: `lanchonete-do-joao`).
5. **Senha do Painel Administrativo (opcional)**:
   - Defina `ADMIN_PASSWORD` em **Variables and Secrets**, **ou** deixe sem e crie a senha direto na tela **Área do proprietário** no primeiro acesso.

---

## Scripts Disponíveis

| Script | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor local (`server.ts`) com API + frontend na porta `3000` |
| `npm run build` | Gera o bundle de produção em `dist/` para o Cloudflare Pages |
| `npm run lint` | Verifica a tipagem TypeScript (`tsc --noEmit`) |
