# language: pt
Funcionalidade: Cadastro de usuário
  Como gestor do mercado
  Quero cadastrar funcionários com seus dados e cargos
  Para que eles possam acessar o sistema

  Contexto:
    Dado que existem os cargos "ADMIN, SELLER"

  Cenário: Gerente cadastra um vendedor
    Quando um "MANAGER" cadastrar o funcionário "maria" com o cargo "SELLER"
    Então "maria" passa a ter o cargo "SELLER"
    E a senha de "maria" é guardada criptografada

  Cenário: Email já utilizado
    Dado que existe o funcionário "maria" sem cargos
    Quando um "MANAGER" cadastrar o funcionário "maria" com o cargo "SELLER"
    Então a operação é recusada por conflito com a mensagem "Utilize outro email!"

  Cenário: Contratação anterior ao nascimento
    Quando um "MANAGER" cadastrar o funcionário "maria" contratado antes de nascer
    Então a operação é rejeitada com a mensagem "A data de contratação não pode ser anterior à data de nascimento."

  Cenário: Apenas administrador cadastra outro administrador
    Quando um "MANAGER" cadastrar o funcionário "maria" com o cargo "ADMIN"
    Então a operação é proibida com a mensagem "Apenas um administrador pode atribuir o cargo ADMIN."
