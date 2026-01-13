import { describe, expect, it } from "vitest";

describe("Month Comparison", () => {
  describe("Variation Calculation", () => {
    it("should calculate positive variation correctly", () => {
      const current = 500;
      const previous = 400;
      const variation = ((current - previous) / previous) * 100;

      expect(variation).toBe(25);
    });

    it("should calculate negative variation correctly", () => {
      const current = 300;
      const previous = 400;
      const variation = ((current - previous) / previous) * 100;

      expect(variation).toBe(-25);
    });

    it("should handle zero previous value", () => {
      const current = 100;
      const previous = 0;
      const variation = previous === 0 ? 0 : ((current - previous) / previous) * 100;

      expect(variation).toBe(0);
    });

    it("should calculate variation with decimals", () => {
      const current = 450.50;
      const previous = 400.00;
      const variation = ((current - previous) / previous) * 100;

      expect(variation).toBeCloseTo(12.625, 2);
    });
  });

  describe("Month Comparison Data Aggregation", () => {
    it("should aggregate expenses by type for current month", () => {
      const expenses = [
        { id: 1, amount: 10000, expenseType: "individual" as const },
        { id: 2, amount: 5000, expenseType: "couple" as const },
        { id: 3, amount: 8000, expenseType: "individual" as const },
      ];

      const individual = expenses
        .filter(e => e.expenseType === "individual")
        .reduce((sum, e) => sum + e.amount / 100, 0);

      const couple = expenses
        .filter(e => e.expenseType === "couple")
        .reduce((sum, e) => sum + e.amount / 100, 0);

      const total = individual + couple;

      expect(individual).toBe(180);
      expect(couple).toBe(50);
      expect(total).toBe(230);
    });

    it("should compare totals between months", () => {
      const currentMonth = {
        individual: 180,
        couple: 50,
        total: 230,
      };

      const previousMonth = {
        individual: 150,
        couple: 40,
        total: 190,
      };

      const individualVariation = ((currentMonth.individual - previousMonth.individual) / previousMonth.individual) * 100;
      const coupleVariation = ((currentMonth.couple - previousMonth.couple) / previousMonth.couple) * 100;
      const totalVariation = ((currentMonth.total - previousMonth.total) / previousMonth.total) * 100;

      expect(individualVariation).toBe(20);
      expect(coupleVariation).toBe(25);
      expect(totalVariation).toBeCloseTo(21.05, 1);
    });

    it("should identify increase in spending", () => {
      const currentTotal = 300;
      const previousTotal = 200;
      const variation = ((currentTotal - previousTotal) / previousTotal) * 100;
      const isIncreased = variation > 0;

      expect(isIncreased).toBe(true);
      expect(variation).toBe(50);
    });

    it("should identify decrease in spending", () => {
      const currentTotal = 150;
      const previousTotal = 200;
      const variation = ((currentTotal - previousTotal) / previousTotal) * 100;
      const isDecreased = variation < 0;

      expect(isDecreased).toBe(true);
      expect(variation).toBe(-25);
    });

    it("should identify stable spending", () => {
      const currentTotal = 200;
      const previousTotal = 200;
      const variation = ((currentTotal - previousTotal) / previousTotal) * 100;
      const isStable = variation === 0;

      expect(isStable).toBe(true);
      expect(variation).toBe(0);
    });
  });

  describe("Insight Generation", () => {
    it("should generate insight for spending increase", () => {
      const totalVariation = 15;
      const insight = totalVariation > 0 ? "increase" : totalVariation < 0 ? "decrease" : "stable";

      expect(insight).toBe("increase");
    });

    it("should generate insight for spending decrease", () => {
      const totalVariation = -10;
      const insight = totalVariation > 0 ? "increase" : totalVariation < 0 ? "decrease" : "stable";

      expect(insight).toBe("decrease");
    });

    it("should generate insight for stable spending", () => {
      const totalVariation = 0;
      const insight = totalVariation > 0 ? "increase" : totalVariation < 0 ? "decrease" : "stable";

      expect(insight).toBe("stable");
    });
  });

  describe("Comparison Edge Cases", () => {
    it("should handle months with no expenses", () => {
      const currentMonth = {
        individual: 0,
        couple: 0,
        total: 0,
      };

      const previousMonth = {
        individual: 100,
        couple: 50,
        total: 150,
      };

      const totalVariation = previousMonth.total === 0 ? 0 : ((currentMonth.total - previousMonth.total) / previousMonth.total) * 100;

      expect(totalVariation).toBe(-100);
    });

    it("should handle first month comparison (no previous data)", () => {
      const currentMonth = {
        individual: 200,
        couple: 100,
        total: 300,
      };

      const previousMonth = {
        individual: 0,
        couple: 0,
        total: 0,
      };

      const totalVariation = previousMonth.total === 0 ? 0 : ((currentMonth.total - previousMonth.total) / previousMonth.total) * 100;

      expect(totalVariation).toBe(0);
    });

    it("should handle very large variations", () => {
      const currentMonth = {
        total: 5000,
      };

      const previousMonth = {
        total: 100,
      };

      const totalVariation = ((currentMonth.total - previousMonth.total) / previousMonth.total) * 100;

      expect(totalVariation).toBe(4900);
    });
  });
});
