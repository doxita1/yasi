// Original IELTS-style exercises. "turn" indexes the spoken evidence; alternatives include only equivalent answers.
import { tedListeningSets } from "./ted-listening.js";
import { mockListeningSets } from "./input-listening-mocks.js";
import { wave46Part12Sets } from "./input-listening-wave46-part12.js";
import { wave46Part34Sets } from "./input-listening-wave46-part34.js";
import { gap, mc } from "./input-listening-questions.js";
const match = (prompt, options, index, turn, explanation) => ({
  ...mc(prompt, options, index, turn, explanation),
  kind: "match",
});
const purpose = [
  "reduces disturbance",
  "protects volunteers",
  "maintains reliable records",
  "replaces an old building",
];
const design = [
  "kept unchanged",
  "modified after a pilot",
  "dropped from the investigation",
];
const factors = [
  "expense",
  "inconsistent definitions",
  "participant behaviour",
  "short observation window",
  "selection bias",
];
const marketPlan = {
  title: "Westgate Market Hall",
  rows: [
    ["A", "Clock tower", "B"],
    ["C", "Fountain", "D"],
    ["E", "South gate", "F"],
  ],
};
const sourceLimits = [
  "Several accounts trace back to a single source",
  "A label survived a change in local activity",
  "Commercial interests affected what was recorded",
  "A physical reference point had shifted position",
];
const labelMarketPlan = (facility, answer, turn, explanation) => ({
  kind: "map",
  prompt: facility,
  options: ["A", "B", "C", "D", "E", "F"],
  answer,
  turn,
  explanation,
  plan: marketPlan,
});
const set = (id, part, title, subtitle, turns, questions) => ({
  id,
  part,
  title,
  subtitle,
  turns,
  questions,
});
export const listeningSets = [
  set(
    "estuary",
    2,
    "河口保护区的新志愿者",
    "听出临时改动、路线限制与各项规定的真正目的。",
    [
      [
        "Guide",
        "Welcome to Haversham Estuary. I usually give this briefing by the ticket office, but since the refurbishment began we have been meeting in the education studio. A little later we will walk down to the reserve itself. If the fire alarm sounds while we are here, by the way, go straight out to the bicycle shelter. That is our assembly point; the car park on the old plan is being used by construction vehicles.",
      ],
      [
        "Guide",
        "You probably noticed the wide wooden boardwalk beside the entrance. It was originally paid for out of the access budget, so people assume it was put there for wheelchair users. In fact that stretch of path was already accessible. Its real purpose is to stop people drifting onto the salt marsh and disturbing nesting birds. Only the raised section beyond it is closed when the tide comes in.",
      ],
      [
        "Guide",
        "There is a separate rule for the hide. We do want someone to check it after the last visitor leaves. Years ago you signed a sheet to say it was empty. Now work in pairs, even if you know the building well. People have slipped on those steps, so it is your own safety we have in mind. For the same reason, the first-aid bag is kept by the entrance to the hide, not where we store the binoculars.",
      ],
      [
        "Guide",
        "When you are on a counting shift, write down where you stood before you start counting. A bird seen from one muddy corner might also be visible from the next one. Without the location, our totals can be ridiculously high. This little entry on your sheet lets the researchers spot a possible duplicate. We ask for a grid reference rather than the local place name, which different volunteers spell in different ways.",
      ],
      [
        "Guide",
        "People often ask what they should bring for the monthly survey. There will be maps and pencils waiting for you, and plenty of spare jackets. What the centre cannot lend you is a torch. Please bring one, even on a bright morning. We look underneath the landing stage, and it can be quite dark in there.",
      ],
      [
        "Guide",
        "We used to finish at noon. That made it almost impossible to observe the second flock that feeds when the water drops, so the survey will now run until half past one. You need not stay for lunch. If you live some distance away and want the minibus back, tell the coordinator before Friday, not when you arrive on Saturday.",
      ],
      [
        "Guide",
        "For your first three shifts you are welcome to shadow any experienced volunteer except the person at the information desk. Visitors assume anyone behind that desk can answer questions about tides, and a wrong answer can have consequences. After the third shift, arrange a short review with the volunteer coordinator. Please bring your field notebook, not the printed handbook. The coordinator wants to talk about what you actually noticed.",
      ],
      [
        "Guide",
        "Finally, keep your visitor badge clipped to your jacket today. Next month you may see a staff pass advertised in the newsletter. That is for paid employees; volunteers will continue using the same badge. If it goes missing, report it to reception before you leave.",
      ],
    ],
    [
      gap(
        "The emergency assembly point is the _____.",
        "bicycle shelter",
        2,
        0,
        "旧图上的停车场已被施工车辆占用；ticket office 是旧集合地点。",
      ),
      match(
        "The wooden boardwalk",
        purpose,
        0,
        1,
        "无障碍经费是资金来源；实际目的是保护筑巢鸟类。",
      ),
      match(
        "The two-person hide check",
        purpose,
        1,
        2,
        "两人同行针对湿滑台阶和人员安全。",
      ),
      match(
        "Recording the observation position",
        purpose,
        2,
        3,
        "同一只鸟可能从不同角度被重复记录。",
      ),
      gap(
        "Record a _____ instead of the local place name.",
        "grid reference",
        2,
        3,
        "地点名称拼法不一；表格需要统一的坐标编号。",
      ),
      gap(
        "Each survey volunteer must bring a _____.",
        "torch",
        1,
        4,
        "地图、铅笔和外套可借。即使天亮也须自备照明。",
      ),
      mc(
        "Why has the survey been extended?",
        [
          "To include a later feeding period",
          "To provide a longer lunch break",
          "To make the minibus cheaper",
        ],
        0,
        5,
        "延时与退潮后的第二群鸟有关，午饭和班车是另外两件事。",
      ),
      gap(
        "Request a minibus place before _____.",
        "Friday",
        1,
        5,
        "Saturday 是活动当天，提前告知的截止点是 Friday 之前。",
      ),
      mc(
        "Why are beginners kept away from the information desk?",
        [
          "They need more practice selling tickets",
          "Giving inaccurate advice could be dangerous",
          "There is too little desk space",
        ],
        1,
        6,
        "访客会误以为新人能准确解答潮汐问题。",
      ),
      gap(
        "Bring a _____ to the post-shadowing review.",
        "field notebook",
        2,
        6,
        "handbook 被明确排除，负责人要了解实际观察。",
      ),
    ],
  ),
  set(
    "canopy",
    3,
    "实地抽样为什么失真",
    "学生用一项校园树荫调查讨论抽样、混杂变量与预测。",
    [
      [
        "Leah",
        "Our proposal says we are comparing the cooling effect of trees in the two courtyards. I still think the central square is the convenient control. We can get to it in three minutes.",
      ],
      [
        "Owen",
        "Convenient, yes, but the science block throws a shadow over it by mid-afternoon. A low reading there could be caused by the building rather than the trees. The sports yard has no high buildings around it. It faces the same direction as the garden, too. Shall we use the sports yard as the control, then?",
      ],
      [
        "Leah",
        "All right. I recorded a temperature every ten minutes in the pilot. Our lecturer suggested every five, which sounded more precise. When I checked the log, though, moving the sensor and waiting for it to settle took nearly six minutes. So ten minutes is the interval we can actually repeat.",
      ],
      [
        "Owen",
        "And the sensor height? We originally put it at roughly waist level. That was fine until somebody taller took a turn. After the trial we fixed a mark on each pole, one metre above the paving. The mark matters more than the exact height because everyone now measures at the same level.",
      ],
      [
        "Leah",
        "What about the photographs? I had planned to estimate leaf cover from them. Even with the same camera, a patch of white cloud can look like a gap in the canopy. We cannot separate cloud from empty sky consistently. I would leave photographs out altogether and describe the canopy in our discussion instead.",
      ],
      [
        "Owen",
        "Agreed. We should keep the wind reading, though. You suggested doubling the number of readings, but we used the same sheltered position and the results barely varied. The pilot gives us no reason to change that part of the method.",
      ],
      [
        "Leah",
        "I have been thinking about the questionnaire as well. If we stop the first twenty people coming out of the library, we mostly reach students who work indoors. I do not mind having a small sample so much as having the wrong sort of sample. We should approach every fifth person at the crossing, whichever direction they are going.",
      ],
      [
        "Owen",
        "That should help. Instead of asking whether a place feels comfortable, could we ask people to choose between two photographs? Actually, we have just agreed not to rely on photographs. Better to ask for a number on a comfort scale. We can print the two ends on a card, so a seven means much the same thing to everyone.",
      ],
      [
        "Leah",
        "For the presentation, shall we show average temperatures in a table? A single average will hide the hour when the two sites start to diverge. I would use a line graph, with both sites on the same axes. The table of raw measurements can go in the appendix.",
      ],
      [
        "Owen",
        "One last point: say our garden really is cooler. We must not claim that planting trees will produce the same reduction in every part of the city. We observed two sites over a short period. We can identify a local association, but we have no experiment that establishes a general causal effect.",
      ],
    ],
    [
      gap(
        "The students select the _____ as their control site.",
        "sports yard",
        2,
        1,
        "central square 虽然方便，但建筑阴影会混淆结果。",
      ),
      mc(
        "Why do they reject a five-minute interval?",
        [
          "The lecturer advised against it",
          "The equipment cannot be repositioned and settled in time",
          "The temperature never changes that quickly",
        ],
        1,
        2,
        "五分钟是教师建议；试测显示设备准备要接近六分钟。",
      ),
      match(
        "Height of the temperature sensor",
        design,
        1,
        3,
        "试测发现不同人腰部高度不一致，随后在杆上做了固定标记。",
      ),
      match(
        "Estimating leaf cover from photographs",
        design,
        2,
        4,
        "无法稳定区分白云与树冠空隙，因此弃用照片。",
      ),
      match(
        "Wind measurement procedure",
        design,
        0,
        5,
        "提到加倍但未采用；现有数据的变化很小。",
      ),
      mc(
        "What concerns Leah most about recruiting outside the library?",
        [
          "Too few volunteers will agree",
          "It overrepresents a particular group of students",
          "People may give dishonest answers",
        ],
        1,
        6,
        "关键是样本偏向室内学习者，而非数量小。",
      ),
      gap(
        "At the crossing they will approach every _____ person.",
        "fifth",
        1,
        6,
        "抽取的是每第五人，包含两个行进方向。",
        ["5th"],
      ),
      gap(
        "Participants will give a number on a _____.",
        "comfort scale",
        2,
        7,
        "照片比较仅是短暂设想，最后决定使用舒适度量表。",
      ),
      gap(
        "Both sites will be shown together on a _____.",
        "line graph",
        2,
        8,
        "原始表格会放附录，主要展示用线图看分化时点。",
      ),
      mc(
        "Which conclusion is justified?",
        [
          "New planting will cool any urban site",
          "The sample establishes a universal cause",
          "The two local sites showed an association",
        ],
        2,
        9,
        "两个场地、短观察期支持局部联系，不能证明普遍因果。",
      ),
    ],
  ),
  set(
    "commuter",
    3,
    "通勤调查中的证据与偏差",
    "区分参与者行为、定义差异、招募偏差及研究者的最后决定。",
    [
      [
        "Mina",
        "I thought we could introduce the report by saying cheaper fares persuaded commuters to switch to the new tram. The passenger count rose the same week that the discount started.",
      ],
      [
        "Daniel",
        "It did, but the eastbound bridge was closed for repairs that week as well. Some drivers had very little choice. We could say the two events coincided, but we cannot tell which one did the persuading. Let us make that limitation explicit in the opening paragraph.",
      ],
      [
        "Mina",
        "For the travel diaries, the problem only became obvious when I looked at the comments. Once people started writing down every trip, a few combined errands that they would normally make separately. Our method seems to have changed the behaviour we were trying to describe.",
      ],
      [
        "Daniel",
        "The ticket data had a different difficulty. It counted a transfer between two tram lines as two journeys, whereas the diary counted it as one. Neither count is necessarily wrong. Until we agree what a journey is, comparing the numbers is meaningless.",
      ],
      [
        "Mina",
        "And the website survey? The form was open all month, so I would not call timing the central problem. The link appeared in the tram operator’s newsletter, which meant existing tram users were far more likely to see it than regular drivers.",
      ],
      [
        "Daniel",
        "Our tutor said that recruiting at the petrol station might help. I went there on Tuesday, and the manager was willing, provided we did not interrupt customers while they were paying. So we can put a sign by the exit. Offering a free ticket for the tram would attract a very particular sort of person; we decided on a supermarket voucher instead.",
      ],
      [
        "Mina",
        "On the question about delays, I wrote typical travel time, but typical could mean the quickest trip somebody remembers. Ask for the most recent weekday trip. We exclude weekends because the reduced timetable is a different service. We can ask about unusual delays in a separate box.",
      ],
      [
        "Daniel",
        "Good. There is another problem with our cost figure. We included the overnight parking charge, which hardly anyone in the sample actually pays, and left out the walk from the car park. Remove the charge. We can report walking time separately, without turning it into a money value.",
      ],
      [
        "Mina",
        "How shall we compare neighbourhoods? A map would look impressive. But for a street with only two respondents, a reader could almost identify them. Use district totals, even though that sacrifices geographical detail. In an academic report that feels like the more responsible choice.",
      ],
      [
        "Daniel",
        "As for the written conclusion, our pilot was intended to check whether people could complete the questions. We did not set it up to forecast passenger numbers. If the revised questionnaire works, the transport office might fund a larger study next term. For now, send the office a methods note rather than a forecast.",
      ],
    ],
    [
      mc(
        "Why will the opening claim be qualified?",
        [
          "The discount started later than reported",
          "Bridge repairs offer another explanation",
          "Passengers gave contradictory fares",
        ],
        1,
        1,
        "票价优惠与东行桥封闭同时发生，客流变化有另一解释。",
      ),
      match(
        "Travel diaries",
        factors,
        2,
        2,
        "记日记让人主动合并行程，属于测量改变行为。",
      ),
      match(
        "Ticket counts compared with diaries",
        factors,
        1,
        3,
        "两种数据对换乘算一趟还是两趟有不同定义。",
      ),
      match(
        "Newsletter recruitment",
        factors,
        4,
        4,
        "链接主要触达已有乘客，产生招募偏差。",
      ),
      gap(
        "The petrol station will display a sign by the _____.",
        "exit",
        1,
        5,
        "经理允许招募，但顾客付款时不能被打扰。",
      ),
      gap(
        "The chosen incentive is a _____.",
        "supermarket voucher",
        2,
        5,
        "免费电车票会吸引特定人群，因此未采用。",
      ),
      gap(
        "Record the most recent _____ trip.",
        "weekday",
        1,
        6,
        "原议的 typical 被换成最近工作日；周末班次不同。",
      ),
      mc(
        "How will walking time be treated?",
        [
          "It will be excluded with overnight parking",
          "It will be converted into a cash cost",
          "It will be reported as a separate measure",
        ],
        2,
        7,
        "只删除停车费；步行时间会单列，不折算为钱。",
      ),
      gap(
        "For privacy, the map data will be aggregated into _____.",
        "district totals",
        2,
        8,
        "小街道仅两名受访者，公开过细数据可能暴露身份。",
      ),
      gap(
        "The transport office should initially receive a _____.",
        "methods note",
        2,
        9,
        "试点检验问卷能否顺利填写，无法支持客流预测。",
      ),
    ],
  ),
  set(
    "conservation",
    4,
    "纸本文物如何悄然变色",
    "从一段专业讲座捕捉材料机理、控制条件及研究结论的边界。",
    [
      [
        "Lecturer",
        "When a museum paper turns brown, visitors tend to blame its age. Age tells us how long reactions have had to occur, not what sets them off. Consider two sheets printed in the same year. The expensive one might still be pale, while a cheap newspaper has become brittle. In much nineteenth-century newsprint the difference comes down to lignin, a substance retained when wood is ground mechanically.",
      ],
      [
        "Lecturer",
        "Cellulose gives a sheet much of its strength. Lignin, by contrast, can react with oxygen and form coloured compounds. The process becomes visible first on exposed edges. Early conservators sometimes treated that edge darkening as evidence that an entire book was equally damaged. Open the volume, however, and the inner margin may tell a quite different story.",
      ],
      [
        "Lecturer",
        "To investigate light exposure, our laboratory cut strips from the same sheet. Some went beneath a lamp, while others went into a dark box. We did not rely on a second sheet as a control, even from the same manufacturer: its original composition could be slightly different. The box was kept beside the lamp so that temperature, at least, remained comparable.",
      ],
      [
        "Lecturer",
        "At first we used a colour chart and asked observers to select the closest shade. On cloudy afternoons different people gave quite different judgements. The instrument that replaced the chart was a reflectance meter. It records how much incident light comes back from the surface, providing a numerical reading that can be repeated without asking someone to name a colour.",
      ],
      [
        "Lecturer",
        "What surprised us was the effect of putting the sheets back into darkness. Some of the colour change was lost within a few hours. It would be tempting to call that recovery, but the strength test showed no comparable improvement. A paler appearance is therefore a poor guide to the mechanical condition of a sheet.",
      ],
      [
        "Lecturer",
        "Museums commonly regulate the brightness of individual lamps. We also need to consider how long the object remains under them. Exposure depends on duration as well as intensity. Halving the light level while doubling the display period is unlikely to bring the benefit a curator expects. The figure we monitor is the cumulative dose across the entire exhibition.",
      ],
      [
        "Lecturer",
        "Humidity complicates the picture again. A sudden rise lets fibres absorb water and expand. If a watercolour is stuck firmly to a rigid board, the sheet cannot expand evenly. The resulting stress may cause a tear. Our mount therefore uses paper hinges. They hold the work in place but allow a small amount of movement.",
      ],
      [
        "Lecturer",
        "One might now propose rotating vulnerable works between display and storage. Rotation can reduce exposure for any single sheet, but it does not reverse damage already done. For especially fragile items we exhibit a facsimile and keep the original available for supervised study. Printing another copy is relatively easy; presenting it without a label would be misleading.",
      ],
      [
        "Lecturer",
        "Finally, do not read our measurements as a universal timetable for replacing every paper object. We tested one paper under controlled conditions. A prudent next step is to test several paper types with the same method. Only then can we see which findings transfer, and which depend on the preparation of the original sheet.",
      ],
    ],
    [
      gap(
        "Ground-wood newsprint typically retains _____.",
        "lignin",
        1,
        0,
        "此处要求写保留下来的物质，不是下一段所说的纤维素。",
      ),
      gap(
        "Darkening can initially be seen on the _____.",
        "exposed edges",
        2,
        1,
        "inner margin 是书内侧的对照情况，非最先可见处。",
      ),
      mc(
        "Why were strips from a single sheet used?",
        [
          "To avoid variation in the starting material",
          "To increase the number of manufacturers",
          "To make the light level identical",
        ],
        0,
        2,
        "同一厂家不同纸张也可能成分不同。",
      ),
      gap(
        "The dark box was positioned to control _____.",
        "temperature",
        1,
        2,
        "箱子控制光照；摆在灯旁是为保持温度可比。",
      ),
      gap(
        "A _____ replaced judgements using a colour chart.",
        "reflectance meter",
        2,
        3,
        "该仪器测反射回来的光，给出可重复数值。",
      ),
      mc(
        "What did the strength test establish?",
        [
          "Darkness restored the internal fibres",
          "An improvement in colour did not imply greater strength",
          "Colour change was always permanent",
        ],
        1,
        4,
        "褪去部分颜色后强度没有同步恢复。",
      ),
      gap(
        "The figure monitored throughout an exhibition is the _____.",
        "cumulative dose",
        2,
        5,
        "累计光照量同时取决于亮度和时长。",
      ),
      gap(
        "A flexible mount uses _____.",
        "paper hinges",
        2,
        6,
        "刚性板限制纸张膨胀；纸铰链允许微小活动。",
      ),
      gap(
        "The museum displays a _____ for particularly fragile works.",
        "facsimile",
        1,
        7,
        "展厅使用复制品，原件保留给监督下的研究。",
      ),
      mc(
        "Which next step does the lecturer support?",
        [
          "Replacing all objects on a fixed timetable",
          "Changing lamp type before repeating the original test",
          "Repeating the procedure on other types of paper",
        ],
        2,
        8,
        "结论仅来自一种纸，下一步检验能否迁移至其他纸种。",
      ),
    ],
  ),
  set(
    "homestay",
    1,
    "寄宿家庭入住登记",
    "填写入住记录，核实姓氏拼法、可退押金、取钥匙地点和房客的要求。",
    [
      ["Host", "Riverside Homestays, Martin speaking. I have the reservation from your language school in front of me. Could we go through it together? The school sent me two names and I want to make sure I put the right one on the room list."],
      ["Guest", "Of course. I'm Hazel Marlow. That's M, A, R, L, O, W. There's no E on the end. The other name on the form is my teacher's. She's the one who made the enquiry, but she'll be staying at the school."],
      ["Host", "Thank you, Hazel. I've got a note here saying that your course ends in October. Is that also the month when you'll need the room, or are you coming out a little earlier?"],
      ["Guest", "I'll arrive in September. My classes start on the last Monday of that month. I'd like the weekend before that to find my way around. My sister visited you in August and said the town was quite busy then."],
      ["Host", "It was. Now, there are two rooms available. The one at the front gets lovely morning light but faces the road. The one at the back looks over the garden. They're both upstairs and the beds are the same size."],
      ["Guest", "The garden, please. I usually have classes in the mornings anyway and I'll be studying in my room in the evenings. Does the weekly rent cover any meals? My teacher thought it included dinner."],
      ["Host", "It covers breakfast. You're welcome to use the kitchen in the evening, but we don't provide a cooked dinner. You pay the first week's rent when you arrive. To hold the room we also ask for a deposit. It used to be 40 pounds, but we now take 45 pounds and give it back when you leave."],
      ["Guest", "That's fine. I can pay the deposit this afternoon. My parents offered to send a cheque for me, but by the time it reaches you the room might be gone. What's the best way to pay from here?"],
      ["Host", "A bank transfer, please. I'll send you the details. When you arrive, someone is normally here to meet you. Unfortunately I'll be at a school event that afternoon, so I'll leave your key in an envelope at the bakery next door. It stays open much later than the post office."],
      ["Guest", "I know the place from my sister's photos. One other thing. I'm bringing a folding bicycle. She said there was space in the garage last summer. Would that still be all right?"],
      ["Host", "We're having work done in there. There's a shed with a proper lock behind the house, so put it in the shed instead. As for your room, we provide the sheets and there's a spare blanket in the cupboard. The only things we ask guests to bring for the bathroom are towels."],
      ["Guest", "Good, I'll pack some. And for the breakfast form, I eat eggs and cheese. My sister avoids both, so don't copy her list! The only thing I'd like you to leave off my plate is mushrooms."],
      ["Host", "I'll make a note of that. If the train is delayed on the day, could you send a text message? I can read it during the school event. The signal inside the hall is too poor for a phone call and I won't have my email open."],
      ["Guest", "Yes, I'll put your mobile number in my phone now. Thanks for sorting everything out. I'm looking forward to meeting you."],
    ],
    [
      gap("Guest's surname: Hazel _____", "Marlow", 1, 1, "房客先报姓名，再逐字母拼出 M-A-R-L-O-W，并提醒结尾没有 e。"),
      gap("Month of arrival: _____", "September", 1, 3, "课程在十月结束，姐姐八月来过，房客本人九月到达。"),
      gap("Requested room: overlooks the _____", "garden", 1, 5, "选房时房客用 The garden, please 确认选择；面向道路的是另一间。"),
      gap("Meal included in the weekly rent: _____", "breakfast", 1, 6, "老师以为包含晚餐。房东说明租金含早餐，晚餐可自行做。"),
      { ...gap("Refundable deposit in pounds: _____", "45", 1, 6, "40 英镑是旧押金，now take 后的 45 才是现行金额。"), numberOnly: true },
      gap("Method for paying the deposit: _____", "bank transfer", 2, 8, "父母建议寄支票，房东确认通过银行转账付押金。"),
      gap("Collect the room key from the _____", "bakery", 1, 8, "钥匙放在隔壁面包店的信封里；邮局仅用于比较打烊时间。"),
      gap("Bicycle storage at the house: the _____", "shed", 1, 10, "车库正在施工，房东让她改用房子后面可以上锁的棚屋。"),
      gap("Bathroom items to bring: _____", "towels", 1, 10, "床单和备用毯都已备好，要自带的是毛巾；items 提示复数。"),
      mc("How should Hazel let the host know if her train is late?", ["Make a phone call", "Send an email", "Send a text message"], 2, 12, "房东开会期间可以看短信。现场电话信号弱，他也不会打开邮箱。"),
    ],
  ),
  set(
    "cycle-hire",
    1,
    "周末自行车租赁预订",
    "跟随一通租车电话，区分取还车安排、随车装备和退款条件。",
    [
      ["Clerk", "Good morning, Valley Cycle Hire. Are you calling about a repair or a booking? We do both at this branch, although repairs have to be left with us overnight at the moment."],
      ["Customer", "I'd like to book a bike. My friend told me to call ahead if I wanted one for the weekend. Our ride is on Saturday, but could I pick it up on Friday? Then we could set off before your shop opens."],
      ["Clerk", "Friday is fine. For that ride, most people take either a touring bike, which has a comfortable riding position, or a lighter road bike. The road bike is faster on a smooth surface, but you can't fit any bags to it."],
      ["Customer", "I'll go for the touring bike. I'm carrying our lunch and a spare jacket, and I'd rather put them in bags on the bike than wear a backpack all day. Will I need to hire anything else separately?"],
      ["Clerk", "Every bike comes with a lock. If you want a helmet we can lend you one at no charge too. A pair of waterproof bags costs extra, though. People used to ask for baskets but the bikes kept tipping over when they were parked."],
      ["Customer", "My friend has bags I can borrow. I'd like the helmet, please. And do you still hand out those little route cards? I remember a lovely ride that followed the river. I think it was called the Mill Trail."],
      ["Clerk", "That's the one. Start on Quarry Lane. The route card shows Station Road, but the bridge at that end is being repaired. Quarry Lane takes you over a different bridge and you rejoin the marked route on the other bank."],
      ["Customer", "I'll write that on my card when I pick it up. We're coming back by train. Can I return the bike to your station branch on Sunday, even though I'm picking it up from you?"],
      ["Clerk", "Yes. We used to collect returns from the hotel behind the station. Now the return point is the library. It's just across from the station entrance, and there's a rack beside the steps. Put the key through the slot marked Returns."],
      ["Customer", "That sounds easy. Do I have to leave anything with you when I collect the bike? I've got my student card with me but it doesn't say where I live."],
      ["Clerk", "For this booking, please show your passport. I'll give it straight back. We also take a deposit by card. For two bikes it would be 60 pounds. Sorry, you're only booking one, so that's 30 pounds. The rental charge appears separately on your receipt."],
      ["Customer", "And how do I get the deposit back if I leave the bike at the library? I was expecting somebody to look it over while I waited."],
      ["Clerk", "A mechanic goes round every morning and checks the returned bikes for damage. The refund goes back on your card once yours has been checked. You don't have to come back to sign anything. We'll send the receipt by email."],
      ["Customer", "Lovely. One last thing, who should I call if I have a puncture out on the trail? I've seen your general office number online."],
      ["Clerk", "Use the number on the frame. That puts you straight through to the mechanic on duty, even on Sundays. The office closes at lunchtime. Right, that's your bike reserved."],
    ],
    [
      gap("Day of collection: _____", "Friday", 1, 1, "出游是周六。为赶早出发，顾客要求提前到周五取车。"),
      mc("Why does the customer choose the touring bike?", ["It is the fastest on smooth roads", "It can carry their belongings", "It comes with a free backpack"], 1, 3, "顾客想把午餐和外套装在自行车袋里；速度优势属于另一种车型。"),
      gap("Item supplied automatically with each bike: a _____", "lock", 1, 4, "comes with 说明每辆车都配锁。头盔也免费，但需要主动申请。"),
      gap("Extra item the customer asks the shop to lend: a _____", "helmet", 1, 5, "防水袋向朋友借，向店员明确申请借用的是头盔。"),
      gap("Current starting road for the Mill Trail: _____", "Quarry Lane", 2, 6, "路线卡还印着 Station Road，桥梁维修期间要从 Quarry Lane 开始。"),
      gap("Return the bike outside the _____", "library", 1, 8, "酒店是旧还车点，现应将车停在图书馆台阶旁。"),
      gap("Document to show at collection: _____", "passport", 1, 10, "顾客提过学生证，店员明确要求出示护照，核验后立即归还。"),
      { ...gap("Deposit for this booking in pounds: _____", "30", 1, 10, "店员先报了两辆车的金额，随后更正为一辆车的押金。"), numberOnly: true },
      mc("What must happen before the deposit is refunded?", ["The customer must sign the receipt", "The weekend office must reopen", "The bike must be inspected"], 2, 12, "once yours has been checked 对应退款前须检查车况；无需回来签字。"),
      gap("For help on the trail, use the phone number on the _____", "frame", 1, 14, "车架上的号码直通值班维修员；网站上是会提早关门的办公室号码。"),
    ],
  ),
  set(
    "market-hall",
    2,
    "市集大厅开放日导览",
    "在平面图上定位四项设施，再听志愿者说明布置、换班与闭馆安排。",
    [
      ["Coordinator", "Welcome to the open day at Westgate Market Hall. We intended to brief everyone on the front steps, where we took the group photo last year. It's too windy to hear each other there today, so we'll meet future volunteers in this room as well. On the timetable it's called the reading room."],
      ["Coordinator", "Before we look around, you'll see some green cards on the table. They're for visitors who want someone to show them round. A volunteer who sees a visitor holding one knows to offer a short tour. The cards aren't tickets and nobody needs one in order to come inside."],
      ["Coordinator", "Take a look at your plan. North is at the top. We're going to come in through the south gate, at the bottom in the middle. For the cycle stands, stop as soon as you've come through that gate. Look to your left. The stands occupy the corner there, on the same side of the hall as the setting sun."],
      ["Coordinator", "For lost property, keep walking north up the centre until you're level with the fountain. There's a counter on either side. Face the clock tower and choose the one on your left, directly across from the other counter. That's where people can hand in things they've picked up."],
      ["Coordinator", "The tool library is further along. From the fountain, carry on to the clock tower at the far end. Then turn right. It's the corner unit beside the tower. The unit on the opposite side still has the old sign for tool hire, but the tools themselves were moved last month."],
      ["Coordinator", "If people want to refill a water bottle, don't send them all the way to the tower. Stay level with the fountain. The refill point is on the east side of it, opposite lost property. Please keep the little passage between the tap and the fountain clear."],
      ["Coordinator", "Now to the programme. The school choir has agreed to sing indoors this year. We considered the gallery because the sound carries so well there. But hardly anyone could get in once the chairs were laid out. We've given them the workshop instead. The gallery will hold a much smaller display of posters."],
      ["Coordinator", "Anyone taking over a stall should get there a few minutes early. It's tempting just to count the money together, but the stallholders handle all sales themselves. What we want the outgoing volunteer to pass on is the waiting list, so that people who've already asked for a demonstration keep their place."],
      ["Coordinator", "There are paper cups by the coffee stall. The red bin is for those. The blue ones have been borrowed from the council for glass only. If a visitor offers to help by carrying away a full bin, thank them and call the caretaker. He has a trolley that will fit through the narrow door."],
      ["Coordinator", "As we close, leave the folding tables where they are. Several volunteers stacked them last year and we had to unfold them again before breakfast. A group running a book sale will use them first thing tomorrow. Take the tablecloths home for washing, but the tables can stay out tonight."],
    ],
    [
      gap("The current meeting place for new volunteers is the _____.", "reading room", 2, 0, "前门台阶是原计划，因风大改到时间表上的 reading room。"),
      mc("A visitor holding a green card would like to", ["buy a ticket for the afternoon", "be shown around the building", "join the volunteer staff"], 1, 1, "show them round 与 be shown around 对应；绿卡用来示意需要导览。"),
      labelMarketPlan("Cycle stands", "E", 2, "从正下方南门进门并面向北，立刻向左看，停车架在西南角 E。"),
      labelMarketPlan("Lost property", "C", 3, "走至与喷泉平齐，面朝北侧钟楼取左手柜台，对应中排西侧 C。"),
      labelMarketPlan("Tool library", "B", 4, "向北走到钟楼后右转，现址是东北角 B。另一侧只有旧招牌。"),
      labelMarketPlan("Water refill point", "D", 5, "饮水点与喷泉平齐、位于其东侧，且与失物柜台相对，对应 D。"),
      gap("The choir will perform in the _____.", "workshop", 1, 6, "gallery 放椅子后容量不足，最后安排合唱团去 workshop。"),
      gap("At a change of shift, hand over the _____.", "waiting list", 2, 7, "摊主自己管钱。志愿者交接排队名单，让已登记的访客保住顺序。"),
      gap("Put only _____ in the blue bins.", "glass", 1, 8, "红色桶收纸杯，蓝色桶只收玻璃，only 限定材料。"),
      mc("Why should volunteers leave the tables open?", ["Another event needs them early the next day", "There is no room to store them", "The caretaker needs to wash them"], 0, 9, "第二天早上有书市要用桌子；需要清洗的是桌布。"),
    ],
  ),
  set(
    "street-names",
    4,
    "从街名重建城市历史",
    "跟随城市史讲座，区分最早记载与真实起源，听出不同史料各能支持什么推断。",
    [
      ["Lecturer", "Suppose you are trying to find the old trading quarter of a town. A modern sign saying Rope Walk looks promising. It might mark a place where rope makers stretched their work out along the ground. But it might equally be a name invented by a builder last year. The sign gives you a starting point, not a date."],
      ["Lecturer", "In our study of Westford we began with a rent roll. This was a list of tenants and payments, not a map. The clerk identified several tenants by the street where they lived. Those entries gave us street names long before anyone drew an accurate plan of the town."],
      ["Lecturer", "If a name appears in a record from 1420, can we say that somebody named the street that year? I almost wrote exactly that in my first report. All we can say is that it was already in use by then. Quite ordinary transactions went unrecorded and many earlier papers have been lost."],
      ["Lecturer", "Comparing documents also means dealing with spelling. An unfamiliar spelling need not mean that a street moved. The same clerk might write a name in two ways on a single page. For our catalogue we kept the original spelling next to a standard form. A search on the latter would then retrieve both entries."],
      ["Lecturer", "To place a street on the ground, we looked for a fixed point. A bridge would seem ideal, except that Westford's bridge had been rebuilt further upstream. The clock tower, on the other hand, still occupied the foundation shown in early plans. Distances measured from the clock tower gave us a much firmer starting position."],
      ["Lecturer", "One name, Potter Lane, raised a different question. Were pots made there, or did traders simply sell them there? Whole bowls in a cellar told us very little about that distinction. What changed our view was kiln waste, including bowls that had fused together in the heat. Nobody would have brought those into town to sell."],
      ["Lecturer", "Fish Street presented the opposite problem. Old records mentioned fish sales, but the name had survived long after the fish market closed. To find out when the stalls stopped operating, we compared the annual fees paid by traders. A street name alone could not tell us when the business ended."],
      ["Lecturer", "Then there was Orchard Row. Three people we spoke to all recalled the same explanation for its name. That sounded like independent confirmation until we asked where they had heard the story. Each of them produced the same guidebook. We had one published account repeated three times."],
      ["Lecturer", "We also checked which streets our sources left out. A directory sold to shopkeepers gave wonderful detail about the main square, while very few of the little courts behind it appeared at all. The publisher had concentrated on people who might buy advertising. An empty space on our map could therefore reflect the interests of the publisher."],
      ["Lecturer", "For the public exhibition we wanted visitors to see how much confidence to place in each location. Colour was already being used for different trades. So we marked the least certain locations with dotted lines. A visitor could follow our suggested route while still seeing exactly where the evidence became thin."],
    ],
    [
      mc("What does the lecturer suggest about a modern street sign?", ["It normally dates the earliest workshops", "It can suggest a question worth investigating", "It shows where a trade has continued to the present"], 1, 0, "招牌可能沿用旧名，也可能是开发商新起的；starting point 表示它提供调查线索。"),
      gap("The first source examined at Westford was a _____.", "rent roll", 2, 1, "研究先从记有房客、付款及所住街名的租金名册入手。"),
      mc("What can the entry from 1420 establish?", ["The road was constructed in that year", "The name had just replaced an older one", "People were using the name by that year"], 2, 2, "讲者修正了初稿中的推断。最早找到的记载给出使用时间的界限，无法确定命名日期。"),
      gap("The catalogue kept the _____ alongside a standard form.", "original spelling", 2, 3, "统一写法方便检索，旁边保留文献中的原始拼写，以便追溯。"),
      gap("Researchers used the _____ as a reliable reference point.", "clock tower", 2, 4, "桥梁曾迁到上游，钟楼仍在旧图标出的基址上，更适合定位。"),
      gap("Evidence of local pottery production came from _____.", "kiln waste", 2, 5, "完整的碗可能是商品，烧结在一起的窑业废料则指向本地生产。"),
      match("Which limitation applies to the name Fish Street?", sourceLimits, 1, 6, "鱼市关闭后，街名还继续沿用。要判断交易何时停止，研究者得另查商户的年费记录。"),
      match("Which limitation applies to the residents' accounts of Orchard Row?", sourceLimits, 0, 7, "三位受访者都读过同一本导览手册。表面上相互印证的说法实际只有一个来源。"),
      match("Which limitation applies to the shopkeepers' directory?", sourceLimits, 2, 8, "出版者优先收录可能购买广告的商户。名录在小巷的空白，反映了收录对象的选择。"),
      gap("On the exhibition map, _____ indicated the least certain locations.", "dotted lines", 2, 9, "颜色已用于区分行业；虚线专门标出定位把握最低的地段。"),
    ],
  ),
  ...tedListeningSets,
  ...mockListeningSets,
  ...wave46Part12Sets,
  ...wave46Part34Sets,
].map(practice => {
  const spokenWords = practice.turns.reduce((n, [, line]) => n + line.trim().split(/\s+/).length, 0);
  // Allow a first listen and targeted replay, then time for checking each question.
  const questionSeconds = { gap: 32, choice: 48, match: 55, map: 65 };
  const reviewSeconds = practice.questions.reduce((n, q) => n + questionSeconds[q.kind], 0);
  const minutes = Math.ceil(spokenWords / 155 * 1.6 + reviewSeconds / 60);
  return { ...practice, minutes };
});

export const tedListeningCount = tedListeningSets.length;
export const ieltsListeningCount = listeningSets.length - tedListeningCount;
