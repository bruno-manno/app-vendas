const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 80;

export function isValidPublicSlug(value: string) {
  if (!value) return false;
  if (value.length > MAX_SLUG_LENGTH) return false;
  return SLUG_REGEX.test(value);
}
