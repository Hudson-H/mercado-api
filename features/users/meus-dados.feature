# language: pt
Funcionalidade: Meus dados
  Como funcionário do mercado
  Quero consultar e alterar meus próprios dados e minha senha
  Para manter meu cadastro correto e seguro

  Contexto:
    Dado que existem os cargos "SELLER"
    E que existe o funcionário "ana" sem cargos
    E que "ana" tem o cargo "SELLER"

  Cenário: Consulta os próprios dados
    Quando "ana" consultar os próprios dados
    Então o perfil traz os cargos "SELLER" sem expor a senha

  Cenário: Altera nome de usuário e telefone
    Quando "ana" alterar os próprios dados para o usuário "aninha" e o telefone "11988887777"
    Então os dados de "ana" passam a ter o usuário "aninha" e o telefone "11988887777"

  Cenário: Troca a própria senha
    Quando "ana" trocar a senha informando a senha atual "senha-inicial"
    Então a nova senha de "ana" passa a valer

  Cenário: Senha atual incorreta
    Quando "ana" trocar a senha informando a senha atual "senha-errada"
    Então a operação é rejeitada com a mensagem "A senha atual está incorreta."
