/* effrtlss / korean · grammar.js
   Short notes on the particles and endings a beginner meets first, written for effrtlss (our own graded list:
   NIKL's grammar grades are not open for commercial use). The story build matches each ending the word splitter
   (Kiwi) finds to one of these keys; the Word Inspector shows the note. lv: 0 = Starter, 1 = TOPIK 1, 2 = TOPIK 2. */
window.KGRAMMAR = {
  topic:   {t: "은 / 는", n: "topic", lv: 0, e: "Marks what the sentence is about: 'as for…'. 는 after a vowel, 은 after a consonant.", x: [["저는 지우예요.", "I'm Jiu."], ["이름은 뭐예요?", "And your name?"]]},
  subj:    {t: "이 / 가", n: "subject", lv: 0, e: "Marks who or what does the action, or what exists. 가 after a vowel, 이 after a consonant. With 저 and 나 it becomes 제가, 내가.", x: [["전화가 와요.", "A call comes."]]},
  obj:     {t: "을 / 를", n: "object", lv: 0, e: "Marks the thing an action is done to. 를 after a vowel, 을 after a consonant.", x: [["친구를 기다려요.", "I wait for a friend."]]},
  e_at:    {t: "에", n: "at, to, on", lv: 0, e: "A place where something is, a place you go to, or a time: 집에 (at home, to home), 세 시에 (at three).", x: [["집에 있어요.", "I'm at home."]]},
  eseo:    {t: "에서", n: "at (doing), from", lv: 1, e: "The place where an action happens (학교에서 공부해요, I study at school), or where something starts from.", x: [["학교에서 만나요.", "Let's meet at school."]]},
  also:    {t: "도", n: "also, too", lv: 0, e: "Means 'also' or 'too'. It takes the place of 은/는, 이/가 and 을/를.", x: [["저도 지우예요.", "I'm Jiu too."]]},
  poss:    {t: "의", n: "of, 's", lv: 0, e: "Shows belonging: 엄마의 전화, Mom's phone. Said 에 in everyday speech. 저의 and 나의 often shorten to 제, 내.", x: [["엄마의 이름", "Mom's name"]]},
  with:    {t: "하고 / 와 / 과 / 랑", n: "and, with", lv: 1, e: "Joins nouns (A and B) or means 'with'. 하고 and 랑 are spoken; 와 / 과 are more written.", x: [["친구하고 가요.", "I go with a friend."]]},
  hante:   {t: "한테 / 에게", n: "to (a person)", lv: 0, e: "To or for a person or animal. 한테 is spoken, 에게 more written. 한테서 means 'from' a person.", x: [["친구한테 전화해요.", "I call my friend."]]},
  ro:      {t: "으로 / 로", n: "toward, by, with", lv: 1, e: "A direction (집으로, toward home), a means (버스로, by bus) or a tool. 로 after a vowel or ㄹ.", x: [["작은 소리로 말해요.", "She speaks in a small voice."]]},
  buteo:   {t: "부터", n: "from (a time)", lv: 1, e: "The starting point, usually in time: 아침부터, from the morning.", x: []},
  kkaji:   {t: "까지", n: "until, as far as", lv: 1, e: "The end point in time or place: 밤까지, until night.", x: []},
  man:     {t: "만", n: "only", lv: 1, e: "Only, just: 하나만, just one.", x: []},
  boda:    {t: "보다", n: "than", lv: 1, e: "Compares two things: 저보다 커요, taller than me.", x: []},
  voc:     {t: "아 / 야", n: "calling someone", lv: 1, e: "Added to a friend's or child's name when calling them: 지우야!", x: []},
  cop:     {t: "이에요 / 예요", n: "is, am, are", lv: 0, e: "'To be' (A is B), polite. 예요 after a vowel, 이에요 after a consonant. The plain form is 이다.", x: [["친구예요.", "It's a friend."]]},
  polite:  {t: "-아요 / -어요", n: "polite ending", lv: 0, e: "The everyday polite ending for statements, questions and suggestions; the voice tells which. 가다 → 가요, 먹다 → 먹어요, 하다 → 해요.", x: [["친구를 기다려요.", "I'm waiting for a friend."], ["전화가 와요.", "The phone is ringing."], ["뭐 해요?", "What are you doing?"]]},
  formal:  {t: "-습니다 / -ㅂ니다", n: "formal ending", lv: 1, e: "The formal polite ending, used in news, speeches and with strangers. Questions end in -습니까 / -ㅂ니까.", x: [["감사합니다.", "Thank you."]]},
  casual:  {t: "-아 / -어", n: "casual ending", lv: 1, e: "The polite ending without its 요: for friends, family and children.", x: []},
  past:    {t: "-았- / -었-", n: "past", lv: 1, e: "Puts the verb in the past: 가요 → 갔어요 (went), 먹어요 → 먹었어요 (ate), 해요 → 했어요 (did).", x: [["먹었어요.", "I ate."]]},
  hon:     {t: "-(으)시-", n: "respect", lv: 1, e: "Shows respect for the person doing the action. With the polite ending it makes -(으)세요, which is also a polite request: 앉으세요, please sit.", x: [["생각하세요.", "Please think."]]},
  will:    {t: "-겠-", n: "will, must be", lv: 2, e: "A guess or an intention: 맛있겠어요, it must be tasty.", x: []},
  want:    {t: "-고 싶다", n: "want to", lv: 0, e: "Wanting to do something: 먹고 싶어요, I want to eat.", x: [["뭐 먹고 싶어요?", "What do you want to eat?"]]},
  go:      {t: "-고", n: "and", lv: 1, e: "Joins two actions or facts: 'and', or 'and then'.", x: []},
  neg:     {t: "-지 않다", n: "not", lv: 1, e: "The longer way to say 'not': 가지 않아요, I don't go. The short way puts 안 in front: 안 가요.", x: []},
  so:      {t: "-아서 / -어서", n: "so, and then", lv: 1, e: "A reason (so, because) or a step that leads to the next: 가서 먹어요, I go and eat (there).", x: []},
  but:     {t: "-지만", n: "but", lv: 1, e: "Joins two contrasting facts: 'but'.", x: []},
  purpose: {t: "-(으)러", n: "in order to", lv: 1, e: "Going or coming in order to do something: 밥 먹으러 가요, I go to eat.", x: []},
  shall:   {t: "-(으)ㄹ까요?", n: "shall we? do you think?", lv: 1, e: "Suggests doing something together (갈까요? shall we go?) or wonders aloud.", x: []},
  mod:     {t: "-(으)ㄴ / -는 / -(으)ㄹ", n: "describing a noun", lv: 1, e: "Turns a verb into a describing word in front of a noun: 큰 집 (a big house), 먹는 사람 (a person who eats), 먹을 것 (something to eat).", x: []},
  fut:     {t: "-(으)ㄹ 거예요", n: "going to", lv: 1, e: "What will happen or what you plan: 갈 거예요, I'm going to go.", x: []},
  because: {t: "-(으)니까", n: "because, so", lv: 2, e: "A reason, often before a suggestion or request.", x: []},
  neyo:    {t: "-네요", n: "oh, I see!", lv: 1, e: "A polite ending for something you've just noticed: 크네요! (Oh, it's big!)", x: []},
  jiyo:    {t: "-지요 / -죠", n: "right?", lv: 1, e: "Asks for agreement or softens what you say: 맞죠? (right?)", x: []},
  neunde:  {t: "-는데 / -(으)ㄴ데", n: "and, but (setting the scene)", lv: 2, e: "Gives background before the main point: 'and', 'but' or 'so'.", x: []},
  eoya:    {t: "-아야 / -어야 하다", n: "have to", lv: 2, e: "Having to do something: 가야 해요, I have to go.", x: []},
  try:     {t: "-아 / -어 보다", n: "try doing", lv: 1, e: "Trying something out: 먹어 봐요, try it.", x: []},
  give:    {t: "-아 / -어 주다", n: "do for someone", lv: 1, e: "Doing something for someone: 도와주세요, please help me.", x: []},
  nim:     {t: "-님", n: "respect (title)", lv: 1, e: "Added to a title to show respect: 선생님 (teacher), 사장님 (the boss).", x: []},
  dont:    {t: "-지 마세요", n: "please don't", lv: 1, e: "Asks someone not to do something: 가지 마세요, please don't go. Casual: -지 마.", x: []},
  ha:      {t: "-하다", n: "makes a verb", lv: 0, e: "Turns a noun into a verb: 전화 (a phone call) + 하다 = 전화하다 (to phone), 생각 (a thought) + 하다 = 생각하다 (to think).", x: []},
  doe:     {t: "-되다", n: "becomes, is done", lv: 1, e: "Turns a noun into a verb that happens on its own: 시작되다, to begin (by itself).", x: []},
  deul:    {t: "-들", n: "more than one", lv: 1, e: "Makes a noun plural when it matters: 친구들, friends. Often left out.", x: []},
  ge:      {t: "-게", n: "-ly (how)", lv: 1, e: "Turns a describing word into how something is done: 크게, loudly or big.", x: []},
  gi:      {t: "-기", n: "doing (as a noun)", lv: 2, e: "Turns a verb into a noun: 걷기, walking.", x: []},
  quote:   {t: "-(이)라고 / -다고", n: "says that", lv: 2, e: "Quotes what someone says or thinks.", x: []},
  ending:  {t: "ending", n: "an ending", lv: 2, e: "An ending the notes here don't cover yet.", x: []}
};

