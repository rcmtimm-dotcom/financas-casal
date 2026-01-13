import { eq, and } from "drizzle-orm";
import { getDb } from "./db";
import { invites, users, coupleSettings } from "../drizzle/schema";
import { nanoid } from "nanoid";

export async function createInvite(fromUserId: number, toEmail: string) {
  const db = await getDb();
  if (!db) return undefined;

  const code = nanoid(10);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 dias

  const result = await db.insert(invites).values({
    fromUserId,
    toEmail,
    code,
    expiresAt,
  });

  return { code, expiresAt };
}

export async function getInviteByCode(code: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(invites)
    .where(
      and(
        eq(invites.code, code),
        eq(invites.status, "pending"),
      )
    )
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function acceptInvite(code: string, userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const invite = await getInviteByCode(code);
  if (!invite) return undefined;

  // Atualizar status do convite
  await db
    .update(invites)
    .set({
      status: "accepted",
      acceptedByUserId: userId,
      acceptedAt: new Date(),
    })
    .where(eq(invites.id, invite.id));

  // Criar ou atualizar couple_settings
  const fromUser = await db
    .select()
    .from(users)
    .where(eq(users.id, invite.fromUserId))
    .limit(1);

  if (!fromUser || fromUser.length === 0) return undefined;

  // Verificar se já existe couple_settings
  const existing = await db
    .select()
    .from(coupleSettings)
    .where(eq(coupleSettings.user1Id, invite.fromUserId))
    .limit(1);

  if (existing && existing.length > 0) {
    // Atualizar user2Id
    await db
      .update(coupleSettings)
      .set({ user2Id: userId })
      .where(eq(coupleSettings.id, existing[0].id));
  } else {
    // Criar novo couple_settings
    await db.insert(coupleSettings).values({
      user1Id: invite.fromUserId,
      user2Id: userId,
      user1Name: fromUser[0].name || "Parceiro 1",
      user2Name: "Parceiro 2",
      monthlyBudget: "0",
    });
  }

  return true;
}

export async function getPartnerByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const settings = await db
    .select()
    .from(coupleSettings)
    .where(
      eq(coupleSettings.user1Id, userId)
    )
    .limit(1);

  if (settings && settings.length > 0 && settings[0].user2Id !== userId) {
    const partner = await db
      .select()
      .from(users)
      .where(eq(users.id, settings[0].user2Id))
      .limit(1);

    return partner && partner.length > 0 ? partner[0] : undefined;
  }

  // Verificar se é user2
  const settings2 = await db
    .select()
    .from(coupleSettings)
    .where(
      eq(coupleSettings.user2Id, userId)
    )
    .limit(1);

  if (settings2 && settings2.length > 0 && settings2[0].user1Id !== userId) {
    const partner = await db
      .select()
      .from(users)
      .where(eq(users.id, settings2[0].user1Id))
      .limit(1);

    return partner && partner.length > 0 ? partner[0] : undefined;
  }

  return undefined;
}
