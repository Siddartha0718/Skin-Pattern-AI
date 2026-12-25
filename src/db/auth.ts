import crypto from 'crypto';
import { and, eq, gt, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { sessions, users } from './schema.ts';
import { generateSessionToken, hashPassword, hashSessionToken, verifyPassword } from '../lib/password.ts';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export interface SafeUserRow {
  id: number;
  uid: string;
  username: string;
  email: string;
  phone: string;
  displayName: string;
  authProvider: 'password' | 'google';
}

function toSafeUser(row: {
  id: number;
  uid: string;
  username: string;
  email: string;
  phone: string;
  displayName: string;
  authProvider: string;
}): SafeUserRow {
  return {
    id: row.id,
    uid: row.uid,
    username: row.username,
    email: row.email,
    phone: row.phone,
    displayName: row.displayName || row.username || row.email.split('@')[0] || 'Patient',
    authProvider: row.authProvider === 'password' ? 'password' : 'google',
  };
}

export async function createSessionForUser(userId: number): Promise<string> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  try {
    await db.insert(sessions).values({
      tokenHash,
      userId,
      expiresAt,
    });
    return token;
  } catch (error) {
    console.error('Database session insert failed:', error);
    throw new Error('Could not start your session. Please try again.', { cause: error });
  }
}

export async function findUserBySessionToken(token: string): Promise<SafeUserRow | null> {
  const tokenHash = hashSessionToken(token);
  try {
    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        username: users.username,
        email: users.email,
        phone: users.phone,
        displayName: users.displayName,
        authProvider: users.authProvider,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())))
      .limit(1);

    return rows[0] ? toSafeUser(rows[0]) : null;
  } catch (error) {
    console.error('Database session lookup failed:', error);
    throw new Error('Could not verify your session. Please try again.', { cause: error });
  }
}

export async function deleteSessionByToken(token: string): Promise<void> {
  const tokenHash = hashSessionToken(token);
  try {
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  } catch (error) {
    console.error('Database session delete failed:', error);
  }
}

export async function registerPasswordUser(params: {
  username: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ user: SafeUserRow; token: string } | { conflict: string }> {
  const username = params.username.trim();
  const usernameLower = username.toLowerCase();
  const email = params.email.trim();
  const emailLower = email.toLowerCase();
  const phone = params.phone.trim();

  try {
    const passwordHash = await hashPassword(params.password);
    const uid = `local_${crypto.randomUUID()}`;

    const outcome = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`u:${usernameLower}`}))`);
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`e:${emailLower}`}))`);

      const existing = await tx
        .select({
          usernameLower: users.usernameLower,
          emailLower: users.emailLower,
          email: users.email,
        })
        .from(users)
        .where(
          or(
            eq(users.usernameLower, usernameLower),
            eq(users.emailLower, emailLower),
            eq(sql`lower(${users.email})`, emailLower),
          ),
        )
        .limit(1);

      if (existing[0]) {
        if (
          existing[0].emailLower === emailLower ||
          existing[0].email.toLowerCase() === emailLower
        ) {
          return { conflict: 'An account with this email address already exists.' } as const;
        }
        return { conflict: 'That user name is already taken. Please choose another one.' } as const;
      }

      const inserted = await tx
        .insert(users)
        .values({
          uid,
          username,
          usernameLower,
          email,
          emailLower,
          phone,
          passwordHash,
          authProvider: 'password',
          displayName: username,
        })
        .returning({
          id: users.id,
          uid: users.uid,
          username: users.username,
          email: users.email,
          phone: users.phone,
          displayName: users.displayName,
          authProvider: users.authProvider,
        });

      return { user: toSafeUser(inserted[0]) } as const;
    });

    if ('conflict' in outcome) {
      return { conflict: outcome.conflict ?? 'An account with those details already exists.' };
    }

    const token = await createSessionForUser(outcome.user.id);
    return { user: outcome.user, token };
  } catch (error) {
    console.error('Database user registration failed:', error);
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (pgCode === '23505') {
      return { conflict: 'An account with that user name or email already exists.' };
    }
    throw new Error('Could not create your account right now. Please try again.', { cause: error });
  }
}

