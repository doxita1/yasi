import { tedReading } from "./reading-ted-model.js";
import { headings, truth, selectOne, gaps } from "./reading-model.js";

// Field measurements and distribution of shade: doi:10.1073/pnas.1817561116 and doi:10.1371/journal.pone.0249715.
export const urbanTrees = tedReading("ted-r14-urban-trees", "How Urban Canopies Cool Overheated Cities", {
  speaker: "Stefan Al", talkTitle: "What Happens If You Cut Down All of a City's Trees?", zhTitle: "城市的树荫，落在了哪里？",
  level: "雅思 6.5–7.0", topic: "城市生态与气候", sentenceAudio: true,
  watchUrl: "https://www.ted.com/talks/stefan_al_what_happens_if_you_cut_down_all_of_a_city_s_trees",
}, [
  [
    "Imagine drawing a chalk line around the shadow of a plane tree at the entrance to a market. By the time the fish seller packs up, the line will enclose a different patch of light. The crown has scarcely moved, yet the angle of the sun has changed enough to move the shade from the queue to a row of empty boxes. Someone choosing a planting site from an aerial photograph would see the spread of the branches. What the photograph could easily conceal is the difference between a pleasant place to stand at breakfast and a punishing one at lunch. To find out whom a tree shelters, it helps to take a clock along on the walk.",
    "想象在市场入口，拿粉笔沿着一棵悬铃木的影子描一圈。等鱼贩收摊时，线圈里的光影已经变了。树冠几乎没动，太阳的角度却变了，原本给排队顾客遮阳的树荫，现在落在一排空箱子上。从航拍照片上挑种树的地点，能看出枝叶伸展的范围。照片上很容易看漏的是，早饭时站着挺舒服的地方，到午饭时可能已经晒得受不了。想弄清一棵树能给谁遮阳，最好在实地走访时也记下时刻。",
  ], [
    "Beneath a leafy crown, less direct sunlight reaches a person's skin and the paving underfoot. There is also a quieter exchange taking place overhead. Water drawn from the soil travels up the trunk, evaporates inside the leaves and escapes through tiny pores. Turning liquid water into vapour takes energy, which can help cool a leaf even when nobody is standing under it. The term evapotranspiration brings together this loss of water through plants and evaporation from surfaces such as soil. During a long dry spell a tree may partly close its pores to conserve water. Its shadow can still stretch across the pavement while the amount of water passing from its leaves into the air falls.",
    "茂密的树冠挡住了一部分直射在人们皮肤和脚下路面上的阳光。头顶上还悄悄发生着另一种交换。根从土里吸收的水沿着树干上行，在叶内蒸发，再从细小的气孔逸出。液态水变成水蒸气需要吸收能量，即使树下空无一人，这个过程也能帮助叶片降温。“蒸散”一词合指植物的蒸腾失水和土壤等表面的水分蒸发。长时间干旱时，树木可能部分关闭气孔来保住水分。树影依然可以铺过人行道，从叶片进入空气的水量却会减少。",
  ], [
    "How far beyond a single crown might its neighbours make a difference? In Madison, Wisconsin, researchers carried an air temperature sensor on a bicycle and rode through districts with different amounts of tree cover. On summer days the association between cover and cooling was especially marked when trees covered more than roughly forty per cent of the land within a radius of sixty to ninety metres. That scale is close to a city block. The figure describes a pattern in the areas the cyclists sampled under the conditions of their study. It gives a forester a reason to examine neighbouring streets, though no particular tree can guarantee the same result in a city with different winds, buildings and water supplies.",
    "一棵树周围的树能对多大范围内的气温产生影响？在美国威斯康星州麦迪逊市，研究者把气温传感器装在自行车上，骑车穿过树冠覆盖程度不同的街区。他们发现，在夏日白天，以测点为中心、半径六十到九十米的范围内，如果树冠覆盖率超过约四成，树冠覆盖与降温之间的关联尤其明显。这个范围大致相当于一个街区。这个数字描述的是骑行取样区域在研究条件下呈现的规律。它提醒城市林务人员把相邻街道也纳入考察，但在风况、建筑和供水条件都不同的城市，单靠某一棵树无法保证同样的结果。",
  ], [
    "Who already enjoys this protection? A study of urban communities across the United States compared tree cover on blocks with different incomes. In most of the urban areas studied, lower income blocks had less cover than wealthier ones. Now consider a city that has room for many more trees in its already leafy parks. Planting all its new trees there could raise the citywide average while leaving a bare shopping street exactly as exposed as before. For a resident who crosses that street twice a day to buy food, a gain somewhere else may have little practical value. Reporting a separate figure for each neighbourhood would make that gap in provision much harder to overlook.",
    "谁已经享受到了树荫？一项涵盖美国多个城市社区的研究比较了不同收入街区的树冠覆盖情况。在受调查的大多数城市地区，低收入街区的覆盖率低于较富裕的街区。现在设想一座城市，原本就绿树成荫的公园里还有不少种树的空间。把新树都种到那里，全市的平均覆盖率也许会上升，可一条光秃秃的商业街还是和以前一样暴晒。对于每天两次穿过这条街去买菜的居民，别处多出的树荫可能没多少实际用处。按社区分别公布数据，这种遮荫条件的差距就很难被忽略了。",
  ], [
    "Suppose a council has enough money to plant one row of trees this winter. One proposed site is a strip beside a warehouse where the staff usually enter through a covered yard. The other is a public crossing with a long wait for the lights to change. On the plan both rows would eventually cast the same area of shade. A count of the people waiting at the crossing during the hottest hour would give the council information that the drawing lacks. So would a conversation with the warehouse workers, who may use that strip to reach their bus. Asking about journeys can reveal a use that the name of a building would never suggest.",
    "假设市政部门今年冬天的钱只够种一排树。一个备选地点在仓库旁边，而员工通常从有顶棚的院子进入仓库。另一个在公共过街处，行人要等很久才能等到绿灯。按图纸估算，两排树长大后投下的阴影面积一样大。在最热的那一个小时里数一数有多少人在路口等待，就能补上图纸里缺少的信息。和仓库员工聊聊也有帮助，他们也许要经过那条狭长的空地才能坐上公交车。问一问人们每天怎么走，可能会发现光看建筑名称根本想不到的用途。",
  ], [
    "There is one more visit to make after the planting ceremony. Imagine coming back to the market several summers later with the original drawing in hand. A young tree growing in a generous bed of soil may by then shelter the fish seller's customers. Another planted on the same morning may have died during its first summer, leaving an empty square in the pavement. The planting register would still show two entries. To judge the investment fairly, the council needs to record survival and check where the shade actually falls when people gather. At the market that check might begin with a fresh piece of chalk and the simple courtesy of joining the queue.",
    "植树仪式过后，还有一次值得安排的回访。想象几个夏天后，你拿着当初的图再来到市场。一棵种在宽大树池里的小树也许已经能为买鱼的客人遮阳。同一天早上种下的另一棵树，也可能在第一个夏天就枯死了，只在人行道上留下一小块空地。植树登记册上依然会有两条记录。要公允地评价这笔投入，市政部门需要记录树木是否成活，还要在人群聚集时看看树荫究竟落到哪里。到了市场，不妨拿根新粉笔，老老实实排一次队，从那里开始观察。",
  ],
], [
  headings([
    "How a citywide gain can conceal a local shortage",
    "Revisiting a planting scheme after its trees have had time to grow",
    "Why the time of day matters to people seeking shade",
    "Choosing species by comparing the colours of their leaves",
    "How market traders help pay for young trees",
  ], [
    ["A", 2, "the angle of the sun has changed enough to move the shade from the queue to a row of empty boxes", "粉笔圈和航拍图都定格在某一刻。段落借鱼摊的例子说明，树能替谁挡太阳，要看人站在那里时是几点。", "the time of day 对应 breakfast、lunch 以及末句的 clock。"],
    ["D", 0, "Planting all its new trees there could raise the citywide average while leaving a bare shopping street exactly as exposed as before.", "前半段用收入不同的街区说明树荫分布不均，后半段展示全市平均值如何在商业街毫无改善时照样上升。", "a citywide gain 对应 raise the citywide average，a local shortage 指商业街仍缺少树荫。"],
    ["F", 1, "To judge the investment fairly, the council needs to record survival and check where the shade actually falls when people gather.", "两棵树同日栽下，几年后的命运却可能不同。作者主张回到现场，看树是否活下来、树荫能否覆盖排队的人。", "revisiting 对应 coming back，had time to grow 对应 several summers later。"],
  ]),
  truth([
    ["A tree can still cast shade across the pavement while releasing less water from its leaves.", "TRUE", "B", "Its shadow can still stretch across the pavement while the amount of water passing from its leaves into the air falls.", "原文明说，这两件事可以同时发生。树在旱期部分关闭气孔后失水减少，树冠仍能挡住阳光。", "releasing less water 对应 the amount of water ... falls。"],
    ["The temperature measurements described in the Madison study were readings of the road surface.", "FALSE", "C", "researchers carried an air temperature sensor on a bicycle", "研究记录的是气温。把这一测量对象改成路面温度，与传感器测量空气温度的文字直接矛盾。", "temperature of the road surface 与 air temperature 是两种不同的测量对象。"],
    ["The warehouse staff in the council example use the bus more often in winter than in summer.", "NOT GIVEN", "E", "So would a conversation with the warehouse workers, who may use that strip to reach their bus.", "文中只提出工人有可能沿着这条路去搭公交。冬天指种树的时间，文中没有提供两个季节的乘车频率。", "may use 描述一种可能，more often 需要文中没有给出的季节比较。"],
  ]),
  selectOne([
    ["Why does the writer mention the energy needed to turn water into vapour?", ["To establish how much water actually reaches the roots", "To account for a cooling process within the leaf", "To explain the changing angle of the tree's shadow", "To determine how dark the paving appears to a cyclist"], 1, "B", "Turning liquid water into vapour takes energy, which can help cool a leaf even when nobody is standing under it.", "作者是在解释水发生相变时为何有助于叶片降温。根部得到多少水、树影角度和地面颜色都不是这句话所解释的现象。", "a cooling process within the leaf 对应蒸发吸收能量、帮助叶片降温这一过程。"],
    ["What use does the writer suggest making of the Madison finding?", ["Apply its percentage as a guarantee for every planting site.", "Judge each tree solely by the area directly below its own branches.", "Take account of tree cover on surrounding streets when assessing a site.", "Select planting sites only in cities with the same water supply."], 2, "C", "It gives a forester a reason to examine neighbouring streets, though no particular tree can guarantee the same result in a city with different winds, buildings and water supplies.", "研究提示，考察范围可以扩大到周边街道。四成左右是特定地点和尺度上的观察结果，不能作为每个地点的保证。", "surrounding streets 对应 neighbouring streets，assessing a site 指考察某一地点。"],
    ["What could the council learn by speaking to people employed at the warehouse?", ["Whether they pass the proposed planting site on another part of their journey", "How much the council paid for the covered yard", "Which of the two sites has a longer growing season", "When the traffic lights at the crossing were last replaced"], 0, "E", "So would a conversation with the warehouse workers, who may use that strip to reach their bus.", "工人上班可能从有顶棚的院子进门，去搭公交时却可能要经过备选地。访谈能发现建筑平面图上看不出的行走路线。", "another part of their journey 指从仓库出发去搭车的那一段路。"],
  ]),
  gaps([
    ["The term that covers water loss through plants as well as evaporation from soil is ______.", "evapotranspiration", "B", "The term evapotranspiration brings together this loss of water through plants and evaporation from surfaces such as soil.", "题目要的是同时涵盖植物蒸腾和土壤蒸发的总称，原文明确给出了这一术语。", "covers 对应 brings together，两部分水分损失合称蒸散。"],
    ["In Madison, the researchers transported their sensor on a ______.", "bicycle", "C", "researchers carried an air temperature sensor on a bicycle", "空格需要填安装或运载传感器的交通工具，研究者骑的是自行车。", "transported their sensor 对应 carried an air temperature sensor。"],
    ["To reveal gaps in shade provision, the writer suggests publishing a figure for each ______.", "neighbourhood", "D", "Reporting a separate figure for each neighbourhood would make that gap in provision much harder to overlook.", "全市数字掩盖了社区之间的差异，因此作者提出按社区分别公布数据。题干要填公布数字时的地理单位。", "publishing a figure 对应 reporting a separate figure。", ["neighborhood"]],
    ["Even if one tree dies, the planting ______ will still list both trees from the ceremony.", "register", "F", "The planting register would still show two entries.", "登记册记的是种下去的树，并不会因为一棵后来死亡就少掉一条种植记录。", "list both trees 对应 show two entries，planting 后接登记册的名称。"],
  ], 1),
], [
  ["the angle of the sun", "太阳照射的角度"], ["to conserve water", "为了减少水分损失"],
  ["within a radius of", "在半径为……的范围内"], ["gap in provision", "供给上的缺口"],
  ["a long wait for the lights to change", "要等很久交通信号灯才会变"], ["where the shade actually falls", "树荫实际落到的地方"],
]);
