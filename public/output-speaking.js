export const speakingParts = [
  { number: 1, title: "个人访谈", card: "Interview" },
  { number: 2, title: "个人陈述", card: "Cue card" },
  { number: 3, title: "抽象讨论", card: "Discussion" },
];

export const speakingThemes = [
  {
    id: "s-new-team",
    category: "职场与学习",
    idioms: [
      ["find my feet", "逐渐熟悉新环境"],
      ["show me the ropes", "带我熟悉工作方法"],
      ["get the hang of it", "开始掌握窍门"],
    ],
    week: 1,
    cue: "Describe a time you joined a group whose routines were unfamiliar.",
    bullets: [
      "What was the group?",
      "What did you initially misunderstand?",
      "Who or what helped?",
      "What changed in your behaviour?",
    ],
    follow: [
      "Do organisations rely too heavily on new staff to ask questions?",
      "Should an employer still run an induction if most recruits already have experience?",
      "Would written instructions be enough for a team working entirely online?",
    ],
    strong:
      "I felt welcome, but I did the wrong task on Tuesday because two teams used the same abbreviation.",
    annotation:
      "Contrast the social welcome with the practical misunderstanding, then give the Tuesday incident.",
  },
  {
    id: "s-appointments",
    category: "经历与事件",
    idioms: [
      ["something came up", "临时有事"],
      ["fit someone in", "挤出时间安排见面"],
      ["on the dot", "整点准时"],
    ],
    week: 2,
    cue: "Describe an occasion when you had to rearrange an important meeting.",
    bullets: [
      "What was planned?",
      "What changed?",
      "How did you contact the other person?",
      "What was finally agreed?",
    ],
    follow: [
      "When is it reasonable to charge a customer for a missed appointment?",
      "Would your answer change if the service had already found another customer?",
      "Who should bear the cost when the provider, rather than the customer, cancels?",
    ],
    strong:
      "I offered two mornings instead of asking the client to start the whole booking process again.",
    annotation:
      "Explain how your action reduced the work the other person had to do.",
  },
  {
    id: "s-directions",
    category: "地点",
    idioms: [
      ["get my bearings", "辨清方向"],
      ["take a wrong turning", "在路口转错方向"],
      ["just round the corner", "就在拐角附近"],
    ],
    week: 3,
    cue: "Describe a journey on which a route that looked simple became difficult.",
    bullets: [
      "Where were you going?",
      "What information did you have?",
      "What decision did you make?",
      "How did the journey end?",
    ],
    follow: [
      "Should transport maps favour simplicity or geographical accuracy?",
      "Would the same map serve tourists and daily commuters equally well?",
      "How might planners tell whether a new sign actually helps people?",
    ],
    strong:
      "The station names were clear; what the map concealed was the fifteen-minute walk between the platforms.",
    annotation:
      "Show the gap between the map and the experience using a measured detail.",
  },
  {
    id: "s-customer",
    category: "物品与技术",
    idioms: [
      ["fall apart", "散架、坏掉"],
      ["sort it out", "把问题解决好"],
      ["get my money back", "拿到退款"],
    ],
    week: 4,
    cue: "Describe a time when you resolved a problem with something you bought.",
    bullets: [
      "What was wrong?",
      "What evidence could you offer?",
      "What did the seller propose?",
      "Was the result fair?",
    ],
    follow: [
      "Who should prove that damage happened before an item was delivered?",
      "Would a rule that favours every customer affect small sellers differently?",
      "When is repair preferable even if a refund is easier to arrange?",
    ],
    strong:
      "The seller offered credit, which sounded generous until I realised I would have to buy the same unsuitable size again.",
    annotation:
      "Distinguish the face value of an offer from whether it solves the actual problem.",
  },
  {
    id: "s-experience",
    category: "职场与学习",
    idioms: [
      ["pick it up as I go along", "边做边学"],
      ["through trial and error", "靠反复尝试"],
      ["come in handy", "在需要时派上用场"],
    ],
    week: 5,
    cue: "Describe a skill you learned outside formal education.",
    bullets: [
      "What motivated you?",
      "How did you practise?",
      "Who gave feedback?",
      "When did the skill work in a new situation?",
    ],
    follow: [
      "Does practical experience prove somebody can teach the same skill?",
      "How could employers assess a candidate without a formal qualification?",
      "Would trial shifts make recruitment fairer or disadvantage some applicants?",
    ],
    strong:
      "I could follow the instructor's sequence, but I only knew I understood it when a missing tool forced me to change the order.",
    annotation:
      "Use a genuinely new situation as evidence of independent learning.",
  },
  {
    id: "s-handover",
    category: "职场与学习",
    idioms: [
      ["bring someone up to speed", "让接手的人了解进展"],
      ["tie up loose ends", "处理未完成的小事"],
      ["pick up where I left off", "从我停下的地方接着做"],
    ],
    week: 6,
    cue: "Describe a time you handed over responsibility for an unfinished task.",
    bullets: [
      "What remained?",
      "Who took over?",
      "What did you record?",
      "How did you know the handover worked?",
    ],
    follow: [
      "Can documenting every step ever make work less safe?",
      "Which details should be compulsory in a handover and which can be omitted?",
      "How should a team react when a record conflicts with an experienced worker's memory?",
    ],
    strong:
      "I wrote down the test that still had to pass, not just the reassuring fact that the machine had restarted.",
    annotation:
      "Replace a vague status with a decision someone else can act on.",
  },
  {
    id: "s-housing",
    category: "地点",
    idioms: [
      ["within easy reach", "很方便就能到达"],
      ["a stone’s throw from", "离某处极近"],
      ["feel at home", "感觉自在、住得习惯"],
    ],
    week: 7,
    cue: "Describe two places you compared before choosing where to stay.",
    bullets: [
      "What were your constraints?",
      "Which costs were visible?",
      "What surprised you?",
      "What did you choose?",
    ],
    follow: [
      "How should a renter compare a cheaper home with a longer commute?",
      "Would the same calculation work for a person with unpredictable working hours?",
      "Should employers influence where workers live by paying travel allowances?",
    ],
    strong:
      "The cheaper flat saved forty pounds a month, but the last bus left before my shift finished twice a week.",
    annotation: "Link a numerical saving with a practical limit.",
  },
  {
    id: "s-clarify",
    category: "经历与事件",
    idioms: [
      ["get our wires crossed", "双方产生了误会"],
      ["clear things up", "把误会说清楚"],
      ["on the same page", "对事情的理解一致"],
    ],
    week: 8,
    cue: "Describe a conversation in which two people understood the same instruction differently.",
    bullets: [
      "What was the phrase?",
      "What did each person think?",
      "How did you check?",
      "What happened afterwards?",
    ],
    follow: [
      "Why can asking a simple question be difficult in a senior meeting?",
      "Could anonymous feedback improve decisions or lower accountability?",
      "What signs would convince you that an instruction had become clearer?",
    ],
    strong:
      "When the manager said a visitor count, I pictured people; my colleague pictured questions, so one family could produce five entries.",
    annotation:
      "Give both interpretations of the same expression and show their consequence.",
  },
  {
    id: "s-locker",
    category: "物品与技术",
    idioms: [
      ["walk someone through it", "一步一步演示给对方看"],
      ["figure it out", "弄明白怎么操作"],
      ["give it a go", "亲自试一试"],
    ],
    week: 9,
    cue: "Describe a process you explained to someone who had never used it.",
    bullets: [
      "What did they want to do?",
      "Which step was easy to miss?",
      "What example did you use?",
      "What could they do independently afterwards?",
    ],
    follow: [
      "Does an automated service increase access for all users?",
      "When should an employer pay for a staffed alternative?",
      "How could designers discover the users excluded by a successful-looking service?",
    ],
    strong:
      "I asked my neighbour to try the collection code himself; that was when we noticed it expired before the evening train arrived.",
    annotation:
      "Give a concrete failed step that reveals an overlooked condition.",
  },
  {
    id: "s-complaint",
    category: "经历与事件",
    idioms: [
      ["make it up to someone", "为给对方造成的麻烦作补偿"],
      ["hear me out", "耐心听我说完"],
      ["meet me halfway", "各让一步达成协议"],
    ],
    week: 10,
    cue: "Describe a complaint that was handled particularly well or badly.",
    bullets: [
      "What was promised?",
      "What went wrong?",
      "What did each side consider fair?",
      "What did you learn?",
    ],
    follow: [
      "Should compensation reflect the price paid or the inconvenience caused?",
      "Is the answer different for an essential service such as transport?",
      "Could an apology sometimes achieve more than a voucher?",
    ],
    strong:
      "The refund covered my booking but not the late train I had to take, which explains why the first offer felt incomplete.",
    annotation: "Explain the relationship between loss and remedy.",
  },
  {
    id: "s-figures",
    category: "职场与学习",
    idioms: [
      ["at first glance", "乍看之下"],
      ["tell a different story", "反映出另一种情况"],
      ["look into it", "进一步调查"],
    ],
    week: 11,
    cue: "Describe a time a number changed your interpretation of a situation.",
    bullets: [
      "What did the number measure?",
      "What had you believed?",
      "What comparison did you make?",
      "What did the number fail to show?",
    ],
    follow: [
      "Can a simple measure improve a public service while also distorting its priorities?",
      "Who should choose which performance measures are published?",
      "If an indicator improves, what evidence would persuade you the service has improved too?",
    ],
    strong:
      "Enquiries rose each month, while completed repairs actually fell in June; I had been treating two different queues as one.",
    annotation:
      "Separate demand from completed work before interpreting a trend.",
  },
  {
    id: "s-error",
    category: "经历与事件",
    idioms: [
      ["slip through the net", "被疏漏、逃过检查"],
      ["get to the bottom of it", "查清事情的根源"],
      ["learn the hard way", "吃了苦头才学会"],
    ],
    week: 12,
    cue: "Describe a mistake from which a team learned something useful.",
    bullets: [
      "What was the error?",
      "How was it discovered?",
      "What alternative explanation was considered?",
      "What changed?",
    ],
    follow: [
      "Why do teams sometimes blame an individual for a system problem?",
      "Could reducing the number of error reports ever indicate a worse culture?",
      "What evidence would support changing a procedure after one incident?",
    ],
    strong:
      "Reports fell after we shortened the form, but we also checked what happened to the number of jobs inspected.",
    annotation: "Identify a second quantity needed to interpret a change.",
  },
  {
    id: "s-position",
    category: "经历与事件",
    idioms: [
      ["see someone’s point", "理解对方的理由"],
      ["give it some thought", "认真想一想"],
      ["have second thoughts", "重新考虑原先的看法"],
    ],
    week: 13,
    cue: "Describe a discussion in which a good example changed or refined your view.",
    bullets: [
      "Where did it happen?",
      "What was your first view?",
      "What example mattered?",
      "What did you still disagree about?",
    ],
    follow: [
      "When can a vivid example be less useful than a large survey?",
      "Should a decision-maker ever act on a single case?",
      "How do you distinguish a genuine exception from evidence that a rule is wrong?",
    ],
    strong:
      "The recording helped one colleague working nights, but it didn't replace the immediate feedback she needed in a practical lesson.",
    annotation:
      "Qualify a claim when different parts of the task work differently.",
  },
  {
    id: "s-price",
    category: "物品与技术",
    idioms: [
      ["shop around", "货比三家"],
      ["hidden extras", "未算进标价的额外费用"],
      ["good value for money", "花的钱很值"],
    ],
    week: 14,
    cue: "Describe a decision in which the cheapest advertised price was not the best option.",
    bullets: [
      "What were you comparing?",
      "Which costs were easy to overlook?",
      "What did you recommend?",
      "Who was affected?",
    ],
    follow: [
      "Should sellers have to advertise the complete cost of using a product?",
      "Would that rule work when delivery depends on where a buyer lives?",
      "How could a buyer account for risks that cannot be expressed as a price?",
    ],
    strong:
      "Once we added delivery and storage, the supposedly expensive supplier was cheaper for the whole order.",
    annotation: "Compare the same cost categories on both sides.",
  },
  {
    id: "s-survey",
    category: "社会与环境",
    idioms: [
      ["have a say", "有机会发表意见"],
      ["leave someone out", "漏掉某个人"],
      ["speak up", "主动说出自己的看法"],
    ],
    week: 15,
    cue: "Describe a time someone's opinion was missing from a discussion.",
    bullets: [
      "Whose views were heard?",
      "Who was absent?",
      "How did you notice?",
      "Did the decision change?",
    ],
    follow: [
      "Is an online survey democratic if participation is open to everyone?",
      "How could researchers hear from people who have stopped using a service?",
      "Could deliberately recruiting rare groups make results harder to interpret?",
    ],
    strong:
      "The station survey reached current cyclists easily, but it couldn't tell us why former riders stopped coming.",
    annotation: "Explain who the method reaches and who it misses.",
  },
  {
    id: "s-priority",
    category: "社会与环境",
    idioms: [
      ["first things first", "先处理最要紧的事"],
      ["put something on hold", "把某件事暂时搁置"],
      ["deal with it on the spot", "当场处理"],
    ],
    week: 16,
    cue: "Describe a situation in which several problems competed for attention.",
    bullets: [
      "What happened?",
      "Which risk came first?",
      "How did you explain the choice?",
      "What did you postpone?",
    ],
    follow: [
      "Should a rare serious risk take priority over a frequent minor one?",
      "How could managers explain such a decision to people whose problems must wait?",
      "Would public attention change what should be addressed first?",
    ],
    strong:
      "The broken sign annoyed more visitors, but the loose handrail could injure the next person who reached for it.",
    annotation: "Compare frequency with severity in two concrete cases.",
  },
  {
    id: "s-feedback",
    category: "职场与学习",
    idioms: [
      ["put someone at ease", "让对方放松"],
      ["get the point across", "把要点讲明白"],
      ["take feedback on board", "听取并采纳反馈"],
    ],
    week: 17,
    cue: "Describe feedback you changed so that another person could use it.",
    bullets: [
      "Who needed the feedback?",
      "What was unhelpful before?",
      "What words or example did you use?",
      "What did they try next?",
    ],
    follow: [
      "Does direct feedback always save time?",
      "How should a manager respond if two colleagues prefer different feedback styles?",
      "Which matters more, the intention of the speaker or the effect on the listener?",
    ],
    strong:
      "Instead of saying the guide was confusing, I showed the point where I had pressed save before choosing a collection date.",
    annotation: "Replace a judgement with an observable action.",
  },
  {
    id: "s-environment",
    category: "社会与环境",
    idioms: [
      ["cut down on waste", "减少浪费"],
      ["throw things away", "把东西扔掉"],
      ["do my bit", "尽我自己的一份力"],
    ],
    week: 18,
    cue: "Describe a change that was intended to reduce waste.",
    bullets: [
      "What was the old practice?",
      "What changed?",
      "Who had to participate?",
      "How could you judge its effect?",
    ],
    follow: [
      "Can a reusable product be less environmentally helpful than a disposable one?",
      "Who should be responsible when users do not return an item?",
      "What information would you need before recommending the same scheme elsewhere?",
    ],
    strong:
      "A bigger number of cups came back, but we also sent out more; the return rate told a different part of the story.",
    annotation:
      "Use both numerator and denominator, and qualify the conclusion.",
  },
  {
    id: "s-transfer",
    category: "职场与学习",
    idioms: [
      ["know it inside out", "对它了如指掌"],
      ["think on my feet", "临场迅速想办法"],
      ["get stuck", "遇到困难进行不下去"],
    ],
    week: 19,
    cue: "Describe something you thought you had mastered until the situation changed.",
    bullets: [
      "What did you practise?",
      "What was different later?",
      "How did you adapt?",
      "How would you teach it now?",
    ],
    follow: [
      "What distinguishes remembering a solution from learning a transferable skill?",
      "Should examinations reward a familiar method applied accurately?",
      "How could a trainer test transfer without making a task unfairly unfamiliar?",
    ],
    strong:
      "I remembered every button in the demonstration, but a changed screen layout showed that I hadn't learned the decision behind the buttons.",
    annotation:
      "Describe the underlying rule and how a changed surface exposes it.",
  },
  {
    id: "s-pressure",
    category: "经历与事件",
    idioms: [
      ["a tight spot", "左右为难的处境"],
      ["make the call", "作出决定"],
      ["buy some time", "争取一点时间"],
    ],
    week: 20,
    cue: "Describe an urgent decision made with incomplete information.",
    bullets: [
      "What was at stake?",
      "What did you know?",
      "What remained uncertain?",
      "How did you communicate your decision?",
    ],
    follow: [
      "When is delaying a decision the riskier choice?",
      "Should somebody be judged by the outcome if the original reasoning was sound?",
      "Would you make the same choice if the cost fell on someone else?",
    ],
    strong:
      "We moved the session because the inspection time was unknown, although the hall eventually reopened before lunch.",
    annotation:
      "Separate what could be known then from what became clear later.",
  },
  {
    id: "s-sources",
    category: "物品与技术",
    idioms: [
      ["hear it first-hand", "亲耳听当事人讲述"],
      ["take it with a pinch of salt", "对消息保留几分怀疑"],
      ["check it against another source", "找另一来源交叉核实"],
    ],
    week: 21,
    cue: "Describe a time when two sources gave you different information.",
    bullets: [
      "What was the question?",
      "How did the sources differ?",
      "How did you investigate?",
      "Which uncertainty remained?",
    ],
    follow: [
      "Does a more recent source always deserve more weight?",
      "What should a journalist do when two credible accounts cannot be reconciled?",
      "When is it better to publish an uncertainty than wait for certainty?",
    ],
    strong:
      "The new web page listed the gate correctly, but the old paper map still showed the step-free route more clearly.",
    annotation:
      "Evaluate sources against a specific decision rather than ranking them globally.",
  },
  {
    id: "s-evidence",
    category: "社会与环境",
    idioms: [
      ["dig a little deeper", "再深入了解一些"],
      ["jump to conclusions", "仓促下结论"],
      ["the bigger picture", "更全面的背景"],
    ],
    week: 22,
    cue: "Describe an apparently convincing claim that needed a closer look.",
    bullets: [
      "What was the claim?",
      "What evidence supported it?",
      "What was missing?",
      "What cautious conclusion would you draw?",
    ],
    follow: [
      "How much evidence is enough to justify a trial rather than a permanent policy?",
      "Should a good outcome for one group justify a small loss for another?",
      "If a before-and-after comparison is all you have, what else would you ask?",
    ],
    strong:
      "Thirty-four travellers said they would otherwise drive; that answer isn't the same as measuring thirty-four cars removed from traffic.",
    annotation: "Distinguish a reported alternative from an observed outcome.",
  },
  {
    id: "s-interview",
    category: "职场与学习",
    idioms: [
      ["put me on the spot", "让我当场回答棘手的问题"],
      ["off the top of my head", "当下未经仔细推敲地说"],
      ["talk it through", "把思路仔细说一遍"],
    ],
    week: 23,
    cue: "Describe a question that made you reconsider your first answer.",
    bullets: [
      "Where were you?",
      "What did you first say?",
      "What was the follow-up?",
      "How did your explanation change?",
    ],
    follow: [
      "Do difficult follow-up questions reveal ability or reward confidence?",
      "How could interviewers compare candidates fairly when follow-ups differ?",
      "Should changing an answer during an interview count in a candidate's favour?",
    ],
    strong:
      "I changed the deadline when the interviewer added the missing approval step, and explained which part of my first estimate no longer held.",
    annotation:
      "Identify the changed premise rather than merely reversing your opinion.",
  },
  {
    id: "s-recommend",
    category: "经历与事件",
    idioms: [
      ["weigh up the options", "权衡各个选择"],
      ["try it out", "先试试看"],
      ["keep an open mind", "对不同的可能性保持开放"],
    ],
    week: 24,
    cue: "Describe a recommendation you made while some facts were still uncertain.",
    bullets: [
      "Who asked?",
      "What evidence did you have?",
      "What limits did you state?",
      "How could the advice be reviewed?",
    ],
    follow: [
      "Can cautious language make a useful recommendation seem weaker than it is?",
      "When should a professional refuse to advise until more is known?",
      "How could a time-limited trial protect people affected by a poor recommendation?",
    ],
    strong:
      "I recommended two early sessions for a month, with attendance recorded separately, rather than promising that every early opening would pay for itself.",
    annotation:
      "Replace an unbounded claim with a reversible trial and a measure.",
  },
  {
    id: "s-review",
    category: "职场与学习",
    idioms: [
      ["go back to the drawing board", "退回去重新构思"],
      ["tighten it up", "把表述改得更紧凑"],
      ["start from scratch", "从头开始"],
    ],
    week: 25,
    cue: "Describe a piece of work that improved after revision.",
    bullets: [
      "What was weak in the first version?",
      "Which feedback did you use?",
      "What did you change?",
      "Would the improvement transfer to a new task?",
    ],
    follow: [
      "Do scores on a revised answer prove independent improvement?",
      "Whose feedback is most valuable when several reviewers disagree?",
      "How might you check whether somebody can repeat the improvement unaided?",
    ],
    strong:
      "My second draft was clearer, but a fresh prompt without the tutor's notes was a better test of what I could now do alone.",
    annotation:
      "Contrast editing an existing answer with transferring a skill.",
  },
  {
    id: "s-decision",
    category: "社会与环境",
    idioms: [
      ["reach a compromise", "达成折中方案"],
      ["make a difference", "产生实际影响"],
      ["keep an eye on things", "继续留意事态发展"],
    ],
    week: 26,
    cue: "Describe a group decision that changed the way a service was run.",
    bullets: [
      "Who used the service?",
      "What options were considered?",
      "What trade-off was accepted?",
      "What happened later?",
    ],
    follow: [
      "Can a longer queue be evidence that a free service is succeeding?",
      "How should organisers balance teaching visitors with helping more people?",
      "If money allowed only one extra volunteer, where would you put that person and why?",
    ],
    strong:
      "Hiring another repairer might shorten the queue, yet someone at the entrance could prevent three unsuitable jobs from reaching the repair table at all.",
    annotation: "Compare two mechanisms before choosing where to intervene.",
  },
  {
    id: "s-patient-teacher", title: "教会你一件事的人", topic: "Learning from someone", category: "人物",
    warmups: ["Who do you usually ask when you need help?", "What do you find easy to teach other people?"],
    cue: "Describe a person who took the time to teach you something.",
    bullets: ["Who was this person?", "What were you trying to learn?", "How did they help when you struggled?", "Why has this lesson stayed with you?"],
    follow: ["What makes someone a patient teacher?", "When is it helpful to let a learner make mistakes?", "How could schools recognise teaching that only shows results years later?"],
    strong: "My aunt let me unpick the crooked seam myself. The next time the fabric bunched up, I knew exactly where to look.",
    annotation: "用一个具体动作说明对方如何教，再说你独自做时发生了什么。",
    idioms: [["talk me through it", "一步步讲给我听"], ["take my time", "按自己的节奏慢慢来"], ["stick with me", "让我一直记得"]],
  },
  {
    id: "s-good-neighbour", title: "值得信赖的邻居", topic: "Neighbours", category: "人物",
    warmups: ["How often do you see your neighbours?", "Where do people in your building stop to chat?"],
    cue: "Describe a neighbour who made a difference to your everyday life.",
    bullets: ["How did you meet?", "What did this person do?", "How did you respond?", "How has your relationship changed since then?"],
    follow: ["What encourages neighbours to look after one another?", "How can people offer help while respecting privacy?", "Do shared spaces still matter when residents have a group chat?"],
    strong: "He used to bring up my post when the lift broke down. We still have tea on Thursdays, even though the lift was fixed months ago.",
    annotation: "用两个日常细节交代一次帮助怎样发展成长期关系。",
    idioms: [["lend a hand", "搭把手"], ["pop round", "顺道到对方家坐坐"], ["look out for each other", "彼此照应"]],
  },
  {
    id: "s-quiet-place", title: "可以安静坐一会儿的地方", topic: "Quiet places", category: "地点",
    warmups: ["Is the street where you live usually quiet?", "When do you prefer to have some time alone?"],
    cue: "Describe a quiet place you like to spend time in.",
    bullets: ["Where is it?", "How did you discover it?", "What can you hear or see there?", "What do you enjoy doing there?"],
    follow: ["Who needs quiet public spaces most?", "How can planners protect a quiet area that has become popular?", "Should residents expect the same level of quiet at every time of day?"],
    strong: "At lunch I sit behind the old greenhouse. I can still hear the buses pulling away, but the brick wall takes the edge off the noise.",
    annotation: "用听得到的声音和挡住声音的实物描写安静的程度。",
    idioms: [["switch off", "让脑子放松下来"], ["a bit of peace and quiet", "片刻清静"], ["tucked away", "藏在不显眼的地方"]],
  },
  {
    id: "s-street-stalls", title: "想再去逛的街市", topic: "Markets", category: "地点",
    warmups: ["Where do you usually buy fresh food?", "Do you like to shop with someone else?"],
    cue: "Describe an outdoor market that you would like to visit again.",
    bullets: ["Where was it?", "Who did you go with?", "What did one stall sell?", "What would you do differently on another visit?"],
    follow: ["Why do shoppers return to the same stall?", "Which kinds of local shops benefit from a busy street market?", "How could a town keep market space affordable for new traders?"],
    strong: "The woman at the pear stall cut two varieties into slices for us. Next time I'd go a week earlier, while the smaller variety is still in season.",
    annotation: "用摊位上的一次互动说明重访的原因和时机。",
    idioms: [["have a browse", "随意逛逛看看"], ["catch my eye", "吸引我的目光"], ["pick up a bargain", "买到物美价廉的东西"]],
  },
  {
    id: "s-handmade-gift", title: "亲手制作的礼物", topic: "Making things", category: "物品与技术",
    warmups: ["Do you enjoy making things by hand?", "What tools do you use at home?"],
    cue: "Describe something you made with your own hands to give to another person.",
    bullets: ["Who was it for?", "Why did you choose to make it?", "Which part took the most work?", "How did the person use it?"],
    follow: ["What makes a handmade gift feel personal?", "How should a craft worker decide what to charge for their time?", "Which practical skills are worth teaching even when machines can do the same work?"],
    strong: "I sewed a row of deep pockets into a canvas roll for my sister's brushes. She showed me a photo from her first painting trip: every brush had stayed in its own pocket.",
    annotation: "用使用者的一个具体需求说明设计选择，再讲一个收到礼物后的细节。",
    idioms: [["make something from scratch", "从原材料动手做起"], ["put a lot of thought into it", "花了很多心思设计"], ["get it just right", "反复调整到恰到好处"]],
  },
  {
    id: "s-helpful-app", title: "改变日常习惯的应用", topic: "Everyday technology", category: "物品与技术",
    warmups: ["Which app did you use first this morning?", "How do you decide whether to keep a new app?"],
    cue: "Describe an app that changed the way you organise part of your day.",
    bullets: ["What did you do before?", "How did you hear about the app?", "Which feature do you actually use?", "When do you prefer to manage without it?"],
    follow: ["Why do people give up on some time-saving apps?", "Who might be excluded when an everyday service moves to an app?", "What responsibility do designers have for users’ attention?"],
    strong: "I pin the final bus home to my phone screen. One glance tells me whether I can stay for another song, even when the venue is too noisy to hear an announcement.",
    annotation: "描述一个反复出现的小决定，让听者明白这个功能何时有用。",
    idioms: [["keep track of", "持续掌握进度或动向"], ["at a glance", "一眼就能看清"], ["save me the hassle", "省去我的麻烦"]],
  },
  {
    id: "s-first-performance", title: "第一次在别人面前表演", topic: "Performing", category: "经历与事件",
    warmups: ["Do you enjoy listening to live music?", "When did you last watch someone perform?"],
    cue: "Describe an occasion when you performed in front of other people for the first time.",
    bullets: ["What were you performing?", "Who was there?", "What happened in the first few moments?", "How did you feel afterwards?"],
    follow: ["Why do some people enjoy performing more than rehearsing?", "How can an audience help an inexperienced performer?", "Should schools ask every pupil to take part in a public performance?"],
    strong: "My first line came out as a whisper. Then I spotted my brother mouthing the words from the second row, and by the chorus I could actually hear my own voice.",
    annotation: "用声音的变化和台下的一个动作串起紧张到放松的过程。",
    idioms: [["have butterflies in my stomach", "紧张得心里七上八下"], ["lose my place", "忘记说到或演到哪里"], ["get into the swing of it", "渐渐进入状态"]],
  },
  {
    id: "s-changed-plans", title: "出行计划临时改变", topic: "Unexpected changes", category: "经历与事件",
    warmups: ["How far ahead do you plan a day out?", "What do you usually take with you for a short trip?"],
    cue: "Describe a day out that turned out differently from what you had planned.",
    bullets: ["What had you planned to do?", "What caused the change?", "What did you do instead?", "How do you remember the day now?"],
    follow: ["Who finds last-minute changes particularly difficult?", "How much flexibility should a tour organiser build into a trip?", "When does a backup plan become an unnecessary expense?"],
    strong: "The ferry was cancelled, so we followed a hand-painted sign to a boat shed. The man inside spent an hour showing us how he bends the wood for the hull.",
    annotation: "把原计划、改变的原因和意外所得各放在清楚的时间点。",
    idioms: [["play it by ear", "视当时情况再决定"], ["make the most of it", "充分利用现有条件"], ["a blessing in disguise", "起初失望后来却发现是好事"]],
  },
  {
    id: "s-study-partner", title: "一次有效的结伴学习", topic: "Studying together", category: "职场与学习",
    warmups: ["Where do you study most comfortably?", "What do you usually do when an exercise is difficult?"],
    cue: "Describe a time you learned something by studying with another person.",
    bullets: ["What were you learning?", "How did you organise the session?", "What did the other person notice?", "How did you use that insight later?"],
    follow: ["Which tasks suit pair work especially well?", "How should teachers group students with different levels of experience?", "When might individual assessment give a misleading picture of a group project?"],
    strong: "We took turns explaining the same graph. My partner asked what the blue line measured, and I realised I'd been describing a percentage as if it were a headcount.",
    annotation: "重现搭档提出的一个具体问题，说清它怎样改变了你的理解。",
    idioms: [["bounce ideas off someone", "找人碰一碰想法"], ["take it in turns", "轮流来"], ["fill in the gaps", "补上理解中缺失的部分"]],
  },
  {
    id: "s-wildlife-project", title: "让社区更适合野生动物", topic: "Urban wildlife", category: "社会与环境",
    warmups: ["Which wild animals do you see near home?", "When are you most likely to notice birds or insects?"],
    cue: "Describe a local project that makes it easier for wildlife to live near people.",
    bullets: ["Where is the project?", "What change did people make?", "What have you or others observed?", "What would help the project continue?"],
    follow: ["What makes residents willing to share space with wildlife?", "How can a town find out whether a conservation project is working?", "Who should decide how to use a small piece of public land?"],
    strong: "The caretaker left a strip of long grass beside the playground. By June, children were stopping there on their way in to count the bees on the purple flowers.",
    annotation: "从一处可指认的改变写到亲眼观察到的细节，保留观察范围。",
    idioms: [["make room for", "腾出空间给……"], ["bring something back to life", "使某处恢复生机"], ["get the neighbours on board", "争取邻居的支持"]],
  },
];

