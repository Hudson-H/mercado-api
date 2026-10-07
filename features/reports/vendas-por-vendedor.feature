# language: pt
Funcionalidade: Vendas por vendedor
  Como gerente
  Quero comparar o desempenho dos vendedores
  Para reconhecer e orientar a equipe

  Contexto:
    Dado que no período os vendedores venderam:
      | vendedor | vendas | faturamento |
      | ana      | 2      | 50.00       |
      | bruno    | 3      | 90.00       |

  Cenário: Vendedores ordenados por faturamento com ticket médio
    Quando o relatório de vendas por vendedor for gerado
    Então o ranking é "bruno, ana"
    E o ticket médio de "ana" é 25.00

  Cenário: Vendedor desligado continua no relatório
    Dado que o vendedor "ana" foi desligado
    Quando o relatório de vendas por vendedor for gerado
    Então o ranking é "bruno, ana"
