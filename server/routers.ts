import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import * as inviteDb from "./invites";
import { invokeLLM } from "./_core/llm";
import { storagePut } from "./storage";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { initializeWhatsApp, getConnectionStatus, disconnectWhatsApp } from "./whatsappService";

// ============ Schemas ============
const categorySchema = z.object({
  name: z.string().min(1).max(100),
  icon: z.string().optional(),
  color: z.string().optional(),
});

const expenseSchema = z.object({
  description: z.string().min(1).max(500),
  amount: z.number().positive(),
  categoryId: z.number().optional(),
  expenseType: z.enum(["individual", "couple"]).default("individual"),
  date: z.date().optional(),
  notes: z.string().optional(),
  receiptUrl: z.string().optional(),
});

const expenseFiltersSchema = z.object({
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  categoryId: z.number().optional(),
  expenseType: z.enum(["individual", "couple"]).optional(),
  limit: z.number().optional(),
  offset: z.number().optional(),
});

const coupleSettingsSchema = z.object({
  coupleName: z.string().optional(),
  user1Name: z.string().optional(),
  user2Name: z.string().optional(),
  monthlyBudget: z.string().optional(),
  alertThreshold: z.number().min(0).max(100).optional(),
  notifyOnLimit: z.boolean().optional(),
  dailySummary: z.boolean().optional(),
  weeklySummary: z.boolean().optional(),
});

const DEFAULT_CATEGORIES = [
  { name: "Alimentacao", color: "#FF6B6B", icon: "🍔" },
  { name: "Transporte", color: "#4ECDC4", icon: "🚗" },
  { name: "Saude", color: "#45B7D1", icon: "⚕️" },
  { name: "Educacao", color: "#96CEB4", icon: "📚" },
  { name: "Lazer", color: "#FFEAA7", icon: "🎮" },
  { name: "Utilities", color: "#DFE6E9", icon: "💡" },
  { name: "Compras", color: "#A29BFE", icon: "🛍️" },
  { name: "Outros", color: "#74B9FF", icon: "📌" },
];

