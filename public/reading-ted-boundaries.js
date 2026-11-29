import { tedReading } from "./reading-ted-model.js";
import { views, headings, gaps } from "./reading-model.js";

export const boundaries = tedReading("ted-r6-planetary-bounds", "Where to Draw a Line on a Changing Planet", {
  speaker: "Johan Rockström", talkTitle: "Let the Environment Guide Our Development", zhTitle: "地球边界与未来十年的气候抉择",
  level: "雅思 7.5+", topic: "地球系统与可持续发展",
  watchUrl: "https://www.ted.com/talks/johan_rockstrom_let_the_environment_guide_our_development",
}, [
  [
    "Imagine a council which has doubled the capacity of its waterworks while the river feeding them has lost half its flow. The opening ceremony can celebrate a real engineering achievement. The following summer may expose an equally real shortage. Which figure belongs in the council's development plan? Johan Rockström's TED talk invites a similar question on a planetary scale. Economic accounts record what people build and sell with considerable precision. Yet many of the conditions on which those transactions depend, from a tolerably stable climate to water moving through a landscape, can deteriorate without appearing as a loss in the same accounts.",
    "设想一个地方议会把水厂的处理能力提高了一倍，可为水厂供水的河流流量却少了一半。落成典礼庆祝的工程成就确实存在，来年夏天显露的缺水也同样真实。议会的发展规划该写入哪一个数字？约翰·罗克斯特伦在 TED 演讲中把类似的问题放到整个星球的尺度上。经济账本相当精确地记录人们建造、出售了什么。然而，这些交易所依赖的许多条件，从相对稳定的气候，到水在一片土地上的流动，都可能在退化时没有作为损失出现在同一本账上。",
  ], [
    "In a paper published in 2009, Rockström and colleagues identified nine Earth system processes for which growing human pressure merited attention. They proposed numerical boundaries for seven, while leaving two without a numerical value at that stage. The distinction is important. A blank entry in a table might attract less political attention than a red figure, even when the missing number reflects a shortage of knowledge rather than a shortage of potential harm. In his 2010 talk Rockström presented the boundaries as a way to think about the conditions within which societies could pursue development with a lower risk of disruptive change.",
    "在 2009 年发表的一篇论文中，罗克斯特伦和同事列出了九个地球系统过程，人类活动给它们带来的压力日益值得关注。他们为其中七个提出了数值边界，另外两个在当时还没有数值。这个区别很重要。表中一个空格，得到的政治关注可能少于一个红色数字，即使数字空缺反映的是认知不足，而非潜在危害很小。罗克斯特伦在 2010 年的演讲中提出，可以借助这些边界来思考：社会在什么条件下追求发展，发生剧烈变化的风险会较低？",
  ], [
    "A boundary is a precautionary choice informed by evidence. A threshold is a point at which the behaviour of a system can alter sharply. The two need not coincide. Consider a driver approaching a bend above a ravine in fog. A sensible place to begin braking is some distance from the edge, particularly if the grip of the road is uncertain. Passing the braking marker does not send the car into the ravine at that instant. It reduces the margin available for correcting a mistake. Similarly, crossing a proposed planetary boundary signals increasing risk without specifying the date or location of a disaster.",
    "边界是基于证据作出的预防性选择。临界点则是系统行为可能急剧变化的那个点。两者未必重合。想象一名司机在雾中驶向深谷上方的弯道，明智的做法是在距边缘还有一段路时开始刹车，尤其是在路面抓地力不明的情况下。越过刹车标记，并不表示车会在那一刻掉进谷底，但可供纠正错误的余地变小了。同样，跨过建议的地球边界，提示的是风险正在上升，却不指明灾难的日期或地点。",
  ], [
    "Individual boundaries are easier to draw on separate diagrams than to manage separately in practice. Clearing a forest can change the amount of carbon stored in trees and soil. It also changes the movement of water and the habitat available to living things. Suppose a government plants a single fast-growing species on former farmland and counts the carbon taken up by its trunks. That calculation answers one legitimate question. It leaves open what happens to water downstream and whether the plantation supports the organisms which depended on the previous habitat. An improvement on one indicator cannot certify the performance of the whole landscape.",
    "把各条边界分别画在图上，比在现实中把它们分开管理容易。砍伐森林会改变树木和土壤储存的碳量，也改变水的流动与生物可利用的栖息地。假设政府在从前的农田上种植一种速生树，计算树干吸收的碳。这项计算回答了一个合理的问题，但下游水情如何变化、人工林能否养活依靠原先栖息地的生物，这些问题仍无答案。单项指标改善，不能证明整片土地各方面都表现良好。",
  ], [
    "Agriculture makes the scale problem particularly clear. Fertiliser can raise the yield of a field, while nitrogen escaping from many fields can damage a water body far from any individual farm. A global limit may help describe the collective pressure. It cannot by itself identify the right application rate for a particular field, let alone decide which farmers should bear the cost of reducing losses. That requires local measurements and a discussion about livelihoods. A community where food is scarce and one that discards much of its harvest approach the same global constraint with very different needs and opportunities.",
    "农业尤其能说明尺度问题。施肥可提高一块田的产量，可许多田地流失的氮会损害远离任何一座农场的水体。全球限值有助于描述总压力，却不能单凭这个数字就确定某块田应施多少肥，更不能决定减少流失的成本该由哪些农民承担。后两个问题需要实地测量，也需要商量生计如何保障。一个食物短缺的社区和一个把大量收成丢弃的社区，面对同一项全球约束时，需求和机会截然不同。",
  ], [
    "Working within limits can also change what counts as a promising invention. Consider a town planning homes for the next decade. Conventional proposals might compete on the price of delivering a fixed volume of drinking water. An alternative design might collect rain from roofs for uses that do not require drinking water. Comparing the proposals now requires information about the service residents receive, the reliability of the supply in dry months and the pressure on the river. A limit has prompted a different design question. The best answer depends on evidence about this town, including who can afford the equipment and maintain it.",
    "在限度之内行事，也会改变我们对有前景的发明的判断。设想一座城镇正为未来十年的住宅做规划，常规方案可能比较输送固定体积饮用水的价格。另一种设计则可能从屋顶收集雨水，满足不需要饮用水质的用途。要比较这些方案，就得了解居民获得了怎样的服务、干旱月份供水是否可靠，以及河流承受多大压力。一项限制促使人们换了个设计问题。最佳答案取决于这座镇子的具体证据，包括谁负担得起设备、谁有能力维护它。",
  ], [
    "Return to the waterworks opening. One could applaud the engineers and still ask for a second line on the public noticeboard, showing how much water the river can reliably spare. That line might change the siting of the next house, the design of a roof or the terms of a supply contract. Rockström's argument gives environmental measurements a place before such decisions are made. A river cannot attend the planning meeting. A measurement taken seriously, with its uncertainties visible and its consequences debated, is one way to give the river a voice in the room.",
    "再回到水厂的落成典礼。人们完全可以一面为工程师鼓掌，一面要求在公示板上加一行字，写明这条河能稳定供出多少水。这一行字也许会改变下一栋房子的选址、屋顶的设计，或供水合同的条款。依照罗克斯特伦的主张，在作出这些决定之前，环境测量就应有一席之地。河流无法出席规划会议。认真对待测量，把不确定性摆在明处，讨论它对决策意味着什么，这就是让河流在会议室里发出声音的一种办法。",
  ],
], [
  views([
    ["An expansion in infrastructure can coexist with a decline in the service a natural system can supply.", "YES", "A", "doubled the capacity of its waterworks while the river feeding them has lost half its flow", "水厂扩容可以和河流供水能力下降同时发生。", "expansion in infrastructure → doubled the capacity"],
    ["The absence of a numerical boundary is evidence that the process poses little danger.", "NO", "B", "the missing number reflects a shortage of knowledge rather than a shortage of potential harm", "缺少量化有可能是知识不足，不能据此推断危害小。", "little danger ↔ shortage of knowledge"],
    ["Political leaders devoted exactly the same budget to each of the nine processes in 2010.", "NOT GIVEN", "B", "might attract less political attention than a red figure", "作者只提出可能得到不同程度的关注，没有提供任何预算数据。", "attention 未给出 budget 的金额或分配"],
    ["The year when a catastrophe will occur can be predicted simply by observing a boundary crossing.", "NO", "C", "without specifying the date or location of a disaster", "越界提示风险增加，不给出灾难出现的日期。", "year ... predicted ↔ without specifying the date"],
  ]),
  headings(["i. The limits of judging a project by one favourable result", "ii. What a global figure leaves for communities to decide", "iii. A constraint that redirects invention", "iv. Evidence that local water quality has recovered", "v. An absent participant represented at a meeting", "vi. A standard design suitable for every town"], [
    ["D", 0, "An improvement on one indicator cannot certify the performance of the whole landscape.", "本段用造林固碳说明单项好转不能代表整个系统。", "one favourable result → one indicator"],
    ["E", 1, "That requires local measurements and a discussion about livelihoods.", "全球边界不能独自决定本地用量或责任分配。", "communities to decide → local measurements and a discussion"],
    ["F", 2, "A limit has prompted a different design question.", "限制促使城镇换角度设计供水方案。", "redirects invention → prompted a different design question"],
    ["G", 4, "one way to give the river a voice in the room", "公示数据使不能到场的河流也能进入决策过程。", "absent participant → river cannot attend"],
  ]),
  gaps([
    ["In the original research the team proposed ______ for seven of the nine processes.", "numerical boundaries", "B", "They proposed numerical boundaries for seven", "七个过程有了量化的边界。numerical boundaries 或 boundaries 都能补全句意。", "original research → paper published in 2009", ["boundaries"]],
    ["According to the driving example, going beyond the marker reduces the ______ for correcting an error.", "margin", "C", "It reduces the margin available for correcting a mistake.", "驶过标记后，剩余纠错余地缩小。", "error → mistake"],
    ["The plantation calculation counts carbon absorbed by the trees' ______.", "trunks", "D", "the carbon taken up by its trunks", "假设案例只计算树干吸收的碳。", "absorbed → taken up"],
    ["The passage mentions ______ as a substance that can escape from farms and cause harm elsewhere.", "nitrogen", "E", "nitrogen escaping from many fields can damage a water body", "农田流失、可损害远方水体的物质是氮。", "cause harm elsewhere → damage a water body far from any individual farm"],
    ["The alternative town design uses ______ as surfaces from which rain can be collected.", "roofs", "F", "collect rain from roofs", "替代方案收集屋顶上的雨水，用于非饮用用途。", "surfaces from which → from roofs"],
  ]),
], [
  ["on a planetary scale", "在整个地球的尺度上"], ["informed by evidence", "以证据为依据"],
  ["let alone", "更不用说"], ["bear the cost", "承担成本"], ["within limits", "在限度之内"],
]);
