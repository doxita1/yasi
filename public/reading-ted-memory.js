import { tedReading } from "./reading-ted-model.js";
import { locate, selectOne, gaps } from "./reading-model.js";

export const memory = tedReading("ted-r4-memory-palace", "An Address for a Memory", {
  speaker: "Joshua Foer", talkTitle: "Feats of Memory Anyone Can Do", zhTitle: "人人都能练成的记忆宫殿",
  level: "雅思 7.0", topic: "空间记忆与信息编码",
  watchUrl: "https://www.ted.com/talks/joshua_foer_feats_of_memory_anyone_can_do",
}, [
  [
    "Before your eyes move to the next sentence, think of the first thing you touch when you arrive home. A gate? A lift button? A handle that sticks in wet weather? You probably found an answer without ever sitting down to learn it. Now try to recall the third item on a shopping list you wrote last Tuesday. The doorway comes complete with texture and a place in a sequence. The shopping item, unless something striking happened in the shop, may have almost nothing to lead you back to it. Could you give a forgettable item an address of its own?",
    "在看下一句之前，想一想你回家时碰到的第一样东西。是院门？电梯按钮？还是一把遇到雨天就发涩的门把手？你大概从未专门坐下来背过，却马上就有了答案。现在，回忆一下上周二购物清单上的第三件物品。门口的景象自带触感，也在固定的行动顺序里占了一席。可购物清单上的东西，除非在商店里遇到了什么难忘的事，也许几乎没有线索带你找回它。能不能给容易忘的东西也配一个地址？",
  ], [
    "Joshua Foer went to a memory contest as a journalist and eventually won the US championship himself. In his TED talk he describes discovering that competitors deliberately practise ways of storing material which most people meet only by accident. One is the ancient method of loci, often called a memory palace. A palace can be quite modest. A route through a flat will do if its places are easy to distinguish and their order is familiar. The furniture supplies a series of cues already in memory. The work is to connect unfamiliar material to those cues so that it can be found on demand.",
    "约书亚·福尔最初以记者身份去采访记忆比赛，后来自己赢得了美国冠军。在 TED 演讲中他说，参赛者会刻意练习一些信息存储方法，而多数人只是偶然用到它们。其中一种是古老的地点法，常被叫作记忆宫殿。这座宫殿完全可以很朴素。只要各个位置容易区分、先后顺序又熟悉，穿过一套公寓的路线就够了。家具提供的是记忆中已有的一系列线索。练习要做的，是把陌生材料和这些线索连起来，以便需要时找得到。",
  ], [
    "Try it with things you might need for a bicycle journey. At your gate, imagine a pump blowing the bars apart like the folds of an accordion. In the lift, a spare tube stretches across the doorway and tips out the passengers. A bottle of water stands on your doormat, ringing the bell with its cap. Pump, tube, water. The strange actions matter because they tie each object to its particular stop. Merely picturing a pump beside a gate gives them little reason to stay together. Let the pump do something to the gate and remembering one may bring back the other.",
    "拿自行车出行可能用到的东西试试。在院门口，想象打气筒把栅栏吹开了，像手风琴的风箱一样伸展开来。电梯里，一条备用内胎横拉在门前，把乘客全掀了出去。水瓶站在你家门垫上，用瓶盖按门铃。打气筒、内胎、水。离奇的动作之所以重要，在于它把物品系在特定一站上。只想象打气筒放在门边，两者就没多少非得待在一起的理由。让打气筒对门做点什么，想起其中一个，也许就能带出另一个。",
  ], [
    "The order comes from the journey. When you reach the imagined lift you need only ask what happened there. You do not have to search the whole list for the item that sounds most like something a cyclist might buy. This is especially useful when consecutive items are much alike. Two spare tubes can look identical on paper. In a palace, one could be playing tug of war with the lift doors while the other is squeezing through the letter box. The difference between their addresses gives the learner a way to keep two similar entries apart.",
    "顺序来自路线本身。走到想象中的电梯时，只需问自己那里发生了什么，无须搜索整张清单，寻找最像骑车人会买的东西。这在相邻项目十分相似时尤其有用。两条备用内胎在纸面上可能一模一样。在宫殿里，一条可以跟电梯门拔河，另一条正挤进信箱投递口。地址不同，就有了区分两个相似项目的办法。",
  ], [
    "Strings of digits present a harder problem because a numeral by itself offers little to picture. Some competitors learn a code that turns groups of digits into familiar people or objects before placing them along a route. Such a code takes time to learn. At first a beginner may spend longer inventing an image than somebody else spends repeating the number. Practice changes the cost of the operation. Once the image comes to mind quickly, more attention is available for attaching it to a place. A polished performance hides a great deal of work done before the stopwatch was started.",
    "一长串数字更棘手，因为单个数码本身难以成像。有些选手会学一套编码，把几位数字转换成熟悉的人或物，再沿路线安放。这套编码需要时间学习。开始时，新手构想一幅图像可能比别人反复念数字还慢。练习会改变这一步的成本。一旦能迅速想到图像，就能腾出更多注意力把它和地点联系起来。看似从容流畅的表演，背后藏着大量在秒表启动之前就做完的功课。",
  ], [
    "A palace also has limits that become clear outside a contest. Suppose you memorise the order of six parts in a water pump. You can walk through six rooms and name them flawlessly. Then a neighbour asks why the pump has stopped drawing water. The answer may depend on how a valve moves when the pressure changes. Naming the parts in sequence will not supply that relationship. A student might give an explanation at every stop as well as naming an object. That extra work adds meaning which the journey alone could never supply.",
    "到了赛场以外，记忆宫殿也有明显的局限。假设你记下了水泵六个零件的顺序，可以走过六间屋子，毫无差错地依次报出它们的名称。这时邻居问，水泵怎么不抽水了？答案可能取决于压力改变时阀门怎样活动。依次说出零件名称，并不能说明这种关系。学生可以在每一站既报物体名称，也解释它的作用。这额外做的一步，赋予了路线本身绝不可能提供的意义。",
  ], [
    "Perhaps the most interesting change takes place before there is anything to remember. To invent an image you must give the material a moment of undivided attention. Try remembering a new neighbour's name while mentally rehearsing your own introduction and you will recognise the difficulty. Next time, pause long enough to hear the name properly. A memory competition measures what a person can bring back. Outside the competition we get to decide, again and again, what deserves to go in. Sometimes the first act of remembering is staying in the room for one more second.",
    "也许最有意思的变化，发生在真正留下记忆之前。要构造一幅图像，必须有那么一会儿把注意力完全放在材料上。试试一边在心里排练自我介绍，一边记住新邻居的名字，就知道这有多难。下一次，不妨停一下，把名字听清楚。记忆比赛测的是一个人能回忆起什么。在赛场之外，我们一次次有机会决定，什么值得先进入记忆。有时，记住一件事的第一个动作，是让自己多停留一秒。",
  ],
], [
  locate([
    ["An explanation of how an interaction can bind a remembered item to a particular place", "C", "Let the pump do something to the gate and remembering one may bring back the other.", "物品和位置发生具体互动，比简单并置更容易彼此提示。", "bind ... to → bring back the other"],
    ["An instance in which recalling a sequence fails to explain a mechanical fault", "F", "The answer may depend on how a valve moves when the pressure changes. Naming the parts in sequence will not supply that relationship.", "会背零件顺序仍不知道阀门的工作机理，因而无法解释故障。", "mechanical fault → stopped drawing water"],
    ["A reason that developing speed with a code can release mental resources", "E", "Once the image comes to mind quickly, more attention is available for attaching it to a place.", "快速转换数字后才有更多注意力用于定位。", "release mental resources → more attention is available"],
    ["A professional observer who became a successful participant", "B", "went to a memory contest as a journalist and eventually won the US championship himself", "福尔原去采访，后来成了冠军。", "professional observer → journalist"],
  ]),
  selectOne([
    ["Why does the writer recall a doorway in the opening paragraph?", ["To show that all routes need a memorable entrance", "To contrast an everyday cue-rich memory with an isolated item", "To argue that shopping lists should be handwritten", "To show that touch is more reliable than sight"], 1, "A", "The doorway comes complete with texture and a place in a sequence.", "门口有触觉和次序线索，与清单上难以找回的项目形成对照。", "cue-rich → texture and a place in a sequence"],
    ["When choosing a route, what matters most according to the passage?", ["It contains unusual pieces of furniture.", "Other people can recognise it.", "The locations have a known order and are distinct.", "It includes a separate room for each number."], 2, "B", "its places are easy to distinguish and their order is familiar", "能辨别各位置且熟悉其顺序才是条件。", "distinct → easy to distinguish"],
    ["What does the second spare tube illustrate?", ["Similar entries can be given separate retrieval cues.", "Cyclists remember objects better than numbers.", "Every image should be used twice.", "A palace needs a fixed number of doors."], 0, "D", "The difference between their addresses gives the learner a way to keep two similar entries apart.", "同类物品可以通过不同地点分别找回。", "separate retrieval cues → difference between their addresses"],
    ["What is the point of the encounter with a new neighbour?", ["A name always needs a visual symbol.", "Speaking first improves recall.", "Contests offer limited time for introductions.", "Remembering requires attention when information arrives."], 3, "G", "pause long enough to hear the name properly", "在接收时分心，后来就很难回忆起来。", "when information arrives → hear the name properly"],
  ]),
  gaps([
    ["In the bicycle example, the imagined water bottle is standing on the ______.", "doormat", "C", "A bottle of water stands on your doormat", "水瓶所在的位置是门垫。", "is standing on → stands on"],
    ["The list's sequence is supplied by the ______.", "journey", "D", "The order comes from the journey.", "想象中行走的路线决定回忆顺序，文中也称它为 route。", "sequence → order", ["route"]],
    ["Before storing groups of digits on a route, some competitors translate them using a ______.", "code", "E", "learn a code that turns groups of digits into familiar people or objects", "数字先经编码变成人物或物品。", "translate → turns ... into"],
    ["To diagnose the pump fault, someone might need to understand the movement of a ______.", "valve", "F", "how a valve moves when the pressure changes", "故障原因可能涉及阀门如何随压强变化运动。", "movement → how ... moves"],
    ["To picture the material deliberately, a person must give it ______.", "undivided attention", "G", "give the material a moment of undivided attention", "主动构图需要全神贯注。", "picture ... deliberately → invent an image", ["attention"]],
  ]),
], [
  ["on demand", "在需要时"], ["bring back", "唤回记忆"], ["in sequence", "依次"],
  ["comes to mind", "浮现在脑海"], ["undivided attention", "全神贯注"],
]);
