# language: pt
Funcionalidade: Alteração e exclusão de produtos
  Como conferente de estoque
  Quero alterar e excluir produtos
  Para manter o catálogo correto sem perder o histórico

  Contexto:
    Dado que o produto "Arroz" custa 25.90

  Cenário: Altera o preço
    Quando o preço de "Arroz" for alterado para 27.50
    Então o produto "Arroz" está ativo custando 27.50

  Cenário: Produto excluído não pode ser alterado
    Dado que o produto "Arroz" foi excluído
    Quando o preço de "Arroz" for alterado para 27.50
    Então a operação é recusada por conflito com a mensagem "Não é possível alterar um produto excluído."

  Cenário: Exclusão lógica
    Quando o produto "Arroz" for excluído
    Então o produto "Arroz" fica inativo

  Cenário: Produto já excluído
    Dado que o produto "Arroz" foi excluído
    Quando o produto "Arroz" for excluído
    Então a operação é recusada por conflito com a mensagem "O produto já foi excluído."
