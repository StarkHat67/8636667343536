# Brasa & Brito — Cardápio Digital, Pedidos e Painel Administrativo

Aplicação web progressiva (PWA) para lanchonete, **100% independente do Firebase** e pronta para publicar gratuitamente no **Cloudflare Pages + Cloudflare D1**.

Qualquer alteração feita no **Painel Administrativo** (preços, itens pausados, taxa de entrega, status da loja e andamento dos pedidos) é gravada no **Cloudflare D1** via Pages Functions (`functions/api/[[path]].ts`) e atualizada para todos os clientes.

---

## Principais Recursos

- **Zero Firebase**: sem SDK do Firebase, sem login Google obrigatório para clientes e sem risco de cobranças externas surpresas.
- **Sincronização real com Cloudflare D1**: cardápio, preços, taxas, pedidos e avaliações ficam salvos no banco SQL gratuito da Cloudflare (e as tabelas são criadas automaticamente na primeira requisição).
- **Pedidos com ou sem WhatsApp**: o cliente finaliza em poucos cliques, o total é calculado/validado no servidor e ele pode acompanhar o status em tempo real ou enviar o resumo no WhatsApp.
- **Painel Administrativo protegido por senha**: acesse pelo link **Área do proprietário** no rodapé. Na primeira abertura você cria a senha no próprio painel (salva com hash criptográfico `PBKDF2` no D1) ou define a variável `ADMIN_PASSWORD` no painel da Cloudflare.
- **Personalização centralizada (`src/config/restaurant.ts`)**: altere marca, textos, cores do tema claro/escuro, categorias, cardápio inicial, imagens `.webp`, WhatsApp e SEO local em um único arquivo.

---

## Como publicar no Cloudflare Pages + D1 (grátis)

1. **Crie o banco D1 no painel da Cloudflare**:
   - Acesse **Workers & Pages → Banco de dados SQL D1 → Criar**.
   - Dê o nome que preferir (ex.: `brasa-brito-db`).
   - *(Opcional)* Você pode importar o arquivo `schema.sql` manualmente ou deixar que a API crie as tabelas e popule o cardápio inicial automaticamente na primeira visita.
2. **Publique o site no Cloudflare Pages**:
   - Conecte o repositório no **Cloudflare Pages**.
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. **Vincule o banco D1 (`DB`)**:
   - No projeto do Cloudflare Pages, abra **Configurações → Ligações (Bindings) → Adicionar → Banco de dados D1**.
   - **Nome da variável (Variable name)**: `DB` *(obrigatório exatamente `DB`)*.
   - Selecione o banco criado no passo 1 e faça um novo deploy.
4. **Senha do Painel Administrativo (opcional)**:
   - Em **Configurações → Variáveis e Segredos**, adicione o segredo `ADMIN_PASSWORD` se quiser fixar a senha pelo servidor, **ou** deixe sem e crie a senha direto na tela **Área do proprietário** no primeiro acesso.

> Para atender várias lanchonetes, basta criar um projeto Pages + um banco D1 separado para cada cliente dentro do plano gratuito da Cloudflare.

---

## Scripts Disponíveis

| Script | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor local (`server.ts`) com API + frontend na porta `3000` |
| `npm run build` | Gera o bundle de produção em `dist/` para o Cloudflare Pages |
| `npm run lint` | Verifica a tipagem TypeScript (`tsc --noEmit`) |
