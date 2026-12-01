import { tedReading } from "./reading-ted-model.js";
import { locate, views, selectOne, gaps } from "./reading-model.js";

export const bioluminescence = tedReading("ted-r12-bioluminescence", "Who Is Watching the Light?", {
  speaker: "Edith Widder", talkTitle: "The Weird, Wonderful World of Bioluminescence", zhTitle: "深海生物发光的密码",
  level: "雅思 7.0–7.5", topic: "海洋与生态",
  watchUrl: "https://www.ted.com/talks/edith_widder_the_weird_wonderful_world_of_bioluminescence",
}, [
  [
    "The next time a ferry leaves a glowing wake, there are two lights worth looking for. One is the reflection of a lamp on the stern, broken into pieces by the waves. The other may be a trail of blue sparks produced by tiny organisms disturbed as the boat passes. Turn off the lamp and the reflection disappears. The organisms have their own source of light, a chemical reaction that takes place within living cells. In her TED talk, marine scientist Edith Widder takes her audience beneath the surface, where a patch of light can give away the position of a meal or help a meal get away.",
    "下次渡船驶过，在船后留下一片亮光，可以留意其中两种不同的光。一种是船尾灯的倒影，被波浪打成碎片。另一种可能是细小生物受到船只经过的扰动后，亮起的一串蓝色光点。关掉灯，倒影就会消失。这些生物却有自己的光源，光来自活细胞里的化学反应。海洋科学家伊迪丝·威德在 TED 演讲中带听众潜到水面下。在那里，一片亮光有时会暴露猎物的位置，有时却能帮猎物脱身。",
  ], [
    "Consider one way to disappear by lighting up. In the ocean's twilight zone, a fish looking upwards can pick out the dark outline of an animal against the faint daylight above it. Some squid have light organs on their undersides. By matching the brightness of the water overhead, a squid can reduce the contrast along its own outline. A body examined from the side in a glass tank might appear beautifully decorated. Seen from the direction that matters to a hungry fish, the same row of lights may help the body vanish. This form of camouflage depends on there being a background glow to match.",
    "先想一种靠点亮自己来隐身的办法。在海洋的微光层，鱼向上看时，能借着头顶微弱的天光，辨出上方动物的黑色轮廓。有些鱿鱼腹面长有发光器官。只要亮度和上方海水相近，身体轮廓与背景的明暗差异就会缩小。从玻璃缸侧面看，那一排灯像是精美的装饰。换到饥饿的鱼向上看的角度，恰是这排灯让鱿鱼的身形隐去了。这种伪装有个条件：周围得有可以与之匹配的背景光。",
  ], [
    "Light can also separate a predator's target from the body it intended to seize. Certain deep-sea shrimp release luminous fluid into the surrounding water. Imagine an approaching fish that turns towards the sudden bright cloud. By the time it discovers that there is nothing solid to bite, the shrimp may have moved beyond its reach. This defence presents a curious problem for a camera operator. Following the brightest part of the scene will produce a handsome record of the fluid spreading through the water. The success of the escape, however, depends on what happens in a darker patch just outside that bright cloud.",
    "光还可以让捕食者盯上的目标与原本要抓的身体分离。有些深海虾会向周围海水中释放发光液体。设想一条正游近的鱼猛然转向突然亮起的光团，等它发现根本咬不到实体，虾或许早已游出了它够得着的范围。这种防御方式给拍摄者出了道有意思的难题。跟拍最亮的部位，可以拍到一段很漂亮的液体扩散影像。虾究竟逃脱没有，却取决于亮云旁边一块较暗的水域里发生了什么。",
  ], [
    "Another defence may draw a further animal into the encounter. A jellyfish under attack can produce a travelling ring of light, visible well beyond the reach of its attacker. One explanation, sometimes called the burglar alarm hypothesis, is that the display attracts a larger predator capable of seizing the attacker. The jellyfish could benefit even if this third animal never catches anything. An attacker that breaks off its meal to avoid being eaten has already given its prey a chance. For this explanation to work, somebody else in the neighbourhood must be able to see the signal and respond on a useful timescale.",
    "另一种防御方式可能把第三只动物引入现场。水母遭到攻击时，体表可以出现一圈流动的光，在远超攻击者所及的距离上仍能被看见。一种解释称为“防盗警报假说”：这圈光会引来体型更大、足以捕捉攻击者的捕食者。即便第三只动物最终什么也没抓到，水母也可能获益。只要攻击者为免自己被吃而中断进食，猎物就有了逃脱的机会。这个解释成立的前提是，附近得有别的动物看得见信号，也来得及作出反应。",
  ], [
    "Widder describes an electronic jellyfish that allows investigators to imitate an animal's display at depth. A ring of lights can repeat a pattern on demand, whereas a living jellyfish is unlikely to perform for a camera on schedule. The difference opens an experimental possibility. Suppose a team records visits to an instrument during a moving display and during another display of equal brightness with the lights in a different order. If animals approach more often during the first, the sequence itself deserves attention. Simply comparing an active device with a dark one would leave open the possibility that any light of that brightness attracts visitors.",
    "威德介绍了一种电子水母，研究者可以用它在深处模仿动物发光的样式。一圈灯可按需重复指定图案，活水母却很难按拍摄日程“演出”。这一差别提供了一种实验思路。设想一组研究者记录动物接近仪器的次数，一种情况下播放流动的图案，另一种情况下保持相同亮度，只改变亮灯的顺序。如果第一种情形下更常有动物靠近，先后顺序本身就值得研究。若只比较开灯和全黑两种情形，便排除不了另一种可能：只要够亮，什么光都能吸引访客。",
  ], [
    "A camera lowered from a ship introduces difficulties of its own. White lamps can make a passing animal easy to identify, yet a creature that avoids those lamps may leave before the recording starts. Reviewing a hundred clear pictures would reveal little about the animals missing from all of them. A sensitive camera operating in dimmer conditions offers a different sample of behaviour. There is a price for that improvement. An outline that slips past at the edge of the frame may be impossible to identify. The observer must decide whether the question requires a name for every visitor or a more faithful record of visits.",
    "从船上放下去的摄像机也会带来困难。白光灯能让经过的动物容易辨认，但避光的生物可能在录像开始前就走了。即使逐一查看一百张清晰照片，也很难了解那些一张照片都没留下的动物。用灵敏的摄像机在较暗处拍摄，能得到另一批行为样本，这也有代价。从画面边缘掠过的轮廓，也许根本无法辨认。观察者得根据问题来取舍，是必须叫得出每位访客的名字，还是更需要一份如实反映来访情况的记录？",
  ], [
    "It is tempting to give each flash a translation, as if a dictionary of deep water were waiting to be compiled. The same pulse, however, can reach an intended partner, a scientist in a research vehicle and a predator hiding below, with different consequences for each. A better entry in that dictionary would include a drawing showing where each observer was when the light appeared. It would also record what changed in the seconds afterwards. Did a fish turn, did an outline fade, or did an animal abandon its meal? Such questions take the viewer beyond the colours on a screen to the lives being lived around them.",
    "每一个闪光都让人想给它配上译文，仿佛深海里有一本等着编成的词典。然而同一束脉冲光可能落入求偶对象的眼中，被科研潜航器里的科学家捕捉到，也可能被下方潜伏的捕食者看见，对三者的后果各不相同。更好的词条应该配幅图，把亮光出现时每位观察者所在的位置都标出来，还应记下此后几秒发生的变化。鱼有没有转向？轮廓有没有淡去？是否有动物放弃了眼前的食物？这样追问，目光才能从屏幕的色彩移到光亮四周正在进行的生活。",
  ],
], [
  locate([
    ["A reason that adding a source of light can make an animal less conspicuous from a particular angle", "B", "By matching the brightness of the water overhead, a squid can reduce the contrast along its own outline.", "俯仰视角决定效果。从鱿鱼下方往上看，腹部发光后更接近上方水体的亮度，因此轮廓变得不明显。", "less conspicuous 对应 reduce the contrast，particular angle 指从下往上看。"],
    ["An example of two separate origins for light visible in the same stretch of water", "A", "One is the reflection of a lamp on the stern, broken into pieces by the waves. The other may be a trail of blue sparks produced by tiny organisms", "船尾同一片水域里既有灯的反光，也可能有微小生物发出的蓝光。光源不同，外观看来却都在船后。", "two separate origins 指 reflection of a lamp 和 sparks produced by tiny organisms。"],
    ["A situation in which keeping a bright object in the camera's view could hide the outcome of an encounter", "C", "The success of the escape, however, depends on what happens in a darker patch just outside that bright cloud.", "对准最亮的液体虽能拍到扩散过程，却可能漏掉在暗处游走的虾，所以很难判断防御是否奏效。", "outcome of an encounter 指能否逃走，keeping a bright object in view 指追拍光团。"],
    ["A reason why increasing the number of well-lit photographs might fail to improve the record", "F", "Reviewing a hundred clear pictures would reveal little about the animals missing from all of them.", "避开白灯的动物始终不会入镜。增加同类照片的数量并不能补回这一类被系统遗漏的观察对象。", "increasing the number 对应 a hundred，fail to improve 指仍缺失避光动物。"],
  ]),
  views([
    ["The possible advantage to the jellyfish depends on its attacker actually being caught.", "NO", "D", "The jellyfish could benefit even if this third animal never catches anything.", "作者给出更宽松的条件：攻击者为自保而放弃进食，水母就可能得救，第三者无须真的捕到它。", "depends on ... actually being caught 与 even if ... never catches anything 相反。"],
    ["Keeping brightness constant would help investigators test the significance of the order of the lights.", "YES", "E", "another display of equal brightness with the lights in a different order. If animals approach more often during the first, the sequence itself deserves attention.", "保持亮度相同而改变亮灯顺序，能减少亮度这个变量对比较的干扰，从而考察顺序的作用。", "keeping brightness constant 对应 equal brightness，order 对应 sequence。"],
    ["The writer considers the cost of sensitive cameras the main obstacle to using them on ships.", "NOT GIVEN", "F", "An outline that slips past at the edge of the frame may be impossible to identify.", "文中说到的代价是降低照明后难以辨认种类，作者没有比较购买费用与其他使用障碍。", "此处的 price 指识别能力上的代价，不能把它当成相机价格的证据。"],
  ]),
  selectOne([
    ["What advantage does the electronic jellyfish offer to those planning a series of recordings?", ["It can identify the animals that visit the site after dark.", "It gives the team control over when a pattern is repeated.", "It matches its own brightness to the water overhead.", "It can move towards animals that escape a camera's view."], 1, "E", "A ring of lights can repeat a pattern on demand, whereas a living jellyfish is unlikely to perform for a camera on schedule.", "可以按拍摄计划重复同一种发光模式，是电子水母相对活体的重要优势。其余选项混入了辨认、伪装或追踪等其他功能。", "control over when 对应 on demand 和 on schedule，指实验者能安排重复展示的时机。"],
    ["What would a drawing add to the writer's imagined dictionary?", ["A measure of how far each colour travels", "A guide to recognising a species from a flash", "A way to identify who produced the strongest light", "A record of the relative positions of the witnesses"], 3, "G", "a drawing showing where each observer was when the light appeared", "图的作用是交代各观察者在光亮出现时所处的位置，帮助理解同一闪光为何会产生不同后果。", "relative positions 对应 where each observer was，witnesses 在这里指可能的观察者。"],
  ]),
  gaps([
    ["A fish looking upwards may first recognise its prey by its ______ against the daylight.", "dark outline", "B", "pick out the dark outline of an animal against the faint daylight above it", "鱼首先看到的是猎物遮挡微光形成的暗色轮廓。填入与 against the daylight 相搭配的外形特征。", "recognise 对应 pick out，against the daylight 指以头顶天光作背景。", ["outline"]],
    ["After a shrimp has released its ______, a predator may turn towards the cloud that appears.", "luminous fluid", "C", "Certain deep-sea shrimp release luminous fluid into the surrounding water.", "能留在水中发光并引开捕食者的物质是虾释放的发光液体。", "released its 对应 release，the cloud 指这种液体在水中形成的光团。", ["fluid"]],
    ["An attacked jellyfish may produce a moving ______ visible from a distance.", "ring of light", "D", "a travelling ring of light, visible well beyond the reach of its attacker", "此处描述警报光的形态。题干已把 travelling 换成 moving，空格填剩下的名词短语。", "moving 对应 travelling，from a distance 对应 well beyond the reach of its attacker。", ["ring"]],
    ["In dim conditions, a shape passing near the edge of the ______ can be hard to identify.", "frame", "F", "An outline that slips past at the edge of the frame may be impossible to identify.", "昏暗条件下，贴着画面边缘一闪而过的轮廓很难辨认。题干要求填说明图像范围的名词。", "a shape 对应 an outline，hard to identify 对应 impossible to identify。"],
  ], 3),
], [
  ["give away the position", "暴露所在的位置"], ["reduce the contrast", "减小明暗反差"],
  ["beyond its reach", "超出它够得着的范围"], ["breaks off its meal", "中断进食"],
  ["on demand", "需要时即可"], ["a more faithful record", "一份更如实的记录"],
]);
