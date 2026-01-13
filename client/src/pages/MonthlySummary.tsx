import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { ExpensesByCategoryChart } from "@/components/ExpensesByCategoryChart";
import { ExpensesByMemberChart } from "@/components/ExpensesByMemberChart";
import { MonthComparisonChart } from "@/components/MonthComparisonChart";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from "recharts";
import { ChevronLeft, ChevronRight, TrendingUp, Wallet, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444"];

export default function MonthlySummary() {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());

  // Calcular período do mês
  const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

  // Calcular período do mês anterior
  const previousMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  const previousMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);

  // Buscar dados do mês atual
  const { data: expenses = [], isLoading: expensesLoading } = trpc.expenses.list.useQuery({
    startDate,
    endDate,
    limit: 1000,
  });

  const { data: summary, isLoading: summaryLoading } = trpc.expenses.summary.useQuery({
    startDate,
    endDate,
  });

  // Buscar dados do mês anterior
  const { data: previousExpenses = [] } = trpc.expenses.list.useQuery({
    startDate: previousMonthStart,
    endDate: previousMonthEnd,
    limit: 1000,
  });

  const { data: previousSummary } = trpc.expenses.summary.useQuery({
    startDate: previousMonthStart,
    endDate: previousMonthEnd,
  });

  const { data: settings } = trpc.couple.getSettings.useQuery();
  const { data: categories = [] } = trpc.categories.list.useQuery();

  // Calcular dados para gráficos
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

  // Calcular totais
  const totalIndividual = (summary?.totalIndividual || 0) / 100;
  const totalCouple = (summary?.totalCouple || 0) / 100;
  const totalSpent = totalIndividual + totalCouple;
  const budgetPercentage = settings?.monthlyBudget ? (totalSpent / parseFloat(settings.monthlyBudget as any)) * 100 : 0;
  const isOverBudget = budgetPercentage > 100;
  const isNearBudget = budgetPercentage > (settings?.alertThreshold || 80);

  // Navegação de meses
  const handlePreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const monthName = currentDate.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  if (expensesLoading || summaryLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Resumo do Mês</h1>
          <p className="text-gray-600 mt-1">Análise completa de gastos</p>
        </div>
      </div>

      {/* Seletor de Mês */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePreviousMonth}
              className="gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Anterior
            </Button>
            <div className="text-center">
              <p className="text-lg font-semibold text-gray-900 capitalize">{monthName}</p>
              <p className="text-sm text-gray-600">
                {startDate.toLocaleDateString("pt-BR")} a {endDate.toLocaleDateString("pt-BR")}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNextMonth}
              className="gap-2"
            >
              Próximo
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Alert */}
      {isNearBudget && (
        <Card className={isOverBudget ? "border-red-500 bg-red-50" : "border-yellow-500 bg-yellow-50"}>
          <CardContent className="pt-6 flex items-start gap-3">
            <AlertCircle className={isOverBudget ? "w-5 h-5 text-red-600 flex-shrink-0" : "w-5 h-5 text-yellow-600 flex-shrink-0"} />
            <div>
              <p className={isOverBudget ? "text-red-900 font-semibold" : "text-yellow-900 font-semibold"}>
                {isOverBudget ? "Orçamento excedido!" : "Você está próximo do limite"}
              </p>
              <p className={isOverBudget ? "text-red-700 text-sm" : "text-yellow-700 text-sm"}>
                Você gastou R$ {totalSpent.toFixed(2)} de R$ {settings?.monthlyBudget} ({budgetPercentage.toFixed(0)}% do orçamento)
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Gasto Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {totalSpent.toFixed(2)}</div>
            <p className="text-xs text-gray-500 mt-1">{expenses.length} transações</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Individual</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {totalIndividual.toFixed(2)}</div>
            <p className="text-xs text-gray-500 mt-1">
              {((totalIndividual / totalSpent) * 100).toFixed(1)}% do total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Compartilhado</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {totalCouple.toFixed(2)}</div>
            <p className="text-xs text-gray-500 mt-1">
              {((totalCouple / totalSpent) * 100).toFixed(1)}% do total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Orçamento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${isOverBudget ? "text-red-600" : isNearBudget ? "text-yellow-600" : "text-green-600"}`}>
              {budgetPercentage.toFixed(0)}%
            </div>
            <p className="text-xs text-gray-500 mt-1">De R$ {settings?.monthlyBudget}</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Linha - Evolução Diária */}
      <Card>
        <CardHeader>
          <CardTitle>Evolução Diária de Gastos</CardTitle>
          <CardDescription>Gastos acumulados ao longo do mês</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`} />
              <Legend />
              <Bar dataKey="individual" fill="#3B82F6" name="Individual" radius={[4, 4, 0, 0]} />
              <Bar dataKey="couple" fill="#10B981" name="Compartilhado" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Gráficos de Categoria e Membro */}
      <div className="grid md:grid-cols-2 gap-6">
        <ExpensesByCategoryChart expenses={expenses} categories={categories} />
        <ExpensesByMemberChart expenses={expenses} startDate={startDate} endDate={endDate} />
      </div>

      {/* Comparação com Mês Anterior */}
      {previousSummary && (
        <MonthComparisonChart
          currentMonth={{
            name: currentDate.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }),
            individual: (summary?.totalIndividual || 0) / 100,
            couple: (summary?.totalCouple || 0) / 100,
            total: ((summary?.totalIndividual || 0) + (summary?.totalCouple || 0)) / 100,
          }}
          previousMonth={{
            name: previousMonthStart.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }),
            individual: (previousSummary.totalIndividual || 0) / 100,
            couple: (previousSummary.totalCouple || 0) / 100,
            total: ((previousSummary.totalIndividual || 0) + (previousSummary.totalCouple || 0)) / 100,
          }}
        />
      )}

      {/* Tabela de Gastos Detalhada */}
      <Card>
        <CardHeader>
          <CardTitle>Gastos Detalhados</CardTitle>
          <CardDescription>Todos os gastos do período</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-semibold text-gray-900">Data</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-900">Descrição</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-900">Categoria</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-900">Tipo</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-900">Valor</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => (
                  <tr key={expense.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-600">
                      {new Date(expense.date).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="py-3 px-4 text-gray-900 font-medium">{expense.description}</td>
                    <td className="py-3 px-4 text-gray-600">
                      {categories.find(c => c.id === expense.categoryId)?.name || "Sem categoria"}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        expense.expenseType === "couple"
                          ? "bg-green-100 text-green-800"
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {expense.expenseType === "couple" ? "Compartilhado" : "Individual"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-gray-900 font-semibold">
                      R$ {(expense.amount / 100).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {expenses.length === 0 && (
              <p className="text-center text-gray-500 py-8">Nenhum gasto registrado neste período</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
