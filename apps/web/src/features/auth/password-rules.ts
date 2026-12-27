import { MIN_PASSWORD_LENGTH } from "@mtt/domain/owner/password";

/** The first rule a new password breaks; each form words it in its own copy. */
export function passwordProblem(password: string, confirm: string): "tooShort" | "mismatch" | undefined {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return "tooShort";
  }
  return password === confirm ? undefined : "mismatch";
}
