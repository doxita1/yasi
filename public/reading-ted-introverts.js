import { tedReading } from "./reading-ted-model.js";
import { truth, locate, gaps } from "./reading-model.js";

export const introverts = tedReading("ted-r1-introverts", "Who Gets Heard at the Table?", {
  speaker: "Susan Cain", talkTitle: "The Power of Introverts", zhTitle: "内向者的力量",
  level: "CET-4 友好 / 雅思 6.5", topic: "性格与协作",
  watchUrl: "https://www.ted.com/talks/susan_cain_the_power_of_introverts",
}, [
  [
    "A teacher asks how the school might waste less food. Six hands go up. A girl by the window keeps hers down. In her notebook she is drawing two lunch queues, one for a small serving and one for a large one. By the time she has worked out where to put the trays, the class is discussing posters. Suppose participation marks depend on how often a child speaks. The notebook will count for nothing. Yet if the school wants to throw away less food, the drawing might be the most useful thing anyone has produced that morning.",
    "老师问，学校怎样才能少浪费些食物。六只手举了起来。窗边的女生没有举手，她正在本子上画两支午餐队伍，一队领小份，一队领大份。等她想好餐盘该放哪里，全班已经在讨论宣传海报了。假如参与分取决于发言次数，这本笔记就得不到一分。可要是学校真的想减少剩饭，那幅图也许是大家整个上午拿出的最有用的东西。",
  ], [
    "In her TED talk, Susan Cain recalls arriving at summer camp with books she hoped to read. At home, reading alongside someone had meant spending a pleasant evening together. At camp the pressure was to join in noisier activities, and the books stayed in her bag. The story is about two different ideas of company. A child can want friends and still prefer a quiet afternoon with one friend to a loud game with twenty. Shyness involves worrying about other people's judgment. Introversion, in Cain's account, concerns the amount of stimulation a person finds comfortable. The two can overlap.",
    "苏珊·凯恩在 TED 演讲中回忆，她去夏令营时带了几本想读的书。在家里，和别人挨着坐下各自读书，就是一起度过一个愉快的夜晚。到了营地，大家都催她参加热闹的活动，书一直留在包里。这个故事讲的是对陪伴的两种理解。一个孩子可以渴望友谊，同时又更愿意和一个朋友安静地待一下午，而不是和二十个人玩喧闹的游戏。害羞涉及担心旁人如何评价自己。按凯恩的解释，内向关乎一个人觉得舒适的刺激程度。两种特征可以同时存在。",
  ], [
    "Now picture a design team choosing a handle for a heavy door. Before anyone has tried the samples, a confident colleague picks up the shiny one and praises its shape. People start offering reasons to agree. If the manager records six votes in favour, she may think that six people reached the same conclusion separately. In fact, all six heard the first opinion. An early speaker can change what the others notice. A rough edge, obvious to a person testing the handle alone, becomes surprisingly easy to overlook once the conversation is about how well the metal shines.",
    "再设想一组设计师在给一扇重门挑把手。还没人试用样品，一位自信的同事就拿起亮闪闪的那个，夸它好看。众人纷纷给出赞同的理由。经理记下六张赞成票，也许以为六个人各自得出了相同的结论。其实六个人都先听到了第一位发言者的意见。先开口的人会影响其他人留意到什么。独自试把手时一摸就能察觉的毛边，在大家都谈论金属光泽时，竟很容易被忽略。",
  ], [
    "There is a small change the manager could try. Leave the samples on a desk and give everybody an index card. Ask each person to note one strength and one difficulty before talking to anyone else. Then compare the cards and test the handles together. Quiet time serves a specific purpose here. It gives the group several starting points for a real argument. The keen talker still gets to explain why the shine matters, and somebody who dislikes speeches can point to the rough edge. Neither has to guess what the other person secretly thinks.",
    "经理可以试一个小改动。把样品放在桌上，给每人发一张小卡片。大家在交谈前各写一个优点和一处使用困难，然后对照卡片，一起试把手。这段安静时间有明确的用途：让小组带着几种独立的观察展开真正的讨论。爱发言的人仍然可以解释光泽为何重要，不喜欢演说的人也能指出毛边。双方都不用猜对方心里到底在想什么。",
  ], [
    "Cain also challenges a familiar picture of leadership. She describes research suggesting that quieter leaders can do especially well with employees who already bring forward ideas. Such a team might need someone willing to listen while a proposal takes shape. Think of a shop assistant who spots a way to shorten a queue. The supervisor's most valuable act that afternoon may be to ask what equipment a trial would require, then step aside. With a team waiting for instructions, another approach might work better. The value of a leader's habits depends partly on the people being led.",
    "凯恩也质疑一种常见的领导者形象。她谈到的研究表明，面对本来就会主动提建议的员工，较安静的领导者可能表现得格外出色。这样的团队也许需要一个愿意边听边让方案逐渐成形的人。想想看，一名店员发现了缩短排队时间的办法。主管当天下午最有价值的举动，可能是问一问试行需要什么设备，然后放手让店员去做。如果团队成员都在等指令，另一种办法可能更有效。领导习惯的价值，部分取决于被带领的是怎样的一群人。",
  ], [
    "It is tempting to turn these observations into a seating plan for life. Put the quiet children by the library and give the others a stage. That would repeat the original mistake. People differ along a range, and even the same person may choose different settings for different purposes. Someone who enjoys discussing a novel over supper may need to close the door to write one. An office with a bench for conversation and a room with a door gives that person a choice. An open office with a sign telling people to concentrate offers considerably less.",
    "人们很容易把这些观察变成一张管一辈子的座位表：让安静的孩子坐在图书馆旁，把舞台留给其他人。这样又犯了开头的错误。人的性格是连续分布的，同一个人也可能为了不同的事选择不同的环境。有人喜欢在晚饭时聊小说，自己写小说时却需要关上门。有供人聊天的长椅，也有能关上门的房间，这样的办公室给了他选择。开放式办公室里若只挂着一块“专心工作”的牌子，留给人的选择就少多了。",
  ], [
    "Return to the class by the window. At the end of the lesson the teacher could collect a sketch or a sentence from everyone and display the suggestions the next day. A child who spoke first might improve the drawing, and the child who drew it might present their joint version. The point of changing the routine is to find out what the class can do. Count only raised hands and you learn who is ready to speak. Make room for a notebook as well, and you might learn how to serve lunch.",
    "回到那间教室。下课时，老师可以向每个孩子收一张草图或一句建议，第二天把它们展示出来。第一个举手的孩子也许能改进那幅图，画图的孩子也许会站出来介绍两人一起完成的版本。改变课堂常规，是为了发现这个班到底能做成什么。只数举起的手，你知道的是谁已经准备好发言。也让那本笔记有机会亮相，你也许会知道午饭该怎么分。",
  ],
], [
  truth([
    ["The girl has already begun developing a proposal while other pupils are speaking.", "TRUE", "A", "In her notebook she is drawing two lunch queues", "她虽然没举手，却正在用两支队伍的设计回应问题。", "developing a proposal → drawing two lunch queues"],
    ["Cain wanted to spend some of her time at camp reading.", "TRUE", "B", "with books she hoped to read", "她去营地时带了几本希望在那里读的书。", "wanted to spend time reading → books she hoped to read"],
    ["Cain was the only child at camp who had brought books.", "NOT GIVEN", "B", "the books stayed in her bag", "文章交代她的书留在包里，没有列出其他孩子的行李。", "the only child 需要比较所有营员"],
    ["The six votes in the design meeting were collected before the first opinion was expressed.", "FALSE", "C", "all six heard the first opinion", "这六人是在听见最初的评价后才表示赞同。", "before ... was expressed ↔ heard the first opinion"],
  ]),
  locate([
    ["A proposal for avoiding the influence of colleagues during an initial assessment", "D", "note one strength and one difficulty before talking to anyone else", "先独立写卡片再讨论，让第一轮评价互不影响。", "initial assessment → note one strength and one difficulty"],
    ["A distinction between sensitivity to judgment and a preference about one's surroundings", "B", "Shyness involves worrying about other people's judgment. Introversion, in Cain's account, concerns the amount of stimulation a person finds comfortable.", "本段分别解释害羞和内向，判断焦点不同。", "preference about one's surroundings → amount of stimulation"],
    ["A reason that a supervisor might leave an employee in charge of a trial", "E", "ask what equipment a trial would require, then step aside", "店员主动发现改进办法，主管可以提供资源并放手。", "leave an employee in charge → step aside"],
    ["An example of a single individual choosing different surroundings for two related activities", "F", "Someone who enjoys discussing a novel over supper may need to close the door to write one.", "聊小说和写小说是两种相关活动，但对环境的需要不同。", "different surroundings → over supper / close the door"],
  ]),
  gaps([
    ["The design team initially fails to discuss a ______ that someone working alone could notice.", "rough edge", "C", "A rough edge, obvious to a person testing the handle alone", "句子要求填入被忽略的具体缺陷。", "working alone → testing the handle alone"],
    ["In the revised exercise, each designer receives an ______ on which to record observations.", "index card", "D", "give everybody an index card", "an 之后填记录观察所用的卡片。", "each designer receives → give everybody"],
    ["Before allowing the assistant to test the suggestion, the supervisor may enquire about the necessary ______.", "equipment", "E", "ask what equipment a trial would require", "主管关心试行该想法需要什么设备。", "necessary → a trial would require"],
    ["The suggested office has a ______ where colleagues can talk.", "bench", "F", "a bench for conversation", "供人聊天的设施是长椅。", "where colleagues can talk → for conversation"],
    ["The teacher could accept either a ______ or a sentence at the end of class.", "sketch", "G", "collect a sketch or a sentence from everyone", "收取的材料有两种，后文用 drawing 再次指代这张草图。", "accept ... at the end of class → collect ... at the end of the lesson", ["drawing"]],
  ]),
], [
  ["bring forward ideas", "主动提出想法"], ["reached the same conclusion", "得出了相同的结论"],
  ["a proposal takes shape", "方案逐渐成形"], ["step aside", "放手让别人行动"], ["make room for", "给……留出空间"],
]);
