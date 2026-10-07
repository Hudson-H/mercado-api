# language: pt
Funcionalidade: Ajuste manual de estoque
  Como conferente de estoque
  Quero ajustar o saldo quando há avarias ou erros de contagem
  Para que o sistema bata com o estoque físico

  Contexto:
    Dado que o produto "Arroz" custa 25.90
    E que o produto "Arroz" tem um lote de 10 unidades comprado em "2026-09-01"

  Cenário: Ajuste de saída sem lote segue o FIFO
    Quando for feito um ajuste de saída de 4 unidades de "Arroz"
    Então o saldo de "Arroz" é 6

  Cenário: Ajuste de entrada em um lote
    Quando for feito um ajuste de entrada de 2 unidades no lote de "2026-09-01" de "Arroz"
    Então o saldo de "Arroz" é 12

  Cenário: Ajuste de entrada exige o lote
    Quando for feito um ajuste de entrada de 2 unidades de "Arroz" sem informar o lote
    Então a operação é rejeitada com a mensagem "Informe o lote (inventoryId) para o ajuste de entrada."

  Cenário: Saída maior que o saldo do lote
    Quando for feito um ajuste de saída de 11 unidades no lote de "2026-09-01" de "Arroz"
    Então a operação é recusada por conflito com a mensagem "O lote não tem saldo suficiente para o ajuste."
