import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import "dotenv/config";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL!.replace(/^file:/, ""),
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminEmail = "admin@printcraft.local";
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existing) {
    const passwordHash = await bcrypt.hash("admin123", 10);
    await prisma.user.create({
      data: {
        name: "Admin",
        email: adminEmail,
        passwordHash,
        role: "ADMIN",
      },
    });
    console.log(`Created admin user: ${adminEmail} / admin123`);
  } else {
    console.log("Admin user already exists, skipping.");
  }

  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton" },
  });

  const printerCount = await prisma.printer.count();
  if (printerCount === 0) {
    await prisma.printer.createMany({
      data: [
        { name: "Printer 1", model: "Bambu Lab X1C", status: "IDLE" },
        { name: "Printer 2", model: "Prusa MK4", status: "IDLE" },
      ],
    });
    console.log("Seeded default printers.");
  }

  const materialCount = await prisma.material.count();
  if (materialCount === 0) {
    await prisma.material.createMany({
      data: [
        { name: "Black PLA", type: "PLA", colorHex: "#000000", costPerKg: 20, stockGrams: 5000 },
        { name: "White PETG", type: "PETG", colorHex: "#FFFFFF", costPerKg: 25, stockGrams: 3000 },
      ],
    });
    console.log("Seeded default materials.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
