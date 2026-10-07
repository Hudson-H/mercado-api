# language: pt
Funcionalidade: Cadastro e consulta de produtos
  Como conferente de estoque
  Quero cadastrar e consultar os produtos do mercado
  Para saber o que está à venda e quanto há em estoque

  Cenário: Cadastra um produto
    Quando for cadastrado o produto "Arroz" do tipo "FOOD" custando 25.90
    Então o produto "Arroz" está ativo custando 25.90

  Cenário: Consulta produto com o saldo somado dos lotes
    Dado que o produto "Arroz" custa 25.90
    E que o produto "Arroz" tem um lote de 10 unidades comprado em "2026-09-01"
    E que o produto "Arroz" tem um lote de 5 unidades comprado em "2026-09-10"
    Quando o produto "Arroz" for consultado
    Então o produto consultado tem saldo 15

  Cenário: Produto inexistente
    Quando o produto "Feijão" for consultado
    Então o registro não é encontrado com a mensagem "Produto não encontrado."
