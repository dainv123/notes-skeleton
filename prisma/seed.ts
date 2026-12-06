import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const demo = await prisma.user.upsert({
    where: { email: "demo@example.com" },
    update: {},
    create: {
      email: "demo@example.com",
      name: "Demo User",
      // Stub only — plain text on purpose. Replace before production.
      password: "demo123",
      notes: {
        create: [
          {
            title: "Welcome note",
            body: "This is a seeded note. Auth is a stub — see README.",
          },
        ],
      },
    },
  });

  console.log("Seeded demo user:", demo.email);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
