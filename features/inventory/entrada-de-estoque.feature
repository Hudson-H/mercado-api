# language: pt
Funcionalidade: Entrada de estoque
  Como conferente de estoque
  Quero registrar a chegada de mercadorias em lotes
  Para que o saldo reflita o que há na loja

  Contexto:
    Dado que o produto "Arroz" custa 25.90

  Cenário: Entrada cria um novo lote
    Quando for registrada a entrada de 20 unidades de "Arroz" compradas em "2026-09-01"
    Então o saldo de "Arroz" é 20

  Cenário: Produto excluído não recebe entrada
    Dado que o produto "Arroz" foi excluído
    Quando for registrada a entrada de 20 unidades de "Arroz" compradas em "2026-09-01"
    Então a operação é recusada por conflito com a mensagem "Não é possível dar entrada em estoque de um produto excluído."

  Cenário: Data de compra futura
    Quando for registrada a entrada de 20 unidades de "Arroz" compradas em "2999-01-01"
    Então a operação é rejeitada com a mensagem "A data de compra não pode ser futura."
