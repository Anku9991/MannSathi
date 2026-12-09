/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  MannSaathi supportive messages — FOR COUNSELLOR REVIEW
 * ─────────────────────────────────────────────────────────────────────────────
 *  Every caring / supportive / safety message the app shows is in this one file,
 *  in English and Hindi side by side, so a mental-health professional can review it.
 *  (Plain UI labels such as "Continue" live in src/i18n/*.json.)
 *
 *  Writing rules:
 *   • Warm, non-judgemental, second person, short sentences.
 *   • No diagnosis or clinical labels ("you have depression/anxiety").
 *   • No promises or medical claims ("this will cure", "this treats").
 *   • Validate first, then offer one small, optional step.
 *   • Any risk → point to Tele-MANAS 14416 (free, 24x7) and 112.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import type { PatternId } from '@/logic/insights';
import type { ActionId, Tone } from '@/logic/mood';
import type { Language } from '@/store/settings';

export type Bilingual = { en: string; hi: string };

export const pick = (m: Bilingual, lang: Language): string => m[lang] ?? m.en;

/** Shown on the Result screen, chosen from the check-in answers (see logic/mood.ts). */
export const resultMessages: Record<Tone, { title: Bilingual; body: Bilingual }> = {
  heavy: {
    title: { en: 'That sounds like a lot to carry', hi: 'लगता है आप बहुत कुछ झेल रहे हैं' },
    body: {
      en: 'Feeling low and under pressure at the same time is hard. You don’t have to sort it all out today. Talking to someone you trust, or a counsellor, can make it feel a little lighter.',
      hi: 'एक साथ उदासी और दबाव महसूस करना मुश्किल होता है। आज ही सब कुछ सुलझाना ज़रूरी नहीं। किसी भरोसेमंद व्यक्ति या काउंसलर से बात करने से बोझ थोड़ा हल्का लग सकता है।',
    },
  },
  low: {
    title: { en: 'Thank you for being honest', hi: 'सच बताने के लिए शुक्रिया' },
    body: {
      en: 'Some days feel heavier than others, and that’s okay. Be gentle with yourself today. A small step — a glass of water, a few slow breaths, a message to a friend — still counts.',
      hi: 'कुछ दिन दूसरों से भारी लगते हैं, और यह ठीक है। आज अपने साथ नरमी से पेश आइए। एक छोटा कदम — एक गिलास पानी, कुछ धीमी साँसें, किसी दोस्त को एक मैसेज — भी मायने रखता है।',
    },
  },
  stressed: {
    title: { en: 'Let’s ease some of that pressure', hi: 'चलिए, थोड़ा दबाव कम करते हैं' },
    body: {
      en: 'Stress shows up in the body as well as the mind. A couple of minutes of slow breathing can help your body settle. Then pick just one thing to focus on next.',
      hi: 'तनाव सिर्फ़ मन में नहीं, शरीर में भी महसूस होता है। दो मिनट की धीमी साँसें शरीर को शांत करने में मदद कर सकती हैं। फिर आगे के लिए बस एक काम चुनिए।',
    },
  },
  tired: {
    title: { en: 'Running on low energy', hi: 'ऊर्जा थोड़ी कम लग रही है' },
    body: {
      en: 'A rough night can colour the whole day. Try to keep today simple, take short breaks, and give yourself a calm wind-down tonight.',
      hi: 'रात की अधूरी नींद पूरे दिन पर असर डाल सकती है। आज के काम सरल रखिए, बीच-बीच में छोटे ब्रेक लीजिए, और आज रात सोने से पहले खुद को शांत होने का समय दीजिए।',
    },
  },
  okay: {
    title: { en: 'A steady kind of day', hi: 'एक सामान्य-सा दिन' },
    body: {
      en: 'Not great, not bad — that’s a normal part of life. Noticing how you feel is already a good habit. Is there one small thing that could make today a little better?',
      hi: 'न बहुत अच्छा, न बुरा — यह ज़िंदगी का सामान्य हिस्सा है। अपनी भावनाओं पर ध्यान देना अपने आप में एक अच्छी आदत है। क्या कोई छोटी चीज़ है जो आज को थोड़ा बेहतर बना सके?',
    },
  },
  good: {
    title: { en: 'Good to hear', hi: 'यह सुनकर अच्छा लगा' },
    body: {
      en: 'It’s worth pausing to notice the good moments. What helped today? Remembering it can be useful on harder days.',
      hi: 'अच्छे पलों पर रुककर ध्यान देना अच्छा होता है। आज किस चीज़ ने मदद की? इसे याद रखना मुश्किल दिनों में काम आ सकता है।',
    },
  },
  great: {
    title: { en: 'Lovely — enjoy this feeling', hi: 'बहुत बढ़िया — इस एहसास का आनंद लीजिए' },
    body: {
      en: 'You’re feeling good and calm today. Savour it, and maybe share a bit of that warmth with someone else.',
      hi: 'आज आप अच्छा और शांत महसूस कर रहे हैं। इसका आनंद लीजिए, और हो सके तो यह गर्मजोशी किसी और के साथ भी बाँटिए।',
    },
  },
};

/** Extra line added when sleep was poor (and the tone isn't already about tiredness). */
export const poorSleepNote: Bilingual = {
  en: 'You also mentioned poor sleep. Rest affects mood a lot, so tonight, try a calm sound and a screen-free wind-down.',
  hi: 'आपने यह भी बताया कि नींद अच्छी नहीं हुई। आराम का मूड पर बड़ा असर होता है, इसलिए आज रात कोई शांत आवाज़ सुनें और सोने से पहले स्क्रीन से दूरी रखें।',
};

/** Suggested actions on the Result screen. */
export const actionMessages: Record<ActionId, { title: Bilingual; body: Bilingual }> = {
  talk: {
    title: { en: 'Talk to a counsellor', hi: 'काउंसलर से बात करें' },
    body: {
      en: 'Free, confidential support is a call away — Tele-MANAS 14416, any time.',
      hi: 'मुफ़्त और गोपनीय मदद बस एक कॉल दूर है — टेली-मानस 14416, कभी भी।',
    },
  },
  breathe: {
    title: { en: 'Breathe for 2 minutes', hi: '2 मिनट साँस का अभ्यास' },
    body: { en: 'Slow, guided breathing to help your body settle.', hi: 'शरीर को शांत करने के लिए धीमी, निर्देशित साँसें।' },
  },
  sleepSounds: {
    title: { en: 'Sleep sounds tonight', hi: 'आज रात नींद की आवाज़ें' },
    body: { en: 'Soft rain or ocean with a sleep timer.', hi: 'स्लीप टाइमर के साथ हल्की बारिश या समुद्र की आवाज़।' },
  },
  calmSounds: {
    title: { en: 'A calm sound break', hi: 'शांत आवाज़ों के साथ एक ब्रेक' },
    body: { en: 'Five minutes with forest sounds or soft piano.', hi: 'जंगल की आवाज़ों या हल्के पियानो के साथ पाँच मिनट।' },
  },
  connect: {
    title: { en: 'Reach out to someone', hi: 'किसी अपने से बात करें' },
    body: {
      en: 'A short message to a friend or family member can help you feel less alone.',
      hi: 'किसी दोस्त या परिवार वाले को एक छोटा-सा मैसेज भी अकेलापन कम कर सकता है।',
    },
  },
  journal: {
    title: { en: 'Write one line', hi: 'एक पंक्ति लिखें' },
    body: { en: 'What is one thing on your mind right now?', hi: 'इस समय आपके मन में कौन-सी एक बात है?' },
  },
  movement: {
    title: { en: 'Move a little', hi: 'थोड़ा चलें-फिरें' },
    body: {
      en: 'A 10-minute walk or a gentle stretch can lift your energy.',
      hi: '10 मिनट की सैर या हल्की स्ट्रेचिंग से ऊर्जा बढ़ सकती है।',
    },
  },
  gratitude: {
    title: { en: 'Notice what went well', hi: 'जो अच्छा हुआ, उस पर ध्यान दें' },
    body: { en: 'Name one thing you’re thankful for today.', hi: 'आज की एक ऐसी बात सोचिए जिसके लिए आप आभारी हैं।' },
  },
  rest: {
    title: { en: 'Plan an early night', hi: 'आज जल्दी सोने की योजना बनाएँ' },
    body: {
      en: 'Dim the lights and put the phone away 30 minutes before bed.',
      hi: 'सोने से 30 मिनट पहले रोशनी धीमी करें और फ़ोन दूर रख दें।',
    },
  },
};

/** Prominent card on the Result screen when mood is low or stress is 4+. */
export const counsellorPrompt = {
  title: { en: 'You don’t have to handle this alone', hi: 'आपको यह सब अकेले नहीं संभालना है' },
  body: {
    en: 'Talking to a trained counsellor can help. It’s free, confidential and available in Hindi and English.',
    hi: 'प्रशिक्षित काउंसलर से बात करना मदद कर सकता है। यह मुफ़्त, गोपनीय है और हिन्दी व अंग्रेज़ी में उपलब्ध है।',
  },
} satisfies Record<string, Bilingual>;

/**
 * Safety support screen — shown immediately when a journal note mentions self-harm or suicide.
 * Calm, direct, no alarm language, no judgement. Helplines first.
 */
export const safetyMessages = {
  title: { en: 'We’re glad you wrote this down', hi: 'हमें खुशी है कि आपने यह लिखा' },
  body: {
    en: 'It sounds like you might be going through something really painful. You deserve support right now, and you don’t have to face this alone. Trained counsellors are ready to listen — any time, free of cost.',
    hi: 'लगता है आप किसी बहुत दर्दनाक दौर से गुज़र रहे हैं। आप इसी समय सहारे के हक़दार हैं, और आपको इसका सामना अकेले नहीं करना है। प्रशिक्षित काउंसलर सुनने के लिए तैयार हैं — कभी भी, बिना किसी शुल्क के।',
  },
  teleManasTitle: { en: 'Talk to someone now', hi: 'अभी किसी से बात करें' },
  teleManasBody: {
    en: 'Free, confidential, 24x7 · Government of India mental health helpline',
    hi: 'मुफ़्त, गोपनीय, 24x7 · भारत सरकार की मानसिक स्वास्थ्य हेल्पलाइन',
  },
  emergencyTitle: { en: 'Call 112 if you are in danger', hi: 'ख़तरे में हों तो 112 पर कॉल करें' },
  emergencyBody: {
    en: 'If you might act on these thoughts, please call now or go to the nearest hospital.',
    hi: 'अगर आपको लगता है कि आप इन विचारों पर अमल कर सकते हैं, तो कृपया अभी कॉल करें या नज़दीकी अस्पताल जाएँ।',
  },
  trustedPerson: {
    en: 'If you can, tell someone you trust how you are feeling, and stay with them for now.',
    hi: 'हो सके तो किसी भरोसेमंद व्यक्ति को बताइए कि आप कैसा महसूस कर रहे हैं, और अभी उनके साथ रहिए।',
  },
  groundingTitle: { en: 'Right now, try this', hi: 'अभी के लिए, यह आज़माएँ' },
  groundingBody: {
    en: 'Put both feet on the floor. Breathe in slowly for 4, out for 6. Name 3 things you can see around you.',
    hi: 'दोनों पैर ज़मीन पर रखिए। 4 गिनती तक धीरे से साँस लें, 6 तक छोड़ें। अपने आसपास दिखने वाली 3 चीज़ों के नाम लीजिए।',
  },
  continue: { en: 'I’m safe right now — continue', hi: 'मैं अभी सुरक्षित हूँ — आगे बढ़ें' },
  inlineNotice: {
    en: 'If you’re having thoughts of hurting yourself, you can talk to someone right now.',
    hi: 'अगर आपके मन में खुद को नुकसान पहुँचाने के विचार आ रहे हैं, तो आप अभी किसी से बात कर सकते हैं।',
  },
} satisfies Record<string, Bilingual>;

/** Insights alert when mood has been low for 3 or more days in a row (Phase 4). */
export const lowMoodStreakMessage = {
  title: { en: 'The last few days have been hard', hi: 'पिछले कुछ दिन मुश्किल रहे हैं' },
  body: {
    en: 'Your mood has been low for {{days}} days in a row. That’s a lot to go through. Talking to a counsellor could really help — it’s free and confidential.',
    hi: 'पिछले {{days}} दिनों से आपका मूड लगातार कम रहा है। यह आसान नहीं है। किसी काउंसलर से बात करना सच में मदद कर सकता है — यह मुफ़्त और गोपनीय है।',
  },
} satisfies Record<string, Bilingual>;

/** Gentle card on Home while the low-mood run continues (links to Insights / Help). */
export const lowMoodHomeNudge = {
  title: { en: 'Checking in on you', hi: 'आपका हालचाल पूछ रहे हैं' },
  body: {
    en: 'The past few days have felt heavy. Would talking to someone help today?',
    hi: 'पिछले कुछ दिन भारी लगे हैं। क्या आज किसी से बात करना मदद करेगा?',
  },
} satisfies Record<string, Bilingual>;

/**
 * Insights patterns (see logic/insights.ts → findPatterns). They describe the person's own
 * check-ins only, use soft words ("often", "tends to"), and always end with a small idea.
 * {{percent}} and {{weekday}} are filled in by the app.
 */
export const patternMessages: Record<PatternId, Bilingual> = {
  lowMoodAfterPoorSleep: {
    en: 'On days after poor sleep, your mood was low {{percent}}% of the time. A calmer wind-down might be worth trying.',
    hi: 'कम नींद वाली रातों के बाद, {{percent}}% दिनों में आपका मूड कम रहा। सोने से पहले थोड़ा शांत समय बिताना आज़माने लायक हो सकता है।',
  },
  betterMoodAfterGoodSleep: {
    en: 'Your mood tends to be brighter after a good night’s sleep. Protecting your sleep seems to help you.',
    hi: 'अच्छी नींद के बाद आपका मूड अक्सर बेहतर रहता है। लगता है अच्छी नींद आपके लिए मददगार है।',
  },
  stressLowersMood: {
    en: 'High-stress days often come with a lower mood for you. A short breathing break on busy days may help.',
    hi: 'ज़्यादा तनाव वाले दिनों में अक्सर आपका मूड भी कम रहता है। व्यस्त दिनों में साँस का छोटा-सा ब्रेक मदद कर सकता है।',
  },
  calmDaysBetter: {
    en: 'On days you took time to breathe or listen to calm sounds, your mood tended to be better.',
    hi: 'जिन दिनों आपने साँस के अभ्यास या शांत आवाज़ों के लिए समय निकाला, उन दिनों आपका मूड अक्सर बेहतर रहा।',
  },
  hardWeekday: {
    en: '{{weekday}}s often feel harder for you. Planning something kind for yourself that day might help.',
    hi: '{{weekday}} का दिन अक्सर आपके लिए थोड़ा मुश्किल रहता है। उस दिन अपने लिए कुछ अच्छा प्लान करना मदद कर सकता है।',
  },
};

/** Companion band: stress chip wording. Always a hint, never a medical reading. */
export const bandMessages = {
  calm: { en: 'Your body seems calm', hi: 'आपका शरीर शांत लग रहा है' },
  moderate: { en: 'A little more tension than usual', hi: 'सामान्य से थोड़ा ज़्यादा तनाव' },
  high: {
    en: 'More tension than usual — a few slow breaths may help',
    hi: 'सामान्य से ज़्यादा तनाव — कुछ धीमी साँसें मदद कर सकती हैं',
  },
  note: {
    en: 'Estimated from your heart-rate variability compared with your own usual. A wellbeing hint, not a medical reading.',
    hi: 'आपके हार्ट-रेट वेरिएबिलिटी की तुलना आपके अपने सामान्य स्तर से करके अनुमान लगाया गया है। यह सेहत से जुड़ा एक संकेत है, कोई मेडिकल रीडिंग नहीं।',
  },
} satisfies Record<string, Bilingual>;

/** Small encouragement on Home after a check-in today. */
export const checkedInToday: Bilingual = {
  en: 'You’ve checked in today. Well done for taking a minute for yourself.',
  hi: 'आपने आज चेक-इन कर लिया है। अपने लिए एक मिनट निकालने के लिए शाबाश।',
};

/**
 * AI companion (Phase 6, optional). The fixed lines the app itself shows around the chat.
 * The guidance given to the AI is in src/content/companionPrompt.ts (also for review).
 */
export const companionMessages = {
  introTitle: { en: 'Talk it through', hi: 'मन की बात कहिए' },
  introBody: {
    en: 'A gentle AI companion you can write to when something is on your mind. It listens, helps you sort your thoughts and suggests small next steps.',
    hi: 'एक सौम्य AI साथी, जिसे आप तब लिख सकते हैं जब मन में कुछ चल रहा हो। यह सुनता है, विचारों को सुलझाने में मदद करता है और छोटे-छोटे अगले कदम सुझाता है।',
  },
  notCounsellor: {
    en: 'It’s an AI, not a counsellor or doctor. It can make mistakes, and it can’t help in an emergency.',
    hi: 'यह एक AI है, काउंसलर या डॉक्टर नहीं। इससे गलती हो सकती है, और यह आपात स्थिति में मदद नहीं कर सकता।',
  },
  whatIsSent: {
    en: 'Only the messages you type in this chat are sent to the MannSaathi server to get a reply. Your name, notes and voice notes are never sent.',
    hi: 'जवाब पाने के लिए केवल वही संदेश MannSaathi सर्वर पर भेजे जाते हैं जो आप इस चैट में लिखते हैं। आपका नाम, नोट्स और वॉइस नोट्स कभी नहीं भेजे जाते।',
  },
  notKept: {
    en: 'The chat isn’t saved — not on the server, not on this phone. It disappears when you close the app or tap Clear.',
    hi: 'चैट सेव नहीं होती — न सर्वर पर, न इस फ़ोन पर। ऐप बंद करने या ‘साफ़ करें’ दबाने पर यह मिट जाती है।',
  },
  safetyFirst: {
    en: 'If you write about wanting to hurt yourself, that message stays on your phone and we show you people who can help right away.',
    hi: 'अगर आप खुद को नुकसान पहुँचाने के बारे में लिखते हैं, तो वह संदेश आपके फ़ोन पर ही रहता है और हम तुरंत आपको ऐसे लोगों से जोड़ते हैं जो मदद कर सकते हैं।',
  },
  greeting: {
    en: 'Hi, I’m here to listen. What’s on your mind today? You can write in English, Hindi or Hinglish.',
    hi: 'नमस्ते, मैं सुनने के लिए यहाँ हूँ। आज मन में क्या चल रहा है? आप हिन्दी, अंग्रेज़ी या हिंग्लिश में लिख सकते हैं।',
  },
  greetingWithName: {
    en: 'Hi {{name}}, I’m here to listen. What’s on your mind today? You can write in English, Hindi or Hinglish.',
    hi: 'नमस्ते {{name}}, मैं सुनने के लिए यहाँ हूँ। आज मन में क्या चल रहा है? आप हिन्दी, अंग्रेज़ी या हिंग्लिश में लिख सकते हैं।',
  },
  safetyTitle: { en: 'You deserve support right now', hi: 'आप इसी समय सहारे के हक़दार हैं' },
  safetyBody: {
    en: 'It sounds like you’re carrying something really painful. This message wasn’t sent anywhere. Please talk to a trained counsellor now — it’s free, confidential and open 24x7.',
    hi: 'लगता है आप कुछ बहुत दर्दनाक सह रहे हैं। यह संदेश कहीं नहीं भेजा गया। कृपया अभी किसी प्रशिक्षित काउंसलर से बात करें — यह मुफ़्त, गोपनीय और 24x7 उपलब्ध है।',
  },
  declined: {
    en: 'I’m not able to reply to that one. If it’s weighing on you, a counsellor at Tele-MANAS 14416 can talk it through with you, free and confidential. Or tell me more in a different way.',
    hi: 'मैं इसका जवाब नहीं दे पा रहा। अगर यह बात आपको परेशान कर रही है, तो Tele-MANAS 14416 पर काउंसलर आपसे मुफ़्त और गोपनीय रूप से बात कर सकते हैं। या आप इसे किसी और तरह से बताइए।',
  },
} satisfies Record<string, Bilingual>;

export const interpolate = (s: string, vars: Record<string, string | number>) =>
  s.replace(/{{\s*(\w+)\s*}}/g, (_, k: string) => String(vars[k] ?? ''));
