import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { useLocation } from "wouter";

export default function Chat() {
  const [, setLocation] = useLocation();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Chat</h1>
        <p className="text-gray-600 mt-1">Converse com seu assistente de finanças</p>
      </div>

      {/* Coming Soon Card */}
      <Card className="border-2 border-dashed">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <MessageCircle className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <CardTitle>Chat com IA</CardTitle>
          <CardDescription>
            Converse com nosso assistente inteligente sobre seus gastos e receba recomendações personalizadas
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-gray-600">
            Este recurso está em desenvolvimento e em breve estará disponível. Você poderá fazer perguntas sobre seus gastos, receber análises e dicas de economia.
          </p>
          <div className="flex gap-2 justify-center">
            <Button variant="outline" onClick={() => setLocation("/dashboard")}>
              Voltar ao Dashboard
            </Button>
            <Button onClick={() => setLocation("/whatsapp")}>
              Usar WhatsApp
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
