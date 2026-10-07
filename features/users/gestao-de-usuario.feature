# language: pt
Funcionalidade: Consulta, alteração e exclusão de usuário
  Como gestor do mercado
  Quero consultar, alterar e desligar funcionários
  Para manter o cadastro da equipe em dia

  Contexto:
    Dado que existem os cargos "ADMIN, SELLER"
    E que existe o funcionário "ana" sem cargos
    E que existe o funcionário "bruno" sem cargos
    E que "ana" tem o cargo "SELLER"

  Cenário: Consulta usuário com dados de funcionário e cargos
    Quando o perfil de "ana" for consultado
    Então o perfil traz os cargos "SELLER" sem expor a senha

  Cenário: Usuário inexistente
    Quando o perfil de "fantasma" for consultado
    Então o registro não é encontrado com a mensagem "Usuário não encontrado."

  Cenário: Gerente altera o nome de um funcionário
    Quando um "MANAGER" alterar o nome de "ana" para "Ana Souza"
    Então o nome de funcionário de "ana" passa a ser "Ana Souza"

  Cenário: Email de outro usuário
    Quando um "MANAGER" alterar o email de "ana" para "bruno@mercado.com"
    Então a operação é recusada por conflito com a mensagem "Utilize outro email!"

  Cenário: Gerente não altera um administrador
    Dado que "bruno" tem o cargo "ADMIN"
    Quando um "MANAGER" alterar o nome de "bruno" para "Bruno Lima"
    Então a operação é proibida com a mensagem "Apenas um administrador pode alterar ou excluir outro administrador."

  Cenário: Ninguém altera a si mesmo pela gestão de usuários
    Quando "ana" alterar o próprio cadastro pela gestão de usuários
    Então a operação é proibida com a mensagem "Use as rotas de /users/me para alterar os próprios dados."

  Cenário: Exclusão lógica registra o desligamento
    Quando um "MANAGER" excluir "ana"
    Então "ana" fica inativo com data de desligamento

  Cenário: Usuário já excluído
    Dado que "ana" está inativo
    Quando um "MANAGER" excluir "ana"
    Então a operação é recusada por conflito com a mensagem "O usuário já foi excluído."

  Cenário: Último administrador ativo não pode ser excluído
    Dado que "bruno" tem o cargo "ADMIN"
    Quando um "ADMIN" excluir "bruno"
    Então a operação é recusada por conflito com a mensagem "Não é possível excluir o último administrador ativo."
