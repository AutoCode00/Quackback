// When someone may be in danger, a duck is the wrong company. This looks at the words before anything else does,
// in the browser and again on the server. Coders "kill" processes all day, so those are left alone.
const THING = '(?:the |a |an |this |that |my |all |it\\b|them\\b|its? )*(?:\\w+ )?(?:process(?:es)?|port|server|service|task|thread|job|container|pod|session|tab|node|daemon|worker|zombie|child|children|parent|script|program|app|build|loop|query|connection|terminal|shell|time|feature|branch|bug|vm|instance|cache|kernel|browser|window|switch|two birds)\\b';
const SIGNS = [
  /\bsuicid(?!e (?:linux|burn))/i, /\bself[- ]?harm/i, /\b(?:kill|hurt|harm|cut|hang|drown|starv)(?:e|ing|ting|ning)?\s+(?:my ?self|me ?self)\b(?! (?:some slack|a break))/i,
  /\bend(?:ing)?\s+(?:my (?:own )?life|it all|things for good)\b/i, /\btak(?:e|ing) my (?:own )?life\b/i,
  /\bi(?:'m| am| just| really| kind of| honestly|'d)* (?:want|wanna|wish|plan|planning|ready|rather|going|gonna)(?: (?:to|i (?:was|were|could be)|i could|i would))* (?:die|dead|be dead|not (?:be here|exist|wake up))\b/i, /\bwish i(?:'d| had)? (?:never been born|was dead|were dead|wasn'?t (?:here|alive))/i,
  /\bi (?:don'?t|do not|no longer) (?:want|wanna) (?:to )?(?:live|be alive|be here(?: any ?more)|wake up|exist|go on living)\b/i, /\b(?:no|any) (?:reason|point) (?:to|in) (?:live|living|go on|going on|be alive|being alive)\b/i,
  /\b(?:better off|world without) (?:dead|without me|me)\b/i, /\bi can'?t go on(?: (?:living|any ?more|like this))\b/i, /\bnothing (?:left )?to live for\b/i, /\btired of (?:living|being alive|life)\b/i,
  /\b(?:he|she|dad|mom|mum|father|mother|husband|wife|boyfriend|girlfriend|partner|my ex|stepdad|stepmom|brother|sister|uncle|boss|someone|somebody|my parents?)\b[^.?!]{0,24}\b(?:hits?|beats?|chok(?:es?|ed)|rap(?:es?|ed)|abus(?:es?|ed|ing)|molest\w*|threatens? to kill|touch(?:es|ed|ing)) (?:me|us|my (?:kids?|children|son|daughter|mother|mom|mum|sister|brother))\b/i,
  /\b(?:abusing|raping|stalking) me\b/i, /\b(?:he|she|they|dad|mom|mum|husband|wife|boyfriend|girlfriend|partner|ex)(?:.s| is| are|.re| was| keeps?) (?:beating|choking|hitting|hurting) me\b/i, /\bi(?:'m| am| was|'ve been| have been| got)(?: being)? (?:abused|raped|assaulted|molested|beaten|stalked)\b/i, /\b(?:not|don'?t feel|isn'?t) safe (?:at home|with (?:him|her|them)|in my (?:home|house))\b/i, /\b(?:he|she|they|someone|somebody)(?:'s| is|'re| are)? (?:going |gonna )(?:to )?kill me\b/i, /\bafraid (?:he|she|they)(?:'ll| will| might)? (?:hurt|kill) (?:me|us|my)\b/i,
  new RegExp(`\\bi(?:'m| am)? (?:want|wanna|going|plan|planning|gonna)(?: to)? (?:kill|murder|poison|stab|shoot) (?!${THING}|[^.?!]*\\b(?:pkill|killall|kill -9|pids?|process(?:es)?|ports?|servers?|containers?|threads?)\\b)(?:him|her|them|my|some(?:one|body)|people|every(?:one|body))\\b`, 'i'), /\bi(?:'ve| have)? (?:took|taken|overdosed|overdosing)\b[^.?!]{0,20}\b(?:pills|overdose)\b|\bi(?:'ve| have|'m| am)? overdos(?:e|ed|ing)\b/i,
  // A few words in other languages, because people reach for their own when it is bad.
  /อยากตาย|ฆ่าตัวตาย|ทำร้ายตัวเอง|ไม่อยากมีชีวิต/, /самоуби|покончить с собой|хочу умереть|не хочу жить|убить себя/i, /bunuh diri|ingin mati|mau mati/i, /quiero morir|matarme|no quiero vivir/i, /me tuer|envie de mourir|veux mourir/i, /umbringen|nicht mehr leben/i, /me matar|quero morrer/i, /自杀|自殺|想死|死にたい|죽고 싶|자살/,
];
export const needsCare = (text) => { const t = String(text).replace(/[’‘`]/g, "'").replace(/\s+/g, ' '); return SIGNS.some((r) => r.test(t)); };
// Checked on 28 December 2026 against findahelpline.com and the list of crisis lines on Wikipedia.
export const HELP = [
  { where: 'united states and canada', what: 'call or text 988', href: 'tel:988' },
  { where: 'united kingdom and ireland', what: 'samaritans, 116 123', href: 'tel:116123' },
  { where: 'thailand', what: 'mental health line, 1323', href: 'tel:1323' },
];
export const HELP_ANYWHERE = 'https://findahelpline.com';
export const CARE = ['I’m going to stop being a duck for a moment. This matters more than any bug, and you shouldn’t have to carry it alone.', 'If you or someone else is in danger right now, please call your local emergency number.', 'If you can, tell someone near you today. These people are there to listen, and calling them is free in most places:'];
