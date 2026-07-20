# Prompt Lovable — App Doce Encontro

> Como usar: crie o projeto no Lovable, conecte o Supabase, rode no SQL Editor
> primeiro o `doce-encontro-schema.sql` e depois o `doce-encontro-extra.sql`
> (custos, ingredientes e reserva), e só então cole o prompt abaixo. O banco já
> vai existir com os dados de julho — o Lovable só constrói a interface por cima.

---

## PROMPT (colar no Lovable)

Construa um app de gestão financeira chamado **Doce Encontro**, para uma confeitaria de brownies e brigadeiros tocada por **três sócios (Duda, Isabella e Thiago)**. As duas que ficam no dia a dia têm 16 anos: a interface precisa ser simples, direta e em português do Brasil. Nada de jargão contábil — "sobrou no caixa" em vez de "resultado líquido".

O banco Supabase já existe e está populado. **Não crie tabelas novas nem altere o schema.** Use exatamente estas tabelas: `produtos` (com `custo_ingrediente` e `custo_embalagem` por unidade), `dias_venda`, `itens_venda`, `despesas_dia`, `compras`, `producoes`, `itens_producao`, `metas`, `configuracoes`, `ingredientes`, `profiles`, e as views `v_resumo_dia`, `v_resumo_mes`, `v_compras_mes`, `v_estoque`, `v_lucro_produto`. O bucket de storage `notas-fiscais` também já existe.

### Identidade visual

- Fundo branco `#FFFFFF`, cor principal roxo `#5B2071`, roxo médio `#7B3AA0`, roxo claro `#A961D6`, lilás de fundo de cartão `#F4EBFA`, lilás de borda `#E6D4F2`
- Cantos bem arredondados (raio 16px+), cartões com respiro, tipografia sem serifa em peso forte para números
- Valores sempre no formato brasileiro: `R$ 1.234,56`
- Mobile-first: elas vão usar quase só pelo celular

### Autenticação

- Login por e-mail e senha do Supabase Auth
- Sem cadastro aberto: as contas são criadas pelo painel do Supabase. A tela de login não tem botão de "criar conta"
- Depois do login, mostrar o nome da usuária (tabela `profiles`) no topo

### Telas

**1. Painel (home)**
- Seletor de mês no topo (padrão: mês atual)
- Três cartões grandes: **Entrou de venda**, **Saiu de tudo** (gastos do dia + compras do mês), **Sobrou no caixa** (a diferença). O terceiro em roxo escuro com texto branco
- Linha de indicadores menores: média por dia de venda, melhor dia, total em ingredientes, total em embalagens
- Se houver meta cadastrada para o mês (`metas`): barra de progresso do faturamento contra a meta, com a frase "Faltam R$ X para a meta"
- Gráfico de barras com o faturamento de cada dia do mês, separando balcão (roxo) e iFood (lilás escuro) quando os dois existirem
- Cartão de estoque usando `v_estoque`: produzido, vendido e o que sobrou por produto. Se algum produto tiver estoque negativo, mostrar aviso: "Vendeu mais do que consta produzido — falta lançar produção"
- **Alerta de ingredientes acabando** (no topo, quando houver): usando a tabela `ingredientes`, listar em vermelho os que estão no/abaixo do mínimo ("só 3 caixa, mínimo 5 — repor") e em destaque suave os que não duram a semana (`estoque_atual < consumo_semanal`, ex.: "não dura a semana — gasta ~6"). Botão que leva pra Ajustes
- **Divisão do mês** (pró-labore): pegar o "sobrou no caixa" do mês, separar a **reserva pra reinvestir** (`configuracoes.reserva_reinvestir_pct`, padrão 20%), e dividir o resto igualmente entre os sócios (as contas em `profiles`). Mostrar reserva, sobra a dividir e quanto cada sócio pode tirar. Se o mês fechar no vermelho, dizer que não há o que dividir

**2. Lançar dia**
- Formulário de fechamento do dia, um registro por data e canal
- Campos: data (padrão hoje), canal (Balcão ou iFood, como botões de alternância), quantidade de cada produto ativo, campo "Vendas avulsas ou ajuste (R$)" que aceita valor negativo, e os gastos do dia por categoria: transporte, comida, taxa da maquininha, desconto dado
- Ao escolher o canal iFood, os preços usados passam a ser `preco_ifood` e os campos de gastos de transporte somem (o iFood entrega). Mostrar abaixo do total uma linha informativa: "O iFood fica com 26,2% disso" usando as taxas da tabela `configuracoes`
- Prévia ao vivo do total do dia e da sobra antes de salvar
- O preço unitário é gravado em `itens_venda.preco_unitario` no momento do lançamento (congelado). Nunca recalcular dias antigos com preço novo
- Se já existir lançamento para aquela data e canal, avisar e oferecer substituir
- Lista dos últimos dias lançados com opção de editar e apagar

