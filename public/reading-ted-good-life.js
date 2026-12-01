import { tedReading } from "./reading-ted-model.js";
import { headings, truth, selectOne, gaps } from "./reading-model.js";

export const goodLife = tedReading("ted-r11-good-life", "Who Would Notice an Empty Chair?", {
  speaker: "Robert Waldinger", talkTitle: "What Makes a Good Life? Lessons from the Longest Study on Happiness", zhTitle: "哈佛幸福追踪研究",
  level: "CET-4 友好 / 雅思 6.5", topic: "健康与社会",
  watchUrl: "https://www.ted.com/talks/robert_waldinger_what_makes_a_good_life_lessons_from_the_longest_study_on_happiness",
}, [
  [
    "Imagine asking your grandfather which afternoon of his working life he remembers most clearly. He might name the day he got a promotion. Now imagine finding his old diary. The promotion gets a single line. On the next page he spends half a page describing how a friend sat with him while he waited for news from home. Both accounts may be honest. A person looking back knows how the story ended, while the person with the pen was still waiting for the telephone to ring. Which things mattered at the time, and which became important only when he gave his life a shape?",
    "假设你问祖父，在工作的那些年里，哪个下午他记得最清楚。他可能会说是升职那天。再设想你找到了他的旧日记。升职只记了一行。翻到下一页，他却用了半页写一位朋友怎样陪他等家里的消息。两种说法都可能真诚。回首往事的人知道故事的结局，当年握着笔的人却还在等电话铃响。哪些事在当时就举足轻重，哪些是后来整理自己的一生时才变得重要的？",
  ], [
    "Robert Waldinger's TED talk introduces a study built to deal with that difficulty. The Harvard Study of Adult Development followed two groups of men, some recruited as college students and others as boys from Boston neighbourhoods. Researchers returned to the same people over the years. They collected questionnaires, conducted interviews and gathered information about health. A middle-aged man's answer could thus be kept on file long before anybody knew what his old age would look like. Later investigators could ask whether something in that early answer helped them predict a later outcome. They did not have to ask him to remember giving it.",
    "罗伯特·沃尔丁格的 TED 演讲介绍了一项有助于解决上述难题的研究。哈佛成人发展研究跟踪了两组男性，入组时，一组是大学生，另一组是来自波士顿一些社区的男孩。研究者多年间反复拜访同一批人，收集问卷、进行访谈，也搜集健康资料。一位中年男子的回答可以归档保存，当时还没人知道他老年会过得怎样。后来的研究者可以检验，早年的回答中有没有什么能帮助预测晚年的状况，用不着再请他回忆当年的答复。",
  ], [
    "One striking observation in the talk concerns satisfaction with relationships around the age of fifty. The men who felt most satisfied with their relationships then tended to be healthier at eighty. Consider what is being measured. A photograph taken at a birthday party could tell us how many guests stood in the room. It could hardly tell us whom the host would trust with an embarrassing secret the following morning. A long guest list and a sense of being understood are different things. A question about the second can reveal something that even a perfectly accurate count of the first would miss.",
    "演讲中有一项引人注意的观察，涉及五十岁前后对人际关系的满意程度。当年对关系最满意的男性，到八十岁时往往也更健康。想想我们究竟量的是什么。一张生日宴会的照片能让人数出屋里有多少客人，却很难说出主人第二天早上会信任谁，愿意把一件难以启齿的事告诉他。宾客名单有多长，与一个人是否觉得有人理解自己，是两回事。即使来客数得分毫不差，问问当事人有没有被理解，仍能得到数人头得不到的信息。",
  ], [
    "Imagine two sisters who disagree almost every time they arrange a family meal. One wants everyone to bring food, and the other prefers to do the cooking alone. A visitor hearing the debate might judge their relationship rather cold. Yet when a pipe bursts in the older sister's flat, she gives her spare key to the younger one without a second thought. Waldinger makes a similar point about lasting relationships in the talk. People can argue and still feel secure if they know that help will come when they need it. Counting disagreements would give the visitor only a small part of the picture.",
    "设想一对姐妹，每回安排家庭聚餐几乎都会争起来。一个希望大家各带一道菜，另一个想自己把饭全做了。客人听到她们争论，也许觉得姐妹关系挺冷淡。可是姐姐家水管爆裂时，她想也不想就把备用钥匙交给妹妹。沃尔丁格在演讲中谈长期关系时也说到相近的一点：人们可以意见不合，同时仍有安全感，只要知道需要时有人会来帮忙。那位客人如果只计算争吵次数，就只看到了两人关系的一小部分。",
  ], [
    "Following people for years helps put events in order, but an early event does not necessarily cause a later one. Someone who is already recovering from an illness may have the energy to visit friends again. Improving health could then help explain both enjoyable company today and good health next year. The researchers did not assign people to happy or unhappy friendships. Their records allow them to examine other possible explanations, although a file can contain only what someone thought to measure. There is a human cost to forgetting this detail. A lonely patient should never be blamed for having fallen ill.",
    "多年跟踪有助于理清先后次序，可较早发生的事未必就是较晚之事的原因。一个本来就正在康复的人可能又有精力去看朋友了。健康好转因此可能既能解释他今天能愉快地与人相处，也能解释他来年身体好。研究者没有给参与者分配令人快乐或不快乐的友谊。档案可以用来检验其他解释，但里面只会有当初有人想到要记录的内容。忽略这个细节会伤人：决不能因为一位病人孤独，就认定患病是他自己的过错。",
  ], [
    "There is also the question of whose lives entered the original files. Both groups began with men, in one part of the United States. Combining students with boys from much poorer homes widened the range of experience, but many people still had no place in the sample. A woman caring for an ageing parent in a distant village might face very different demands on her time. Later work has included the original participants' children. Asking a question again in a new generation gives researchers a way to find out which patterns travel well and which depend on the circumstances of an earlier generation.",
    "还有一个问题，最早的档案记下了谁的人生？起初两组参与者都是男性，都来自美国的一个地区。把大学生和家境贫困得多的男孩放在一起考察，扩大了生活经历的范围，但样本中仍有许多人的生活没有得到反映。遥远村庄里照顾年迈双亲的女性，日常时间安排可能面临完全不同的要求。后续研究也包括了最初参与者的子女。在新一代人中重提同一个问题，让研究者有机会检验哪些规律依然成立，哪些依赖上一代人的具体处境。",
  ], [
    "For a town choosing how to support older residents, the study suggests a better question to put to a lunch club. The attendance sheet records that twenty people ate there on Tuesday. It cannot show whether anyone noticed that one chair stood empty. A cook who has learned the names behind the numbers might ring the missing guest and discover that the bus timetable has changed. Moving lunch forward by half an hour could bring her back. Such a change is small enough to try, and the guest herself can say whether getting there has become easier and whether she wants to return.",
    "一个镇子若在考虑怎样支持老年居民，这项研究或许能帮助它向社区午餐会问个更贴切的问题。签到表记着周二有二十人来吃饭，却看不出有没有人留意到一把椅子空着。熟悉客人姓名的厨师也许会给缺席的人打个电话，发现原来公交时刻变了。如果把开饭时间提前半小时，她也许就能回来。这样的改动不大，值得试行，至于赴约是否变容易了、自己还愿不愿意来，请这位客人亲自说说就好。",
  ],
], [
  headings([
    "i  Why the size of a gathering can be a poor guide",
    "ii  Using family arguments to predict an illness",
    "iii  A way to preserve an answer before its outcome is known",
    "iv  The risk of reading cause into a sequence",
    "v  Why a long study needs fewer interviews",
    "vi  A wider range of backgrounds with limits still in place",
  ], [
    ["B", 2, "A middle-aged man's answer could thus be kept on file long before anybody knew what his old age would look like.", "B 段说明重复访谈如何保存当时的答复，便于多年后与真实结局对照。重点是资料何时留下。", "before its outcome is known 对应 long before anybody knew what his old age would look like。"],
    ["C", 0, "A long guest list and a sense of being understood are different things.", "生日照片中的人数只能表现交往规模，不能表现信任和关系满意度，这是全段例证的共同指向。", "size of a gathering 指人数，poor guide 指用它难以推知自己是否被理解。"],
    ["E", 3, "an early event does not necessarily cause a later one", "本段借病后恢复精力的例子说明时间上的在先不能直接当作原因，并讨论误解可能造成的伤害。", "a sequence 指先后顺序，reading cause into 指擅自作因果推断。"],
    ["F", 5, "widened the range of experience, but many people still had no place in the sample", "两种社会经济背景丰富了样本，性别与地区却仍受限制，因此作者讨论了在另一代人身上重新检验。", "wider range 对应 widened，limits 对应 many people still had no place。"],
  ]),
  truth([
    ["The grandfather in the opening example wrote more about the waiting friend than about his promotion.", "TRUE", "A", "The promotion gets a single line. On the next page he spends half a page describing how a friend sat with him", "同一份日记给升职只留了一行，给朋友陪伴的情景留了半页，篇幅可以直接比较。", "wrote more 对应 half a page 和 a single line 的对照。"],
    ["Interviews took place more frequently than the collection of health information.", "NOT GIVEN", "B", "They collected questionnaires, conducted interviews and gathered information about health.", "B 段说明访谈和健康资料都用于长期跟踪，没有比较这两项资料的采集频率。", "conducted 和 gathered 指资料收集方式，不能推出 more frequently 这一频率比较。"],
    ["The two sisters prefer different ways of dividing the work involved in a family meal.", "TRUE", "D", "One wants everyone to bring food, and the other prefers to do the cooking alone.", "一位希望各家带菜，另一位情愿自己掌勺。姐妹争论的是聚餐准备工作如何分配。", "dividing the work 指 everyone to bring food 与 do the cooking alone 两种分工。"],
    ["The original groups included both men and women.", "FALSE", "F", "Both groups began with men, in one part of the United States.", "最初两组均由男性组成。后续纳入参与者子女，不能反过来改变原始样本的构成。", "original groups 对应 began，both men and women 与最初的男性样本矛盾。"],
  ]),
  selectOne([
    ["What does the episode with the spare key illustrate?", ["Differences of opinion may coexist with a strong sense of trust.", "Helping in an emergency can end a long disagreement about food.", "Family members assess relationships less accurately than visitors.", "Offering practical help reduces how often people ask for it."], 0, "D", "People can argue and still feel secure if they know that help will come when they need it.", "姐妹仍然会争论怎么做饭，但姐姐放心交出钥匙。这个细节说明争执与相互信赖可以并存。", "coexist 对应 can argue and still feel secure，trust 体现为放心把钥匙交给妹妹。"],
    ["Why does the writer introduce a patient who is getting better?", ["To describe a treatment the study gave its participants", "To show why interviewers should only visit healthy people", "To suggest a third factor behind an apparent link", "To compare the speed of recovery at different ages"], 2, "E", "Improving health could then help explain both enjoyable company today and good health next year.", "康复中的身体状况可同时解释社交增加和来年健康，因而能产生两者看似相连的现象。", "a third factor 对应 improving health，同时作用于 both 后面的两个结果。"],
  ]),
  gaps([
    ["The older man in the opening example gave his promotion a single line in his ______.", "diary", "A", "his old diary. The promotion gets a single line", "题目问一行字出现在哪种私人记录中。老人的旧日记是当时留下的记录。", "gave ... a single line 对应 gets a single line，物主代词后填记录载体。", ["old diary"]],
    ["At the lunch club, Tuesday's number of diners appears on the ______.", "attendance sheet", "G", "The attendance sheet records that twenty people ate there on Tuesday.", "能写下到场用餐人数的是签到表，空椅子是否引人注意则无法从这张表看出。", "number of diners 对应 twenty people ate there，appears on 对应 records。"],
    ["A phone call could reveal that a change to the ______ has prevented a guest from coming to lunch.", "bus timetable", "G", "ring the missing guest and discover that the bus timetable has changed", "缺席原因可能在交通安排。厨师打电话后，才可能知道行车时刻已无法配合用餐时间。", "a phone call 对应 ring，a change to 指 has changed 所说的调整。", ["timetable"]],
  ]),
], [
  ["kept on file", "归档保存"], ["a sense of being understood", "被人理解的感受"],
  ["without a second thought", "毫不犹豫地"], ["put events in order", "理清事件的先后次序"],
  ["widened the range", "扩大了范围"], ["demands on her time", "占用她时间的种种事务"],
]);
