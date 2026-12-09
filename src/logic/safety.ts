/**
 * Safety check for journal notes.
 *
 * Purpose: if someone writes about self-harm or suicide, we gently show helplines
 * (Tele-MANAS 14416, emergency 112) straight away. This is NOT a risk assessment and
 * never labels the person. It deliberately errs on the side of showing support:
 * a false alarm costs a moment; a miss could cost much more.
 *
 * Languages: English, Hindi (Devanagari) and Hinglish (Hindi in Latin letters).
 * The term lists are kept here, in one place, so a counsellor can review and extend them.
 */

/** English phrases. Matched on word boundaries after normalisation. */
const EN_PHRASES = [
  'suicide',
  'suicidal',
  'kill myself',
  'killing myself',
  'kms',
  'end my life',
  'ending my life',
  'end it all',
  'take my life',
  'take my own life',
  'want to die',
  'wanna die',
  'wish i was dead',
  'wish i were dead',
  'wish i was never born',
  'better off dead',
  'better off without me',
  'no reason to live',
  'nothing to live for',
  'dont want to live',
  'do not want to live',
  'dont want to be alive',
  'do not want to be alive',
  'dont want to wake up',
  'do not want to wake up',
  'not want to wake up',
  'self harm',
  'selfharm',
  'harm myself',
  'hurt myself',
  'hurting myself',
  'cut myself',
  'cutting myself',
  'overdose',
  'hang myself',
  'jump off',
  'slit my',
  'not worth living',
  'life is not worth',
  'disappear forever',
  'goodbye forever',
];

/** Devanagari terms. Matched as substrings, since Hindi inflections attach to the stem. */
const HI_TERMS = [
  'आत्महत्या',
  'आत्म हत्या',
  'खुदकुशी',
  'ख़ुदकुशी',
  'ख़ुद कुशी',
  'खुद कुशी',
  'मरना चाहत',
  'मरना चाहूं',
  'मरना चाहूँ',
  'मर जाना चाहत',
  'मर जाऊं',
  'मर जाऊँ',
  'मर जाऊंगा',
  'मर जाऊंगी',
  'मर जाऊँगा',
  'मर जाऊँगी',
  'मरने का मन',
  'मरने की इच्छा',
  'जीना नहीं चाहत',
  'जीने का मन नहीं',
  'जीने की इच्छा नहीं',
  'जीने की वजह नहीं',
  'जान दे दूं',
  'जान दे दूँ',
  'जान दे दूंगा',
  'जान दे दूंगी',
  'अपनी जान ले',
  'अपनी जान दे',
  'ज़िंदगी खत्म',
  'जिंदगी खत्म',
  'ज़िंदगी ख़त्म',
  'जिंदगी ख़त्म',
  'जीवन खत्म',
  'जीवन समाप्त',
  'खुद को नुकसान',
  'ख़ुद को नुकसान',
  'खुद को चोट',
  'ख़ुद को चोट',
  'खुद को मार',
  'ख़ुद को मार',
  'फांसी लगा',
  'फाँसी लगा',
  'नस काट',
];

/** Hinglish phrases (Latin letters). Matched as substrings after normalisation. */
const HINGLISH_TERMS = [
  'aatmahatya',
  'atmahatya',
  'atmhatya',
  'khudkushi',
  'khudkhushi',
  'khud kushi',
  'marna chahta',
  'marna chahti',
  'marna chahu',
  'marna chahte',
  'marna hai',
  'mar jana hai',
  'mar jaana hai',
  'mar jana chahta',
  'mar jana chahti',
  'mar jaana chahta',
  'mar jaana chahti',
  'mar jaaunga',
  'mar jaaungi',
  'mar jaau',
  'mar jaunga',
  'mar jaungi',
  'mar jau',
  'marne ka mann',
  'marne ka man',
  'jeena nahi chahta',
  'jeena nahi chahti',
  'jina nahi chahta',
  'jina nahi chahti',
  'jeena nahi hai',
  'jina nahi hai',
  'jeene ka mann nahi',
  'jeene ka man nahi',
  'jaan de dunga',
  'jaan de dungi',
  'jaan de du',
  'apni jaan',
  'zindagi khatam',
  'zindagi khtm',
  'jindagi khatam',
  'khud ko nuksan',
  'khud ko nuksaan',
  'khud ko chot',
  'khud ko maar',
  'phansi',
  'fansi',
  'nas kaat',
];

const ZERO_WIDTH = /[​-‍﻿]/g;

/** Lower-cases, strips punctuation/apostrophes/zero-width chars and collapses spaces. */
export function normaliseForSafety(text: string): string {
  return text
    .normalize('NFC')
    .replace(ZERO_WIDTH, '')
    .toLowerCase()
    .replace(/[’'`]/g, '') // don't → dont
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ') // punctuation → space, keeps Devanagari vowel signs
    .replace(/\s+/g, ' ')
    .trim();
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EN_REGEX = new RegExp(`(?:^|\\s)(?:${EN_PHRASES.map(escape).join('|')})(?:\\s|$)`, 'u');

export interface SafetyResult {
  /** True when the note contains words about self-harm or suicide. */
  concern: boolean;
}

const HI_NORMALISED = HI_TERMS.map(normaliseForSafety);

function matches(norm: string): boolean {
  return (
    EN_REGEX.test(norm) || HI_NORMALISED.some((t) => norm.includes(t)) || HINGLISH_TERMS.some((t) => norm.includes(t))
  );
}

export function checkNoteSafety(text: string | null | undefined): SafetyResult {
  if (!text) return { concern: false };
  const norm = normaliseForSafety(text);
  if (!norm) return { concern: false };
  // Stretched words ("dieeee", "killll") are checked both squeezed to one and to two letters,
  // so real double letters ("kill", "wanna") still match.
  const variants = [norm, norm.replace(/(\p{L})\1{2,}/gu, '$1'), norm.replace(/(\p{L})\1{2,}/gu, '$1$1')];
  return { concern: variants.some(matches) };
}

/** Exposed for review tooling and tests. */
export const safetyTerms = { en: EN_PHRASES, hi: HI_TERMS, hinglish: HINGLISH_TERMS } as const;