export const appRouter = router({
  system: systemRouter,

  // ============ Auth ============
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    login: publicProcedure.input(z.object({ email: z.string().email() })).mutation(async ({ ctx, input }) => {
      let user = await db.getUserByEmail(input.email);
      if (!user) {
        user = await db.createUser({
          email: input.email,
          openId: nanoid(),
          name: input.email.split("@")[0],
        });
      }

      const cookieOptions = getSessionCookieOptions(ctx.req);
      const token = await ctx.signToken({
        id: user.id,
        openId: user.openId,
        email: user.email,
      });

      ctx.res.cookie(COOKIE_NAME, token, cookieOptions);
      return { success: true, user };
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ============ Couple Settings ============
  couple: router({
    getSettings: protectedProcedure.query(async ({ ctx }) => {
      return await db.getCoupleSettings(ctx.user.id);
    }),

    updateSettings: protectedProcedure.input(coupleSettingsSchema).mutation(async ({ ctx, input }) => {
      let settings = await db.getCoupleSettings(ctx.user.id);
      
      if (!settings) {
        console.log('[Couple] Creating couple settings for user:', ctx.user.id);
        settings = await db.createCoupleSettings(ctx.user.id);
        
        if (!settings) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to create couple settings",
          });
        }
      }

      return await db.updateCoupleSettings(settings.id, input);
    }),

    getLinkCode: protectedProcedure.query(async ({ ctx }) => {
      return {
        code: ctx.user.openId,
        expiresIn: "24h",
      };
    }),

    createInvite: protectedProcedure.input(z.object({ email: z.string().email() })).mutation(async ({ ctx, input }) => {
      return await inviteDb.createInvite(ctx.user.id, input.email);
    }),

    acceptInvite: protectedProcedure.input(z.object({ code: z.string() })).mutation(async ({ ctx, input }) => {
      const success = await inviteDb.acceptInvite(input.code, ctx.user.id);
      if (!success) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Convite invalido ou expirado",
        });
      }
      return { success: true };
    }),

    getPartner: protectedProcedure.query(async ({ ctx }) => {
      return await inviteDb.getPartnerByUserId(ctx.user.id);
    }),
  }),

  // ============ Categories ============
  categories: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.getCategories(ctx.user.id);
    }),

    create: protectedProcedure.input(categorySchema).mutation(async ({ ctx, input }) => {
      return await db.createCategory({
        userId: ctx.user.id,
        ...input,
      });
    }),

    seedDefaults: protectedProcedure.mutation(async ({ ctx }) => {
      const existingCategories = await db.getCategories(ctx.user.id);
      const created = [];

      for (const cat of DEFAULT_CATEGORIES) {
        const exists = existingCategories.some(c => c.name.toLowerCase() === cat.name.toLowerCase());
        if (!exists) {
          const newCat = await db.createCategory({
            userId: ctx.user.id,
            name: cat.name,
            color: cat.color,
            icon: cat.icon,
          });
          created.push(newCat);
        }
      }

      return {
        success: true,
        created: created.length,
        message: `${created.length} categorias padrao adicionadas com sucesso!`,
      };
    }),
  }),

  // ============ Expenses ============
  expenses: router({
    list: protectedProcedure.input(expenseFiltersSchema).query(async ({ ctx, input }) => {
      return await db.getExpenses(ctx.user.id, input);
    }),

    create: protectedProcedure.input(expenseSchema).mutation(async ({ ctx, input }) => {
      const amountInCents = Math.round(input.amount * 100);

      let categoryId = input.categoryId;
      if (!categoryId) {
        const categories = await db.getCategories(ctx.user.id);
        const categoryNames = categories.map(c => c.name);

        if (categoryNames.length > 0) {
          try {
            const response = await invokeLLM({
              messages: [
                {
                  role: "system",
                  content: `Voce e um assistente que categoriza gastos financeiros. 
Analise a descricao do gasto e retorne APENAS o nome da categoria mais apropriada.
Categorias disponiveis: ${categoryNames.join(", ")}
Se nenhuma categoria se encaixar bem, retorne "Outros".
Responda APENAS com o nome da categoria, sem explicacoes.`,
                },
                {
                  role: "user",
                  content: input.description,
                },
              ],
            });

            const categoryName = response.choices?.[0]?.message?.content;
            if (typeof categoryName === "string") {
              const category = categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
              if (category) {
                categoryId = category.id;
              }
            }
          } catch (error) {
            console.error("[Expenses] Erro ao categorizar:", error);
          }
        }
      }

      return await db.createExpense({
        userId: ctx.user.id,
        description: input.description,
        amount: amountInCents,
        categoryId,
        expenseType: input.expenseType,
        date: input.date || new Date(),
        notes: input.notes,
        receiptUrl: input.receiptUrl,
        source: "web",
      });
    }),

    update: protectedProcedure
      .input(z.object({ id: z.number(), data: expenseSchema.partial() }))
      .mutation(async ({ ctx, input }) => {
        const expenses = await db.getExpenses(ctx.user.id, { limit: 1 });
        const expense = expenses.find(e => e.id === input.id);

        if (!expense) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Expense not found",
          });
        }

        const updateData: any = { ...input.data };
        if (input.data.amount) {
          updateData.amount = Math.round(input.data.amount * 100);
        }

        return await db.updateExpense(input.id, updateData);
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ ctx, input }) => {
      const expenses = await db.getExpenses(ctx.user.id, { limit: 1000 });
      const expense = expenses.find(e => e.id === input.id);

      if (!expense) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Expense not found",
        });
      }

      return await db.deleteExpense(input.id);
    }),

    summary: protectedProcedure
      .input(z.object({ startDate: z.date(), endDate: z.date() }))
      .query(async ({ ctx, input }) => {
        return await db.getExpensesSummary(ctx.user.id, input.startDate, input.endDate);
      }),
  }),

  // ============ WhatsApp (Baileys) ============
  whatsapp: router({
    getStatus: publicProcedure.query(() => {
      return getConnectionStatus();
    }),

    connect: publicProcedure.mutation(async () => {
      try {
        await initializeWhatsApp();
        return { success: true, status: getConnectionStatus() };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    }),

    disconnect: publicProcedure.mutation(async () => {
      try {
        await disconnectWhatsApp();
        return { success: true };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    }),
  }),

  // ============ Telegram ============
  telegram: router({
    getLinkCode: protectedProcedure.query(async ({ ctx }) => {
      // Gerar ou retornar código existente
      let code = ctx.user.telegramCode;
      if (!code) {
        code = nanoid(6).toUpperCase();
        await db.updateUserTelegramCode(ctx.user.id, code);
      }
      return { code };
    }),

    getStatus: protectedProcedure.query(async ({ ctx }) => {
      return {
        isLinked: !!ctx.user.telegramId,
        telegramId: ctx.user.telegramId,
      };
    }),

    unlink: protectedProcedure.mutation(async ({ ctx }) => {
      await db.unlinkTelegram(ctx.user.id);
      return { success: true };
    }),
  }),

  // ============ Sync & History ============
  sync: router({
    history: protectedProcedure.query(async ({ ctx }) => {
      return await db.getSyncLogs(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
