import { and, count, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { skinScans, users } from './schema.ts';
import type { ConfidenceLevel, SkinAnalysisPayload, UrgencyLevel } from '../types.ts';

export async function getOrCreateUser(uid: string, email: string, displayName: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email, displayName })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Could not load your account right now. Please try again shortly.', {
      cause: error,
    });
  }
}

export async function countScansForUid(uid: string): Promise<number> {
  try {
    const rows = await db
      .select({ total: count(skinScans.id) })
      .from(skinScans)
      .innerJoin(users, eq(skinScans.userId, users.id))
      .where(eq(users.uid, uid));
    return Number(rows[0]?.total ?? 0);
  } catch (error) {
    console.error('Database scan count failed:', error);
    throw new Error('Could not load your scan count. Please try again shortly.', {
      cause: error,
    });
  }
}

function serializeScan(row: {
  id: number;
  imageDataUrl: string;
  mimeType: string;
  bodyArea: string;
  duration: string;
  symptoms: string[];
  patientNote: string;
  conditionName: string;
  confidenceScore: number;
  confidenceLevel: string;
  urgencyLevel: string;
  summary: string;
  possibleCauses: string[];
  otherPossibilities: Array<{ name: string; reason: string }>;
  precautions: string[];
  otcMedications: Array<{ name: string; purpose: string; usageNote: string }>;
  doctorMedications: string[];
  whenToSeeDoctor: string[];
  createdAt: Date;
}) {
  return {
    id: row.id,
    imageDataUrl: row.imageDataUrl,
    mimeType: row.mimeType,
    bodyArea: row.bodyArea,
    duration: row.duration,
    symptoms: row.symptoms ?? [],
    patientNote: row.patientNote ?? '',
    conditionName: row.conditionName,
    confidenceScore: Math.max(0, Math.min(100, Math.round(row.confidenceScore ?? 0))),
    confidenceLevel: row.confidenceLevel as ConfidenceLevel,
    urgencyLevel: row.urgencyLevel as UrgencyLevel,
    summary: row.summary,
    possibleCauses: row.possibleCauses ?? [],
    otherPossibilities: row.otherPossibilities ?? [],
    precautions: row.precautions ?? [],
    otcMedications: row.otcMedications ?? [],
    doctorMedications: row.doctorMedications ?? [],
    whenToSeeDoctor: row.whenToSeeDoctor ?? [],
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getScansForUid(uid: string) {
  try {
    const rows = await db
      .select({
        id: skinScans.id,
        imageDataUrl: skinScans.imageDataUrl,
        mimeType: skinScans.mimeType,
        bodyArea: skinScans.bodyArea,
        duration: skinScans.duration,
        symptoms: skinScans.symptoms,
        patientNote: skinScans.patientNote,
        conditionName: skinScans.conditionName,
        confidenceScore: skinScans.confidenceScore,
        confidenceLevel: skinScans.confidenceLevel,
        urgencyLevel: skinScans.urgencyLevel,
        summary: skinScans.summary,
        possibleCauses: skinScans.possibleCauses,
        otherPossibilities: skinScans.otherPossibilities,
        precautions: skinScans.precautions,
        otcMedications: skinScans.otcMedications,
        doctorMedications: skinScans.doctorMedications,
        whenToSeeDoctor: skinScans.whenToSeeDoctor,
        createdAt: skinScans.createdAt,
      })
      .from(skinScans)
      .innerJoin(users, eq(skinScans.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(skinScans.createdAt));

    return rows.map(serializeScan);
  } catch (error) {
    console.error('Database fetch scans failed:', error);
    throw new Error('Could not load your saved history. Please try again shortly.', {
      cause: error,
    });
  }
}

export async function getScanByIdForUid(uid: string, scanId: number) {
  try {
    const rows = await db
      .select({
        id: skinScans.id,
        imageDataUrl: skinScans.imageDataUrl,
        mimeType: skinScans.mimeType,
        bodyArea: skinScans.bodyArea,
        duration: skinScans.duration,
        symptoms: skinScans.symptoms,
        patientNote: skinScans.patientNote,
        conditionName: skinScans.conditionName,
        confidenceScore: skinScans.confidenceScore,
        confidenceLevel: skinScans.confidenceLevel,
        urgencyLevel: skinScans.urgencyLevel,
        summary: skinScans.summary,
        possibleCauses: skinScans.possibleCauses,
        otherPossibilities: skinScans.otherPossibilities,
        precautions: skinScans.precautions,
        otcMedications: skinScans.otcMedications,
        doctorMedications: skinScans.doctorMedications,
        whenToSeeDoctor: skinScans.whenToSeeDoctor,
        createdAt: skinScans.createdAt,
      })
      .from(skinScans)
      .innerJoin(users, eq(skinScans.userId, users.id))
      .where(and(eq(skinScans.id, scanId), eq(users.uid, uid)))
      .limit(1);

    return rows[0] ? serializeScan(rows[0]) : null;
  } catch (error) {
    console.error('Database fetch single scan failed:', error);
    throw new Error('Could not load that record. Please try again shortly.', {
      cause: error,
    });
  }
}

export async function createScanRecord(params: {
  userId: number;
  imageDataUrl: string;
  mimeType: string;
  bodyArea: string;
  duration: string;
  symptoms: string[];
  patientNote: string;
  analysis: SkinAnalysisPayload;
}) {
  try {
    const inserted = await db
      .insert(skinScans)
      .values({
        userId: params.userId,
        imageDataUrl: params.imageDataUrl,
        mimeType: params.mimeType,
        bodyArea: params.bodyArea,
        duration: params.duration,
        symptoms: params.symptoms,
        patientNote: params.patientNote,
        conditionName: params.analysis.conditionName,
        confidenceScore: params.analysis.confidenceScore,
        confidenceLevel: params.analysis.confidenceLevel,
        urgencyLevel: params.analysis.urgencyLevel,
        summary: params.analysis.summary,
        possibleCauses: params.analysis.possibleCauses,
        otherPossibilities: params.analysis.otherPossibilities,
        precautions: params.analysis.precautions,
        otcMedications: params.analysis.otcMedications,
        doctorMedications: params.analysis.doctorMedications,
        whenToSeeDoctor: params.analysis.whenToSeeDoctor,
      })
      .returning();

    return serializeScan(inserted[0]);
  } catch (error) {
    console.error('Database insert scan failed:', error);
    throw new Error('Could not save your analysis to history. Please try again shortly.', {
      cause: error,
    });
  }
}

export async function deleteScanForUid(uid: string, scanId: number): Promise<boolean> {
  try {
    const owner = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (!owner[0]) {
      return false;
    }

    const deleted = await db
      .delete(skinScans)
      .where(and(eq(skinScans.id, scanId), eq(skinScans.userId, owner[0].id)))
      .returning({ id: skinScans.id });

    return deleted.length > 0;
  } catch (error) {
    console.error('Database delete scan failed:', error);
    throw new Error('Could not delete that history item. Please try again shortly.', {
      cause: error,
    });
  }
}
