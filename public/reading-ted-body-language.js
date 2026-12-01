import { tedReading } from "./reading-ted-model.js";
import { locate, views, selectOne, gaps } from "./reading-model.js";

export const bodyLanguage = tedReading("ted-r8-body-language", "Before the First Note", {
  speaker: "Amy Cuddy", talkTitle: "Your Body Language May Shape Who You Are", zhTitle: "肢体语言与心理姿态",
  level: "CET-4 友好 / 雅思 6.5", topic: "心理与社交",
  watchUrl: "https://www.ted.com/talks/amy_cuddy_your_body_language_may_shape_who_you_are",
}, [
  [
    "Outside an audition room, a young cellist called Mina sits with her elbows close to her sides. Her teacher thinks she looks frightened. Mina has a simpler explanation. The corridor is narrow, and she is leaving space for people carrying instruments. When her name is called, she puts down her case and stretches her arms. This time the teacher sees confidence. Two gestures have produced two quick readings of another person's mind. We often depend on such readings to decide whether someone needs encouragement or wants to be left alone. A sensible guess, however, can still miss what is happening in the corridor.",
    "试奏室外，一名叫米娜的年轻大提琴手坐着，两肘紧贴身体。老师觉得她看上去很胆怯。米娜的解释简单得多：走廊窄，她是在给拿乐器的人让路。听见有人叫自己的名字，她放下琴盒，伸展双臂。这回老师看到的又是自信。两个动作，就足以让人迅速对别人的内心做出两种解读。我们常靠这样的判断决定要不要鼓励对方，还是让对方单独待一会儿。即便猜得合情合理，也可能没看出走廊里实际发生了什么。",
  ], [
    "Amy Cuddy's TED talk invites her audience to turn a familiar question around. We recognise that our movements can affect what other people think of us. What happens to the person making the movement? Cuddy describes research in which volunteers briefly held positions that took up either more space or less. The early study reported differences in how powerful people felt, in their willingness to take a risk and in measurements of two hormones. Each result concerns a different question. A person can sincerely report feeling ready to play and still put the bow on the wrong string when the music begins.",
    "在 TED 演讲中，艾米·卡迪请听众把一个熟悉的问题倒过来想。我们知道，自己的动作会影响别人对我们的看法。那做动作的人自己会怎样？她介绍了一项研究：志愿者短时间保持比较舒展或收拢的姿势。早期实验报告，两组人主观上觉得自己有多少力量、是否愿意冒险，以及两种激素的测量值，都出现了差别。这几个结果分别回答不同的问题。一个人可以真心觉得已准备好演奏，可等音乐响起，琴弓还是可能落在错误的琴弦上。",
  ], [
    "In a later experiment, Eva Ranehill and colleagues tested two hundred people. The group that held open positions reported feeling more powerful than the group that held closed ones. The researchers found no reliable difference between the groups in the hormone measures or in financial risk taking. They used a computer to give the instructions, and the person running the session did not know which position a participant had been assigned. Such details matter. Someone who hopes to see a particular result could give one group a little extra encouragement without being aware of it. Keeping that information from the researcher removes one possible source of influence.",
    "在后续实验中，伊娃·拉内希尔和同事测试了两百个人。做舒展姿势的一组自述，自己的力量感比做收拢姿势的那组强。至于激素测量值和金钱决策中的冒险行为，研究者没有发现可靠的组间差异。指令由电脑发出，主持实验的人也不知道受试者被分到哪种姿势。这些细节很重要。希望看到某种结果的人，可能在无意中多鼓励了其中一组。不让研究者知道分组，便能排除一种可能的干扰。",
  ], [
    "What should a music teacher tell a pupil who has watched the talk? It would be fair to explain that the larger study reproduced one part of the earlier result. It would be misleading to promise that a brief stretch will change a pupil's hormones or win a place in an orchestra. Even the result about feelings needs a careful description. The researchers compared two kinds of pose. That comparison alone cannot tell us whether an open pose helps or a closed pose makes people feel worse than usual. A third group sitting in its usual position would help answer that further question.",
    "学生看过这场演讲，音乐老师该怎样回应？可以如实说明，规模更大的实验重复得出了早期结果中的一部分。若保证伸展片刻就会改变学生的激素水平，甚至让人考进乐团，那就会误导学生。就连谈主观感受也得准确。研究者比较的是两种姿势。单靠这种比较，分不清是舒展能让人感觉比平时更有力量，还是收拢让人感觉比平时更糟。再加一组按自己平日习惯就坐的人，才更有希望弄清这个问题。",
  ], [
    "Mina could investigate a smaller question of her own. On some practice days she might stretch before playing a difficult opening. On others she might unpack and begin as usual. She could draw a card to decide which routine to use that day, record her first attempt and write down how ready she felt. Later her teacher could listen to the recordings in a mixed order without knowing which routine came first. The teacher would listen for a steady rhythm, using the same test each time. This would give Mina two records to compare, one of her experience and one of her playing.",
    "米娜也可以自己研究一个小问题。有些练习日，在拉一段难度较高的开头前先伸展身体；另一些日子则像平时一样打开琴盒就开始。她可以抽卡决定当天用哪种准备方式，为第一次演奏录音，再写下自己觉得准备得怎样。之后，老师把录音打乱顺序，事先不必知道每段录音之前用了哪种准备方式。老师每次按同一个标准听节奏稳不稳。米娜于是有两份记录可以比较，一份记她的感受，一份记她的演奏表现。",
  ], [
    "Suppose Mina feels calmer on the days she stretches, while the teacher hears equally steady playing in both sets of recordings. The calmer minutes could still be worth having. For a pupil who dreads auditions, being able to wait comfortably is a gain in its own right. If her hands hurt when she holds a position, she has an equally good reason to drop it. Another pupil may prefer to read the first page of the score. The teacher can make room for these personal choices without treating the preparation as a test of who deserves a place in the orchestra.",
    "假设做伸展的日子米娜心里更安定，老师听两组录音，却觉得节奏一样稳。比较平静的那几分钟依然值得。对一个害怕试奏的学生来说，能相对舒服地候场，本身就是收获。如果某种姿势让手疼，她同样有充分理由放弃。另一个学生也许更喜欢翻翻乐谱第一页。老师可以容许这些个人选择。考生怎样做准备，不必变成筛选谁有资格进乐团的又一道考题。",
  ], [
    "Audition panels have their own part to play. A curtain between the player and the listeners would prevent a judge from scoring what the player's shoulders appear to say. The panel could agree beforehand on the features it wants to hear and give written comments on those features afterwards. This would change the conditions under which a nervous musician is assessed. A pupil can work on a private routine, but only the organisers can change how the room is arranged. Once the curtain is up, the listeners have to wait for Mina to draw the bow before they can form an opinion about her playing.",
    "试奏评审也有自己能做的事。在演奏者和听者之间设一道帘子，评委就无法根据演奏者的肩膀姿态打分。大家可以事先商定要听哪些方面，事后也只就这些方面给出书面意见。这会改变紧张的演奏者接受评价的条件。学生能调整自己的准备习惯，怎样布置考场却只有主办方能决定。帘子一架好，听者得等到米娜拉动琴弓，才能对她的演奏形成看法。",
  ],
], [
  locate([
    ["A physical feature of a building which explains a gesture", "A", "The corridor is narrow, and she is leaving space for people carrying instruments.", "米娜收起手肘是因为走廊窄，要给别人让路。建筑条件解释了一个容易被理解成害怕的动作。", "a physical feature 指 narrow，explains a gesture 指收肘的实际用意。"],
    ["A way of assigning a practice routine without letting the player pick a favourite", "E", "She could draw a card to decide which routine to use that day", "抽卡决定当天的准备活动，避免米娜总在状态好时选自己偏爱的一种。", "assigning a practice routine 对应 decide which routine，draw a card 是分配手段。"],
    ["An example of how an experimenter's wishes might affect a participant", "C", "Someone who hopes to see a particular result could give one group a little extra encouragement", "实验者期待某种结果，可能不自觉地额外鼓励某组，使组间表现受姿势以外的因素影响。", "an experimenter's wishes 对应 hopes to see a particular result。"],
    ["A change to the room which would limit the information available to judges", "G", "A curtain between the player and the listeners would prevent a judge from scoring what the player's shoulders appear to say.", "隔帘让评委看不到肩膀姿态，减少视觉印象进入音乐评分的机会。", "limit the information 指挡住视觉信息，听觉信息仍然保留。"],
  ]),
  views([
    ["Feeling prepared and playing accurately can come apart.", "YES", "B", "A person can sincerely report feeling ready to play and still put the bow on the wrong string", "作者举例说明，主观上真觉得准备好了，也可能在演奏时犯错，两种结果要分别判断。", "come apart 指两者不总一致，wrong string 是演奏失误。"],
    ["The later experiment gives teachers grounds to promise their pupils a change in hormone levels.", "NO", "D", "It would be misleading to promise that a brief stretch will change a pupil's hormones", "作者明确说做这种保证会误导学生，后续实验没能证实激素方面的效应。", "grounds to promise 指有依据作保证，与 misleading 的评价相反。"],
    ["The comparison of open and closed poses alone establishes how each compares with a person's ordinary posture.", "NO", "D", "That comparison alone cannot tell us whether an open pose helps or a closed pose makes people feel worse than usual.", "两个实验组只能彼此比较，没有日常姿势组就不能确定哪一组偏离平常水平。", "ordinary posture 对应 usual position，alone 是判断范围的限定词。"],
    ["Reading a score generally reduces anxiety more than stretching does.", "NOT GIVEN", "F", "Another pupil may prefer to read the first page of the score.", "文中说的是另一个学生的偏好，未就哪种方法一般能减轻更多焦虑作比较。", "prefer 表示个人喜好，generally reduces anxiety more 是总体效果的判断。"],
  ]),
  selectOne([
    ["Which result was observed again in the study with two hundred participants?", ["Different hormone levels after adopting the two poses", "A difference in participants' reported sense of power", "A preference for taking larger financial risks", "More accurate judgments by people watching the participants"], 1, "C", "The group that held open positions reported feeling more powerful than the group that held closed ones.", "重现的是自述的力量感差异。激素与冒险行为都没有可靠的组间差异，观察者判断也不是该结果。", "reported sense of power 对应 reported feeling more powerful。"],
    ["Why might Mina keep stretching if her recordings remain equally good?", ["It would give the panel more information.", "It could take the place of practising the opening.", "It might make the wait for an audition easier.", "It would demonstrate that the teacher missed an error."], 2, "F", "being able to wait comfortably is a gain in its own right", "即使录音中的演奏水平相同，较轻松地度过候场时间，对她也有独立价值。", "make the wait easier 对应 wait comfortably，in its own right 表示本身就有价值。"],
  ]),
  gaps([
    ["In the larger experiment, volunteers received their instructions from a ______.", "computer", "C", "They used a computer to give the instructions", "空格找传达指令的媒介。由电脑给出指令有助于减少人为干扰。", "received ... from 对应 used ... to give。"],
    ["When assessing Mina's recordings, the teacher would check the steadiness of the ______.", "rhythm", "E", "The teacher would listen for a steady rhythm", "老师固定考察一种可听见的表现，即节奏是否稳定。", "steadiness of the 对应形容词 steady 所描述的特征。"],
    ["The panel could give written ______ on the musical features agreed in advance.", "comments", "G", "give written comments on those features afterwards", "评委事前商定听什么，事后就那些要点给出书面评语。", "agreed in advance 对应 agree beforehand，written 后需填复数名词。"],
  ], 1),
], [
  ["in a mixed order", "以打乱的顺序"],
  ["willingness to take a risk", "冒险的意愿"], ["one possible source of influence", "一个可能的干扰来源"],
  ["as usual", "和平常一样"], ["in its own right", "就其本身而言"], ["agree beforehand", "事先达成一致"],
]);
