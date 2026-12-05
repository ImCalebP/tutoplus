export const SCHOOL_LEVEL_GROUPS = [
    { label: 'Préscolaire', levels: ['Maternelle 4 ans', 'Maternelle 5 ans'] },
    { label: 'Primaire', levels: ['Primaire — 1re année', 'Primaire — 2e année', 'Primaire — 3e année', 'Primaire — 4e année', 'Primaire — 5e année', 'Primaire — 6e année'] },
    { label: 'Secondaire', levels: ['Secondaire 1', 'Secondaire 2', 'Secondaire 3', 'Secondaire 4', 'Secondaire 5'] },
    { label: 'CÉGEP', levels: ['CÉGEP — 1re année', 'CÉGEP — 2e année', 'CÉGEP — 3e année'] },
    { label: 'Autres parcours', levels: ['Formation générale aux adultes', 'Autre parcours scolaire'] },
];

export type AcademicDetails = { schoolLevel: string | null; subjects: string | null; notes: string | null };
export type AcademicRecord = { school_level?: string | null; subjects?: string | null; specifications?: string | null };

// Temporary, versioned storage in the existing text column when the additive migration
// has not yet been applied. Never rewrite existing requests or account/profile records.
const LEGACY_PREFIX = '[tutoplus:academic:v1]\n';

export function isValidAcademicDetails(schoolLevel: string, subjects: string): boolean {
    return SCHOOL_LEVEL_GROUPS.some(group => group.levels.includes(schoolLevel))
        && subjects.trim().length > 0 && subjects.trim().length <= 500;
}

export function readAcademicDetails(record: AcademicRecord): AcademicDetails {
    let schoolLevel: string | null = null;
    let subjects: string | null = null;
    let notes = record.specifications ?? null;
    if (notes?.startsWith(LEGACY_PREFIX)) {
        try {
            const parsed: unknown = JSON.parse(notes.slice(LEGACY_PREFIX.length));
            if (parsed && typeof parsed === 'object' && 'schoolLevel' in parsed && 'subjects' in parsed && 'notes' in parsed
                && typeof parsed.schoolLevel === 'string' && typeof parsed.subjects === 'string'
                && (parsed.notes === null || typeof parsed.notes === 'string')) {
                schoolLevel = parsed.schoolLevel;
                subjects = parsed.subjects;
                notes = parsed.notes;
            }
        } catch {
            // Malformed/older text must stay visible rather than making the record unusable.
        }
    }
    return {
        schoolLevel: record.school_level?.trim() || schoolLevel,
        subjects: record.subjects?.trim() || subjects,
        notes,
    };
}

type InsertError = { code?: string; message?: string };
export async function insertRequestWithAcademicDetails<T extends { error: InsertError | null }>(
    insert: (payload: Record<string, unknown>) => PromiseLike<T>,
    payload: Record<string, unknown>,
    academic: { schoolLevel: string; subjects: string },
): Promise<T> {
    const schoolLevel = academic.schoolLevel.trim();
    const subjects = academic.subjects.trim();
    if (!isValidAcademicDetails(schoolLevel, subjects)) throw new Error('Précisez le niveau scolaire et les matières à travailler.');

    const result = await insert({ ...payload, school_level: schoolLevel, subjects });
    // Retry only a rejected insert caused by these absent columns; never retry an
    // authentication, network, constraint, or permissions error (avoids duplicate writes).
    if (!result.error || !['PGRST204', '42703'].includes(result.error.code ?? '')
        || !/\b(school_level|subjects)\b/.test(result.error.message ?? '')) return result;

    return await insert({
        ...payload,
        specifications: LEGACY_PREFIX + JSON.stringify({
            schoolLevel,
            subjects,
            notes: typeof payload.specifications === 'string' ? payload.specifications : null,
        }),
    });
}
