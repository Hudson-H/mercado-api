# language: pt
Funcionalidade: Vendas por produto e por tipo
  Como analista financeiro
  Quero saber quais produtos e tipos mais vendem
  Para planejar as compras do mercado

  Contexto:
    Dado que no período foram vendidos:
      | produto  | tipo    | quantidade | faturamento |
      | Arroz    | FOOD    | 5          | 50.00       |
      | Sabonete | HYGIENE | 8          | 16.00       |
      | Feijão   | FOOD    | 5          | 40.00       |

  Cenário: Ranking dos produtos mais vendidos com limite
    Quando o relatório de vendas por produto for gerado com limite de 2
    Então o ranking é "Sabonete, Arroz"

  Cenário: Ranking por tipo de produto
    Quando o relatório de vendas por tipo for gerado
    Então o ranking é "FOOD, HYGIENE"
