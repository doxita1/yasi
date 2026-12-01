export const placementSections = [
  { id: "vocabulary", title: "词汇辨析与搭配", label: "词汇" },
  { id: "grammar", title: "核心语法与句法", label: "语法" },
  { id: "reading", title: "短篇学术阅读定位", label: "阅读" },
  { id: "listening", title: "短音频精听辨析", label: "听力" },
];

export const placementPassageTitle = "Reading before borrowing";
export const placementPassage = `Visitors to Mereford Library sometimes pulled a novel from the display by the door, read a page and put it back. Staff wondered whether letting visitors read an opening line before touching a book would change what they took home. They set aside one table for a two-week trial and chose twelve novels that had rarely been borrowed in the previous year.

During the first week, six novels stood beside cards bearing a short extract and the other six had no cards. Each card reproduced the first two sentences of the novel, without a plot summary or a recommendation. On the following Monday, the librarians moved the cards to the other six titles and left every book in its original position. Whenever a copy was borrowed, an assistant put another copy of the same title in its place.

Across the two weeks, the twelve novels together accounted for more loans when displayed with extracts than when displayed without them. The loan totals were easy to collect, although they gave no indication of how many people had stopped at the table and left empty-handed.

During the second week, a school held an evening meeting next door. Several parents visited the library afterwards, but the team had no way to tell how many of them borrowed a book. For the next trial, staff wanted to count the people who stopped at the table as well as the books they borrowed.`;

// Cue boundaries match input-audio/marks.json. Keeping these four short turns
// here lets the quiz load without downloading the full listening collection.
function cue(sourceId, sourceTurn, start, end, transcript) {
  return { sourceId, sourceTurn, start, end, transcript, audio: `/input-audio/${sourceId}.mp3` };
}

