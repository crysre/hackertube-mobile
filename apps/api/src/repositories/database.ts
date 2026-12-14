import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { z } from "zod";
const bindings = z.object({
  DATABASE_URL: z
    .url({ protocol: /^postgres(?:ql)?$/, abort: true })
    .refine((value) => {
      const url = new URL(value);
      return Boolean(url.hostname && url.pathname.length > 1);
    }, "A PostgreSQL host and database are required"),
});
export function database(env: unknown) {
  const { DATABASE_URL } = bindings.parse(env);
  return new PrismaClient({
    adapter: new PrismaNeon({ connectionString: DATABASE_URL }),
  });
}
