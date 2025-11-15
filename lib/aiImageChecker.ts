const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_MODEL = process.env.OPENAI_VISION_MODEL ?? 'gpt-4o-mini';

export type ModerationFlag = 'ok' | 'low_confidence' | 'category_mismatch';

export interface ImageCheckResult {
  ai_label: string;
  ai_confidence: number;
  similarity: number;
  flag: ModerationFlag;
}

interface ModelResponsePayload {
  ai_label?: string;
  ai_confidence?: number;
  similarity_to_claimed_category?: number;
}

function ensureEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const extractJson = (raw: string): ModelResponsePayload => {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const jsonMatch = trimmed.match(/\{[\s\S]*\}$/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Failed to parse JSON from model response.');
  }
};

const normalizeScore = (value: number | undefined | null): number => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 0;
  }
  if (value > 1) {
    return Math.min(value / 100, 1);
  }
  return Math.min(Math.max(value, 0), 1);
};

export const determineModerationFlag = (
  aiConfidence: number,
  similarity: number
): ModerationFlag => {
  if (aiConfidence >= 0.7 && similarity >= 0.7) {
    return 'ok';
  }

  if (
    (aiConfidence >= 0.4 && aiConfidence < 0.7) ||
    (similarity >= 0.4 && similarity < 0.7)
  ) {
    return 'low_confidence';
  }

  return 'category_mismatch';
};

export async function getImageCategoryPrediction(
  imageBuffer: Buffer,
  claimedCategory: string
): Promise<ImageCheckResult> {
  const apiKey = ensureEnv('OPENAI_API_KEY');
  const model = DEFAULT_MODEL;
  const base64Image = imageBuffer.toString('base64');

  const body = {
    model,
    messages: [
      {
        role: 'system',
        content:
          'You are an assistant tasked with validating food donation photos. Always return JSON with ai_label, ai_confidence (0-1), and similarity_to_claimed_category (0-1).',
      },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Claimed category: ${claimedCategory}. Describe what you see and rate how similar it is to the claimed category.`,
          },
          {
            type: 'image_url',
            image_url: {
              url: `data:image/jpeg;base64,${base64Image}`,
            },
          },
        ],
      },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'image_category_evaluation',
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            ai_label: { type: 'string' },
            ai_confidence: { type: 'number', minimum: 0, maximum: 1 },
            similarity_to_claimed_category: {
              type: 'number',
              minimum: 0,
              maximum: 1,
            },
          },
          required: ['ai_label', 'ai_confidence', 'similarity_to_claimed_category'],
        },
      },
    },
  };

  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const content =
    data?.choices?.[0]?.message?.content ??
    data?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;

  if (typeof content !== 'string') {
    throw new Error('Unexpected response format from AI model.');
  }

  const parsed = extractJson(content);

  const aiConfidence = normalizeScore(parsed.ai_confidence);
  const similarity = normalizeScore(parsed.similarity_to_claimed_category);

  const flag = determineModerationFlag(aiConfidence, similarity);

  return {
    ai_label: parsed.ai_label ?? 'unknown',
    ai_confidence: aiConfidence,
    similarity,
    flag,
  };
}
