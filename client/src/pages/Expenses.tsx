import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, Edit2, Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Expenses() {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [expenseType, setExpenseType] = useState<"individual" | "couple">("individual");
  const [responsiblePerson, setResponsiblePerson] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: settings } = trpc.couple.getSettings.useQuery();
  const { data: categories, isLoading: categoriesLoading } = trpc.categories.list.useQuery();
  const { data: expenses, isLoading: expensesLoading, refetch } = trpc.expenses.list.useQuery({
    limit: 100,
  });

  const createMutation = trpc.expenses.create.useMutation({
    onSuccess: () => {
      toast.success("Gasto registrado com sucesso!");
      setDescription("");
      setAmount("");
      setCategoryId("");
      setExpenseType("individual");
      refetch();
    },
    onError: (error) => {
      toast.error("Erro ao registrar gasto: " + error.message);
    },
  });

  const deleteMutation = trpc.expenses.delete.useMutation({
    onSuccess: () => {
      toast.success("Gasto removido com sucesso!");
      refetch();
    },
    onError: (error) => {
      toast.error("Erro ao remover gasto: " + error.message);
    },
  });

  useEffect(() => {
    if (settings && !responsiblePerson) {
      setResponsiblePerson(settings.user1Name || "Você");
    }
  }, [settings, responsiblePerson]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!description.trim() || !amount) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    setIsSubmitting(true);
    try {
      await createMutation.mutateAsync({
        description,
        amount: parseFloat(amount),
        categoryId: categoryId ? parseInt(categoryId) : undefined,
        expenseType,
        date: new Date(),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (expensesLoading || categoriesLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Gastos</h1>
        <p className="text-gray-600 mt-1">Registre e gerencie seus gastos</p>
      </div>

      {/* Form Card */}
      <Card>
        <CardHeader>
          <CardTitle>Novo Gasto</CardTitle>
          <CardDescription>Registre um novo gasto para você ou para o casal</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="description">Descrição *</Label>
                <Input
                  id="description"
                  placeholder="Ex: Almoço, Supermercado, Combustível..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Valor (R$) *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <Select value={categoryId} onValueChange={setCategoryId} disabled={isSubmitting}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Selecionar categoria..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Tipo</Label>
                <Select value={expenseType} onValueChange={(v) => setExpenseType(v as any)} disabled={isSubmitting}>
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="individual">Individual</SelectItem>
                    <SelectItem value="couple">Compartilhado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="responsible">Responsável</Label>
                <Select value={responsiblePerson} onValueChange={(v) => setResponsiblePerson(v)} disabled={isSubmitting}>
                  <SelectTrigger id="responsible">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={settings?.user1Name || "Pessoa 1"}>{settings?.user1Name || "Pessoa 1"}</SelectItem>
                    <SelectItem value={settings?.user2Name || "Pessoa 2"}>{settings?.user2Name || "Pessoa 2"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full gap-2">
              <Plus className="w-4 h-4" />
              {isSubmitting ? "Registrando..." : "Registrar Gasto"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Expenses List */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Gastos</CardTitle>
          <CardDescription>Todos os seus gastos registrados</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {expenses && expenses.length > 0 ? (
              expenses.map((expense) => (
                <div
                  key={expense.id}
                  className="flex items-center justify-between p-4 rounded-lg border hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{expense.description}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(expense.date).toLocaleDateString("pt-BR")} •{" "}
                      {categories?.find((c) => c.id === expense.categoryId)?.name || "Sem categoria"} •{" "}
                      <span className={`font-medium ${expense.expenseType === "couple" ? "text-blue-600" : "text-gray-600"}`}>
                        {expense.expenseType === "couple" ? "Compartilhado" : "Individual"}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">R$ {(expense.amount / 100).toFixed(2)}</p>
                      <p className="text-xs text-gray-500">{expense.source === "whatsapp" ? "WhatsApp" : "Web"}</p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toast.info("Edição em desenvolvimento")}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteMutation.mutate({ id: expense.id })}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-500 py-8">Nenhum gasto registrado ainda</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
