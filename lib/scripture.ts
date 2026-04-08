// lib/scripture.ts
// Scripture reference validation using Bible API

export function extractScriptureReferences(text: string): string[] {
  // Regex pattern for scripture references
  const pattern = /\b(\d?\s?[A-Z][a-z]+)\s+(\d+):(\d+)(?:-(\d+))?\b/g;
  const matches = text.matchAll(pattern);
  const refs = Array.from(matches, m => m[0]);
  
  // Remove duplicates
  return [...new Set(refs)];
}

export async function validateScriptureReference(reference: string): Promise<boolean> {
  if (!process.env.BIBLE_API_KEY) {
    console.warn('Bible API key not configured, skipping validation');
    return true; // Skip validation if no API key
  }

  try {
    const response = await fetch(
      `https://api.scripture.api.bible/v1/bibles/de4e12af7f28f599-02/search?query=${encodeURIComponent(reference)}`,
      {
        headers: {
          'api-key': process.env.BIBLE_API_KEY,
        },
      }
    );

    if (!response.ok) {
      return false;
    }

    const data = await response.json();
    return data.data?.verses && data.data.verses.length > 0;
  } catch (error) {
    console.error('Scripture validation error:', error);
    return false;
  }
}

export async function validateAllScriptures(references: string[]): Promise<{
  valid: string[];
  invalid: string[];
}> {
  const results = await Promise.all(
    references.map(async (ref) => ({
      reference: ref,
      isValid: await validateScriptureReference(ref),
    }))
  );

  return {
    valid: results.filter(r => r.isValid).map(r => r.reference),
    invalid: results.filter(r => !r.isValid).map(r => r.reference),
  };
}

export async function getVerseText(reference: string): Promise<string | null> {
  if (!process.env.BIBLE_API_KEY) {
    return null;
  }

  try {
    const response = await fetch(
      `https://api.scripture.api.bible/v1/bibles/de4e12af7f28f599-02/search?query=${encodeURIComponent(reference)}`,
      {
        headers: {
          'api-key': process.env.BIBLE_API_KEY,
        },
      }
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return data.data?.verses?.[0]?.text || null;
  } catch (error) {
    console.error('Verse fetch error:', error);
    return null;
  }
}
