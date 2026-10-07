# language: pt
Funcionalidade: Registro de venda
  Como vendedor
  Quero registrar as vendas no caixa
  Para que o faturamento e o estoque fiquem sempre corretos

  Contexto:
    Dado que o produto "Refrigerante" custa 2.99
    E que o produto "Arroz" custa 10.10
    E que o produto "Refrigerante" tem um lote de 5 unidades comprado em "2026-09-01"
    E que o produto "Arroz" tem um lote de 5 unidades comprado em "2026-09-01"

  Cenário: Venda calcula o total e baixa o estoque
    Quando o vendedor "ana" vender:
      | Refrigerante | 3 |
      | Arroz        | 1 |
    Então a venda é registrada com total 19.07
    E o saldo de "Refrigerante" é 2
    E o saldo de "Arroz" é 4

  Cenário: Itens repetidos são somados em um só
    Quando o vendedor "ana" vender:
      | Refrigerante | 1 |
      | Refrigerante | 2 |
    Então a venda tem um único item com 3 unidades de "Refrigerante"

  Cenário: Produto excluído não pode ser vendido
    Dado que o produto "Arroz" foi excluído
    Quando o vendedor "ana" vender:
      | Arroz | 1 |
    Então a operação é recusada por conflito com a mensagem "O produto Arroz foi excluído e não pode ser vendido."

  Cenário: Estoque insuficiente
    Quando o vendedor "ana" vender:
      | Arroz | 6 |
    Então a operação é recusada por conflito com a mensagem "Saldo insuficiente em estoque para o produto Arroz."

  Cenário: Estoque muda uma vez durante a gravação e a venda é refeita
    Dado que o estoque muda 1 vez durante a gravação da venda
    Quando o vendedor "ana" vender:
      | Arroz | 1 |
    Então a venda é registrada com total 10.10

  Cenário: Estoque continua mudando durante a gravação
    Dado que o estoque muda 2 vezes durante a gravação da venda
    Quando o vendedor "ana" vender:
      | Arroz | 1 |
    Então a operação é recusada por conflito com a mensagem "O estoque mudou durante o registro da venda. Tente novamente."
