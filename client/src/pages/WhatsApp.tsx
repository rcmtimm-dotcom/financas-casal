import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { MessageSquare, Loader2, CheckCircle2, XCircle, Copy } from "lucide-react";
// @ts-ignore
import QRCode from "qrcode";
import { useEffect as useEffectHook } from "react";

export default function WhatsAppPage() {
  const [qrCodeImage, setQrCodeImage] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [linkCode, setLinkCode] = useState<string>("");

  const { data: status, isLoading, refetch } = trpc.whatsapp.getStatus.useQuery(undefined, {
    refetchInterval: 3000,
  });

  const { data: linkCodeData } = trpc.couple.getLinkCode.useQuery();

  const connectMutation = trpc.whatsapp.connect.useMutation({
    onSuccess: () => {
      toast.success("Conectando ao WhatsApp...");
      setIsConnecting(true);
      setTimeout(() => refetch(), 1000);
    },
    onError: (error) => {
      toast.error("Erro ao conectar: " + error.message);
      setIsConnecting(false);
    },
  });

  const disconnectMutation = trpc.whatsapp.disconnect.useMutation({
    onSuccess: () => {
      toast.success("Desconectado do WhatsApp");
      setQrCodeImage(null);
      setIsConnecting(false);
      refetch();
    },
    onError: (error) => {
      toast.error("Erro ao desconectar: " + error.message);
    },
  });

  useEffectHook(() => {
    if (linkCodeData?.code) {
      setLinkCode(linkCodeData.code);
    }
  }, [linkCodeData]);

  useEffectHook(() => {
    if (status?.qrCode) {
      QRCode.toDataURL(status.qrCode, {
        errorCorrectionLevel: "H",
        type: "image/png",
        quality: 0.95,
        margin: 1,
        width: 300,
      })
        .then(setQrCodeImage)
        .catch((error: any) => {
          console.error("Erro ao gerar QR Code:", error);
          toast.error("Erro ao gerar QR Code");
        });
    } else {
      setQrCodeImage(null);
    }
  }, [status?.qrCode]);

  useEffectHook(() => {
    if (status?.isConnected) {
      setIsConnecting(false);
    }
  }, [status?.isConnected]);

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-2xl">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-40" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">WhatsApp</h1>
        <p className="text-muted-foreground">
          Conecte seu WhatsApp para registrar gastos por mensagem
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
              {status?.isConnected
                ? "Seu WhatsApp está conectado e pronto para usar"
                : "Escaneie o QR Code com seu WhatsApp para conectar"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Status Badge */}
            <div className="flex items-center gap-2">
              {status?.isConnected ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span className="text-sm font-medium text-green-600">Conectado</span>
                </>
              ) : status?.status === "connecting" || isConnecting ? (
                <>
                  <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                  <span className="text-sm font-medium text-blue-600">Conectando...</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-red-500" />
                  <span className="text-sm font-medium text-red-600">Desconectado</span>
                </>
              )}
            </div>

            {/* QR Code */}
            {qrCodeImage && !status?.isConnected && (
              <div className="flex flex-col items-center gap-4 p-4 rounded-lg bg-muted/50 border">
                <p className="text-sm text-muted-foreground">Escaneie este código com seu WhatsApp</p>
                <img
                  src={qrCodeImage}
                  alt="QR Code do WhatsApp"
                  className="w-64 h-64 border-2 border-primary rounded-lg"
                />
                <p className="text-xs text-muted-foreground text-center">
                  O código expira em 1 minuto. Se expirar, clique em "Conectar" novamente.
                </p>
              </div>
            )}

            {/* Connected Message */}
            {status?.isConnected && (
              <div className="p-4 rounded-lg bg-green-500/5 border border-green-500/20">
                <p className="text-sm text-green-700">
                  ✅ Seu WhatsApp está conectado! Agora você pode enviar mensagens para registrar gastos.
                </p>
              </div>
            )}

            {/* Instructions */}
            {!status?.isConnected && (
              <div className="p-3 rounded-lg bg-muted/50 border text-sm space-y-2">
                <p className="font-medium">Como conectar:</p>
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground text-xs">
                  <li>Clique no botão "Conectar" abaixo</li>
                  <li>Abra o WhatsApp no seu celular</li>
                  <li>Vá em Configurações {'>'} Dispositivos Conectados {'>'} Conectar um dispositivo</li>
                  <li>Aponte a câmera para o QR Code exibido aqui</li>
                  <li>Aguarde a conexão ser estabelecida</li>
                </ol>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-2">
              {!status?.isConnected ? (
                <Button
                  onClick={() => connectMutation.mutate()}
                  disabled={connectMutation.isPending || isConnecting}
                  className="flex-1"
                >
                  {connectMutation.isPending || isConnecting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Conectando...
                    </>
                  ) : (
                    "Conectar WhatsApp"
                  )}
                </Button>
              ) : (
                <Button
                  onClick={() => disconnectMutation.mutate()}
                  disabled={disconnectMutation.isPending}
                  variant="destructive"
                  className="flex-1"
                >
                  {disconnectMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Desconectando...
                    </>
                  ) : (
                    "Desconectar"
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Instructions Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Como Usar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="font-medium mb-2">Seu Código de Vinculação:</p>
              <div className="flex gap-2 items-center p-2 rounded bg-muted">
                <code className="text-xs font-mono flex-1 break-all">{linkCode}</code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(linkCode);
                    toast.success("Código copiado!");
                  }}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div>
              <p className="font-medium mb-2">Registrar um gasto:</p>
              <p className="text-muted-foreground">
                Envie uma mensagem com a descrição do gasto seguida do valor:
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
                <li>• <code className="bg-muted px-1 rounded">oi</code> ou <code className="bg-muted px-1 rounded">olá</code> - Iniciar o bot</li>
                <li>• <code className="bg-muted px-1 rounded">vincular CODIGO</code> - Vincular sua conta</li>
                <li>• <code className="bg-muted px-1 rounded">ajuda</code> - Ver ajuda</li>
              </ul>
            </div>

            <div>
              <p className="font-medium mb-2">Observações:</p>
              <ul className="text-muted-foreground space-y-1 text-xs">
                <li>• Se o servidor ficar inativo, pode precisar reconectar</li>
                <li>• Os gastos são categorizados automaticamente por IA</li>
                <li>• Você precisa estar vinculado ao site para registrar gastos</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
