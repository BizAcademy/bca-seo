const expectedNames = [
  'JWT_SECRET', 'DB_USER', 'DB_NAME', 'DB_HOST', 'DB_PORT', 'DB_PASSWORD',
] as const;

function normalizeName(name: string): string {
  return name.replace(/[\s\p{Cf}]/gu, '').toUpperCase();
}

function visibleName(name: string): string {
  return Array.from(name, (character) => {
    const point = character.codePointAt(0)!;
    return point >= 0x21 && point <= 0x7e
      ? character
      : `\\u{${point.toString(16)}}`;
  }).join('');
}

// Diagnose the actual application process, not a separate CLI process.
// Never include values, credentials, value lengths, or unrelated variables.
// Similar names are reported, not automatically accepted or renamed.
export function environmentDiagnostic(env: NodeJS.ProcessEnv = process.env): string {
  const actualNames = Object.keys(env);
  const variables = Object.fromEntries(expectedNames.map((name) => {
    const value = env[name];
    const state = value === undefined ? 'absente'
      : value === '' ? 'vide'
      : value.trim() === '' ? 'espaces_uniquement'
      : 'presente';
    return [name, state];
  }));
  const similarNames = Object.fromEntries(expectedNames.flatMap((expected) => {
    const matches = actualNames
      .filter((name) => name !== expected && normalizeName(name) === expected)
      .slice(0, 10)
      .map(visibleName);
    return matches.length ? [[expected, matches]] : [];
  }));
  return `[BCA_ENV_DIAGNOSTIC] ${JSON.stringify({
    variables,
    noms_similaires: similarNames,
  })}`;
}
