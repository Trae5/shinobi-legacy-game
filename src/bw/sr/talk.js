// v1.121.0 Zanpakuto spirit dialogue (all original). Pure data + rules; the realm UI (sr/realm.js) shows it.
// Every topic's answer is saved (b.flags['t_' + topic] = style), so the spirit remembers and refers back to what you said.
import { trustDelta, addTrust } from './data.js';
export const TOPICS = [
  { id: 'why', at: 0, choices: { bold: 'To become the strongest there is.', honest: 'To protect the people I care about.', humble: "I don't know yet. I hoped you could show me.", defiant: 'Why should I explain myself to a sword?' } },
  { id: 'fear', at: 8, choices: { bold: 'Nothing. Let anything come.', honest: 'Losing someone because I was too weak.', humble: 'You, a little.', defiant: 'Fear is for people who lose.' } },
  { id: 'power', at: 18, choices: { bold: 'Cut down every Hollow in my way.', honest: 'Use it only when I have to.', humble: 'Learn to deserve it first.', defiant: "Whatever I want. It's mine." } },
  { id: 'others', at: 30, choices: { bold: 'I trust my blade more than people.', honest: "Some of them. The ones who've earned it.", humble: "I'm still learning who to trust.", defiant: "I don't need anyone." } },
  { id: 'self', at: 42, choices: { bold: 'My weapon.', honest: 'My partner.', humble: 'My teacher.', defiant: "A voice I haven't figured out yet." } },
];
// per personality: q (one question line per topic), like / meh / dislike reactions, remember (a greeting that refers to your first answer),
// whisper (the first time you hear it, in the world), nameTest, named, challenge, fight [phase1, phase2, phase3, finish], win (it beat you), lose (you beat it)
export const LINES = {
  aggressive: {
    q: { why: "You swing me like a stick. Tell me why you even picked up a blade.", fear: "Something makes your hands shake. Name it.", power: "If I gave you everything right now, what would you break first?", others: "Those people you walk with. Would they bleed for you?", self: "Say it plain. What am I to you?" },
    like: ['Ha! Now THAT has some teeth.', 'Good. Keep that fire, kid.'], meh: ["Hmph. Not what I wanted, but it's honest.", 'Fine. I can work with that.'], dislike: ['Weak. I nearly fell asleep.', "Don't whimper at me. Say it like you mean it."],
    remember: { bold: 'Back again, "strongest there is"? Let\'s see you earn the title.', honest: "The one who fights for others. Soft words. Show me they've got teeth.", humble: "You still don't know why you fight? Then fight until you find out.", defiant: "Still think I'm just a sword? Then pick me up and SWING." },
    whisper: 'Hey. You. Stop swinging me like a toy.', nameTest: 'You want my name? Then stop listening with your ears.', named: 'Say it loud. If you whisper it I\'ll break your arm.',
    challenge: "Enough talk. Draw. If you can't beat me, you can't use me.", fight: ['Come on! Is that all?', "Now you're bleeding. Good. So am I.", 'Everything you have. NOW!', 'Ha... ha. Not bad.'],
    win: 'Get up later. Come back stronger.', lose: "Tch. Fine. You win. Don't make me regret it." },
  calm: {
    q: { why: 'Sit with me a moment. Why did you choose to hold a sword?', fear: 'The rain is loud today. What is it that you fear?', power: 'Power is a river. Where would you let it flow?', others: 'You are not alone out there. Do you trust those beside you?', self: 'And me. What am I, to you?' },
    like: ['Thank you. That was true.', 'Yes. I felt that in the water.'], meh: ['Hm. Perhaps. Let it settle.', 'I hear you.'], dislike: ['Your voice and your heart said different things.', 'There is no need to raise walls here.'],
    remember: { bold: 'You said you want to be strongest. Strong at what, I wonder?', honest: 'You spoke of protecting others. I have not forgotten.', humble: 'You said you did not know why you fight. Has the answer come?', defiant: 'You would not answer me before. Will you sit now?' },
    whisper: 'Can you hear the rain? Listen.', nameTest: 'My name is already in you. Be quiet enough to hear it.', named: 'Yes. That is my name. Say it gently.',
    challenge: 'Words have carried us far. Now show me with your blade.', fight: ['Breathe. You are rushing.', 'Better. The current is turning.', 'This is the deep water. Do not drown.', 'Enough. You have shown me.'],
    win: 'Rest. The rain will wait for you.', lose: 'Well done. Take my hand, and my name.' },
  arrogant: {
    q: { why: 'You expect me to serve you. Amuse me first: why do you fight?', fear: "Even ants fear something. What's yours?", power: 'Suppose I lent you a sliver of my power. What would you do with it?', others: 'You surround yourself with lesser souls. Do you trust them?', self: 'Choose your words carefully. What am I to you?' },
    like: ['Hm. Better than I expected from you.', 'You may continue to exist.'], meh: ['Adequate.', 'I suppose that will do.'], dislike: ['How tedious.', 'You speak to ME like that?'],
    remember: { bold: '"Strongest there is." I still laugh about that one.', honest: 'Protect others, you said. Charming. Naive, but charming.', humble: 'You admitted you know nothing. The first wise thing you ever said.', defiant: "You refused to answer me once. I don't forget insolence." },
    whisper: 'So this is my wielder. Disappointing.', nameTest: "You want my name? Earn the right to say it.", named: 'Fine. Say it. And never say it carelessly.',
    challenge: 'Kneel, or prove you never have to. Draw.', fight: ["You're not even worth my full attention.", 'Hm. You scratched me. Interesting.', 'Very well. I will stop holding back.', '...Impossible. You actually did it.'],
    win: 'As expected. Crawl back when you are worthy.', lose: 'I concede. Remember this day: I chose you.' },
  wise: {
    q: { why: 'Many come to the sword. Few know why. Do you?', fear: 'Fear is a teacher. What has it been teaching you?', power: 'Power answers the question you ask it. What will you ask?', others: 'A blade alone is half a thing. Who stands with you?', self: 'Tell me, young one. What am I to you?' },
    like: ['Ah. That is a good answer.', 'You are learning faster than you think.'], meh: ['A start. We will build on it.', 'Hm. Consider it longer.'], dislike: ['Pride speaks louder than you do.', 'That was the answer of someone who has not thought.'],
    remember: { bold: 'You wished to be the strongest. Have you asked what strength costs?', honest: 'You fight to protect. Hold on to that when it is hard.', humble: 'You did not know your reason. Not knowing is where wisdom starts.', defiant: 'You would not explain yourself to me. I hope you can explain yourself to you.' },
    whisper: 'Patience, child. I have been waiting a long time.', nameTest: 'A name is not given. It is remembered. Remember me.', named: 'Yes. You remembered. Keep it close.',
    challenge: 'Every student must face the teacher. Come.', fight: ['Watch my feet, not my blade.', 'Good. Now you are thinking.', 'This is the final lesson.', 'The student surpasses the teacher. As it should be.'],
    win: 'Losing is also a lesson. Return when you have learned it.', lose: 'You have passed. I am proud of you.' },
  playful: {
    q: { why: 'Ooh, a visitor! So, so, so. Why do you fight? Tell me!', fear: "Everyone's scared of something. Bet I can guess yours. No, you say it!", power: 'If I gave you ALL my power, what would you do first? Something fun?', others: 'Your friends out there. Do you trust them? Even with secrets?', self: 'Okay, serious question. Am I your friend?' },
    like: ["Hehe! I knew you'd say something like that.", "You're fun. I'm keeping you."], meh: ['Booooring. But okay.', 'Hmm, I guess.'], dislike: ["Ugh. You sound like a teacher.", "That's no fun at all."],
    remember: { bold: 'Hey, "strongest there is"! Wanna play?', honest: 'You said you fight for your friends. Am I one of them? Am I?', humble: "You didn't know why you fight. Did you find out? Tell me!", defiant: "You wouldn't tell me why you fight. Rude! Tell me now." },
    whisper: 'Psst! Down here! The shiny pointy thing. That\'s me!', nameTest: "Guess my name! Close... closer... you're warm!", named: "You got it! Say it again, it sounds cool when you say it!",
    challenge: 'Tag! You\'re it. If you catch me, you win!', fight: ['Too slow! Over here!', 'Hey, that one actually hurt!', "Okay, okay, I'm trying for real now!", 'Hehe... you got me.'],
    win: "I win! Again later? Pleeeease?", lose: 'Aww, you caught me. Fine, fine. Partners!' },
  bloodthirsty: {
    q: { why: 'I can smell the Hollows on you. Tell me why you fight, quickly.', fear: 'Fear tastes sweet. What do you fear?', power: 'I want to feed. What will you let me cut?', others: 'Your companions. Are they allies, or are they meat?', self: 'What am I to you? Answer wrong and I bite.' },
    like: ['Yes... yes, that is delicious.', 'Ahh. More of that.'], meh: ['Hmm. Thin. Feed me better.', 'Tolerable.'], dislike: ['Coward words. They taste of ash.', 'Do not starve me with that.'],
    remember: { bold: 'You promised to be the strongest. Strong things kill.', honest: 'You fight for others. Then you will kill for them too. Good.', humble: "You didn't know why you fight. I know. You fight to feed me.", defiant: 'You refused me once. I remember the taste of that.' },
    whisper: 'More... cut more...', nameTest: 'My name is written in red. Look closer.', named: 'Mm. Say it again. Let it drip.',
    challenge: "Feed me YOUR blood now. Let's see how much you have.", fight: ['Bleed for me!', 'Yes, yes, YES!', 'Not enough! Never enough!', '...You. You are the one who feeds me now.'],
    win: 'Go heal. I like my meals warm.', lose: 'Fine. You are hungry enough to hold me.' },
  mysterious: {
    q: { why: 'Somewhere a door is open. Why did you walk through it?', fear: 'Things move behind the fog. Which one do you fear?', power: 'If power were a key, which door would you open?', others: 'Faces in the dark. Which of them do you believe?', self: 'When you look at me, what do you see?' },
    like: ['...Interesting.', 'So the fog clears a little.'], meh: ['Perhaps.', 'The answer shifts, as answers do.'], dislike: ['No. That is a mask, not a face.', 'The fog thickens.'],
    remember: { bold: 'You wished to be the strongest. The fog remembers.', honest: 'You spoke of protecting others. A light in here.', humble: 'You did not know yourself. Neither did I, once.', defiant: 'You hid your answer before. Still hiding?' },
    whisper: '...can you hear me...? Somewhere deep...', nameTest: 'My name is behind you. Do not turn around. Listen.', named: 'There. You found the shape of it.',
    challenge: 'There is one door left. It opens only to a blade.', fight: ['You are fighting a shadow of me.', 'Now you see one more of my faces.', 'This is the last face.', '...The fog is gone.'],
    win: 'The door is still there. Come back.', lose: 'Walk through, then. It is yours.' },
  protective: {
    q: { why: 'You came. I am glad. May I ask why you fight?', fear: 'You are safe here. What is it that frightens you?', power: 'My power is a shield as much as a blade. How would you use it?', others: 'Those you stand beside. Do you trust them to stand by you?', self: 'Tell me honestly. What am I to you?' },
    like: ["That is a good heart. I'll guard it.", 'Thank you for trusting me with that.'], meh: ['I understand. We will find our way.', 'Fair enough.'], dislike: ['That is not you. I know you better.', 'Please. Do not shut me out.'],
    remember: { bold: 'Strength for its own sake is a lonely road. I will walk it with you anyway.', honest: 'You fight to protect people. So do I. We are alike.', humble: "You didn't know your reason. It's all right. I'm here.", defiant: 'You would not tell me before. You do not have to fight alone.' },
    whisper: 'Easy. I am here. I have always been here.', nameTest: 'You already know my name. You have been saying it in your sleep.', named: 'Yes. That is me. I will answer whenever you call.',
    challenge: 'I must know you can protect yourself. Draw, and do not hold back.', fight: ['Guard up! You left yourself open.', 'Good! Again!', 'Show me you can stand alone.', 'You are ready.'],
    win: 'Rest. I will keep watch.', lose: 'You did well. I will be your shield.' },
  manipulative: {
    q: { why: "Let's be friends, you and I. So tell me, why do you fight?", fear: "Everyone has a weakness. Share yours, and I'll keep it safe. Promise.", power: 'What if I gave you power right now, no strings? What would you do?', others: 'Do you really trust them? I would never lie to you, of course.', self: 'And me? What am I to you, darling?' },
    like: ['Oh, I like you. We are going to get along.', "Mm, clever. You're harder to fool than I hoped."], meh: ['How sweet.', 'Noted. Everything is noted.'], dislike: ['So predictable.', 'Oh dear. That answer is so easy to use.'],
    remember: { bold: 'You told me you want to be the strongest. I can help with that, for a small price.', honest: "You fight for others. How generous. How exploitable.", humble: 'You admitted you know nothing. Let me fill in the blanks.', defiant: 'You refused to answer. Smart. You never know who is listening.' },
    whisper: 'Oh, finally. I have SO much to tell you.', nameTest: 'I could just tell you my name. But where is the fun in that?', named: 'Clever thing. You found it without my help.',
    challenge: 'Shall we see whose will is stronger? Winner keeps the other.', fight: ['Is that really where you want to stand?', 'Oh, you saw through that one.', 'No more games. Well, fewer.', 'Hah. Fine. You win this round.'],
    win: 'Run along. I will be waiting, as always.', lose: 'You win. Take me. I will behave... mostly.' },
  silent: {
    q: { why: '...(it points at your sword, then at you. Why?)', fear: '...(it touches its own chest. What do you fear?)', power: '...(it opens its hand, slowly. What would you hold?)', others: '...(it looks past you, at the world outside.)', self: '...(it waits. What is it, to you?)' },
    like: ['...(it nods once.)', '...(the wind settles around it.)'], meh: ['...(it tilts its head.)', '...'], dislike: ['...(it turns away.)', '...(the air grows cold.)'],
    remember: { bold: '...(it raises a fist. It remembers your "strongest".)', honest: '...(it rests a hand on its heart. It remembers.)', humble: '...(it sits beside you, as it did last time.)', defiant: '...(it stares. It remembers you would not answer.)' },
    whisper: '...(a weight in your hand. Something is listening.)', nameTest: '...(it writes something in the air. Read it.)', named: '...(for the first time, it speaks: one word, its name.)',
    challenge: '...(it draws its blade.)', fight: ['...', '...(it steps faster.)', '...(the realm trembles.)', '...(it lowers its blade, and bows.)'],
    win: '...(it offers a hand to help you up.)', lose: '...(it bows. It is yours.)' },
};
// hidden memories: one by Shikai type (trust 25), one by realm (trust 50), one by personality (trust 75)
export const MEM_TYPE = {
  fire: 'A memory: a village burning, and a child walking out of the fire unhurt, holding a sword that was warm to the touch.', water: 'A memory: a flood that took a whole valley, and a single blade left standing in the mud when the water drew back.',
  lightning: 'A memory: a storm over a mountain temple. Lightning struck the same sword nine times. It never melted.', ice: 'A memory: a lake that froze in one night, and a swordsman sleeping beneath the ice, still smiling.',
  speed: 'A memory: a messenger who ran so far that the road forgot where it started. The sword was the only thing that kept up.', gravity: 'A memory: a falling star caught in a forge, hammered into a blade too heavy for anyone but you.',
  shadow: "A memory: a man who hid in his own shadow for a hundred years. When he stepped out, the shadow kept the sword.", blood: 'A memory: a vow sworn in blood under a red moon. The blade drank it, and remembered the promise.',
  illusion: 'A memory: a garden of mirrors where every reflection was a different you. Only one of them was holding the sword.', spatial: 'A memory: a door in the middle of a field, opening onto nowhere. The sword was waiting on the other side.' };
