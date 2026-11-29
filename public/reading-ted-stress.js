import { tedReading } from "./reading-ted-model.js";
import { views, selectOne, gaps } from "./reading-model.js";

export const stress = tedReading("ted-r2-stress-friend", "What a Racing Heart Can Tell Us", {
  speaker: "Kelly McGonigal", talkTitle: "How to Make Stress Your Friend", zhTitle: "如何与压力做朋友",
  level: "雅思 6.5", topic: "压力与社会支持",
  watchUrl: "https://www.ted.com/talks/kelly_mcgonigal_how_to_make_stress_your_friend",
}, [
  [
    "You are waiting behind a curtain with a page of notes. You can hear the previous speaker taking questions. Suddenly your pulse feels loud enough to reach the front row. What information does that sensation give you? It tells you that your body is active. The further conclusion that your speech is about to go badly is an interpretation. Someone waiting to play the final point of a tennis match might give much the same sensation a different name. In her TED talk, psychologist Kelly McGonigal asks what happens when people reconsider the meaning they attach to an uncomfortable response.",
    "你拿着一页笔记在幕布后候场，听得见前一位讲者正在答问。突然，你觉得心跳声大得连第一排都能听见。这种感觉告诉了你什么？它表明身体已活跃起来。至于据此断定自己会讲砸，那就是你对感觉的解读了。一个正等着打最后一球的网球选手，可能会用另一个词描述几乎相同的感受。在 TED 演讲里，心理学家凯利·麦格尼格尔追问：如果人们重新解释这种令人不适的身体反应，会发生什么？",
  ], [
    "McGonigal discusses a US study in which adults answered questions about two matters. How much stress had they experienced? And to what extent did they think stress had affected their health? Researchers later linked the answers to death records. An especially unfavourable pattern appeared among people who reported both high stress and a large perceived effect on health. That combination is more informative than the simple statement that busy people die sooner. Two respondents reporting equal amounts of pressure could still have given very different answers to the second question. The researchers had deliberately collected both pieces of information.",
    "麦格尼格尔谈到美国一项研究，研究人员请成年人回答两类问题：他们经历了多大的压力？他们认为压力对自身健康的影响有多大？研究人员后来把答案和死亡登记资料联系起来分析。在既报告高压力、又自觉健康受影响很大的人群中，结果尤其不利。这两项结合起来，比“忙的人会早逝”这样的说法提供了更多信息。两个人即使报告了同样大的压力，第二个问题的回答也可能截然不同。研究人员特意收集了这两方面的信息。",
  ], [
    "A survey like this leaves the direction of the relationship open. Suppose a respondent already had a painful condition when the questions arrived. Working a full shift might have become exhausting. It would be entirely reasonable for that person to report both strain and poor health. The illness itself might also affect the chances of surviving the following years. Researchers can account for some differences between respondents when analysing the figures, but they cannot arrange for the same person to live those years twice with different beliefs. A link observed in records is a starting point for investigation.",
    "这种调查不能确定关系的方向。假设有人收到问卷时已患上让人疼痛的疾病，上满一个班可能已让他筋疲力尽。他报告自己既有压力又健康不佳，完全合乎情理。疾病本身也可能影响他在随后几年的存活机会。研究人员分析数据时能把受访者之间的某些差别考虑在内，却无法让同一个人带着不同信念把那几年各过一遍。从记录中发现的关联，只是调查的起点。",
  ], [
    "A laboratory allows a narrower question to be asked more precisely. In research by Jeremy Jamieson and colleagues, volunteers faced demanding tasks that included speaking before evaluators. Some were invited to interpret the physical signs of arousal as resources for meeting the challenge. The observers and the task were still there. Compared with control participants, those given this interpretation showed lower resistance to blood flow in their blood vessels during the task. A measurement made while someone delivers a speech can reveal a response to that situation. It cannot tell us how long that speaker will live.",
    "实验室让人可以更精确地研究一个范围较小的问题。杰里米·杰米森及同事让志愿者接受有压力的任务，包括面对评委发言。有些人被引导把身体兴奋起来的表现理解为应对挑战可用的资源。观察者和任务依旧在场。与对照组相比，接受这种解读的参与者在任务期间的血管血流阻力较低。在演讲当下进行测量，能揭示人面对该情境时的反应，却无法告诉我们演讲者的寿命。",
  ], [
    "Consider what such an interpretation might mean in practice. Our speaker behind the curtain still needs to remember the opening sentence and find the microphone. Checking the pulse over and over uses attention that could be spent doing these things. Thinking of the heartbeat as part of getting ready might free some attention for the first listener who looks up. The practical aim is modest. A speaker who delivers the opening line while still feeling nervous has achieved something worthwhile. Waiting to feel perfectly calm can turn the disappearance of a sensation into a second task, on top of the speech.",
    "这种理解在实际情境中会有什么意义？幕布后的讲者还得想起开场白、找到麦克风。一遍遍检查脉搏，占用了本来可以用来做这些事的注意力。把心跳理解为进入准备状态的一部分，也许就能分点注意力给第一个抬头的听众。这里的目标并不远大。即使仍然紧张，只要开口说出第一句，就已经做成了一件值得做的事。若一定要等自己彻底平静，除了演讲本身，还得额外完成一项任务：让某种感觉消失。",
  ], [
    "There is another person in this story. McGonigal draws attention to the social side of a stress response, including the role of the hormone oxytocin. Feeling under pressure can coincide with an urge to seek company. Imagine two neighbours after a ceiling leak. One knows where the stopcock is. The other has the number of the building manager. By telling each other what happened they both gain something that private determination could never supply. Calling for help changes the resources available to meet a demand. It can make practical sense even when neither person's pulse has slowed down.",
    "这个故事里还有另一个人。麦格尼格尔提醒听众注意压力反应的社会性，其中包括催产素这种激素的作用。感到有压力时，人也可能很想找人相伴。想象一下，天花板漏水后，两位邻居碰见了：一人知道总水阀在哪，另一人有物业经理的电话。互相讲清情况后，两人都得到了单凭自己下定决心绝不可能得到的东西。求助改变了应对困难时能调动的资源。即使两人的心跳都还没慢下来，这么做也有实际意义。",
  ], [
    "A manager hearing this talk might be tempted to give a cheerful speech to employees working a third late shift. But a different interpretation cannot put another driver on a short-staffed bus route. Listening properly might reveal that the timetable leaves no room for a break. Change the timetable and the demands themselves change. There is room for both kinds of action. At the curtain, a person can notice a pounding heart and begin. At the depot, a person can notice an unreasonable demand and speak up. In each case the feeling starts a question that deserves an answer.",
    "经理听完这场演讲，可能想给连续第三次值晚班的员工做个振奋人心的动员。但换个角度看问题，并不能给缺人手的公交线路凭空添一名司机。认真听员工说说，也许会发现时刻表根本没给休息留时间。修改时刻表，工作要求本身也会改变。这两种行动各有其用。在幕布后，人可以感受到心跳如擂，依然开口。在车场，人也可以察觉要求不合理，开口反映。无论哪种情况，那种感受都引出了一个值得回答的问题。",
  ],
], [
  views([
    ["A strong pulse before public speaking is sufficient evidence that the speech will go poorly.", "NO", "A", "The further conclusion that your speech is about to go badly is an interpretation.", "心跳快是观察，推断演讲会失败属于解释，证据并不充分。", "sufficient evidence ↔ an interpretation"],
    ["Two people who report equal pressure may disagree about its effect on their health.", "YES", "B", "could still have given very different answers to the second question", "第二问问的是自觉健康受影响的程度，与压力大小并非同一指标。", "disagree about its effect → different answers to the second question"],
    ["Hospital interviews would obtain more accurate responses than the original survey.", "NOT GIVEN", "C", "A survey like this leaves the direction of the relationship open.", "作者讨论了调查的因果局限，没有比较医院访谈与问卷的准确率。", "more accurate 需要两种方法的直接比较"],
    ["An existing illness could influence both survey responses and later survival.", "YES", "C", "It would be entirely reasonable for that person to report both strain and poor health. The illness itself might also affect the chances of surviving the following years.", "患病可能影响受访者对压力和健康的回答，也影响日后的存活。", "later survival → chances of surviving the following years"],
  ]),
  selectOne([
    ["What advantage of the laboratory study does the writer emphasise?", ["It tracked participants for a complete working life.", "It could examine a specific response during a controlled task.", "It removed the need for volunteers to speak.", "It asked people to predict changes in their own circulation."], 1, "D", "A measurement made while someone delivers a speech can reveal a response to that situation.", "实验能在受控任务进行时测量身体反应，研究范围更窄。", "specific response → response to that situation"],
    ["Why might a speaker benefit from accepting a noticeable heartbeat?", ["The audience will hear a clearer voice.", "The speech will require less preparation.", "Some attention becomes available for the audience.", "The microphone will become unnecessary."], 2, "E", "free some attention for the first listener who looks up", "不再反复检查脉搏，才有余力注意听众。", "available for the audience → for the first listener"],
    ["What is the main point of the leaking ceiling example?", ["Different people may hold complementary resources.", "Technical skills are most useful when learned alone.", "People should slow their breathing before asking for help.", "Neighbours tend to underestimate physical damage."], 0, "F", "One knows where the stopcock is. The other has the number of the building manager.", "一人掌握阀门位置，另一人掌握联系方式，信息互补。", "complementary resources → the stopcock / the number"],
    ["Why does the writer introduce the bus route?", ["To recommend speeches as a response to low morale", "To estimate the health effects of shift work", "To contrast the pulses of drivers and speakers", "To show that demands can require changes in working conditions"], 3, "G", "Change the timetable and the demands themselves change.", "例子指出调整工作条件可以直接改变压力来源。", "working conditions → the timetable"],
  ]),
  gaps([
    ["The survey researchers obtained later outcomes from ______.", "death records", "B", "linked the answers to death records", "调查后用来关联结局的是死亡登记资料。", "obtained later outcomes → later linked the answers"],
    ["While giving a speech, volunteers in the reappraisal group showed lower resistance to ______.", "blood flow", "D", "lower resistance to blood flow in their blood vessels", "阻力降低指血液流动时遇到的阻力。", "reappraisal group → those given this interpretation"],
    ["Repeated pulse checks consume ______ that a speaker needs for preparation.", "attention", "E", "Checking the pulse over and over uses attention", "反复检查消耗的是注意力。", "repeated → over and over"],
    ["One hormone mentioned in connection with the social response is ______.", "oxytocin", "F", "the role of the hormone oxytocin", "此处点名的是催产素。", "in connection with → including the role of"],
    ["According to the depot example, the existing timetable may allow no time for a ______.", "break", "G", "the timetable leaves no room for a break", "班次过密可能不给司机留出休息时间。", "allow no time → leaves no room"],
  ]),
], [
  ["an uncomfortable response", "一种令人不适的反应"], ["account for", "将……考虑在内"],
  ["meet a demand", "应对一项要求"], ["seek company", "寻求陪伴"], ["speak up", "开口表达意见"],
]);
