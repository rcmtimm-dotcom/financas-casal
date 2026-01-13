import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { Expense, Category } from "@shared/types";

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316"];

interface ExpensesByCategoryChartProps {
  expenses: Expense[];
  categories: Category[];
}

export function ExpensesByCategoryChart({ expenses, categories }: ExpensesByCategoryChartProps) {
  // Agrupar despesas por categoria
  const categoryData = expenses.reduce((acc: any[], expense) => {
    const categoryName = categories.find(c => c.id === expense.categoryId)?.name || "Sem categoria";
    const existing = acc.find(d => d.name === categoryName);
    if (existing) {
      existing.value += expense.amount / 100;
      existing.count += 1;
    } else {
      acc.push({ 
        name: categoryName, 
        value: expense.amount / 100,
        count: 1
      });
    }
    return acc;
  }, []);

  // Ordenar por valor decrescente
  categoryData.sort((a, b) => b.value - a.value);

  const totalSpent = categoryData.reduce((sum, cat) => sum + cat.value, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Despesas por Categoria</CardTitle>
        <CardDescription>Distribuição de gastos por categoria</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-3 gap-6">
          {/* Gráfico de Pizza */}
          <div className="md:col-span-2">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`}
                  contentStyle={{ backgroundColor: "#f9fafb", border: "1px solid #e5e7eb" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Lista de Categorias */}
          <div className="space-y-3">
            <div className="text-sm font-semibold text-gray-900">Total: R$ {totalSpent.toFixed(2)}</div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {categoryData.map((category, index) => (
                <div key={category.name} className="flex items-center justify-between p-2 rounded bg-gray-50">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{category.name}</p>
                      <p className="text-xs text-gray-500">{category.count} transação(ões)</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">R$ {category.value.toFixed(2)}</p>
                    <p className="text-xs text-gray-500">{((category.value / totalSpent) * 100).toFixed(1)}%</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
