import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { TrendingUp, Calendar } from "lucide-react";

export default function Statistics() {
  const [year, setYear] = useState(new Date().getFullYear());

  // Buscar todos os gastos do ano
  const startDate = new Date(year, 0, 1);
  const endDate = new Date(year, 11, 31);

  const { data: expenses = [] } = trpc.expenses.list.useQuery({
    limit: 10000,
    startDate,
    endDate,
  });

  const { data: categories = [] } = trpc.categories.list.useQuery();

  // Dados mensais
  const monthlyData = useMemo(() => {
    const months = [
      "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
      "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    ];

    const monthlyMap = new Map<number, { total: number; individual: number; couple: number }>();

    // Inicializar todos os meses
    for (let i = 0; i < 12; i++) {
      monthlyMap.set(i, { total: 0, individual: 0, couple: 0 });
    }

    // Agrupar gastos por mês
    expenses.forEach((exp) => {
      const month = new Date(exp.date).getMonth();
      const data = monthlyMap.get(month)!;
      data.total += exp.amount;
      if (exp.expenseType === "individual") {
        data.individual += exp.amount;
      } else {
        data.couple += exp.amount;
      }
    });

    return months.map((month, idx) => {
      const data = monthlyMap.get(idx)!;
      return {
        month,
        total: Math.round(data.total / 100),
        individual: Math.round(data.individual / 100),
        couple: Math.round(data.couple / 100),
      };
    });
  }, [expenses]);

  // Dados por categoria (anual)
  const categoryData = useMemo(() => {
    const categoryMap = new Map<number, { name: string; total: number }>();

    expenses.forEach((exp) => {
      const categoryId = exp.categoryId || 0;
      const category = categories.find((c) => c.id === categoryId);
      const categoryName = category?.name || "Sem categoria";

      if (!categoryMap.has(categoryId)) {
        categoryMap.set(categoryId, { name: categoryName, total: 0 });
      }

      const data = categoryMap.get(categoryId)!;
      data.total += exp.amount;
    });

    return Array.from(categoryMap.values())
      .map((item) => ({
        name: item.name,
        value: Math.round(item.total / 100),
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenses, categories]);

  // Totais anuais
  const totals = useMemo(() => {
    const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const individual = expenses
      .filter((exp) => exp.expenseType === "individual")
      .reduce((sum, exp) => sum + exp.amount, 0);
    const couple = expenses
      .filter((exp) => exp.expenseType === "couple")
      .reduce((sum, exp) => sum + exp.amount, 0);
    const average = expenses.length > 0 ? total / expenses.length : 0;

    return {
      total: Math.round(total / 100),
      individual: Math.round(individual / 100),
      couple: Math.round(couple / 100),
      average: Math.round(average / 100),
      count: expenses.length,
    };
  }, [expenses]);

  const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316"];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <TrendingUp className="w-8 h-8" />
          Estatísticas Anuais
        </h1>
        <p className="text-gray-600 mt-1">Análise de gastos ao longo do ano</p>
      </div>

      {/* Seletor de Ano */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Selecionar Ano
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 flex-wrap">
            {years.map((y) => (
              <Button
                key={y}
                variant={year === y ? "default" : "outline"}
                onClick={() => setYear(y)}
              >
                {y}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Cards de Resumo */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">Gasto Total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">R$ {totals.total.toFixed(2)}</p>
            <p className="text-xs text-gray-500 mt-1">Ano {year}</p>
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

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">Média Mensal</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-purple-600">R$ {totals.average.toFixed(2)}</p>
            <p className="text-xs text-gray-500 mt-1">{totals.count} transações</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Linha - Evolução Mensal */}
      <Card>
        <CardHeader>
          <CardTitle>Evolução Mensal de Gastos</CardTitle>
          <CardDescription>Gastos totais por mês em {year}</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => `R$ ${value}`} />
              <Legend />
              <Line type="monotone" dataKey="total" stroke="#3B82F6" strokeWidth={2} name="Total" />
              <Line type="monotone" dataKey="individual" stroke="#10B981" strokeWidth={2} name="Individual" />
              <Line type="monotone" dataKey="couple" stroke="#F59E0B" strokeWidth={2} name="Compartilhado" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Gráfico de Barras - Comparativo Mensal */}
      <Card>
        <CardHeader>
          <CardTitle>Comparativo Mensal</CardTitle>
          <CardDescription>Gastos individuais vs compartilhados</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => `R$ ${value}`} />
              <Legend />
              <Bar dataKey="individual" fill="#10B981" name="Individual" />
              <Bar dataKey="couple" fill="#F59E0B" name="Compartilhado" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Gráfico de Pizza - Categorias */}
      {categoryData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Categoria</CardTitle>
            <CardDescription>Gastos totais do ano por categoria</CardDescription>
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

      {/* Tabela de Categorias */}
      <Card>
        <CardHeader>
          <CardTitle>Gastos por Categoria</CardTitle>
          <CardDescription>Resumo anual de gastos em cada categoria</CardDescription>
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
                    <p className="font-medium text-gray-900">{cat.name}</p>
                  </div>
                  <p className="font-semibold text-gray-900">R$ {cat.value.toFixed(2)}</p>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-500 py-8">Nenhum gasto no ano</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Resumo Mensal */}
      <Card>
        <CardHeader>
          <CardTitle>Resumo Mensal</CardTitle>
          <CardDescription>Gastos por mês em {year}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-semibold text-gray-900">Mês</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-900">Individual</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-900">Compartilhado</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-900">Total</th>
                </tr>
              </thead>
              <tbody>
                {monthlyData.map((row, idx) => (
                  <tr key={idx} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium text-gray-900">{row.month}</td>
                    <td className="py-3 px-4 text-right text-gray-700">R$ {row.individual.toFixed(2)}</td>
                    <td className="py-3 px-4 text-right text-gray-700">R$ {row.couple.toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-semibold text-gray-900">R$ {row.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
