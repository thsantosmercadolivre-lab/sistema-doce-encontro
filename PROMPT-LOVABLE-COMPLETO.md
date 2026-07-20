# 🚀 Prompt Lovable COMPLETO — Doce Encontro (rodando 100%)

Este é o caminho turnkey pra ter o app **compartilhado entre os 3 sócios** (mesmo caixa em todos os celulares), usando o Supabase que o **próprio Lovable conecta**.

Faça na ordem:

---

## Passo 1 — Criar o projeto e conectar o Supabase (dentro do Lovable)

1. No Lovable, crie um projeto novo.
2. Clique em **Supabase → Connect Supabase** (integração nativa do Lovable) e autorize. Deixe o Lovable criar/ligar um projeto Supabase pra você. É esse banco que vai guardar os dados de verdade.

## Passo 2 — Criar o banco (uma vez)

Abra o **SQL Editor** do Supabase que o Lovable conectou, cole **todo** o conteúdo do arquivo **`doce-encontro-banco-completo.sql`** (está neste repositório) e clique em **Run**. Isso cria as tabelas, as views, o bucket de notas, as regras de acesso e já popula os dados reais de julho/2026.

> Se preferir, dá pra pedir pro próprio Lovable rodar esse SQL como migration no Supabase conectado.

## Passo 3 — Construir o app (colar o bloco abaixo no Lovable)

Cole exatamente isto no chat do Lovable:

---

Construa um app de gestão financeira chamado **Doce Encontro**, para uma confeitaria de brownies e brigadeiros tocada por **três sócios (Duda, Isabella e Thiago)**. As duas que ficam no dia a dia têm 16 anos: a interface precisa ser simples, direta e em português do Brasil. Nada de jargão contábil — "sobrou no caixa" em vez de "resultado líquido".

**Use o Supabase já conectado a este projeto** para tudo (dados e login). O banco **já existe e já está populado** — **não crie tabelas novas nem altere o schema**. Use exatamente estas tabelas: `produtos` (com `custo_ingrediente` e `custo_embalagem` por unidade), `dias_venda`, `itens_venda`, `despesas_dia`, `compras`, `producoes`, `itens_producao`, `metas`, `configuracoes`, `ingredientes`, `profiles`, e as views `v_resumo_dia`, `v_resumo_mes`, `v_compras_mes`, `v_estoque`, `v_lucro_produto`. O bucket de storage `notas-fiscais` também já existe.

### Identidade visual

- Fundo branco `#FFFFFF`, cor principal roxo `#5B2071`, roxo médio `#7B3AA0`, roxo claro `#A961D6`, lilás de fundo de cartão `#F4EBFA`, lilás de borda `#E6D4F2`
- Cantos bem arredondados (raio 16px+), cartões com respiro, tipografia sem serifa em peso forte para números
- Valores sempre no formato brasileiro: `R$ 1.234,56`
- Mobile-first: elas vão usar quase só pelo celular

### Autenticação

- Login por e-mail e senha do **Supabase Auth** (o conectado a este projeto)
- Sem cadastro aberto: as contas são criadas pelo painel do Supabase. A tela de login **não** tem botão de "criar conta"
- Depois do login, mostrar o nome da usuária (tabela `profiles`) no topo
- Proteger todas as telas: sem sessão, cai no login

### Telas

**1. Painel (home)**
- Seletor de mês no topo (padrão: mês atual)
- Três cartões grandes: **Entrou de venda**, **Saiu de tudo** (gastos do dia + compras do mês), **Sobrou no caixa** (a diferença). O terceiro em roxo escuro com texto branco
- Linha de indicadores menores: média por dia de venda, melhor dia, total em ingredientes, total em embalagens
- Se houver meta cadastrada para o mês (`metas`): barra de progresso do faturamento contra a meta, com a frase "Faltam R$ X para a meta"
- Gráfico de barras com o faturamento de cada dia do mês, separando balcão (roxo) e iFood (lilás escuro) quando os dois existirem
- Cartão de estoque usando `v_estoque`: produzido, vendido e o que sobrou por produto. Se algum produto tiver estoque negativo, mostrar aviso: "Vendeu mais do que consta produzido — falta lançar produção"
- **Alerta de ingredientes acabando** (no topo, quando houver): usando a tabela `ingredientes`, listar em vermelho os que estão no/abaixo do mínimo ("só 3 caixa, mínimo 5 — repor") e em destaque suave os que não duram a semana (`estoque_atual < consumo_semanal`). Botão que leva pra Ajustes
- **Divisão do mês** (pró-labore): pegar o "sobrou no caixa" do mês, separar a **reserva pra reinvestir** (`configuracoes.reserva_reinvestir_pct`, padrão 20%), e dividir o resto igualmente entre os 3 sócios (contas em `profiles`). Mostrar reserva, sobra a dividir e quanto cada sócio pode tirar. Se o mês fechar no vermelho, dizer que não há o que dividir

