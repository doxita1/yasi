function completion(prompt, answer, explanation, alternatives = []) {
  return { kind: "completion", prompt, answer, alternatives, explanation };
}
function choice(prompt, choices, answer, explanation) {
  return { kind: "multiple-choice", prompt, choices, answer, explanation };
}
function match(prompt, choices, answer, explanation) {
  return { kind: "matching", prompt, choices, answer, explanation };
}
const museumActivities = [
  "Compare two loads",
  "Listen to an emergency message",
  "Assemble a model",
  "Vote on a future display",
  "Practise a knot",
  "Inspect the reverse of an object",
  "Draw a route on a map",
];
const projectTeam = ["Lena alone", "Amir alone", "Both students", "The supervisor"];

export const listeningQuestions = [
  [
    {
      prompt: "What is the caller's surname?",
      answer: "Park",
      explanation: "拼写 P A R K。",
      alternatives: [],
    },
    {
      prompt: "On which day of the week will the workshop run?",
      answer: "Saturday",
      explanation: "原计划 Thursday，改到 Saturday。",
      alternatives: [],
    },
    {
      prompt: "At what time does teaching begin?",
      answer: "9:45",
      explanation: "9:15 是茶点，9:45 才上课。",
      alternatives: ["9.45", "9 45", "nine forty-five", "quarter to ten"],
    },
    {
      prompt: "Where should participants meet?",
      answer: "pottery studio",
      explanation: "集合地点在院子对面的陶艺工作室。",
      alternatives: ["the pottery studio"],
    },
    {
      prompt: "How many pounds will this caller pay?",
      answer: "24",
      explanation: "自带椅子费用是 £24。",
      alternatives: ["twenty-four", "£24", "24 pounds"],
    },
    {
      prompt: "What should the participant bring for marking the wood?",
      answer: "pencil",
      explanation: "工具、手套以外，明确要求携带的是铅笔。",
      alternatives: ["a pencil"],
    },
    {
      prompt: "Where can the chair be left on Friday?",
      answer: "storeroom",
      explanation: "提前运到的椅子放储藏室。",
      alternatives: ["the storeroom", "store room"],
    },
    {
      prompt: "How must the caller pay on arrival?",
      answer: "card",
      explanation: "周末现金箱放在另一处。",
      alternatives: ["by card", "credit card", "debit card"],
    },
    {
      prompt: "The extra demonstration covers treating wood with what?",
      answer: "oil",
      explanation: "实操后演示用油护理木料。",
      alternatives: [],
    },
    {
      prompt: "How should the caller cancel?",
      answer: "email",
      explanation: "周六不查看工作手机，要求发邮件。",
      alternatives: ["by email", "by e-mail"],
    },
  ],
  [
    {
      prompt: "What is the main volunteer responsibility?",
      answer: "Giving visitors directions",
      explanation: "场馆免费，首要职责是帮访客认路。",
      choices: [
        "Taking ticket payments",
        "Giving visitors directions",
        "Cleaning the tower",
      ],
    },
    {
      prompt: "Where should volunteers meet if separated?",
      answer: "clock tower",
      explanation: "喷泉有围挡，约定集合点是钟塔。",
      alternatives: ["the clock tower"],
    },
    {
      prompt: "Which former business now houses the information desk?",
      answer: "bakery",
      explanation: "接待台从通道搬入原面包房。",
      alternatives: ["the old bakery", "old bakery"],
    },
    {
      prompt: "What colour are the tiles around its doorway?",
      answer: "blue",
      explanation: "blue tiles 是识别入口的特征。",
      alternatives: [],
    },
    {
      prompt: "Which room can families use to feed a baby?",
      answer: "reading room",
      explanation: "楼上办公室对推车不便，改用阅读室。",
      alternatives: ["the reading room"],
    },
    {
      prompt: "What opens the accessible toilet?",
      answer: "green button",
      explanation: "讲解特意说明使用绿色按钮。",
      alternatives: ["a green button"],
    },
    {
      prompt: "What colour badge identifies volunteers?",
      answer: "yellow",
      explanation: "志愿者用黄色，商贩用绿色。",
      alternatives: [],
    },
    {
      prompt: "Who receives bank cards that have been found?",
      answer: "duty manager",
      explanation: "失物记录在册，银行卡交值班经理。",
      alternatives: ["the duty manager"],
    },
    {
      prompt: "When is the new break time?",
      answer: "1:30",
      explanation: "从中午推迟到下午一点半。",
      alternatives: ["13:30", "1.30", "one thirty", "half past one"],
    },
    {
      prompt: "What should volunteers do last?",
      answer: "Return their badges",
      explanation: "离开前应把徽章还到办公室。",
      choices: ["Restock bottles", "Return their badges", "Visit the ovens"],
    },
  ],
  [
    {
      prompt: "Which journeys will the survey examine?",
      answer: "evening journeys",
      explanation: "早高峰已有大型调查。",
      alternatives: ["evening", "evening trips"],
    },
    {
      prompt: "Which quantity replaces distance in the questionnaire?",
      answer: "journey time",
      explanation: "调查者认为人们更清楚旅程时长。",
      alternatives: ["travel time"],
    },
    {
      prompt: "Where will the main forms be distributed?",
      answer: "library",
      explanation: "在图书馆可覆盖从不同入口进来的人。",
      alternatives: ["the library"],
    },
    {
      prompt: "How should pilot volunteers complete the form?",
      answer: "Explain their interpretations aloud",
      explanation: "先导试验要看答题者理解了什么。",
      choices: [
        "Work alone online",
        "Explain their interpretations aloud",
        "Compare the tutors' answers",
      ],
    },
    {
      prompt: "How many pilot volunteers are proposed?",
      answer: "4",
      explanation: "四人是初步检查的建议人数。",
      alternatives: ["four"],
    },
    {
      prompt: "Why is the map removed?",
      answer: "It could reveal where people live",
      explanation: "学生担心地图暴露家庭住址。",
      choices: [
        "It would cost too much",
        "It could reveal where people live",
        "There is already a map",
      ],
    },
    {
      prompt: "Who will prepare the forms?",
      answer: "The first speaker",
      explanation: "第一位说自己周二准备表格，第二位去申请图书馆许可。",
      choices: ["The first speaker", "The tutor", "The library manager"],
    },
    {
      prompt: "What will the second speaker create after data collection?",
      answer: "charts",
      explanation: "第二位主动要求做图表。",
      alternatives: ["the charts"],
    },
    {
      prompt: "Which word will replace zero for a blank answer?",
      answer: "missing",
      explanation: "未答不能算作零分钟，否则扭曲平均值。",
      alternatives: [],
    },
    {
      prompt: "What should they bring to the Friday update?",
      answer: "revised questionnaire",
      explanation: "导师需要讨论先导结果，无需幻灯片。",
      alternatives: ["the revised questionnaire", "questionnaire"],
    },
  ],
  [
    {
      prompt: "How many bus stops were studied?",
      answer: "6",
      explanation: "团队选了同一条线路上的六站。",
      alternatives: ["six"],
    },
    {
      prompt: "Why did the team use just one route?",
      answer: "To limit differences among locations",
      explanation: "多条线路可能引入不同通勤目的与车流。",
      choices: [
        "To obtain free travel",
        "To limit differences among locations",
        "To avoid asking for equipment",
      ],
    },
    {
      prompt: "At what height were the sensors placed?",
      answer: "shoulder height",
      explanation: "模拟乘客所在高度，未装在棚顶。",
      alternatives: ["shoulder"],
    },
    {
      prompt: "What colour were the sensor cases?",
      answer: "white",
      explanation: "试验时深色外壳吸热偏高。",
      alternatives: [],
    },
    {
      prompt: "How many minutes apart were sensor readings?",
      answer: "10",
      explanation: "每十分钟测读一次；画图每小时一次。",
      alternatives: ["ten"],
    },
    {
      prompt: "Why were photographs rejected?",
      answer: "privacy",
      explanation: "乘客担心自己出现在照片中。",
      alternatives: ["passenger privacy", "privacy concerns"],
    },
    {
      prompt: "For how many days did observations finally run?",
      answer: "14",
      explanation: "下雨后由一周延长为两周。",
      alternatives: ["fourteen", "14 days"],
    },
    {
      prompt: "What did passengers choose to report comfort?",
      answer: "One of five words",
      explanation: "五词选择比书面造句快。",
      choices: [
        "A temperature in degrees",
        "One of five words",
        "A picture of the shelter",
      ],
    },
    {
      prompt: "Which stop had the best late-afternoon comfort ratings?",
      answer: "clinic",
      explanation: "中午遮阴较多的是博物馆；下午是诊所站。",
      alternatives: ["the clinic", "clinic stop"],
    },
    {
      prompt: "In which season will the next measurements be made?",
      answer: "winter",
      explanation: "希望了解冬日遮阴是否使人不适。",
      alternatives: [],
    },
  ],
  [
    {
      prompt: "What is the name of the cooking group?",
      answer: "Small Plates",
      explanation: "来电者参加面向小份烹饪的 Small Plates。",
      alternatives: [],
    },
    {
      prompt: "What is Ellen's surname?",
      answer: "Price",
      explanation: "来电者拼出 P R I C E。",
      alternatives: [],
    },
    {
      prompt: "On which day does the group meet this term?",
      answer: "Wednesday",
      explanation: "周一属于上学期。",
      alternatives: [],
    },
    {
      prompt: "When does cooking start?",
      answer: "6:20",
      explanation: "前门提前十五分钟开放，烹饪在 6:20 开始。",
      alternatives: ["18:20", "six twenty", "6.20"],
    },
    {
      prompt: "Which building contains the kitchen?",
      answer: "boat club",
      explanation: "图书馆对面靠近海港的船会。",
      alternatives: ["the boat club"],
    },
    {
      prompt: "What is the first-visit price in pounds?",
      answer: "8",
      explanation: "常规 £12，首次 £8。",
      alternatives: ["eight", "£8"],
    },
    {
      prompt: "What must Ellen bring for her portion?",
      answer: "container",
      explanation: "容器用来把做好的食物带走。",
      alternatives: ["a container"],
    },
    {
      prompt: "Which food does Ellen prefer to avoid?",
      answer: "cheese",
      explanation: "她说明这是偏好，不是过敏。",
      alternatives: [],
    },
    {
      prompt: "What will this week's group cook?",
      answer: "curry",
      explanation: "汤已经由上一组做好，本组做咖喱。",
      alternatives: [],
    },
    {
      prompt: "How should Ellen cancel at short notice?",
      answer: "text",
      explanation: "厨房太吵，来电可能听不见。",
      alternatives: ["by text", "text message", "a text"],
    },
  ],
  [
    {
      prompt: "Which entrance should volunteers use?",
      answer: "garden gate",
      explanation: "普通访客走正门，值班人员走花园门。",
      alternatives: ["the garden gate"],
    },
    {
      prompt: "At what time can volunteers enter?",
      answer: "7:00",
      explanation: "花园门七点开，比访客提前半小时。",
      alternatives: ["7", "seven", "seven o'clock"],
    },
    {
      prompt: "What colour are the volunteers' vests?",
      answer: "green",
      explanation: "教练穿蓝色，志愿者穿绿色。",
      alternatives: [],
    },
    {
      prompt: "Which duty list should volunteers normally use?",
      answer: "The printed copy",
      explanation: "电脑启动慢，说明要求看纸质名单。",
      choices: ["The emailed copy", "The printed copy", "Yesterday's list"],
    },
    {
      prompt: "Where should parents go to watch swimming?",
      answer: "balcony",
      explanation: "新隔板挡住咖啡馆视线，改去阳台。",
      alternatives: ["the balcony"],
    },
    {
      prompt: "What is the small studio used for?",
      answer: "stretching",
      explanation: "这里专门留给拉伸。",
      alternatives: [],
    },
    {
      prompt: "Where should spare equipment go?",
      answer: "garage",
      explanation: "只有车库可存备用器材。",
      alternatives: ["the garage"],
    },
    {
      prompt: "Who should hear about a minor accident first?",
      answer: "nurse",
      explanation: "先通知护士，再填记录。",
      alternatives: ["the nurse"],
    },
    {
      prompt: "What colour is the book for reporting broken lockers?",
      answer: "blue",
      explanation: "蓝本记损坏的柜号，维护团队下午查看。",
      alternatives: [],
    },
    {
      prompt: "What is next month's training about?",
      answer: "Guiding people with limited sight",
      explanation: "下个月将学习引导视力受限的来访者。",
      choices: [
        "Buying exercise equipment",
        "Guiding people with limited sight",
        "Teaching beginners to swim",
      ],
    },
  ],
  [
    {
      prompt: "What worried users about the folding desk?",
      answer: "They could not tell whether the legs were locked",
      explanation: "没有真的倒塌；他们担心无从确认支腿锁定。",
      choices: [
        "Its weight during transport",
        "They could not tell whether the legs were locked",
        "It had already collapsed",
      ],
    },
    {
      prompt: "What part of the lamp was stiff?",
      answer: "hinge",
      explanation: "调角度困难是铰链僵硬所致。",
      alternatives: ["the hinge"],
    },
    {
      prompt: "What change does Adam propose first?",
      answer: "longer handle",
      explanation: "Mina 想换弹簧，Adam 想先加长手柄。",
      alternatives: ["a longer handle"],
    },
    {
      prompt: "How much of the budget remains in pounds?",
      answer: "55",
      explanation: "£90 减 £35，还剩 £55。",
      alternatives: ["fifty-five", "£55"],
    },
    {
      prompt: "Why invite new testers?",
      answer: "To avoid the effects of memory",
      explanation: "参与者不应因记住说明而表现得更好。",
      choices: [
        "To test more age groups only",
        "To avoid the effects of memory",
        "To save money",
      ],
    },
    {
      prompt: "Who might participate on Friday?",
      answer: "library assistants",
      explanation: "周五在楼里的候选人是图书馆助理。",
      alternatives: ["the library assistants"],
    },
    {
      prompt: "What will Adam handle before the break?",
      answer: "timer",
      explanation: "Mina 先记笔记，Adam 先计时。",
      alternatives: ["the timer"],
    },
    {
      prompt: "What was the tutor's poster advice?",
      answer: "Show before and after together",
      explanation: "只选一张原型照片与成品并列。",
      choices: [
        "Remove all images",
        "Show before and after together",
        "Include every design",
      ],
    },
    {
      prompt: "Which prototype is selected for exhibition?",
      answer: "lamp",
      explanation: "结尾明确选灯；问题在现有时间内易处理。",
      alternatives: ["the lamp", "reading lamp"],
    },
    {
      prompt: "On which day is the summary due?",
      answer: "Tuesday",
      explanation: "照片未准备好也应周二交一页总结。",
      alternatives: [],
    },
  ],
  [
    {
      prompt: "What did the conservators produce first?",
      answer: "inventory",
      explanation: "清点、给每张地图编号早于清洁。",
      alternatives: ["an inventory"],
    },
    {
      prompt: "Where had the maps been stored?",
      answer: "cardboard tubes",
      explanation: "抵达时地图卷在纸筒内。",
      alternatives: ["tubes", "cardboard tube"],
    },
    {
      prompt: "What carried moisture from the tray to the paper?",
      answer: "vapour",
      explanation: "地图在网架上，接触的是水蒸气。",
      alternatives: ["vapor", "water vapour", "water vapor"],
    },
    {
      prompt: "Which instrument was checked most often?",
      answer: "humidity meter",
      explanation: "温度计也用到，但湿度计最常查看。",
      alternatives: ["the humidity meter"],
    },
    {
      prompt: "What were the bags filled with?",
      answer: "sand",
      explanation: "沙袋令压力分布均匀。",
      alternatives: [],
    },
    {
      prompt: "How long did every sheet spend between boards at minimum?",
      answer: "overnight",
      explanation: "厚纸有时需要第二晚。",
      alternatives: ["one night", "a night"],
    },
    {
      prompt: "What ingredient was used to make the paste?",
      answer: "starch",
      explanation: "用于贴补纸的浆糊由淀粉制成。",
      alternatives: [],
    },
    {
      prompt: "Why did the team choose that paste?",
      answer: "It could be removed in future",
      explanation: "能够换修，避免留下永久痕迹。",
      choices: [
        "It dried the fastest",
        "It coloured the paper",
        "It could be removed in future",
      ],
    },
    {
      prompt: "Who helped identify changed road names?",
      answer: "bus drivers",
      explanation: "档案室请当地公交司机辨认已改名的道路。",
      alternatives: ["local bus drivers"],
    },
    {
      prompt: "What will the team compare next year?",
      answer: "storage boxes",
      explanation: "下一步比较不同储存盒，尚未选材料。",
      alternatives: ["different storage boxes", "boxes"],
    },
  ],
  [
    completion(
      "New tenant registration. Surname (one word): ____.",
      "Fenwick",
      "Beth 逐字母拼出 F E N W I C K，并指出先前信件把最后两个字母写反了。",
    ),
    completion(
      "New tenant registration. Flat number: ____.",
      "14B",
      "工作人员先猜测花园一侧的 14A，Beth 随即确认自己租下的是朝向商铺的 14B。",
      ["14 B", "fourteen B"],
    ),
    completion(
      "Access arrangements. Confirmed key collection date (day and month): ____.",
      "16 July",
      "租约从 7 月 15 日起算，但房东当天下午修水龙头，实际领钥匙在次日。",
      ["16th July", "July 16", "July 16th", "16 of July", "16th of July", "the sixteenth of July", "sixteenth of July", "July sixteenth", "16/7", "16/07"],
    ),
    completion(
      "Payments. Standard monthly rent from the second month: £____.",
      "740",
      "£740 是这套公寓的常规月租。广告上的 £700 对应同层面积较小的另一套。",
      ["£740", "740 pounds", "seven hundred and forty", "seven hundred forty"],
    ),
    completion(
      "Payments. The rent includes the bill for ____ (one word).",
      "water",
      "供暖由租客自行开户，公寓统一承担水费。",
    ),
    completion(
      "Inventory. Report any existing damage within ____ hours of collecting the keys.",
      "48",
      "起算点是领钥匙时，现行时限为 forty-eight hours。早先的一周期限已经取消。",
      ["forty-eight"],
    ),
    completion(
      "Facilities. The gate to the cycle store is marked ____ (one word).",
      "Orchard",
      "经过园丁的小屋后，标有 Orchard 的门才通向自行车库。",
    ),
    completion(
      "Facilities. Add money to the laundry card at the ____ (one word).",
      "kiosk",
      "kiosk 可以充值，洗衣房内的机器只显示剩余金额。",
    ),
    completion(
      "Spare key application. Beth will present her original ____ (one word).",
      "passport",
      "两种证件都能办理，但 Beth 没有驾照，因此登记表填写 passport。",
    ),
    completion(
      "Move-in arrangements. Beth prefers the caretaker to call at ____ (one word).",
      "lunchtime",
      "管理员可提供三个时段，Beth 选了能走出办公室接电话的午休时段。",
      ["lunch"],
    ),
  ],
  [
    choice(
      "Why does the introductory tour begin outside the museum?",
      ["To show how the roof was repaired", "To point out a trace of a flood", "To explain the age of the windows"],
      "To point out a trace of a flood",
      "墙上高于窗口的浅色线标记了洪水水位。屋顶虽新，室外开场的传统早已存在。",
    ),
    choice(
      "What should a visitor do with a large rucksack?",
      ["Give it to the shop assistant", "Hang it on a numbered hook", "Put it in a locker near the ticket desk"],
      "Put it in a locker near the ticket desk",
      "大背包必须寄存于售票处的柜子。编号挂钩只挂外套，商店不代管行李。",
    ),
    choice(
      "Which feature of a label indicates that an object can be photographed?",
      ["A circle", "A star", "A number"],
      "A circle",
      "圆圈表示可以拍照，星形标记对应儿童参观指南。",
    ),
    choice(
      "How can visitors secure places at the boat-builder's demonstration?",
      ["Hire goggles from the shop", "Attend the morning safety talk", "Reserve a start time at the desk"],
      "Reserve a start time at the desk",
      "演示已含在门票内，但可能客满，应先在柜台预约入场时段。护目镜到场发放。",
    ),
    match(
      "Match the Rope Room with the activity visitors can try there.",
      museumActivities, "Listen to an emergency message",
      "Rope Room 的听筒播放渡轮乘客的一通求救录音。展出的绳索当天在玻璃柜内。",
    ),
    match(
      "Match the Chart Loft with the activity visitors can try there.",
      museumActivities, "Compare two loads",
      "两只帆布包分别装有电子海图使用前后的引航员装备，游客可以提起它们比较重量。",
    ),
    match(
      "Match the Sail Shed with the activity visitors can try there.",
      museumActivities, "Inspect the reverse of an object",
      "帆布很大、不便翻动，游客用架子上的镜子观察背面的修补处。",
    ),
    match(
      "Match the Net Gallery with the activity visitors can try there.",
      museumActivities, "Vote on a future display",
      "把木筹码投入箱子，就是为希望下季展出的物品投票。",
    ),
    match(
      "Match the Ferry Cabin with the activity visitors can try there.",
      museumActivities, "Practise a knot",
      "这个房间的向导会示范船员固定行李用的绳结，让游客亲手练习。",
    ),
    completion(
      "Return walk. Visitors should gather under the ____ (one word).",
      "archway",
      "平常集合的庭院正在搭脚手架，这次改在拱门下集合。",
    ),
  ],
  [
    choice(
      "What do the students now want to find out about listeners?",
      ["How accurately they repeat a message", "Whether they know what to do after a message", "Which voices they prefer to hear"],
      "Whether they know what to do after a message",
      "两位学生把研究重点从复述原话改为能否据此采取合适行动，例子是听到换站台通知后是否移动。",
    ),
    choice(
      "Why will one staff member record every clip?",
      ["To save time for the station manager", "To remove all background noise", "To control for differences between speakers"],
      "To control for differences between speakers",
      "同一人录制可以排除不同说话者的嗓音对两段测试结果的影响。研究人员仍会统一添加背景噪声。",
    ),
    choice(
      "What advantage do new residents have as participants in this study?",
      ["They are less familiar with the incidents", "They have more time available", "They use more stations each week"],
      "They are less familiar with the incidents",
      "常客认出了消息中的真实事件，没听完就知道结局；新居民较少带着这种先验知识作答。",
    ),
    completion(
      "Pilot feedback. Which single word made the original question sound like a school test?",
      "correct",
      "试填者说 correct 让她以为需要交出完美的书面答案。改题后只问她接下来会做什么。",
    ),
    choice(
      "Why will half the participants hear the clips in reverse order?",
      ["To give them the easier messages first", "To keep practice effects from favouring particular clips", "To shorten the second session"],
      "To keep practice effects from favouring particular clips",
      "做题速度可能随熟悉程度上升。让一半参与者反序听，避免某些片段总是占后测优势。",
    ),
    match(
      "Match the task to the person responsible: contacting potential volunteers.",
      projectTeam, "Lena alone",
      "接下任务的人请 Amir 将来信转给自己，并说自己认识住房办公室负责人，因此是 Lena。",
    ),
    match(
      "Match the task to the person responsible: removing names from recorded files.",
      projectTeam, "Amir alone",
      "导师点名请 Amir 用编号替换口头自我介绍，Amir 随即答应。",
    ),
    match(
      "Match the task to the person responsible: scoring the pilot answers.",
      projectTeam, "Both students",
      "两人先独立给同一批答案评分，再讨论分歧，所以评分任务由两人承担。",
    ),
    choice(
      "Which limitation does the supervisor want the report to state?",
      ["There were no practice clips", "The team only recorded rush-hour trains", "Events at one station may not represent the network"],
      "Events at one station may not represent the network",
      "通知所依据的事件只来自一个车站，导师提醒读者不能因此推广到整个铁路网。",
    ),
    completion(
      "Next meeting. The supervisor wants to see the ____ (two words).",
      "coding guide",
      "导师要先看对行动进行分类的标准，测试团队以外的人能否使用它；分数表可以后看。",
    ),
  ],
  [
    completion(
      "Sampling sites. The team avoided the ____ that crossed the meadow (one word).",
      "channels",
      "水道中的急流可能在沉积前冲掉先前的地层，使记录出现难以察觉的缺口。",
    ),
    completion(
      "Early land use. The main source was ____ in the town archive (two words).",
      "field maps",
      "本地最早的航拍照片晚于海墙竣工；用于还原早期用途的是档案馆的田地地图。",
    ),
    completion(
      "Taking cores. In the meadow the team used a tube made of ____ (one word).",
      "steel",
      "实验室里的塑料管碰上野外碎石会弯曲，因此实际使用钢制采样管。",
    ),
    completion(
      "Storing cores. The team tied a ____ around the top of each wrapped sample (one word).",
      "ribbon",
      "丝带标记原先朝上的一端，避免在湿包装上书写或事后猜测方向。",
    ),
    completion(
      "Reference level. Six cores contained a narrow band of ____ (one word).",
      "ash",
      "学生把多根岩芯内的灰烬带与有日期的仓库火灾记载相对照，作为暂定参照层。",
    ),
    completion(
      "Dating. Roots may be ____ than the mud at the same depth (one word).",
      "younger",
      "根能向下伸入早已沉积的泥层，因此根的形成时间可能更晚。",
    ),
    completion(
      "Former dry ground. The students used remains of ____ as local evidence (one word).",
      "beetles",
      "花粉会随风传播得很远。某些甲虫偏好较干环境，多只遗骸出现在一起能提供更局部的线索。",
    ),
    choice(
      "Where was the observed flood-sand layer thinnest?",
      ["Behind the ridge", "On the exposed slope", "At the shore"],
      "Behind the ridge",
      "有记录的地点中，沙层在海岸最厚，迎海坡稍薄，山脊后方最薄。",
    ),
    choice(
      "How did the students interpret the complete absence of flood sand in a few cores?",
      ["The samples must predate the fire", "Later erosion could have removed the deposit", "The ridge definitely blocked the flood there"],
      "Later erosion could have removed the deposit",
      "沉积物有可能在后期被侵蚀带走，因此缺少沙层不能单独证明海水从未抵达。",
    ),
    completion(
      "Next study. Sediment left by the incoming water will be collected on flat ____ (one word).",
      "tiles",
      "涨潮前将平板砖嵌入地表，退潮后测量砖上的新沉积物。",
    ),
  ],
];
