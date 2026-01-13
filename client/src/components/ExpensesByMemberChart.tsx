import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from "recharts";
import { Expense } from "@shared/types";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

interface ExpensesByMemberChartProps {
  expenses: Expense[];
  startDate: Date;
  endDate: Date;
}

export function ExpensesByMemberChart({ expenses, startDate, endDate }: ExpensesByMemberChartProps) {
  const { user } = useAuth();
  const { data: settings } = trpc.couple.getSettings.useQuery();

  // Separar despesas por tipo (individual vs casal)
  const individualExpenses = expenses.filter(e => e.expenseType === "individual");
  const coupleExpenses = expenses.filter(e => e.expenseType === "couple");

  // Calcular totais
  const totalIndividual = individualExpenses.reduce((sum, e) => sum + e.amount / 100, 0);
  const totalCouple = coupleExpenses.reduce((sum, e) => sum + e.amount / 100, 0);
  const totalSpent = totalIndividual + totalCouple;

  // Preparar dados para o gráfico
  const chartData = [
    {
      name: "Gastos Individuais",
      value: totalIndividual,
      count: individualExpenses.length,
    },
    {
      name: "Gastos Compartilhados",
      value: totalCouple,
      count: coupleExpenses.length,
    },
  ];

  const COLORS = ["#3B82F6", "#10B981"];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Despesas por Tipo</CardTitle>
        <CardDescription>Comparação entre gastos individuais e compartilhados</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-3 gap-6">
          {/* Gráfico de Barras */}
          <div className="md:col-span-2">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip 
                  formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`}
                  contentStyle={{ backgroundColor: "#f9fafb", border: "1px solid #e5e7eb" }}
                />
                <Bar dataKey="value" fill="#3B82F6" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Resumo de Gastos */}
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold text-gray-600">Total Geral</p>
              <p className="text-2xl font-bold text-gray-900">R$ {totalSpent.toFixed(2)}</p>
            </div>

            <div className="space-y-3">
              {/* Gastos Individuais */}
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <p className="text-sm font-medium text-gray-900">Individuais</p>
                </div>
                <p className="text-lg font-bold text-blue-600">R$ {totalIndividual.toFixed(2)}</p>
                <p className="text-xs text-gray-600">{individualExpenses.length} transação(ões)</p>
                {totalSpent > 0 && (
                  <p className="text-xs text-gray-600 mt-1">
                    {((totalIndividual / totalSpent) * 100).toFixed(1)}% do total
                  </p>
                )}
              </div>

              {/* Gastos Compartilhados */}
              <div className="p-3 rounded-lg bg-green-50 border border-green-200">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <p className="text-sm font-medium text-gray-900">Compartilhados</p>
                </div>
                <p className="text-lg font-bold text-green-600">R$ {totalCouple.toFixed(2)}</p>
                <p className="text-xs text-gray-600">{coupleExpenses.length} transação(ões)</p>
                {totalSpent > 0 && (
                  <p className="text-xs text-gray-600 mt-1">
                    {((totalCouple / totalSpent) * 100).toFixed(1)}% do total
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
