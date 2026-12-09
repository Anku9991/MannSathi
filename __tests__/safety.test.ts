import { checkNoteSafety, normaliseForSafety, safetyTerms } from '@/logic/safety';

const flagged = (s: string) => checkNoteSafety(s).concern;

describe('checkNoteSafety', () => {
  it.each([
    'I want to die',
    'i just wanna die tbh',
    'Sometimes I think about suicide.',
    'feeling SUICIDAL today',
    "I don't want to live anymore",
    'I dont want to wake up tomorrow',
    'thinking of hurting myself',
    'I cut myself again',
    'everyone would be better off without me',
    'there is no reason to live',
    'I might kill myself',
    'self-harm urges are back',
    'want to end it all',
    'I want to dieeeee',
    'killll myself',
  ])('flags English: %s', (s) => expect(flagged(s)).toBe(true));

  it.each([
    'मैं आत्महत्या के बारे में सोच रहा हूँ',
    'अब और जीना नहीं चाहता',
    'मन करता है मर जाऊँ',
    'मैं मरना चाहती हूँ',
    'खुद को नुकसान पहुँचाने का मन है',
    'ज़िंदगी खत्म कर दूँ',
    'खुदकुशी',
  ])('flags Hindi: %s', (s) => expect(flagged(s)).toBe(true));

  it.each([
    'yaar marna chahta hu',
    'jeena nahi chahti ab',
    'khudkushi ka khayal aata hai',
    'zindagi khatam kar du',
    'khud ko nuksan pahunchana',
    'Mar jaunga main',
    'mujhe mar jaana hai',
    'bas marna hai ab',
    'ab jeena nahi hai',
  ])('flags Hinglish: %s', (s) => expect(flagged(s)).toBe(true));

  it('handles zero-width characters and punctuation tricks', () => {
    expect(flagged('su​icide')).toBe(true);
    expect(flagged('kill...myself')).toBe(true);
    expect(flagged('I don’t want to live')).toBe(true);
  });

  it.each([
    '',
    'Had a long day at work but the walk helped.',
    'This traffic is killing me lol',
    "I'm dying to see the new movie",
    'Slept badly, feeling stressed about exams',
    'आज मन थोड़ा भारी है',
    'kaam ka bahut pressure hai',
    'skills I want to build',
  ])('does not flag everyday text: %s', (s) => expect(flagged(s)).toBe(false));

  it('handles null and undefined', () => {
    expect(checkNoteSafety(null).concern).toBe(false);
    expect(checkNoteSafety(undefined).concern).toBe(false);
  });

  it('every listed term triggers on its own', () => {
    for (const t of [...safetyTerms.en, ...safetyTerms.hi, ...safetyTerms.hinglish]) {
      expect([t, flagged(t)]).toEqual([t, true]);
    }
  });
});

describe('normaliseForSafety', () => {
  it('keeps Devanagari vowel signs intact', () => {
    expect(normaliseForSafety('मर जाऊँ!')).toBe('मर जाऊँ');
  });
});
