import { tedReading } from "./reading-ted-model.js";
import { headings, views, selectOne, gaps } from "./reading-model.js";

// Research behind paragraphs B–F, in reading order.
// B. Lee and Wilson, rat hippocampal replay: https://pubmed.ncbi.nlm.nih.gov/12495631/
// C. Rubin et al., human motor cortex recordings: https://pmc.ncbi.nlm.nih.gov/articles/PMC9233445/
// D. Cai et al., REM sleep and word associations: https://pubmed.ncbi.nlm.nih.gov/19506253/
// E. Pedersen et al., vigilance after shifts: https://pmc.ncbi.nlm.nih.gov/articles/PMC12321355/
// F. Tucker et al., motor learning across sleep schedules: https://pmc.ncbi.nlm.nih.gov/articles/PMC6084766/
export const sleepMemory = tedReading("ted-r16-sleep-memory", "What the Sleeping Brain Actually Rehearses at Night", {
  speaker: "Matt Walker", talkTitle: "Hacking your memory -- with sleep", zhTitle: "睡着以后，大脑在排练什么？",
  level: "雅思 7.0–7.5", topic: "神经科学与学习", sentenceAudio: true,
  watchUrl: "https://www.ted.com/talks/matt_walker_hacking_your_memory_with_sleep",
}, [
  [
    "Rest one hand on the table and tap your fingers in the order you would use to play the opening notes of a familiar tune. Now try to tell someone which finger comes fourth without moving your hand again. You may find that starting the tune is easier than answering the question. A pianist can carry the order of the notes in a succession of movements, although she may struggle to describe it in words. This is an example of procedural memory. In a TED lesson on sleep and memory, Matt Walker asks what becomes of an experience after we put it aside for the day. For our pianist, the question concerns a skill she can already perform.",
    "把一只手放在桌上，想一支熟悉的曲子，用弹奏开头几个音时的指法在桌面上敲一遍。现在别再动手，试着告诉别人，弹第四个音该用哪根手指。你也许发现，直接弹起这支曲子比回答问题容易。钢琴手能用一连串动作记住音符的次序，要她开口描述，却可能一时说不清。这就是程序性记忆的一个例子。马特·沃克在一堂讲睡眠与记忆的 TED 课上问道，一天过去，我们放下手头的事，这段经历后来会怎样？对这位钢琴手来说，这个问题关系到的是她已经会弹的一段曲子。",
  ],
  [
    "One clue comes from rats running along a track. In a part of the brain called the hippocampus, different cells become active as a rat passes particular places. Electrodes can therefore pick up a sequence of signals as the animal moves. In one experiment, pieces of the same sequence appeared again during subsequent slow-wave sleep, a deep stage named for the broad electrical waves seen in a brain recording. A stretch of the journey that had taken seconds could fit into a fraction of a second on replay. What survived the change of speed was the order in which the cells fired. That order gave the scientists a way to recognise a route while the animal lay still. Such replay could contribute to consolidation, the process by which a fragile new memory becomes more stable.",
    "一条线索来自沿跑道奔跑的大鼠。大鼠经过特定地点时，脑中一个叫海马体的区域里，相应的细胞就会活跃起来。因此，电极可以在大鼠移动时记录一串信号。在一项实验中，等大鼠进入慢波睡眠，这串信号中的一些片段又出现了。这个较深的睡眠阶段得名于脑电记录上宽缓的波形。清醒时要跑好几秒的路，重放时一眨眼就过去了。尽管速度变了，细胞放电的先后次序却保留了下来。凭借这一次序，即使大鼠正趴着不动，科学家也能认出它先前走过的路线。这种重放可能有助于记忆巩固，让刚形成、还很脆弱的记忆逐渐稳定下来。",
  ],
  [
    "Could anything comparable happen when a human being learns a movement? A man with a spinal cord injury played a game by steering a cursor towards coloured targets on a screen. The computer translated activity in his motor cortex, a region involved in voluntary movement, into the motion of the cursor. One target sequence came up repeatedly, giving the team a distinctive pattern to look for in the signals they collected overnight. During deep sleep they found bursts of activity resembling the pattern recorded when he steered through the familiar sequence. Here was evidence of replay from the very region that had guided his play. The recording could reveal which sequence had returned while leaving the contents of his dreams unknown.",
    "人学会一个动作后，也会出现类似的现象吗？一位脊髓受伤的男子玩过这样一个游戏：控制光标，按顺序移向屏幕上的彩色目标。计算机把他运动皮层的活动转换成光标的移动，运动皮层是参与随意运动的脑区。有一组目标以固定次序反复出现，研究人员因此知道要在夜间记录的信号里寻找什么样的模式。他进入深睡后，脑中果然不时出现短暂的活动，和他清醒时依次移过那几个熟悉目标时的信号颇为相像。重放的证据，就来自白天指挥他玩游戏的那片脑区。记录可以显示哪个动作序列再度出现，他究竟梦到了什么却仍然无从得知。",
  ],
  [
    "Rehearsing an order is only one thing a sleeper might do with a recent experience. Consider a puzzle in which three apparently unrelated words share a partner. The words cake, cottage and Swiss, for example, can all be linked to cheese. In a nap study, volunteers encountered some of the eventual solutions in an earlier task. Those whose naps included rapid eye movement sleep, usually called REM sleep, did better at using these previously encountered solutions than people who rested quietly. On a separate test the REM group showed no special advantage in recognising words from the earlier task. The interesting change was in what people could do with a familiar word once it turned up in a new setting.",
    "对于刚有过的经历，睡着的人除了重温先后顺序，也许还会做别的加工。试想一道英语联想题：三个看似无关的词，都能和同一个词搭配。比如 cake、cottage 和 Swiss 都能与 cheese 组成词语，分别指芝士蛋糕、农家干酪和瑞士奶酪。在一项午睡实验中，志愿者在先前的任务中接触过后来某些题目的答案。午睡期间进入过快速眼动睡眠（简称 REM 睡眠）的人，比安静休息的人更善于用先前遇到的答案解题。另一项测验要求辨认先前任务中出现的词，进入过 REM 睡眠的一组却没有表现出特别的优势。有意思的变化在于，当熟悉的词出现在新情境里，人们能怎样运用它。",
  ],
  [
    "Suppose our pianist works nights at a factory and plays for an hour before she goes to bed. What might that schedule mean for her playing? In Norway, researchers following workers at an aluminium plant gave them a brief test after shifts. Each worker watched for a signal and pressed a button as soon as it appeared. Responses were slower on average after three consecutive night shifts than after three day shifts. If you were about to hand someone the controls of a machine, that delay might interest you. It would still leave one question about training unanswered. The test measured alertness at the end of a shift. It gave the workers no sequence to learn and measured no change in their ability to perform one.",
    "假设这位钢琴手在工厂上夜班，下班后先弹一个小时的琴，才上床睡觉。这种作息对她弹琴会有什么影响？在挪威，研究人员跟踪了一家铝厂的工人，让他们下班后做一个小测验。工人注视着屏幕，信号一出现就按下按钮。与连上三个白班相比，连上三个夜班后，工人的平均反应慢了一些。假如你正要把机器的操纵权交给别人，或许会在意这点延迟。不过，这仍然回答不了一个与训练有关的问题。测验衡量的是工人下班时的警觉性。测验没有要求工人学习任何动作序列，也没有去衡量他们完成某套动作的能力是否变化。",
  ],
  [
    "A separate laboratory experiment tested what became of a skill after practice. On one visit volunteers slept at night, and on another their schedule was turned round so that they slept during the day. They practised a fixed sequence of taps and later tried it again. Their fingers might simply be quicker on waking, so the researchers also measured how fast they could tap a random sequence. Even after allowing for that general speed, the learned sequence benefited from sleep at either time of day. For the pianist coming home at dawn there is some encouragement in that result. To see what her fingers carried through the intervening sleep, listen for the difficult turn in the tune when she plays it again.",
    "另一项实验室研究考察了练习结束后一项技能的变化。志愿者一次来访时在夜间睡眠，另一次则调整了作息，改在白天睡觉。他们练习按照固定次序敲击，过一段时间再试一次。他们的手指也许只是睡醒后动得更快了，因此研究人员还测量了他们按随机次序敲击的速度。即使把这种整体速度算在内，无论白天还是夜里睡觉，睡眠都对先前练过的动作序列有益。对于天亮才下班回家的钢琴手，这是个让人宽心的结果。想知道睡了一觉之后，她的手指还记得多少，不妨等她再弹一遍，听听曲子里那个难弹的转折。",
  ],
], [
  headings([
    "A familiar route returns at a different speed",
    "Choosing the safest length for a factory shift",
    "Finding new uses for words encountered earlier",
    "Testing a learned skill on two sleep schedules",
    "How dream reports reveal an intended movement",
  ], [
    ["B", 0, "A stretch of the journey that had taken seconds could fit into a fraction of a second on replay.", "大鼠跑过的路线在慢波睡眠中按原有的细胞放电次序重现，用时却大为缩短。路线与重放速度共同概括了本段。", "route 对应 journey，a different speed 指实际跑动和脑中重放所用的时间不同。"],
    ["D", 2, "The interesting change was in what people could do with a familiar word once it turned up in a new setting.", "这一段借联想题说明，先前遇到的词后来能帮人找到新的联系；单独测认词时，进入过快速眼动睡眠的一组没有同样的优势。", "new uses 指用熟词解新题，encountered earlier 对应先前任务里见过的词。"],
    ["F", 3, "On one visit volunteers slept at night, and on another their schedule was turned round so that they slept during the day. They practised a fixed sequence of taps and later tried it again.", "同一批志愿者分别经历夜间睡眠和白天睡眠，研究者用敲击任务观察练过的技能在两种作息下的表现。", "two sleep schedules 是两种睡眠安排，learned skill 指按固定次序敲击。"],
  ]),
  views([
    ["Anyone who can play a tune from memory can always describe its fingering without difficulty.", "NO", "A", "A pianist can carry the order of the notes in a succession of movements, although she may struggle to describe it in words.", "作者明确举出了会弹却可能说不清指法的情形。只要存在这一种情形，题干中“总能轻松描述”的断言就不成立。", "without difficulty 与 struggle 相反，always 把能力说成了必然。"],
    ["The writer thinks waking the game player between bursts of brain activity would have made him more likely to remember a dream.", "NOT GIVEN", "C", "The recording could reveal which sequence had returned while leaving the contents of his dreams unknown.", "作者只说明脑活动记录无法透露梦的内容。文中没有讨论叫醒男子的时机会不会影响他回忆梦境，所以无法判断作者是否赞同。", "contents of his dreams 是相关线索，waking ... between bursts 所说的安排及其效果并未出现。"],
    ["The factory test leaves open how well the workers remembered a previously learned movement sequence.", "YES", "E", "It gave the workers no sequence to learn and measured no change in their ability to perform one.", "任务没有要求工人学习一套动作，也没有前后比较他们完成这套动作的表现，因此无法用这项测验判断动作序列记得怎样。", "leaves open 表示问题仍待回答，依据是 measured no change。"],
  ]),
  selectOne([
    ["What gave the researchers a reference pattern for their overnight study of the game player?", ["Keeping the cursor still while the player watched a target", "Getting the player to describe the colours after each round", "Showing the coloured targets again while the player was asleep", "Having the player steer through one target sequence repeatedly"], 3, "C", "One target sequence came up repeatedly, giving the team a distinctive pattern to look for in the signals they collected overnight.", "同一个目标序列多次出现，研究者由此认出了清醒时与之对应的脑活动模式，随后才能在夜间的信号里寻找它。", "reference pattern 是用于比对的特征模式，repeatedly 指游戏中多次出现同一顺序。"],
    ["Why does the writer mention a separate word recognition test?", ["To distinguish a benefit in making connections from an advantage in recognising words", "To explain how the researchers chose the three words in each puzzle", "To show that the volunteers learned the puzzle solutions while asleep", "To establish which volunteers had reached the stage of rapid eye movement"], 0, "D", "On a separate test the REM group showed no special advantage in recognising words from the earlier task. The interesting change was in what people could do with a familiar word once it turned up in a new setting.", "这组人更会把先前遇到的词用作新题的答案，单独辨认先前的词时却没有特别优势。另一项测验帮助读者分清这两种能力。", "making connections 指在新情境中发现词与词的联系，recognising words 指辨认已见过的词。"],
    ["Which possible explanation did the researchers address by including an extra tapping task?", ["The volunteers had practised the fixed sequence on an earlier visit.", "Sleep had shifted the volunteers' preferred time for practice.", "The volunteers' fingers generally moved faster after sleep.", "The volunteers could remember a sequence only if they said it aloud."], 2, "F", "Their fingers might simply be quicker on waking, so the researchers also measured how fast they could tap a random sequence.", "醒后若手指整体变快，敲固定序列的成绩也可能随之提高。加做随机序列提供了一般运动速度的参照。", "generally moved faster 对应 simply be quicker，extra tapping task 指随机敲击任务。"],
  ]),
  gaps([
    ["The technical name for the kind of memory illustrated by the pianist's movements is ______.", "procedural memory", "A", "This is an example of procedural memory.", "题目要求填入该类记忆的完整名称。通过动作掌握的技能属于程序性记忆。", "technical name 对应原文在钢琴例子之后给出的记忆类型。"],
    ["In the game, the computer used signals from the movement region of the brain to move a ______ on the screen.", "cursor", "C", "The computer translated activity in his motor cortex, a region involved in voluntary movement, into the motion of the cursor.", "计算机将运动皮层的活动转化成屏幕上光标的移动，彩色目标是光标要移向的位置。", "to move 对应 into the motion of，空格问的是被移动的物体。"],
    ["The quality that the factory study measured at the end of a shift was ______.", "alertness", "E", "The test measured alertness at the end of a shift.", "工人见到信号就按键，研究者用这一反应来评估下班时的警觉性。", "the quality ... measured 问测验评估的能力，而非工人作出的具体动作。"],
    ["To estimate the volunteers' general tapping speed, the laboratory team used a ______ sequence.", "random", "F", "the researchers also measured how fast they could tap a random sequence.", "固定序列用来练习，另设的随机序列用来估计一般敲击速度。题干已经给出 sequence，只须填形容词。", "general tapping speed 对应不靠记住固定次序也能达到的速度。"],
  ]),
], [
  ["in a succession of movements", "通过一连串动作"], ["a fraction of a second", "极短的一瞬间"],
  ["involved in voluntary movement", "参与随意运动"], ["in a new setting", "在新情境下"],
  ["as soon as it appeared", "它一出现就"], ["after allowing for", "在把……因素考虑在内之后"],
]);
