import { relations } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    username: text('username').notNull().default(''),
    usernameLower: text('username_lower'),
    email: text('email').notNull(),
    emailLower: text('email_lower'),
    phone: text('phone').notNull().default(''),
    passwordHash: text('password_hash'),
    authProvider: text('auth_provider').notNull().default('google'),
    displayName: text('display_name').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('users_username_lower_idx').on(table.usernameLower),
    index('users_email_lower_idx').on(table.emailLower),
  ],
);

export const sessions = pgTable('sessions', {
  id: serial('id').primaryKey(),
  tokenHash: text('token_hash').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const skinScans = pgTable('skin_scans', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  imageDataUrl: text('image_data_url').notNull(),
  mimeType: text('mime_type').notNull(),
  bodyArea: text('body_area').notNull().default('Not specified'),
  duration: text('duration').notNull().default('Not sure'),
  symptoms: jsonb('symptoms').$type<string[]>().notNull().default([]),
  patientNote: text('patient_note').notNull().default(''),
  conditionName: text('condition_name').notNull(),
  confidenceScore: integer('confidence_score').notNull().default(0),
  confidenceLevel: text('confidence_level').notNull(),
  urgencyLevel: text('urgency_level').notNull(),
  summary: text('summary').notNull(),
  possibleCauses: jsonb('possible_causes').$type<string[]>().notNull().default([]),
  otherPossibilities: jsonb('other_possibilities')
    .$type<Array<{ name: string; reason: string }>>()
    .notNull()
    .default([]),
  precautions: jsonb('precautions').$type<string[]>().notNull().default([]),
  otcMedications: jsonb('otc_medications')
    .$type<Array<{ name: string; purpose: string; usageNote: string }>>()
    .notNull()
    .default([]),
  doctorMedications: jsonb('doctor_medications')
    .$type<string[]>()
    .notNull()
    .default([]),
  whenToSeeDoctor: jsonb('when_to_see_doctor')
    .$type<string[]>()
    .notNull()
    .default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  scans: many(skinScans),
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const skinScansRelations = relations(skinScans, ({ one }) => ({
  patient: one(users, {
    fields: [skinScans.userId],
    references: [users.id],
  }),
}));
