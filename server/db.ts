import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  interviews,
  messages,
  skills,
  skillTranslations,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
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

/**
 * Interview queries
 */
export async function createInterview(
  userId: number,
  currentIndustry: string,
  targetIndustries: string[]
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(interviews).values({
    userId,
    currentIndustry,
    targetIndustries: JSON.stringify(targetIndustries),
    status: "active",
  });

  return result;
}

export async function getInterviewById(interviewId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select()
    .from(interviews)
    .where(eq(interviews.id, interviewId))
    .limit(1);

  return result[0];
}

export async function getUserInterviews(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db
    .select()
    .from(interviews)
    .where(eq(interviews.userId, userId))
    .orderBy(interviews.createdAt);
}

export async function updateInterviewStatus(
  interviewId: number,
  status: "active" | "completed" | "archived"
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db
    .update(interviews)
    .set({ status })
    .where(eq(interviews.id, interviewId));
}

/**
 * Message queries
 */
export async function addMessage(
  interviewId: number,
  role: "user" | "assistant",
  content: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.insert(messages).values({
    interviewId,
    role,
    content,
  });
}

export async function getInterviewMessages(interviewId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db
    .select()
    .from(messages)
    .where(eq(messages.interviewId, interviewId))
    .orderBy(messages.createdAt);
}

/**
 * Skill queries
 */
export async function addSkill(
  interviewId: number,
  skillName: string,
  category: string,
  description?: string,
  confidence?: number,
  extractedFrom?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.insert(skills).values({
    interviewId,
    skillName,
    category,
    description,
    confidence: confidence ?? 80,
    extractedFrom,
  });
}

export async function getInterviewSkills(interviewId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(skills).where(eq(skills.interviewId, interviewId));
}

/**
 * Skill translation queries
 */
export async function addSkillTranslation(
  skillId: number,
  targetIndustry: string,
  translatedSkill: string,
  translatedDescription?: string,
  relevanceScore?: number,
  exampleApplication?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.insert(skillTranslations).values({
    skillId,
    targetIndustry,
    translatedSkill,
    translatedDescription,
    relevanceScore: relevanceScore ?? 75,
    exampleApplication,
  });
}

export async function getSkillTranslations(skillId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db
    .select()
    .from(skillTranslations)
    .where(eq(skillTranslations.skillId, skillId));
}

export async function getInterviewTranslations(interviewId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db
    .select()
    .from(skills)
    .where(eq(skills.interviewId, interviewId));
}
