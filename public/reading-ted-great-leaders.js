import { tedReading } from "./reading-ted-model.js";
import { views, locate, gaps } from "./reading-model.js";

export const greatLeaders = tedReading("ted-r10-great-leaders", "Who Gets to Play the First Note?", {
  speaker: "Simon Sinek", talkTitle: "How Great Leaders Inspire Action", zhTitle: "从为什么出发的领导力",
  level: "CET-4 友好 / 雅思 6.5", topic: "组织与领导力",
  watchUrl: "https://www.ted.com/talks/simon_sinek_how_great_leaders_inspire_action",
}, [
  [
    "In a cupboard behind a town hall sit three violins and a trumpet. A volunteer hopes to lend them to children. Her first notice lists the instruments, the opening hours and the length of a loan. A father reads it carefully and walks away. His daughter has never played a note, and he assumes the service is for children who already take lessons. The notice is accurate. Nobody has told him who ought to come through the door. One line about giving children a chance to try music before paying for lessons might bring him back with his daughter on Saturday.",
    "镇公所后面的柜子里放着三把小提琴和一把小号。一位志愿者想把它们借给孩子。她写的第一张告示列出了乐器、开放时间和借期。一位父亲仔细读完就走了。他女儿从来没奏过一个音，他以为只有已经在上音乐课的孩子才能借。告示上的信息都对，可谁也没说欢迎哪些人进门。倘若添上一句，希望让孩子在家长花钱报班之前先试试乐器，这位父亲周六也许就会带女儿回来。",
  ], [
    "Simon Sinek asks his TED audience to consider the order in which leaders explain an idea. He draws three circles. The thing an organisation makes or does belongs in the outer ring. Its particular way of working goes in the middle. The reason for doing the work sits at the centre. Sinek calls this arrangement the Golden Circle and suggests speaking from the centre outwards. For the instrument library, the first question would be which children presently miss out on music. Once a listener understands that difficulty, the volunteer can explain why a short loan might make a difference to a family.",
    "西蒙·斯涅克在 TED 演讲中请听众想想，领导者通常按什么顺序解释一个想法。他画了三个同心圆。组织生产什么、做什么，放在外圈。它具体怎样做，放在中间。做这件事的理由位于圆心。他把这个结构称为“黄金圈”，建议从圆心向外讲。对乐器借用处而言，可以先问，如今哪些孩子错过了接触音乐的机会？听者明白了这个难处，志愿者再解释，短短一段借期可能给一个家庭带来怎样的改变。",
  ], [
    "A purpose also changes what a volunteer can do when the person in charge is away. Imagine that a child's small hands cannot reach the strings on the only violin left. If the aim is simply to send every instrument out, recording another loan will look like success. If the aim is to give a beginner a fair trial, the volunteer has a reason to find a smaller violin at another branch. She can make that decision herself. A useful statement of purpose gives the person at the desk a way to choose between two quite reasonable courses of action.",
    "负责人不在时，清楚宗旨也会改变志愿者的做法。设想只剩一把小提琴，一个孩子手太小，够不到琴弦。如果目标只是借光所有乐器，登记又一笔借出记录就算成功。如果是要让初学者真正试一试，志愿者就有理由到另一个网点找把小琴。这件事她自己便能作主。能派上用场的宗旨，得能帮助坐在服务台的人在两个看上去都有道理的做法之间作出选择。",
  ], [
    "Consider the family budget as well. Another parent likes the idea and can picture her son carrying the trumpet home. Then she reaches a line about a deposit. The library wants to collect more money than she can spare that month. Repeating the purpose in warmer language will do little for her. A loan fund that covers the deposit would change the decision she faces. This is where a listener can teach the speaker something. The mother's decision to leave reveals a cost that the volunteer, who is able to put money aside each month, had barely noticed when writing the rules.",
    "还得算算家庭账。另一位家长很喜欢这个想法，已经能想象儿子拎着小号回家的样子。接着她读到押金这一行，数目超过她当月能拿出的余钱。志愿者把宗旨说得再动人，也很难帮她。有一笔可以垫付押金的借款，她才有别的选择。这时候，听的人也能教会说话的人一些事。这位母亲决定转身离开，让一个隐蔽的负担显了形。志愿者自己每月都能存下一点钱，写规则时几乎没留意到它。",
  ], [
    "How could the library find out whether a different opening line brings in new families? Printing the old notice in January and the new one in September would be easy. Yet the start of the school year might bring extra visitors whatever the notice said. A fairer comparison would show different versions to similar groups during the same week, with the same hours and lending rules. Staff could ask each new visitor how they heard about the scheme. Even then, the result would concern one invitation in one town. A similar message about a bicycle workshop might reach a quite different audience.",
    "借用处怎么知道换一句开场白能不能带来新家庭？一月贴旧版，九月贴新版，做起来最省事。但无论告示写什么，开学都可能带来更多访客。更公平的比较是，在同一周给情况相近的人群看不同版本，开放时间和借用规则都一样。工作人员可以问每位初次来访者是从哪儿听说这个项目的。即便如此，结果也只适用于这个镇上的这次邀请。自行车修理班采用类似的说法，可能面对的是相当不同的人群。",
  ], [
    "Success itself needs a little thought. Imagine that the revised notice brings forty families to the hall on a wet morning. There are still only four instruments. A photograph of a long queue might look good in a report, but the last thirty families may have spent their bus fare for nothing. The library could count first visits and also record how many beginners actually take an instrument home. The gap between the two numbers tells staff something important about supply. It also gives the next person who wants to help a specific job, such as finding instruments that local players no longer use.",
    "连“成功”也值得再想想。设想下着雨的一个早上，新告示引来了四十个家庭，而乐器还是只有四件。长长的队伍拍下来放在报告里或许很漂亮，排在后面的三十个家庭却可能白花了车费。借用处可以统计首次来访的人数，同时记下有多少初学者真正把乐器带回了家。两者之间的差距反映出供应问题，也让下一位想来帮忙的人有一件具体的事可做，比如去找本地乐手闲置的乐器。",
  ], [
    "On Saturday the first father returns. Before he signs anything, his daughter asks whether she has to play in front of everyone. The volunteer opens a side room where the child can try the violin with the door shut. Nothing in the original notice mentioned privacy. Yet a shy beginner's question has drawn a practical answer from the promise at the heart of the scheme. That small exchange suggests a demanding test for Sinek's idea. After the leader has finished speaking, can someone else use the reason she gave to solve a problem she never thought to put on the poster?",
    "周六，起初那位父亲回来了。还没来得及签字，女儿就问是不是必须当着大家的面拉。志愿者打开旁边的小房间，让孩子关上门试琴。第一张告示里一个字也没提隐私，可一个害羞的初学者问出了自己的顾虑，志愿者依据项目最初的承诺想出了具体办法。这一问一答给斯涅克的观点出了一道难题。领导者讲完之后，别人能不能用她给出的理由，解决一个连她自己也没想到要写在海报上的问题？",
  ],
], [
  views([
    ["The first notice may discourage an appropriate borrower even though its details are correct.", "YES", "A", "The notice is accurate. Nobody has told him who ought to come through the door.", "告示把借期等事项写对了，却没说明也欢迎从未学过琴的孩子。父亲正是因此误判了女儿的资格。", "appropriate borrower 指本可受益的初学者，details are correct 对应 accurate。"],
    ["The writer believes every organisation should use the name Golden Circle when training its volunteers.", "NOT GIVEN", "B", "Sinek calls this arrangement the Golden Circle", "本段交代名称及演讲者推荐的叙述顺序，没有表达作者对培训中应否统一使用这个名称的看法。", "calls this arrangement 是命名，题干的 should use the name 是关于他人用词的主张。"],
    ["Passing on the last violin is sufficient evidence that a beginner has received a fair trial.", "NO", "C", "If the aim is to give a beginner a fair trial, the volunteer has a reason to find a smaller violin at another branch.", "最后一把琴的尺寸不合适，借出记录只能说明琴离开了柜子，不能说明孩子有了合适的试奏机会。", "a fair trial 指能真正上手试奏，passing on 对应只完成借出手续。"],
    ["A more moving explanation of the library's purpose would remove the second parent's difficulty.", "NO", "D", "Repeating the purpose in warmer language will do little for her.", "第二位家长已认同宗旨，难处在于当月拿不出押金。改变说话的语气对她帮助很小。", "more moving 对应 warmer language，remove the difficulty 却与 do little 相抵。"],
  ]),
  locate([
    ["A way to give a willing newcomer a task by comparing two measures of demand and service", "F", "The gap between the two numbers tells staff something important about supply. It also gives the next person who wants to help a specific job", "本段比较初访人数与实际借到乐器的人数，进而建议让新志愿者帮忙找闲置乐器。", "comparing two measures 指两项人数的差距，a willing newcomer 指想来帮忙的下一人。"],
    ["A detail that an unexpected question led a volunteer to consider", "G", "Nothing in the original notice mentioned privacy. Yet a shy beginner's question has drawn a practical answer", "孩子问是否得当众试奏，志愿者才为她打开可关门的房间，本来未曾在告示上考虑隐私。", "unexpected question 对应害羞孩子的发问，detail 指能否私下试奏。"],
    ["A possible explanation for a rise in attendance that is independent of the wording used", "E", "the start of the school year might bring extra visitors whatever the notice said", "开学本身就可能带来一批新访客，因此跨月份的人数变化很难单独归因于告示措辞。", "independent of the wording 对应 whatever the notice said。"],
    ["An instance in which someone's own financial circumstances hide a problem from view", "D", "the volunteer, who is able to put money aside each month, had barely noticed when writing the rules", "订规则的人每月有余钱可存，难以察觉押金给手头紧的家长带来的压力。", "financial circumstances 指有钱可存，hide a problem 对应 barely noticed。"],
  ]),
  gaps([
    ["On Sinek's diagram, an organisation's actual product belongs in the ______.", "outer ring", "B", "The thing an organisation makes or does belongs in the outer ring.", "问的是产品在图中的位置。原文把组织制造的东西或开展的工作放在外圈。", "actual product 对应 the thing an organisation makes，in the 后填位置。"],
    ["A violin of a more suitable size could be obtained at another ______.", "branch", "C", "find a smaller violin at another branch", "现有乐器对孩子而言过大，志愿者可以从其他网点找尺寸小一点的琴。", "of a more suitable size 在此指 smaller，another 后接单数名词。"],
    ["The proposed loan fund would pay the ______ for a family needing assistance.", "deposit", "D", "A loan fund that covers the deposit", "家长承担不起的是借琴时要交的押金，借款基金可以替她先垫这笔钱。", "pay ... for a family 在此对应 covers，填具体款项。"],
    ["To compare the notices, staff might show them to similar groups during the ______.", "same week", "E", "show different versions to similar groups during the same week", "为减少开学等时间因素的干扰，两版告示应在同一周给不同的相似人群看。", "compare the notices 对应 show different versions，during the 后接时间。"],
    ["Visitors who leave empty-handed might regret the money spent on their ______.", "bus fare", "F", "may have spent their bus fare for nothing", "雨天赶来却没借到乐器，损失的是乘车所花的车费。填带有交通方式的费用名称。", "money spent 指 bus fare，regret 对应白花了钱的 for nothing。"],
  ]),
], [
  ["miss out on", "错过参与或体验的机会"], ["courses of action", "可选择的行动方案"],
  ["can spare", "能腾出或拿得出"], ["put money aside", "存下备用的钱"],
  ["a fairer comparison", "更公平的比较"], ["at the heart of", "处于……的核心"],
]);