export const MEM_REALM = {
  rain_city: 'The city here was yours once: the streets of a childhood you don\'t remember. It has rained since the day you forgot it.', burning: 'This kingdom burned because you were angry once and never let it out. The fire is your anger, kept warm.',
  islands: 'The islands drift apart when you doubt yourself, and drift closer when you decide.', frozen: 'The ocean froze the day you first held back tears. Under the ice, it still moves.',
  inverted: 'The city hangs upside down because you have always looked at things from the other side.', blood_sky: 'The sky turned red the first time you were hurt. It has been waiting for you to stand back up.',
  temple: 'This temple was built from every lesson you ever learned, even the ones you did not want.', desert: 'The desert is every place you were lonely. The spirit has walked all of it, looking for you.',
  forest: 'The trees grew from every secret you kept. Some of them are still growing.', broken: 'This world cracked when two parts of you disagreed. The spirit has been holding the pieces together.' };
export const MEM_PERS = {
  aggressive: 'It admits it: it was afraid you would never fight back. It roars because it wants you to roar too.', calm: 'It admits it: it was born on the day you first sat still and listened. It has been listening ever since.',
  arrogant: 'It admits it: it chose you. Of every soul it could have gone to, it chose you, and it would choose again.', wise: 'It admits it: it has had many wielders in many lifetimes, and you are the first who asked it questions.',
  playful: 'It admits it: it was lonely here for a very long time. Your visits are its favorite thing.', bloodthirsty: 'It admits it: the hunger is not for blood. It is for being needed.',
  mysterious: 'It admits it: it does not know its own face. It hopes that, together, you will find it.', protective: 'It admits it: it once failed to protect someone. It will not fail you.',
  manipulative: 'It admits it, just once and without a smile: everything it says to test you is because it cannot stand to be wrong about you.', silent: 'For a moment it speaks: "I was quiet so you would hear yourself first."' };
