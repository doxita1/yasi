// Self-review prompts adapted from the local public Task 1 and Task 2 descriptors.
// TA differs between Academic and General Training. CC, LR and GRA apply to both tasks.
const taskAchievement = {
  chart: [
    "我能在概述中指出主要特征，并在正文中找到对应的比较；关键数字的单位和年份已核对。",
    "我的概述清楚呈现主要趋势或差异，正文用有代表性的数据突出关键比较。",
    "我充分覆盖题目要求，能解释所选比较为何代表整体，并用准确细节清楚展示每个关键特征。",
  ],
  map: [
    "我概括了主要变化，能把关键设施定位到正确年份与区域，并指出哪项仍是规划。",
    "我的概述点明布局或功能的主要变化；正文突出有意义的变与不变，规划时态清楚。",
    "我充分比较了两期格局，选用精确的位置关系阐明关键特征，对已建与拟建部分的描述都与图吻合。",
  ],
  process: [
    "我能概括投入和产出，按图说明关键步骤并核对先后顺序。",
    "我有清晰的整体概述，能划分主要阶段并突出题图中的循环、分流或材料状态变化。",
    "我充分说明生产过程的主要特征；每个关键变化的输入、结果和去向都能在图中核实。",
  ],
  letter: [
    "读者能看出我为何写信，我回应了三个要点；我已逐段检查语气和可能无关的细节。",
    "写信目的一读即明，三个要点均得到清楚呈现，称呼、请求和落款持续符合双方关系。",
    "整封信充分满足情境要求，每个要点都有适量而具体的展开，收信人能据此理解情况或采取行动。",
  ],
  essay: [
    "我回应了题目中的每一问，表达了相关立场，并检查哪一条理由仍需解释。",
    "我的立场贯穿全文，每个主要论点都有展开和支持；我已复查容易以偏概全的例子。",
    "我充分回答了每一问，用切题的理由和具体证据把论点发展完整，结论能由前文支持。",
  ],
};
const languageBands = [
  [
    "读者能跟上整体顺序；我已标出可能机械的连接词，并检查代词指向。",
    "我的词汇足以说明题意；拼写和构词方面的少量失误基本不妨碍读者理解。",
    "我结合使用了简单句与复杂句；语法或标点失误很少妨碍意思传达。",
  ],
  [
    "每段有清楚的中心，段间有逻辑推进；连接、指代和替换通常能帮助读者跟上关系。",
    "我能灵活选择较精确的表达；较少见的搭配符合语境，用词、拼写与构词偶有失误。",
    "我能使用多种复杂结构，常写出完整无误的句子，语法与标点整体控制良好。",
  ],
  [
    "信息顺序和分段都便于阅读，各种指代、过渡和照应自然地贯穿全文。",
    "我能灵活运用丰富词汇传达细微区别，偶有选词或搭配偏差，拼写与构词错误很少。",
    "我能灵活选用多种句式，大多数句子准确，语法和标点失误仅偶尔出现。",
  ],
];
export function writingBands(kind) {
  const task = taskAchievement[kind];
  return Object.fromEntries(languageBands.map((language, index) => [
    index + 6, [task[index], ...language],
  ]));
}

function weekly(ideas, collocations) {
  return { ideas, collocations };
}

