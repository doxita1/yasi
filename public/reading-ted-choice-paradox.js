import { tedReading } from "./reading-ted-model.js";
import { headings, truth, gaps } from "./reading-model.js";

export const choiceParadox = tedReading("ted-r7-choice-paradox", "A Ticket for the Train Home", {
  speaker: "Barry Schwartz", talkTitle: "The Paradox of Choice", zhTitle: "选择的悖论",
  level: "CET-4 友好 / 雅思 6.5", topic: "心理与决策",
  watchUrl: "https://www.ted.com/talks/barry_schwartz_the_paradox_of_choice",
}, [
  [
    "A woman has twenty minutes to buy a train ticket. On the screen, six trains leave at the same time. She looks again and discovers that all six pictures show the same train. What differs is the ticket. One lets her change the date, another includes a meal and a third gives her points towards a future journey. She knows when she wants to travel. She has brought a sandwich. Yet she is still reading the small print when a member of staff comes over. In the time she has spent studying the menu, the train has got no closer to her destination.",
    "一位女士有二十分钟买火车票。屏幕上有六趟车同时出发。她仔细一看，才发现六张图上是同一趟车，不同的是车票。有一种允许改期，有一种包餐，还有一种能攒积分，下次乘车时用。她早就定好了出行时间，连三明治都带来了。可当工作人员走过来时，她还在看那些小字条款。这么长时间花在研究菜单上，她离目的地却一步也没近。",
  ], [
    "In his TED talk, psychologist Barry Schwartz describes buying jeans that fitted him better than any he had owned before. The shopping trip nevertheless left him disappointed. With so many styles available, he had come to expect a perfect fit. His account suggests a puzzle for anyone who designs a shop or a public service. Adding an option can help someone with a particular need. It can also raise the standard against which everyone judges the result. The trousers in the bag may be better than the old pair while the buyer on the bus home feels less pleased with the purchase.",
    "心理学家巴里·施瓦茨在 TED 演讲中说，他买到过一条比以前任何一条都合身的牛仔裤，买完却很失望。可选的款式太多，他开始期待有一条裤子能合身到无可挑剔。这让设计商店或公共服务的人遇到了一个难题。多加一个选项，确实能照顾有特殊需要的人，也可能抬高所有人评价结果时用的标准。袋子里的裤子明明比旧裤子好，坐在回家公交车上的顾客对这笔买卖反而更不满意。",
  ], [
    "The trouble can begin well before the purchase. Imagine that each train ticket has just two features, price and the right to make a change. A traveller whose meeting might move to Friday knows why the second feature matters. A first-time passenger sees a list of fees and wonders which one would apply. To compare two prices, she must now picture several versions of her week. She might close the screen and decide to book later. The railway would record no sale. Looking only at the tickets people actually bought would hide the passengers who gave up along the way.",
    "麻烦很可能在付款前就开始了。设想每种车票只有两个要比较的条件：票价和能否改签。会议可能改到周五的旅客知道第二个条件为什么要紧。第一次坐车的人看到一串费用，却弄不清哪一项适用于自己。为了比较两个价格，她得先设想这一周可能发生的几种情况。她也许会关掉页面，打算以后再订，铁路公司这次就记不到任何销售额。只看卖出去的车票，那些半途放弃的乘客便从视野里消失了。",
  ], [
    "After a decision, the alternatives have another use. Suppose our passenger buys the cheap ticket. Her sister later invites her to stay one extra night. At once the flexible ticket looks attractive, although at the time of booking there was no invitation. She compares a real ticket, with all its limits, with one attractive feature of a ticket she left behind. It takes an effort to remember that the second ticket also cost more. Regret can therefore grow even when the original choice made sense. An imagined journey sends no bill to remind her of its price.",
    "决定做完，没选的那些车票又有了另一种用处。假设这位乘客买的是便宜票。后来姐姐邀她多住一晚，能改签的票一下子显得格外有吸引力，虽然订票时还没有这个邀请。她拿手里有种种限制的真车票，去对比另一张车票最讨喜的那一项条件，还得特意提醒自己第二张票也更贵。原来的决定即使合情合理，懊悔还是会冒出来。想象中的旅程不会寄来账单，提醒她得为此多付多少钱。",
  ], [
    "One way to save time is to set a stopping rule before opening the booking page. A nurse who must reach work by eight might choose the first train that arrives by half past seven and costs less than a fixed amount. She has left room for a short delay. Once both conditions are met, she can turn her attention to something else. She may miss a slightly cheaper seat. In return she gets a clear end to the search. Her colleague, who uses a wheelchair, will need a different rule because access to the platform matters more than a small saving.",
    "想省时间，可以在打开订票网页前就定好什么时候停止挑选。一名八点前得赶到单位的护士，可以从上往下找，选第一趟符合两个条件的车：七点半前到，票价在预算内。这样还能留出应付小幅晚点的余地。两个条件一满足，她就能去忙别的了。或许后面还有稍便宜的座位，可她换来的是明确知道什么时候可以收手。另一位坐轮椅的同事得另定标准，对那位同事来说，能顺利到站台比省一点钱要紧得多。",
  ], [
    "The railway could help without deciding in advance what every passenger should buy. Its first screen could ask whether the date is fixed. It could then show two suitable fares side by side, with a link to the full list. An experienced traveller who collects points could still find the ticket she came for. Someone on the way to a funeral could ignore the points entirely. This arrangement gives people some control over the work of choosing. It also places a duty on the railway to explain why those two fares appear first. A hidden sales target would make a poor guide to anyone's needs.",
    "铁路公司也可以帮忙，乘客依然能自行决定买哪种票。首页可以先问日期是否已定，再把两种合适的票价并排列出来，旁边放一个查看完整清单的链接。熟悉订票、平日攒积分的人仍能找到想买的票。赶去参加葬礼的人则可以完全略过积分。这种安排让人能决定自己要花多少力气挑，也要求铁路公司说明为什么先展示这两个票价。如果背后依据的是没说出口的销售指标，推荐就很难真正照顾乘客的需要。",
  ], [
    "How would we know the new screen helped? Counting clicks would be a start, but a quick purchase could be an expensive mistake. Staff could ask passengers afterwards whether the ticket allowed the journey they had planned. They could also count unfinished bookings and listen to people who needed assistance. These measures might point in different directions. A slower booking that helps a passenger secure a usable seat can be worth the extra minute. For the woman with the sandwich, success would be wonderfully ordinary. She would buy a ticket she understood, put away her phone and have time to eat before the train arrived.",
    "怎样判断新页面是否有帮助？可以先数点击次数，但买得快也可能买错，多花了钱。工作人员可以事后问乘客，这张票是否让他们顺利完成原定行程，也可以统计未完成的订单，听听需要帮助的乘客怎么说。几种指标未必得出同样的结论。如果多花一分钟能订到真正坐得了的座位，这一分钟就值得。对那位带三明治的女士来说，成功其实很平常：买到一张自己弄明白了的票，收起手机，还来得及在火车进站前吃点东西。",
  ],
], [
  headings([
    "i. An invitation changes the comparison",
    "ii. Judging a service by the journey it makes possible",
    "iii. How a better product can leave its buyer disappointed",
    "iv. A reason to buy the most flexible fare",
    "v. Deciding in advance when to finish looking",
    "vi. The financial rewards of booking early",
  ], [
    ["B", 2, "With so many styles available, he had come to expect a perfect fit.", "牛仔裤实际更合身，失望却来自款式多带来的完美期待。标题要同时解释产品变好和满意度下降。", "a better product 对应 fitted him better，disappointed 指购物后的感受。"],
    ["D", 0, "although at the time of booking there was no invitation", "事后的留宿邀请改变了比较的条件，乘客因而只想起灵活票的一项好处。", "changes the comparison 指新情况使原本舍弃的选项显得更吸引人。"],
    ["E", 4, "set a stopping rule before opening the booking page", "护士先设到达时间和价格条件，找到符合条件的车次就停止搜索。", "in advance 对应 before opening，finish looking 对应 stopping rule。"],
    ["G", 1, "whether the ticket allowed the journey they had planned", "本段探讨如何衡量页面改进的效果，实际能否顺利成行比单看操作速度更有意义。", "the journey it makes possible 对应车票能否满足原定行程。"],
  ]),
  truth([
    ["The six pictures on the opening screen represent six separate train services.", "FALSE", "A", "all six pictures show the same train", "屏幕上看似有六趟车，仔细看才发现是同一趟车的六种票。", "separate train services 指不同车次，原文的区别在票务条件。"],
    ["The passenger has bought a meal on this train before.", "NOT GIVEN", "A", "She has brought a sandwich.", "她这次自带了三明治。文中没有交代她以往是否买过车餐。", "before 询问过去经历，has brought 只涉及这次出行。"],
    ["Sales figures alone would leave out some of the people affected by the booking process.", "TRUE", "C", "Looking only at the tickets people actually bought would hide the passengers who gave up along the way.", "购票流程也影响中途退出的人，但只统计成交的车票看不到他们。", "leave out 对应 hide，sales figures 对应 tickets people actually bought。"],
    ["The nurse and her colleague could have good reasons to use different selection rules.", "TRUE", "E", "will need a different rule because access to the platform matters more than a small saving", "护士关注到达时间与预算，同事还要考虑轮椅能否抵达站台，条件不同就有理由改标准。", "selection rules 指选票条件，access to the platform 是同事的优先事项。"],
  ]),
  gaps([
    ["The sister's later invitation makes the ______ ticket seem more desirable.", "flexible", "D", "At once the flexible ticket looks attractive", "空格修饰 ticket，要找的是事后看起来更有吸引力的票种。", "more desirable 对应 looks attractive。"],
    ["The nurse's timetable allows for a short ______.", "delay", "E", "She has left room for a short delay.", "七点半到、八点上班，中间留出的时间可用来应付晚点。", "allows for 对应 has left room for。"],
    ["The proposed first screen would ask a question about the passenger's travel ______.", "date", "F", "Its first screen could ask whether the date is fixed.", "首页先确认日期是否确定，再推荐合适的票价。", "ask a question about 对应 ask whether，fixed 指日期已定。"],
    ["Passengers who want to see every available fare could follow a ______.", "link", "F", "with a link to the full list", "想查看所有票价的人可以点进完整清单，空格填进入清单的途径。", "every available fare 对应 the full list。"],
    ["Staff could count unfinished ______ to learn about people who stopped during the process.", "bookings", "G", "They could also count unfinished bookings", "这里数的是未完成的订票记录，复数与 count 及原文搭配一致。", "stopped during the process 说明这些 bookings 为何是 unfinished。"],
  ], 1),
], [
  ["reading the small print", "阅读条款细则"], ["come to expect", "逐渐开始期待"],
  ["gave up along the way", "中途放弃"], ["set a stopping rule", "预先定好停止选择的条件"],
  ["side by side", "并排比较"], ["secure a usable seat", "订到真正能用的座位"],
]);
