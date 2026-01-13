import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Download, Filter } from "lucide-react";
import { toast } from "sonner";

export default function Reports() {
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(1);
    return date.toISOString().split("T")[0];
  });

  const [endDate, setEndDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() + 1);
    date.setDate(0);
    return date.toISOString().split("T")[0];
  });

  const { data: expenses = [], isLoading } = trpc.expenses.list.useQuery({
    limit: 1000,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
  });

  const { data: categories = [] } = trpc.categories.list.useQuery();

  // Calcular totais
  const totals = useMemo(() => {
    const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const individual = expenses
      .filter((exp) => exp.expenseType === "individual")
      .reduce((sum, exp) => sum + exp.amount, 0);
    const couple = expenses
      .filter((exp) => exp.expenseType === "couple")
      .reduce((sum, exp) => sum + exp.amount, 0);

    return { total, individual, couple };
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

  // Dados por dia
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

  const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316"];

  const handleExportPDF = () => {
    try {
      // Criar conteúdo HTML para PDF
      const html = `
        <html>
          <head>
            <meta charset="UTF-8">
            <title>Relatório de Gastos</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              h1 { color: #333; }
              h2 { color: #666; margin-top: 20px; border-bottom: 2px solid #3B82F6; padding-bottom: 10px; }
              table { width: 100%; border-collapse: collapse; margin-top: 10px; }
              th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
              th { background-color: #3B82F6; color: white; }
              tr:nth-child(even) { background-color: #f9fafb; }
              .summary { display: flex; gap: 20px; margin: 20px 0; }
              .card { border: 1px solid #ddd; padding: 15px; border-radius: 8px; flex: 1; }
              .card-title { font-size: 12px; color: #666; }
              .card-value { font-size: 24px; font-weight: bold; color: #3B82F6; }
              .category-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
            </style>
          </head>
          <body>
            <h1>Relatório de Gastos</h1>
            <p>Período: ${startDate} a ${endDate}</p>
            
            <div class="summary">
              <div class="card">
                <div class="card-title">Gasto Total</div>
                <div class="card-value">R$ ${(totals.total / 100).toFixed(2)}</div>
              </div>
              <div class="card">
                <div class="card-title">Gasto Individual</div>
                <div class="card-value">R$ ${(totals.individual / 100).toFixed(2)}</div>
              </div>
              <div class="card">
                <div class="card-title">Gasto Compartilhado</div>
                <div class="card-value">R$ ${(totals.couple / 100).toFixed(2)}</div>
              </div>
            </div>

            <h2>Gastos por Categoria</h2>
            ${categoryData.map((cat) => `<div class="category-row"><strong>${cat.name}</strong> <span>R$ ${cat.value.toFixed(2)} (${cat.count} item${cat.count > 1 ? "s" : ""})</span></div>`).join("")}

            <h2>Detalhes de Gastos</h2>
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                </tr>
              </thead>
              <tbody>
                ${expenses
                  .map((exp) => {
                    const cat = categories.find((c) => c.id === exp.categoryId);
                    return `
                  <tr>
                    <td>${new Date(exp.date).toLocaleDateString("pt-BR")}</td>
                    <td>${exp.description}</td>
                    <td>${cat?.name || "Sem categoria"}</td>
                    <td>${exp.expenseType === "couple" ? "Compartilhado" : "Individual"}</td>
                    <td>R$ ${(exp.amount / 100).toFixed(2)}</td>
                  </tr>
                `;
                  })
                  .join("")}
              </tbody>
            </table>
          </body>
        </html>
      `;

      // Criar blob e download
      const blob = new Blob([html], { type: "text/html" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `relatorio-gastos-${startDate}-${endDate}.html`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success("Relatório exportado com sucesso!");
    } catch (error) {
      toast.error("Erro ao exportar relatório");
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Carregando relatório...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Relatório de Gastos</h1>
        <p className="text-gray-600 mt-1">Análise detalhada de seus gastos</p>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Data Inicial</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">Data Final</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={handleExportPDF} className="w-full gap-2">
                <Download className="w-4 h-4" />
                Exportar HTML
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cards de Resumo */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">Gasto Total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">R$ {(totals.total / 100).toFixed(2)}</p>
            <p className="text-xs text-gray-500 mt-1">{expenses.length} transações</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">Gasto Individual</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-blue-600">R$ {(totals.individual / 100).toFixed(2)}</p>
            <p className="text-xs text-gray-500 mt-1">Seus gastos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-600">Gasto Compartilhado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600">R$ {(totals.couple / 100).toFixed(2)}</p>
            <p className="text-xs text-gray-500 mt-1">Do casal</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid md:grid-cols-2 gap-6">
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
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip formatter={(value) => `R$ ${value}`} />
                  <Bar dataKey="total" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Tabela de Gastos por Categoria */}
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
                  expenses.map((exp) => {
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
