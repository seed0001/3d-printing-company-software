-- CreateTable
CREATE TABLE "SlicerProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "layerHeightMm" REAL NOT NULL DEFAULT 0.2,
    "infillPercent" INTEGER NOT NULL DEFAULT 15,
    "nozzleDiameterMm" REAL NOT NULL DEFAULT 0.4,
    "filamentDiameterMm" REAL NOT NULL DEFAULT 1.75,
    "filamentDensity" REAL NOT NULL DEFAULT 1.24,
    "perimeters" INTEGER NOT NULL DEFAULT 2,
    "supportsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_OrderItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "materialId" TEXT,
    "estWeightGrams" REAL,
    "estPrintTimeMin" INTEGER,
    "unitPrice" REAL NOT NULL DEFAULT 0,
    "modelFileName" TEXT,
    "modelFilePath" TEXT,
    "slicerProfileId" TEXT,
    "gcodePath" TEXT,
    "realWeightGrams" REAL,
    "realPrintTimeMin" INTEGER,
    "slicedAt" DATETIME,
    CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OrderItem_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "OrderItem_slicerProfileId_fkey" FOREIGN KEY ("slicerProfileId") REFERENCES "SlicerProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_OrderItem" ("description", "estPrintTimeMin", "estWeightGrams", "id", "materialId", "orderId", "quantity", "unitPrice") SELECT "description", "estPrintTimeMin", "estWeightGrams", "id", "materialId", "orderId", "quantity", "unitPrice" FROM "OrderItem";
DROP TABLE "OrderItem";
ALTER TABLE "new_OrderItem" RENAME TO "OrderItem";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