**2. Lançar dia**
- Formulário de fechamento do dia, um registro por data e canal
- Campos: data (padrão hoje), canal (Balcão ou iFood, como botões de alternância), quantidade de cada produto ativo, campo "Vendas avulsas ou ajuste (R$)" que aceita valor negativo, e os gastos do dia por categoria: transporte, comida, taxa da maquininha, desconto dado
- Ao escolher iFood, os preços passam a ser `preco_ifood` e o gasto de transporte some (o iFood entrega). Mostrar abaixo do total: "O iFood fica com 26,2% disso" usando as taxas de `configuracoes`
- Prévia ao vivo do total do dia e da sobra antes de salvar
- Gravar `itens_venda.preco_unitario` congelado no momento do lançamento. Nunca recalcular dias antigos com preço novo
- Se já existir lançamento para aquela data e canal, avisar e oferecer substituir
- Lista dos últimos dias lançados com editar e apagar

**3. Compras**
- Formulário: data, tipo (ingrediente / embalagem / outro), fornecedor, valor, observação e **foto da nota fiscal**
- A foto vai pro bucket `notas-fiscais` (câmera ou galeria), caminho em `compras.nota_url`. Comprimir no cliente antes de subir (máx ~1600px)
- Lista de compras do mês com miniatura da nota; tocar abre a imagem cheia
- Total do mês por tipo no topo

**4. Produção**
- Formulário: **marcar o dia da produção** (data, padrão hoje) e a quantidade produzida de cada produto ativo
- Seletor de mês. Card **"Produzido em [mês]"** com o total de cada produto e o total geral em unidades, além do número de dias de produção
- Lista dos dias de produção do mês (data + total do dia + o que saiu), com apagar
- Ao salvar, o estoque do painel e o total do mês se atualizam sozinhos

**5. Relatório do mês**
- Fechamento com: resumo (entrou, saiu, sobrou), tabela de dias, gastos por categoria, compras por tipo, **lucro por produto**, **divisão entre os sócios**, estoque no fim do mês, comparação com a meta
- **Lucro por produto**: preço, custo unitário (`custo_ingrediente + custo_embalagem`), sobra por unidade e margem %, quantidade vendida e lucro total no mês; destacar o que deu mais lucro. O ajuste do dia não é atribuído a produto
- **Divisão entre os sócios**: repetir o cálculo do painel numa tabela, pra sair no PDF
- Botão **Baixar PDF** via `window.print` (folha de estilo de impressão própria, roxo e branco)
- Separar balcão e iFood quando os dois tiverem lançamentos

**6. Ajustes**
- Editar nome e preços (balcão e iFood) de cada produto, com aviso "os dias já lançados guardam o preço da época"
- **Adicionar novo produto** (nome, preço balcão, preço iFood opcional): gera `slug` automático, entra na hora em Lançar dia e Produção
- Ativar/desativar produto (desativado some das telas novas, mas dias antigos continuam batendo). Só apagar de vez os que nunca foram usados; com histórico, desativar
- **Custo por produto**: campos de `custo_ingrediente` e `custo_embalagem` por unidade, com prévia ao vivo da "sobra por unidade" e a margem %
- **Ingredientes**: lista de `ingredientes` para editar nome, unidade, estoque atual, mínimo e consumo semanal, com adicionar e apagar
- **Divisão entre os sócios**: editar a `reserva_reinvestir_pct`
- Editar as taxas do iFood (`configuracoes`)
- Cadastrar/editar a meta do mês (faturamento e lucro)
- Mostrar as contas de acesso (nome + e-mail), só referência

### Regras que valem em todas as telas

- Toda mutação recarrega os dados; os números do painel nunca ficam defasados
- Estados vazios orientam a ação: "Nenhum dia lançado ainda. Toque em Lançar dia para começar"
- Confirmação antes de apagar qualquer coisa
- Mensagens de erro dizem o que fazer, não só o que falhou
- Datas exibidas como `seg 14/07`; nunca formato americano

### O que NÃO fazer

- Não criar tela de cadastro público
- Não alterar o schema do banco
- Não recalcular lançamentos antigos quando um preço muda
- Não usar verde/vermelho de mercado financeiro; paleta roxo e branco, vermelho `#B33A3A` só pra erro

---

## Passo 4 — Criar as 3 contas (uma vez)

No Supabase conectado: **Authentication → Users → Add user**, crie os 3 com a **mesma senha** e insira os nomes na tabela `profiles`:

- `duda@doceencontro.com` → Duda
- `isabella@doceencontro.com` → Isabella
- `thiago@doceencontro.com` → Thiago

(escolha uma senha de verdade — na prévia local a senha de teste é `doce2026`)

## Passo 5 — Conferir (prova de que está 100%)

1. Login no celular → o nome aparece no topo
2. Abrir o painel de julho/2026: **Entrou R$ 810,39 · Saiu R$ 446,02 · Sobrou R$ 364,37**
3. O dia **15/07** tem que aparecer com **R$ 301,39** (prova de que o `ajuste` está somando)
4. Lançar um dia num celular e ver aparecer no de outro sócio (caixa compartilhado ✅)

---

### iFood
O canal já vem pronto (preços e taxas em Ajustes), mas **começa sem nenhuma venda** — vocês ainda não vendem por iFood.
