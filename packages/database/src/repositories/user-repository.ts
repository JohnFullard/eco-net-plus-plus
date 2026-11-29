import { and, eq } from "drizzle-orm";
import type { Database } from "../database.js";
import * as schema from "../../schema.js";

export function createUserRepository(db: Database) {
  return {
    async findByEmail(email: string) {
      const [user] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1);
      return user;
    },

    async createUser(values: {
      householdId: number;
      email: string;
      passwordHash: string;
      name?: string;
      role?: "admin" | "member";
    }) {
      const [user] = await db
        .insert(schema.users)
        .values({
          householdId: values.householdId,
          email: values.email,
          passwordHash: values.passwordHash,
          name: values.name,
          role: values.role ?? "member",
        })
        .returning();
      return user;
    },

    async getById(userId: number) {
      const [user] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, userId))
        .limit(1);
      return user;
    },

    async updatePassword(userId: number, passwordHash: string) {
      await db
        .update(schema.users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(schema.users.id, userId));
    },

    async deactivate(userId: number) {
      await db
        .update(schema.users)
        .set({ isActive: false, updatedAt: new Date() })
        .where(and(eq(schema.users.id, userId), eq(schema.users.isActive, true)));
    },
  };
}