// The array follows the original 1–26 lesson order used by weekWriting().
export const weeklyEssaySupport = [
  weekly(
    [["先培训", "在危险设备旁先练习停机动作，可避免代价很高的第一天失误。"], ["边做边学", "低风险岗位可以安排一位导师，让新人把抽象规则立刻用在真实订单上。"]],
    [["induction training", "入职培训"], ["supervise a new recruit", "指导新员工"], ["perform routine tasks", "完成日常任务"], ["reduce the risk of error", "降低出错风险"]],
  ),
  weekly(
    [["收取费用", "空出的时段无法临时补位时，爽约使其他人少了一次机会。"], ["豁免条件", "候补者接手了预约或出现突发疾病时，罚款难以反映实际损失。"]],
    [["miss an appointment", "错过预约"], ["fill a vacant slot", "补上空出的时段"], ["give advance notice", "提前通知"], ["waive a cancellation fee", "免收取消费用"]],
  ),
  weekly(
    [["扩展公交", "外围社区离目的地太远，增加班次能缓解长时间候车。"], ["改善步行", "现有站点被车流隔开时，安全过街设施可以先让更多人用上现有线路。"]],
    [["extend a bus route", "延伸公交线路"], ["a pedestrian crossing", "人行横道"], ["reach an outlying district", "到达外围地区"], ["increase service frequency", "提高发车频率"]],
  ),
  weekly(
    [["卖家先行处理", "顾客与卖家交易；统一受理能避免买家在商家与物流公司之间来回证明责任。"], ["再追究责任", "物流记录若显示包裹交付前已损坏，卖家可向承运方追偿。"]],
    [["arrive damaged", "到货时已损坏"], ["issue a replacement", "提供替代品"], ["bear the cost", "承担费用"], ["make a claim against the carrier", "向承运方索赔"]],
  ),
  weekly(
    [["实操经验", "新员工若做过类似交接，就能识别工作中常被忽略的细节。"], ["理论准备", "材料或环境改变时，理解操作原理的人更容易调节做法。"]],
    [["first-hand experience", "第一手经验"], ["apply theoretical knowledge", "运用理论知识"], ["adapt a procedure", "调整操作流程"], ["enter a profession", "进入一个行业"]],
  ),
  weekly(
    [["保留记录", "交班者无法随时接电话时，一行已核实的状态就能避免重复检查。"], ["简化书写", "同一人当场完成的可逆小任务若逐步记录，会挤占实际工作时间。"]],
    [["keep a written record", "保留书面记录"], ["hand over responsibility", "移交责任"], ["record an outstanding issue", "记录待办问题"], ["duplicate work", "重复劳动"]],
  ),
  weekly(
    [["近距离的收益", "步行上班可减少交通延误，也可能减少因迟到产生的托儿延时费。"], ["租金的上限", "若住得稍远仍有稳定直达车，省下的租金可能更值得。"]],
    [["pay a rent premium", "额外支付较高租金"], ["an unreliable commute", "不稳定的通勤行程"], ["weigh up the savings", "权衡节省的费用"], ["a direct bus service", "直达公交服务"]],
  ),
  weekly(
    [["提前征询", "对管理者而言微小的入口改动可能切断轮椅通道，访客能预先指出影响。"], ["小范围试行", "可立即撤回的标牌调整能先试一天，再观察迷路人数，减少征询成本。"]],
    [["consult regular visitors", "征询常客意见"], ["trial a change", "试行一项改动"], ["maintain step-free access", "保持无障碍通行"], ["reverse a decision", "撤回决定"]],
  ),
  weekly(
    [["扩大可用时间", "储物柜的自助取件让轮班者可以在柜台下班后到访。"], ["身份核验门槛", "需要智能手机和限时验证码的系统可能排除无网络或视力受限的用户。"]],
    [["collect an order", "领取订购物品"], ["verify someone's identity", "核实身份"], ["offer an alternative channel", "提供其他渠道"], ["extend access hours", "延长可使用时段"]],
  ),
  weekly(
    [["替代服务", "另一天的同类课程若满足原学习需求，能够恢复顾客原本期待的体验。"], ["退款", "为特定日期婚礼订的服务失约后，事后补办很可能已经失去意义。"]],
    [["offer a full refund", "提供全额退款"], ["honour a booking", "履行预约"], ["agree on a remedy", "商定补救办法"], ["meet the original need", "满足原有需求"]],
  ),
  weekly(
    [["定期发布", "用相同口径公布等候时间，有助于居民追问持续积压的服务。"], ["解释口径", "咨询量增长可能来自宣传；它与成功处理的个案数意义不同。"]],
    [["publish performance figures", "发布绩效数据"], ["track monthly trends", "追踪月度趋势"], ["define an indicator", "界定一项指标"], ["hold a service to account", "督促服务机构负责"]],
  ),
  weekly(
    [["试点的线索", "即使多项条件同时变化，试点也能揭露操作难点，帮助设计下一次测试。"], ["归因限制", "同时更换人员与检查表时，应比较相似任务，才能更清楚地判断哪项改变有影响。"]],
    [["run a pilot scheme", "开展试点"], ["control for differences", "控制差异因素"], ["compare similar cases", "比较相似案例"], ["attribute an improvement to a change", "将改善归因于某项变化"]],
  ),
  weekly(
    [["扩大可及性", "学生因班次错过教学时，录播可补上示范，也可反复查看难点。"], ["保护参与", "将同学的提问公开录制可能影响发言；可单录演示，另设答疑。"]],
    [["record a demonstration", "录制示范"], ["obtain consent", "征得同意"], ["catch up on missed lessons", "补上错过的课程"], ["protect participants' privacy", "保护参与者的隐私"]],
  ),
  weekly(
    [["显性价格", "规格与配套服务相同时，比较单价能快速筛选采购方案。"], ["总成本", "折扣货物须另付仓储和分次运费时，标价较低也可能导致总支出较高。"]],
    [["a headline price", "标示价格"], ["incur storage costs", "产生仓储费"], ["compare the total outlay", "比较总支出"], ["negotiate delivery terms", "协商交付条件"]],
  ),
  weekly(
    [["快速反馈", "线路使用者能报告时刻表中具体的接驳问题，让规划者找出待查的路段。"], ["抽样偏差", "退出使用线路的人可能根本看不到车站问卷，需另到社区邀请他们参与。"]],
    [["respond to an online poll", "参与线上投票"], ["reach former users", "接触过去的使用者"], ["a representative sample", "有代表性的样本"], ["inform a planning decision", "为规划决策提供依据"]],
  ),
  weekly(
    [["风险优先", "一处松动扶手即使投诉很少，也可能导致严重且难逆转的伤害。"], ["保留便利", "修理期间开放平地入口并清晰指路，可在降低风险的同时减少绕行。"]],
    [["assess the severity of a risk", "评估风险严重程度"], ["restrict access temporarily", "暂时限制通行"], ["provide a safe alternative", "提供安全的替代选择"], ["minimise disruption", "尽量减少干扰"]],
  ),
  weekly(
    [["可操作的意见", "指出表单在哪一格容易误填，比笼统评价同事不细心更容易推动改变。"], ["处理分歧", "先请当事人解释原来的操作目标，反馈双方才能判断建议是否适用。"]],
    [["give constructive feedback", "提出建设性反馈"], ["identify a specific difficulty", "指出具体困难"], ["invite a response", "邀请对方回应"], ["agree on a revision", "就修改达成一致"]],
  ),
  weekly(
    [["潜在减废", "反复归还使用才能替代一次性包装，顾客附近有回收点时这更可行。"], ["回运代价", "长距离空车回收会增加成本；可随下一次送货取回并记录当中可复用的数量。"]],
    [["reuse a container", "重复使用容器"], ["a collection point", "回收点"], ["recover delivery costs", "收回配送成本"], ["reduce single-use packaging", "减少一次性包装"]],
  ),
  weekly(
    [["预演的作用", "熟悉开场词能降低起步压力，让说话者留出注意力听对方。"], ["迁移的条件", "对方追问不同细节时，必须理解原句含义；用变换的追问练习可检验灵活性。"]],
    [["rehearse a response", "预演回答"], ["handle a follow-up question", "应对追问"], ["adapt to an unfamiliar situation", "适应陌生情境"], ["retrieve a phrase", "回想起一个短语"]],
  ),
  weekly(
    [["尽快修复", "继续拖延可能使安全通道被封，及时处理能保留可行安排。"], ["减少影响", "若设备还有安全备用件，在休息日维修可能省掉重订场地的费用。"]],
    [["schedule a repair", "安排维修"], ["keep a facility operational", "保持设施运行"], ["incur additional charges", "产生额外费用"], ["compare the available options", "比较可用方案"]],
  ),
  weekly(
    [["及时提醒", "在出发前的预约短信中标出临时入口，能帮助访客预留绕行时间。"], ["现场核实", "闸口的标牌应给出同一天的更新时间和具体通道，尤其照顾不使用手机的访客。"]],
    [["announce a temporary closure", "发布临时关闭通知"], ["issue a dated notice", "发布有日期的通知"], ["update the timetable", "更新时刻表"], ["resolve conflicting instructions", "解决指引冲突"]],
  ),
  weekly(
    [["小试点的价值", "志愿者用车记录可以暴露停车空间不足等实际问题，为扩大试行提供依据。"], ["全面推广的条件", "志愿者可能原本就更愿骑车。可把不同社区的实际行程变化纳入下一阶段比较。"]],
    [["expand a pilot scheme", "扩大试点"], ["recruit volunteers", "招募志愿者"], ["monitor travel patterns", "监测出行规律"], ["rule out other explanations", "排除其他解释"]],
  ),
  weekly(
    [["准备过的实例", "过去处理的案例能提供可核实的行为和结果，减少单凭临场口才打分。"], ["临场调整", "补充一个不同预算再追问，可检验候选人是否理解约束；评分标准需要统一。"]],
    [["draw on past experience", "借鉴以往经验"], ["revise an initial judgement", "修正初步判断"], ["assess relevant skills", "评估相关技能"], ["apply consistent criteria", "使用一致的标准"]],
  ),
  weekly(
    [["可退费用的激励", "按时到场或提前取消即可退费，可能促使预订者放出自己用不到的名额。"], ["公平与成本", "押金仍占用现金，且主办方须处理退款；先记录空置率，再权衡费用与效果。"]],
    [["charge a refundable deposit", "收取可退押金"], ["release an unused place", "放出未用名额"], ["process a refund", "办理退款"], ["discourage speculative bookings", "减少试探性占位预订"]],
  ),
  weekly(
    [["改写旧作", "同题改写让学生看清一次明确反馈如何改善例证。"], ["完成新题", "换题后若仍能自行选择贴切例证，才较能说明学到的策略已迁移。"]],
    [["revise a draft", "修改初稿"], ["act on feedback", "落实反馈"], ["attempt an unfamiliar task", "尝试陌生任务"], ["assess skill transfer", "评估技能迁移"]],
  ),
  weekly(
    [["记录真实结果", "社区修理课可在结课后询问学员有没有独立完成一次修理。"], ["衡量局限", "回访只收到热心者的回答时会夸大效果；可配合新的现场任务来评估。"]],
    [["retain a practical skill", "保留实用技能"], ["conduct a follow-up survey", "进行跟踪调查"], ["work independently", "独立工作"], ["measure long-term outcomes", "衡量长期成效"]],
  ),
];
