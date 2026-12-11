# Tempos de execução local dos testes

Medição feita em 2026-10-21. Cada medição foi repetida 10 vezes: 5 medições, 50 execuções no total.

## Ambiente e método

- Windows 11 Home (10.0.26200), Node 24.19.0, Docker Desktop com `postgres:18-alpine`.
- Projeto numa pasta sincronizada pelo OneDrive.
- As execuções rodaram uma de cada vez, sem nada em paralelo.
- **Tempo total**: relógio de parede do comando inteiro.
- **Tempo de CPU**: soma de user + kernel de toda a árvore de processos (npm, node, workers
  do Jest), medida com um Job Object do Windows.
- O test:int e as três juntas rodaram com o banco de teste já ligado.
- Subida do banco: o container é removido antes de cada rodada
  (`docker compose --profile test rm -sfv db-test`, fora da medição). O tempo vai de
  `docker compose --profile test up -d db-test` até `pg_isready -h 127.0.0.1` responder.
- Todas as 50 execuções terminaram com exit code 0. Passaram 132 testes de unidade,
  65 cenários Cucumber e 12 testes de integração.

## 1. Unidade — `npm run testj`

| id | comando | teste | tempo total (s) | tempo de CPU (s) |
|---|---|---|---|---|
| 1 | npm run testj | unidade | 32.458 | 43.531 |
| 2 | npm run testj | unidade | 11.473 | 40.625 |
| 3 | npm run testj | unidade | 11.948 | 43.203 |
| 4 | npm run testj | unidade | 9.365 | 37.391 |
| 5 | npm run testj | unidade | 14.599 | 46.516 |
| 6 | npm run testj | unidade | 15.928 | 48.828 |
| 7 | npm run testj | unidade | 14.334 | 48.547 |
| 8 | npm run testj | unidade | 16.723 | 48.906 |
| 9 | npm run testj | unidade | 13.766 | 44.875 |
| 10 | npm run testj | unidade | 19.185 | 48.813 |

## 2. Comportamento — `npm run testc`

| id | comando | teste | tempo total (s) | tempo de CPU (s) |
|---|---|---|---|---|
| 1 | npm run testc | comportamento | 41.721 | 13.813 |
| 2 | npm run testc | comportamento | 8.356 | 8.766 |
| 3 | npm run testc | comportamento | 8.040 | 7.953 |
| 4 | npm run testc | comportamento | 7.908 | 7.547 |
| 5 | npm run testc | comportamento | 5.127 | 5.609 |
| 6 | npm run testc | comportamento | 8.528 | 8.109 |
| 7 | npm run testc | comportamento | 7.979 | 7.344 |
| 8 | npm run testc | comportamento | 9.900 | 8.688 |
| 9 | npm run testc | comportamento | 29.885 | 17.906 |
| 10 | npm run testc | comportamento | 21.468 | 16.375 |

## 3. Integração — `npm run test:int` (banco já ligado)

| id | comando | teste | tempo total (s) | tempo de CPU (s) |
|---|---|---|---|---|
| 1 | npm run test:int | integração | 109.149 | 33.297 |
| 2 | npm run test:int | integração | 21.325 | 23.656 |
| 3 | npm run test:int | integração | 23.632 | 25.813 |
| 4 | npm run test:int | integração | 23.530 | 24.672 |
| 5 | npm run test:int | integração | 21.706 | 21.109 |
| 6 | npm run test:int | integração | 23.394 | 24.438 |
| 7 | npm run test:int | integração | 21.525 | 22.484 |
| 8 | npm run test:int | integração | 22.625 | 23.453 |
| 9 | npm run test:int | integração | 20.966 | 22.266 |
| 10 | npm run test:int | integração | 23.507 | 24.703 |

## 4. As três juntas — `npm run testj && npm run testc && npm run test:int`

| id | comando | teste | tempo total (s) | tempo de CPU (s) |
|---|---|---|---|---|
| 1 | npm run testj && npm run testc && npm run test:int | unidade + comportamento + integração | 32.684 | 64.719 |
| 2 | npm run testj && npm run testc && npm run test:int | unidade + comportamento + integração | 32.140 | 57.875 |
| 3 | npm run testj && npm run testc && npm run test:int | unidade + comportamento + integração | 29.430 | 54.047 |
| 4 | npm run testj && npm run testc && npm run test:int | unidade + comportamento + integração | 32.974 | 56.766 |
| 5 | npm run testj && npm run testc && npm run test:int | unidade + comportamento + integração | 32.408 | 64.531 |
| 6 | npm run testj && npm run testc && npm run test:int | unidade + comportamento + integração | 37.508 | 76.844 |
| 7 | npm run testj && npm run testc && npm run test:int | unidade + comportamento + integração | 39.759 | 79.500 |
| 8 | npm run testj && npm run testc && npm run test:int | unidade + comportamento + integração | 30.126 | 56.359 |
| 9 | npm run testj && npm run testc && npm run test:int | unidade + comportamento + integração | 26.450 | 56.797 |
| 10 | npm run testj && npm run testc && npm run test:int | unidade + comportamento + integração | 33.279 | 72.266 |

