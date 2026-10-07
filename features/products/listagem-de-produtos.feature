# language: pt
Funcionalidade: Listagem de produtos
  Como vendedor
  Quero listar os produtos do mercado
  Para encontrar o que o cliente procura

  Contexto:
    Dado que o produto "Arroz" custa 25.90
    E que o produto "Feijão" custa 8.50
    E que o produto "Macarrão" custa 4.99
    E que o produto "Feijão" foi excluído

  Cenário: Produtos excluídos ficam fora por padrão
    Quando a lista de produtos for consultada
    Então a página traz os produtos "Arroz, Macarrão"

  Cenário: Lista paginada por cursor
    Quando a lista de produtos for consultada com 1 por página
    Então a página traz os produtos "Arroz"
    E há uma próxima página
