import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean, longtext } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  telegramId: varchar("telegram_id", { length: 255 }),
  telegramCode: varchar("telegram_code", { length: 10 }),
  whatsappPhone: varchar("whatsapp_phone", { length: 20 }),
  whatsappCode: varchar("whatsapp_code", { length: 10 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Configurações do casal - compartilhadas entre dois usuários
 */
export const coupleSettings = mysqlTable("couple_settings", {
  id: int("id").autoincrement().primaryKey(),
  user1Id: int("user1_id").notNull().references(() => users.id),
  user2Id: int("user2_id").notNull().references(() => users.id),
  coupleName: varchar("couple_name", { length: 255 }),
  user1Name: varchar("user1_name", { length: 100 }),
  user2Name: varchar("user2_name", { length: 100 }),
  monthlyBudget: decimal("monthly_budget", { precision: 10, scale: 2 }).default("0"),
  alertThreshold: int("alert_threshold").default(80), // Percentual do orçamento
  notifyOnLimit: boolean("notify_on_limit").default(true),
  dailySummary: boolean("daily_summary").default(false),
  weeklySummary: boolean("weekly_summary").default(true),
  billingCycleDay: int("billing_cycle_day").default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CoupleSettings = typeof coupleSettings.$inferSelect;
export type InsertCoupleSettings = typeof coupleSettings.$inferInsert;

/**
 * Categorias de gastos - podem ser padrão (sem userId) ou personalizadas
 */
export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").references(() => users.id), // null = categoria padrão
  name: varchar("name", { length: 100 }).notNull(),
  icon: varchar("icon", { length: 50 }).default("tag"),
  color: varchar("color", { length: 7 }).default("#3B82F6"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

/**
 * Gastos - registrados por usuário individual
 */
export const expenses = mysqlTable("expenses", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull().references(() => users.id),
  description: varchar("description", { length: 500 }).notNull(),
  amount: int("amount").notNull(), // Armazenado em centavos (ex: 4550 = R$ 45.50)
  categoryId: int("category_id").references(() => categories.id),
  expenseType: mysqlEnum("expense_type", ["individual", "couple"]).default("individual").notNull(),
  date: timestamp("date").defaultNow().notNull(),
  notes: text("notes"),
  receiptUrl: varchar("receipt_url", { length: 500 }),
  source: mysqlEnum("source", ["web", "whatsapp"]).default("web").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = typeof expenses.$inferInsert;

/**
 * Vinculação de usuários WhatsApp ao sistema
 */
export const botUsers = mysqlTable("bot_users", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull().references(() => users.id),
  platform: varchar("platform", { length: 50 }).notNull(), // "whatsapp", "telegram", etc
  platformUserId: varchar("platform_user_id", { length: 255 }).notNull(),
  platformUsername: varchar("platform_username", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BotUser = typeof botUsers.$inferSelect;
export type InsertBotUser = typeof botUsers.$inferInsert;

/**
 * Notificações de limite de orçamento
 */
export const budgetNotifications = mysqlTable("budget_notifications", {
  id: int("id").autoincrement().primaryKey(),
  coupleSettingsId: int("couple_settings_id").notNull().references(() => coupleSettings.id),
  userId: int("user_id").notNull().references(() => users.id),
  month: varchar("month", { length: 7 }).notNull(), // YYYY-MM
  percentageUsed: int("percentage_used").notNull(),
  amountSpent: decimal("amount_spent", { precision: 10, scale: 2 }).notNull(),
  notificationSent: boolean("notification_sent").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type BudgetNotification = typeof budgetNotifications.$inferSelect;
export type InsertBudgetNotification = typeof budgetNotifications.$inferInsert;

/**
 * Histórico de sincronização de dados (para rastreamento)
 */
export const syncLogs = mysqlTable("sync_logs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull().references(() => users.id),
  action: varchar("action", { length: 100 }).notNull(),
  details: longtext("details"),
  status: mysqlEnum("status", ["success", "error"]).default("success").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SyncLog = typeof syncLogs.$inferSelect;
export type InsertSyncLog = typeof syncLogs.$inferInsert;

export const invites = mysqlTable("invites", {
  id: int("id").autoincrement().primaryKey(),
  fromUserId: int("from_user_id").notNull().references(() => users.id),
  toEmail: varchar("to_email", { length: 320 }).notNull(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  status: mysqlEnum("status", ["pending", "accepted", "rejected"]).default("pending").notNull(),
  acceptedByUserId: int("accepted_by_user_id").references(() => users.id),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  acceptedAt: timestamp("accepted_at"),
});

export type Invite = typeof invites.$inferSelect;
export type InsertInvite = typeof invites.$inferInsert;
