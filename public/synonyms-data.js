// Each row keeps the complete phrase and the grammatical frame in which it applies.
const read = ["reading"];
const listen = ["listening"];
const readWrite = ["reading", "writing"];
const readListen = ["reading", "listening"];
const allSkills = ["reading", "listening", "writing"];

const sections = [
  ["逻辑与变化", [
    ["logic-cause", "lead to", ["give rise to", "result in"], "导致", "阅读中介词后的名词是结果，遇到 result from 时要反过来找原因。", readWrite],
    ["logic-plunge", "decline sharply", ["plummet", "fall steeply"], "急剧下降", "图表写作中 plummet 自带骤降含义，幅度很小的回落用 fall slightly 更准确。", readWrite],
    ["logic-climb", "increase gradually", ["climb gradually", "show a gradual rise"], "逐渐上升", "写作中可用 a gradual rise in prices 把价格放到介词后。", readWrite],
    ["logic-steady", "stay the same", ["remain unchanged", "hold steady"], "保持不变", "图表听力中数值后若接 at，留意说话人报出的稳定水平。", allSkills],
    ["logic-fluctuate", "rise and fall repeatedly", ["fluctuate", "undergo repeated fluctuations"], "反复波动", "图表题用 fluctuate 描述多次上下变化，只有一次转折时要分段描述。", readWrite],
    ["logic-contrast", "in contrast to", ["unlike", "as opposed to"], "与……形成对比", "阅读中先确认介词后的比较对象，再看主句把差异落在哪个特征上。", readWrite],
    ["logic-concession", "despite", ["in spite of", "notwithstanding"], "尽管", "写作时 despite 后接名词或动名词，接完整分句时可写 despite the fact that。", readWrite],
    ["logic-evidence", "support a claim", ["lend weight to a claim", "substantiate an assertion"], "为主张提供依据", "阅读中 lend weight to 说明证据增强了主张的可信度，判断题要留意证据的强弱。", readWrite],
    ["logic-dispute", "disagree with a conclusion", ["dispute a conclusion", "take issue with a conclusion"], "对结论提出异议", "观点匹配题中 take issue with 后面的内容才是作者质疑的对象。", readListen],
    ["logic-coincide", "happen at the same time", ["coincide in time", "occur simultaneously"], "同时发生", "阅读遇到 simultaneously 可定位时间关系，要另找证据才能判断因果。", readListen],
    ["logic-require", "be necessary for", ["be essential to", "be a prerequisite for"], "是……的必要条件", "阅读中 a prerequisite for 标出先决条件，题干若写成唯一条件就改变了范围。", readWrite],
    ["logic-depend", "depend on", ["hinge on", "be contingent on"], "取决于", "听力中听到 hinge on 后继续听下去，后面的条件常决定最终安排。", allSkills],
    ["logic-usually", "in most cases", ["as a general rule", "in the majority of instances"], "在多数情况下", "判断题要保留多数这一限定，遇到 always 时重新核对范围。", allSkills],
    ["logic-outweigh", "be more important than", ["carry more weight than", "be of greater significance than"], "比……更重要", "议论文中可直接写 the benefits outweigh the costs，把更有分量的一方放在主语位置。", readWrite],
    ["logic-consequence", "for this reason", ["consequently", "as a result"], "因此", "写作中 as a result 可放句首引出结果，若要紧接原因名词则用 as a result of。", readWrite],
    ["logic-before", "before the meeting", ["prior to the meeting", "in advance of the meeting"], "在会议之前", "听力日程题中 prior to 后面是参照事件，填时间时要沿时间线往前找。", readListen],
    ["logic-assume", "wrongly assume", ["mistakenly suppose", "make the false assumption that"], "错误地以为", "阅读中 false assumption 后常转入作者纠正的看法，配对题要区分观点归属。", read],
    ["logic-contribute", "be partly responsible for", ["contribute to", "be a contributing factor in"], "是……的部分成因", "写作中 a contributing factor 保留了多种成因并存的余地。", readWrite],
    ["logic-mainly", "mainly", ["primarily", "chiefly"], "主要地", "阅读中 primarily 修饰的是首要功能或原因，仍允许文中另列次要项。", allSkills],
    ["logic-exception", "except for", ["with the exception of", "excluding"], "除……之外（不包括）", "听力里规则后接 except for 时，把后面的人或时段从适用范围中划掉。", readListen],
  ]],
  ["环境与气候", [
    ["env-protect", "protect wildlife", ["safeguard wild species", "conserve wildlife"], "保护野生生物", "阅读中 conserve 常与物种、栖息地连用，可沿保护对象定位具体措施。", readWrite],
    ["env-harm", "harmful to ecosystems", ["detrimental to ecosystems", "damaging to ecological systems"], "对生态系统有害", "写作中 detrimental 后接 to，后面写承受影响的生态系统。", readWrite],
    ["env-exhaust", "use up a resource", ["exhaust a resource", "consume a resource entirely"], "耗尽一种资源", "阅读判断题中 exhaust 指资源已用尽，若原文只说储量变少，需保留程度差别。", readWrite],
    ["env-habitat", "destroy a habitat", ["wipe out a habitat", "eliminate a natural habitat"], "毁掉栖息地", "阅读留意受损对象是栖息地还是物种，两者往往在相邻句出现。", readWrite],
    ["env-threat", "at risk of extinction", ["threatened with extinction", "in danger of dying out"], "面临灭绝风险", "听力中 in danger of 后接动名词，填空前先判断空格要求的是风险还是结果。", readListen],
    ["env-emit", "release carbon dioxide", ["emit carbon dioxide", "discharge carbon dioxide into the air"], "排放二氧化碳", "流程图中把释放碳的环节与吸收碳的环节分开标记，箭头方向常决定答案。", allSkills],
    ["env-absorb", "absorb carbon dioxide from the air", ["take up atmospheric carbon dioxide", "capture carbon dioxide from the atmosphere"], "吸收大气中的二氧化碳", "阅读中 take up 的主语若是植物，后面接气体时通常指吸收。", readWrite],
    ["env-solar", "energy from the sun", ["solar energy", "energy derived from sunlight"], "太阳能", "听力填空中 solar 是形容词，先看题面是否已经给出 energy。", readListen],
    ["env-waste", "waste that living organisms can break down", ["biodegradable waste", "refuse that can decompose through biological activity"], "可生物降解的废弃物", "阅读分类题中若提到细菌或真菌能分解材料，可据此定位 biodegradable。", readListen],
    ["env-reforest", "plant trees to restore a forest", ["reforest an area", "restore woodland by planting trees"], "重新造林", "写作中 reforest 的前缀提示这里原先有过森林。", readWrite],
    ["env-scarcity", "a shortage of water", ["water scarcity", "a shortfall in the water supply"], "水资源短缺", "阅读里 shortfall 指供应相对需求不足，核对题干问的是供水量还是缺口。", allSkills],
    ["env-erosion", "wear away the soil", ["erode the soil", "remove soil through erosion"], "侵蚀土壤", "流程题可用动词 erode 对应名词 erosion，再从上下文找风或水等作用因素。", readWrite],
    ["env-night", "animals active at night", ["nocturnal animals", "animals active after dark"], "夜间活动的动物", "听力描述习性时 after dark 对应活动时间，注意题干问的是捕食还是休息。", readListen],
    ["env-endemic", "species found only in one region", ["endemic species", "species restricted to a single region"], "一个地区的特有物种", "阅读中 only 是定位关键，某物种原产一地并不自动说明它只分布在那里。", read],
    ["env-recycle", "separate things that can be recycled from other rubbish", ["sort recyclables from the rest of the waste", "separate recyclable materials from other refuse"], "从垃圾中分出可回收物", "听力中先听容器用途，再把列出的物品与可回收物或其他垃圾对应起来。", readListen],
    ["env-fossil", "rely on oil and coal", ["depend on oil and coal", "be reliant on coal and oil"], "依赖石油和煤炭", "写作中可从动词 rely on 换成形容词 reliant on，介词保持一致。", readWrite],
    ["env-flood", "prepare for floods", ["plan for flooding", "make preparations for floods"], "为洪水作准备", "听力里 plan for flooding 后列出的行动属于防灾准备，留意与灾后处置的时间差。", readListen],
    ["env-detect", "detect changes in air quality", ["identify shifts in air quality", "pick up changes in air quality"], "检测空气质量变化", "听力介绍传感器时 pick up 可表示探测到，应继续听设备检测的具体指标。", readListen],
    ["env-drought", "more frequent droughts", ["increasingly frequent droughts", "prolonged dry spells occurring more often"], "更频繁的干旱", "图表写作中频率、持续时间和严重程度各有单位，先核对纵轴再选词。", readWrite],
    ["env-cap", "limit fishing catches", ["restrict the amount of fish caught", "set a cap on catches"], "限制捕鱼量", "阅读中 cap 指捕捞上限，配数字时要分清限额和实际捕获量。", readWrite],
  ]],
  ["科技与创新", [
    ["tech-devise", "invent a new method", ["devise a new technique", "develop an original procedure"], "创制新方法", "阅读中 devise 的宾语常是方法或方案，听力要与名词 device 区分。", allSkills],
    ["tech-replace", "replace an older system", ["supersede an older system", "take the place of an earlier system"], "取代旧系统", "阅读时间线里 supersede 的主语是较新的系统，被替代的是宾语。", readWrite],
    ["tech-advance", "a major advance", ["a significant breakthrough", "a substantial leap forward"], "重大进展", "阅读中 breakthrough 强调跨过重要障碍，定位时找出随之成为可能的事。", readWrite],
    ["tech-automate", "make machines carry out routine tasks automatically", ["automate routine operations", "put routine tasks under automatic control"], "将常规任务自动化", "流程图写作中 automate 可直接接任务或流程作为宾语。", readWrite],
    ["tech-confidential", "keep information secret", ["maintain the confidentiality of information", "keep information confidential"], "对信息保密", "阅读中 confidentiality 关心谁能看到信息，可据此辨别数据保存与数据保密。", readWrite],
    ["tech-access", "enter a system without permission", ["gain unauthorised access to a system", "access a system without authorisation"], "未经许可进入系统", "写作中 access 作动词直接带宾语，作名词时用 access to a system。", readWrite],
    ["tech-prototype", "try out a prototype", ["test an early model", "evaluate a prototype in trials"], "试验样机", "听力介绍产品时 early model 对应试制阶段，注意它与最终量产版本的区别。", readListen],
    ["tech-usable", "easy to use", ["user-friendly", "straightforward to operate"], "容易操作", "听力配对题中若说初学者也能轻松上手，可定位到操作难易这一项。", readListen],
    ["tech-transmit", "send data", ["transmit information", "transfer data"], "传输数据", "流程题可沿 from 和 to 分别标出信息的发送端与接收端。", readListen],
    ["tech-concurrent", "do several tasks at once", ["multitask", "carry out several tasks concurrently"], "同时执行多项任务", "听力中 at once 也可指立刻，出现 several tasks 时重点听是否强调同时处理。", readListen],
    ["tech-compatible", "work with existing software", ["be compatible with existing software", "function with software already in use"], "与现有软件兼容", "阅读规格说明时 compatible with 后面的软件名称就是兼容对象。", readListen],
    ["tech-outdated", "out of date", ["outdated", "no longer current"], "已经过时", "阅读中 outdated 描述信息或技术已落后，题干若进一步说完全停用则需寻找依据。", allSkills],
    ["tech-remote", "control a device from a distance", ["operate a device remotely", "control equipment from afar"], "远程操控设备", "听力示范中 remotely 修饰操作方式，区分操作者和设备各自的位置。", readListen],
    ["tech-failure", "a sudden system failure", ["an abrupt system crash", "a sudden system breakdown"], "系统突然故障", "阅读事故时间线时 crash 作名词可表示系统崩溃，先找故障再找修复步骤。", readListen],
    ["tech-fault", "find a fault", ["detect a defect", "identify a technical fault"], "发现故障", "听力设备说明中 detect 表示发现问题，若要找修复方法还需听后续动作。", readListen],
    ["tech-accuracy", "make measurements more accurate", ["increase measurement accuracy", "improve the accuracy of readings"], "提高测量准确度", "阅读中 accuracy 问的是测量值接近真实值的程度，遇到重复测量时核对指标。", readWrite],
    ["tech-backup", "copy a file for safekeeping", ["back up a file", "make a backup copy of a file"], "备份文件", "听力填空中动词 back up 分写，名词 backup 可修饰 copy。", readListen],
    ["tech-electricity", "use less electricity", ["consume less electrical energy", "reduce electricity consumption"], "减少用电量", "写作比较设备时补上相同的运行时间或任务条件，耗电量才有可比性。", readWrite],
    ["tech-assemble", "put the parts of a device together", ["assemble a device", "fit the components of a device together"], "组装设备", "流程图里 assemble 往往跟在各零件制成之后，描述时留意工序先后。", readWrite],
    ["tech-speed", "make a process faster", ["speed up a procedure", "accelerate a process"], "加快流程", "写作中 accelerate 后直接接 process，可另用 by 引出实现提速的方式。", readWrite],
  ]],
  ["教育与研究", [
    ["edu-examine", "examine a theory closely", ["scrutinise a theory", "subject a theory to close examination"], "仔细审视理论", "阅读中 scrutinise 强调审视的细致程度，理论最终是否成立要看后文。", readWrite],
    ["edu-corroborate", "confirm an earlier finding", ["corroborate a previous finding", "provide confirmation of an earlier result"], "佐证先前的发现", "阅读里留意第二项研究是否提供独立证据，corroborate 常连接前后两项结果。", readWrite],
    ["edu-foster", "encourage independent thinking", ["foster independent thought", "cultivate intellectual independence"], "培养独立思考能力", "议论文中 foster 可接思考能力或习惯，主语可写提供这种环境的学校。", readWrite],
    ["edu-repeat", "repeat an experiment", ["replicate an experiment", "carry out an experiment again"], "重复实验", "阅读遇到 replicate 时核对宾语，重复实验步骤和重现相同结果是两种表述。", readWrite],
    ["edu-data", "collect information firsthand", ["gather primary data", "obtain data directly from the source"], "收集一手资料", "阅读研究方法时先看资料由谁采集，再判断题干说的是一手还是二手数据。", readWrite],
    ["edu-random", "choose participants by chance", ["select participants at random", "draw a random sample of participants"], "随机抽取参与者", "听力研究讨论里要分清随机抽人和把已选参与者随机分组这两个环节。", readListen],
    ["edu-required", "a course students must take", ["a compulsory course", "a mandatory course"], "必修课", "听力选课场景中 compulsory 指选课要求，听到 optional 时另标为可选。", readListen],
    ["edu-dropout", "leave university without finishing a degree", ["drop out of university", "withdraw from university before graduating"], "大学中途退学", "阅读中 withdraw from a course 可能只指退一门课，核对宾语是否是整个学位项目。", readListen],
    ["edu-practice", "learn by doing", ["learn through practice", "acquire skills through hands-on experience"], "在实践中学习", "听力课程介绍中 hands-on 修饰活动方式，可定位到需要实际动手的环节。", allSkills],
    ["edu-aid", "financial help for students", ["student financial aid", "financial assistance for students"], "学生资助", "听力中 financial aid 是统称，若题目问是否要还款，还要听清 grant 或 loan。", allSkills],
    ["edu-peers", "school pupils of the same age", ["same-age pupils", "schoolchildren in the same age group"], "同龄学生", "阅读中 peers 的范围由上下文确定，强调年龄时查找 same age 等限定。", read],
    ["edu-feedback", "comment on a student's work", ["give feedback on a student's work", "offer comments on a learner's work"], "对学生作业给出反馈", "听力填空中 feedback 通常作不可数名词，注意空格前的限定词。", allSkills],
    ["edu-entry", "meet the entry requirements", ["satisfy the admissions criteria", "qualify for admission"], "达到入学条件", "阅读招生说明时分清有资格申请和已经被录取这两个阶段。", readListen],
    ["edu-deadline", "move a deadline to a later date", ["extend a deadline", "put back a submission deadline"], "延后截止日期", "听力对话中 put back 后若报出新日期，答题时优先核对更新后的时间。", readListen],
    ["edu-exclude", "be left out of a study", ["be excluded from a study", "be omitted from the research"], "被排除在研究之外", "阅读研究设计时 from 后面是研究范围，主语才是被排除的人或数据。", read],
    ["edu-monitor", "follow a student's progress over time", ["track a learner's progress", "monitor a student's development over time"], "持续跟踪学生进展", "阅读中 over time 标出连续观察，区别于只在学期末做一次评估。", readWrite],
    ["edu-memory", "remember information", ["retain information", "keep information in memory"], "记住信息", "听力谈学习策略时，retain 强调把信息留在记忆里，后续时间词常指保留时长。", allSkills],
    ["edu-aim", "state the aim of a study", ["specify the research objective", "set out the purpose of an investigation"], "说明研究目的", "阅读中为段落选标题时，先区分研究者想知道什么和研究实际发现了什么。", readWrite],
    ["edu-infer", "infer from the evidence", ["draw an inference from the evidence", "deduce from the available evidence"], "根据证据推断", "阅读中 from 引出推断依据，后接的结论若带 may，题干也要保留这层不确定性。", readWrite],
    ["edu-transfer", "apply knowledge in a new setting", ["transfer learning to a new context", "put knowledge to use in an unfamiliar setting"], "在新情境中运用所学", "写作举例时明确原来的学习场景和新的应用场景，才能体现 transfer。", readWrite],
  ]],
  ["城市与交通", [
    ["city-traffic", "roads full of slow-moving traffic", ["congested roads", "roads clogged with traffic"], "交通拥堵的道路", "听力路线题中 congested 描述车流状况，若随后改走另一条路，要及时更新路线。", readListen],
    ["city-renovate", "restore an old building to good condition", ["renovate an old building", "refurbish an ageing building"], "翻新旧建筑", "地图写作中若原建筑仍在，只更新了内部或外观，可用 renovate 描述。", readWrite],
    ["city-move", "move to another city to live", ["relocate to another city", "take up residence in a different city"], "迁居另一座城市", "听力里 relocate 描述居所改变，留意说话者所报的是原居地还是目的地。", allSkills],
    ["city-edge", "at the edge of the city", ["on the urban fringe", "on the outskirts of the city"], "位于城市边缘", "地图题中 outskirts 通常用复数，描述位置时可写 on the outskirts of。", allSkills],
    ["city-commute", "travel to work each day", ["commute to work daily", "make the daily journey to work"], "每天通勤上班", "听力若问单程通勤时间，要核对说话者给的是每一程还是每天来回的总计。", allSkills],
    ["city-peak", "the busiest travel times", ["peak travel periods", "rush hours"], "交通高峰时段", "听力票价说明中 peak 指时段，注意工作日和周末的适用时间可能不同。", readListen],
    ["city-pedestrian", "a route for people on foot", ["a pedestrian route", "a path for pedestrians"], "步行路线", "地图题里 pedestrian 指行人，先确认题目所问的路线是否允许车辆通行。", readListen],
    ["city-affordable", "housing people can afford", ["affordable housing", "housing within people's means"], "人们负担得起的住房", "写作中 affordable 体现房价与支付能力的关系，可说明所指的是哪类住户。", readWrite],
    ["city-punctual", "buses that run on time", ["punctual buses", "bus services that keep to the timetable"], "准点运行的公交车", "听力评价公交时区分准点程度和发车频率，二者常在同一段对话里出现。", readListen],
    ["city-toll", "pay to use a road", ["pay a road toll", "pay a charge for using a road"], "缴纳道路通行费", "听力中 toll 可能按次收取，填金额时连同车型和计费单位一起核对。", readListen],
    ["city-change", "change trains", ["transfer to another train", "switch from one train to another"], "换乘火车", "听力中 change at 后面通常是换乘车站，要与旅程终点区分。", readListen],
    ["city-postpone", "put off a road project", ["postpone a road project", "defer a road project"], "推迟道路工程", "阅读规划公告时，defer 后继续找新的开工时间，判断项目的状态。", readListen],
    ["city-demolish", "knock down a bridge", ["demolish a bridge", "tear down a bridge"], "拆除桥梁", "地图题可用 the bridge was demolished 描述已消失的设施，再单独描述新建部分。", allSkills],
    ["city-density", "an area with many residents per square kilometre", ["a densely populated area", "a district with a high population density"], "人口密度高的地区", "图表阅读中看清单位是每平方公里人数还是总人口，再选择相应的表达。", readWrite],
    ["city-underpass", "walk under the road using a tunnel", ["use a pedestrian underpass", "cross beneath the road through a pedestrian tunnel"], "经地下通道穿过马路", "听力地图中 underpass 指从下方穿过，听到出口位置后再确定行进方向。", readListen],
    ["city-park", "parks open to everyone", ["publicly accessible parks", "parks available for public use"], "对公众开放的公园", "阅读中 public access 说明谁可以进入，入园是否收费需另看票价信息。", readListen],
    ["city-hourly", "a bus that runs once an hour", ["an hourly bus service", "a bus departing at hourly intervals"], "每小时一班的公交", "听力时 once an hour 是发车频率，若问乘车时间应寻找 journey takes 后的数字。", listen],
    ["city-capacity", "enough space for passengers", ["sufficient room for passengers", "adequate passenger space"], "充足的乘客空间", "听力中 enough room 说的是车内空间，题目若问确切座位数还需听具体人数。", readListen],
    ["city-detour", "take a different route to avoid roadworks", ["follow a diversion around roadworks", "take a detour around roadworks"], "绕道避开道路施工", "听力方向题中 diversion 提示路线临时调整，先标施工点，再跟后面的转向。", readListen],
    ["city-reserve", "book a seat beforehand", ["reserve a seat in advance", "make an advance seat reservation"], "提前订座", "听力里 in advance 表示事先，是否必须预约还要听 must 或 recommended。", readListen],
  ]],
  ["健康与心理", [
    ["health-prevent", "prevent illness", ["ward off disease", "avert illness"], "预防疾病", "写作中 ward off 的宾语是要避免的疾病，若证据只支持降低风险，应保留概率限定。", readWrite],
    ["health-pain", "pain that does not go away", ["persistent pain", "pain that continues over time"], "持续不消的疼痛", "阅读中 persistent 描述疼痛的持续状态，判断其严重程度时要另找强度信息。", readListen],
    ["health-stress", "reduce stress", ["alleviate stress", "ease psychological strain"], "减轻心理压力", "议论文中 alleviate 描述程度减轻，可具体说明哪类压力得到缓解。", allSkills],
    ["health-recover", "recover from an illness", ["recuperate from an illness", "regain health after an illness"], "病后康复", "听力中 recovery time 指康复所需时长，若答案问日期，要找恢复活动的时间点。", readListen],
    ["health-sleep", "get too little sleep", ["experience a lack of sleep", "get insufficient sleep"], "睡眠不足", "阅读中睡眠时长和睡眠质量可能分列，too little 指向时长。", allSkills],
    ["health-sedentary", "a lifestyle with little physical activity", ["a sedentary lifestyle", "a physically inactive way of life"], "缺乏身体活动的生活方式", "写作中 sedentary 可修饰 lifestyle 或 job，选词时先明确要描述的对象。", readWrite],
    ["health-diagnose", "identify which illness a patient has", ["diagnose a patient's illness", "determine which condition a patient has"], "诊断患者的疾病", "听力中先出现症状再给诊断，表格若问 condition 应填诊断出的疾病。", readListen],
    ["health-worsen", "make symptoms worse", ["aggravate symptoms", "exacerbate symptoms"], "加重症状", "阅读中 exacerbate 的宾语是原有症状，定位时留意什么因素使它进一步加重。", readWrite],
    ["health-adhere", "stick to a treatment plan", ["adhere to a treatment plan", "follow the prescribed course of treatment"], "遵循治疗方案", "写作中 adhere 后接 to，follow 则直接带方案作宾语。", readWrite],
    ["health-consult", "ask a doctor for advice", ["seek a doctor's advice", "consult a doctor for guidance"], "向医生咨询", "听力预约场景中先分清咨询目的，再记录实际约定的就诊时间。", readListen],
    ["health-infect", "pass an infection to other people", ["transmit an infection to others", "spread an infection to other people"], "把感染传给他人", "阅读中若题目问传播途径，应继续找 by 或 through 引出的方式。", readWrite],
    ["health-vitamin", "a lack of a particular vitamin", ["a deficiency in a specific vitamin", "insufficient levels of a given vitamin"], "某种维生素缺乏", "听力中 deficiency 后常接具体营养素，注意题面是否已给出 vitamin 一词。", readListen],
    ["health-attention", "difficulty staying focused", ["trouble sustaining attention", "difficulty maintaining concentration"], "难以保持专注", "阅读中 sustaining 指持续维持注意力，可据此与分心后重新集中区分。", readListen],
    ["health-routine", "keep a regular sleep schedule", ["maintain consistent sleep times", "follow a regular sleeping pattern"], "保持规律作息", "听力里 regular 说的是作息规律，若问总睡眠时间仍要寻找小时数。", allSkills],
    ["health-worry", "a tendency to worry", ["a disposition to worry", "a propensity to worry"], "容易担忧的倾向", "阅读中 propensity 指更容易出现某种表现，判断题要核对是否写成必然结果。", read],
    ["health-signs", "notice the early signs of illness", ["recognise the first signs of disease", "detect early indications of illness"], "察觉早期病征", "阅读中 first signs 定位最早的征象，确诊日期可能在后文才出现。", readListen],
    ["health-checkup", "book a health check", ["schedule a medical check-up", "arrange a health assessment"], "预约健康检查", "听力里书面预约信息常把动词 check 换成名词 check-up，留意空格的词性。", readListen],
    ["health-water", "drink enough water", ["consume sufficient water", "ensure adequate water intake"], "摄入足够的水", "听力健康记录里 intake 指摄入量，填数值时还要确认记录的是每日还是每次。", readListen],
    ["health-exercise", "exercise regularly", ["engage in regular physical exercise", "exercise on a consistent basis"], "定期锻炼", "写作中 regular exercise 只说明频率，若讨论强度要另加修饰语。", allSkills],
    ["health-exclusion", "feel left out of a group", ["feel socially excluded", "experience a sense of exclusion from a group"], "感到被群体排斥", "听力中说话人用 feel 描述个人感受，配对时应找情绪而非客观人数。", readListen],
  ]],
  ["经济与职场", [
    ["work-shortage", "not enough skilled workers", ["a shortage of skilled labour", "an insufficient supply of skilled workers"], "技术工人不足", "阅读中 labour 作劳动力解时通常不可数，若按人数填空则看题面是否用 workers。", allSkills],
    ["work-pay", "payment for work", ["remuneration for work", "compensation for labour"], "劳动报酬", "阅读招聘材料时 remuneration 指工作的报酬，具体是否含津贴要看列出的条款。", readWrite],
    ["work-merge", "combine two companies into one", ["merge two firms", "unite two businesses into a single company"], "合并两家公司", "阅读企业沿革时 merge 标示合并，注意新公司成立的年份和双方原名。", readWrite],
    ["work-seek", "look for a job", ["seek employment", "search for a position"], "求职", "听力中 seeking employment 指求职状态，是否已有工作邀请要听后续说明。", allSkills],
    ["work-resign", "leave a job voluntarily", ["resign from a position", "choose to step down from a post"], "主动辞职", "阅读人物经历时 voluntarily 提示出于本人意愿，可据此判断离职原因。", readListen],
    ["work-redundant", "lose a job because the role is no longer needed", ["be made redundant", "lose a position through redundancy"], "因岗位取消而失业", "阅读中 redundancy 指岗位不再需要，原因匹配题要看是否提到职位本身被取消。", readListen],
    ["work-inflation", "a general rise in prices over time", ["inflation", "a sustained increase in the overall price level"], "整体物价持续上涨", "图表写作中区分价格水平与通胀率，后者下降时价格水平仍可能上升。", readWrite],
    ["work-demand", "consumer demand falls", ["demand from consumers declines", "there is a drop in consumer demand"], "消费需求下降", "图表题中 demand 的变化与实际销量须按原图指标分别表述。", readWrite],
    ["work-profit", "profit after all expenses", ["net profit", "earnings net of all costs"], "净利润", "阅读中遇到 net 时检查已经扣除的项目，别把销售总额填入净利润一栏。", readWrite],
    ["work-hire", "hire additional staff", ["recruit extra personnel", "take on more employees"], "增聘员工", "听力招聘讨论中 take on 后面若接人，通常表示聘用。", allSkills],
    ["work-parttime", "work fewer than full-time hours", ["work part-time", "be employed on a part-time basis"], "从事非全日制工作", "听力中 part-time 只标明工时性质，每周具体上几天要继续听安排。", readListen],
    ["work-unpaid", "work without pay", ["undertake unpaid work", "perform work without remuneration"], "无偿工作", "阅读岗位说明时 unpaid 修饰工作报酬，是否报销交通费可另有说明。", readListen],
    ["work-tax", "income after tax", ["after-tax income", "income net of tax"], "税后收入", "图表题中 after tax 只说明税款已扣除，题面若有其他扣除项要逐项确认。", readWrite],
    ["work-founder", "someone who starts a business", ["a business founder", "a person who sets up an enterprise"], "企业创办者", "阅读人物配对时区分创办者和后来的管理者，按创立时间核对姓名。", readListen],
    ["work-fund", "provide money for a project", ["finance a project", "provide funding for a venture"], "为项目出资", "写作中 finance 作及物动词时直接接项目，名词 funding 后常接 for。", readWrite],
    ["work-borrow", "borrow money", ["take out a loan", "obtain funds on loan"], "借入资金", "听力金融场景中 borrow 从借入者角度说，先辨明谁提供资金再填人物。", readListen],
    ["work-savings", "use money saved earlier", ["draw on savings", "use accumulated savings"], "动用积蓄", "阅读中 draw on 后若接 savings，指使用已有储蓄，时间线从过去积累接到当前支出。", readListen],
    ["work-equal", "earn the same amount", ["earn equal sums", "have identical earnings"], "挣得同样多", "图表写作中比较收入前要核对计酬周期，同样的时薪未必对应同样的年收入。", readWrite],
    ["work-output", "a rise in output per worker", ["a gain in productivity measured per employee", "an increase in production per worker"], "人均产出上升", "图表题中 per worker 限定分母，写概述时要把它与企业总产量分开。", readWrite],
    ["work-rivals", "lose customers to competitors", ["see customers defect to rival firms", "lose customers as they switch to competing firms"], "顾客转向竞争对手", "阅读中 lose customers to 后接吸引顾客的一方，定位时别把双方企业调换。", readWrite],
  ]],
  ["社会与文化", [
    ["soc-tradition", "keep a tradition alive", ["preserve a custom", "maintain a cultural tradition"], "延续传统", "写作中用 preserve 描述习俗的延续，可用具体实践说明传统如何保留下来。", readWrite],
    ["soc-divide", "the gap between rich and poor", ["the divide between rich and poor", "the disparity between the wealthy and the poor"], "贫富差距", "阅读中 disparity 后常用 between 引出比较双方，配图时确认衡量的是收入还是财富。", readWrite],
    ["soc-mainstream", "widely accepted views", ["mainstream opinions", "generally accepted beliefs"], "主流观点", "阅读中 mainstream 限定普遍接受程度，判断题出现 everyone 时要重新核对范围。", readWrite],
    ["soc-oral", "pass stories down by word of mouth", ["transmit stories through oral tradition", "hand down stories orally"], "口头传承故事", "听力中 by word of mouth 表示口头传播，若题目问故事如何传承，要关注传播媒介。", readListen],
    ["soc-language", "switch between languages in conversation", ["alternate between languages while speaking", "change from one language to another during a conversation"], "交谈时切换语言", "阅读双语社群材料时，留意说话者何时切换语言以及谈话对象是谁。", readListen],
    ["soc-diversity", "people from different cultural backgrounds", ["people of diverse cultural origins", "individuals from a range of cultures"], "来自不同文化背景的人", "写作中 diverse 描述群体的构成，可接一个具体例子说明交流发生的场合。", readWrite],
    ["soc-volunteer", "give one's time freely to help others", ["volunteer one's time to help others", "offer one's services voluntarily to help others"], "自愿投入时间帮助他人", "听力志愿服务场景中先听清可投入的时段，再对应需要协助的活动。", readListen],
    ["soc-ageism", "treat people unfairly because of their age", ["discriminate on the basis of age", "subject people to age discrimination"], "因年龄而歧视他人", "阅读中 on the basis of 后面的属性标明差别对待的依据。", readWrite],
    ["soc-festival", "take part in a festival", ["participate in a festival", "join in a festival"], "参与节庆活动", "听力中 take part in 表示实际参与，节目单若区分表演者和观众，需听清具体角色。", readListen],
    ["soc-free", "free entry", ["admission without charge", "complimentary admission"], "免费入场", "听力票务说明里 free entry 只涉及门票，特别展和导览可能另报价格。", readListen],
    ["soc-access", "make an exhibition accessible to everyone", ["provide universal access to an exhibition", "ensure everyone can access an exhibition"], "让所有人都能参观展览", "阅读中 accessibility 可能涉及时间、设施或语言，具体措施要回到原文定位。", readWrite],
    ["soc-norms", "accepted rules about how to behave", ["established norms of conduct", "accepted standards of behaviour"], "公认的行为规范", "阅读中 norms 常描述社群默认的做法，若题干称其为法律规定要再查证据。", readWrite],
    ["soc-compromise", "reach a compromise", ["find middle ground", "strike a compromise"], "达成折中方案", "听力讨论中各方修改原先要求后才可能出现 compromise，可重点听最终约定。", allSkills],
    ["soc-prevalence", "become less common", ["decline in prevalence", "become less widespread"], "变得不那么普遍", "写作中 less common 是相对变化，即便某习俗仍常见，也可能比过去少见。", readWrite],
    ["soc-cohort", "people born in the same period", ["members of the same birth cohort", "individuals born during the same time interval"], "同一时期出生的人群", "阅读研究时先找研究者划定的出生年份，cohort 的边界由该研究定义。", read],
    ["soc-belong", "a feeling of belonging to a group", ["a sense of group membership", "a feeling of being part of a community"], "群体归属感", "阅读中 a sense of 表明个人感受，实际登记为成员和自觉属于群体要分别判断。", readWrite],
    ["soc-memory", "to mark the anniversary of an event", ["to commemorate an event on its anniversary", "to observe the anniversary of an event"], "纪念事件周年", "听力节庆介绍中先记原事件年份，再确认说话者问的是哪一周年。", readListen],
    ["soc-consult", "ask residents for their views", ["consult local residents", "seek the opinions of the local community"], "征求当地居民意见", "阅读中 consult 表示征求意见，最终是否采纳这些意见还要看决策段落。", allSkills],
    ["soc-generations", "passed down within a family", ["handed down through generations of a family", "transmitted from one family generation to the next"], "在家族内代代相传", "阅读中传承的对象可能是手艺、物品或故事，先找被动结构的主语。", read],
    ["soc-equity", "share resources fairly", ["distribute resources equitably", "allocate resources in a fair manner"], "公平分配资源", "议论文中 equitably 强调公平，应写清依据是实际需要、贡献还是其他标准。", readWrite],
  ]],
];

