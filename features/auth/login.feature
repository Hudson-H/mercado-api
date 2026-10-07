# language: pt
Funcionalidade: Login
  Como funcionário do mercado
  Quero entrar no sistema com email e senha
  Para usar as funcionalidades dos meus cargos

  Contexto:
    Dado que existe o usuário "vendedor@mercado.com" com o cargo "SELLER"

  Cenário: Login com credenciais válidas
    Quando ele fizer login com a senha "senha-correta"
    Então o login é aceito com os cargos "SELLER"

  Cenário: Login com senha incorreta
    Quando ele fizer login com a senha "senha-errada"
    Então o login é recusado com a mensagem "Credenciais inválidas"

  Cenário: Usuário inativo não consegue logar
    Dado que o usuário foi desativado
    Quando ele fizer login com a senha "senha-correta"
    Então o login é recusado com a mensagem "Credenciais inválidas"
