import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Interview sessions track each user's interview journey.
 * Each interview can have multiple messages and generate multiple skill translations.
 */
export const interviews = mysqlTable("interviews", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  currentIndustry: varchar("currentIndustry", { length: 255 }).notNull(), // e.g., "Teaching", "Food Service"
  targetIndustries: text("targetIndustries").notNull(), // JSON array of target industries
  status: mysqlEnum("status", ["active", "completed", "archived"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Interview = typeof interviews.$inferSelect;
export type InsertInterview = typeof interviews.$inferInsert;

/**
 * Messages store the conversation history between user and AI chatbot.
 * Each message is part of an interview session.
 */
export const messages = mysqlTable("messages", {
  id: int("id").autoincrement().primaryKey(),
  interviewId: int("interviewId").notNull().references(() => interviews.id, { onDelete: "cascade" }),
  role: mysqlEnum("role", ["user", "assistant"]).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Message = typeof messages.$inferSelect;
export type InsertMessage = typeof messages.$inferInsert;

/**
 * Skills extracted from user responses during interviews.
 * Each skill is tagged with the original context and confidence level.
 */
export const skills = mysqlTable("skills", {
  id: int("id").autoincrement().primaryKey(),
  interviewId: int("interviewId").notNull().references(() => interviews.id, { onDelete: "cascade" }),
  skillName: varchar("skillName", { length: 255 }).notNull(),
  category: varchar("category", { length: 255 }).notNull(), // e.g., "Project Management", "Communication"
  description: text("description"), // Description of how the user demonstrated this skill
  confidence: int("confidence").notNull().default(80), // 0-100 confidence score
  extractedFrom: text("extractedFrom"), // The message or context where this skill was identified
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Skill = typeof skills.$inferSelect;
export type InsertSkill = typeof skills.$inferInsert;

/**
 * Skill translations map original skills to professional terminology in different industries.
 * One skill can have multiple translations for different target industries.
 */
export const skillTranslations = mysqlTable("skillTranslations", {
  id: int("id").autoincrement().primaryKey(),
  skillId: int("skillId").notNull().references(() => skills.id, { onDelete: "cascade" }),
  targetIndustry: varchar("targetIndustry", { length: 255 }).notNull(),
  translatedSkill: varchar("translatedSkill", { length: 255 }).notNull(),
  translatedDescription: text("translatedDescription"),
  relevanceScore: int("relevanceScore").notNull().default(75), // 0-100 how relevant this translation is
  exampleApplication: text("exampleApplication"), // How this skill applies in the target industry
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SkillTranslation = typeof skillTranslations.$inferSelect;
export type InsertSkillTranslation = typeof skillTranslations.$inferInsert;