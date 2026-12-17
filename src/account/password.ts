export const PASSWORD_MIN_LENGTH = 12;

export function checkPassword(password: string, confirmation: string) {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`;
  }
  if (password !== confirmation)
    return 'Les deux mots de passe ne correspondent pas.';
}
