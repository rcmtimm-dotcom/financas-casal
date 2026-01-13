import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Plus, TrendingUp, Wallet, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899"];

export default function Dashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedMonth] = useState(new Date());

  // Buscar dados de gastos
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

  const { data: settings } = trpc.couple.getSettings.useQuery();
  const { data: categories } = trpc.categories.list.useQuery();

  // Calcular dados para gráficos
  const dailyData = expenses?.reduce((acc: any[], expense) => {
    const date = new Date(expense.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    const existing = acc.find(d => d.date === date);
    if (existing) {
      existing.value += expense.amount / 100;
    } else {
      acc.push({ date, value: expense.amount / 100 });
    }
    return acc;
  }, []) || [];

  const categoryData = expenses?.reduce((acc: any[], expense) => {
    const categoryName = categories?.find(c => c.id === expense.categoryId)?.name || "Sem categoria";
    const existing = acc.find(d => d.name === categoryName);
    if (existing) {
      existing.value += expense.amount / 100;
    } else {
      acc.push({ name: categoryName, value: expense.amount / 100 });
    }
    return acc;
  }, []) || [];

  const totalSpent = (summary?.totalIndividual || 0) / 100 + (summary?.totalCouple || 0) / 100;
  const budgetPercentage = settings?.monthlyBudget ? (totalSpent / parseFloat(settings.monthlyBudget as any)) * 100 : 0;
  const isOverBudget = budgetPercentage > 100;
  const isNearBudget = budgetPercentage > (settings?.alertThreshold || 80);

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
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Bem-vindo, {user?.name}!</p>
        </div>
        <Button onClick={() => setLocation("/gastos")} className="gap-2">
          <Plus className="w-4 h-4" />
          Novo Gasto
        </Button>
      </div>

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
                Você gastou {budgetPercentage.toFixed(0)}% do seu orçamento mensal de R$ {settings?.monthlyBudget}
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
            <p className="text-xs text-gray-500 mt-1">Este mês</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Gasto Individual</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {((summary?.totalIndividual || 0) / 100).toFixed(2)}</div>
            <p className="text-xs text-gray-500 mt-1">Seus gastos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Gasto Compartilhado</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {((summary?.totalCouple || 0) / 100).toFixed(2)}</div>
            <p className="text-xs text-gray-500 mt-1">Do casal</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Orçamento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{budgetPercentage.toFixed(0)}%</div>
            <p className="text-xs text-gray-500 mt-1">De R$ {settings?.monthlyBudget}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Daily Expenses */}
        <Card>
          <CardHeader>
            <CardTitle>Gastos Diários</CardTitle>
            <CardDescription>Evolução de gastos ao longo do mês</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`} />
                <Line type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Category Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Gastos por Categoria</CardTitle>
            <CardDescription>Distribuição de gastos</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: R$ ${value.toFixed(2)}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Expenses */}
      <Card>
        <CardHeader>
          <CardTitle>Gastos Recentes</CardTitle>
          <CardDescription>Últimos 10 gastos registrados</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {expenses?.slice(0, 10).map((expense) => (
              <div key={expense.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{expense.description}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(expense.date).toLocaleDateString("pt-BR")} • {categories?.find(c => c.id === expense.categoryId)?.name || "Sem categoria"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">R$ {(expense.amount / 100).toFixed(2)}</p>
                  <p className={`text-xs font-medium ${expense.expenseType === "couple" ? "text-blue-600" : "text-gray-600"}`}>
                    {expense.expenseType === "couple" ? "Compartilhado" : "Individual"}
                  </p>
                </div>
              </div>
            ))}
            {expenses?.length === 0 && (
              <p className="text-center text-gray-500 py-8">Nenhum gasto registrado ainda</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
