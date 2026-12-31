import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const [email, password] = process.argv.slice(2);

if (!email || !password) {
  console.error('Usage : npx tsx prisma/set-password.ts <email> <nouveau-mot-de-passe>');
  process.exit(1);
}

if (password.length < 8) {
  console.error('Le mot de passe doit contenir au moins 8 caracteres.');
  process.exit(1);
}

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash(password, 10);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`Aucun utilisateur avec l'e-mail ${email}.`);
    process.exit(1);
  }
  await prisma.user.update({ where: { email }, data: { passwordHash: hash } });
  console.log(`Mot de passe mis a jour pour ${email}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
