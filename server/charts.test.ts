import { describe, expect, it } from "vitest";

describe("Charts and Visualizations", () => {
  describe("ExpensesByCategoryChart", () => {
    it("should calculate category totals correctly", () => {
      const expenses = [
        { id: 1, amount: 10000, categoryId: 1, userId: 1, description: "Test", date: new Date(), expenseType: "individual" as const, source: "web" as const, createdAt: new Date(), updatedAt: new Date() },
        { id: 2, amount: 5000, categoryId: 1, userId: 1, description: "Test", date: new Date(), expenseType: "individual" as const, source: "web" as const, createdAt: new Date(), updatedAt: new Date() },
        { id: 3, amount: 8000, categoryId: 2, userId: 1, description: "Test", date: new Date(), expenseType: "individual" as const, source: "web" as const, createdAt: new Date(), updatedAt: new Date() },
      ];

      const categoryTotals = expenses.reduce((acc: any[], expense) => {
        const existing = acc.find(d => d.categoryId === expense.categoryId);
        if (existing) {
          existing.total += expense.amount / 100;
          existing.count += 1;
        } else {
          acc.push({
            categoryId: expense.categoryId,
            total: expense.amount / 100,
            count: 1,
          });
        }
        return acc;
      }, []);

      expect(categoryTotals).toHaveLength(2);
      expect(categoryTotals[0]?.total).toBe(150); // 100 + 50
      expect(categoryTotals[0]?.count).toBe(2);
      expect(categoryTotals[1]?.total).toBe(80); // 80
      expect(categoryTotals[1]?.count).toBe(1);
    });

    it("should handle empty expenses list", () => {
      const expenses: any[] = [];

      const categoryTotals = expenses.reduce((acc: any[], expense) => {
        const existing = acc.find(d => d.categoryId === expense.categoryId);
        if (existing) {
          existing.total += expense.amount / 100;
        } else {
          acc.push({
            categoryId: expense.categoryId,
            total: expense.amount / 100,
          });
        }
        return acc;
      }, []);

      expect(categoryTotals).toHaveLength(0);
    });
  });

  describe("ExpensesByMemberChart", () => {
    it("should separate individual and couple expenses", () => {
      const expenses = [
        { id: 1, amount: 10000, expenseType: "individual" as const, userId: 1, description: "Test", categoryId: 1, date: new Date(), source: "web" as const, createdAt: new Date(), updatedAt: new Date() },
        { id: 2, amount: 5000, expenseType: "couple" as const, userId: 1, description: "Test", categoryId: 1, date: new Date(), source: "web" as const, createdAt: new Date(), updatedAt: new Date() },
        { id: 3, amount: 8000, expenseType: "individual" as const, userId: 1, description: "Test", categoryId: 1, date: new Date(), source: "web" as const, createdAt: new Date(), updatedAt: new Date() },
      ];

      const individualExpenses = expenses.filter(e => e.expenseType === "individual");
      const coupleExpenses = expenses.filter(e => e.expenseType === "couple");

      const totalIndividual = individualExpenses.reduce((sum, e) => sum + e.amount / 100, 0);
      const totalCouple = coupleExpenses.reduce((sum, e) => sum + e.amount / 100, 0);

      expect(individualExpenses).toHaveLength(2);
      expect(coupleExpenses).toHaveLength(1);
      expect(totalIndividual).toBe(180); // 100 + 80
      expect(totalCouple).toBe(50); // 50
    });

    it("should calculate percentages correctly", () => {
      const totalIndividual = 180;
      const totalCouple = 50;
      const totalSpent = totalIndividual + totalCouple;

      const individualPercentage = (totalIndividual / totalSpent) * 100;
      const couplePercentage = (totalCouple / totalSpent) * 100;

      expect(individualPercentage).toBeCloseTo(78.26, 1);
      expect(couplePercentage).toBeCloseTo(21.74, 1);
      expect(individualPercentage + couplePercentage).toBeCloseTo(100, 0);
    });
  });

  describe("Monthly Summary", () => {
    it("should calculate daily totals correctly", () => {
      const expenses = [
        { id: 1, amount: 10000, date: new Date("2024-01-01"), expenseType: "individual" as const, userId: 1, description: "Test", categoryId: 1, source: "web" as const, createdAt: new Date(), updatedAt: new Date() },
        { id: 2, amount: 5000, date: new Date("2024-01-01"), expenseType: "couple" as const, userId: 1, description: "Test", categoryId: 1, source: "web" as const, createdAt: new Date(), updatedAt: new Date() },
        { id: 3, amount: 8000, date: new Date("2024-01-02"), expenseType: "individual" as const, userId: 1, description: "Test", categoryId: 1, source: "web" as const, createdAt: new Date(), updatedAt: new Date() },
      ];

      const dailyData = expenses.reduce((acc: any[], expense) => {
        const date = new Date(expense.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
        const existing = acc.find(d => d.date === date);
        if (existing) {
          existing.total += expense.amount / 100;
          existing.individual += expense.expenseType === "individual" ? expense.amount / 100 : 0;
          existing.couple += expense.expenseType === "couple" ? expense.amount / 100 : 0;
        } else {
          acc.push({
            date,
            total: expense.amount / 100,
            individual: expense.expenseType === "individual" ? expense.amount / 100 : 0,
            couple: expense.expenseType === "couple" ? expense.amount / 100 : 0,
          });
        }
        return acc;
      }, []);

      expect(dailyData).toHaveLength(2);
      expect(dailyData[0]?.total).toBe(150); // 100 + 50
      expect(dailyData[0]?.individual).toBe(100);
      expect(dailyData[0]?.couple).toBe(50);
      expect(dailyData[1]?.total).toBe(80); // 80
      expect(dailyData[1]?.individual).toBe(80);
      expect(dailyData[1]?.couple).toBe(0);
    });

    it("should calculate budget percentage correctly", () => {
      const totalSpent = 250; // R$ 250
      const monthlyBudget = 500; // R$ 500
      const budgetPercentage = (totalSpent / monthlyBudget) * 100;

      expect(budgetPercentage).toBe(50);
    });

    it("should identify over budget correctly", () => {
      const totalSpent = 600; // R$ 600
      const monthlyBudget = 500; // R$ 500
      const budgetPercentage = (totalSpent / monthlyBudget) * 100;
      const isOverBudget = budgetPercentage > 100;

      expect(budgetPercentage).toBe(120);
      expect(isOverBudget).toBe(true);
    });

    it("should identify near budget correctly", () => {
      const totalSpent = 420; // R$ 420
      const monthlyBudget = 500; // R$ 500
      const alertThreshold = 80;
      const budgetPercentage = (totalSpent / monthlyBudget) * 100;
      const isNearBudget = budgetPercentage > alertThreshold;

      expect(budgetPercentage).toBe(84);
      expect(isNearBudget).toBe(true);
    });
  });
});