## 5. Subida do banco de teste

Comando: `docker compose --profile test up -d db-test`, seguido de espera até o
`pg_isready -h 127.0.0.1` responder.

| id | comando | teste | tempo total (s) | tempo de CPU (s) |
|---|---|---|---|---|
| 1 | docker compose --profile test up -d db-test + pg_isready | subida do banco | 3.813 | 1.359 |
| 2 | docker compose --profile test up -d db-test + pg_isready | subida do banco | 4.440 | 1.797 |
| 3 | docker compose --profile test up -d db-test + pg_isready | subida do banco | 4.348 | 1.313 |
| 4 | docker compose --profile test up -d db-test + pg_isready | subida do banco | 3.506 | 1.266 |
| 5 | docker compose --profile test up -d db-test + pg_isready | subida do banco | 3.155 | 1.328 |
| 6 | docker compose --profile test up -d db-test + pg_isready | subida do banco | 3.760 | 1.484 |
| 7 | docker compose --profile test up -d db-test + pg_isready | subida do banco | 3.321 | 1.359 |
| 8 | docker compose --profile test up -d db-test + pg_isready | subida do banco | 3.362 | 1.438 |
| 9 | docker compose --profile test up -d db-test + pg_isready | subida do banco | 3.011 | 1.266 |
| 10 | docker compose --profile test up -d db-test + pg_isready | subida do banco | 2.986 | 1.141 |

## Estatísticas

Média / mediana / desvio padrão amostral, em segundos.

| medição | tempo total (10 rodadas) | tempo total (sem a rodada 1) | tempo de CPU (10 rodadas) |
|---|---|---|---|
| testj | 15.98 / 14.47 / 6.43 | 14.15 / 14.33 / 2.97 | 45.12 / 45.70 / 3.97 |
| testc | 14.89 / 8.44 / 12.18 | 11.91 / 8.36 / 8.18 | 10.21 / 8.40 / 4.22 |
| test:int | 31.14 / 23.01 / 27.43 | 22.47 / 22.62 / 1.09 | 24.59 / 24.05 / 3.36 |
| as três juntas | 32.68 / 32.55 / 3.80 | 32.67 / 32.41 / 4.03 | 63.97 / 61.20 / 9.27 |
| subida do banco | 3.57 / 3.43 / 0.52 | 3.54 / 3.36 / 0.54 | 1.38 / 1.34 / 0.18 |

## Observações

- **Primeira rodada lenta.** A rodada 1 de testj, testc e test:int foi bem mais lenta que
  as outras (no test:int, 109 s contra cerca de 22 s). A causa provável é cache frio
  (disco, compilação do ts-jest), mas isso não foi confirmado. Por isso há também a coluna
  sem a rodada 1. Para essas três medições, a mediana representa melhor o tempo típico do
  que a média.
- **Oscilação no testc.** As rodadas 9 e 10 do testc demoraram de 3 a 4 vezes mais que as
  outras, com o dobro de CPU. A causa não foi identificada. Pode ter sido carga de fundo
  no Windows, como a sincronização do OneDrive.
- **Juntas mais rápidas que a soma.** As três juntas (mediana de 32.6 s) levaram menos que
  a soma das medianas separadas (14.3 + 8.4 + 23.0 ≈ 45.7 s). Dentro do bloco combinado, o
  Jest de unidade levou de 4 a 8 s, contra 9 a 19 s quando rodou sozinho. Isso indica que a
  carga da máquina variou entre as medições, uma limitação do ambiente local.
- **CPU maior que o tempo total.** No testj e nas três juntas, o tempo de CPU passa do tempo
  total porque o Jest roda vários workers em paralelo.
- **CPU da subida do banco.** Esse número conta só os processos do Docker CLI no Windows. O
  Postgres roda na VM do Docker/WSL e não entra na conta.
