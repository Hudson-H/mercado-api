# language: pt
Funcionalidade: Consulta de vendas
  Como funcionário do mercado
  Quero consultar as vendas registradas
  Para acompanhar o movimento do caixa

  Contexto:
    Dado que o vendedor "ana" registrou uma venda em "2026-09-01"
    E que o vendedor "bruno" registrou uma venda em "2026-09-05"

  Cenário: Vendedor vê apenas as próprias vendas
    Quando "ana" com o cargo "SELLER" listar as vendas
    Então são listadas as vendas de "ana"

  Cenário: Gerente vê as vendas de todos
    Quando "carla" com o cargo "MANAGER" listar as vendas
    Então são listadas as vendas de "ana, bruno"

  Cenário: Filtro por período inclui o dia final
    Quando "carla" com o cargo "MANAGER" listar as vendas de "2026-09-02" a "2026-09-05"
    Então são listadas as vendas de "bruno"

  Cenário: Período invertido
    Quando "carla" com o cargo "MANAGER" listar as vendas de "2026-09-05" a "2026-09-01"
    Então a operação é rejeitada com a mensagem "A data inicial não pode ser posterior à data final."

  Cenário: Vendedor não acessa a venda de outro vendedor
    Quando "ana" com o cargo "SELLER" consultar a venda de "bruno"
    Então o registro não é encontrado com a mensagem "Venda não encontrada."
