import { additionalEssays, essaySupport } from "./output-essay-topics.js";
export { weeklyEssaySupport, writingBands } from "./output-writing-support.js";

export const charts = [
  {
    id: "a-transport-shares",
    title: "跨河通勤方式",
    tableTitle: "Cross-river commuting in Lenton",
    axisUnit: "Share of commuters (%)",
    prompt:
      "The figures show how commuters crossed the river in the fictional city of Lenton in three years. Each percentage represents the share using one main mode of transport.",
    kind: "chart",
    table: [
      ["Main mode", "2005 (%)", "2015 (%)", "2025 (%)"],
      ["Car", "58", "49", "38"],
      ["Bus", "24", "26", "25"],
      ["Rail", "12", "18", "27"],
      ["Bicycle", "6", "7", "10"],
    ],
    overview:
      "Cars remained the most common single mode, although their share fell by 20 percentage points. Rail overtook buses between 2015 and 2025, whereas the bus share finished close to its starting level.",
    weak: "Cars were 58 and then they were 49. The number of trains went up a lot.",
    issue:
      "单位是通勤者比例，不能用列车数量来描述。首句应抓住仍居首位与份额下降同时成立。",
    strong:
      "The car share fell from 58% to 38%, more than twice the decline recorded in the first decade alone. By contrast, rail more than doubled its share, reaching 27% in 2025 and narrowly exceeding the 25% recorded for buses.",
    annotation: "用首尾值刻画下降总幅度，并用最后一年成对数据支持排名变化。",
    revision:
      "汽车 20 个百分点降幅如何表达？检查百分比与百分点，并说明哪两个类别交换了名次。",
  },
  {
    id: "a-library-visits",
    title: "图书馆分馆客流",
    tableTitle: "Weekday visits to Wrenford libraries",
    axisUnit: "Average weekday visits",
    prompt:
      "The figures show the average number of weekday visits to four library branches in the fictional city of Wrenford in 2010, 2018 and 2025.",
    kind: "chart",
    table: [
      ["Branch", "2010 visits", "2018 visits", "2025 visits"],
      ["Central", "920", "860", "790"],
      ["North", "330", "410", "540"],
      ["East", "280", "290", "300"],
      ["West", "180", "340", "520"],
    ],
    overview:
      "Central remained the busiest branch despite a decline. All three other branches gained visitors, with West recording the largest absolute increase and approaching North by 2025.",
    weak: "The libraries were popular because the government made people read more.",
    issue: "表中没有政府行为或读书原因。选择可由数字直接验证的总体特征。",
    strong:
      "West gained 340 weekday visits on average, almost matching North's final figure of 540. East, in comparison, ended just 20 visits above its starting point.",
    annotation: "把增幅最大与变化最小放在同段，再核对 520 与 540 的差距。",
    revision: "用两个分馆对比增幅，分别标出平均日访问量和增加量。",
  },
  {
    id: "a-training-budgets",
    title: "培训经费分配",
    tableTitle: "Staff training budget by purpose",
    axisUnit: "Share of annual budget (%)",
    prompt:
      "The figures show how a company divided its annual staff training budget among four purposes. Each percentage refers to the budget for that year.",
    kind: "chart",
    table: [
      ["Purpose", "2012 (%)", "2018 (%)", "2024 (%)"],
      ["Induction", "34", "27", "21"],
      ["Technical skills", "30", "35", "38"],
      ["Management", "25", "24", "23"],
      ["Safety", "11", "14", "18"],
    ],
    overview:
      "The largest share moved from induction to technical skills. Safety still received the smallest share in 2024, even though its allocation rose steadily.",
    weak: "The company spent more money on safety because it had dangerous accidents.",
    issue: "只有预算占比，无法判断支出的绝对金额，也没有事故资料。",
    strong:
      "Technical training rose by eight percentage points, while induction lost thirteen. These opposite movements reversed their ranking: technical skills took 38% in the final year, compared with 21% for induction.",
    annotation: "利用反向变化解释排名，并列出最后一年比例印证。",
    revision: "划掉涉及总预算或事故的推测，补上一个反向变化对比。",
  },
  {
    id: "a-clinic-waits",
    title: "诊所等待时间",
    tableTitle: "Clinic waiting times by service",
    axisUnit: "Median wait (days)",
    prompt:
      "The figures compare median waiting times, in days, for four services at a fictional clinic before and after a booking-system change. A target is given for each service.",
    kind: "chart",
    table: [
      ["Service", "2020 median (days)", "2025 median (days)", "Target (days)"],
      ["General consultation", "8", "5", "5"],
      ["Physiotherapy", "24", "15", "14"],
      ["Eye examination", "17", "12", "14"],
      ["Hearing test", "14", "16", "14"],
    ],
    overview:
      "Median waits fell for three services, with physiotherapy registering the largest reduction. In 2025 only general consultations and eye examinations met their respective targets.",
    weak: "The system worked perfectly because almost everyone waited less time.",
    issue: "中位数不说明每位患者情况，达标也不是普遍现象。",
    strong:
      "Physiotherapy cut its median wait from 24 days to 15, yet remained one day above target. Eye examinations improved by a smaller margin of five days and nevertheless finished two days inside their target.",
    annotation: "同时比较降幅与达标，避免把降幅最大写成最终表现最佳。",
    revision: "指出哪个服务等待变长，再用目标列核对你的概述。",
  },
  {
    id: "a-learning-access",
    title: "成人夜校 · 地区与结业率",
    tableTitle: "Evening courses in Elmbury",
    kind: "chart",
    prompt: "The figures compare enrolment on evening courses and the percentage of enrolled students completing their course in three districts of Elmbury in 2015 and 2025. Summarise the main features and make comparisons where relevant.",
    table: [
      ["District", "2015 enrolled", "2015 completed (%)", "2025 enrolled", "2025 completed (%)"],
      ["Centre", 800, 75, 1000, 72],
      ["Hillside", 400, 60, 600, 80],
      ["Lakeside", 200, 90, 300, 84],
    ],
    overview: "All three districts enrolled more students in 2025. Centre remained the largest provider, but Hillside alone combined a rise in enrolment with a rise in the completion rate.",
    weak: "Centre had the most students, so it had the highest completion rate in both years.",
    issue: "招生规模和结业率的分母不同。中心区两年招生最多，湖滨区两年的结业率都最高。",
    strong: "Hillside added 200 students, the same absolute gain as Centre. Its completion rate climbed from 60% to 80%, however, while the corresponding figure in Centre fell by three percentage points.",
    annotation: "先锁定招生增量相同的地区，再对照结业率的不同方向。",
    revision: "给招生人数和结业率分别标明单位，并用一组同期数据检验你的比较。",
  },
  {
    id: "a-freight-mix",
    title: "混合双表 · 货运总量与方式占比",
    kind: "chart",
    prompt: "The first set of figures shows the total weight of goods shipped from Alder Port in three years. The second gives each mode's share of that year's total weight. Summarise the main features of both sets and make comparisons where relevant.",
    tableTitle: "Total freight shipped",
    table: [
      ["Year", "Freight (thousand tonnes)"],
      [2005, 60], [2015, 80], [2025, 120],
    ],
    secondTableTitle: "Share of freight weight by mode",
    secondTable: [
      ["Mode", "2005 (%)", "2015 (%)", "2025 (%)"],
      ["Road", 60, 50, 40], ["Rail", 25, 35, 45], ["Barge", 15, 15, 15],
    ],
    overview: "Total freight doubled. Rail replaced road as the leading mode by 2025, while barges carried the same proportion in all three years.",
    weak: "Road freight fell by twenty thousand tonnes, and the weight carried by barge stayed the same.",
    issue: "公路份额下降了 20 个百分点。总量同时翻倍，因此卡车和驳船承运的吨数都增加。",
    strong: "Although road's share dropped from 60% to 40%, the amount sent by road rose from 36,000 to 48,000 tonnes. The constant 15% barge share likewise represented twice as much freight in 2025 as in 2005.",
    annotation: "先按当年总吨数乘以份额，再比较 36,000 与 48,000。这个反向变化需要两表共同支持。",
    revision: "在二稿中加入一项跨表比较，核对千吨换算及每个百分数的分母。",
  },
];
export const processes = [
  {
    id: "a-process-glass",
    kind: "process",
    loopTo: 0,
    title: "流程图 · 废玻璃瓶再造",
    prompt: "The diagram shows how used glass bottles are recycled into new bottles in one town. Summarise the main features, describe the stages in sequence and show how the last stage connects to the first. Write at least 150 words.",
    steps: [
      ["Bottle banks", "Customers place empty bottles in collection banks."],
      ["Sorting", "At the plant, caps are removed and glass is separated by colour."],
      ["Washing", "Each colour group is washed separately."],
      ["Crushing", "The clean glass is broken into small pieces."],
      ["Melting", "The pieces are mixed with fresh glass material and heated in a furnace."],
      ["Moulding and cooling", "The molten mixture is shaped in bottle moulds and cooled."],
      ["Filling and return", "New bottles are filled and sent to shops. After use, customers can return the empty bottles to the banks."],
    ],
    overview: "The process is cyclical. Used bottles are prepared in separate colour groups before the glass is melted and shaped into containers that can enter the collection system again.",
    weak: "Next the bottles are cleaned and they are bottles and next the factory cooks the new bottles.",
    issue: "区分旧瓶、碎玻璃和熔融混合物，标出在哪一步加入新原料。",
    strong: "Once the caps have been removed, the bottles are sorted by colour. Each batch is then washed and crushed. Before the pieces are heated in the furnace, they are mixed with fresh glass material.",
    annotation: "Once 和 Before 标明两个动作的先后。被动语态的主语由 bottles 变为 batch 和 pieces，读者可以跟踪材料变化。",
    revision: "检查每一步的主语对应哪一种材料，结尾用一句话交代空瓶怎样回到起点。",
  },
  {
    id: "a-process-desalination",
    kind: "process",
    branchFrom: { 6: 3 },
    title: "工序图 · 海水淡化与支流",
    prompt: "The diagram illustrates the production of drinking water at a coastal desalination plant and the disposal of the concentrated salt water. Describe the main stages and both streams leaving the membrane unit. Write at least 150 words.",
    steps: [
      ["Intake", "Seawater is drawn from the bay through an intake pipe."],
      ["Screening", "A screen catches seaweed and other large debris."],
      ["Fine filtration", "Sand filters remove smaller suspended particles."],
      ["Membrane unit", "A pump forces the filtered seawater against a membrane under high pressure."],
      ["Fresh-water stream", "Water that passes through the membrane flows to a tank, where minerals are added."],
      ["Water supply", "The treated water is disinfected and piped to homes."],
      ["Brine stream from the membrane unit", "The salty concentrate left at the membrane is diluted with seawater and released offshore through a separate pipe."],
    ],
    overview: "Screening and filtration prepare the intake for membrane treatment. Two streams then leave the unit: one is treated for household use and the other returns to the sea.",
    weak: "Then people add salt to all the water and after the houses receive it, the same water flows back to the beach.",
    issue: "膜装置之后有两条独立去向。末端排海的是浓盐水，住宅供水另行消毒。",
    strong: "After suspended particles have been removed, the water is forced against a membrane. The water passing through it is subsequently mineralised, whereas the concentrate is diluted in a separate stream before being released offshore.",
    annotation: "After 后用完成时被动交代预处理；whereas 把膜两侧的去向放进同一句。",
    revision: "在膜处理这一步画出两条箭头，给每条支流写出最后一个动作。",
  },
];
export const letters = [
  {
    id: "g-refund",
    register: "Formal",
    title: "正式投诉与补救",
    prompt:
      "You paid for a weekend course in digital photography. The advertised outdoor session was cancelled and no replacement was provided. Write a letter to the course organiser. Describe what you booked, explain how the cancellation affected you, and request a suitable remedy. Begin your letter ‘Dear Sir or Madam,’.",
    kind: "letter",
    overview:
      "I am writing about the landscape photography course held on 14 May. I enrolled specifically for the outdoor session because I wanted feedback on using my camera in changing light.",
    weak: "You are a terrible company. This problem is very bad.",
    strong:
      "The classroom talk was helpful, but it did not give me the supervised practice advertised in your programme. Could you offer me a place on the next field session, or refund the portion of the fee covering that component?",
    annotation:
      "承认已获得的服务，然后明确未履行的承诺、实际影响与两种可行补救，语气礼貌而坚定。",
    revision: "检查三个要点、补救请求是否可执行，以及称呼与信末是否匹配。",
  },
  {
    id: "g-handover",
    register: "Semi-formal",
    title: "向经理申请交接",
    prompt:
      "A family commitment means you cannot attend a client meeting next week. Write a letter to your manager. State which meeting you will miss, explain the effect on the team, and propose a handover plan. Begin your letter ‘Dear Ms Carter,’.",
    kind: "letter",
    overview:
      "I am writing about Tuesday's review with Trent Design. I need to accompany my father to an appointment that morning, so I will be unable to present the revised cost estimates.",
    weak: "I am absent. Please find someone to do everything.",
    strong:
      "I can brief Amira on the two disputed figures on Monday and send her the annotated spreadsheet. If the client asks about delivery dates, I will be available by phone from noon.",
    annotation: "将交接落实到人、材料与时间，保持给熟悉上级写信的半正式语域。",
    revision: "检查对团队的影响是否写清，替代安排是否能执行。",
  },
  {
    id: "g-visitor",
    register: "Informal",
    title: "写给朋友的邀请信",
    prompt:
      "A friend will stay in your city for one night before an early train. Write to your friend. Offer somewhere to stay, explain the simplest route to your home, and suggest something to do that evening. Begin your letter ‘Dear Jo,’.",
    kind: "letter",
    overview:
      "You’re very welcome to use my spare room on Thursday. Since your train leaves before seven, staying with me will save you a long trip across town in the morning.",
    weak: "I hereby inform you that accommodation is available at my residence.",
    strong:
      "Take the tram marked Hill Street from the station and get off at the second stop. If you're hungry after the journey, we could try the noodle place downstairs and still get you home in time for an early night.",
    annotation: "路线包含线路与下车位置，晚间建议回应次日早车；语言亲近自然。",
    revision: "把行政式名词化表达改成对朋友说话的语气。",
  },
  {
    id: "g-facility",
    register: "Formal",
    title: "建议改善公共设施",
    prompt:
      "Your local sports centre is changing its opening hours. Write to the centre manager. Explain how you use the centre, describe one difficulty the proposed hours would cause, and suggest a change that could suit other users too. Begin your letter ‘Dear Sir or Madam,’.",
    kind: "letter",
    overview:
      "I swim at the centre before my hospital shifts three mornings a week. Under the proposed timetable the pool would open at eight, just as I am expected on the ward.",
    weak: "Everyone wants the old system and nobody likes this plan.",
    strong:
      "Would it be possible to retain a 6.30 opening on two weekdays and trial the later start on the others? Recording attendance during a four-week trial would show whether the early sessions serve enough users to justify staffing them.",
    annotation:
      "不要代所有人发言。提出可检验的折中，并说明其对其他轮班人员的用处。",
    revision: "明确你的使用习惯、实际困难及惠及其他人的替代方案。",
  },
  {
    id: "g-archive-application",
    kind: "letter",
    register: "Formal",
    title: "正式申请 · 档案馆志愿岗位",
    prompt: "Your town archive has advertised for a volunteer to help catalogue photographs. Write to the volunteer coordinator. Explain why the collection interests you, describe relevant experience, and say when you could attend an introductory session. Begin your letter ‘Dear Sir or Madam,’.",
    overview: "I would like to apply for the volunteer post advertised at the town archive. Several streets in your railway collection have since been renamed, and I would welcome the chance to help identify them.",
    weak: "Hi there, I am perfect for this job. Call me whenever you want.",
    strong: "While indexing photographs for a school exhibition, I recorded uncertain dates separately from confirmed ones. I would be pleased to bring a sample of that index to an introductory session on either Tuesday or Thursday afternoon.",
    annotation: "选用一项能核实的经验说明胜任之处，给协调员可选的见面时段。",
    revision: "把申请理由、相关经历和试岗时间分别定位到一句话，检查开头与落款是否合适。",
  },
  {
    id: "g-induction-feedback",
    kind: "letter",
    register: "Semi-formal",
    title: "半正式反馈 · 新同事培训",
    prompt: "Your team leader has asked for feedback on an induction session you attended at work. Write to her. Identify one useful part, explain a difficulty you experienced, and suggest a change for the next group. Begin your letter ‘Dear Maya,’.",
    overview: "Thank you for asking about Monday's induction. Working through a sample order helped me understand what the evening team expects to find in a handover note.",
    weak: "It was great but confusing. Please make the next one better.",
    strong: "I lost track when the projected screen changed before I had entered the order number. Could we give the next group a practice account and pause after each entry so that everyone can try it?",
    annotation: "用工作现场细节解释困难，并向熟悉的负责人提出容易采纳的改动。",
    revision: "给反馈补上一处可观察的细节，确认建议可以解决同一个困难。",
  },
  {
    id: "g-ticket-apology",
    kind: "letter",
    register: "Informal",
    title: "朋友间致歉 · 演出失约",
    prompt: "You promised to go to a concert with a friend who bought both tickets, but you can no longer go. Write to your friend. Apologise, explain what has changed, and offer a way to make things easier for them. Begin your letter ‘Dear Finn,’.",
    overview: "I'm really sorry about Friday night's concert. I know you queued for ages to get those seats together, and I was looking forward to going with you.",
    weak: "I regret to inform you of my unavailability at the aforementioned performance.",
    strong: "My sister's train has been moved to late Friday, so I'll need to pick up her little boy. I'll send you my share tonight. Would you like me to ask Lee if he'd like the spare seat?",
    annotation: "先承认对方为买票付出的心力，再说明改约原因并主动分担损失。",
    revision: "找出一句像对朋友当面说的话，检查对方能否从信中看出你会如何处理票钱。",
  },
  {
    id: "g-moving-help",
    kind: "letter",
    register: "Informal",
    title: "搬家求助 · 时间与分工",
    prompt: "You are moving to a new flat and would like a friend to help. Write to your friend. Tell them where and when you are moving, explain exactly what help you need, and suggest something you could do for them in return. Begin your letter ‘Dear Sam,’.",
    overview: "I've finally got the keys to the flat above the bakery on Elm Road. I'm moving on Saturday morning and wondered if you might be free for an hour.",
    weak: "Your attendance is required for the transportation of my possessions.",
    strong: "The van driver can lift the heavy stuff, but I could really use another pair of hands labelling the kitchen boxes. If Saturday suits you, I'll come over on Sunday and help put up those shelves you bought.",
    annotation: "把求助缩小到明确的任务，以具体回礼和商量语气体现朋友关系。",
    revision: "圈出时间、地点、所需帮助和回礼，删去像工作指令的表达。",
  },
];
export const essays = [
  {
    id: "e-efficiency",
    title: "公共服务效率",
    prompt:
      "Some people argue that public services should be assessed mainly by how quickly they help people. Others believe the quality of the outcome is more important. Discuss both views and give your own opinion.",
    kind: "essay",
    overview:
      "A short wait is valuable when delay itself causes harm, but measuring speed in isolation can reward services for moving problems elsewhere.",
    weak: "Fast services are good because speed is important. Quality is also important for everyone.",
    strong:
      "Consider a housing advice desk. Closing a case at the first meeting would shorten handling time, yet a tenant who leaves without understanding the appeal procedure may return a week later. Counting resolved cases alongside waiting time would give a fairer picture of the service.",
    annotation:
      "先提供场景和速度指标的诱因，再解释租户返场如何削弱指标。把例子连接回题目中的双方评价。",
    revision: "检查是否公平解释了为什么速度有价值，以及你认为质量优先的边界。",
  },
  {
    id: "e-employer-training",
    title: "雇主与培训责任",
    prompt:
      "Some people think employers should pay for all the training their staff need. Others believe employees should pay for courses that develop their careers. Discuss both views and give your opinion.",
    kind: "essay",
    overview:
      "The strongest case for employer funding arises when a firm requires a specific skill; the case is less clear for a qualification an employee can take anywhere.",
    weak: "Employers have money and staff do not have enough money, so employers should pay for all courses.",
    strong:
      "A warehouse that introduces a new inventory system benefits directly when every employee learns the same procedure. Charging staff for that course would shift the cost of a business decision onto people with little choice. A portable qualification chosen by one employee presents a different case.",
    annotation: "把强制的企业专用技能与个人可转移资质区分开，为立场划界。",
    revision: "第二段能否给员工自费一方一个真正成立的条件？",
  },
  {
    id: "e-commute-pricing",
    title: "城市交通收费",
    prompt:
      "In some cities drivers are charged to enter busy areas during the working day. Do the advantages of this policy outweigh the disadvantages? Give reasons for your answer and include relevant examples.",
    kind: "essay",
    overview:
      "A charge can reduce avoidable car journeys, but its benefits depend on whether people who must travel have a realistic alternative.",
    weak: "This policy has many advantages and disadvantages. Traffic is a global issue in today's world.",
    strong:
      "A city that uses part of the revenue to extend early bus services changes the choice available to shift workers. Without that service, a charge may simply raise the cost of getting to work for the people least able to change their hours.",
    annotation: "说明收费如何影响不同人群，用配套条件解释你的权衡。",
    revision: "指出哪个利或弊更重，并交代何时结论会变化。",
  },
  {
    id: "e-short-week",
    title: "缩短工作周",
    prompt:
      "Some organisations are moving to a four-day working week while keeping salaries the same. To what extent do you agree or disagree that all employers should adopt this policy?",
    kind: "essay",
    overview:
      "I support trials where work can be reorganised, but a universal requirement would treat coverage-based and project-based roles as if they were identical.",
    weak: "Workers like holidays and happy workers always do more work.",
    strong:
      "An engineering team might recover a day's capacity by removing repeated approval meetings. A night-care service, however, must still provide a trained person at each bedside. Unless staffing increases, the same policy can reduce coverage even when individual workers feel more rested.",
    annotation: "用两个工作机制不同的场景说明 all 这一限定词为何关键。",
    revision: "替换 always 等绝对判断；明确哪些岗位适用、哪些需要额外条件。",
  },
  {
    id: "e-repair",
    title: "维修与换新",
    prompt:
      "More household goods are replaced instead of repaired. Why does this happen, and what measures could encourage people to repair usable goods?",
    kind: "essay",
    overview:
      "Replacement becomes rational when the price and uncertainty of repair exceed the cost of buying a predictable replacement.",
    weak: "People are lazy and the government should educate everyone.",
    strong:
      "A repairer who cannot obtain a small switch may have to replace an entire control unit. Requiring suppliers to sell common components separately would tackle that cost directly. A general advertising campaign would do little for the customer facing the same expensive quotation.",
    annotation: "原因与措施一一对应，用可替换部件解释价格机制。",
    revision: "检查至少一条原因和一项措施之间有清楚的因果桥梁。",
  },
  {
    id: "e-online-teaching",
    title: "远程课程与实践",
    prompt:
      "Universities should deliver more of their teaching online, even if students spend less time on campus. To what extent do you agree or disagree? Support your answer with reasons and examples.",
    kind: "essay",
    overview:
      "Online delivery can improve access to lectures, but the right balance depends on the type of feedback a student needs.",
    weak: "The Internet is convenient and technology is developing very quickly.",
    strong:
      "A recorded statistics lecture allows a student to replay the explanation of a test. By contrast, a nursing tutor may need to correct a hand position immediately during a procedure. The useful dividing line is the need for direct observation, rather than the age of the technology.",
    annotation: "用反馈方式作为划分标准，例子为论点服务。",
    revision: "给一个课程能上线、另一环节仍需要线下的可验证理由。",
  },
  ...additionalEssays,
].map((essay) => ({ ...essay, ...essaySupport[essay.id] }));
