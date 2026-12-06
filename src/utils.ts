export function isEarlierVersion(
  versionA: string | undefined,
  versionB: string | undefined,
): boolean {
  if (versionA === undefined) {
    return versionB !== undefined;
  }

  if (versionB === undefined) {
    return false;
  }

  const cleanA = versionA.replace(/^v/i, "").split(/[-+]/)[0];
  const cleanB = versionB.replace(/^v/i, "").split(/[-+]/)[0];

  const partsA = cleanA.split(".").map(Number);
  const partsB = cleanB.split(".").map(Number);

  const maxLength = Math.max(partsA.length, partsB.length);

  for (let i = 0; i < maxLength; i++) {
    const numA = partsA[i] ?? 0;
    const numB = partsB[i] ?? 0;

    if (numA < numB) return true;
    if (numA > numB) return false;
  }

  return false;
}
