-- CreateEnum
CREATE TYPE "TIPO_PRODUTO" AS ENUM ('ALIMENTO', 'BEBIDA', 'HIGIENE', 'LIMPEZA', 'PAPELARIA');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "nomeUsuario" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senha" TEXT NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "informacoesFuncionarios" (
    "id" UUID NOT NULL,
    "idUsuario" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "idade" TEXT NOT NULL,
    "dataNascimento" DATE NOT NULL,
    "dataContratacao" DATE NOT NULL,
    "dataDesligamento" DATE,

    CONSTRAINT "informacoesFuncionarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cargos" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,

    CONSTRAINT "cargos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarioCargos" (
    "idUsuario" UUID NOT NULL,
    "idCargo" UUID NOT NULL,

    CONSTRAINT "usuarioCargos_pkey" PRIMARY KEY ("idUsuario","idCargo")
);

-- CreateTable
CREATE TABLE "vendas" (
    "id" UUID NOT NULL,
    "idUsuario" UUID NOT NULL,
    "data" DATE NOT NULL,
    "precoTotalVenda" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "vendas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "itemVendas" (
    "id" UUID NOT NULL,
    "idVenda" UUID NOT NULL,
    "idProduto" UUID NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "precoTotalVendas" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "itemVendas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produtos" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "preco" DOUBLE PRECISION NOT NULL,
    "tipo" "TIPO_PRODUTO" NOT NULL,

    CONSTRAINT "produtos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estoques" (
    "id" UUID NOT NULL,
    "idProduto" UUID NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "dataCompra" DATE NOT NULL,

    CONSTRAINT "estoques_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "informacoesFuncionarios_idUsuario_key" ON "informacoesFuncionarios"("idUsuario");

-- AddForeignKey
ALTER TABLE "informacoesFuncionarios" ADD CONSTRAINT "informacoesFuncionarios_idUsuario_fkey" FOREIGN KEY ("idUsuario") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuarioCargos" ADD CONSTRAINT "usuarioCargos_idUsuario_fkey" FOREIGN KEY ("idUsuario") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuarioCargos" ADD CONSTRAINT "usuarioCargos_idCargo_fkey" FOREIGN KEY ("idCargo") REFERENCES "cargos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendas" ADD CONSTRAINT "vendas_idUsuario_fkey" FOREIGN KEY ("idUsuario") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "itemVendas" ADD CONSTRAINT "itemVendas_idVenda_fkey" FOREIGN KEY ("idVenda") REFERENCES "vendas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "itemVendas" ADD CONSTRAINT "itemVendas_idProduto_fkey" FOREIGN KEY ("idProduto") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estoques" ADD CONSTRAINT "estoques_idProduto_fkey" FOREIGN KEY ("idProduto") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
