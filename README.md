# Sistema Doce Encontro 💜

App de gestão financeira para a confeitaria **Doce Encontro** (duas sócias, brownies e brigadeiros). Interface simples, em português, mobile-first — "sobrou no caixa" em vez de "resultado líquido".

Esta pasta tem **duas coisas**:

1. **Prévia rodável (React + Vite)** — para dar vida e testar o app aqui, sem precisar do Supabase. Os dados de julho/2026 vivem em memória (localStorage), semeados exatamente iguais ao `doce-encontro-schema.sql`.
2. **Os arquivos originais do Lovable** — `doce-encontro-schema.sql` e `doce-encontro-prompt-lovable.md`, prontos para subir.

---

## Rodar a prévia local

```bash
npm install
npm run dev
```

Abre em `http://localhost:5183`. Três logins (senha `doce2026` em todos):

| Nome | E-mail |
|---|---|
| Duda | `duda@doceencontro.com` |
| Isabella | `isabella@doceencontro.com` |
| Thiago | `thiago@doceencontro.com` |

> É só a prévia. No Lovable vira Supabase Auth — crie os 3 usuários com uma senha de verdade.

### O que já está testado e batendo
- Painel: Entrou **R$ 810,39**, Saiu **R$ 446,02**, Sobrou **R$ 364,37** (julho)
- Prova do `ajuste`: dia **15/07 = R$ 301,39** (269,00 em itens + 32,39 de ajuste)
- Lançar dia com Balcão/iFood (preço iFood + nota "o iFood fica com 26,2% disso"), prévia ao vivo, editar/apagar
- Compras com foto da nota (comprimida no cliente), total por tipo
- Produção → estoque do painel recalcula sozinho
- Relatório do mês com **Baixar PDF** (`window.print`), incluindo lucro por produto e divisão dos sócios
- Ajustes: **adicionar/editar/desativar produtos**, custos, preços (balcão/iFood), **ingredientes**, taxas do iFood, meta do mês, **reserva pra reinvestir**, contas de acesso
- **Lucro por produto** — custo (ingrediente + embalagem) por unidade → sobra por unidade, margem % e lucro do mês; destaca o produto que mais lucra
- **Alerta de ingredientes** — cadastro de estoque/mínimo/consumo semanal; o painel avisa o que está pra acabar ("vai faltar leite condensado")
- **Divisão entre os 3 sócios** (Duda, Isabella, Thiago) — separa a reserva pra reinvestir e divide o resto por 3
- iFood: canal pronto, mas **sem nenhuma venda** ainda (começa zerado)

---

## Subir para o Lovable (caixa compartilhado entre os 3 sócios)

👉 **Caminho turnkey:** siga o [`PROMPT-LOVABLE-COMPLETO.md`](PROMPT-LOVABLE-COMPLETO.md) — conecta o Supabase pelo próprio Lovable, roda o `doce-encontro-banco-completo.sql` e constrói tudo conectado.

Resumo dos passos:

1. Criar o projeto no Lovable e conectar o Supabase
2. No **SQL Editor**: rodar `doce-encontro-schema.sql` e depois `doce-encontro-extra.sql` (custos, ingredientes, reserva)
3. Colar o conteúdo de `doce-encontro-prompt-lovable.md` no Lovable
4. Criar as duas contas em Authentication → Users e inserir os nomes na tabela `profiles`
5. Conferir no celular: login → lançar um dia → subir nota com foto → conferir o painel (o dia 15/07 tem que aparecer com **R$ 301,39**)

---

## Estrutura

```
src/
  lib/
    store.js     ← "banco" em memória (espelha o schema) + as views (v_resumo_dia, v_estoque…)
    format.js    ← moeda R$ 1.234,56 e datas seg 14/07
    useDb.js     ← hook que recarrega tudo a cada mutação
  screens/       ← Login, Painel, LancarDia, Compras, Producao, Relatorio, Ajustes
  components/ui.jsx
  styles.css     ← paleta roxa (#5B2071), cartões arredondados, print CSS
```

> A prévia calcula as views em JS (mesma lógica das views SQL). No Lovable, essas contas vêm prontas do Supabase.
