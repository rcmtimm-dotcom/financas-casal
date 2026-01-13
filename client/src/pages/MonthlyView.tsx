import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";

export default function MonthlyView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [billingCycleDay, setBillingCycleDay] = useState(1);
  const [showSettings, setShowSettings] = useState(false);

  // Calcular período com base no ciclo de faturamento
  const getPeriodDates = (date: Date, cycleDay: number) => {
    const year = date.getFullYear();
    const month = date.getMonth();

    // Data de início do ciclo
    let startDate = new Date(year, month, cycleDay);
    if (startDate > date) {
      startDate = new Date(year, month - 1, cycleDay);
    }

    // Data de fim do ciclo
    let endDate = new Date(year, month + 1, cycleDay - 1);
    if (endDate < date) {
      endDate = new Date(year, month + 1, cycleDay - 1);
    }

    return { startDate, endDate };
  };

  const { startDate, endDate } = getPeriodDates(currentDate, billingCycleDay);

  // Buscar gastos do período
  const { data: expenses = [] } = trpc.expenses.list.useQuery({
    limit: 10000,
    startDate,
    endDate,
  });

  const { data: categories = [] } = trpc.categories.list.useQuery();

  // Dados diários
  const dailyData = useMemo(() => {
    const dayMap = new Map<string, number>();

    expenses.forEach((exp) => {
      const day = new Date(exp.date).toLocaleDateString("pt-BR");
      dayMap.set(day, (dayMap.get(day) || 0) + exp.amount);
    });

    return Array.from(dayMap.entries())
      .map(([day, total]) => ({
        day,
        total: Math.round(total / 100),
      }))
      .sort((a, b) => new Date(a.day).getTime() - new Date(b.day).getTime());
  }, [expenses]);

  // Dados por categoria
  const categoryData = useMemo(() => {
    const categoryMap = new Map<number, { name: string; total: number; count: number }>();

    expenses.forEach((exp) => {
      const categoryId = exp.categoryId || 0;
      const category = categories.find((c) => c.id === categoryId);
      const categoryName = category?.name || "Sem categoria";

      if (!categoryMap.has(categoryId)) {
        categoryMap.set(categoryId, { name: categoryName, total: 0, count: 0 });
      }

      const data = categoryMap.get(categoryId)!;
      data.total += exp.amount;
      data.count += 1;
    });

    return Array.from(categoryMap.values())
      .map((item) => ({
        name: item.name,
        value: Math.round(item.total / 100),
        count: item.count,
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenses, categories]);

  // Totais
  const totals = useMemo(() => {
    const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const individual = expenses
      .filter((exp) => exp.expenseType === "individual")
      .reduce((sum, exp) => sum + exp.amount, 0);
    const couple = expenses
      .filter((exp) => exp.expenseType === "couple")
      .reduce((sum, exp) => sum + exp.amount, 0);

    return {
      total: Math.round(total / 100),
      individual: Math.round(individual / 100),
      couple: Math.round(couple / 100),
    };
  }, [expenses]);

  const handlePreviousPeriod = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() - 1);
    setCurrentDate(newDate);
  };

  const handleNextPeriod = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316"];

  const periodLabel = `${startDate.toLocaleDateString("pt-BR")} a ${endDate.toLocaleDateString("pt-BR")}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Calendar className="w-8 h-8" />
          Visualização Mensal
        </h1>
        <p className="text-gray-600 mt-1">Análise de gastos por ciclo de faturamento</p>
      </div>

      {/* Configuração de Ciclo */}
      {showSettings && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-base">Configurar Ciclo de Faturamento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cycleDay">Dia de Fechamento (1-31)</Label>
              <div className="flex gap-2">
                <Input
                  id="cycleDay"
                  type="number"
                  min="1"
                  max="31"
                  value={billingCycleDay}
                  onChange={(e) => setBillingCycleDay(Math.min(31, Math.max(1, parseInt(e.target.value) || 1)))}
                  className="w-24"
                />
                <Button onClick={() => setShowSettings(false)} variant="default">
                  Salvar
                </Button>
              </div>
              <p className="text-xs text-gray-600">
                O ciclo começa no dia {billingCycleDay} de cada mês e termina no dia {billingCycleDay - 1} do mês seguinte.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navegação de Período */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="outline" size="sm" onClick={handlePreviousPeriod}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-lg font-semibold min-w-[300px]">{periodLabel}</span>
              <Button variant="outline" size="sm" onClick={handleNextPeriod}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleToday}>
                Hoje
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowSettings(!showSettings)}>
                {showSettings ? "Fechar" : "Configurar"}
              </Button>
            </div>
          </CardTitle>
          <CardDescription>
            Ciclo de faturamento: dia {billingCycleDay} de cada mês
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Cards de Resumo */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">Gasto Total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">R$ {totals.total.toFixed(2)}</p>
            <p className="text-xs text-gray-500 mt-1">{expenses.length} transações</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">Gasto Individual</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-blue-600">R$ {totals.individual.toFixed(2)}</p>
            <p className="text-xs text-gray-500 mt-1">Seus gastos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">Gasto Compartilhado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600">R$ {totals.couple.toFixed(2)}</p>
            <p className="text-xs text-gray-500 mt-1">Do casal</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Gráfico de Barras - Diário */}
        {dailyData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Gastos Diários</CardTitle>
              <CardDescription>Evolução ao longo do período</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" angle={-45} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip formatter={(value) => `R$ ${value}`} />
                  <Bar dataKey="total" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Gráfico de Pizza - Categorias */}
        {categoryData.length > 0 && (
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
                    label={({ name, value }) => `${name}: R$ ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `R$ ${value}`} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Tabela de Categorias */}
      <Card>
        <CardHeader>
          <CardTitle>Resumo por Categoria</CardTitle>
          <CardDescription>Total gasto em cada categoria</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {categoryData.length > 0 ? (
              categoryData.map((cat, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                    />
                    <div>
                      <p className="font-medium text-gray-900">{cat.name}</p>
                      <p className="text-xs text-gray-500">{cat.count} transação(ões)</p>
                    </div>
                  </div>
                  <p className="font-semibold text-gray-900">R$ {cat.value.toFixed(2)}</p>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-500 py-8">Nenhum gasto no período</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tabela Detalhada */}
      <Card>
        <CardHeader>
          <CardTitle>Detalhes de Gastos</CardTitle>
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
                {expenses.length > 0 ? (
                  expenses
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map((exp) => {
                      const cat = categories.find((c) => c.id === exp.categoryId);
                      return (
                        <tr key={exp.id} className="border-b hover:bg-gray-50">
                          <td className="py-3 px-4 text-gray-700">
                            {new Date(exp.date).toLocaleDateString("pt-BR")}
                          </td>
                          <td className="py-3 px-4 text-gray-700">{exp.description}</td>
                          <td className="py-3 px-4 text-gray-700">{cat?.name || "Sem categoria"}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-1 rounded text-xs font-medium ${
                                exp.expenseType === "couple"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-gray-100 text-gray-800"
                              }`}
                            >
                              {exp.expenseType === "couple" ? "Compartilhado" : "Individual"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-gray-900">
                            R$ {(exp.amount / 100).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">
                      Nenhum gasto no período
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
