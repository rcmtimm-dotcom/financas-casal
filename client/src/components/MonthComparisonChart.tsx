import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from "recharts";
import { TrendingUp, TrendingDown } from "lucide-react";

interface MonthComparisonChartProps {
  currentMonth: {
    name: string;
    individual: number;
    couple: number;
    total: number;
  };
  previousMonth: {
    name: string;
    individual: number;
    couple: number;
    total: number;
  };
}

export function MonthComparisonChart({ currentMonth, previousMonth }: MonthComparisonChartProps) {
  // Preparar dados para o gráfico
  const chartData = [
    {
      name: "Individuais",
      "Mês Anterior": previousMonth.individual,
      "Mês Atual": currentMonth.individual,
    },
    {
      name: "Compartilhados",
      "Mês Anterior": previousMonth.couple,
      "Mês Atual": currentMonth.couple,
    },
    {
      name: "Total",
      "Mês Anterior": previousMonth.total,
      "Mês Atual": currentMonth.total,
    },
  ];

  // Calcular variações
  const calculateVariation = (current: number, previous: number) => {
    if (previous === 0) return 0;
    return ((current - previous) / previous) * 100;
  };

  const individualVariation = calculateVariation(currentMonth.individual, previousMonth.individual);
  const coupleVariation = calculateVariation(currentMonth.couple, previousMonth.couple);
  const totalVariation = calculateVariation(currentMonth.total, previousMonth.total);

  const formatVariation = (value: number) => {
    const sign = value > 0 ? "+" : "";
    return `${sign}${value.toFixed(1)}%`;
  };

  const getVariationColor = (value: number) => {
    if (value > 0) return "text-red-600"; // Aumento = ruim
    if (value < 0) return "text-green-600"; // Redução = bom
    return "text-gray-600"; // Sem variação
  };

  const getVariationBgColor = (value: number) => {
    if (value > 0) return "bg-red-50"; // Aumento = ruim
    if (value < 0) return "bg-green-50"; // Redução = bom
    return "bg-gray-50"; // Sem variação
  };

  return (
    <div className="space-y-6">
      {/* Gráfico de Comparação */}
      <Card>
        <CardHeader>
          <CardTitle>Comparação de Gastos</CardTitle>
          <CardDescription>
            {previousMonth.name} vs {currentMonth.name}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip
                formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`}
                contentStyle={{ backgroundColor: "#f9fafb", border: "1px solid #e5e7eb" }}
              />
              <Legend />
              <Bar dataKey="Mês Anterior" fill="#9CA3AF" radius={[8, 8, 0, 0]} />
              <Bar dataKey="Mês Atual" fill="#3B82F6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Cards de Variação */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* Variação Individual */}
        <Card className={getVariationBgColor(individualVariation)}>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Gastos Individuais</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  R$ {currentMonth.individual.toFixed(2)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Anterior: R$ {previousMonth.individual.toFixed(2)}
                </p>
              </div>
              <div className={`flex items-center gap-1 ${getVariationColor(individualVariation)}`}>
                {individualVariation > 0 ? (
                  <TrendingUp className="w-5 h-5" />
                ) : (
                  <TrendingDown className="w-5 h-5" />
                )}
                <span className="font-semibold">{formatVariation(individualVariation)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Variação Compartilhada */}
        <Card className={getVariationBgColor(coupleVariation)}>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Gastos Compartilhados</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  R$ {currentMonth.couple.toFixed(2)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Anterior: R$ {previousMonth.couple.toFixed(2)}
                </p>
              </div>
              <div className={`flex items-center gap-1 ${getVariationColor(coupleVariation)}`}>
                {coupleVariation > 0 ? (
                  <TrendingUp className="w-5 h-5" />
                ) : (
                  <TrendingDown className="w-5 h-5" />
                )}
                <span className="font-semibold">{formatVariation(coupleVariation)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Variação Total */}
        <Card className={getVariationBgColor(totalVariation)}>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Gasto Total</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  R$ {currentMonth.total.toFixed(2)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Anterior: R$ {previousMonth.total.toFixed(2)}
                </p>
              </div>
              <div className={`flex items-center gap-1 ${getVariationColor(totalVariation)}`}>
                {totalVariation > 0 ? (
                  <TrendingUp className="w-5 h-5" />
                ) : (
                  <TrendingDown className="w-5 h-5" />
                )}
                <span className="font-semibold">{formatVariation(totalVariation)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Resumo de Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Insights da Comparação</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {totalVariation > 0 ? (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200">
              <p className="text-sm font-medium text-red-900">
                ⚠️ Aumento de gastos detectado
              </p>
              <p className="text-xs text-red-700 mt-1">
                Você gastou {Math.abs(totalVariation).toFixed(1)}% a mais neste mês em comparação ao mês anterior.
              </p>
            </div>
          ) : totalVariation < 0 ? (
            <div className="p-3 rounded-lg bg-green-50 border border-green-200">
              <p className="text-sm font-medium text-green-900">
                ✅ Redução de gastos
              </p>
              <p className="text-xs text-green-700 mt-1">
                Você gastou {Math.abs(totalVariation).toFixed(1)}% a menos neste mês em comparação ao mês anterior.
              </p>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
              <p className="text-sm font-medium text-gray-900">
                → Gastos estáveis
              </p>
              <p className="text-xs text-gray-700 mt-1">
                Seus gastos totais permaneceram iguais em relação ao mês anterior.
              </p>
            </div>
          )}

          {individualVariation !== 0 && (
            <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
              <p className="text-sm font-medium text-blue-900">
                Gastos Individuais: {individualVariation > 0 ? "↑" : "↓"} {Math.abs(individualVariation).toFixed(1)}%
              </p>
              <p className="text-xs text-blue-700 mt-1">
                {individualVariation > 0
                  ? "Seus gastos pessoais aumentaram neste mês."
                  : "Seus gastos pessoais diminuíram neste mês."}
              </p>
            </div>
          )}

          {coupleVariation !== 0 && (
            <div className="p-3 rounded-lg bg-purple-50 border border-purple-200">
              <p className="text-sm font-medium text-purple-900">
                Gastos Compartilhados: {coupleVariation > 0 ? "↑" : "↓"} {Math.abs(coupleVariation).toFixed(1)}%
              </p>
              <p className="text-xs text-purple-700 mt-1">
                {coupleVariation > 0
                  ? "Os gastos compartilhados do casal aumentaram neste mês."
                  : "Os gastos compartilhados do casal diminuíram neste mês."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