export const SYNONYM_TOPICS = sections.map(([topic]) => topic);
export const SYNONYM_GROUPS = sections.flatMap(([topic, rows]) => rows.map(
  ([id, stem, paraphrases, zh, note, skills]) => ({ id, topic, stem, paraphrases, zh, note, skills }),
));

// Editorial exclusions apply across topics as well as within a single topic.
// A phrase may belong to several sets, e.g. receiving finance and borrowing it.
const relatedMeanings = [
  ["logic-cause", "logic-contribute", "logic-consequence"],
  ["logic-plunge", "soc-prevalence", "work-demand", "tech-electricity", "health-stress"],
  ["logic-climb", "work-output", "work-inflation", "env-drought", "tech-accuracy", "tech-speed"],
  ["logic-coincide", "tech-concurrent"],
  ["logic-require", "logic-depend", "env-fossil", "edu-required", "edu-entry"],
  ["logic-evidence", "edu-corroborate", "edu-infer"],
  ["logic-contrast", "logic-dispute", "logic-concession"],
  ["logic-usually", "logic-mainly", "soc-mainstream"],
  ["logic-exception", "edu-exclude", "health-exclusion"],
  ["logic-before", "city-reserve", "health-checkup"],
  ["logic-steady", "health-routine"],
  ["env-protect", "env-reforest", "soc-tradition", "tech-confidential", "health-prevent"],
  ["env-harm", "env-habitat", "health-worsen", "city-demolish"],
  ["env-exhaust", "env-scarcity", "work-shortage", "health-vitamin", "health-sleep"],
  ["env-absorb", "health-water"],
  ["env-emit", "tech-transmit", "health-infect"],
  ["env-detect", "tech-fault", "health-diagnose", "health-signs", "edu-examine", "edu-monitor"],
  ["env-erosion", "env-habitat"],
  ["env-night", "health-routine", "health-sleep"],
  ["env-flood", "logic-before", "city-reserve"],
  ["env-cap", "tech-electricity"],
  ["tech-devise", "tech-advance", "tech-speed", "tech-accuracy"],
  ["tech-replace", "tech-outdated", "soc-language", "city-change"],
  ["tech-access", "soc-access", "city-park", "soc-free"],
  ["tech-prototype", "edu-repeat", "edu-examine"],
  ["tech-failure", "tech-fault"],
  ["tech-backup", "edu-repeat", "edu-memory", "soc-tradition"],
  ["tech-assemble", "work-merge"],
  ["tech-transmit", "soc-oral", "soc-generations", "edu-transfer"],
  ["edu-data", "soc-consult"],
  ["edu-foster", "edu-practice", "edu-transfer"],
  ["edu-aid", "work-fund", "work-borrow"],
  ["edu-peers", "soc-cohort"],
  ["edu-deadline", "city-postpone"],
  ["edu-dropout", "work-resign", "work-redundant"],
  ["city-traffic", "city-peak", "city-density"],
  ["city-pedestrian", "city-underpass", "city-detour"],
  ["city-punctual", "city-hourly", "health-routine"],
  ["city-commute", "city-move", "city-change", "city-detour"],
  ["city-affordable", "soc-free", "city-toll"],
  ["city-capacity", "city-traffic", "city-density"],
  ["health-consult", "soc-consult", "health-checkup"],
  ["health-exercise", "health-sedentary"],
  ["health-stress", "health-worry", "health-attention"],
  ["health-exclusion", "soc-belong", "soc-ageism"],
  ["work-pay", "work-tax", "work-equal", "work-unpaid", "work-profit"],
  ["work-unpaid", "soc-volunteer", "soc-free"],
  ["work-seek", "work-hire"],
  ["work-borrow", "work-savings", "work-fund"],
  ["work-equal", "soc-divide", "soc-equity"],
  ["soc-tradition", "soc-oral", "soc-generations", "soc-memory"],
  ["soc-mainstream", "soc-norms", "soc-prevalence"],
  ["soc-compromise", "soc-equity"],
];

