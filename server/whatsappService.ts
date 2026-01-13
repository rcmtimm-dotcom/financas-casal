import { Boom } from "@hapi/boom";
import makeWASocket, {
  DisconnectReason,
  isJidBroadcast,
  proto,
  useMultiFileAuthState,
  WASocket,
} from "@whiskeysockets/baileys";
import pino from "pino";
import path from "path";
import { getDb } from "./db";
import { invokeLLM } from "./_core/llm";
import { botUsers, expenses, categories, users } from "../drizzle/schema";
import { eq, and, isNull } from "drizzle-orm";

const logger = pino();

let sock: WASocket | undefined;
let qrCodeData: string | undefined;
let connectionStatus: "disconnected" | "connecting" | "connected" = "disconnected";

function extractPhoneNumber(jid: string): string {
  return jid.split("@")[0];
}

async function categorizeExpense(description: string, categoryNames: string[]): Promise<string | null> {
  if (categoryNames.length === 0) return null;

  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `Você é um assistente que categoriza gastos financeiros. 
Analise a descrição do gasto e retorne APENAS o nome da categoria mais apropriada.
Categorias disponíveis: ${categoryNames.join(", ")}
Se nenhuma categoria se encaixar bem, retorne "Outros".
Responda APENAS com o nome da categoria, sem explicações.`,
        },
        {
          role: "user",
          content: description,
        },
      ],
    });

    const content = response.choices?.[0]?.message?.content;
    if (typeof content === "string") {
      return content.trim();
    }
    return null;
  } catch (error) {
    logger.error({ err: error }, "[WhatsApp Baileys] Erro ao categorizar");
    return null;
  }
}

async function sendMessage(jid: string, text: string) {
  if (!sock) return;

  try {
    await sock.sendMessage(jid, { text });
  } catch (error) {
    logger.error({ err: error }, "[WhatsApp Baileys] Erro ao enviar mensagem");
  }
}

async function handleMessage(message: proto.IWebMessageInfo) {
  if (!message.message || !message.key || !message.key.remoteJid) return;

  const db = await getDb();
  if (!db) return;

  if (message.key.fromMe) return;
  if (isJidBroadcast(message.key.remoteJid)) return;

  const jid = message.key.remoteJid;
  const phoneNumber = extractPhoneNumber(jid);
  const senderName = message.pushName || "Usuário";

  let messageText: string | undefined;
  const messageContent = message.message;

  if (messageContent.conversation) {
    messageText = messageContent.conversation;
  } else if (messageContent.extendedTextMessage?.text) {
    messageText = messageContent.extendedTextMessage.text;
  }

  if (!messageText) return;

  const text = messageText.trim();

  // Comando de início
  if (text.toLowerCase() === "oi" || text.toLowerCase() === "olá" || text.toLowerCase() === "inicio") {
    await sendMessage(
      jid,
      `👋 *Bem-vindo ao Finanças do Casal!*

Sou seu assistente para registro de gastos. Para começar:

1️⃣ Acesse o site e copie seu código de vinculação
2️⃣ Envie: vincular SEU_CODIGO

Depois de vinculado, basta enviar mensagens como:
• Almoço 45.50
• Uber 23.90
• Mercado 150

Eu vou categorizar automaticamente! 🎯`
    );
    return;
  }

  // Comando de ajuda
  if (text.toLowerCase() === "ajuda" || text.toLowerCase() === "help") {
    await sendMessage(
      jid,
      `📚 *Como usar o bot:*

*Registrar gasto:*
Envie a descrição seguida do valor:
• Almoço 45.50
• Uber para o trabalho 23.90
• Supermercado 150

*Comandos:*
• oi/olá - Iniciar o bot
• vincular CODIGO - Vincular sua conta
• ajuda - Ver esta mensagem

*Dicas:*
• Seja descritivo para melhor categorização
• Use vírgula ou ponto para centavos
• O gasto será registrado como individual`
    );
    return;
  }

  // Comando vincular
  if (text.toLowerCase().startsWith("vincular ")) {
    const linkCode = text.substring(9).trim();

    const [targetUser] = await db
      .select()
      .from(users)
      .where(eq(users.openId, linkCode))
      .limit(1);

    if (!targetUser) {
      await sendMessage(
        jid,
        "❌ Código de vinculação inválido. Verifique o código no site e tente novamente."
      );
      return;
    }

    const [existingUser] = await db
      .select()
      .from(botUsers)
      .where(
        and(
          eq(botUsers.platform, "whatsapp"),
          eq(botUsers.platformUserId, phoneNumber)
        )
      )
      .limit(1);

    if (existingUser) {
      await db
        .update(botUsers)
        .set({ userId: targetUser.id, updatedAt: new Date() })
        .where(eq(botUsers.id, existingUser.id));
    } else {
      await db.insert(botUsers).values({
        userId: targetUser.id,
        platform: "whatsapp",
        platformUserId: phoneNumber,
        platformUsername: senderName,
      });
    }

    await sendMessage(
      jid,
      `✅ *Conta vinculada com sucesso!*

Agora você pode registrar gastos enviando mensagens como:
• Almoço 45.50
• Uber 23.90
• Mercado 150

Eu vou categorizar automaticamente! 🎯`
    );
    return;
  }

  // Buscar usuário vinculado
  const [botUser] = await db
    .select()
    .from(botUsers)
    .where(
      and(
        eq(botUsers.platform, "whatsapp"),
        eq(botUsers.platformUserId, phoneNumber)
      )
    )
    .limit(1);

  if (!botUser) {
    await sendMessage(
      jid,
      `⚠️ Sua conta ainda não está vinculada.

Para vincular, acesse o site, copie seu código de vinculação e envie:
vincular SEU_CODIGO`
    );
    return;
  }

  // Tentar extrair valor do texto
  const valueMatch = text.match(/(\d+[.,]?\d*)\s*$/);
  if (!valueMatch) {
    await sendMessage(
      jid,
      `❓ Não consegui identificar o valor do gasto.

Envie no formato: *Descrição Valor*
Exemplo: Almoço 45.50`
    );
    return;
  }

  const valueStr = valueMatch[1].replace(",", ".");
  const amount = Math.round(parseFloat(valueStr) * 100);
  const description = text.replace(valueMatch[0], "").trim();

  if (!description) {
    await sendMessage(
      jid,
      `❓ Por favor, inclua uma descrição para o gasto.

Exemplo: Almoço 45.50`
    );
    return;
  }

  const userCategories = await db
    .select()
    .from(categories)
    .where(eq(categories.userId, botUser.userId));

  const defaultCategories = await db
    .select()
    .from(categories)
    .where(isNull(categories.userId));

  const allCategories = [...userCategories, ...defaultCategories];
  const categoryNames = allCategories.map(c => c.name);

  const suggestedCategoryName = await categorizeExpense(description, categoryNames);
  const category = allCategories.find(c => c.name === suggestedCategoryName);

  await db.insert(expenses).values({
    userId: botUser.userId,
    description,
    amount,
    categoryId: category?.id,
    expenseType: "couple",
    date: new Date(),
    source: "whatsapp",
  });

  const formattedValue = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(amount / 100);

  await sendMessage(
    jid,
    `✅ *Gasto registrado!*

📝 ${description}
💰 ${formattedValue}
${category ? `📁 ${category.name}` : "📁 Sem categoria"}

Continue enviando seus gastos! 📊`
  );
}

