import { PrismaClient, Section } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const PASS = await bcrypt.hash("demo123456", 12);
  console.log("🌱 Iniciando seed...");

  // ── Admin ─────────────────────────────────────────────────────
  await prisma.user.upsert({
    where:  { email: "admin@institucion.edu.ar" },
    update: {},
    create: { name: "Administrador", email: "admin@institucion.edu.ar", password: PASS, role: "ADMIN" },
  });
  console.log("  ✓ Admin: admin@institucion.edu.ar");

  // ── Tutores ───────────────────────────────────────────────────
  const tutors: Array<{ name: string; email: string; jobTitle: string; section: Section }> = [
    { name: "Ana López",       email: "ana.lopez@institucion.edu.ar",   jobTitle: "Maestra de Sala",          section: "KINDER"         },
    { name: "Carlos Méndez",   email: "c.mendez@institucion.edu.ar",    jobTitle: "Coordinador de Nivel",     section: "KINDER"         },
    { name: "Sofía Ramírez",   email: "s.ramirez@institucion.edu.ar",   jobTitle: "Docente de Matemáticas",   section: "PRIMARIA"       },
    { name: "Diego Torres",    email: "d.torres@institucion.edu.ar",    jobTitle: "Docente de Lengua",        section: "PRIMARIA"       },
    { name: "Elena Vega",      email: "e.vega@institucion.edu.ar",      jobTitle: "Docente de Ciencias Nat.", section: "PRIMARIA"       },
    { name: "Valentina Cruz",  email: "v.cruz@institucion.edu.ar",      jobTitle: "Docente de Biología",      section: "SECUNDARIA"     },
    { name: "Martín Herrera",  email: "m.herrera@institucion.edu.ar",   jobTitle: "Docente de Historia",      section: "SECUNDARIA"     },
    { name: "Jimena Rojas",    email: "j.rojas@institucion.edu.ar",     jobTitle: "Docente de Inglés",        section: "SECUNDARIA"     },
    { name: "Laura Sánchez",   email: "l.sanchez@institucion.edu.ar",   jobTitle: "Secretaria Académica",     section: "ADMINISTRACION" },
    { name: "Roberto Ponce",   email: "r.ponce@institucion.edu.ar",     jobTitle: "Director General",         section: "ADMINISTRACION" },
  ];

  for (const t of tutors) {
    await prisma.user.upsert({
      where:  { email: t.email },
      update: {},
      create: { ...t, password: PASS, role: "TUTOR" },
    });
    console.log(`  ✓ Tutor: ${t.name}`);
  }

  // ── Usuarios demo ─────────────────────────────────────────────
  const users = [
    { name: "María Gómez",     email: "maria.gomez@institucion.edu.ar"     },
    { name: "Pedro Álvarez",   email: "pedro.alvarez@institucion.edu.ar"   },
    { name: "Lucía Fernández", email: "lucia.fernandez@institucion.edu.ar" },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where:  { email: u.email },
      update: {},
      create: { ...u, password: PASS, role: "USER" },
    });
    console.log(`  ✓ Usuario: ${u.name}`);
  }

  console.log("\n✅ Seed completado.");
  console.log("   Contraseña para todos: demo123456");
  console.log("   Dominio: @institucion.edu.ar");
}

main().catch(console.error).finally(() => prisma.$disconnect());
