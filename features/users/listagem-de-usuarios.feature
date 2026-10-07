# language: pt
Funcionalidade: Listagem de usuários
  Como gestor do mercado
  Quero listar os funcionários cadastrados
  Para acompanhar a equipe

  Contexto:
    Dado que existem os cargos "SELLER"
    E que existe o funcionário "ana" sem cargos
    E que existe o funcionário "bruno" sem cargos
    E que "bruno" está inativo

  Cenário: Por padrão lista só usuários ativos
    Quando a lista de usuários for consultada
    Então a página traz os usuários "ana"
    E não há próxima página

  Cenário: Inclui inativos quando pedido
    Quando a lista de usuários for consultada incluindo inativos
    Então a página traz os usuários "ana, bruno"

  Cenário: Lista paginada por cursor
    Quando a lista de usuários for consultada incluindo inativos com 1 por página
    Então a página traz os usuários "ana"
    E há uma próxima página
