export const GUESTBOOK_NAME_MIN = 2;
export const GUESTBOOK_NAME_MAX = 24;

export type GuestbookNameResult =
  | { ok: true; name: string }
  | { ok: false; reason: string };

// Letters and digits in any script, plus the few marks real names use.
// No dots, slashes, colons or @, so a name can never read as a link or a handle.
const ALLOWED_NAME = /^[\p{L}\p{N} '\-_!]+$/u;

// The guestbook is read aloud on a livestream, so this errs towards refusing.
// Fragments are matched after normalizeForFilter(), anywhere in the name.
const BLOCKED_FRAGMENTS = [
  "fuck",
  "shit",
  "bitch",
  "cunt",
  "cock",
  "dick",
  "pussy",
  "penis",
  "vagina",
  "whore",
  "slut",
  "bastard",
  "asshole",
  "wank",
  "twat",
  "porn",
  "rape",
  "rapist",
  "nazi",
  "hitler",
  "nigg",
  "fag",
  "retard",
  "kike",
  "spic",
  "chink",
  "tranny",
  "pedo",
  "molest",
  "kys",
  "killyourself",
] as const;

const LEET: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "8": "b",
  "!": "i",
  $: "s",
  "@": "a",
};

/** Lowercases, strips accents, undoes digit-for-letter swaps and drops separators. */
function normalizeForFilter(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[01345678!$@]/g, (ch) => LEET[ch] ?? ch)
    .replace(/[^a-z]/g, "")
    .replace(/(.)\1{2,}/g, "$1");
}

/**
 * Cleans a typed guestbook name and decides whether it can be shown.
 * Returns the display form on success; never throws.
 */
export function cleanGuestbookName(input: string): GuestbookNameResult {
  const name = input
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f​-‏‪-‮⁠-⁩﻿]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (name.length < GUESTBOOK_NAME_MIN) {
    return {
      ok: false,
      reason: `A name needs at least ${GUESTBOOK_NAME_MIN} characters. Even Bartholomew has eleven.`,
    };
  }
  if (name.length > GUESTBOOK_NAME_MAX) {
    return {
      ok: false,
      reason: `Names are limited to ${GUESTBOOK_NAME_MAX} characters. The guestbook was built in 1997.`,
    };
  }
  if (!ALLOWED_NAME.test(name)) {
    return {
      ok: false,
      reason:
        "Letters, numbers, spaces, hyphens, apostrophes, underscores and ! only. No links, no handles.",
    };
  }
  if (!/\p{L}/u.test(name)) {
    return {
      ok: false,
      reason: "A name needs at least one letter. Serial numbers are for toasters.",
    };
  }

  const flattened = normalizeForFilter(name);
  if (BLOCKED_FRAGMENTS.some((fragment) => flattened.includes(fragment))) {
    return {
      ok: false,
      reason:
        "Bartholomew has reviewed this name and declined to notarize it. Please try a different one.",
    };
  }

  return { ok: true, name };
}
