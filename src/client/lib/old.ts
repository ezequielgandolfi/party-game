/** What Chrome 69 lacks. The first import of each page, because some modules need it while they load. */
Object.fromEntries ??= (entries: Iterable<readonly [PropertyKey, unknown]>) => {
  const made: Record<PropertyKey, unknown> = {};
  for (const [key, value] of entries) made[key] = value;
  return made;
};