export const placementQuestions = [
  {
    id: "v1", section: "vocabulary", band: 5, kind: "choice",
    prompt: "Before choosing a site, the researchers will ___ a survey of local households.",
    options: ["pose", "conduct", "undergo", "commit"], answer: 1,
    evidence: "conduct a survey",
    explanation: "研究人员是调查的组织者，组织并开展调查用 conduct a survey。pose 常搭配 a question，undergo 指亲身经历某事。",
  },
  {
    id: "v2", section: "vocabulary", band: 6, kind: "choice",
    prompt: "Daily visitor numbers fluctuated throughout June. Which pattern does the verb describe?",
    options: ["A steady rise", "An uninterrupted decline", "A level that stayed constant", "Repeated rises and falls"], answer: 3,
    evidence: "fluctuated throughout June",
    explanation: "fluctuate 指数值上下波动。它描述的是变化过程，单凭这个词无法判断月底的数值比月初高还是低。",
  },
  {
    id: "v3", section: "vocabulary", band: 6.5, kind: "choice",
    prompt: "Interviews conducted by a second team corroborated the original survey findings. What did the interviews provide?",
    options: ["Further evidence in support of the findings", "A narrower definition of the research topic", "Evidence that contradicted the findings", "A substitute for the original survey questions"], answer: 0,
    evidence: "corroborated the original survey findings",
    explanation: "corroborate 表示用另外的证据印证已有发现。第二组的访谈为原调查结果提供了佐证。",
  },
  {
    id: "v4", section: "vocabulary", band: 7.5, kind: "choice",
    prompt: "The authors call the link between the two trends “tenuous at best”. Which paraphrase preserves their judgement?",
    options: ["The link is clear under ideal conditions.", "The link is weak, but only in the poorest studies.", "Even the most favourable interpretation gives a weak link.", "The authors expect the link to strengthen over time."], answer: 2,
    evidence: "tenuous at best",
    explanation: "tenuous 表示薄弱，at best 给判断设了上限：即使采用最有利的解释，这种联系也只能算薄弱。",
  },
  {
    id: "g1", section: "grammar", band: 5, kind: "choice",
    prompt: "The list of sites near the two rivers ___ one protected wetland.",
    options: ["include", "have included", "includes", "were including"], answer: 2,
    evidence: "The list … includes one protected wetland.",
    explanation: "主语的中心词是单数 list。sites 和 rivers 都在介词短语中，所以谓语用单数 includes。",
  },
  {
    id: "g2", section: "grammar", band: 6, kind: "choice",
    prompt: "The two reservoirs, neither of ___ supplies drinking water, will be drained for inspection.",
    options: ["which", "them", "whose", "that"], answer: 0,
    evidence: "the two reservoirs, neither of which supplies drinking water",
    explanation: "逗号间是补充说明 reservoirs 的非限制性定语从句。介词 of 后用指物的关系代词 which，neither of which 表示“两者都不”。",
  },
  {
    id: "g3", section: "grammar", band: 6.5, kind: "choice",
    prompt: "___ in opaque bags immediately after collection, the samples were protected from light during transport.",
    options: ["Having sealed", "Sealing", "To seal", "Sealed"], answer: 3,
    evidence: "Sealed in opaque bags …, the samples were protected from light",
    explanation: "样本是密封动作的承受者。句首用过去分词 Sealed，可还原为 After they were sealed in opaque bags。",
  },
  {
    id: "g4", section: "grammar", band: 7.5, kind: "choice",
    prompt: "The discrepancy became apparent only after the records were digitised. Which sentence preserves this sequence in standard written English?",
    options: [
      "Not until the discrepancy became apparent were the records digitised.",
      "Not until the records were digitised did the discrepancy become apparent.",
      "Not until the records were digitised the discrepancy became apparent.",
      "Not until were the records digitised did the discrepancy become apparent.",
    ], answer: 1,
    evidence: "Not until the records were digitised did the discrepancy become apparent.",
    explanation: "原句先有记录数字化，之后才发现差异。Not until 放在句首时，时间从句保持陈述语序，主句用 did 加主语和动词原形。",
  },
  {
    id: "r1", section: "reading", band: 5, kind: "tfng",
    prompt: "“The librarians changed the positions of the novels at the start of week two.” Which judgement and reason fit the passage?",
    options: [
      "False — the cards moved while the books stayed in place.",
      "True — each replacement copy went to a different position.",
      "Not Given — the arrangement in week two is never described.",
      "True — the other six novels moved to a second table.",
    ], answer: 0,
    evidence: "On the following Monday, the librarians moved the cards to the other six titles and left every book in its original position.",
    explanation: "第二周周一移走的是卡片。原文明说每本书都留在原位，与题干的说法相反，应判 False。",
  },
  {
    id: "r2", section: "reading", band: 6, kind: "tfng",
    prompt: "“Most borrowers in the second week were parents who had attended the meeting.” Which judgement and reason fit the passage?",
    options: [
      "False — all the parents left without borrowing.",
      "True — several parents visited after the meeting.",
      "False — most parents borrowed during the first week.",
      "Not Given — the parents’ share of borrowers is unknown.",
    ], answer: 3,
    evidence: "Several parents visited the library afterwards, but the team had no way to tell how many of them borrowed a book.",
    explanation: "原文只确认几位家长到访，连其中有几人借书都无从得知，自然也无法判断他们在借书者中是否占多数，应判 Not Given。",
  },
  {
    id: "r3", section: "reading", band: 6.5, kind: "choice",
    prompt: "What did the assistant achieve by replacing a borrowed copy?",
    options: ["The number of loans per reader was limited.", "The same title remained available to the next visitor.", "The next visitor saw a different opening extract.", "The two sets of novels changed places after each loan."], answer: 1,
    evidence: "Whenever a copy was borrowed, an assistant put another copy of the same title in its place.",
    explanation: "same title 是同一本书的另一册。补上它，下一位访客仍能借到这个书名，书的种类没有因上一笔借阅而减少。",
  },
  {
    id: "r4", section: "reading", band: 7.5, kind: "choice",
    prompt: "Which conclusion stays within the evidence provided by the loan totals?",
    options: [
      "Reading a card made each visitor more likely to borrow.",
      "More people stopped at the table when cards were visible.",
      "Taken together, the novels were borrowed more often when shown with extracts.",
      "Every title gained the same number of loans from having a card.",
    ], answer: 2,
    evidence: "Across the two weeks, the twelve novels together accounted for more loans when displayed with extracts than when displayed without them.",
    explanation: "together 表明比较的是十二种小说的合计借阅量。这个总数不能说明每种书的变化幅度、停留人数或个人借阅的原因。",
  },
  {
    id: "l1", section: "listening", band: 5, kind: "choice",
    ...cue("homestay", 3, 47.3018, 61.4389, "I'll arrive in September. My classes start on the last Monday of that month. I'd like the weekend before that to find my way around. My sister visited you in August and said the town was quite busy then."),
    prompt: "In which month will the speaker arrive?",
    options: ["July", "August", "September", "October"], answer: 2,
    evidence: "I'll arrive in September.",
    explanation: "说话人第一句交代自己九月抵达。后面提到的八月是姐姐到访的月份。",
  },
  {
    id: "l2", section: "listening", band: 6, kind: "choice",
    ...cue("cycle-hire", 12, 172.5032, 188.4401, "A mechanic goes round every morning and checks the returned bikes for damage. The refund goes back on your card once yours has been checked. You don't have to come back to sign anything. We'll send the receipt by email."),
    prompt: "What must happen before the refund is issued?",
    options: ["The rider signs a form in person.", "The returned bike is inspected.", "The rider replies to an email.", "A paper receipt is posted."], answer: 1,
    evidence: "The refund goes back on your card once yours has been checked.",
    explanation: "once 引出退款的前提，yours 指听话人归还的自行车。车经检查后才会退款，邮件只是用来发收据。",
  },
  {
    id: "l3", section: "listening", band: 6.5, kind: "choice",
    ...cue("commuter", 2, 27.466, 41.75, "For the travel diaries, the problem only became obvious when I looked at the comments. Once people started writing down every trip, a few combined errands that they would normally make separately. Our method seems to have changed the behaviour we were trying to describe."),
    prompt: "How did keeping a diary affect some participants’ travel?",
    options: ["They stopped recording trips made on foot.", "They split a single outing into shorter journeys.", "They made extra trips to complete their diaries.", "They combined trips they would usually make separately."], answer: 3,
    evidence: "Once people started writing down every trip, a few combined errands that they would normally make separately.",
    explanation: "combined errands 指把原本分开跑的几件事合在一次出行中办完。记录行程这件事改变了部分参与者的出行方式。",
  },
  {
    id: "l4", section: "listening", band: 7.5, kind: "choice",
    ...cue("street-names", 7, 153.5465, 173.6724, "Then there was Orchard Row. Three people we spoke to all recalled the same explanation for its name. That sounded like independent confirmation until we asked where they had heard the story. Each of them produced the same guidebook. We had one published account repeated three times."),
    prompt: "Why did agreement among the three interviewees add less weight to the explanation than the researchers first thought?",
    options: ["Their accounts all derived from a single source.", "They disagreed about which street the guidebook described.", "They had each written a different edition of the guidebook.", "The researchers had interviewed the same person three times."], answer: 0,
    evidence: "We had one published account repeated three times.",
    explanation: "三名受访者都从同一本指南得知这个说法。表面上的三次印证只能追溯到一个来源，因此证据的独立性有限。",
  },
];
