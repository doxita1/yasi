import { tedReading } from "./reading-ted-model.js";
import { truth, locate, gaps } from "./reading-model.js";

// Study of changes in students' task appraisals: https://pmc.ncbi.nlm.nih.gov/articles/PMC8356899/
export const procrastination = tedReading("ted-r13-procrastination", "Inside the Mind of a Master Procrastinator", {
  speaker: "Tim Urban", talkTitle: "Inside the Mind of a Master Procrastinator", zhTitle: "那次可以改天再做的采访",
  level: "CET-4 友好 / 雅思 6.5", topic: "心理学与自律",
  sentenceAudio: true,
  watchUrl: "https://www.ted.com/talks/tim_urban_inside_the_mind_of_a_master_procrastinator",
}, [
  [
    "Imagine a student called Ruth who has promised the school radio club a piece about her local railway station. On Monday she has four evenings ahead of her. She opens a file to write the first interview question, then spends half an hour choosing music for the end of the programme. Nobody has spoken into her microphone yet. By Thursday she has a lovely tune and a sick feeling whenever her phone rings. The club needs her recording on Friday morning. She can still ask the station manager a question on his way home tonight, but the woman who used to sell tickets has already left for the week. There is a voice Ruth can no longer put in her programme.",
    "设想有个叫露丝的学生，答应给学校广播社做一期介绍附近火车站的节目。星期一，她觉得自己还有四个晚上。她打开文档要写第一个采访问题，却花了半小时给节目的结尾挑音乐。她的麦克风还没录下任何人的声音。到了星期四，好听的曲子有了，她却一听见手机响就心里发紧。广播社星期五早上就要拿到录音。今晚站长下班时，她还来得及问他一个问题，可那位以前卖票的女士这周都不会再来了。露丝的节目里，已经少了一个她想让大家听到的声音。",
  ], [
    "In his TED talk, the writer Tim Urban draws a monkey that would happily spend the afternoon doing whatever feels good now. Its choice makes sense if the afternoon is the whole of time. Someone still has to live through the evening that follows. Urban gives the deadline a face too. His Panic Monster wakes when the cost of waiting gets close enough to see. The joke will sound familiar to anyone who has managed a week's work in one long night and then wondered why they ever worried. Ruth has a good answer to that question. However fast she works tonight, she cannot go back to Tuesday and catch the ticket seller on the platform.",
    "在 TED 演讲中，作家蒂姆·厄本画了一只猴子。眼下什么做着舒服，它就乐意做上一个下午。要是时间到下午就结束，这样选倒也说得通。可总得有人接着过后面的那个晚上。厄本还给截止日期画了张脸。等到拖下去的代价近在眼前，他笔下的“恐慌怪兽”就醒了。有过这种经历的人大概都会会心一笑：一个晚上赶完一周的活，事后还纳闷自己先前有什么好担心的。露丝倒是很清楚有什么可担心的。今晚她动作再快，也没法回到星期二，在站台上遇见那位卖票员。",
  ], [
    "Why can a plan feel quite reasonable when we make it and so unpleasant when we sit down to carry it out? In one study, university students chose tasks they intended to work on the following day. They rated how unpleasant each task seemed when they made the plan and again when the planned time arrived. They also reported whether they were starting it then. A delay was more likely when a task had come to feel more unpleasant. The comparison followed the same student from one moment to another. The reports could reveal a change in feeling without telling the researchers what caused it. A hard question on a page and an awkward meeting before class might both matter.",
    "为什么做计划的时候觉得挺合理，等坐下来照着做，却会觉得这么难受？在一项研究中，大学生自己选出第二天打算做的事。他们在订计划时给每件事打分，评估自己有多不想做；到了预定时间，再评估一次，并报告自己此刻是否要动手。如果届时一项任务比先前更让人不想碰，推迟的可能性就更大。这种比较追踪的是同一名学生在两个时刻的感受。报告能反映感受的变化，却不能告诉研究者是什么造成了变化。纸面上的一道难题、上课前一次尴尬的碰面，都可能有影响。",
  ], [
    "A clock alone gives a poor account of delay. Suppose Ruth is ready to record and a goods train comes through. The wheels make so much noise that the first words of an answer will be lost. Waiting for the train to pass improves the recording. On a quiet platform, however, she might spend those very same minutes cleaning a microphone that already works. She knows what she fears. A stranger might think her question silly. As long as she is busy with the microphone, she can avoid finding out. A friend watching from the bridge could see her working with great care in both cases. To understand the difference, the friend would have to know what each wait was buying her.",
    "只看钟表，很难说清一个人为什么迟迟没动手。假设露丝正要录音，一列货车开了过来，车轮声大得足以盖过回答开头的几个字。等车开过去，录音效果会更好。然而在安静的站台上，同样这几分钟，她也可能一直在擦一支本就好用的麦克风。她知道自己怕什么：陌生人也许会觉得这个问题很傻。只要还在摆弄麦克风，就用不着面对对方的反应。站在桥上看她的朋友，两次看到的都可能是她做事非常仔细的样子。要弄懂其中的区别，朋友得知道每一次等待究竟给她换来了什么。",
  ], [
    "The broadcast has a date. Another interview Ruth wants to make has none. Her grandfather once drove the first train out of the station every morning. At family meals he sometimes mentions the winter he had to dig snow away from the engine door. She means to record the whole story for her younger cousins. Each Sunday there is something else to finish, and nobody has agreed to collect the recording on Monday. A missed Sunday leaves no empty space in a radio programme. It looks much like any other day over dinner. A year could go by in this way without a single late notice reaching the person who cares most about the story.",
    "广播节目定好了日期，露丝想做的另一次采访却没有期限。她的外公以前每天清晨都开从这座车站发出的头班火车。家人吃饭时，他偶尔会提起某年冬天，不得不把车头门口的积雪铲开。露丝想把完整的故事录给年幼的表弟表妹们听。可每到周日都有别的事要收尾，也没人约好周一来取录音。错过一个周日，广播节目里不会留下一段空白。晚饭时，这一天看起来与平常没什么两样。一年也许就这样过去了，最惦记这个故事的人连一次催交通知都收不到。",
  ], [
    "What could she do this Sunday? Before dinner Ruth sets a photograph of the engine beside her grandfather's plate and asks whether he would mind telling her about the snow. He agrees. While the tea is brewing, she checks that he is happy to be recorded and presses the red button. His first answer surprises her. He remembers the sound of a shovel striking the step more clearly than the cold. Now she has a second question she could never have written alone at her desk. They can stop when the tea is ready. Even if the rest of the story has to wait, her cousins will be able to hear the sound he makes as he tries to copy that shovel.",
    "这个星期天，她能做点什么？饭前，露丝把一张车头的照片放到外公的盘子旁，问他愿不愿意讲讲那场雪。外公答应了。趁茶还在泡，她确认外公愿意让她录音，便按下红色按钮。他的第一个回答出乎她的意料。比起当时的寒冷，他更清楚地记得铁锹敲在踏板上的声音。她有了第二个问题，一个人坐在书桌前时可想不出来。茶泡好了，他们随时可以停下来。即使故事的后半段还得等，表弟表妹们也已经能听到外公模仿那声铁锹响时发出的声音了。",
  ],
], [
  truth([
    ["Ruth has already recorded an interview when she first chooses the closing music.", "FALSE", "A", "Nobody has spoken into her microphone yet.", "选片尾曲时还没有人对着麦克风说过话，与题干所说的采访已录好直接矛盾。", "closing music 对应 music for the end of the programme，already 与 yet 是判断时间顺序的线索。"],
    ["Students were more likely to put off a task if it felt worse at the planned start time than it had earlier.", "TRUE", "C", "A delay was more likely when a task had come to feel more unpleasant.", "同一件事到了预定时间比订计划时更让人难受，学生推迟动手的可能性就更大。", "felt worse 对应 more unpleasant，put off 对应 delay。"],
    ["The students received a payment for each task they reported starting on time.", "NOT GIVEN", "C", "They also reported whether they were starting it then.", "研究记录了学生自报的开工情况，全文没有交代是否发钱，也没有说明报酬与准时开工有无关系。", "reported starting 有原文依据，payment for each task 是额外提出的条件。"],
    ["Ruth checks that her grandfather agrees to have his voice recorded.", "TRUE", "F", "she checks that he is happy to be recorded and presses the red button", "按下录音键前，露丝特意确认了外公是否愿意让她录音，题干与原文一致。", "agrees to have his voice recorded 对应 is happy to be recorded。"],
  ]),
  locate([
    ["a cartoon creature whose arrival signals that further delay has a visible cost", "B", "His Panic Monster wakes when the cost of waiting gets close enough to see.", "恐慌怪兽醒来，表示拖延的后果已经迫近。这一段用演讲中的卡通形象说明期限的作用。", "a visible cost 对应 the cost of waiting gets close enough to see。"],
    ["two occasions when the same number of minutes spent waiting can serve quite different purposes", "D", "Waiting for the train to pass improves the recording. On a quiet platform, however, she might spend those very same minutes cleaning a microphone that already works.", "一次等待让货车噪声消失，一次擦麦克风是为了回避发问。时长相同，原因却不同。", "the same number of minutes 对应 those very same minutes。"],
    ["an explanation of why missing a chance to record a family story can pass unnoticed", "E", "Each Sunday there is something else to finish, and nobody has agreed to collect the recording on Monday.", "没有人在约定日期等这份家庭录音，错过一个周日也不会造成可见的节目空档。", "pass unnoticed 对应没有人来取录音，也没有人催交。"],
    ["a detail in one answer that suggests a new question to the interviewer", "F", "He remembers the sound of a shovel striking the step more clearly than the cold. Now she has a second question she could never have written alone at her desk.", "外公对铁锹声的记忆引出了第二问，露丝独自坐在桌前时想不到这个问题。", "suggests a new question 对应听完回答后才有了 a second question。"],
  ], "F"),
  gaps([
    ["The radio club expects to receive Ruth's recording on ______ morning.", "Friday", "A", "The club needs her recording on Friday morning.", "广播社周五早上要拿到录音。注意区分周四晚上还能采访的时间和交录音的时间。", "expects to receive 对应 needs，morning 前限定星期几。"],
    ["The students made their plans one day and intended to carry them out on the ______ day.", "following", "C", "university students chose tasks they intended to work on the following day", "学生打算在订计划的次日着手做这些任务。题干已给出 day，只需填 following。", "carry them out 对应 work on，following 说明两天的先后关系。"],
    ["In the noisy station scene, the sound that would cover someone's first words comes from the train's ______.", "wheels", "D", "The wheels make so much noise that the first words of an answer will be lost.", "原文明确说车轮的声音会盖住回答开头的几个字。", "cover someone's first words 对应 the first words of an answer will be lost。"],
    ["In his story about one winter, Ruth's grandfather had to clear ______ from the engine door.", "snow", "E", "he had to dig snow away from the engine door", "外公当年在车头门口铲开的是积雪，空格应填他清理的东西。", "clear 对应 dig away，one winter 提示找家人聊天提到的往事。"],
    ["Before asking about the snow, Ruth places a photograph next to her grandfather's ______.", "plate", "F", "Ruth sets a photograph of the engine beside her grandfather's plate", "露丝把车头照片放在外公的盘子旁，以照片引出关于那场雪的问题。", "places 对应 sets，next to 对应 beside。"],
  ]),
], [
  ["on his way home", "在他回家的路上"], ["in one long night", "在漫长的一夜里"],
  ["carry it out", "把计划付诸行动"], ["from one moment to another", "从一个时点到另一个时点"],
  ["go by", "（时间）过去"], ["on the platform", "在站台上"],
]);