/* Grammar tab: the cards that aren't tied to one ending, how some endings attach, and the groups the tab shows. */
Object.assign(window.KGRAMMAR, {
  order:   {t: "주어 · 목적어 · 동사", n: "the verb comes last", lv: 0, e: "A Korean sentence ends with its verb. Who does it and what it's done to come first, each marked by its particle: 저는 친구를 기다려요 is word for word 'I (topic) friend (object) wait'. Because the particles carry the meaning, the middle can move, but the verb stays at the end. Time and place usually come early, and a describing word always comes before its noun: 작은 집, a small house; 아는 사람, a person I know.", x: [["저는 친구를 기다려요.", "I'm waiting for a friend."], ["지금 집에 있어요.", "I'm at home now."], ["아는 사람이에요.", "It's someone I know."]]},
  levels:  {t: "해요 · 합니다 · 해", n: "three speech levels", lv: 0, e: "A Korean verb changes its ending to show how polite you're being with the person you're talking to. Learn the polite 요 style first: it fits strangers, shops, colleagues and older people. The formal style (-ㅂ니다 / -습니다) is for news, announcements, speeches and formal thanks. The casual style drops the 요 and is only for close friends, younger people and children.", x: [["가요.", "I go. (polite)"], ["갑니다.", "I go. (formal)"], ["가.", "I go. (casual)"], ["감사합니다.", "Thank you. (formal)"]]},
  nums_native: {t: "하나 · 둘 · 셋", n: "native Korean numbers", lv: 0, e: "Korea uses two sets of numbers. These native numbers count things and people, and give hours and ages. In front of a counter, the first four and twenty get shorter: 하나 → 한, 둘 → 두, 셋 → 세, 넷 → 네, 스물 → 스무. They go up to 99; past that, the Sino-Korean numbers take over.", x: [["한 시간", "one hour"], ["두 사람", "two people"], ["세 시", "three o'clock"], ["하나 있어요.", "There's one."]]},
  nums_sino:   {t: "일 · 이 · 삼", n: "Sino-Korean numbers", lv: 0, e: "The second set comes from Chinese: 일, 이, 삼, 사, 오, 육, 칠, 팔, 구, 십 (1 to 10), then 백 (100), 천 (1,000) and 만 (10,000). They give minutes, dates, money, phone numbers and floors. Bigger numbers are built the way they're said: 십오 is 15, 이십 is 20.", x: [["십 분", "ten minutes"], ["삼월", "March"], ["오천 원", "5,000 won"]]},
  counters:    {t: "개 · 명 · 살 · 시 · 분", n: "counters", lv: 0, e: "Korean counts with a counter word after the number, as English says 'two cups of'. The thing comes first, then the number, then the counter: 사과 두 개, two apples. Each counter takes one number set. Native: 개 (things), 명 (people), 마리 (animals), 살 (years of age), 시 (o'clock). Sino-Korean: 분 (minutes), 원 (won), 층 (floors). So a time mixes both: 세 시 십 분, 3:10.", x: [["사과 두 개", "two apples"], ["세 살", "three years old"], ["세 시 십 분", "ten past three"]]}
});
window.KGFORMS = {
  topic:  [["after a vowel", "는", "저는"], ["after a consonant", "은", "집은"]],
  subj:   [["after a vowel", "가", "친구가"], ["after a consonant", "이", "집이"], ["저, 나", "제가, 내가", "제가"]],
  obj:    [["after a vowel", "를", "친구를"], ["after a consonant", "을", "집을"]],
  cop:    [["after a vowel", "예요", "친구예요"], ["after a consonant", "이에요", "집이에요"], ["'is not'", "아니에요", "집이 아니에요"]],
  polite: [["stem ends in ㅏ or ㅗ", "-아요", "가다 → 가요, 보다 → 봐요"], ["any other vowel", "-어요", "먹다 → 먹어요, 기다리다 → 기다려요"], ["하다 verbs", "해요", "하다 → 해요, 전화하다 → 전화해요"]],
  past:   [["stem ends in ㅏ or ㅗ", "-았어요", "가다 → 갔어요"], ["any other vowel", "-었어요", "먹다 → 먹었어요"], ["하다 verbs", "했어요", "하다 → 했어요"]],
  hon:    [["after a vowel", "-세요", "가다 → 가세요"], ["after a consonant", "-으세요", "앉다 → 앉으세요"], ["stem ends in ㄹ", "ㄹ drops", "만들다 → 만드세요"]],
  formal: [["after a vowel", "-ㅂ니다", "가다 → 갑니다"], ["after a consonant", "-습니다", "먹다 → 먹습니다"]],
  mod:    [["action, now", "-는", "먹는 사람"], ["describing word", "-(으)ㄴ", "큰 집, 작은 집"], ["action, later", "-(으)ㄹ", "먹을 것"]],
  nums_native: [["1", "하나 (한)", ""], ["2", "둘 (두)", ""], ["3", "셋 (세)", ""], ["4", "넷 (네)", ""], ["5", "다섯", ""], ["6", "여섯", ""], ["7", "일곱", ""], ["8", "여덟", ""], ["9", "아홉", ""], ["10", "열", ""], ["20", "스물 (스무)", ""]],
  nums_sino:   [["1", "일", ""], ["2", "이", ""], ["3", "삼", ""], ["4", "사", ""], ["5", "오", ""], ["6", "육", ""], ["7", "칠", ""], ["8", "팔", ""], ["9", "구", ""], ["10", "십", ""], ["100", "백", ""], ["1,000", "천", ""]]
};
window.KGROUPS = [
  {id: "order", t: "Sentence order", d: "The verb comes last, and describing words come before the noun.", keys: ["order"]},
  {id: "particles", t: "Particles", d: "Little tags after a noun that say what job it does in the sentence.", keys: ["topic", "subj", "obj", "e_at", "eseo", "also", "poss", "hante", "with", "kkaji", "buteo", "ro", "man", "boda", "voc", "deul"]},
  {id: "endings", t: "Verb endings", d: "What goes on the end of a verb: the polite 요 style first, then past, plans and joining.", keys: ["cop", "polite", "past", "mod", "go", "shall", "so", "neg", "ha", "ge", "fut", "want", "but", "purpose", "neyo", "jiyo", "try", "give", "doe", "neunde", "eoya", "because", "will", "gi", "quote"]},
  {id: "politeness", t: "Politeness & honorifics", d: "How the ending shows respect for the listener, and 시 shows respect for the person you're talking about.", keys: ["levels", "formal", "casual", "hon", "nim", "dont"]},
  {id: "numbers", t: "Numbers & counters", d: "Two number systems, and the counter words that go with them.", keys: ["nums_native", "nums_sino", "counters"]}
];
