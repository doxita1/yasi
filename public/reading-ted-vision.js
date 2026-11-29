import { tedReading } from "./reading-ted-model.js";
import { truth, locate, selectOne } from "./reading-model.js";

export const vision = tedReading("ted-r5-computer-vision", "A Picture Is More Than Its Nouns", {
  speaker: "Fei-Fei Li", talkTitle: "How We're Teaching Computers to Understand Pictures", zhTitle: "教计算机看懂世界与以人为本的 AI",
  level: "雅思 7.0+", topic: "计算机视觉与以人为本的人工智能",
  watchUrl: "https://www.ted.com/talks/fei_fei_li_how_we_re_teaching_computers_to_understand_pictures",
}, [
  [
    "There is a photograph on the kitchen wall. A little boy holds a sieve over his head while water runs through it. His sister has a watering can and a wonderful smile. Ask someone what the photograph shows and you may hear about a practical joke. Ask for a list of objects and you will hear about a boy, a girl, a can and a sieve. Imagine getting every noun right and still missing the joke. That distance between naming what is present and understanding what is happening is one of the distances Fei-Fei Li explores in her TED talk on computer vision.",
    "厨房墙上有一张照片。一个小男孩把筛子举在头顶，水正从筛孔流下。他姐姐手里提着浇水壶，脸上笑开了花。问别人照片里拍的是什么，也许会听到一个恶作剧的故事。让他列出物体，则会听到男孩、女孩、水壶和筛子。想想看，每个名词都答对了，却完全错过了笑点。从说出画面里有什么，到理解画面里正在发生什么，这中间的距离正是李飞飞在计算机视觉 TED 演讲中探讨的问题之一。",
  ], [
    "A camera records the light arriving at its sensor. In a digital photograph, the resulting values describe small patches of colour and brightness. They carry no label saying where a cat ends and a cushion begins. An engineer might try writing instructions about pointed ears or the curve of a tail. Then a sleeping cat curls its tail beneath its body, or a chair hides one ear. Even a plain change of lighting can make the same coat look different. The difficulty lies partly in the astonishing variety of appearances that people are willing to group under a single everyday word.",
    "相机记录抵达传感器的光。数码照片里的数值描述的是一小块一小块的颜色与亮度，可不会标出哪里是猫的边缘、哪里开始是垫子。工程师可以试着把尖耳朵、弯尾巴等特征写成指令，可猫睡觉时会把尾巴盘在身下，椅子也可能挡住一只耳朵。即使只换个光照，同一身毛色看起来也会不同。难处部分在于，人们会把外观千变万化的东西归在同一个日常词语之下。",
  ], [
    "Li and her colleagues approached that variety by building ImageNet, a large collection of labelled photographs. An existing hierarchy of words helped organise the categories. A search for pictures under each name could produce candidates in bulk, but search results needed checking. A page about a tiger might contain a photograph of the football team named after it. Human workers inspected candidate images to decide whether the requested object was visible. The researchers' contribution therefore included the organisation of many small human judgments. Without this stage, simply downloading more pictures would also have multiplied the opportunities to learn from misleading examples.",
    "李飞飞和同事们为应对这种多样性，建立了 ImageNet，一个大型带标签照片库。他们借助已有的词语层级体系组织类别，按每个名称搜索便能批量得到候选图片，但搜索结果还要核查。讲老虎的网页上，可能放着一支以老虎命名的足球队的照片。人工审核者检查候选图，判断指定物体是否确实可见。因此，研究者的贡献也包括把许许多多细小的人工判断组织起来。少了这个环节，只顾多下载图片，也会成倍增加系统从误导性例子中学习的机会。",
  ], [
    "Consider what a collection must contain if a machine is to recognise a cup. In an imaginary training set, every cup sits on a checked cloth while every bowl sits on a plain table. A classifier might do very well by paying attention to the cloth. Try it on a cup held in the air and its success may vanish. Including varied backgrounds makes the easy shortcut less reliable. An independent test on unfamiliar photographs can then reveal how far the learned distinction travels. A high score has meaning only in relation to the images and decisions used to obtain it.",
    "想让机器认出杯子，图库里得有什么？设想一个训练集，每个杯子都放在格子布上，每个碗则放在素色桌面上。分类器只看桌布，也许就能拿到高分。可给它看一个举在空中的杯子，它可能立刻失手。加入多种背景，会让这条捷径没那么可靠。再用陌生照片独立测试，才能知道学到的区分方法适用范围有多大。一个高分只有放回取得它所用的图片与判断任务中，才有明确含义。",
  ], [
    "Large collections also made a different kind of comparison possible. Research teams could train competing systems and evaluate them against a common set of tasks. Improvements in computing and in networks that learned visual features helped drive striking advances in object recognition. Yet the test itself set an agenda. If a system gets credit for finding a watering can, naming the liquid or explaining the sister's expression earns no extra credit on that question. An evaluation can be entirely fair to the teams taking part and still tell the public less about understanding a scene than its headline might suggest.",
    "大型图库还让另一种比较成为可能：研究团队能训练各自的系统，再用共同的任务评估它们。计算能力提升，加上能够学习视觉特征的网络不断改进，推动了物体识别的显著进展。可测试本身也规定了努力方向。如果题目只给认出浇水壶的系统计分，那么说出液体是什么，或者解释女孩的表情，在这道题上都不会多得分。一项评估可以对参赛队伍完全公平，同时它能向公众说明的场景理解能力，仍比新闻标题暗示的要少。",
  ], [
    "Li goes on to discuss systems that generate descriptions. A sentence makes a stronger commitment than a list. The words boy, sister and water could all be appropriate while the sentence had the two children doing exactly the opposite of what the image showed. Even a sentence that gets the action right might miss the reason for it. From a single moment it may be impossible to decide whether the boy agreed to the joke. For someone describing the picture to a listener who cannot see it, distinguishing a visible action from a guess about intention is an important service.",
    "李飞飞继而谈到生成描述的系统。造句比列清单需要作出更具体的判断。“男孩、姐姐、水”这几个词都可能合适，但用它们造的句子也许把两个孩子的动作完全说反。即使动作描述正确，也可能不知动机。只看一瞬间，或许根本无法断定男孩是否同意玩这个游戏。若是向看不见照片的听者描述场景，把确实看见的动作与对意图的猜测分清楚，是一项重要的服务。",
  ], [
    "Start, then, with the question a person actually needs answered. At a railway station a traveller might care less about the make of a train than about which door is open. That distinction should influence which pictures are gathered, which details people label and which errors the test counts most heavily. Human purposes enter at the beginning of the enterprise and return at the moment of use. The finest description of the kitchen photograph might contain a dozen objects. For the grandmother on the telephone, the part worth hearing may be the sound of the children laughing afterwards.",
    "那么，就从人真正需要回答的问题出发。在火车站，旅客可能没那么在意列车是什么牌子，只想知道哪扇门开着。这种区别应该影响收集哪些图、请人标注哪些细节，以及测评时对哪些错误扣分最重。从项目开头到实际使用的那一刻，人的目的始终在场。对那张厨房照片尽善尽美的描述，也许能列出十几样东西。对电话那头的祖母而言，最值得听的却可能是后来孩子们笑起来的声音。",
  ],
], [
  truth([
    ["In the opening example, a complete list of objects would necessarily convey the joke.", "FALSE", "A", "getting every noun right and still missing the joke", "物品名都对，仍可能没理解恶作剧。", "necessarily convey ↔ still missing"],
    ["The passage suggests that a change in lighting can alter how an animal's coat appears.", "TRUE", "B", "Even a plain change of lighting can make the same coat look different.", "这是外观在物体没变时也会改变的例子。", "alter how ... appears → make ... look different"],
    ["The workers who inspected ImageNet candidates were all trained photographers.", "NOT GIVEN", "C", "Human workers inspected candidate images", "原文说由人工审核，没说这些人是否都是摄影师。", "workers 不等于 trained photographers"],
    ["The passage presents the collection of cups and bowls as part of the original ImageNet project.", "FALSE", "D", "In an imaginary training set", "作者明确说这是设想的训练集。", "part of the original project ↔ imaginary"],
  ]),
  locate([
    ["A way in which a picture search can confuse a creature with an organisation", "C", "a photograph of the football team named after it", "球队以老虎命名，配图可能不是老虎。", "organisation → football team"],
    ["A warning that an impartial assessment may still encourage a misleading public impression", "E", "An evaluation can be entirely fair to the teams taking part and still tell the public less about understanding a scene than its headline might suggest.", "竞赛公平与新闻标题是否夸大系统能力是两回事。", "impartial assessment → entirely fair"],
    ["A proposal that scoring priorities should reflect a traveller's practical objective", "G", "which errors the test counts most heavily", "旅客找敞开的车门这一需求，应该影响测评中错误的权重。", "scoring priorities → which errors ... counts most heavily"],
    ["A limit on what an observer can conclude about someone's consent from a photograph", "F", "it may be impossible to decide whether the boy agreed to the joke", "单帧凝固动作，往往无法证明当事人是否同意。", "consent → agreed"],
  ]),
  selectOne([
    ["What makes a handwritten rule about the shape of a tail unreliable?", ["Different cameras always record different colours.", "The feature may be out of view.", "A cushion may have a pointed tail.", "Digital photographs have no brightness values."], 1, "B", "a sleeping cat curls its tail beneath its body", "趴睡时尾巴可能被遮挡，可见特征并非每次都出现。", "out of view → beneath its body"],
    ["What did the pre-existing word hierarchy contribute to ImageNet?", ["It chose the best exposure for each photo.", "It supplied all the photographs.", "It provided a way of arranging object classes.", "It removed the need for human checking."], 2, "C", "An existing hierarchy of words helped organise the categories.", "词语层级负责组织类别，而人工核图仍然必要。", "arranging object classes → organise the categories"],
    ["What is the purpose of testing the classifier on a cup held in the air?", ["To measure the speed of its camera", "To teach it the names of backgrounds", "To check its knowledge of table materials", "To see whether it relies on a background cue"], 3, "D", "A classifier might do very well by paying attention to the cloth. Try it on a cup held in the air and its success may vanish.", "拿走桌布才看得出机器是不是靠背景做题。", "background cue → the cloth"],
    ["Why can generating a sentence be more demanding than producing nouns?", ["It requires assigning actions to the right participants.", "It requires naming every object in the frame.", "It prevents any uncertainty about the scene.", "It dispenses with the need to identify people."], 0, "F", "the sentence had the two children doing exactly the opposite of what the image showed", "句子要指明谁做了什么，名词正确仍可能把角色弄反。", "assigning actions → the two children doing"],
    ["Which priority would best fit the passage's example of a station assistant?", ["Identify the largest number of train manufacturers.", "Recognise an accessible opening that matters to the passenger.", "Give equal weight to every visual detail.", "Produce the longest available description."], 1, "G", "a traveller might care less about the make of a train than about which door is open", "旅客关心哪扇门开着，系统的任务应围绕这一实际需要。", "opening → which door is open"],
  ]),
], [
  ["in bulk", "成批地"], ["paying attention to", "留意"], ["in relation to", "联系……来看"],
  ["set an agenda", "确定关注的事项"], ["at the moment of use", "在实际使用的那一刻"],
]);
