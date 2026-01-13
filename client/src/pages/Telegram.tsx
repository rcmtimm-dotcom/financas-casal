import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { MessageSquare, Loader2, CheckCircle2, XCircle, Copy, AlertCircle, RefreshCw } from "lucide-react";

export default function TelegramPage() {
  const { data: linkCode, isLoading: isLoadingCode, refetch: refetchCode } = trpc.telegram.getLinkCode.useQuery();
  const { data: status, isLoading: isLoadingStatus, refetch: refetchStatus } = trpc.telegram.getStatus.useQuery();

  const unlinkMutation = trpc.telegram.unlink.useMutation({
    onSuccess: () => {
      toast.success("Telegram desvinculado com sucesso!");
      refetchStatus();
    },
    onError: (error) => {
      toast.error("Erro ao desvincular: " + error.message);
    },
  });

  const copyCode = () => {
    if (linkCode?.code) {
      navigator.clipboard.writeText(linkCode.code);
      toast.success("Código copiado!");
    }
  };

  if (isLoadingCode || isLoadingStatus) {
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-40" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-40" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Telegram</h1>
        <p className="text-muted-foreground">
          Conecte seu Telegram para registrar gastos por mensagem
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Connection Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              <CardTitle className="text-lg">Status da Conexão</CardTitle>
            </div>
            <CardDescription>
              {status?.isLinked
                ? "Seu Telegram está vinculado e pronto para usar"
                : "Vincule seu Telegram para começar a registrar gastos"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Status Badge */}
            <div className="flex items-center gap-2">
              {status?.isLinked ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span className="text-sm font-medium text-green-600">Vinculado</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-yellow-500" />
                  <span className="text-sm font-medium text-yellow-600">Aguardando vinculação</span>
                </>
              )}
            </div>

            {/* Link Code */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Seu Código de Vinculação:</p>
              <div className="flex gap-2 items-center p-3 rounded-lg bg-muted border">
                <code className="text-lg font-mono font-bold flex-1 tracking-widest">
                  {linkCode?.code || "------"}
                </code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={copyCode}
                  title="Copiar código"
                >
                  <Copy className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => refetchCode()}
                  title="Gerar novo código"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Connected Message */}
            {status?.isLinked && (
              <div className="p-4 rounded-lg bg-green-500/5 border border-green-500/20">
                <p className="text-sm text-green-700">
                  ✅ Seu Telegram está vinculado! Agora você pode enviar mensagens para o bot para registrar gastos.
                </p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-2">
              {status?.isLinked ? (
                <Button
                  onClick={() => unlinkMutation.mutate()}
                  disabled={unlinkMutation.isPending}
                  variant="destructive"
                  className="flex-1"
                >
                  {unlinkMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Desvinculando...
                    </>
                  ) : (
                    "Desvincular Telegram"
                  )}
                </Button>
              ) : (
                <Button
                  onClick={() => refetchStatus()}
                  variant="outline"
                  className="flex-1"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Verificar Vinculação
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Instructions Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Como Vincular</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="font-medium mb-2">Passo 1: Abra o Bot</p>
              <p className="text-muted-foreground">
                Procure por <strong>@FinancasCasalBot</strong> no Telegram ou clique no link do bot
              </p>
            </div>

            <div>
              <p className="font-medium mb-2">Passo 2: Inicie o Bot</p>
              <p className="text-muted-foreground">
                Envie <code className="bg-muted px-1 rounded">/start</code> para iniciar o bot
              </p>
            </div>

            <div>
              <p className="font-medium mb-2">Passo 3: Vincule sua Conta</p>
              <p className="text-muted-foreground">
                Envie o comando com seu código:
              </p>
              <div className="mt-2 p-2 rounded bg-muted text-xs font-mono">
                /vincular {linkCode?.code || "CODIGO"}
              </div>
            </div>

            <div>
              <p className="font-medium mb-2">Registrar um gasto:</p>
              <p className="text-muted-foreground">
                Após vincular, envie mensagens no formato:
              </p>
              <div className="mt-2 p-2 rounded bg-muted text-xs font-mono space-y-1">
                <div>Almoço 45.50</div>
                <div>Uber 23.90</div>
                <div>Supermercado 150</div>
              </div>
            </div>

            <div>
              <p className="font-medium mb-2">Comandos disponíveis:</p>
              <ul className="text-muted-foreground space-y-1 text-xs">
                <li>• <code className="bg-muted px-1 rounded">/start</code> - Iniciar o bot</li>
                <li>• <code className="bg-muted px-1 rounded">/vincular CODIGO</code> - Vincular conta</li>
                <li>• <code className="bg-muted px-1 rounded">/gastos</code> - Ver últimos gastos</li>
                <li>• <code className="bg-muted px-1 rounded">/ajuda</code> - Ver ajuda</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Info Card */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6 flex gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-blue-900">Dica</p>
            <p className="text-sm text-blue-700 mt-1">
              Os gastos registrados pelo Telegram são categorizados automaticamente por IA! Seja descritivo para melhor categorização.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
