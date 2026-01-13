import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `test-user-${userId}`,
    email: `test${userId}@example.com`,
    name: `Test User ${userId}`,
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("Expenses Router", () => {
  describe("expenses.create", () => {
    it("should create an expense with description and amount", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.expenses.create({
        description: "Almoço",
        amount: 45.50,
        expenseType: "individual",
        date: new Date(),
      });

      expect(result).toBeDefined();
      expect(result?.description).toBe("Almoço");
      expect(result?.amount).toBe(4550);
      expect(result?.expenseType).toBe("individual");
    });

    it("should create an expense with couple type", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.expenses.create({
        description: "Viagem",
        amount: 500.00,
        expenseType: "couple",
        date: new Date(),
      });

      expect(result).toBeDefined();
      expect(result?.expenseType).toBe("couple");
      expect(result?.amount).toBe(50000);
    });

    it("should fail if description is empty", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      try {
        await caller.expenses.create({
          description: "",
          amount: 45.50,
          expenseType: "individual",
          date: new Date(),
        });
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.code).toBe("BAD_REQUEST");
      }
    });

    it("should fail if amount is negative", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      try {
        await caller.expenses.create({
          description: "Almoço",
          amount: -45.50,
          expenseType: "individual",
          date: new Date(),
        });
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.code).toBe("BAD_REQUEST");
      }
    });
  });

  describe("expenses.list", () => {
    it("should list expenses for a user", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const expenses = await caller.expenses.list({ limit: 10 });

      expect(expenses).toBeDefined();
      expect(Array.isArray(expenses)).toBe(true);
    });

    it("should respect limit parameter", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const expenses = await caller.expenses.list({ limit: 5 });

      expect(expenses).toBeDefined();
      expect(expenses.length).toBeLessThanOrEqual(5);
    });
  });

  describe("expenses.delete", () => {
    it("should delete an expense", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const created = await caller.expenses.create({
        description: "Almoço",
        amount: 45.50,
        expenseType: "individual",
        date: new Date(),
      });

      expect(created).toBeDefined();
      const expenseId = created?.id;

      const deleted = await caller.expenses.delete({ id: expenseId! });

      expect(deleted).toBeDefined();
      expect(deleted).toBe(true);
    });

    it("should fail to delete non-existent expense", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      try {
        await caller.expenses.delete({ id: 999999999 });
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.code).toBe("NOT_FOUND");
      }
    });
  });
});

describe("Categories Router", () => {
  describe("categories.create", () => {
    it("should create a category", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.categories.create({
        name: "Transporte",
        color: "#4ECDC4",
        icon: "🚗",
      });

      expect(result).toBeDefined();
      expect(result?.name).toBe("Transporte");
      expect(result?.color).toBe("#4ECDC4");
      expect(result?.icon).toBe("🚗");
    });
  });

  describe("categories.list", () => {
    it("should list categories for a user", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const categories = await caller.categories.list();

      expect(categories).toBeDefined();
      expect(Array.isArray(categories)).toBe(true);
    });
  });
});

describe("Auth Router", () => {
  describe("auth.me", () => {
    it("should return current user", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const user = await caller.auth.me();

      expect(user).toBeDefined();
      expect(user?.id).toBe(1);
      expect(user?.openId).toBe("test-user-1");
      expect(user?.email).toBe("test1@example.com");
    });
  });
});
