-- AlterTable: adiciona o preço unitário praticado, preenchendo itens já existentes
-- a partir do total do item (total / quantidade).
ALTER TABLE "sale_items" ADD COLUMN "unitPrice" DECIMAL(10,2);

UPDATE "sale_items" SET "unitPrice" = ROUND("totalSalePrice" / "quantity", 2);

ALTER TABLE "sale_items" ALTER COLUMN "unitPrice" SET NOT NULL;
