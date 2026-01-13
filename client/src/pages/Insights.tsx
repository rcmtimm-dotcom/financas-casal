import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { TrendingUp, TrendingDown, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

export default function Insights() {
  const [selectedMonth] = useState(new Date());

  const startDate = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1);
  const endDate = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0);

  const { data: expenses, isLoading: expensesLoading } = trpc.expenses.list.useQuery({
    startDate,
    endDate,
    limit: 100,
  });

  const { data: summary, isLoading: summaryLoading } = trpc.expenses.summary.useQuery({
    startDate,
    endDate,
  });

  const { data: categories } = trpc.categories.list.useQuery();
  const { data: settings } = trpc.couple.getSettings.useQuery();

  if (expensesLoading || summaryLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // Calcular estatísticas
  const totalSpent = (summary?.totalIndividual || 0) / 100 + (summary?.totalCouple || 0) / 100;
  const avgExpense = expenses && expenses.length > 0 ? totalSpent / expenses.length : 0;
  const maxExpense = expenses && expenses.length > 0 ? Math.max(...expenses.map(e => e.amount)) / 100 : 0;
  const minExpense = expenses && expenses.length > 0 ? Math.min(...expenses.map(e => e.amount)) / 100 : 0;

  // Dados por dia
  const dailyData = expenses?.reduce((acc: any[], expense) => {
    const date = new Date(expense.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    const existing = acc.find(d => d.date === date);
    if (existing) {
      existing.individual += expense.expenseType === "individual" ? expense.amount / 100 : 0;
      existing.couple += expense.expenseType === "couple" ? expense.amount / 100 : 0;
    } else {
      acc.push({
        date,
        individual: expense.expenseType === "individual" ? expense.amount / 100 : 0,
        couple: expense.expenseType === "couple" ? expense.amount / 100 : 0,
      });
    }
    return acc;
  }, []) || [];

  // Top categorias
  const categorySpending = expenses?.reduce((acc: any[], expense) => {
    const categoryName = categories?.find(c => c.id === expense.categoryId)?.name || "Sem categoria";
    const existing = acc.find(d => d.name === categoryName);
    if (existing) {
      existing.value += expense.amount / 100;
    } else {
      acc.push({ name: categoryName, value: expense.amount / 100 });
    }
    return acc;
  }, [])
    .sort((a, b) => b.value - a.value)
    .slice(0, 5) || [];

  const budgetPercentage = settings?.monthlyBudget ? (totalSpent / parseFloat(settings.monthlyBudget as any)) * 100 : 0;
  const budgetRemaining = settings?.monthlyBudget ? parseFloat(settings.monthlyBudget as any) - totalSpent : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Insights</h1>
        <p className="text-gray-600 mt-1">Análises e estatísticas de seus gastos</p>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Gasto Médio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {avgExpense.toFixed(2)}</div>
            <p className="text-xs text-gray-500 mt-1">Por transação</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <TrendingDown className="w-4 h-4" />
              Maior Gasto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {maxExpense.toFixed(2)}</div>
            <p className="text-xs text-gray-500 mt-1">Neste mês</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Target className="w-4 h-4" />
              Orçamento Restante
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${budgetRemaining < 0 ? "text-red-600" : "text-green-600"}`}>
              R$ {budgetRemaining.toFixed(2)}
            </div>
            <p className="text-xs text-gray-500 mt-1">{budgetPercentage.toFixed(0)}% utilizado</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Transações</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{expenses?.length || 0}</div>
            <p className="text-xs text-gray-500 mt-1">Neste mês</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Daily Comparison */}
        <Card>
          <CardHeader>
            <CardTitle>Gastos Diários (Individual vs Compartilhado)</CardTitle>
            <CardDescription>Comparação de gastos por tipo</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`} />
                <Legend />
                <Bar dataKey="individual" fill="#3B82F6" name="Individual" />
                <Bar dataKey="couple" fill="#10B981" name="Compartilhado" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Categories */}
        <Card>
          <CardHeader>
            <CardTitle>Top 5 Categorias</CardTitle>
            <CardDescription>Categorias com maior gasto</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {categorySpending.map((category, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{category.name}</p>
                    <div className="mt-1 bg-gray-200 rounded-full h-2 w-full">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${(category.value / Math.max(...categorySpending.map(c => c.value))) * 100}%`,
                        }}
                      ></div>
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <p className="font-semibold text-gray-900">R$ {category.value.toFixed(2)}</p>
                    <p className="text-xs text-gray-500">
                      {((category.value / totalSpent) * 100).toFixed(0)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Resumo do Mês</CardTitle>
          <CardDescription>Distribuição de gastos por tipo</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <p className="text-gray-600 text-sm mb-2">Gastos Individuais</p>
              <p className="text-3xl font-bold text-blue-600">R$ {((summary?.totalIndividual || 0) / 100).toFixed(2)}</p>
              <p className="text-xs text-gray-500 mt-2">
                {((((summary?.totalIndividual || 0) / 100) / totalSpent) * 100).toFixed(0)}% do total
              </p>
            </div>

            <div className="text-center border-l border-r">
              <p className="text-gray-600 text-sm mb-2">Gastos Compartilhados</p>
              <p className="text-3xl font-bold text-green-600">R$ {((summary?.totalCouple || 0) / 100).toFixed(2)}</p>
              <p className="text-xs text-gray-500 mt-2">
                {((((summary?.totalCouple || 0) / 100) / totalSpent) * 100).toFixed(0)}% do total
              </p>
            </div>

            <div className="text-center">
              <p className="text-gray-600 text-sm mb-2">Total Gasto</p>
              <p className="text-3xl font-bold text-gray-900">R$ {totalSpent.toFixed(2)}</p>
              <p className="text-xs text-gray-500 mt-2">Neste mês</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
