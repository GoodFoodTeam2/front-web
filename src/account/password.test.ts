import { checkPassword } from './password';

describe('mot de passe', () => {
  it.each([
    ['a'.repeat(11), 'a'.repeat(11), 'au moins 12 caractères'],
    ['a'.repeat(12), 'b'.repeat(12), 'ne correspondent pas'],
  ])('refuse %s / %s', (password, confirmation, expected) => {
    expect(checkPassword(password, confirmation)).toContain(expected);
  });

  it('accepte 12 caractères confirmés', () => {
    expect(checkPassword('a'.repeat(12), 'a'.repeat(12))).toBeUndefined();
  });
});
