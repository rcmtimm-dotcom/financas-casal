import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const DEFAULT_ICONS = ["tag", "shopping-cart", "utensils", "car", "home", "heart", "book", "music", "film", "gamepad2"];

export default function Categories() {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#3B82F6");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: categories, isLoading, refetch } = trpc.categories.list.useQuery();

  const createMutation = trpc.categories.create.useMutation({
    onSuccess: () => {
      toast.success("Categoria criada com sucesso!");
      setName("");
      setColor("#3B82F6");
      refetch();
    },
    onError: (error) => {
      toast.error("Erro ao criar categoria: " + error.message);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Digite o nome da categoria");
      return;
    }

    setIsSubmitting(true);
    try {
      await createMutation.mutateAsync({
        name,
        color,
        icon: "tag",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const userCategories = categories?.filter((c) => c.userId);
  const defaultCategories = categories?.filter((c) => !c.userId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Categorias</h1>
        <p className="text-gray-600 mt-1">Gerencie suas categorias de gastos</p>
      </div>

      {/* Form Card */}
      <Card>
        <CardHeader>
          <CardTitle>Nova Categoria</CardTitle>
          <CardDescription>Crie uma categoria personalizada para seus gastos</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome da Categoria *</Label>
                <Input
                  id="name"
                  placeholder="Ex: Lazer, Saúde, Educação..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="color">Cor</Label>
                <div className="flex gap-2">
                  <Input
                    id="color"
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    disabled={isSubmitting}
                    className="w-12 h-10 p-1"
                  />
                  <Input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="#000000"
                  />
                </div>
              </div>

              <div className="flex items-end">
                <Button type="submit" disabled={isSubmitting} className="w-full gap-2">
                  <Plus className="w-4 h-4" />
                  {isSubmitting ? "Criando..." : "Criar Categoria"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* User Categories */}
      {userCategories && userCategories.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Suas Categorias</CardTitle>
            <CardDescription>Categorias personalizadas que você criou</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              {userCategories.map((category) => (
                <div
                  key={category.id}
                  className="p-4 rounded-lg border-2 hover:shadow-md transition-shadow"
                  style={{ borderColor: category.color || "#E5E7EB" }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: category.color || "#E5E7EB" }}
                    >
                      <span className="text-white text-sm font-bold">{category.name.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{category.name}</p>
                      <p className="text-xs text-gray-500">Personalizada</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Default Categories */}
      {defaultCategories && defaultCategories.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Categorias Padrão</CardTitle>
            <CardDescription>Categorias disponíveis para todos os usuários</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              {defaultCategories.map((category) => (
                <div
                  key={category.id}
                  className="p-4 rounded-lg border-2 hover:shadow-md transition-shadow opacity-75"
                  style={{ borderColor: category.color || "#E5E7EB" }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: category.color || "#E5E7EB" }}
                    >
                      <span className="text-white text-sm font-bold">{category.name.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{category.name}</p>
                      <p className="text-xs text-gray-500">Padrão</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