export async function initializeWhatsApp() {
  if (sock) return sock;

  connectionStatus = "connecting";

  try {
    const authDir = path.join(process.cwd(), ".auth_info_baileys");
    const { state, saveCreds } = await useMultiFileAuthState(authDir);

    sock = makeWASocket({
      auth: state,
      logger: pino({ level: "silent" }),
      printQRInTerminal: false,
      browser: ["Finanças do Casal", "Chrome", "1.0.0"],
      syncFullHistory: false,
      markOnlineOnConnect: true,
      shouldSyncHistoryMessage: () => false,
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        qrCodeData = qr;
        logger.info("[WhatsApp] QR Code gerado. Escaneie para conectar.");
      }

      if (connection === "close") {
        connectionStatus = "disconnected";
        const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;

        if (shouldReconnect) {
          logger.info("[WhatsApp] Reconectando...");
          setTimeout(() => initializeWhatsApp(), 3000);
        } else {
          logger.info("[WhatsApp] Desconectado. Escaneie o QR Code novamente.");
          sock = undefined;
          qrCodeData = undefined;
        }
      } else if (connection === "connecting") {
        connectionStatus = "connecting";
        logger.info("[WhatsApp] Conectando...");
      } else if (connection === "open") {
        connectionStatus = "connected";
        logger.info("[WhatsApp] Conectado com sucesso!");
      }
    });

    sock.ev.on("messages.upsert", async (m) => {
      for (const msg of m.messages) {
        await handleMessage(msg);
      }
    });

    return sock;
  } catch (error) {
    logger.error({ err: error }, "[WhatsApp] Erro ao inicializar");
    connectionStatus = "disconnected";
    sock = undefined;
    throw error;
  }
}

export function getConnectionStatus() {
  return {
    status: connectionStatus,
    qrCode: qrCodeData,
    isConnected: connectionStatus === "connected",
  };
}

export function getQRCode() {
  return qrCodeData;
}

export async function disconnectWhatsApp() {
  if (sock) {
    await sock.logout();
    sock = undefined;
    qrCodeData = undefined;
    connectionStatus = "disconnected";
  }
}
