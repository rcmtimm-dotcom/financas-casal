import { eq, and, or, gte, lte, desc, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, coupleSettings, categories, expenses, botUsers, budgetNotifications, syncLogs } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ Couple Settings ============
export async function getCoupleSettings(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(coupleSettings)
    .where(
      or(
        eq(coupleSettings.user1Id, userId),
        eq(coupleSettings.user2Id, userId)
      )
    )
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function createCoupleSettings(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user || user.length === 0) return undefined;

  const result = await db.insert(coupleSettings).values({
    user1Id: userId,
    user2Id: userId,
    coupleName: null,
    user1Name: user[0].name || 'Você',
    user2Name: 'Parceiro',
    monthlyBudget: '0',
    alertThreshold: 80,
    notifyOnLimit: true,
    dailySummary: false,
    weeklySummary: true,
    billingCycleDay: 1,
  });

  // Retornar as configurações criadas
  const created = await db.select().from(coupleSettings)
    .where(eq(coupleSettings.user1Id, userId))
    .limit(1);
  
  return created.length > 0 ? created[0] : undefined;
}

export async function updateCoupleSettings(coupleSettingsId: number, data: Partial<typeof coupleSettings.$inferInsert>) {
  const db = await getDb();
  if (!db) return undefined;

  await db.update(coupleSettings).set(data).where(eq(coupleSettings.id, coupleSettingsId));
  
  const result = await db.select().from(coupleSettings).where(eq(coupleSettings.id, coupleSettingsId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ Categories ============
export async function getCategories(userId?: number) {
  const db = await getDb();
  if (!db) return [];

  if (userId) {
    // Buscar parceiro para incluir categorias dele também
    const partner = await getPartnerByUserId(userId);
    const userIds = [userId];
    if (partner) userIds.push(partner.id);

    // Retornar categorias do usuário, do parceiro + categorias padrão
    return await db
      .select()
      .from(categories)
      .where(
        or(
          ...userIds.map(id => eq(categories.userId, id)),
          isNull(categories.userId)
        )
      );
  }

  // Apenas categorias padrão
  return await db.select().from(categories).where(isNull(categories.userId));
}

async function getPartnerByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const settings = await db
    .select()
    .from(coupleSettings)
    .where(
      or(
        eq(coupleSettings.user1Id, userId),
        eq(coupleSettings.user2Id, userId)
      )
    )
    .limit(1);

  if (settings && settings.length > 0) {
    const s = settings[0];
    const partnerId = s.user1Id === userId ? s.user2Id : s.user1Id;
    
    if (partnerId && partnerId !== userId) {
      const partner = await db
        .select()
        .from(users)
        .where(eq(users.id, partnerId))
        .limit(1);
      return partner && partner.length > 0 ? partner[0] : undefined;
    }
  }
  return undefined;
}

export async function createCategory(data: typeof categories.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;

  await db.insert(categories).values(data);
  
  // Retornar a categoria criada buscando pelo userId e nome
  const result = await db.select().from(categories)
    .where(and(eq(categories.userId, data.userId!), eq(categories.name, data.name)))
    .limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

// ============ Expenses ============
export async function getExpenses(userId: number, filters?: { startDate?: Date; endDate?: Date; categoryId?: number; expenseType?: string; limit?: number; offset?: number }) {
  const db = await getDb();
  if (!db) return [];

  // Buscar parceiro para incluir gastos dele também
  const partner = await getPartnerByUserId(userId);
  const userIds = [userId];
  if (partner) userIds.push(partner.id);

  const conditions = [or(...userIds.map(id => eq(expenses.userId, id)))];

  if (filters?.startDate) {
    conditions.push(gte(expenses.date, filters.startDate));
  }
  if (filters?.endDate) {
    conditions.push(lte(expenses.date, filters.endDate));
  }
  if (filters?.categoryId) {
    conditions.push(eq(expenses.categoryId, filters.categoryId));
  }
  if (filters?.expenseType) {
    conditions.push(eq(expenses.expenseType, filters.expenseType as any));
  }

  const result = await db
    .select()
    .from(expenses)
    .where(and(...conditions))
    .orderBy(desc(expenses.date))
    .limit(filters?.limit || 100)
    .offset(filters?.offset || 0);

  return result;
}

export async function createExpense(data: typeof expenses.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;

  await db.insert(expenses).values(data);
  
  // Retornar o gasto criado buscando pelo userId e data mais recente
  const result = await db.select().from(expenses)
    .where(eq(expenses.userId, data.userId))
    .orderBy(desc(expenses.createdAt))
    .limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

export async function updateExpense(expenseId: number, data: Partial<typeof expenses.$inferInsert>) {
  const db = await getDb();
  if (!db) return undefined;

  await db.update(expenses).set(data).where(eq(expenses.id, expenseId));
  
  const result = await db.select().from(expenses).where(eq(expenses.id, expenseId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function deleteExpense(expenseId: number) {
  const db = await getDb();
  if (!db) return false;

  await db.delete(expenses).where(eq(expenses.id, expenseId));
  return true;
}

export async function getExpensesSummary(userId: number, startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return { totalIndividual: 0, totalCouple: 0, byCategory: [] };

  // Buscar parceiro para incluir gastos dele também
  const partner = await getPartnerByUserId(userId);
  const userIds = [userId];
  if (partner) userIds.push(partner.id);

  const result = await db
    .select()
    .from(expenses)
    .where(
      and(
        or(...userIds.map(id => eq(expenses.userId, id))),
        gte(expenses.date, startDate),
        lte(expenses.date, endDate)
      )
    );

  const totalIndividual = result
    .filter(e => e.expenseType === 'individual')
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  const totalCouple = result
    .filter(e => e.expenseType === 'couple')
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  return {
    totalIndividual,
    totalCouple,
    byCategory: result,
  };
}

// ============ Bot Users ============
export async function getBotUser(platform: string, platformUserId: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(botUsers)
    .where(
      and(
        eq(botUsers.platform, platform),
        eq(botUsers.platformUserId, platformUserId)
      )
    )
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function createBotUser(data: typeof botUsers.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.insert(botUsers).values(data);
  return result;
}

// ============ Budget Notifications ============
export async function getBudgetNotifications(coupleSettingsId: number, month: string) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(budgetNotifications)
    .where(
      and(
        eq(budgetNotifications.coupleSettingsId, coupleSettingsId),
        eq(budgetNotifications.month, month)
      )
    );
}

export async function createBudgetNotification(data: typeof budgetNotifications.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.insert(budgetNotifications).values(data);
  return result;
}

// ============ Sync Logs ============
export async function getSyncLogs(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(syncLogs)
    .where(eq(syncLogs.userId, userId))
    .orderBy(desc(syncLogs.createdAt))
    .limit(limit);
}

export async function createSyncLog(data: typeof syncLogs.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.insert(syncLogs).values(data);
  return result;
}

// ============ Telegram ============
export async function updateUserTelegramCode(userId: number, code: string) {
  const db = await getDb();
  if (!db) return;

  await db
    .update(users)
    .set({ telegramCode: code })
    .where(eq(users.id, userId));
}

export async function unlinkTelegram(userId: number) {
  const db = await getDb();
  if (!db) return;

  await db
    .update(users)
    .set({ telegramId: null, telegramCode: null })
    .where(eq(users.id, userId));
}

// ============ WhatsApp ============
export async function updateUserWhatsappCode(userId: number, code: string) {
  const db = await getDb();
  if (!db) return;

  await db
    .update(users)
    .set({ whatsappCode: code })
    .where(eq(users.id, userId));
}

export async function unlinkWhatsapp(userId: number) {
  const db = await getDb();
  if (!db) return;

  await db
    .update(users)
    .set({ whatsappPhone: null, whatsappCode: null })
    .where(eq(users.id, userId));
}
