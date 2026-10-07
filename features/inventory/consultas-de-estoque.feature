# language: pt
Funcionalidade: Consultas de estoque
  Como conferente de estoque
  Quero consultar os lotes de cada produto
  Para acompanhar o que entrou e o que resta

  Cenário: Lista os lotes de um produto
    Dado que o produto "Arroz" custa 25.90
    E que o produto "Arroz" tem um lote de 10 unidades comprado em "2026-09-01"
    E que o produto "Arroz" tem um lote de 5 unidades comprado em "2026-09-10"
    Quando os lotes de "Arroz" forem consultados
    Então são listados 2 lotes

  Cenário: Produto inexistente
    Quando os lotes de "Feijão" forem consultados
    Então o registro não é encontrado com a mensagem "Produto não encontrado."