const incompatible = new Map(SYNONYM_GROUPS.map(({ id }) => [id, new Set([id])]));
for (const family of relatedMeanings) {
  for (const id of family) {
    for (const other of family) incompatible.get(id).add(other);
  }
}

export function canShareSynonymBoard(firstId, secondId) {
  return incompatible.has(secondId) && incompatible.has(firstId) && !incompatible.get(firstId).has(secondId);
}

function shuffled(items, rng) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Prefer unseen then least recently seen groups. With exclusions, a greedy draw
// can strand an otherwise eligible group; backtrack to fill all six slots.
function selectSix(pool, chosen = [], start = 0) {
  if (chosen.length === 6) return chosen;
  for (let i = start; i <= pool.length - (6 - chosen.length); i++) {
    const item = pool[i];
    if (chosen.every(({ id }) => canShareSynonymBoard(id, item.id))) {
      const result = selectSix(pool, [...chosen, item], i + 1);
      if (result) return result;
    }
  }
  return null;
}

export function createSynonymBoard({ topic = "", recentIds = [], rng = Math.random } = {}) {
  const candidates = topic ? SYNONYM_GROUPS.filter(group => group.topic === topic) : SYNONYM_GROUPS;
  const lastSeen = new Map(recentIds.map((id, i) => [id, Math.floor(i / 6)]));
  const pool = shuffled(candidates, rng).sort((a, b) => (lastSeen.get(a.id) ?? -1) - (lastSeen.get(b.id) ?? -1));
  const previousBoard = new Set(recentIds.slice(-6));
  const unseen = pool.filter(({ id }) => !lastSeen.has(id));
  const chosen = selectSix(unseen) || selectSix(pool.filter(({ id }) => !previousBoard.has(id))) || selectSix(pool);
  if (!chosen) throw new RangeError("Cannot build a six-pair board for topic: " + topic);
  const left = chosen.map(({ id, stem }) => ({ id, stem }));
  const right = shuffled(chosen.map(({ id, paraphrases }) => ({
    id, phrase: paraphrases[Math.floor(rng() * paraphrases.length)],
  })), rng);
  if (right.every(({ id }, i) => id === left[i].id)) right.push(right.shift());
  return { left, right };
}

export function createSynonymScore() {
  return { correct: 0, tries: 0, combo: 0, bestCombo: 0, missedIds: [] };
}

export function scoreSynonymMatch(score, leftId, rightId) {
  const correct = leftId === rightId;
  const combo = correct ? score.combo + 1 : 0;
  return {
    correct: score.correct + Number(correct),
    tries: score.tries + 1,
    combo,
    bestCombo: Math.max(score.bestCombo, combo),
    missedIds: correct || score.missedIds.includes(leftId) ? score.missedIds : [...score.missedIds, leftId],
  };
}

export function synonymAccuracy({ correct, tries }) {
  return tries ? Math.round(correct * 100 / tries) : 0;
}
