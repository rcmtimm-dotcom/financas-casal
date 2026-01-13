import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Settings as SettingsIcon, Bell, Wallet, UserPlus, UserCheck, Copy, Check } from "lucide-react";

export default function Settings() {
  const [coupleName, setCoupleName] = useState("");
  const [user1Name, setUser1Name] = useState("");
  const [user2Name, setUser2Name] = useState("");
  const [monthlyBudget, setMonthlyBudget] = useState("");
  const [alertThreshold, setAlertThreshold] = useState(80);
  const [notifyOnLimit, setNotifyOnLimit] = useState(true);
  const [dailySummary, setDailySummary] = useState(false);
  const [weeklySummary, setWeeklySummary] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);
  const [copied, setCopied] = useState(false);

  const utils = trpc.useUtils();
  const { data: settings, isLoading } = trpc.couple.getSettings.useQuery();
  const { data: partner } = trpc.couple.getPartner.useQuery();

  const updateMutation = trpc.couple.updateSettings.useMutation({
    onSuccess: () => {
      toast.success("Configurações salvas com sucesso!");
      setIsSaving(false);
      utils.couple.getSettings.invalidate();
    },
    onError: (error) => {
      toast.error("Erro ao salvar: " + error.message);
      setIsSaving(false);
    },
  });

  const inviteMutation = trpc.couple.createInvite.useMutation({
    onSuccess: (data) => {
      if (data) {
        setInviteCode(data.code);
        toast.success("Convite gerado com sucesso!");
      }
      setIsInviting(false);
    },
    onError: (error) => {
      toast.error("Erro ao convidar: " + error.message);
      setIsInviting(false);
    },
  });

  const acceptMutation = trpc.couple.acceptInvite.useMutation({
    onSuccess: () => {
      toast.success("Convite aceito com sucesso!");
      utils.couple.getPartner.invalidate();
      utils.couple.getSettings.invalidate();
      setIsAccepting(false);
    },
    onError: (error) => {
      toast.error("Erro ao aceitar convite: " + error.message);
      setIsAccepting(false);
    },
  });

  useEffect(() => {
    if (settings) {
      setCoupleName(settings.coupleName || "");
      setUser1Name(settings.user1Name || "");
      setUser2Name(settings.user2Name || "");
      setMonthlyBudget(settings.monthlyBudget || "");
      setAlertThreshold(settings.alertThreshold || 80);
      setNotifyOnLimit(settings.notifyOnLimit ?? true);
      setDailySummary(settings.dailySummary ?? false);
      setWeeklySummary(settings.weeklySummary ?? true);
    }
  }, [settings]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateMutation.mutateAsync({
        coupleName,
        user1Name,
        user2Name,
        monthlyBudget,
        alertThreshold,
        notifyOnLimit,
        dailySummary,
        weeklySummary,
      });
    } catch (error) {
      console.error(error);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail) return;
    setIsInviting(true);
    inviteMutation.mutate({ email: inviteEmail });
  };

  const handleAccept = async () => {
    const code = prompt("Digite o código do convite:");
    if (!code) return;
    setIsAccepting(true);
    acceptMutation.mutate({ code });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Código copiado!");
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Configurações</h1>
        <p className="text-gray-600 mt-1">Gerencie as configurações do seu casal</p>
      </div>

      {/* Couple Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" />
            <CardTitle>Gerenciar Casal</CardTitle>
          </div>
          <CardDescription>Compartilhe o acesso com seu parceiro(a)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {partner ? (
            <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-100 rounded-lg">
              <div className="bg-green-100 p-2 rounded-full">
                <UserCheck className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-green-900">Conectado com {partner.name || partner.email}</p>
                <p className="text-sm text-green-700">Vocês agora compartilham a mesma planilha de gastos.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="inviteEmail">Convidar por E-mail</Label>
                <div className="flex gap-2">
                  <Input
                    id="inviteEmail"
                    type="email"
                    placeholder="email@exemplo.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    disabled={isInviting}
                  />
                  <Button onClick={handleInvite} disabled={isInviting || !inviteEmail}>
                    {isInviting ? "Gerando..." : "Gerar Convite"}
                  </Button>
                </div>
              </div>

              {inviteCode && (
                <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg space-y-2">
                  <p className="text-sm font-medium text-blue-900">Código de Convite Gerado:</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-white p-2 rounded border font-mono text-lg text-center">
                      {inviteCode}
                    </code>
                    <Button size="icon" variant="outline" onClick={() => copyToClipboard(inviteCode)}>
                      {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                  <p className="text-xs text-blue-700">
                    Envie este código para seu parceiro(a). Ele(a) deve inseri-lo na seção "Aceitar Convite".
                  </p>
                </div>
              )}

              <div className="pt-2">
                <Button variant="outline" className="w-full" onClick={handleAccept} disabled={isAccepting}>
                  {isAccepting ? "Processando..." : "Já tenho um código de convite"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* General Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-primary" />
            <CardTitle>Informações Gerais</CardTitle>
          </div>
          <CardDescription>Dados básicos do seu casal</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="coupleName">Nome do Casal</Label>
            <Input
              id="coupleName"
              placeholder="Ex: João e Maria"
              value={coupleName}
              onChange={(e) => setCoupleName(e.target.value)}
              disabled={isSaving}
            />
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="user1Name">Nome Pessoa 1</Label>
              <Input
                id="user1Name"
                placeholder="Ex: Roberto"
                value={user1Name}
                onChange={(e) => setUser1Name(e.target.value)}
                disabled={isSaving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="user2Name">Nome Pessoa 2</Label>
              <Input
                id="user2Name"
                placeholder="Ex: Alice"
                value={user2Name}
                onChange={(e) => setUser2Name(e.target.value)}
                disabled={isSaving}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Budget Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-primary" />
            <CardTitle>Orçamento Mensal</CardTitle>
          </div>
          <CardDescription>Configure seu limite de gastos</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="budget">Orçamento Mensal (R$)</Label>
            <Input
              id="budget"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
              disabled={isSaving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="threshold">Limiar de Alerta (%)</Label>
            <div className="flex items-center gap-4">
              <Input
                id="threshold"
                type="range"
                min="0"
                max="100"
                step="5"
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(parseInt(e.target.value))}
                disabled={isSaving}
                className="flex-1"
              />
              <span className="text-sm font-semibold text-gray-900 w-12">{alertThreshold}%</span>
            </div>
            <p className="text-xs text-gray-500">
              Você será alertado quando atingir {alertThreshold}% do seu orçamento
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            <CardTitle>Notificações</CardTitle>
          </div>
          <CardDescription>Configure como você quer ser notificado</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg border">
            <div>
              <p className="font-medium text-gray-900">Alertas de Limite</p>
              <p className="text-sm text-gray-500">Notificar quando atingir o limite de orçamento</p>
            </div>
            <Switch
              checked={notifyOnLimit}
              onCheckedChange={setNotifyOnLimit}
              disabled={isSaving}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg border">
            <div>
              <p className="font-medium text-gray-900">Resumo Diário</p>
              <p className="text-sm text-gray-500">Receber resumo dos gastos do dia</p>
            </div>
            <Switch
              checked={dailySummary}
              onCheckedChange={setDailySummary}
              disabled={isSaving}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg border">
            <div>
              <p className="font-medium text-gray-900">Resumo Semanal</p>
              <p className="text-sm text-gray-500">Receber resumo dos gastos da semana</p>
            </div>
            <Switch
              checked={weeklySummary}
              onCheckedChange={setWeeklySummary}
              disabled={isSaving}
            />
          </div>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6 flex gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-blue-900">Dica</p>
            <p className="text-sm text-blue-700 mt-1">
              Conecte seu WhatsApp na seção de integração para registrar gastos por mensagem de forma rápida e fácil.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <Button
        onClick={handleSave}
        disabled={isSaving}
        className="w-full"
        size="lg"
      >
        {isSaving ? "Salvando..." : "Salvar Configurações"}
      </Button>
    </div>
  );
}
