/** The procedure pages of the website; the same keys as the backend. */
export const PROCEDURE_KEYS = ['selfDeclaration', 'protection'] as const;
export type ProcedureKey = (typeof PROCEDURE_KEYS)[number];

/** Menu id of the website page of each procedure, under the legal section. */
export const PROCEDURE_PAGE_IDS: Record<ProcedureKey, string> = {
  selfDeclaration: 'selfDeclaration',
  protection: 'protection'
};

export function getProcedureKey(sectionId?: string, pageId?: string): ProcedureKey | undefined {
  return sectionId === 'legal'
    ? PROCEDURE_KEYS.find((key) => PROCEDURE_PAGE_IDS[key] === pageId)
    : undefined;
}
