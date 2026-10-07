# language: pt
Funcionalidade: Baixa de estoque FIFO
  Como mercado
  Quero que a baixa de estoque comece pelos lotes mais antigos
  Para evitar que mercadorias vençam na prateleira

  Contexto:
    Dado que o produto "Arroz" custa 25.90
    E que o produto "Arroz" tem um lote de 10 unidades comprado em "2026-09-10"
    E que o produto "Arroz" tem um lote de 5 unidades comprado em "2026-09-01"

  Cenário: Baixa começa pelo lote mais antigo
    Quando for planejada a baixa de 8 unidades de "Arroz"
    Então a baixa de "Arroz" retira 5 unidades do lote de "2026-09-01" e 3 do lote de "2026-09-10"

  Cenário: Saldo insuficiente
    Quando for planejada a baixa de 16 unidades de "Arroz"
    Então a operação é recusada por conflito com a mensagem "Saldo insuficiente em estoque para o produto Arroz."
