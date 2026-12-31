/* effrtlss / korean · course.js
   "Hangul from zero": ten short lessons, written for effrtlss, that take a day-one learner from no letters to reading
   the first stories. Each lesson adds a few letters; every practice word uses only letters taught so far (checked by
   the page). Words and meanings are from the Basic Korean Dictionary (NIKL, CC BY-SA 2.0 KR); notes are our own. */
window.KCOURSE = [
  {id: "h1", title: "Six vowels and a silent circle", letters: "ㅏㅓㅗㅜㅡㅣㅇ",
   lead: "Korean is written in blocks, and every block starts with a consonant. When a syllable has no consonant sound at the start, it uses ㅇ, a circle that stays silent there.",
   notes: [
     "Three strokes make every vowel: a dot of heaven, flat earth ㅡ and a standing person ㅣ. Today the dot is a short tick.",
     "Tall vowels (ㅏ ㅓ ㅣ) sit to the right of the consonant: 아 어 이. Flat vowels (ㅗ ㅜ ㅡ) sit under it: 오 우 으.",
     "ㅏ and ㅓ, ㅗ and ㅜ are pairs: the tick points out or in, up or down."
   ],
   words: [["아이", "child"], ["오이", "cucumber"], ["이", "two; tooth"], ["오", "five"], ["아우", "younger brother"], ["우아", "wow"], ["아", "ah"], ["어", "huh?"]]},
  {id: "h2", title: "Five consonants: ㄱ ㄴ ㄷ ㄹ ㅁ", letters: "ㄱㄴㄷㄹㅁ",
   lead: "Hangul's consonants were drawn from the mouth that says them. ㄱ is the back of the tongue touching the roof of the mouth; ㄴ is the tip of the tongue behind the teeth; ㅁ is the shape of closed lips.",
   notes: [
     "ㄷ is ㄴ with a stroke on top: the same place in the mouth, a stronger sound.",
     "ㄹ is a light flap between vowels (like the tt in American 'butter'), and an l at the end of a block.",
     "ㄱ and ㄷ sound softer at the start of a word, close to k and t, and clearer between vowels, close to g and d."
   ],
   words: [["나", "I, me"], ["우리", "we, us"], ["나무", "tree"], ["어머니", "mother"], ["누나", "older sister (said by a man)"], ["고기", "meat"], ["다리", "leg; bridge"], ["머리", "head"], ["오리", "duck"], ["나라", "country"], ["가다", "to go"], ["오다", "to come"]]},
  {id: "h3", title: "Four more: ㅂ ㅅ ㅈ ㅎ", letters: "ㅂㅅㅈㅎ",
   lead: "With these four you can already read a great many words. ㅂ grows out of ㅁ, the lips again. ㅅ is a tooth; ㅈ is ㅅ with a line on top. ㅎ is the throat's circle with a little hat.",
   notes: [
     "ㅅ before ㅣ sounds like sh: 시 is close to 'she'.",
     "Words you'll meet in a dictionary end in 다, like 하다 (to do) and 사다 (to buy). That 다 is the plain, dictionary form of a verb."
   ],
   words: [["하나", "one"], ["바다", "sea"], ["사자", "lion"], ["모자", "hat"], ["비", "rain"], ["소", "cow"], ["아버지", "father"], ["바지", "trousers"], ["가수", "singer"], ["주스", "juice"], ["사다", "to buy"], ["하다", "to do"]]},
  {id: "h4", title: "Vowels with a y: ㅑ ㅕ ㅛ ㅠ", letters: "ㅑㅕㅛㅠ",
   lead: "Add a second tick to a vowel and it gains a y-sound in front: ㅏ a becomes ㅑ ya, ㅓ eo becomes ㅕ yeo, ㅗ o becomes ㅛ yo, ㅜ u becomes ㅠ yu.",
   notes: ["Two ticks, one y. That is the whole rule."],
   words: [["여기", "here"], ["우유", "milk"], ["여자", "woman"], ["요리", "cooking"], ["야구", "baseball"], ["이야기", "story"], ["교수", "professor"], ["뉴스", "news"], ["휴지", "tissue"], ["이유", "reason"]]},
  {id: "h5", title: "A puff of air: ㅋ ㅌ ㅍ ㅊ", letters: "ㅋㅌㅍㅊ",
   lead: "One extra stroke adds a puff of air. ㄱ becomes ㅋ, ㄷ becomes ㅌ, ㅂ becomes ㅍ, ㅈ becomes ㅊ. Hold a hand in front of your mouth: you should feel the puff.",
   notes: ["Many words borrowed from English use these letters: 커피 coffee, 피자 pizza, 토마토 tomato."],
   words: [["커피", "coffee"], ["차", "car; tea"], ["기차", "train"], ["코", "nose"], ["포도", "grapes"], ["토마토", "tomato"], ["피자", "pizza"], ["치마", "skirt"], ["우표", "stamp"], ["파티", "party"], ["크다", "big"], ["아프다", "to hurt, sick"]]},
  {id: "h6", title: "Tight sounds: ㄲ ㄸ ㅃ ㅆ ㅉ", letters: "ㄲㄸㅃㅆㅉ",
   lead: "Doubling a letter makes it tight: said with no puff of air and a tense throat, like the k in 'sky' or the p in 'spy'.",
   notes: ["Listen for three versions of one sound: 가 (soft), 카 (puff), 까 (tight). Korean ears hear them as different letters."],
   words: [["아빠", "dad"], ["오빠", "older brother (said by a woman)"], ["아저씨", "mister, sir"], ["아가씨", "young lady"], ["꼬리", "tail"], ["또", "again"], ["바쁘다", "busy"], ["기쁘다", "glad"], ["비싸다", "expensive"], ["짜다", "salty"], ["쓰다", "to write"]]},
  {id: "h7", title: "Two vowels that sound alike: ㅐ ㅔ", letters: "ㅐㅔㅒㅖ",
   lead: "ㅐ (ㅏ + ㅣ) and ㅔ (ㅓ + ㅣ) both sound like the e in 'bed' today. Spelling tells them apart, so learn each word with its spelling. With a y: ㅒ and ㅖ.",
   notes: ["개 means dog, 게 means crab. Same sound, different words."],
   words: [["개", "dog"], ["새", "bird"], ["배", "pear; boat; belly"], ["노래", "song"], ["네", "yes"], ["아내", "wife"], ["가게", "shop"], ["시계", "clock, watch"], ["세계", "world"], ["얘기", "talk, story"], ["카메라", "camera"]]},
  {id: "h8", title: "Vowels that glide: ㅘ ㅝ ㅚ ㅟ ㅢ", letters: "ㅘㅙㅚㅝㅞㅟㅢ",
   lead: "Put ㅗ or ㅜ in front of another vowel and they glide into it with a w: ㅗ + ㅏ = ㅘ wa, ㅜ + ㅓ = ㅝ wo. ㅚ, ㅙ and ㅞ all sound close to 'we'. ㅢ glides from ㅡ to ㅣ.",
   notes: ["Pairs stay together: ㅗ goes with ㅏ (ㅘ, ㅙ), and ㅜ goes with ㅓ (ㅝ, ㅞ)."],
   words: [["왜", "why"], ["뭐", "what"], ["사과", "apple; apology"], ["회사", "company"], ["의사", "doctor"], ["의자", "chair"], ["돼지", "pig"], ["귀", "ear"], ["위", "top, above"], ["과자", "snack, cookie"], ["스웨터", "sweater"], ["쉬다", "to rest"]]},
  {id: "h9", title: "Letters at the bottom: seven final sounds", letters: "",
   lead: "A block can carry a third letter at the bottom, called 받침 (batchim). There are many final letters but only seven final sounds: k, n, t, l, m, p, ng.",
   notes: [
     "ㄱ ㅋ ㄲ all end in k: 책 (book), 부엌 (kitchen).",
     "ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ ㄷ all end in t: 옷 (clothes), 꽃 (flower).",
     "ㅂ ㅍ end in p: 밥 (rice), 앞 (front). ㅇ at the bottom is ng: 강 (river).",
     "A block with two final letters says only one of them: 닭 is said 닥."
   ],
   words: [["책", "book"], ["산", "mountain"], ["옷", "clothes"], ["물", "water"], ["밤", "night"], ["밥", "rice, a meal"], ["강", "river"], ["꽃", "flower"], ["앞", "front"], ["부엌", "kitchen"], ["김치", "kimchi"], ["사랑", "love"], ["닭", "chicken"], ["값", "price"]]},
  {id: "h10", title: "Said differently: the sound changes", letters: "",
   lead: "Korean is often said a little differently from how it is written, so the words flow. Each word below shows its spelling, then how it is said. Tap any word in a story to see which change is at work.",
   notes: [
     "Linking: a final letter slides into a following block that starts with silent ㅇ. 한국어 is said 한구거.",
     "Nasal sounds: ㄱ ㄷ ㅂ before ㄴ or ㅁ turn into ㅇ ㄴ ㅁ. 감사합니다 is said 감사함니다.",
     "Tight sounds: after k, t or p, the next ㄱ ㄷ ㅂ ㅅ ㅈ tighten. 학교 is said 학꾜.",
     "ㅎ goes quiet before a vowel (좋아요 = 조아요) and adds a puff next to ㄱ ㄷ ㅂ ㅈ (축하 = 추카)."
   ],
   words: [["한국어", "the Korean language"], ["음악", "music"], ["감사합니다", "thank you"], ["학교", "school"], ["좋아요", "it's good; I like it"], ["축하해요", "congratulations"], ["같이", "together"], ["국물", "broth"], ["설날", "Lunar New Year"], ["안녕하세요", "hello"]]}
];
