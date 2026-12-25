import { GoogleGenAI } from '@google/genai';
import type { SkinAnalysisPayload } from '../types.ts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    isSkinImage: {
      type: 'boolean',
      description:
        'True if the photo clearly shows human skin, scalp, nail, or a skin concern. False if the photo is blank, unrelated, or too blurry to assess.',
    },
    conditionName: {
      type: 'string',
      description:
        'Most likely common skin condition name in plain English (e.g., Contact Dermatitis, Eczema, Ringworm / Tinea, Mild Acne). If not a skin image, say "Unclear Photo".',
    },
    confidenceScore: {
      type: 'integer',
      description:
        'Estimated visual confidence score from 0 to 100 based on photo clarity, lighting, and how distinctive the visual features appear. Be realistic (most single consumer photos fall between 35 and 92; use 0 if isSkinImage is false).',
    },
    confidenceLevel: {
      type: 'string',
      enum: ['High', 'Moderate', 'Low'],
      description: 'High for 75-100, Moderate for 50-74, Low for 0-49.',
    },
    urgencyLevel: {
      type: 'string',
      enum: ['Mild', 'Moderate', 'Urgent'],
      description:
        'Mild = common home care may help; Moderate = consider scheduling a doctor visit; Urgent = seek prompt medical evaluation.',
    },
    summary: {
      type: 'string',
      description:
        'Clear 2 to 3 sentence plain-English explanation of what is visible and what it commonly represents. Remind the reader that only a licensed clinician can diagnose.',
    },
    possibleCauses: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 common everyday triggers or causes.',
    },
    otherPossibilities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['name', 'reason'],
      },
      description: '2 to 3 other conditions that can look similar.',
    },
    precautions: {
      type: 'array',
      items: { type: 'string' },
      description: '4 to 6 practical daily precautions and habits to reduce irritation or prevent spreading.',
    },
    otcMedications: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          purpose: { type: 'string' },
          usageNote: { type: 'string' },
        },
        required: ['name', 'purpose', 'usageNote'],
      },
      description:
        '2 to 4 widely available over-the-counter options (generic ingredient names) with plain-language purpose and safe reminder to check label or ask a pharmacist.',
    },
    doctorMedications: {
      type: 'array',
      items: { type: 'string' },
      description:
        '2 to 3 prescription medication classes a doctor or dermatologist may consider if needed.',
    },
    whenToSeeDoctor: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 5 clear warning signs indicating the person should consult a doctor.',
    },
  },
  required: [
    'isSkinImage',
    'conditionName',
    'confidenceScore',
    'confidenceLevel',
    'urgencyLevel',
    'summary',
    'possibleCauses',
    'otherPossibilities',
    'precautions',
    'otcMedications',
    'doctorMedications',
    'whenToSeeDoctor',
  ],
} as const;

export async function analyzeSkinPhoto(params: {
  base64Data: string;
  mimeType: string;
  bodyArea: string;
  duration: string;
  symptoms: string[];
  patientNote: string;
}): Promise<SkinAnalysisPayload> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('The image analysis service is not configured yet.');
  }

  const contextLines = [
    `Body area: ${params.bodyArea || 'Not specified'}`,
    `Duration noticed: ${params.duration || 'Not sure'}`,
    `Reported symptoms: ${params.symptoms.length ? params.symptoms.join(', ') : 'None specified'}`,
    params.patientNote.trim() ? `Additional patient note: ${params.patientNote.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `Please review the uploaded photograph carefully and provide an easy-to-understand skin health overview using the patient details below.

Patient details:
${contextLines}

Remember:
- Use calm, plain everyday language that anyone can understand.
- Provide an honest numeric confidenceScore (integer 0 to 100) reflecting photo clarity and visual certainty.
- State clearly whether this photo shows skin clearly enough to evaluate (isSkinImage).
- Do not prescribe exact dosages; describe general over-the-counter active ingredients and advise checking the package or asking a pharmacist/doctor before using any medication.
- Always flag red-flag features (rapid growth, asymmetry, irregular borders, multiple colors, bleeding, severe pain, fever, spreading warmth, or eye/mouth involvement) as Moderate or Urgent.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'You are a careful, calm clinical education assistant specializing in plain-language dermatology guidance. You help everyday patients understand possible skin concerns seen in a photo, practical precautions to take, common over-the-counter care options (using generic ingredient names, without giving personal prescriptions or dosing), and clear signs for when to see a doctor. You never claim to provide a confirmed medical diagnosis. If the image does not clearly depict skin (or is extremely blurry/dark), set isSkinImage to false and explain politely how to retake a clearer photo.',
    input: [
      {
        type: 'image',
        mime_type: params.mimeType,
        data: params.base64Data,
      },
      {
        type: 'text',
        text: prompt,
      },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ANALYSIS_SCHEMA,
    },
    store: false,
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('No analysis was returned for this photo. Please try again with a clearer image.');
  }

  let parsed: SkinAnalysisPayload;
  try {
    parsed = JSON.parse(rawText) as SkinAnalysisPayload;
  } catch {
    throw new Error('Could not read the analysis result. Please try again.');
  }

  const numericScore = Number.isFinite(Number(parsed.confidenceScore))
    ? Math.max(0, Math.min(100, Math.round(Number(parsed.confidenceScore))))
    : parsed.confidenceLevel === 'High'
      ? 80
      : parsed.confidenceLevel === 'Moderate'
        ? 60
        : 35;

  parsed.confidenceScore = parsed.isSkinImage ? numericScore : 0;
  parsed.confidenceLevel =
    parsed.confidenceScore >= 75
      ? 'High'
      : parsed.confidenceScore >= 50
        ? 'Moderate'
        : 'Low';

  return parsed;
}