// Learner-facing paraphrases of the public IELTS speaking band descriptors.
export const speakingBands = {
  6: [
    "我能把回答讲开。回听时能标出偶尔因找词、重复或改口而断开的地方，也能指出连接自然的一处。",
    "我有足够的词把主题说清楚，遇到不会的词通常能换一种说法，让对方明白。",
    "我会交替使用简单句和复合句。复杂句的使用还不够灵活，即使其中错误较多，听者通常也能理解我的意思。",
    "回听整段，意思大体清楚。我能指出重音、分组或语调起作用的一处，以及个别影响清晰度的词音。",
  ],
  7: [
    "我能较轻松地持续作答，偶有找词或修正，听者仍能跟上思路；举例、转折和回扣用得自然。",
    "我能灵活谈不同话题，换说有效。较少见的表达大多符合语境和搭配，个别选择还有偏差。",
    "我会按意思选用几种复杂结构，完整无误的句子经常出现，也能辨认反复犯的语法错误。",
    "整段总体清楚，多处能用重音、节奏或语调标出重点；回听较长回答时，也能发现控制尚不稳定的片段。",
  ],
  8: [
    "我能连贯而充分地展开话题，偶尔重复或修正；停下来主要是为了考虑内容，很少卡在词句上。",
    "我能迅速选词表达细微差别，灵活换说，习语和较少见的搭配用得自然，偶有偏差。",
    "我能灵活使用多种句式，大部分句子准确，基本语法错误偶发且不呈固定模式。",
    "从头听到尾都容易理解。我能持续用意群、重音与语调传意，即便有口音也很少影响理解。",
  ],
};
