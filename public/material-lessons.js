// Source references point learners to related material. All practice cases and model answers are original.
export const materialCategories = [
  "词汇与听写",
  "语法与长难句",
  "阅读策略",
  "写作与口语",
  "评分与备考",
];

export const units = [
  {
    id: "evidence",
    category: "阅读策略",
    name: "证据、推断与研究结论",
    source: "核心词表自测，第 3、6、7、9 页；阅读指导，第 8 页",
    words: "assume · evidence · infer · outcome",
    text: "For twelve weeks, nurses at one of two comparable clinics sent appointment reminders. Missed appointments declined at both clinics, including the one that sent no reminders. The researchers therefore withheld a judgement about the messages until they could account for a new bus service that began in the same month.",
    tasks: [
      [
        "从文本中填一个词。The team _____ a judgement because another change could explain the fall.",
        "withheld",
        "withheld a judgement 表示暂缓下结论。观察发生了，因果归属还不能确定。",
      ],
      [
        "The reminders had no effect on attendance.",
        "NOT GIVEN",
        "未能证明有效，也不能据此证明无效。",
        "TRUE|FALSE|NOT GIVEN",
      ],
      [
        "补全同义改写。To draw a conclusion from observations is to _____ it.",
        "infer",
        "infer 是读者根据证据推断，imply 是话语或现象暗示。",
      ],
      [
        "Which detail matters most to the causal claim?",
        "The untreated clinic also improved.",
        "两组在同一时期都改善，使共同的外部变化成为另一种解释。",
        "The nurses sent messages.|The untreated clinic also improved.|The study lasted twelve weeks.",
      ],
    ],
    transfer: "用 although 和一个表示不确定性的动词，给诊所写一句研究结论。",
    model:
      "Although attendance improved, the new bus service may have contributed to the change at both clinics.",
  },
  {
    id: "rates",
    category: "写作与口语",
    name: "比例、百分点与图表概述",
    source: "核心词表自测，第 9–11 页；大小作文整理中的图表概述",
    words: "percentage · proportion · ratio · shift",
    text: "A college recorded how 200 apprentices travelled in 2018 and how 300 travelled in 2023. Cycling accounted for 30% in the first survey and 26% in the second. Bus travel rose from 20% to 32%, while all other modes together fell from 50% to 42%.",
    tasks: [
      [
        "Cycling declined by four percentage _____.",
        "points",
        "30% 到 26% 相差 4 个百分点。若问相对降幅，分母是原来的 30%。",
      ],
      [
        "How many more apprentices cycled in 2023? Write a number.",
        "18",
        "2018 年是 200 × 30% = 60 人。2023 年是 300 × 26% = 78 人。",
      ],
      [
        "Which overview is supported?",
        "Bus travel overtook cycling.",
        "两年中骑行与公交的相对次序互换。表格没有提供所有方式的通勤时长。",
        "All modes attracted fewer travellers.|Bus travel overtook cycling.|Bus trips became shorter.",
      ],
      [
        "The _____ of apprentices cycling fell even as the number rose.",
        "proportion|percentage|share",
        "这里要表示占全体学徒的份额，不能写不带分母的 total。",
      ],
    ],
    transfer: "写两句 Task 1 概述，一句讲次序变化，一句区分骑车人数与占比。",
    model:
      "Bus travel overtook cycling over the period. Although cycling represented a smaller share in 2023, the number of apprentices who cycled rose from 60 to 78.",
  },
  {
    id: "clauses",
    category: "语法与长难句",
    name: "拆出长句主干与指代范围",
    source: "语法讲义，第 4 讲（第 14 页）及第 12 讲（第 41 页）",
    words: "indicate · scope · restrict · significant",
    text: "The decline in delays observed on the routes that received additional vehicles, although statistically significant, did not establish whether services running after midnight had improved. These services had been excluded because their passenger numbers fluctuated sharply.",
    tasks: [
      [
        "第一句的主语中心词是什么？填原文一个词。",
        "decline",
        "in delays 是修饰 decline 的介词短语，observed… 也只是限定这一下降。",
      ],
      [
        "哪组词是主句的谓语？",
        "did not establish",
        "received 有自己的从句主语 routes；observed 在这里修饰 decline。",
        "received additional vehicles|did not establish|running after midnight",
      ],
      [
        "第二句的 These services 指什么？",
        "Services operating after midnight",
        "指向前一句紧邻的夜间服务，不包括所有获得车辆的线路。",
        "All routes in the study|Routes with additional vehicles|Services operating after midnight",
      ],
      [
        "There is enough evidence to determine whether night-time delays fell.",
        "FALSE",
        "夜间服务被排除，第一句直接限定了这项观察结果的范围。",
        "TRUE|FALSE|NOT GIVEN",
      ],
    ],
    transfer: "把原文第一句拆成两句简洁英文，保留统计显著和适用范围两个信息。",
    model:
      "Delays declined significantly on the studied routes that received extra vehicles. The finding did not cover late-night services.",
  },
  {
    id: "forms",
    category: "词汇与听写",
    name: "相近单词、词性与学术搭配",
    source: "核心词表自测，第 7、9、10 页；精准词汇单元词表，第 15 页",
    words: "principal · principle · objective · distinct",
    text: "A council had two objectives when it opened a repair centre. Its principal aim was to reduce household waste. A secondary aim was to train apprentices. Its guiding principle was that residents should be able to repair a product regardless of where they bought it.",
    tasks: [
      [
        "Fill the gap. Waste reduction was the _____ objective.",
        "principal",
        "principal 作形容词表示主要的，与后面的 objective 搭配。",
      ],
      [
        "Fill the gap. Equal access was a guiding _____.",
        "principle",
        "principle 是可数名词，指指导行动的原则。",
      ],
      [
        "Which paraphrase keeps the order of priorities?",
        "Training was an additional objective.",
        "secondary 指目标优先级在后，没有否定培训这个目标。",
        "Training replaced waste reduction.|Training was an additional objective.|Training began before waste reduction.",
      ],
      [
        "Supply the adjective from distinguish. The two aims are _____.",
        "distinct|distinguishable",
        "清晰可区分用 distinct 或 distinguishable。distinctive 强调某事物有识别特征。",
      ],
    ],
    transfer:
      "为一个你熟悉的工作项目写两句，分别用 principal objective 和 guiding principle。",
    model:
      "Our principal objective is to shorten the handover. Our guiding principle is that colleagues on the next shift should be able to trace every change.",
  },
  {
    id: "scope",
    category: "阅读策略",
    name: "转折、量词与作者立场",
    source: "阅读指导，第 8 页；语法讲义，第 10 讲（第 32 页）",
    words: "nevertheless · sufficient · restrict · infer",
    text: "Some museums operate free evening sessions. This arrangement removes an entrance charge, but it does little for visitors who cannot travel after dark. Nevertheless, abandoning the sessions would deprive shift workers of an option. The sensible next step is to test a daytime alternative alongside them.",
    tasks: [
      [
        "The writer wants free evening sessions to be discontinued.",
        "NO",
        "作者明确反对取消，希望在保留晚场的同时测试日间场次。",
        "YES|NO|NOT GIVEN",
      ],
      [
        "The writer thinks most visitors are shift workers.",
        "NOT GIVEN",
        "提到一个群体受益，不足以判断该群体是否超过半数。",
        "YES|NO|NOT GIVEN",
      ],
      [
        "Which connector marks the change from a limitation to a reason for retention? One word.",
        "nevertheless",
        "上一句谈夜间交通局限，下一句转到保留晚场的好处。",
      ],
      [
        "A daytime alternative is recommended as a _____ rather than a replacement.",
        "supplement|complement",
        "alongside 表示并行测试，supplement 或 complement 都保留这层含义。",
      ],
    ],
    transfer:
      "用一个让步句为职场提出类似建议，把一项政策的局限和保留理由说清楚。",
    model:
      "Although recorded meetings cannot answer questions, keeping them would help colleagues working in other time zones.",
  },
  {
    id: "work",
    category: "词汇与听写",
    name: "职场通知的澄清与复述",
    source: "学习指导－听力的定位与更正思路；核心词表自测，第 4、7、11 页",
    words: "confirm · indicate · revise · schedule",
    text: "Coordinator: I said the survey would close on Thursday, but the contractor needs another day to upload the final figures. We will still meet on Friday morning to review the preliminary totals. Please hold the public announcement until Monday, after I have checked the revised file.",
    tasks: [
      [
        "When is the meeting? Write TWO WORDS.",
        "Friday morning",
        "would close on Thursday 说的是原定截止时间，still meet 才是开会的信号。",
      ],
      [
        "Which figures will the group review at the meeting? One word.",
        "preliminary",
        "会议用 preliminary totals，即初步合计。final figures 在前一句，属于承包商上传任务。",
      ],
      [
        "When is the public announcement planned? One word.",
        "Monday",
        "hold … until Monday 是要求暂缓公告，不能把时间误记成 Friday。",
      ],
      [
        "Which reply confirms the next action precisely?",
        "I will wait for your check before releasing the figures.",
        "答复同时保留了负责核对的人和先后顺序。",
        "I will publish the meeting notes on Thursday.|I will wait for your check before releasing the figures.|I will cancel the Friday review.",
      ],
    ],
    transfer:
      "假设你负责对外公告，用英语回两句，先复述时间，再确认发布的前提。",
    model:
      "We will review the preliminary figures on Friday morning. I will hold the announcement until Monday and wait for your confirmation before publishing it.",
  },
  {
    id: "paraphrase-listen",
    name: "听力同替中的费用归属与地点更正",
    source: "《剑桥雅思听力考点词真经》（179 同替）与《雅思听力同义替换汇总》",
    category: "词汇与听写",
    words: "cover the cost · at your own expense · collect · in fact",
    text: "Organiser: If you came to our island painting day in June, you may remember that we paid for your ferry ticket. For July we can cover the cost of materials, but the crossing is at your own expense. The leaflet says to meet at the lighthouse. In fact, the guide will collect everyone at the ticket office because the path to the lighthouse is closed. If you've booked the morning ferry, keep that booking.",
    tasks: [
      [
        "根据七月安排，从通知中摘一个词补全笔记。Supplied free of charge: painting _____.",
        "materials",
        "题干中的 free of charge 从参加者角度说免费，对应主办方的 cover the cost。六月由主办方承担的是船票，转到 For July 以后，主办方承担的项目变成了绘画材料。",
      ],
      [
        "Who pays for the July ferry crossing?",
        "Each participant",
        "crossing 指前文的 ferry journey。通知面向参加者，at your own expense 表示听者自行付费。旧行程确实提到主办方付费，月份却不同。",
        "The guide|The organiser|Each participant",
      ],
      [
        "从通知中摘两个连续的词。Revised meeting point: the _____ _____.",
        "ticket office",
        "meet 和 collect everyone 指同一会合动作。In fact 引出实际安排，lighthouse 是传单上的旧地点，后文提到它是为了解释更改原因。",
      ],
      [
        "Everyone who has booked the morning ferry must change their booking.",
        "FALSE",
        "末句直接要求已订早班船的人保留原预订。需要更新的是集合位置，不能把这项变动套用到船班。",
        "TRUE|FALSE|NOT GIVEN",
      ],
    ],
    transfer: "给七月参加者写两句提醒，说明材料和船费分别由谁承担，再交代新的集合地点。",
    model: "The organisers will pay for the painting materials, and you will need to cover your own crossing. When you arrive, meet the guide at the ticket office.",
  },
  {
    id: "corpus-spelling",
    name: "用王陆语料库练拼写、复数与同音词",
    source: "《剑18雅思王听力真题语料库（机考笔试第二版）》、配套音频与语料库练习模板",
    category: "词汇与听写",
    words: "accommodation · copies · envelope · stationery",
    text: "Receptionist: If you need a room for the training week, tick the box labelled A-C-C-O-M-M-O-D-A-T-I-O-N. For a parking permit, please leave two copies of your driving licence at reception. Put both in one envelope. If you need an envelope, look in the cupboard with the pens and writing paper.",
    tasks: [
      [
        "把接待员逐字母拼出的住宿选项写成一个完整英文词。",
        "accommodation",
        "按字母还原为 accommodation。两个 c 和两个 m 都要保留，末尾是 -dation。把双写位置单独记下，下次听写后逐段核对。",
      ],
      [
        "根据数量变换括号内的词。Documents to leave: two _____ (copy) of the driving licence.",
        "copies",
        "two 要求可数名词为复数。copy 以辅音字母 p 加 y 结尾，复数将 y 改成 i 再加 es，写作 copies。",
      ],
      [
        "装有信封、纸和笔的柜门上，哪个英文标签合适？",
        "Stationery",
        "stationery 指文具，stationary 是表示静止的形容词，两者发音相同。这里要根据 pens and writing paper 确定拼写。",
        "Stationary|Stationery|Station",
      ],
      [
        "Which note keeps both the document count and the envelope count correct?",
        "Two licence copies in one envelope",
        "two 修饰 copies，one 修饰 envelope，both 又把两份复印件指回来。记笔记时将数字和对应名词写在一起。",
        "Two licences in two envelopes|One licence copy in two envelopes|Two licence copies in one envelope",
      ],
    ],
    transfer: "假设你需要住宿和停车许可，写两句英文确认。用到 accommodation，并写清驾照复印件和信封各有多少。",
    model: "I have ticked the accommodation box for the training week. I will leave two copies of my driving licence in one envelope at reception.",
  },
  {
    id: "reading-headings",
    name: "为段落选择标题（List of Headings）",
    source: "刘洪波《雅思阅读真经总纲》与教主阅读公开课第 1 次「List of headings 策略」",
    category: "阅读策略",
    words: "count · observer · reflect · comparable",
    text: "A. At noon each day, an orchard worker counted bee visits from the gate. The count fell sharply whenever a lorry parked in front of her. A second observer on the far side of the same trees could still see bees visiting the flowers behind the lorry. A low count at the gate could therefore reflect what the worker could see.\n\nB. The workers now follow a fixed route. At each stop they record how many flowers are visible as well as how many visits they see. They can then compare visits per visible flower from one day to the next, even when a branch obscures part of a tree.",
    tasks: [
      [
        "Which heading best covers paragraph A as a whole?",
        "How a blocked view can affect a bee count",
        "卡车和另一位观察者组成了一组对照。末句解释记录值为何会低，段落没有调查发动机声音，也没有交代蜜蜂何时最活跃。",
        "The time of day when bees are most active|How a blocked view can affect a bee count|Why engine noise drives bees away",
      ],
      [
        "从 A 段末句摘一个词。哪个词提示作者正在根据刚才的观察得出解释？",
        "therefore",
        "therefore 将卡车遮挡视线的例子连到作者的推断。紧邻的 could 保留了不确定性，标题也应保留 can affect 的尺度。",
      ],
      [
        "Which heading captures the purpose of the new routine in paragraph B?",
        "Making records from different days comparable",
        "固定路线和记录可见花数都是手段。末句点出目的，用每朵可见花对应的访问次数作比较，所以标题应覆盖整套记录方法。",
        "Choosing which branches to remove|Selecting a new orchard site|Making records from different days comparable",
      ],
      [
        "Which detail most directly challenges the heading ‘Bees leave the trees when a lorry arrives’?",
        "Bees were still seen on flowers behind the lorry.",
        "从另一侧仍可看见蜜蜂访花，这直接削弱了「蜜蜂离开」的解释。卡车与数字下降同时出现，本身无法说明蜜蜂去了哪里。",
        "A worker counted bees at noon.|Bees were still seen on flowers behind the lorry.|A lorry sometimes stood near the gate.",
      ],
    ],
    transfer: "写两句相连的英文摘要。第一句概括 A 段揭示的观察问题，第二句说明 B 段怎样让跨日比较更可靠。",
    model: "An obstructed view could make the daily count look low even while bees were visiting the trees. The observers now use a fixed route and compare visits per visible flower.",
  },
  {
    id: "reading-synonym",
    name: "用阅读考点词 538 做同义定位",
    source: "《阅读考点词真经538》与刘洪波阅读考点词配套音频",
    category: "阅读策略",
    words: "discard · germinate · retain · a further fortnight",
    text: "At a coastal seed bank, staff once discarded trays if fewer than half the seeds sprouted within a week. A later check found that some seeds had merely been slow to germinate. Staff now retain such trays for another fortnight before deciding whether to discard them. The new rule applies only to seeds collected on the coast. Volunteers have suggested extending it to mountain species, but no trial date has been set.",
    tasks: [
      [
        "题干写道 Workers now keep the trays for a further two weeks. 摘出原文中与 keep 对应的一个动词。",
        "retain",
        "先用 a further two weeks 定位 another fortnight，再在同一句中配对 keep 和 retain。相邻的 discard 方向相反。",
      ],
      [
        "Which phrase gives the meaning of ‘sprouted’ in the seed-bank passage?",
        "Began to grow",
        "下一句用 slow to germinate 解释第一周没看到的现象。sprout 和 germinate 在种子语境下都指开始萌发，和最后能长多高无关。",
        "Were collected|Reached full height|Began to grow",
      ],
      [
        "Trays of mountain seeds already qualify for the extra observation period.",
        "FALSE",
        "only 把实施对象限定在沿海种子。山地种子确实在文中出现，相关动词却是 suggested，描述的是扩展建议。",
        "TRUE|FALSE|NOT GIVEN",
      ],
      [
        "Which statement preserves the timing and certainty of the decision?",
        "Staff wait another two weeks before deciding what to do.",
        "before deciding whether 表明两周后才作取舍，去留都可能。找到时间同义词以后，还要核对动作已经发生、确定会发生，还是有待决定。",
        "Every tray is discarded after two more weeks.|Staff wait another two weeks before deciding what to do.|Staff decide immediately which trays to destroy.",
      ],
    ],
    transfer: "不用 retain 和 fortnight，用两句英文解释新规。写清适用种子的来源，并保留最后可能留下或丢弃的两种结果。",
    model: "The revised rule covers slow-sprouting trays of seeds collected on the coast. Staff keep them for two additional weeks and then decide whether to save or discard them.",
  },
  {
    id: "writing-ideas",
    name: "Simon 双边讨论中的理由与例证",
    source: "Simon Task 2 视频第 7 课 Discussion essay 与《Ideas for IELTS Topics》",
    category: "写作与口语",
    words: "extend opening hours · offer classes · access · priority",
    text: "Essay question: Some people want public libraries to spend extra funding on longer opening hours. Others favour free classes for adults. Discuss both views and give your own opinion.\n\nPlanning notes: In one district, a nurse on a late shift reaches the library just after it closes. In another, the doors already stay open late, but some residents need help filling in online forms. Each district can afford only one change.",
    tasks: [
      [
        "Which outline addresses all parts of this library question?",
        "Explain the case for each use of the money and state your own priority.",
        "两方争的是同一笔经费如何使用。Discuss both views 要展开各自的理由，give your own opinion 还需要说明自己怎样取舍。",
        "Describe the history of adult education.|Explain the case for each use of the money and state your own priority.|Compare two kinds of evening class.",
      ],
      [
        "从笔记中摘两个连续的词，补上课程能解决的具体困难。A tutor could help residents complete _____ _____.",
        "online forms",
        "填表是成人课程可以教授的具体技能。补出 online forms 才能接着解释居民如何独立完成网上事务，使免费开课的论点有落点。",
      ],
      [
        "Which claim can the nurse's example support?",
        "Later closing could help some shift workers use the library.",
        "个例展示了轮班结束时间与闭馆时间冲突的机制。some 和 could 保留例证边界，笔记没有调查全区居民，也没有记录借阅量。",
        "Most residents work evening shifts.|Longer hours will double borrowing.|Later closing could help some shift workers use the library.",
      ],
      [
        "Which final recommendation uses both planning notes and respects the funding limit?",
        "Choose the change that addresses the local barrier to using the service.",
        "两区遇到的障碍分别是时间和技能。按当地障碍决定优先项是一种明确立场，而且每区只需选择一项投入。",
        "Choose the change that addresses the local barrier to using the service.|Fund both changes immediately in every district.|Stop all existing classes to pay for new buildings.",
      ],
    ],
    transfer: "用三句英文回应题目。分别解释延时开放和免费课程怎样帮助一个具体群体，最后说明经费只够一项时你会怎样选。",
    model: "Later closing would give workers who finish after the library shuts a chance to borrow books. Where the building already stays open late, a class could help residents complete online forms independently. I would spend the money on whichever change addresses the greater local need.",
  },
  {
    id: "writing-collocations",
    name: "用顾家北词伙改写交通政策简报",
    source: "《顾家北手把手教你雅思词伙》及《顾家北手把手教你雅思写作》",
    category: "写作与口语",
    words: "take measures · ease congestion · bus fare · afford a ticket",
    text: "A town introduced half-price evening buses to ease congestion near a hospital. The lower fare helped cleaners on the late shift who had previously found the bus too expensive. More staff bought tickets in the first month, but nobody counted the cars on the hospital road. A student's draft reads: ‘The council made a measure to solve the traffic pressure. It brought a convenience to all workers.’",
    tasks: [
      [
        "用 take 的正确形式修改草稿，并保留过去时。The council _____ measures to reduce traffic near the hospital.",
        "took",
        "表示采取措施可用 take measures。镇上已经推出晚班车优惠，叙述过去的举措用 took。make 表「制造」的常用义放在这里会误导读者。",
      ],
      [
        "从情境首句摘一个词，把「缓解交通拥堵」写成 ease _____.",
        "congestion",
        "ease congestion 描述减轻拥堵的目标。solve 常接 problem 一类名词。这里直接说出拥堵现象，还能明确是哪一种交通问题。",
      ],
      [
        "Which revision of ‘brought a convenience to all workers’ identifies the supported benefit?",
        "The discount made bus travel more affordable for late-shift cleaners.",
        "原文给出的变化是票价更可负担，受益人是晚班清洁工。make something more affordable 可以同时交代改变的方面和对象。",
        "The discount guaranteed every employee a seat.|The discount made bus travel more affordable for late-shift cleaners.|The discount shortened the route for all workers.",
      ],
      [
        "Which closing sentence uses a precise collocation without claiming an unmeasured effect?",
        "Ticket sales rose in the first month.",
        "售票记录支持 ticket sales rose。ease congestion 在第一句交代政策目的，车流量没有计数，因此无法把目标改写成已证实的效果。",
        "Traffic congestion disappeared in the first month.|Every cleaner gave up driving in the first month.|Ticket sales rose in the first month.",
      ],
    ],
    transfer: "把学生的两句话改写成一段简报，交代缓解拥堵的目的、票价对晚班清洁工的影响，以及能够从售票数据得出的结论。",
    model: "The council cut evening bus fares to ease congestion near the hospital. This made the journey more affordable for late-shift cleaners. Ticket sales rose, although the effect on car traffic has yet to be measured.",
  },
  {
    id: "speaking-fluency",
    name: "谈谈你学会的技能，从 Part 2 练到 Part 3",
    source: "《口语场景图文学习教科书》与 Golden-Idioms-for-Speaking",
    category: "写作与口语",
    words: "get the hang of · learn a new skill · fit in practice · a regular slot",
    text: "Part 2: Last winter Mei lent me a folding bike while mine was being repaired. At first I kept catching my coat in the hinge. After a couple of trips I got the hang of folding it and could get it onto the train in seconds.\n\nPart 3: Why might adults find it harder than children to learn a new skill?",
    tasks: [
      [
        "从故事中摘一个词补全口语搭配。After some practice, I got the _____ of folding the bike.",
        "hang",
        "get the hang of doing something 指逐渐掌握做某事的窍门。of 后面的 folding 直接点出学会的动作，可以把这个搭配迁移到其他技能。",
      ],
      [
        "Which detail shows what changed once the speaker had learned the skill?",
        "The speaker could get the bike onto the train in seconds.",
        "前面衣服卡进铰链，后面能迅速上车，这两个可见的动作构成前后变化。借车人和季节只提供背景。",
        "Mei owned a folding bike.|It was winter when the bike was borrowed.|The speaker could get the bike onto the train in seconds.",
      ],
      [
        "Which opening directly answers the Part 3 question about adults as a group?",
        "Adults may have fewer regular opportunities to practise around work.",
        "Part 3 问群体差异。工作安排怎样挤压练习时间提供了可展开的原因，may 也给个体差异留出余地。",
        "My coat was dark green that winter.|Adults may have fewer regular opportunities to practise around work.|Mei bought the bike in November.",
      ],
      [
        "Which follow-up explains when that time constraint could be less severe?",
        "An adult with a regular lunch break could fit in short practice sessions.",
        "regular lunch break 提供了具体条件，短练习说明这个条件如何减轻时间压力。这样的补充比绝对地说成年人学不会更能推动讨论。",
        "An adult with a regular lunch break could fit in short practice sessions.|All adults take exactly the same lunch break.|Children never need practice.",
      ],
    ],
    transfer: "用两到三句口语英文回答文中的 Part 3。给一个普遍原因，再用一个具体情形说明何时这种困难会减轻。",
    model: "I think adults sometimes struggle to find a regular slot for practice, especially if their shifts change every week. Someone with a predictable lunch break, though, could spend ten minutes a day getting the hang of a new skill.",
  },
  {
    id: "band-criteria",
    name: "对照 6 分与 7 分标准改写公交补贴段落",
    source: "雅思官方文档《WritingT2评分标准》，重点对照第 6 和第 7 档描述",
    category: "评分与备考",
    words: "extend an idea · logical progression · precise wording · agreement",
    text: "Task 2 asks whether towns should subsidise bus fares for apprentices. A student supports the plan and writes: ‘Cheap tickets benefit apprentices. They are good for young people. Besides, this is good. The tickets makes travel cheaper.’ Her planning notes describe an apprentice who can afford a weekly pass only when its price falls. With the pass she can attend an early practical class regularly.",
    tasks: [
      [
        "从 Task Response 看，哪一项最能帮助作者展开立场？",
        "Explain how an affordable pass helps an apprentice attend training.",
        "在任务回应这一项，6 分档可能有切题但展开不足的论点，7 分档要求把主要论点展开并给出支持。草稿只重复说有好处。补上学徒怎样买得起周票、怎样因此按时到课，读者就能看清理由。这一段用于诊断，评档还要看整篇回应。",
        "Add another sentence saying that discounts are good.|Explain how an affordable pass helps an apprentice attend training.|List the names of different bus companies.",
      ],
      [
        "从 Coherence and Cohesion 看，哪个顺序让论证的每一步都有来由？",
        "Lower fare → affordable pass → regular attendance",
        "先说明政策改变了价格，再解释学徒怎样获得车票，最后落到上课机会。读者能追踪因果关系，单加 besides 无法补上中间缺失的推理。",
        "Regular attendance → cheaper tickets → first bus route|Young people → bus companies → cheap cars|Lower fare → affordable pass → regular attendance",
      ],
      [
        "从 Lexical Resource 看，用 afford 派生出一个形容词，具体说明价格上的好处。A subsidy makes the weekly pass _____.",
        "affordable",
        "affordable 表示买得起，指出了 good 在这个语境里的具体含义。make 加宾语再加形容词，可以把政策造成的变化写清楚。",
      ],
      [
        "从 Grammatical Range and Accuracy 看，只改动草稿中的谓语。The tickets _____ travel cheaper.（make 的一般现在时）",
        "make",
        "主语 tickets 是复数，一般现在时用 make。复查主语和动词能提高准确度，判断整篇的语法表现还要看作者如何准确地使用多种结构。",
      ],
    ],
    transfer: "参照 7 分档对论点展开的要求，把草稿改成三句英文。写清你为何支持补贴，用周票举例说明票价如何影响学徒到课。写完检查每一句是否推进了理由，再核对主谓一致。",
    model: "I would support discounted bus passes for apprentices on low wages. A lower fare can make a weekly pass affordable for someone who has to travel across town. With a reliable way to get there, that apprentice can attend early practical classes regularly.",
  },
];
