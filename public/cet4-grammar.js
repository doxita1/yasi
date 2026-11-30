import { choice, gap } from "./grammar-drills.js";

// The id is also the route segment and the suffix of the synced attempt key.
function unit(id, title, label, rule, contrasts, questions, prompt, example) {
  return { id, title, label, rule, contrasts, questions, transfer: { prompt, example } };
}

export const cet4GrammarUnits = [
  unit("cet4-1", "五大基本句型与句子成分", "Sentence patterns",
    "先找谁（主语 S）和做什么（动词 V），再看动词后需要对象（宾语 O）、主语的身份或状态（表语 P），还是宾语的身份或状态（宾补 C）。", [
      ["The baby sleeps a bed.", "The baby sleeps in a bed.", "The baby sleeps 是完整的 SV 主谓结构。后面说明地点要用 in a bed，床不是 sleep 的宾语。"],
      ["I like she.", "I like her.", "SVO 主谓宾。like 后的人是动作对象，she 要换成宾格 her。"],
      ["The soup very hot.", "The soup is very hot.", "SVP 主系表。hot 说明汤的状态，英语句子还需要系动词 is。"],
      ["The noise made us angrily.", "The noise made us angry.", "SVOC 的形容词 angry 说明 us 的状态。对比 SVOO 的 She gave us water，us 和 water 分别是收下的人和东西。"],
    ], [
      choice("The bell rang. 去掉标点，只看主干，这是哪种句型？", ["SV", "SVO", "SVOO", "SVOC"], 0, "The bell 是主语，rang 表示铃响了，动作本身已经讲完整，不需要再接宾语。"),
      choice("Mia opened the window. 哪部分是动作的对象？", ["Mia", "opened", "the window", "Mia opened"], 2, "问“打开了什么”得到 the window。它是 opened 的宾语，整句是主谓宾。"),
      choice("The room feels cold. 这里的 cold 说明谁或什么的状态？", ["a guest", "the room", "a heater", "the verb feel"], 1, "room 本身让人觉得冷。feels 在这里连接主语和形容词表语，构成主系表。"),
      choice("Dad sent Lily a ticket. 哪一项按顺序写出两个宾语？", ["Dad / Lily", "sent / a ticket", "Lily / sent", "Lily / a ticket"], 3, "先问“给谁”得到 Lily，再问“给了什么”得到 a ticket。这两个对象构成双宾语。"),
      gap("Our puppy is very quiet at night. It ___ (sleep，用一般现在时) under the desk.", ["sleeps"], "主语 It 指一只小狗，动词用 sleeps，主谓已经完整。under the desk 只是补充地点。"),
      gap("这是一张我的照片。This ___ (be，用一般现在时) a photo of me.", ["is"], "This 指一张照片，作单数主语，be 要变成 is。a photo of me 说明主语是什么。"),
      gap("The guide gave the visitors a map. 改为同义句：The guide gave a map ___ the visitors.", ["to"], "give 后把东西放在前面时，用 to 引出接收者；a map 和 the visitors 的角色没有改变。"),
      gap("我觉得这款游戏很好玩。I find this game ___ (用 fun 或 enjoy 的形容词形式作宾补).", ["fun", "enjoyable"], "find + 宾语 + 补语描述你对宾语的看法。fun 和 enjoyable 都能说明 this game 让人玩得愉快。"),
    ], "用 give 写一句你把某样东西给同学的话，再用 give ... to ... 改写。", "I gave my classmate a pen. I gave a pen to my classmate."),

  unit("cet4-2", "名词可数性、复数变化与名词所有格", "Nouns and possession",
    "先问能不能一个个数，能数的名词要分单复数，不能数的用量词来数，表示“谁的”再加所有格。", [
      ["She gave me two advices.", "She gave me two pieces of advice.", "advice 是不可数名词，数建议的条数用 pieces。"],
      ["Three childs are here.", "Three children are here.", "child 的复数是不规则形式 children。"],
      ["This is my sisters bike. (一个姐姐)", "This is my sister's bike.", "单数 sister 后面加 's；已有复数词尾 s 的 sisters 表示所属时只加撇号。"],
    ], [
      choice("Which bag has ___ rice in it?", ["many", "a", "some", "three"], 2, "rice 表示作为食物的米，不能直接用数词或 many 来数，some rice 表示一些米。"),
      choice("There are two ___ on my desk.", ["boxes", "boxs", "box", "boxes'"], 0, "two 需要复数。box 以 x 结尾，复数加 -es，此处没有所属关系。"),
      choice("That is my ___ coat. 这件外套属于我爸爸一个人。", ["fathers", "fathers'", "father", "father's"], 3, "先写表示一个人的 father，再加 's 说明 coat 属于他。"),
      choice("两名女生共用一间房。哪项表示“这两名女生的房间”？", ["the two girl's room", "the two girls' room", "the two girls room", "the two girl room"], 1, "two 要求复数 girls，规则复数已经有 s，只在词尾加撇号，房间仍是一个。"),
      gap("Our town has three public ___ (library).", ["libraries"], "三个不同的图书馆可以数。library 以辅音字母加 y 结尾，复数把 y 改为 ies。"),
      gap("The two ___ (woman) share a flat near the station.", ["women"], "two 后用复数。woman 的复数要把中间的 a 变成 e，不能直接加 s。"),
      gap("My teacher gave me two ___ of advice about revision. 填以 p 或 b 开头、表示“条”的复数名词。", ["pieces", "bits"], "advice 不可数，一条建议用 a piece 或 a bit of advice；说两条要让量词变成复数 pieces 或 bits。"),
      gap("一本书是给孩子们看的。It is a ___ (children 的所有格) book.", ["children's"], "children 已经是复数但没有 s 词尾，所以像单数名词一样加 's。"),
    ], "用一个复数名词和一个所有格，写一句你在校园里看到的事物。", "Two bikes are outside my friend's room."),

  unit("cet4-3", "冠词精讲：a、an、the 与零冠词", "Articles",
    "一个还没说清是哪一个的单数可数事物用 a 或 an，双方能认出是哪一个就用 the，复数或不可数名词泛指一类时通常省略冠词。", [
      ["I need a umbrella.", "I need an umbrella.", "umbrella 开头是元音音素，前面用 an。"],
      ["She studies at an university.", "She studies at a university.", "university 的开头是辅音音素 /j/，要按发音选 a。"],
      ["I saw a cat. A cat had a blue collar. (同一只猫)", "I saw a cat. The cat had a blue collar.", "再次提到已介绍的那只猫，用 the 指回它。"],
      ["The books can teach us a lot. (泛指书籍)", "Books can teach us a lot.", "泛谈书籍，用复数 Books；加 the 会让人寻找前文说的那批书。"],
    ], [
      choice("Nina is ___ engineer. 我们第一次介绍她的职业。", ["a", "an", "the", "不填"], 1, "单数可数职业名词前要有限定词，engineer 的开头是元音音素，所以用 an。"),
      choice("他们在外面等了一个小时。They waited for ___ hour outside.", ["many", "a", "不填", "an"], 3, "hour 的 h 不发音，听到的第一个音是元音。一个小时说 an hour。"),
      choice("I found a key. ___ key was under my chair.", ["The", "A", "An", "不填"], 0, "第二句让读者认出前面捡到的那把钥匙，特指用 The。"),
      choice("泛谈足球这项运动：We play ___ football after class.", ["a", "an", "不填", "the"], 2, "play 后用球类运动名称说明做何运动时，football 前通常不带冠词。"),
      gap("I need ___ (a 或 an) uniform for my new job.", ["a"], "uniform 的第一个音与 you 的开头相同，是辅音 /j/，所以用 a。"),
      gap("We bought a loaf of bread and a cake. Please cut ___ cake into six pieces.", ["the"], "说话双方知道刚买的是哪个蛋糕。特指这个蛋糕时，在 cake 前放 the。"),
      gap("I would like ___ (a 或 an) egg with my toast.", ["an"], "egg 在这里是一个可数的鸡蛋，元音音素开头，要说 an egg。"),
      gap("泛指音乐：___ Music helps me relax. 如果不需要冠词，填“零冠词”或 zero。", ["零冠词", "zero", "不填", "无冠词", "no article", "zero article", "Ø", "∅"], "Music 在此泛指音乐这种事物，没有限定某段音乐，句首直接用 Music。"),
    ], "用两句话写你捡到的一样物品。第一次提到用 a 或 an，第二次用 the。", "I found an envelope on the bus. The envelope was empty."),

  unit("cet4-4", "人称、物主、不定代词与形式主语 it", "Pronouns and it",
    "谁做事用主格，动作落到谁用宾格，表示“谁的”要看后面有没有名词，长动作作主语时可以先用 it 占位。", [
      ["Her teaches me English.", "She teaches me English.", "句首是做动作的人，用主格 she；接受教导的人用宾格 me。"],
      ["This notebook is my.", "This notebook is mine.", "my 后要接名词；后面没有名词，表示“我的那个”用 mine。"],
      ["Everybody have a desk.", "Everybody has a desk.", "everybody 强调每个人，作主语时谓语按单数变化。"],
      ["Is easy to open this box.", "It is easy to open this box.", "先用 It 占主语位置，真正容易做的事是后面的 to open this box。"],
    ], [
      choice("Tom and I share a desk. ___ keep it tidy.", ["Us", "Our", "We", "Ours"], 2, "要选能替代 Tom and I 作主语的形式，第一人称复数主格是 We。"),
      choice("I know Anna. Do you know ___ too?", ["her", "she", "hers", "herself"], 0, "know 后要接表示 Anna 的宾格。her 在这里表示“她”，没有跟名词。"),
      choice("This is my seat. Where is ___?（你的座位）", ["you", "your", "yourself", "yours"], 3, "yours 相当于 your seat，可以自己作表语，避免再说一遍 seat。"),
      choice("___ is useful to read the sign before you enter.", ["That it", "It", "They", "There"], 1, "to read the sign 才是被评价为有用的事情，把它后置后用 It 充当形式主语。"),
      gap("These notes belong to us. They are ___ (用一个物主代词).", ["ours"], "空后没有 notes，需用能独立出现的名词性物主代词 ours。"),
      gap("Lily is waiting for her friends. She can see ___ (they) near the gate.", ["them"], "friends 有好几位，此处用复数代词。see 后作宾语，用 they 的宾格 them。"),
      gap("Everyone in my class ___ (have，用一般现在时) a library card.", ["has"], "in my class 只是在说明范围。真正的主语 everyone 是单数，所以用 has。"),
      gap("门口有人在等你。___ is waiting for you at the gate. 填表示“某人”的不定代词。", ["someone", "somebody"], "身份未知的一个人可用 someone 或 somebody；两者后面都能接单数的 is。"),
    ], "用 It is ... to ... 写一件你觉得容易或困难的事。", "It is easy to find my classroom."),

  unit("cet4-5", "四大基础时态：习惯、过去、将来与正在进行", "Four basic tenses",
    "先找时间线：习惯用一般现在，过去做完用过去式，将来可用 will 加原形，此刻正在做用 am、is 或 are 加 -ing。", [
      ["My brother cycle to work every day.", "My brother cycles to work every day.", "every day 提示习惯，单数第三人称主语后动词加 -s。"],
      ["We visit the park yesterday.", "We visited the park yesterday.", "yesterday 在过去，动词 visit 要变成过去式。"],
      ["I will calls you tonight.", "I will call you tonight.", "will 后保留动词原形，即使主语换成 she 也不加 -s。"],
      ["Look! They playing chess.", "Look! They are playing chess.", "正在进行的动作需要 be 和 -ing 两部分，they 配 are。"],
    ], [
      choice("As a rule, the shop ___ at nine each morning.", ["open", "opening", "to open", "opens"], 3, "each morning 表示常规作息，单数主语 the shop 对应一般现在时 opens。"),
      choice("Last night we ___ a film together.", ["see", "saw", "will see", "are seeing"], 1, "last night 是结束了的过去时间。see 的过去式不规则，写作 saw。"),
      choice("I promise I ___ your book tomorrow.", ["returned", "returning", "will return", "has returned"], 2, "作承诺并说到明天，可用 will + return。其余形式与将来承诺的时间或句法不合。"),
      choice("Look at Dan right now. He ___ his shoes.", ["is cleaning", "clean", "has cleaning", "cleaning"], 0, "right now 和 Look 让我们关注眼前的动作，单数 He 配 is cleaning。"),
      gap("My flatmate usually ___ (wash) the dishes after lunch.", ["washes"], "usually 表习惯，单数主语要求谓语有 -s。wash 以 sh 结尾，要加 -es。"),
      gap("We ___ (take) the early bus yesterday morning.", ["took"], "yesterday morning 把出行固定在过去。take 的过去式是 took。"),
      gap("I promise I ___ (not forget；用 will 表承诺) your birthday again.", ["will not forget", "won't forget"], "will 的否定是 will not 或 won't，其后用原形 forget。两种写法表达同样的承诺。"),
      gap("Please speak softly. The babies ___ (sleep) right now.", ["are sleeping"], "眼下正在睡觉，需用进行时；复数 babies 配 are，后接 sleeping。"),
    ], "用两句英语对照你平常做的事和此刻正在做的事。", "I usually walk to class. Right now I am waiting for the bus."),

  unit("cet4-6", "完成时态核心对比：现在完成、一般过去与过去完成", "Perfect or past",
    "看你站在哪个时间点：回看直到现在的经历或状态用 have 或 has 加过去分词，点明结束的过去时间用过去式，从过去回看更早的事用 had 加过去分词。", [
      ["I have met Jo last Friday.", "I met Jo last Friday.", "last Friday 已经结束，讲那一天发生的事情用一般过去时。"],
      ["She lives here since May.", "She has lived here since May.", "从五月起持续到现在，since 给出起点，用现在完成时。"],
      ["By the time I woke up, the bus had went.", "By the time I woke up, the bus had gone.", "公交车开走早于醒来，had 后接 go 的过去分词 gone。"],
    ], [
      choice("I ___ that museum in 2022.", ["have visited", "visit", "visited", "am visiting"], 2, "in 2022 是已结束的时间段。陈述那次参观用 visited，不用现在完成时。"),
      choice("She still owns the bike. She ___ it for ten years.", ["has owned", "owns", "is owning", "have owned"], 0, "拥有的状态从十年前持续至今，主语 she 要用 has，后面跟过去分词 owned。"),
      choice("When we got home, the guests were gone. They ___ before we arrived.", ["have left", "are leaving", "will leave", "had left"], 3, "arrived 是过去参照点，客人离开在它之前。过去完成时写作 had left。"),
      choice("Leo has ___ his homework, so he can play now.", ["did", "done", "does", "doing"], 1, "has 后要用过去分词。do 的过去式是 did，过去分词是 done，结果延续到现在。"),
      gap("I ___ (lose) my pen at school yesterday, but I found it later.", ["lost"], "昨天丢笔、后来找回是已结束的两件事。lose 的过去式是 lost。"),
      gap("This is our first visit. We ___ (never / be；用现在完成时) here before.", ["have never been"], "说截至现在从未有这种经历，用 have been。频度副词 never 放在 have 和 been 中间。"),
      gap("Mei is still in the same flat. She ___ (live；用现在完成时或现在完成进行时) there since 2020.", ["has lived", "has been living"], "since 2020 给出持续到现在的起点。has lived 陈述居住事实，has been living 突出一直居住的过程。"),
      gap("By the time the lesson began yesterday, everyone ___ (sit down；用过去完成时).", ["had sat down"], "上课是过去参照点，坐好发生得更早。用 had 加 sit 的过去分词 sat，再保留 down。"),
    ], "写两句介绍一次过去的参观和截至现在的参观次数，分别用过去式和现在完成时。", "I visited the museum last Sunday. I have visited it three times."),

  unit("cet4-7", "常见情态动词与基本被动语态", "Modals and the passive",
    "能做用 can，建议用 should，必须用 must，它们后面都接动词原形；主语是动作的承受者时，用 be 加过去分词。", [
      ["He can drives now.", "He can drive now.", "can 已经表达能力，drive 保留原形。"],
      ["You should to ask first.", "You should ask first.", "should 后直接跟 ask，中间不用 to。"],
      ["The rooms cleaned every day. (房间每天被打扫)", "The rooms are cleaned every day.", "rooms 是被打扫的对象，复数主语用 are，后接过去分词 cleaned。"],
      ["The form must filled in.", "The form must be filled in.", "must 后接原形 be，再接过去分词 filled，表示表格必须被填写。"],
    ], [
      choice("说的是能力：My little sister ___ swim across the pool.", ["must", "can", "should", "is"], 1, "这里谈妹妹具备的本领，can 表示能够。must 是必须，should 是建议。"),
      choice("给朋友一条温和的建议：You ___ take a short break.", ["have", "are", "mustn't", "should"], 3, "should + 原形 take 表示建议。mustn't 表示禁止，会把原意倒过来。"),
      choice("The main gate ___ at ten every night. 保安负责锁它。", ["locks it", "was locking", "is locked", "is lock"], 2, "gate 承受锁门动作，日常规定用一般现在时。单数 gate 搭配 is，再接 locked。"),
      choice("You ___ touch that switch. The sign says it is forbidden.", ["mustn't", "don't have to", "may", "are able to"], 0, "标牌明令禁止，用 mustn't。don't have to 只表示没有必要。"),
      gap("The message can ___ (send；用被动结构) by email.", ["be sent"], "can 后的 be 用原形，send 的过去分词是 sent，合起来是 can be sent。"),
      gap("The two missing bags ___ (find) by a cleaner yesterday.", ["were found"], "yesterday 确定过去，复数 bags 承受寻找这个动作，选 were 加 find 的过去分词 found。"),
      gap("It's optional. You ___ (用 have to 的否定形式) wear a tie.", ["do not have to", "don't have to"], "optional 表示可自行决定。一般现在时对 you 用 do not 或 don't，再接 have to。"),
      gap("规定要求访客在前台出示证件。Every visitor ___ (填 must 或 might) show a card at the desk.", ["must"], "规定说明义务，用 must 加原形 show。might 只表示可能，力度与规定不符。"),
    ], "用 must be + 过去分词为教室或图书馆写一条规定。", "Library books must be returned by Friday."),

  unit("cet4-8", "形容词、副词与比较级、最高级", "Descriptions and comparisons",
    "形容词说明人或物怎么样，副词说明动作怎样做，两者比较用比较级，在一组中挑出最突出的一项用最高级。", [
      ["She is a carefully driver.", "She is a careful driver.", "修饰名词 driver 要用形容词 careful。"],
      ["She explained the rule patient.", "She explained the rule patiently.", "说明她怎样讲解，用副词 patiently。要用形容词，可以说 She was patient。"],
      ["This room is more bigger than mine.", "This room is bigger than mine.", "bigger 自带比较意义，前面不用再放 more。"],
      ["Of the four bags, this is the goodest.", "Of the four bags, this is the best.", "good 的比较级和最高级分别是 better 和 best。"],
    ], [
      choice("The cake smells ___.", ["sweetly", "sweet", "sweetness", "to sweet"], 1, "smells 在此表示“闻起来”，接形容词说明 cake 的特点，sweetly 通常修饰动作。"),
      choice("The nurse spoke ___ so everyone could hear each word.", ["clear", "clearing", "clearness", "clearly"], 3, "空格描述说话的方式，用 clear 对应的副词 clearly。"),
      choice("This path is ___ than the road.", ["shorter", "shortest", "more shorter", "the short"], 0, "than 引出比较对象。单音节 short 加 -er 就够了，不能再加 more。"),
      choice("Of all the seats, this one is the ___.", ["comfortable", "more comfortable", "most comfortable", "comfortably"], 2, "of all 指在所有座位中选最舒服的一个，较长的形容词用 most 构成最高级。"),
      gap("Please read the map ___ (careful) before we start walking.", ["carefully"], "这里说的是怎样读地图，修饰动作 read。careful 加 -ly 变成 carefully。"),
      gap("The afternoon train is ___ (busy) than the morning train.", ["busier"], "比较两班车的繁忙程度，用 busy 的比较级。辅音字母加 y 结尾，把 y 换成 i 再加 -er。"),
      gap("Of the three shops, the corner shop has the ___ (low) prices.", ["lowest"], "在三家商店中选最低价，the 后用形容词最高级。low 加 -est 得 lowest。"),
      gap("The library is ___ (far 的比较级) from my home than the park is.", ["farther", "further"], "than 引出比较对象。表示实际距离更远时，far 的比较级 farther 和 further 都可以用。"),
    ], "比较两个你常去的地方，用 than 写一句，再用一个副词描述你在那里做事的方式。", "The library is quieter than the café. I can read peacefully there."),

  unit("cet4-9", "时间、地点、方式介词与高频动词搭配", "Prepositions in use",
    "先看介词说的是几点、哪一天、哪个月、在何处或用什么方式，再检查动词有没有固定搭配，如 listen to 和 wait for。", [
      ["The lesson starts in nine o'clock.", "The lesson starts at nine o'clock.", "具体钟点前用 at；日期或星期前用 on，月份前用 in。"],
      ["The keys are in the desk. (钥匙放在桌面上)", "The keys are on the desk.", "on 表示接触表面，in 表示在内部，放进抽屉才是 inside。"],
      ["We go there by foot.", "We go there on foot.", "步行说 on foot。by 可用于 by bus、by train 等交通方式。"],
      ["I am waiting the bus.", "I am waiting for the bus.", "wait 接等候的人或物时，先用介词 for。"],
    ], [
      choice("Our class meets ___ Friday morning.", ["at", "by", "on", "in"], 2, "Friday morning 是具体某天的早晨，要用 on。只说一般的早晨才用 in the morning。"),
      choice("The library opens ___ 8:30.", ["at", "in", "on", "to"], 0, "8:30 是明确的钟点，用 at 连接时间和开门这件事。"),
      choice("我把笔放进封闭的盒子里。The pen is ___ the closed box.", ["on", "at", "by", "in"], 3, "句意强调盒子内部，用 in。on the box 是在盒子表面，by 是在旁边。"),
      choice("I usually travel ___ train.", ["on", "by", "at", "in"], 1, "表达交通方式时，by 后直接跟 train。若强调人在某一班车上，可说 on the train。"),
      gap("My birthday is ___ September. 只给出月份。", ["in"], "只定位到一个月份时用 in。若给出某月某日这个具体日期，则用 on。"),
      gap("I listen ___ the news while I get dressed.", ["to"], "listen 表示主动去听，接所听内容之前要加 to，所以说 listen to the news。"),
      gap("The desk is broken. Please ask the caretaker ___ help. 填固定搭配中的介词。", ["for"], "ask somebody for something 表示向某人请求某物，ask the caretaker for help 是向管理员求助。"),
      gap("The final price depends ___ the size you choose.", ["on", "upon"], "depend on 表示取决于，后接影响结果的因素。较正式的 depend upon 也表达同一意思。"),
    ], "用一句话说你通常何时、以什么方式上学或上班，写出时间和方式介词。", "I go to work by bus at eight."),

  unit("cet4-10", "简单句并列与基本连接词", "Joining ideas",
    "追加用 and，转折用 but，选择用 or，结果用 so，要同时点出两个人或两件事就用 both ... and ...。", [
      ["I bought bread but milk. (两样都买了)", "I bought bread and milk.", "列举一并购买的物品时，用 and 连接并列名词。"],
      ["Because the shop was shut, so we went home.", "The shop was shut, so we went home.", "用 so 引出结果时，让前一部分独立成句，不再加 because。"],
      ["Both Jane or Ali can cook.", "Both Jane and Ali can cook.", "同时肯定两个人时，用 both ... and ... 连接地位相同的两项。"],
      ["She buys bread and cook soup every morning.", "She buys bread and cooks soup every morning.", "buys 和 cooks 由 and 连接，共用主语 she。两个动词都用一般现在时的第三人称单数。"],
    ], [
      choice("I need a pen ___ some paper. 两样都需要。", ["so", "but", "or", "and"], 3, "pen 和 some paper 是并列宾语，而且两样都要，所以用 and 表追加。"),
      choice("I wanted to go out, ___ it was too cold.", ["so", "but", "or", "because of"], 1, "想出门与天气造成的阻碍在意思上相反，but 适合连接这两个完整分句。"),
      choice("Would you like tea ___ coffee? 只选一种。", ["and", "so", "or", "both"], 2, "问句请对方在两种饮品之间选择，要在选项中间放 or。"),
      choice("The last train had left, ___ we took a taxi.", ["so", "but", "although", "or"], 0, "没赶上火车是原因，搭出租车是随后产生的结果，用 so 引出结果。"),
      gap("___ Ben and his sister play in the school band. 填 both ... and ... 的前半部分。", ["both"], "and 连接 Ben 和 his sister。两人都参加时，在第一个人名前加 Both。"),
      gap("I rang the bell, ___ nobody answered. 填一个表示转折、意为“但是”的并列连词。", ["but", "yet"], "按门铃通常期待有人应答，实际却无人回应。but 可连接这两个分句，yet 也能突出这个意外的结果。"),
      gap("Hurry up, ___ we will miss our stop. 用 and 或 or 表示“不然”。", ["or"], "祈使句后接 or 引出不照做的后果，意思是再不快点就会错过站。"),
      gap("I like drawing pictures and ___ (make，和 drawing 并列) cards for friends.", ["making"], "and 让两个活动共享前面的 like。为了与 drawing 平行，make 去 e 加 -ing。"),
    ], "先用 but 说出一个困难，再用 so 写出你采取的行动。", "I wanted to study, but my room was noisy. The library was open, so I went there."),

  unit("cet4-11", "三大基础从句：宾语、定语与状语从句", "Three kinds of clause",
    "把小句当整体：它回答动词后的“什么”就是宾语从句，紧跟名词说明“哪一个”就是定语从句，交代时间、原因或条件就是状语从句。", [
      ["I know where is the hall.", "I know where the hall is.", "宾语从句内按陈述的顺序，主语 the hall 在动词 is 前面。"],
      ["The driver who he helped me was kind.", "The driver who helped me was kind.", "定语从句里的 who 已经代替 driver 作主语，再放 he 就重复了。"],
      ["If it will rain tomorrow, we will stay in.", "If it rains tomorrow, we will stay in.", "说将来的条件，if 从句通常用一般现在时，主句可用 will。"],
    ], [
      choice("I think that the bus is late. 哪个部分整体回答“你认为什么”？", ["I think", "the bus", "that the bus is late", "late"], 2, "think 后面完整的 that 从句说出想法的内容，整体作宾语。只选 the bus 会漏掉关键判断。"),
      choice("The woman who teaches art is my neighbour. 哪个小句帮助确定是哪位女士？", ["who teaches art", "is my neighbour", "the woman", "teaches art is"], 0, "who teaches art 紧跟 woman，限定这位女士的身份，构成定语从句。主句是 The woman is my neighbour。"),
      choice("We stayed inside because it was raining. because 从句回答什么问题？", ["Who stayed?", "What was inside?", "Which room?", "Why did we stay inside?"], 3, "because it was raining 交代待在室内的原因，因此是原因状语从句。"),
      choice("Do you know ___? 选符合宾语从句语序的一项。", ["when does the train leave", "when the train leaves", "when leaves the train", "does when the train leave"], 1, "整句是问句，但 know 后面的宾语从句用陈述语序，先主语 the train，再谓语 leaves。"),
      gap("The student ___ showed me the lab is in my class. 填一个关系代词。", ["who", "that"], "先行词 student 是人，在定语从句里是 showed 的主语。who 和 that 均可，作主语时不能省略。"),
      gap("Tell me where the keys ___ (be，用一般现在时).", ["are"], "where 引出宾语从句，keys 在前，be 在后。复数 keys 搭配 are。"),
      gap("We will walk home if the rain ___ (stop).", ["stops"], "if 引出将来的条件，主句已经用了 will，从句用一般现在时。rain 是单数，stop 加 -s。"),
      gap("___ the road was closed, we took a different route. 填一个表示“因为”的连词。", ["because", "since", "as"], "道路封闭能解释为什么改道，because、since 或 as 都可以引出句首的原因状语从句。"),
    ], "用 who 写一句话，介绍一个曾在学校或工作中帮助过你的人。", "The classmate who lent me a notebook sits beside me."),

  unit("cet4-12", "非谓语动词入门：to do、doing 与 done", "Infinitives and participles",
    "先找已经管时态的动词，再安排第二个动作：目的常用 to do，活动名称或主动进行的动作常用 doing，说明被怎样处理的东西常用 done。", [
      ["I went out buy milk.", "I went out to buy milk.", "went 已表过去，to buy 说明出门的目的。"],
      ["She enjoys to dance.", "She enjoys dancing.", "enjoy 后的活动用 -ing 形式；dancing 在这里是 enjoy 的宾语。"],
      ["The girl sits by the door is Mei.", "The girl sitting by the door is Mei.", "is 是主句动词。女孩自己坐在那里，用 sitting 短语说明是哪位女孩。"],
      ["The letter writing by Jo is on my desk.", "The letter written by Jo is on my desk.", "信是被写的。write 的过去分词 written 和 by Jo 一起说明这封信。"],
    ], [
      choice("We hope ___ the final bus tonight.", ["catching", "to catch", "caught", "catches"], 1, "hope 后表示希望去做的事，用 to + 原形，因此是 to catch。"),
      choice("___ in the park is my favourite activity. 请选择表示活动的 -ing 形式。", ["Walked", "Walks", "Walk", "Walking"], 3, "把散步当作一项活动放在主语位置时，可以用动名词 Walking。句子真正的谓语是 is。"),
      choice("The man ___ a blue hat is our guide. 此人正戴着帽子。", ["wearing", "worn", "wears", "to worn"], 0, "man 主动戴帽子，用 wearing 修饰他。句子已经有谓语 is，不能另外直接放 wears。"),
      choice("The chairs ___ by the students are for the show.", ["making", "make", "made", "makes"], 2, "chairs 是被制作出来的。用过去分词 made 说明椅子的来源，主句谓语是 are。"),
      gap("I set an alarm ___ (wake up；用不定式表目的) early for class.", ["to wake up"], "设闹钟是为了早起，to wake up early 交代目的。set 才是这句话的谓语。"),
      gap("We finished ___ (pack) our bags before dinner.", ["packing"], "finish 后面用 -ing 表示已完成的活动，pack 直接加 -ing。"),
      gap("Please wake the boy ___ (sleep) on the sofa. 他此刻正在睡。", ["sleeping"], "男孩和 sleep 是主动关系，正在睡的状态用 sleeping，整个短语紧跟 boy 作修饰。"),
      gap("The boxes ___ (label) 'Books' are on the left. 指已经被贴上标签的箱子。", ["labelled", "labeled"], "主句谓语是 are。箱子是被贴标签的，需用 label 的过去分词作修饰；英式拼法 labelled 和美式拼法 labeled 都正确。"),
    ], "用 to do 说明你去图书馆的目的，再用 enjoy doing 写下你喜欢的一项活动。", "I go to the library to study. I enjoy reading there."),
];
