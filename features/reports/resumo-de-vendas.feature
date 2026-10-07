# language: pt
Funcionalidade: Resumo de vendas por período
  Como analista financeiro
  Quero ver o faturamento e o ticket médio de um período
  Para acompanhar o desempenho do mercado

  Cenário: Ticket médio arredondado em centavos
    Dado que no período houve 3 vendas somando 100.00
    Quando o resumo de vendas de "2026-09-01" a "2026-09-30" for gerado
    Então o faturamento é 100.00 com ticket médio 33.33

  Cenário: Período sem vendas
    Dado que no período houve 0 vendas somando 0.00
    Quando o resumo de vendas de "2026-09-01" a "2026-09-30" for gerado
    Então o faturamento é 0.00 com ticket médio 0.00

  Cenário: Período invertido
    Quando o resumo de vendas de "2026-09-30" a "2026-09-01" for gerado
    Então a operação é rejeitada com a mensagem "A data inicial não pode ser posterior à data final."
