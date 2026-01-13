import { describe, expect, it, afterEach, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";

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

describe("Couple Settings Router", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("couple.getSettings", () => {
    it("should return couple settings for a user", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Mock the database call
      const mockSettings = {
        id: 1,
        user1Id: 1,
        user2Id: 2,
        coupleName: "João e Maria",
        user1Name: "João",
        user2Name: "Maria",
        monthlyBudget: "5000.00" as any,
        alertThreshold: 80,
        notifyOnLimit: true,
        dailySummary: false,
        weeklySummary: true,
        billingCycleDay: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.spyOn(db, "getCoupleSettings").mockResolvedValueOnce(mockSettings);

      const result = await caller.couple.getSettings();

      expect(result).toBeDefined();
      expect(result?.coupleName).toBe("João e Maria");
      expect(result?.user1Name).toBe("João");
      expect(result?.user2Name).toBe("Maria");
      expect(result?.monthlyBudget).toBe("5000.00");
      expect(result?.alertThreshold).toBe(80);
    });

    it("should handle camelCase field names correctly", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Mock the database call with camelCase names
      const mockSettings = {
        id: 1,
        user1Id: 1,
        user2Id: 2,
        coupleName: "Casal Teste",
        user1Name: "Pessoa 1",
        user2Name: "Pessoa 2",
        monthlyBudget: "3000.00" as any,
        alertThreshold: 75,
        notifyOnLimit: false,
        dailySummary: true,
        weeklySummary: false,
        billingCycleDay: 15,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.spyOn(db, "getCoupleSettings").mockResolvedValueOnce(mockSettings);

      const result = await caller.couple.getSettings();

      // Verify all camelCase fields are accessible
      expect(result?.coupleName).toBe("Casal Teste");
      expect(result?.user1Name).toBe("Pessoa 1");
      expect(result?.user2Name).toBe("Pessoa 2");
      expect(result?.monthlyBudget).toBe("3000.00");
      expect(result?.alertThreshold).toBe(75);
      expect(result?.notifyOnLimit).toBe(false);
      expect(result?.dailySummary).toBe(true);
      expect(result?.weeklySummary).toBe(false);
      expect(result?.billingCycleDay).toBe(15);
    });
  });

  describe("couple.updateSettings", () => {
    it("should update couple settings with camelCase field names", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Mock getCoupleSettings to return existing settings
      const existingSettings = {
        id: 1,
        user1Id: 1,
        user2Id: 2,
        coupleName: "João e Maria",
        user1Name: "João",
        user2Name: "Maria",
        monthlyBudget: "5000.00" as any,
        alertThreshold: 80,
        notifyOnLimit: true,
        dailySummary: false,
        weeklySummary: true,
        billingCycleDay: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.spyOn(db, "getCoupleSettings").mockResolvedValueOnce(existingSettings);

      // Mock updateCoupleSettings to return updated settings
      const updatedSettings = {
        id: 1,
        user1Id: 1,
        user2Id: 2,
        coupleName: "João e Maria - Atualizado",
        user1Name: "João Silva",
        user2Name: "Maria Silva",
        monthlyBudget: "6000.00" as any,
        alertThreshold: 85,
        notifyOnLimit: false,
        dailySummary: true,
        weeklySummary: true,
        billingCycleDay: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.spyOn(db, "updateCoupleSettings").mockResolvedValueOnce(updatedSettings);

      const result = await caller.couple.updateSettings({
        coupleName: "João e Maria - Atualizado",
        user1Name: "João Silva",
        user2Name: "Maria Silva",
        monthlyBudget: "6000.00",
        alertThreshold: 85,
        notifyOnLimit: false,
        dailySummary: true,
      });

      expect(result).toBeDefined();
      expect(result?.coupleName).toBe("João e Maria - Atualizado");
      expect(result?.user1Name).toBe("João Silva");
      expect(result?.user2Name).toBe("Maria Silva");
      expect(result?.monthlyBudget).toBe("6000.00");
      expect(result?.alertThreshold).toBe(85);
    });

    it("should fail if couple settings not found", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Mock getCoupleSettings to return undefined
      vi.spyOn(db, "getCoupleSettings").mockResolvedValueOnce(undefined);

      try {
        await caller.couple.updateSettings({
          coupleName: "Test",
        });
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.code).toBe("NOT_FOUND");
      }
    });
  });

  describe("couple.getLinkCode", () => {
    it("should return link code for user", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.couple.getLinkCode();

      expect(result).toBeDefined();
      expect(result?.code).toBe("test-user-1");
      expect(result?.expiresIn).toBe("24h");
    });
  });
});