**3. Compras**
- Formulário: data, tipo (ingrediente / embalagem / outro), fornecedor, valor, observação e **foto da nota fiscal**
- A foto vai para o bucket `notas-fiscais` (câmera ou galeria), e o caminho fica em `compras.nota_url`. Comprimir a imagem no cliente antes de subir (máx ~1600px de largura)
- Lista de compras do mês com miniatura da nota; tocar abre a imagem cheia
- Total do mês por tipo no topo da lista

**4. Produção**
- Formulário: **marcar o dia da produção** (data, padrão hoje) e a quantidade produzida de cada produto ativo
- Seletor de mês. Card **"Produzido em [mês]"** com o total de cada produto no mês e o total geral em unidades, além do número de dias de produção — para ter a visão de quanto foi produzido no mês inteiro
- Lista dos dias de produção do mês selecionado (data + total do dia + o que saiu), com opção de apagar
- Ao salvar, o estoque do painel e o total do mês se atualizam sozinhos

**5. Relatório do mês**
- Página de fechamento com: resumo do mês (entrou, saiu, sobrou), tabela de dias, gastos por categoria, compras por tipo, **lucro por produto**, **divisão entre os sócios**, estoque no fim do mês, e comparação com a meta
- **Lucro por produto**: para cada produto, preço, custo unitário (`custo_ingrediente + custo_embalagem`), sobra por unidade e margem %, quantidade vendida no mês e lucro total. Destacar qual produto deu mais lucro. Deixar claro que o ajuste do dia não é atribuído a produto (é do dia)
- **Divisão entre os sócios**: repetir o cálculo do painel (sobrou → reserva → sobra a dividir → valor por sócio) numa tabela, pra sair no PDF
- Botão **Baixar PDF** que gera o relatório via impressão do navegador (`window.print` com folha de estilo própria de impressão, layout limpo em roxo e branco)
- Separar o desempenho de balcão e iFood quando os dois tiverem lançamentos

**6. Ajustes**
- Editar nome e preços (balcão e iFood) de cada produto, com aviso "os dias já lançados guardam o preço da época"
- **Adicionar novo produto** (nome, preço de balcão, preço de iFood opcional): gera um `slug` automático e o produto passa a aparecer na hora em Lançar dia e Produção. Isso deixa o cardápio crescer além de brownie e brigadeiro (pão de mel, trufa, bolo no pote etc.)
- Ativar/desativar um produto (desativado some de Lançar dia e Produção, mas os dias antigos continuam batendo). Só permitir apagar de vez produtos que nunca foram usados; se já tiverem histórico, desativar no lugar
- **Custo por produto**: em cada produto, campos de `custo_ingrediente` e `custo_embalagem` por unidade, com prévia ao vivo da "sobra por unidade" (preço − custo) e a margem %. É o que alimenta o Lucro por produto
- **Ingredientes**: lista da tabela `ingredientes` para editar nome, unidade, estoque atual, mínimo e consumo semanal, com botão de adicionar e apagar. É o que alimenta o alerta do painel
- **Divisão entre os sócios**: editar a `reserva_reinvestir_pct` (quanto da sobra fica guardado pra reinvestir antes de dividir)
- Editar as taxas do iFood (`configuracoes`)
- Cadastrar ou editar a meta do mês (faturamento e lucro)
- Mostrar as contas de acesso cadastradas (nome + e-mail), só para referência

### Regras que valem em todas as telas

- Toda mutação recarrega os dados; os números do painel nunca podem ficar defasados em relação ao que acabou de ser salvo
- Estados vazios sempre orientam a ação: "Nenhum dia lançado ainda. Toque em Lançar dia para começar"
- Confirmação antes de apagar qualquer coisa
- Mensagens de erro dizem o que fazer, não só o que falhou
- Datas exibidas como `seg 14/07`; nunca formato americano

### O que NÃO fazer

- Não criar tela de cadastro público
- Não alterar o schema do banco
- Não recalcular lançamentos antigos quando um preço muda
- Não usar verde/vermelho de mercado financeiro; a paleta é roxo e branco, com o vermelho `#B33A3A` reservado só a avisos de erro

---

## Depois que o Lovable gerar

0. Rodar no SQL Editor, nesta ordem: `doce-encontro-schema.sql` e depois `doce-encontro-extra.sql`
1. Criar as **três contas** no painel do Supabase (Authentication → Users → Add user), todas com a **mesma senha**, e inserir os nomes na tabela `profiles`:
   - `duda@doceencontro.com` → Duda
   - `isabella@doceencontro.com` → Isabella
   - `thiago@doceencontro.com` → Thiago
   (na prévia local a senha compartilhada é `doce2026` — troque por uma senha de verdade ao criar no Supabase)
2. Testar o fluxo inteiro no celular: login → lançar um dia → subir uma nota com foto → conferir o painel
3. Conferir se o dia 15/07 aparece com R$ 301,39 no painel (é a prova de que o campo `ajuste` está sendo somado)
4. iFood ainda não é usado — o canal já vem pronto (preços e taxas em Ajustes), mas começa sem nenhuma venda lançada
