import { Telegraf, Context } from 'telegraf';
import { ENV } from './_core/env';
import { getDb } from './db';
import { eq } from 'drizzle-orm';
import { users, expenses, categories } from '../drizzle/schema';
import { invokeLLM } from './_core/llm';

let bot: Telegraf<Context> | null = null;

export async function initTelegramBot() {
  if (!ENV.telegramBotToken) {
    console.log('[Telegram] Token não configurado, bot desabilitado');
    return;
  }

  try {
    bot = new Telegraf(ENV.telegramBotToken);

    // Comando /start
    bot.start((ctx) => {
      ctx.reply(
        '👋 Bem-vindo ao bot de controle de gastos!\n\n' +
        'Comandos disponíveis:\n' +
        '/start - Iniciar o bot\n' +
        '/vincular CODIGO - Vincular sua conta\n' +
        '/gastos - Ver últimos gastos\n' +
        '/ajuda - Ver ajuda\n\n' +
        'Ou simplesmente envie: "Descrição Valor"\n' +
        'Exemplo: Almoço 45.50'
      );
    });

    // Comando /ajuda
    bot.command('ajuda', (ctx) => {
      ctx.reply(
        '📖 Como usar o bot:\n\n' +
        '1️⃣ Primeiro, vincule sua conta:\n' +
        '/vincular SEU_CODIGO\n\n' +
        '2️⃣ Registre gastos enviando:\n' +
        'Descrição Valor\n' +
        'Exemplo: Almoço 45.50\n\n' +
        '3️⃣ Veja seus gastos:\n' +
        '/gastos\n\n' +
        'Os gastos são categorizados automaticamente por IA!'
      );
    });

    // Comando /vincular
    bot.command('vincular', async (ctx) => {
      try {
        console.log('[Telegram] Comando /vincular recebido');
        const args = ctx.message?.text?.split(' ') || [];
        const code = args[1];
        console.log('[Telegram] Codigo recebido:', code);

        if (!code) {
          console.log('[Telegram] Codigo nao fornecido');
          ctx.reply('❌ Por favor, use: /vincular CODIGO');
          return;
        }

        const db = await getDb();
        if (!db) {
          ctx.reply('❌ Erro ao conectar ao banco de dados');
          return;
        }

        // Procurar usuario pelo codigo
        console.log('[Telegram] Procurando usuario com codigo:', code);
        const user = await db
          .select()
          .from(users)
          .where(eq(users.telegramCode, code))
          .limit(1);

        console.log('[Telegram] Usuario encontrado:', user?.length);
        if (!user || user.length === 0) {
          console.log('[Telegram] Codigo invalido');
          ctx.reply('❌ Código inválido. Verifique o código na página de configurações.');
          return;
        }

        // Atualizar usuario com ID do Telegram
        console.log('[Telegram] Atualizando usuario com ID:', ctx.from?.id);
        await db
          .update(users)
          .set({ telegramId: String(ctx.from?.id) })
          .where(eq(users.id, user[0].id));

        console.log('[Telegram] Usuario vinculado com sucesso');
        ctx.reply(
          '✅ Conta vinculada com sucesso!\n\n' +
          'Agora você pode registrar gastos enviando:\n' +
          'Descrição Valor\n\n' +
          'Exemplo: Almoço 45.50'
        );
      } catch (error) {
        console.error('[Telegram] Erro ao vincular:', error);
        ctx.reply('❌ Erro ao vincular conta');
      }
    });

    // Comando /gastos
    bot.command('gastos', async (ctx) => {
      try {
        const db = await getDb();
        if (!db) {
          ctx.reply('❌ Erro ao conectar ao banco de dados');
          return;
        }

        const user = await db
          .select()
          .from(users)
          .where(eq(users.telegramId, String(ctx.from?.id)))
          .limit(1);

        if (!user || user.length === 0) {
          ctx.reply('❌ Você não está vinculado. Use /vincular CODIGO');
          return;
        }

        const userExpenses = await db
          .select()
          .from(expenses)
          .where(eq(expenses.userId, user[0].id))
          .limit(10);

        if (userExpenses.length === 0) {
          ctx.reply('📊 Você ainda não tem gastos registrados.');
          return;
        }

        let message = '📊 Seus últimos gastos:\n\n';
        let total = 0;

        for (const expense of userExpenses) {
          const category = await db
            .select()
            .from(categories)
            .where(eq(categories.id, expense.categoryId!))
            .limit(1);

          const categoryName = category[0]?.name || 'Outros';
          const amount = expense.amount / 100; // Converter de centavos
          message += `💰 ${expense.description}\n`;
          message += `   R$ ${amount.toFixed(2)} - ${categoryName}\n`;
          message += `   ${new Date(expense.date).toLocaleDateString('pt-BR')}\n\n`;
          total += amount;
        }

        message += `\n📈 Total: R$ ${total.toFixed(2)}`;
        ctx.reply(message);
      } catch (error) {
        console.error('[Telegram] Erro ao buscar gastos:', error);
        ctx.reply('❌ Erro ao buscar gastos');
      }
    });

    // Processar mensagens de texto (registro de gastos)
    bot.on('text', async (ctx) => {
      try {
        const message = ctx.message.text.trim();

        // Ignorar comandos
        if (message.startsWith('/')) {
          return;
        }

        const db = await getDb();
        if (!db) {
          ctx.reply('❌ Erro ao conectar ao banco de dados');
          return;
        }

        // Procurar usuário pelo ID do Telegram
        const user = await db
          .select()
          .from(users)
          .where(eq(users.telegramId, String(ctx.from?.id)))
          .limit(1);

        if (!user || user.length === 0) {
          ctx.reply('❌ Você não está vinculado. Use /vincular CODIGO');
          return;
        }

        // Tentar extrair descrição e valor
        const parts = message.split(/\s+/);
        const lastPart = parts[parts.length - 1];
        const amount = parseFloat(lastPart.replace(',', '.'));

        if (isNaN(amount) || amount <= 0) {
          ctx.reply(
            '❌ Formato inválido. Use:\n' +
            'Descrição Valor\n\n' +
            'Exemplo: Almoço 45.50'
          );
          return;
        }

        const description = parts.slice(0, -1).join(' ');

        if (!description) {
          ctx.reply('❌ Por favor, descreva o gasto');
          return;
        }

        // Categorizar com IA
        let categoryId: number | null = null;
        try {
          const response = await invokeLLM({
            messages: [
              {
                role: 'system',
                content:
                  'Você é um assistente que categoriza gastos. Responda com APENAS uma palavra: Alimentação, Transporte, Saúde, Educação, Lazer, Utilities, Compras ou Outros.',
              },
              {
                role: 'user',
                content: `Categorize este gasto: ${description}`,
              },
            ],
          });

          const content = response.choices[0]?.message?.content;
          const categoryName = typeof content === 'string' ? content.trim() : 'Outros';

          // Buscar categoria por nome
          const allCategories = await db.select().from(categories);
          const found = allCategories.find(c => c.name === categoryName);
          if (found) {
            categoryId = found.id;
          }
        } catch (error) {
          console.error('[Telegram] Erro ao categorizar:', error);
        }

        // Registrar gasto
        await db.insert(expenses).values({
          userId: user[0].id,
          description,
          amount: Math.round(amount * 100), // Converter para centavos
          categoryId,
          expenseType: 'individual',
          date: new Date(),
          source: 'whatsapp',
        });

        ctx.reply(
          `✅ Gasto registrado!\n\n` +
          `💰 ${description}\n` +
          `R$ ${amount.toFixed(2)}`
        );
      } catch (error) {
        console.error('[Telegram] Erro ao processar mensagem:', error);
        ctx.reply('❌ Erro ao registrar gasto');
      }
    });

    // Iniciar o bot
    bot.launch();
    console.log('[Telegram] Bot iniciado com sucesso');

    // Graceful stop
    process.once('SIGINT', () => bot?.stop('SIGINT'));
    process.once('SIGTERM', () => bot?.stop('SIGTERM'));
  } catch (error) {
    console.error('[Telegram] Erro ao inicializar bot:', error);
  }
}

export function getTelegramBot() {
  return bot;
}