export function lines(pers) { return LINES[pers] || LINES.calm; }
export function nextTopic(b) { return TOPICS.find(t => !b.flags['t_' + t.id] && b.trust >= t.at) || null; }
export function lockedTopic(b) { return TOPICS.find(t => !b.flags['t_' + t.id] && b.trust < t.at) || null; }
// the spirit's greeting, referring back to what you told it (first answer), or a first-meeting line
export function greeting(zp, b) { const L = lines(zp.personality); const s = b.flags.t_why; return s ? L.remember[s] : (b.named ? L.named : L.whisper); }
// answer a topic: saves the flag, changes trust (by personality), returns the spirit's reaction
export function answer(zp, b, topicId, style, r = Math.random) {
  const T = TOPICS.find(t => t.id === topicId); if (!T || b.flags['t_' + topicId] || !T.choices[style]) return null;
  const d = trustDelta(zp.personality, style); b.flags['t_' + topicId] = style; addTrust(b, d); b.talks = (b.talks | 0) + 1;
  const L = lines(zp.personality); const pool = d >= 5 ? L.like : d >= 0 ? L.meh : L.dislike;
  b.log.push(topicId + ':' + style); if (b.log.length > 30) b.log.shift();
  return { delta: d, line: pool[Math.floor(r() * pool.length) % pool.length] };
}
export function memoryText(zp, i) { return i === 0 ? MEM_TYPE[zp.type] : i === 1 ? MEM_REALM[zp.realm] : MEM_PERS[zp.personality]; }
