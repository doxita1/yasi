const facts = ["TRUE", "FALSE", "NOT GIVEN"];
const claims = ["YES", "NO", "NOT GIVEN"];
const paragraphs = ["A", "B", "C", "D", "E", "F", "G"];
const headings = [
  "i. A record produced for a different purpose",
  "ii. The expense of replacing an old building",
  "iii. A second source that shares the first source's weakness",
  "iv. A test using an event with a known date",
  "v. The transfer of ownership to individual families",
  "vi. Presenting a range instead of a single result",
];

export default [
  {
    title: "Designing a crate for the second journey",
    text: `A. On the outward trip from Alder Farm, a crate has one obvious job. It must deliver pears in much the same state as they left the packing shed. On the return trip the pears are gone, but the empty crate still occupies space on a lorry. A group of designers was asked to develop a crate that could be folded flat. The farm already had a perfectly serviceable wooden box, which the designers kept as a standard for comparison. Their task was to improve the return journey without losing the protection the familiar box provided on the outward one.

B. Their first attempt was encouraging in the workshop. With the lid closed, it supported a stack of loaded crates overnight. Yet when a driver took the same design over an ordinary delivery route, the pears near one corner arrived with brown marks. A lid pressing down on fruit would have left marks across the top layer. Instead, the damaged pears lay in a narrow strip from top to bottom. Looking at that strip, the designers stopped asking how much weight the lid could carry and began to ask whether a side wall was moving on bends.

C. To see movement inside a closed crate, a technician placed narrow strips of patterned paper between the fruit and each wall. The ink on this paper rubbed away where fruit slid against it. A sheet next to the folding wall lost a long band of ink, although the outside of the crate showed no dent. This method did not reveal the force of any single blow. Several gentle movements over the same patch could make a mark like the one produced by a more violent movement. What the strips offered was a cheap way to locate a problem before choosing a more elaborate test.

D. For the next journey the designers stiffened that wall by adding a removable brace. They wanted to discover the effect of the brace itself. They therefore loaded both the braced and the unbraced crates with fruit from the same picking and placed them on the same vehicle. Halfway to the market the driver stopped to exchange their positions. This arrangement reduced the chance that the apparent advantage of one design simply reflected a smoother ride near the front axle. The designers repeated the journey with fresh fruit. They did not reuse the first load, since marks from an earlier journey could appear after a delay.

E. With the brace fitted, fewer pears developed marks. However, a difficulty emerged at the market. To fold the emptied crate, a worker had to remove the brace and put it somewhere. The return driver brought back every crate but only three quarters of the braces. Replacing a missing piece cost less than paying someone to look for it. A worker suggested attaching the brace with a short cord. In a further trial the cord kept it with the crate, but sometimes fell into the joint where the wall folded. The designers eventually used a hinge that held the brace against the inside of the wall when the crate was empty.

F. A separate question concerned the claimed saving on the return journey. The purchasing manager had compared a single folded crate with a single open one. An actual stack includes gaps between folded units, and a driver needs room to pass a strap around it. The team loaded a marked space on the lorry with as many empty crates as could be secured there in everyday use. They included the time needed to unfold them at the farm as well as the time spent folding them at the market. A neat pile that delayed the next morning's packing would have shifted work from one end of the route to the other.

G. The farm agreed to use the new crates on a single route for a season. A wider order would depend on what happened when hinges had been opened hundreds of times and when busy drivers had more than one kind of crate to collect. A few older boxes stayed in service on that route. They gave the farm a continuing comparison if an unusually wet harvest altered the condition of fruit in every container. For the designers, keeping the old box in the trial was as important as sending the new one out of the workshop.`,
    questions: [
      {
        prompt: "The farm's wooden box provided a benchmark for the new design.",
        choices: facts,
        answer: "TRUE",
        explanation: "A 段把原有木箱作为 standard for comparison，用它衡量新箱对水果的保护效果。",
      },
      {
        prompt: "The marks on the first delivery were spread across the uppermost layer of pears.",
        choices: facts,
        answer: "FALSE",
        explanation: "B 段的顶层损伤是假设。实际痕迹在角落呈纵向窄条分布。",
      },
      {
        prompt: "The driver on the first delivery had previously helped to design crates.",
        choices: facts,
        answer: "NOT GIVEN",
        explanation: "B 段介绍了司机行驶的路线，没有交代他是否参与过货箱设计。",
      },
      {
        prompt: "Two different patterns of impact could produce a similar mark on a test strip.",
        choices: facts,
        answer: "TRUE",
        explanation: "C 段说明多次轻微摩擦与一次剧烈运动可能留下相似的痕迹。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph C. Sliding fruit removed some of the ____ from the paper.",
        answer: "ink",
        explanation: "C 段说水果摩擦时纸上的 ink 会脱落，露出水果移动过的位置。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph D. To strengthen the folding wall temporarily, the team fitted a removable ____.",
        answer: "brace",
        explanation: "D 段用 removable brace 指可以拆下的加固支撑件。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph D. On the journey, the two types of crate exchanged ____.",
        answer: "positions",
        explanation: "D 段中途交换两种箱子的位置，减少车辆不同部位颠簸程度的干扰。",
      },
      {
        prompt: "Why did the team avoid using the first load of fruit on the repeat journey?",
        choices: [
          "Earlier damage might only become visible later.",
          "Both designs had to be tested on different varieties.",
          "The driver was taking the fruit to a different market.",
        ],
        answer: "Earlier damage might only become visible later.",
        explanation: "D 段末句解释，前一次运输造成的痕迹可能延迟出现，混淆第二次试验的结果。",
      },
      {
        prompt: "What made the loss of loose braces particularly costly?",
        choices: [
          "The price of a replacement",
          "The time spent searching",
          "The storage fee at the market",
        ],
        answer: "The time spent searching",
        explanation: "E 段对比了便宜的零件与昂贵的寻找成本，后者才是突出的问题。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph E. The cord could obstruct the ____ as a crate was folded.",
        answer: "joint",
        explanation: "E 段说绳子有时落入折叠侧壁的连接处 joint。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph F. A driver needs room for a ____ to secure a stack.",
        answer: "strap",
        explanation: "F 段说驾驶员需要留出绕过箱堆、系紧绑带的空间。",
      },
      {
        prompt: "What possible disadvantage did the team investigate by timing work at the farm?",
        choices: [
          "The fruit might ripen during the return trip.",
          "A saving at the market might create extra work later.",
          "The wooden crates might become more expensive.",
        ],
        answer: "A saving at the market might create extra work later.",
        explanation: "F 段把市场折箱和农场开箱一起计时，检验是否只是把工作推迟到第二天。",
      },
      {
        prompt: "Why did some wooden boxes remain on the trial route?",
        choices: [
          "To carry spare parts for the folding crates",
          "To train drivers who had never carried pears",
          "To distinguish seasonal effects from effects of design",
        ],
        answer: "To distinguish seasonal effects from effects of design",
        explanation: "G 段以雨季为例。旧箱与新箱中的水果都受天气影响，继续对照有助于判断设计的作用。",
      },
    ],
  },
  {
    title: "Counting the firings of a village oven",
    text: `A. In the hill settlement of Merrow End stands a stone building with a broad chimney and a door barely wide enough for a person. Its present owners knew that it had once housed a communal bread oven. They had inherited a story that the oven had been fired every evening until small iron stoves appeared in individual kitchens. When the building was opened to visitors, an apparently simple question arose. Did anyone actually know how often the oven had been lit? A local history group set aside accounts about favourite recipes and began by looking for things people had written at the time.

B. Its first discovery was a slim ledger kept by the person who bought fuel for the oven. Beside each date stood a number of bundles and, sometimes, the name of a supplier. It was tempting to count the dates and call them baking days. The wording on the cover, however, referred to payment. A date recorded when a supplier received money, a matter of some importance if another supplier later asked for the same sum. Someone who handed over wood on Monday might quite happily collect the money on Friday. Several deliveries could appear together under the later date. Nobody had needed the ledger to answer a visitor's question two centuries in the future.

C. A second book in a nearby house seemed to settle the matter. It listed sums collected from households towards the oven's running costs, and many dates matched the dates in the fuel ledger exactly. A member of the group noticed that the household book also contained the same curious correction. Both books had first put a Friday down as a Thursday. The collectors had evidently consulted the fuel ledger when making up their accounts. Agreement between two records is impressive only when the second could reasonably have disagreed with the first. Here a match told the group something about the movement of figures between households, but very little about the movement of loaves.

D. An apprentice's letters offered a different sort of evidence. On three occasions he mentioned taking dough to the oven before work and collecting a loaf on his way home. He described his aunt's wedding and said he had taken dough to the oven the following morning. The date of the wedding was entered in a family register, so the researchers could work out the date of that particular baking day even though the apprentice had given only the day of the week. There was no fuel payment on that date. A single checked example was enough to overturn the equation of payment days with all baking days. It could not tell them how many other firings the ledger had missed.

E. The apprentice generally wrote to his sister when something interrupted his routine. Once he described carrying dough through a late snowfall because he had slipped and torn his coat. A week of uneventful visits to the oven would have given him fewer reasons to write. Dividing the number of letters mentioning bread by the total number of letters would therefore give a misleading impression of ordinary weeks. His descriptions could still answer specific questions. In each account he carried dough from home, supporting the idea that at least some villagers prepared their own mixture and paid for the use of heat.

F. Finally the group considered a collection of small wooden tokens discovered in a cupboard. Each carried a family mark on one side. One suggestion was that a token identified a loaf in the oven. Another was that it entitled its holder to one turn at the oven. The tokens bore no dates. Counting them, even if all of the surviving examples belonged to the same period, would give a number of objects rather than a number of uses. For either proposed function the same token could serve on many different days. The group photographed both sides and left the question of function open.

G. For the winter covered by the letters, the exhibition now gives a lower and an upper estimate for the number of firings. The keeper's rule on the back cover of the ledger called for a fresh firing each baking day. The lower figure counts distinct days on which someone explicitly described baking. The upper figure assumes that the bundles paid for that winter supplied all the fuel used in that period. It allows for the entire stock to be burned, using the smallest plausible quantity per firing. Beside each figure visitors can read the condition on which it depends. The space between the figures is quite large. A newly discovered letter might raise the lower estimate, while evidence that some wood was stored for spring might bring the upper estimate down. The display leaves room for either development.`,
    questions: [
      {
        prompt: "Choose the best heading for paragraph B.",
        choices: headings,
        answer: headings[0],
        explanation: "B 段揭示账本原本用来记录付款，以它统计烘焙日会错认日期的含义。",
      },
      {
        prompt: "Choose the best heading for paragraph C.",
        choices: headings,
        answer: headings[2],
        explanation: "C 段通过两本账重复的涂改，说明第二种资料沿用了第一种资料的信息。",
      },
      {
        prompt: "Choose the best heading for paragraph D.",
        choices: headings,
        answer: headings[3],
        explanation: "D 段用有确切日期的婚礼定位一次烤面包事件，再拿账本核验。",
      },
      {
        prompt: "Choose the best heading for paragraph G.",
        choices: headings,
        answer: headings[5],
        explanation: "G 段解释展览为什么展示上限和下限，以及两者各自的假设。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph B. The ledger occasionally identified the ____ who provided the bundles.",
        answer: "supplier",
        explanation: "B 段说账本有时写下 a supplier 的名字。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph C. A date that fell on a Friday was originally entered as a ____ in two books.",
        answer: "Thursday",
        explanation: "C 段的共同笔误是把 Friday 写成 Thursday，这正是两账可能同源的线索。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph D. A family ____ supplied the researchers with the date of a wedding.",
        answer: "register",
        explanation: "D 段使用 a family register，提供婚礼日期的是家庭登记册。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph E. A fall was memorable because it damaged the apprentice's ____.",
        answer: "coat",
        explanation: "E 段提到他滑倒后 torn his coat，因此这趟送面团的经历才被写进信。",
      },
      {
        prompt: "Does this agree with the writer's view? Identical entries are stronger evidence of an event if the records were produced independently.",
        choices: claims,
        answer: "YES",
        explanation: "C 段认为两个记录本可以得出不同结果时，它们的一致才有说服力。",
      },
      {
        prompt: "Does this agree with the writer's view? The proportion of letters mentioning loaves is a reliable guide to a typical week's baking.",
        choices: claims,
        answer: "NO",
        explanation: "E 段指出学徒倾向报告意外事件，按信件比例估算日常频率会失真。",
      },
      {
        prompt: "Does this agree with the writer's view? The household accounts were easier for modern readers to interpret than the apprentice's letters.",
        choices: claims,
        answer: "NOT GIVEN",
        explanation: "C、D 段比较了这些资料在查证生火日期时的价值，未比较它们的解读难度。",
      },
      {
        prompt: "Which feature prevents the number of tokens from indicating the number of oven visits?",
        choices: [
          "They all carry two different family marks.",
          "One token could have been used repeatedly.",
          "The marks can be read only from photographs.",
        ],
        answer: "One token could have been used repeatedly.",
        explanation: "F 段的两种用途都允许一枚筹码在多日重复使用，数量和使用次数不能等同。",
      },
      {
        prompt: "Which finding would most directly reduce the upper estimate described in paragraph G?",
        choices: [
          "A larger photograph of the cupboard",
          "A second mention of a known baking day",
          "A record of fuel kept for the following season",
        ],
        answer: "A record of fuel kept for the following season",
        explanation: "G 段上限假定冬季购买的燃料全部在当季用完。证实有木柴留到春季，会缩小可供烘炉的燃料量。",
      },
    ],
  },
  {
    title: "Who should give the first estimate?",
    text: `A. At Linton Exchange, a training centre for shop managers, there is a familiar exercise. Participants predict how many copies of a new magazine will sell in a week. The magazine and the shop are real, although the exercise takes place after the week in question. Nobody in the room has seen the sales total. A facilitator writes the first volunteer's estimate on a board and then asks the rest of the group for theirs. The figures often draw together. Is that convergence a sign that the managers have shared useful knowledge, or merely that they have heard the same number?

B. A trainer named Ellis proposed a change. Before anyone spoke, each person would put an initial estimate in a sealed envelope. The usual discussion would follow, after which everyone would record a final estimate. Ellis was interested in changes of mind that would otherwise leave no trace. In the ordinary session a manager who privately expected twenty sales but said thirty after hearing a colleague would appear in the record simply as a supporter of thirty. The envelope made the earlier view available for comparison without obliging anyone to defend it in public. Participants could still change their minds after discussion.

C. In a first trial, each group received the same description of the shop and its customers. By agreement with the trainer, the first speaker read out a number drawn from a box. The speaker made clear that this was a suggested starting figure and offered no grounds for it. Groups heard either a relatively high suggestion or a relatively low one. Private opening estimates were similar across the two sets of groups. After discussion the groups that heard the high number generally ended higher. The number drawn from the box contained no information about the shop. It had nevertheless helped to shape where discussion ended.

D. It is easy to take this result as an argument for collecting everyone's private estimate and ending the meeting there. That would have been a sensible response to the box, but the box was an unusual colleague. In a second trial managers received different pieces of background information. One knew that the shop would open late on a particular day. Another had the circulation figures for an earlier magazine aimed at much the same readers. No individual held all the clues. In several groups the final estimates were closer to actual sales than the middle estimate in the opening envelopes. The improvement occurred especially when participants explained which clue had led them to change their figures.

E. The trainers did not assume that every conversation about clues was equally valuable. In one session several participants mentioned a favourable review of the magazine. It sounded as if three independent critics had approved of it. In fact, the participants' information sheets all referred to the same review, which had been printed once and then quoted elsewhere. Counting the three mentions separately would give that one judgement undue influence. A trainer asked the group to write the source of each clue beside it on the board. The number of contributions stayed the same, but the group could now see which ones depended on one another.

F. There was an additional difficulty in judging how well the exercise worked. A manager who guessed the sales total exactly on one occasion might have done so by accident. The trainers therefore used a sequence of magazines and compared the size of each error, whether the prediction was too high or too low. Adding signed errors would let a large overestimate cancel a large underestimate. That would make somebody who had twice missed badly appear to have missed by nothing at all. They also kept a separate record for weeks in which delivery problems had left the shop without copies. During a shortage, the till recorded only those customers who found something to buy.

G. Linton now asks for a silent estimate, a discussion of the sources behind it, and a second silent estimate. No one needs to negotiate an agreed figure. When two final predictions differ sharply, the trainer asks what future observation would help distinguish the assumptions behind them. In one case the answer was a count of visitors during the late opening hours. This was a more profitable ending than inviting one side to yield a few sales to the other. A meeting can improve a forecast, the trainers concluded, when it changes the evidence that people can use. The fact that participants leave the room sounding more like each other is an inadequate measure of that improvement.`,
    questions: [
      {
        prompt: "Which paragraph describes a change of opinion that a spoken answer alone would conceal?",
        choices: paragraphs,
        answer: "B",
        explanation: "B 段用心里预期二十、口头改说三十的例子，说明只记录发言会漏掉原先的判断。",
      },
      {
        prompt: "Which paragraph identifies an occasion when three apparent endorsements came from one original judgement?",
        choices: paragraphs,
        answer: "E",
        explanation: "E 段追溯三份信息的来源，发现它们都引用了同一篇评论。",
      },
      {
        prompt: "Which paragraph gives a reason for recording an interruption in supply?",
        choices: paragraphs,
        answer: "F",
        explanation: "F 段把断货的周单独记录，因为实际销量只能反映有货时完成的交易。",
      },
      {
        prompt: "Which paragraph describes asking for new observations when managers continue to disagree?",
        choices: paragraphs,
        answer: "G",
        explanation: "G 段让小组提出能检验分歧的数据，并举夜间客流统计为例。",
      },
      {
        prompt: "When do managers take part in the magazine exercise?",
        choices: [
          "Before the magazine reaches the shop",
          "After the sales period has ended",
          "As the shop releases its figures publicly",
        ],
        answer: "After the sales period has ended",
        explanation: "A 段说练习发生在销售周之后，但学员尚不知道真实销量。",
      },
      {
        prompt: "What was the purpose of the number drawn from a box in the first trial?",
        choices: [
          "To show the range of last week's sales",
          "To reward the most experienced manager",
          "To vary a starting point unrelated to sales evidence",
        ],
        answer: "To vary a starting point unrelated to sales evidence",
        explanation: "C 段中随机的起点分高低两类，数字与店铺本身无关，用于观察起点的影响。",
      },
      {
        prompt: "How did information in the second trial differ from that in the first?",
        choices: [
          "Participants had access to different clues.",
          "The trainer revealed actual sales in advance.",
          "A single participant received the entire set of clues.",
        ],
        answer: "Participants had access to different clues.",
        explanation: "D 段向不同人分发不同资料，无人掌握全部信息，讨论才可能带来新增证据。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph B. The initial figure was enclosed in a sealed ____.",
        answer: "envelope",
        explanation: "B 段把初次估计放进 a sealed envelope，便于与讨论后的数字对照。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph E. Participants recorded the ____ of each clue on the board.",
        answer: "source",
        explanation: "E 段通过标注 source 发现多条线索之间的依赖关系。",
      },
      {
        prompt: "Complete with ONE WORD from paragraph F. Instead of adding signed errors, the trainers compared the ____ of individual errors.",
        answer: "size",
        explanation: "F 段按每次误差的 size 比较，使高估和低估无法彼此抵消。",
      },
      {
        prompt: "Does this agree with the writer's view? Private estimates by themselves will always be more accurate than estimates made after discussion.",
        choices: claims,
        answer: "NO",
        explanation: "D 段说明信息分散时，数个小组讨论后的估计反而更准确。",
      },
      {
        prompt: "Does this agree with the writer's view? Managers with publishing experience benefit more from discussing the clues than other managers do.",
        choices: claims,
        answer: "NOT GIVEN",
        explanation: "D 段讨论提供理由和交流线索的价值，没有按经理的从业背景比较收益。",
      },
      {
        prompt: "Does this agree with the writer's view? Opposite errors of the same size may give a misleading impression when added together.",
        choices: claims,
        answer: "YES",
        explanation: "F 段解释两个方向相反的错误相加可能为零，掩盖两次预测偏差。",
      },
      {
        prompt: "Does this agree with the writer's view? A narrower spread of final predictions is sufficient proof of a productive meeting.",
        choices: claims,
        answer: "NO",
        explanation: "G 段的结论是看证据有没有改善。意见趋同本身不足以证明预测质量提高。",
      },
    ],
  },
];
