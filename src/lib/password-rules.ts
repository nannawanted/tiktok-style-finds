// Règles du mot de passe : les mêmes que celles imposées par Supabase (réglage « Password requirements »),
// affichées en clair AVANT l'envoi, pour que personne ne tombe sur un message d'erreur technique en anglais.
export const MIN_PASSWORD_LENGTH = 8;

export type PasswordProblem = "length" | "lower" | "upper" | "digit";

export function passwordProblems(pw: string): PasswordProblem[] {
  const problems: PasswordProblem[] = [];
  if (pw.length < MIN_PASSWORD_LENGTH) problems.push("length");
  if (!/[a-z]/.test(pw)) problems.push("lower");
  if (!/[A-Z]/.test(pw)) problems.push("upper");
  if (!/[0-9]/.test(pw)) problems.push("digit");
  return problems;
}

/** Erreur de Supabase sur un mot de passe trop faible (message technique en anglais) ? */
export function isWeakPasswordError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "weak_password" || /password should|weak password|at least one character of each/i.test(error.message ?? "");
}