export async function authenticatePasswordUser(params: {
  identifier: string;
  password: string;
}): Promise<{ user: SafeUserRow; token: string } | null> {
  const normalized = params.identifier.trim().toLowerCase();

  try {
    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        username: users.username,
        email: users.email,
        phone: users.phone,
        displayName: users.displayName,
        authProvider: users.authProvider,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(or(eq(users.emailLower, normalized), eq(users.usernameLower, normalized)))
      .limit(1);

    const row = rows[0];
    if (!row || !row.passwordHash) {
      return null;
    }

    const valid = await verifyPassword(params.password, row.passwordHash);
    if (!valid) {
      return null;
    }

    const user = toSafeUser(row);
    const token = await createSessionForUser(user.id);
    return { user, token };
  } catch (error) {
    console.error('Database login failed:', error);
    throw new Error('Could not sign you in right now. Please try again.', { cause: error });
  }
}

export async function upsertGoogleUser(uid: string, email: string, displayName: string): Promise<SafeUserRow> {
  const cleanEmail = email.trim();
  const emailLower = cleanEmail ? cleanEmail.toLowerCase() : null;

  try {
    const existingByUid = await db
      .select({
        id: users.id,
        uid: users.uid,
        username: users.username,
        email: users.email,
        phone: users.phone,
        displayName: users.displayName,
        authProvider: users.authProvider,
      })
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existingByUid[0]) {
      const updated = await db
        .update(users)
        .set({ email: cleanEmail, displayName })
        .where(eq(users.id, existingByUid[0].id))
        .returning({
          id: users.id,
          uid: users.uid,
          username: users.username,
          email: users.email,
          phone: users.phone,
          displayName: users.displayName,
          authProvider: users.authProvider,
        });
      return toSafeUser(updated[0]);
    }

    const inserted = await db
      .insert(users)
      .values({
        uid,
        username: displayName || cleanEmail.split('@')[0] || '',
        usernameLower: null,
        email: cleanEmail,
        emailLower,
        phone: '',
        passwordHash: null,
        authProvider: 'google',
        displayName,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: cleanEmail, displayName },
      })
      .returning({
        id: users.id,
        uid: users.uid,
        username: users.username,
        email: users.email,
        phone: users.phone,
        displayName: users.displayName,
        authProvider: users.authProvider,
      });

    return toSafeUser(inserted[0]);
  } catch (error) {
    console.error('Database Google user upsert failed:', error);
    throw new Error('Could not load your account right now. Please try again shortly.', {
      cause: error,
    });
  }
}

export async function updateUserContactDetails(params: {
  userId: number;
  username: string;
  phone: string;
}): Promise<SafeUserRow | { conflict: string }> {
  const username = params.username.trim();
  const usernameLower = username.toLowerCase();
  const phone = params.phone.trim();

  try {
    return await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`u:${usernameLower}`}))`);

      const conflictRows = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.usernameLower, usernameLower))
        .limit(1);

      if (conflictRows[0] && conflictRows[0].id !== params.userId) {
        return { conflict: 'That user name is already taken. Please choose another one.' };
      }

      const updated = await tx
        .update(users)
        .set({
          username,
          usernameLower,
          phone,
          displayName: username,
        })
        .where(eq(users.id, params.userId))
        .returning({
          id: users.id,
          uid: users.uid,
          username: users.username,
          email: users.email,
          phone: users.phone,
          displayName: users.displayName,
          authProvider: users.authProvider,
        });

      return toSafeUser(updated[0]);
    });
  } catch (error) {
    console.error('Database update profile failed:', error);
    throw new Error('Could not update your details right now. Please try again.', { cause: error });
  }
}
