# language: pt
Funcionalidade: Atribuição de cargos
  Como gestor do mercado
  Quero atribuir e remover cargos dos funcionários
  Para controlar o que cada um pode acessar

  Contexto:
    Dado que existem os cargos "ADMIN, HR_MANAGER, STOCK_CHECKER"
    E que existe o funcionário "joao" sem cargos

  Cenário: Gerente atribui um cargo comum a outro funcionário
    Quando um "MANAGER" atribuir o cargo "STOCK_CHECKER" a "joao"
    Então "joao" passa a ter o cargo "STOCK_CHECKER"

  Cenário: Gerente não pode atribuir o cargo ADMIN
    Quando um "MANAGER" atribuir o cargo "ADMIN" a "joao"
    Então a operação é proibida com a mensagem "Apenas um administrador pode atribuir ou remover o cargo ADMIN."

  Cenário: Gerente de RH não altera os próprios cargos
    Dado que "joao" tem o cargo "HR_MANAGER"
    Quando "joao" atribuir a si mesmo o cargo "STOCK_CHECKER"
    Então a operação é proibida com a mensagem "Você não pode alterar os próprios cargos."

  Cenário: O último administrador ativo não perde o cargo ADMIN
    Dado que "joao" tem o cargo "ADMIN"
    Quando um "ADMIN" remover o cargo "ADMIN" de "joao"
    Então a operação é recusada por conflito com a mensagem "Não é possível remover o cargo ADMIN do último administrador ativo."
