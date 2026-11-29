// Each span has one teaching role. Joining the spans recovers the spoken text.
export const syntaxRoles = {
  core: "主干 · Core",
  modifier: "修饰 / 定语 · Modifier",
  logic: "状语 / 逻辑 · Logic",
  clause: "非谓语 / 插入 · Clause",
};
const core = (text) => ({ role: "core", text });
const modifier = (text) => ({ role: "modifier", text });
const logic = (text) => ({ role: "logic", text });
const clause = (text) => ({ role: "clause", text });
const word = (term, meaning, root) => ({ term, meaning, root });
const topics = ["科技与 AI", "生态与气候", "教育与认知", "城市与经济", "历史与考古", "医疗与健康", "文化与媒介", "职场与政策"];
function reading(title, segments, translation, words, answer, hint, imitation) {
  return { title, segments, text: segments.map((s) => s.text).join(" "), translation, words, cloze: { answer, hint }, imitation };
}

export const sentences = [
  reading("模型为何看漏了夜班护士", [
    logic("Although the software could predict absences on a weekday,"),
    core("its estimates"), modifier("for nurses who worked nights"), core("remained unreliable,"),
    clause("reflecting a gap in the records used to train it."),
  ], "这套软件虽然能够预测工作日的缺勤情况，但它对夜班护士的估算仍不可靠，反映出训练记录中的一处缺口。", [
    word("predict", "预测", "pre- 预先 + dict 说"), word("absences", "缺勤情况", "absent 缺席 → absence 缺席"), word("unreliable", "不可靠的", "un- 否定 + reliable 可信赖的"),
  ], "predict", "提前判断某事是否会发生，could 后用原形。", "用 Although 引出一项工具做得到的事，再指出它在另一个场景中的局限。"),
  reading("被平均分掩盖的失误", [
    clause("Tested only on short questions,"), core("the assistant earned a score"), modifier("that impressed its designers,"),
    logic("even though it regularly lost track of the speaker during longer conversations."),
  ], "只用简短问题测试时，这个助手的得分让设计者印象深刻，尽管它在较长的对话中经常弄不清是谁在说话。", [
    word("assistant", "助手", "assist 协助 + -ant 人"), word("impressed", "给……留下深刻印象", "im- 向内 + press 压 → 留下印记"), word("conversations", "对话", "converse 交谈 → conversation"),
  ], "impressed", "使某人留下深刻印象，与 earned 的时态一致。", "用 Tested only on… 开头，说明某个测试成绩为什么容易被高估。"),
  reading("谁有权要求人工复核", [
    core("A decision"), modifier("that takes a computer seconds to produce"), core("may cost an applicant weeks to challenge"),
    logic("unless the agency provides a clear route to appeal,"), clause("including the name of a human reviewer."),
  ], "电脑只需几秒就能作出的决定，申请人可能要花数周才能提出异议，除非机构提供明确的申诉途径，并告知人工复核人员的姓名。", [
    word("decision", "决定", "decide 决定 → decision"), word("applicant", "申请人", "apply 申请 → applicant"), word("reviewer", "复核人员", "re- 再 + view 查看 + -er 人"),
  ], "applicant", "提交申请的人，an 后填单数名词。", "用 A decision that… may cost… unless… 写一次办事或求职经历。"),
  reading("仪表盘为什么要留白", [
    core("The engineer removed a graph"), modifier("whose smooth line suggested certainty,"),
    clause("choosing to show a range instead"), logic("because a single estimate concealed the variation between sensors."),
  ], "工程师移除了一张曲线平滑、让人误以为结果确定的图，改为展示一个范围，因为单一估值掩盖了不同传感器之间的差异。", [
    word("certainty", "确定性", "certain 确定的 + -ty 状态"), word("variation", "差异；变动", "vary 改变 → variation"), word("sensors", "传感器", "sens 感知 + -or 器物"),
  ], "variation", "vary 的名词形式，指测量结果之间的差异。", "用 whose 描述一张可能误导人的图，再用 because 交代改图的原因。"),
  reading("数码档案的寿命", [
    logic("When a file format falls out of use,"), core("an archive"), modifier("with perfectly intact copies"), core("can still lose access to its collection,"),
    clause("forcing librarians to preserve the software as well as the files."),
  ], "当一种文件格式被淘汰时，档案馆即使保存着完好无损的副本，也可能无法读取馆藏，迫使馆员连同软件一起保存。", [
    word("intact", "完整无损的", "in- 否定 + tact 触碰 → 未被碰坏"), word("collection", "馆藏", "collect 收集 + -ion 结果"), word("preserve", "保存", "pre- 在前 + serv 守护"),
  ], "preserve", "保存并维护，force someone to 后用原形。", "用 When… can still… 写一项准备充分却仍可能失败的工作。"),
  reading("鸟迁徙时究竟跟着什么走", [
    clause("Tracking the same birds over three springs,"), core("the team recorded changes in departure dates"),
    modifier("that closely matched the arrival of insects"), logic("even where local temperatures had barely shifted."),
  ], "团队连续三个春天追踪同一批鸟，发现它们启程日期的变化与昆虫出现的时间高度吻合，即便是在当地气温几乎没有变化的地方也是如此。", [
    word("departure", "启程", "depart 离开 + -ure 名词后缀"), word("arrival", "到来", "arrive 到达 + -al 动作"), word("temperatures", "气温", "temper 调节 → temperature"),
  ], "departure", "与 arrival 意思相对，修饰 dates。", "用 Tracking… 开头描述一项观察，用 even where 指出意外之处。"),
  reading("堤坝外的一小块湿地", [
    core("The marsh"), modifier("that villagers had once hoped to drain"), core("absorbed the first surge of floodwater,"),
    clause("buying precious time for the pumps"), logic("before the river reached its peak."),
  ], "村民们一度希望排干的那片沼泽吸收了第一波洪水，在河水达到最高水位前为水泵争取了宝贵时间。", [
    word("marsh", "沼泽", "marsh 湿地 → marshy 沼泽般的"), word("absorbed", "吸收了", "ab- 离开 + sorb 吸入"), word("precious", "宝贵的", "与 price 同源，指有价值的"),
  ], "absorbed", "像海绵一样吸收，使用一般过去时。", "用 that… had once… 写一件曾不受重视、后来发挥作用的事物。"),
  reading("把碳排放算在哪个环节", [
    logic("If a city counts only the fuel burned within its boundary,"), core("the emissions"),
    modifier("from manufacturing its imported goods"), core("vanish from the ledger"), clause("without disappearing from the atmosphere."),
  ], "如果一座城市只计算境内燃料燃烧产生的排放，制造其进口商品时产生的排放就会从账上消失，但仍留在大气中。", [
    word("emissions", "排放物；排放量", "e- 向外 + miss 送 + -ion"), word("imported", "进口的", "im- 向内 + port 搬运"), word("atmosphere", "大气层", "希腊语 atmos 蒸气 + sphaira 球体"),
  ], "emissions", "emit 的复数名词，在此作 vanish 的主语。", "用 If… counts only… 写一个统计口径遗漏实际成本的例子。"),
  reading("海岸的树苗能否扎根", [
    core("Planting trees on the shore is unlikely to restore a mangrove forest"),
    logic("unless water can reach the roots at the right intervals,"), clause("carrying sediment"), modifier("that keeps the ground level with the tide."),
  ], "若潮水无法按适当的间隔抵达树根，并带来使地面与潮位相适应的沉积物，沿岸栽树便很难恢复红树林。", [
    word("restore", "恢复", "restore 恢复 → restoration 恢复、修复"), word("intervals", "间隔", "inter- 在……之间"), word("sediment", "沉积物", "sed 坐、沉降 + -ment 结果"),
  ], "sediment", "悬浮在水中、落下后堆积的泥沙。", "用 is unlikely to… unless… 写一个仅靠表面措施很难解决的问题。"),
  reading("屋顶降温和街道降温", [
    logic("While a pale roof reflects more sunlight,"), core("the shade"), modifier("that a street tree casts over a bus stop"),
    core("can make a more immediate difference to passengers"), clause("waiting for a delayed service."),
  ], "浅色屋顶固然能反射更多阳光，但街树投在公交站上的阴凉，可能给等候晚点公交的乘客带来更直接的改善。", [
    word("reflects", "反射", "re- 回 + flect 弯、折"), word("immediate", "直接的；立即的", "im- 否定 + medi 中间 → 没有间隔"), word("delayed", "晚点的", "delay 耽搁 + -ed"),
  ], "reflects", "把光线反射回去，主语为 a pale roof。", "用 While 对比两种改善，在主句中写清谁能感受到好处。"),
  reading("翻书之前先提问", [
    clause("Asked to retrieve an explanation before rereading it,"), core("students noticed gaps"), modifier("that a familiar page had concealed,"),
    logic("although their first attempts often felt less fluent than silent revision."),
  ], "学生在重读前被要求先回忆并给出解释，因而发现熟悉的页面曾掩盖的知识缺口，尽管初次尝试往往不像默读复习那样顺畅。", [
    word("retrieve", "检索；回想起", "retrieve 提取 → retrieval"), word("fluent", "流畅的", "flu 流 + -ent 具有……性质的"), word("revision", "复习", "re- 再 + vis 看 + -ion"),
  ], "retrieve", "从记忆中提取，to 后用原形。", "用 Asked to… before… 写一个能帮助自己暴露知识盲区的练习。"),
  reading("别把整洁的笔记当理解", [
    core("A diagram"), modifier("whose arrows are copied straight from the board"), core("can give a misleading impression of understanding"),
    logic("until the learner tries"), clause("to explain why one arrow points backwards."),
  ], "如果图上的箭头是照着黑板抄下来的，这张图可能让人误以为自己已经理解，直到学习者试着解释为什么有一支箭头指向相反方向。", [
    word("diagram", "示意图", "dia- 穿过 + gram 画、写"), word("misleading", "容易引起误解的", "mis- 错误 + lead 引导"), word("impression", "印象", "im- 向内 + press 压 + -ion"),
  ], "misleading", "mis- 开头，表示让人得出错误结论的。", "用 whose 引出作业里的一个细节，再用 until 描述检验理解的办法。"),
  reading("等三秒再点名", [
    logic("When teachers pause after a difficult question,"), core("pupils"), modifier("who need time to organise their thoughts"),
    core("get a chance to speak"), clause("without competing to be the first voice in the room."),
  ], "老师问完难题稍作停顿时，需要时间整理思路的学生便有机会发言，而不必争做教室里第一个开口的人。", [
    word("pause", "停顿", "pause 暂停 → unpause 结束暂停"), word("organise", "组织；整理", "organ 组织、器官 + -ise 使……成形"), word("competing", "竞争", "compete 竞争 → competing"),
  ], "organise", "把思路理出头绪，英式常见拼法为 -ise。", "用 who need time to… 描述一种课堂安排会帮助谁。"),
  reading("算术题的文字难度", [
    core("The researcher simplified the instructions"), modifier("that accompanied each sum,"),
    clause("leaving the numbers untouched"), logic("so that a reading difficulty would be less likely to mask a child's mathematical reasoning."),
  ], "研究者简化了每道算术题的说明文字，保留原来的数字，以减少阅读困难掩盖孩子数学推理能力的可能。", [
    word("simplified", "简化了", "simple 简单 + -ify 使……"), word("instructions", "说明；指令", "in- 向内 + struct 建造 + -ion"), word("reasoning", "推理", "reason 推理 + -ing 过程"),
  ], "simplified", "simple 的动词过去式。", "用 leaving… untouched 表示修改一个变量而保留另一个变量。"),
  reading("换个例子还能辨认规则吗", [
    logic("Even after the class had mastered the worked example,"), core("a problem"), modifier("with the same structure but a different setting"),
    core("proved surprisingly difficult,"), clause("revealing how closely the rule was tied to its original context."),
  ], "即使全班已经掌握讲解过的例题，一道结构相同但情境不同的题仍出人意料地难，显示出这条规则与原始语境联系得有多紧。", [
    word("mastered", "掌握了", "master 掌握 + -ed"), word("structure", "结构", "struct 建造 + -ure 结果"), word("context", "语境", "con- 一起 + text 编织 → 上下文"),
  ], "structure", "与 setting 相对，指题目的内在构造。", "用 Even after… proved… 描述换了环境后暴露的一处学习困难。"),
  reading("一条公交线的隐性收益", [
    core("A late bus"), modifier("that connects the estate to the hospital"), core("may carry few passengers"),
    logic("yet"), core("save the night staff a substantial sum"), clause("by replacing two taxi journeys a week."),
  ], "一班连接住宅区与医院的夜班公交或许客流不大，却可能每周替夜班职工省下两趟出租车费，让他们节省一笔可观开支。", [
    word("connects", "连接", "con- 一起 + nect 连接"), word("substantial", "数额可观的", "substance 实质 → substantial"), word("replacing", "替代", "re- 再 + place 放置"),
  ], "substantial", "金额可观的，修饰 sum。", "用 may… yet… 对比一个公共项目的使用人数与人均收益。"),
  reading("房租地图遗漏了谁", [
    clause("Based entirely on advertised rents,"), core("the map overstates the cost"), modifier("faced by tenants on older contracts,"),
    logic("because their homes seldom appear in the listings used to calculate the average."),
  ], "这张地图完全依据挂牌租金绘制，高估了仍履行旧租约的租客承担的费用，因为他们的房子很少出现在用于计算均价的房源列表中。", [
    word("overstates", "夸大；高估", "over- 过度 + state 陈述"), word("tenants", "租客", "ten 持有 + -ant 人"), word("calculate", "计算", "拉丁语 calculus 小石子，曾用来计数"),
  ], "overstates", "把数字说得比实际更高，主语为 the map。", "用 Based entirely on… 指出一组数据的来源，再解释它忽略了谁。"),
  reading("菜场搬远以后", [
    logic("Once the market moved outside the town centre,"), core("traders"), modifier("whose customers relied on foot traffic"),
    core("found the cheaper stalls a poor bargain,"), clause("having lost the passing trade that paid their rent."),
  ], "市场搬离市中心后，靠行人客流做生意的摊主发现租金便宜的摊位并不划算，因为那些原本足以支撑租金的过路客已经流失。", [
    word("traders", "商贩", "trade 交易 + -er 人"), word("relied", "依赖", "rely on 依靠 → relied on"), word("bargain", "划算的交易", "来自古法语 bargaignier 议价，现代英语也有 bargain with 等动词用法"),
  ], "bargain", "物有所值的交易，a poor ___ 表示不划算。", "用 found… a poor bargain 写一次看似便宜却有隐藏成本的选择。"),
  reading("换乘的十分钟", [
    core("The timetable promises a short connection,"), logic("but"), core("passengers"), modifier("who have to cross two busy roads"),
    core("may miss it,"), clause("turning an apparent ten-minute saving into half an hour on a cold platform."),
  ], "时刻表上留出的换乘时间很短，但必须横穿两条繁忙道路的乘客可能赶不上车，看似节省的十分钟反而成了在寒冷站台上等待的半小时。", [
    word("connection", "接驳；换乘", "connect 连接 + -ion"), word("apparent", "表面上的", "appear 看起来 → apparent"), word("platform", "站台", "经法语传入，原指平坦的台面"),
  ], "apparent", "看似如此的，修饰 saving。", "用 turning… into… 写一项本应节省时间的措施产生了怎样的意外后果。"),
  reading("密度相同，生活不同", [
    logic("Although both districts house roughly the same number of people per hectare,"),
    core("the district"), modifier("with shops on the ground floor"), core("supports more daily errands on foot,"),
    clause("reducing the need for short car trips."),
  ], "尽管两个街区每公顷居住的人数大致相同，底层设有商铺的街区却能让居民步行完成更多日常事务，减少了短距离开车的需要。", [
    word("districts", "街区；行政区", "district 区域 → redistrict 重新划区"), word("hectare", "公顷", "hect- 百 + are 公亩"), word("reducing", "减少", "re- 向后 + duc 引导"),
  ], "hectare", "面积单位，相当于一万平方米。", "用 Although both… 写两个条件相近的地方在实际使用上的差异。"),
  reading("陶片的两种年龄", [
    core("A pot"), clause("found in a medieval ditch"), core("may be much older than the soil"), modifier("that surrounds it,"),
    logic("since a family could have kept the vessel for generations"), clause("before discarding it."),
  ], "在中世纪沟渠里发现的陶罐可能比周围的土层古老得多，因为一个家庭可能使用了好几代人才将其丢弃。", [
    word("medieval", "中世纪的", "medi 中间 + aev 时代"), word("generations", "世代", "gener 生育、产生 + -ation"), word("discarding", "丢弃", "dis- 去掉 + card 牌 → 丢牌"),
  ], "discarding", "舍弃；丢掉，介词 before 后用 -ing 形式。", "用 may be much older than… since… 解释一件物品的使用史。"),
  reading("谁曾经住在城墙外", [
    logic("Because stone buildings survive more readily than timber huts,"), core("a plan"), modifier("drawn from the visible ruins alone"),
    core("risks presenting the town as wealthier than it was,"), clause("leaving poorer households off the map."),
  ], "由于石楼比木屋更容易留存下来，仅凭可见废墟绘成的平面图可能把小镇描绘得比当时更富裕，让贫穷住户从图上消失。", [
    word("survive", "幸存；留存", "sur- 在……之上 + viv 活"), word("visible", "看得见的", "vis 看 + -ible 能……的"), word("households", "住户", "house 家 + hold，作为集合名词指一户人"),
  ], "visible", "肉眼看得见的，vis- 开头。", "用 Because… survive more readily than… 说明一种材料如何影响历史记录。"),
  reading("硬币上的外地口音", [
    core("The inscription"), modifier("on a coin recovered near the harbour"), core("suggests contact with a distant trading city"),
    clause("without proving that its owner ever went there,"), logic("given how easily money passes from hand to hand."),
  ], "港口附近出土的一枚硬币上刻着文字，暗示此地与远方一座商贸城市有联系，但金钱容易转手，因此不能凭此证明它的主人曾亲自前往。", [
    word("inscription", "铭文", "in- 在……上 + script 写 + -ion"), word("recovered", "找到；寻回", "recover 找回 → recovery"), word("distant", "遥远的", "di(s)- 分开 + sta 站立"),
  ], "inscription", "刻在器物上的文字，含词根 script。", "用 suggests… without proving… 区分证据支持的推测与过度推断。"),
  reading("复原乐器的声音", [
    clause("Working from a flute with one surviving hole,"), core("the maker produced three replicas"),
    modifier("that differed in pitch"), logic("because even a slight change in the missing section altered the length of the air column."),
  ], "制作者参照一支仅存一个音孔的笛子，做出了三件音高各异的复制品，因为缺失部分哪怕只有一点变化，也会改变空气柱的长度。", [
    word("replicas", "复制品", "replica 复制品 → replicate 复制"), word("column", "柱；柱状物", "拉丁语 columna 柱，air column 指管内振动的空气柱"), word("altered", "改变了", "alter 其他、改变 → alteration"),
  ], "replicas", "照原物制作的复制品，three 后用复数。", "用 Working from… 描述复原过程，再说明为什么能得到多个结果。"),
  reading("一封公文的沉默", [
    logic("When a clerk listed households liable for tax,"), core("the people"), modifier("who were exempt"),
    core("could disappear from the record,"), clause("making the list a poor guide to the size of the population."),
  ], "当书记员登记负有纳税义务的住户时，免税人口可能就此从记录里消失，使这份名单难以用来可靠地估计总人口。", [
    word("liable", "负有法律责任的", "liable for 对……负有责任 → liability"), word("exempt", "被豁免的", "ex- 向外 + empt 取 → 被取出"), word("population", "人口", "popul 人民 + -ation"),
  ], "exempt", "获准免税的，be ___ from tax。", "用 making the list a poor guide to… 解释某份名单的原始用途与使用限制。"),
  reading("预约短信发给了谁", [
    core("A reminder"), modifier("that reaches only patients with up-to-date numbers"), core("may improve attendance"),
    logic("while widening the gap between neighbourhoods,"), clause("particularly those where families move frequently."),
  ], "预约提醒只发给留有最新号码的患者，可能提高就诊率，同时却拉大街区之间的差距，尤其会影响居民经常搬家的地方。", [
    word("reminder", "提醒", "remind 提醒 + -er 事物"), word("attendance", "出席；到诊", "attend 到场 + -ance 状态"), word("frequently", "频繁地", "frequent 频繁的 + -ly"),
  ], "attendance", "attend 的名词，此处指到诊情况。", "用 may improve… while widening… 写一个兼有效率与公平影响的措施。"),
  reading("把候诊室带到车站", [
    clause("Parked beside the main bus station,"), core("the mobile clinic attracted workers"),
    modifier("whose shifts overlapped with ordinary surgery hours"), logic("because a brief visit no longer meant taking half a day off."),
  ], "流动诊所停在公交总站旁，吸引了工作时间与普通门诊时间重合的职工，因为他们看一次简短的门诊不再需要请半天假。", [
    word("mobile", "流动的", "mob 移动 + -ile 能……的"), word("overlapped", "时间上重叠", "over- 覆盖 + lap 交叠"), word("surgery", "英国社区诊所；手术", "源自希腊语「用手操作」，与 surgeon 外科医生同源；此处指诊所接诊时间"),
  ], "overlapped", "在时间上部分重合，此处与 attracted 同为过去时。", "用 whose shifts… 描写某项服务原先很难接触到的一群人。"),
  reading("更清楚的标签", [
    logic("After patients misread a label telling them to take two tablets daily,"),
    core("the pharmacist rewrote the instruction"), modifier("that had caused the confusion,"),
    clause("specifying the number of tablets for each dose and the time to take it."),
  ], "患者误读了标签上的「每日服两片」后，药剂师重写了引起混淆的说明，逐次写明每次服几片、何时服用。", [
    word("misread", "误读", "mis- 错 + read 阅读"), word("confusion", "困惑；混淆", "confuse 混淆 → confusion"), word("specifying", "明确说明", "specific 明确的 → specify"),
  ], "confusion", "与 cause 搭配，表示说明造成的困惑。", "用 specifying… 把一条容易误读的日常指示说清楚。"),
  reading("体检数字也要看分母", [
    core("The rise in diagnoses"), modifier("reported after the screening campaign"), core("may partly reflect better detection"),
    logic("rather than a sudden change in underlying illness,"), clause("a distinction worth explaining to anxious residents."),
  ], "筛查活动后报告的确诊人数增加，部分原因可能是检出能力提高，而非实际患病情况突然变化；这一差别值得向担忧的居民讲清楚。", [
    word("diagnoses", "诊断结果（复数）", "dia- 贯穿 + gno 知 → diagnosis"), word("screening", "筛查", "screen 筛查 + -ing"), word("detection", "发现；检出", "detect 查出 + -ion"),
  ], "detection", "detect 的名词，表示发现病例的能力或过程。", "用 may partly reflect… rather than… 区分一组统计变化的两种解释。"),
  reading("出院以后谁读得懂", [
    logic("Even if the instructions are medically accurate,"), core("a patient"), modifier("whose first language differs from the doctor's"),
    core("may need a demonstration"), clause("to turn a written routine into something manageable at home."),
  ], "即使说明在医学上准确无误，母语与医生不同的患者也可能需要实际演示，才能把纸上的步骤变成在家做得来的事。", [
    word("accurate", "准确的", "accurate 准确的 → accuracy"), word("demonstration", "演示", "demonstrate 展示 + -ion"), word("manageable", "可以应付的", "manage 应付 + -able 能够……的"),
  ], "manageable", "能应付得来的，manage 的形容词形式。", "用 Even if… may need… 描述一份形式正确、实际使用仍有困难的说明。"),
  reading("字幕里消失的笑话", [
    core("The translator kept the pause"), modifier("that made the audience expect a confession,"),
    clause("replacing the original pun with a different joke"), logic("because the two words sounded nothing alike in English."),
  ], "译者保留了那段让观众以为人物要坦白的停顿，但换掉了原来的双关笑话，因为那两个词在英语中的发音完全不同。", [
    word("translator", "译者", "trans- 跨越 + lat 携带 + -or 人"), word("audience", "观众", "aud 听 + -ience"), word("confession", "坦白", "confess 承认 + -ion"),
  ], "audience", "在场看表演的人，含 aud。", "用 kept… replacing… 写一次翻译中保留的效果和改变的表达。"),
  reading("没有片尾字幕的短片", [
    logic("When the extract circulated without its closing credits,"), core("viewers lost the reference"),
    modifier("that identified the original speaker,"), clause("making a satirical remark sound like the broadcaster's own opinion."),
  ], "片段在传播中失去了片尾字幕，观众因而看不到注明原发言人的信息，一句讽刺听起来便像是播出机构本人的观点。", [
    word("extract", "节选；片段", "ex- 向外 + tract 拉出"), word("circulated", "传播开来", "circul 环、圈 → circulate"), word("identified", "确认……身份", "identity 身份 → identify"),
  ], "extract", "取自更长作品的一小段，含 tract。", "用 When… without… 写一条消息如何因为缺失上下文而改变含义。"),
  reading("剧场里的一声咳嗽", [
    core("A recording"), modifier("that removes every rustle from a live performance"), core("may sound clearer"),
    logic("while giving listeners less sense of the room,"), clause("removing clues to its size and the listener's distance from the stage."),
  ], "删去现场演出所有窸窣声的录音或许更清晰，却可能让听众更难感受到演奏空间，因为有助于判断场地大小和听众距舞台远近的线索随之消失。", [
    word("recording", "录音", "record 记录 + -ing 成品"), word("performance", "演出", "perform 表演 + -ance"), word("listeners", "听众", "listen 聆听 + -er 人"),
  ], "performance", "perform 的名词，与 live 搭配表示现场演出。", "用 may sound… while giving… 说明一项音视频编辑选择的取舍。"),
  reading("博物馆的第二张标签", [
    clause("Placed beside the curator's description,"), core("a label"), modifier("written by a former factory worker"), core("draws attention to a handle"),
    modifier("that visitors might otherwise overlook"), logic("because it seems too ordinary to merit a second glance."),
  ], "前工厂工人撰写的标签放在策展人说明旁边，让人注意到一个把手；如果没有它，参观者可能会因为把手看似太过普通而径直略过。", [
    word("curator", "策展人；馆藏负责人", "cur 照料 + -ator 人"), word("description", "描述；说明", "de- + script 写 + -ion"), word("overlook", "忽视", "over- 越过 + look 看"),
  ], "overlook", "因为没有留意而错过，might 后用原形。", "用 Placed beside… 描述一项小改动如何改变参观者的注意力。"),
  reading("被剪短的采访", [
    logic("Although the editor retained the scientist's exact words,"), core("the cut removed a qualification"),
    modifier("that limited the claim to a single town,"), clause("leaving viewers with the impression that the finding applied everywhere."),
  ], "编辑虽然保留了科学家的原话，却剪掉了把论断限定在一座小镇的条件，让观众以为这一发现适用于所有地区。", [
    word("retained", "保留", "re- 回 + tain 持有"), word("qualification", "限制条件；保留意见", "qualify 限定 + -ation"), word("applied", "适用", "apply to 适用于 → applied"),
  ], "qualification", "此处指使论断范围变窄的一项限定。", "用 Although… retained… 写一次表面忠实却改变了意思的转述。"),
  reading("抄送名单上的沉默", [
    core("A manager"), modifier("who invites objections by email"), core("may hear from fewer colleagues than expected"),
    logic("if every reply goes to the whole team,"), clause("exposing junior staff to criticism before their ideas have taken shape."),
  ], "经理用电子邮件征集反对意见时，若所有回复都会发给全组，回应的同事可能少于预期，因为初级职员的想法还未成形就可能招致批评。", [
    word("objections", "反对意见", "ob- 对着 + ject 投 + -ion"), word("exposing", "使面临", "ex- 向外 + pose 放置"), word("criticism", "批评", "critic 批评者 + -ism"),
  ], "objections", "object 表示反对，其复数名词常与 invite 搭配。", "用 who invites… may hear… if… 写一个影响团队发言意愿的安排。"),
  reading("能兑现的排班承诺", [
    logic("Unless shifts are published before childcare places are allocated,"), core("a policy"), modifier("that grants parents the right"),
    clause("to request flexible hours"), core("may offer little practical relief,"), logic("however generous its wording."),
  ], "除非排班能在托育名额分配前公布，否则，即使政策措辞十分宽厚，授予父母申请弹性工时的权利也未必能在实践中减轻多少负担。", [
    word("allocated", "被分配", "allocate 分配 → allocation"), word("flexible", "灵活的", "flex 弯曲 + -ible 能……的"), word("relief", "缓解；减轻负担", "relieve 缓解 → relief"),
  ], "relief", "指压力或负担的减轻，搭配 offer practical ___。", "用 Unless… may offer little… 写一项政策生效所需的时间条件。"),
  reading("加薪数字里的工时", [
    clause("Comparing monthly pay without checking contracted hours,"), core("the committee missed a distinction"),
    modifier("that mattered to part-time staff,"), logic("since a higher total could simply mean a longer working week."),
  ], "委员会比较月薪时没有核对合同工时，因此漏掉了对兼职职工很重要的区别，较高的总收入可能仅仅意味着每周工作时间更长。", [
    word("contracted", "合同约定的", "con- 一起 + tract 拉 → contract"), word("committee", "委员会", "commit 委托 → committee"), word("distinction", "区别", "distinct 有区别的 + -ion"),
  ], "distinction", "distinct 的名词，指两个看似相同数字之间的区别。", "用 Comparing… without… 写一处工资、价格或成本比较中的疏漏。"),
  reading("政策试点是谁报名参加的", [
    core("The firms"), modifier("that volunteered for the pilot"), core("were already training their staff,"),
    logic("so"), core("their success alone cannot establish whether the subsidy would work elsewhere,"), clause("particularly in smaller workshops."),
  ], "自愿参加试点的企业原本就在培训员工，因此仅凭它们的成功无法确定补贴在其他地方，尤其在较小的作坊里，是否同样有效。", [
    word("volunteered", "自愿参加", "volunt 意愿 + -eer 从事者，亦可作动词"), word("elsewhere", "在其他地方", "else 其他 + where 哪里"), word("subsidy", "补贴", "subsidy 补助金 → subsidise 资助"),
  ], "subsidy", "政府或机构给予的经济补助，填单数名词。", "用 were already… so… cannot establish whether… 解释试点经验的局限。"),
  reading("交接班时的最后一句话", [
    logic("Before a shift ends,"), core("the outgoing supervisor asks the next team to restate the one risk"),
    modifier("that remains unresolved,"), clause("turning a routine handover into a check on what people have actually understood."),
  ], "交班前，即将下班的主管让下一班人复述尚未解决的那项风险，于是例行交接也成了检验大家究竟理解了什么的一道关口。", [
    word("supervisor", "主管", "super- 在上 + vis 看 + -or 人"), word("restate", "重述", "re- 再 + state 陈述"), word("unresolved", "尚未解决的", "un- 否定 + resolved 已解决的"),
  ], "restate", "用自己的话再说一次，含 re-。", "用 turning… into a check on… 为一个日常流程设计一次理解核对。"),
].map((entry, i) => {
  const number = String(i + 1).padStart(2, "0");
  return { ...entry, topic: topics[Math.floor(i / 5)], id: "s" + number, audio: "/studio-audio/w6-sentence-" + number + ".mp3" };
});

const derivative = (term, formation, meaning, example) => ({ term, formation, meaning, example });
const question = (prompt, target, explanation) => ({ prompt, target, explanation });
function family(name, origin, words, quiz) {
  return { name, origin, words, quiz };
}

export const rootFamilies = [
  family("spec / spic", "拉丁语 specere 表示看。spect、spic 是同源的词干形式。", [
    derivative("inspect", "in- 向内 + spect 看", "仔细检查", "Please inspect the seal before signing for the parcel."),
    derivative("prospect", "pro- 向前 + spect 看", "前景；可能性", "The prospect of a shorter commute persuaded her to move."),
    derivative("spectator", "spect 看 + -ator 人", "观众；旁观者", "A spectator at the back spotted the missing flag."),
    derivative("conspicuous", "con- 加强 + spic 看 + -uous 具有……特征的", "显眼的", "The red sticker was conspicuous against the pale door."),
  ], [
    question("验房师逐项看墙面和窗框，用哪个动词？", "inspect", "in- 与 spect 合起来强调仔细查看。"),
    question("在米色门上特别容易看见的标记，可以用哪个形容词？", "conspicuous", "spic 连接「看」，conspicuous 强调容易被注意到。"),
  ]),
  family("duct / duc", "拉丁语 ducere 表示引导、带领，过去分词词干为 duct-。", [
    derivative("conduct", "con- 一起 + duct 引导", "开展；主持", "We will conduct the interviews away from the crowded reception area."),
    derivative("introduce", "intro- 向内 + duc 引", "引入；介绍", "The college will introduce evening tutorials in September."),
    derivative("deduct", "de- 向下、去除 + duct 引", "扣除", "We deduct the deposit from your final bill."),
    derivative("aqueduct", "aqua 水 + duct 引", "输水渠；高架水道", "The old aqueduct still carries water across the valley."),
  ], [
    question("已付定金要从总价里扣掉，用哪个动词？", "deduct", "de- 指向去除，deduct A from B 表示从 B 中减去 A。"),
    question("考古记录中用来把水引过山谷的建筑叫什么？", "aqueduct", "aqua 是水，duct 指引导。"),
  ]),
  family("ject", "拉丁语 iacere 表示投、掷，派生词中常见 ject。", [
    derivative("reject", "re- 向回 + ject 投", "拒绝；驳回", "The committee may reject an application that arrives after Friday."),
    derivative("inject", "in- 向内 + ject 投", "注入", "The grant will inject new money into the library service."),
    derivative("projector", "pro- 向前 + ject 投 + -or 器物", "投影仪", "The projector needs to be closer to the screen."),
    derivative("objection", "ob- 对着 + ject 投 + -ion", "异议", "Her main objection was the lack of an evening bus."),
  ], [
    question("会上一位居民提出了反对意见，哪一个名词表示这项意见？", "objection", "ob- 有相对之意，an objection to the plan 是对计划的异议。"),
    question("把新资金注入地方服务，哪个动词与 money into 搭配？", "inject", "in- 表示向内，资金像液体一样被注入。"),
  ]),
  family("fer", "拉丁语 ferre 表示携带、承载。前缀提示携带的方向。", [
    derivative("transfer", "trans- 跨越 + fer 携带", "转移；转账", "Could you transfer the balance to my savings account?"),
    derivative("refer", "re- 向回 + fer 带", "转介；提及", "The adviser can refer you to a housing specialist."),
    derivative("infer", "in- 向内 + fer 引入", "推断", "We cannot infer a trend from one unusually busy day."),
    derivative("defer", "拉丁语 differre：dis- 分开 + fer 携带 → 把时间错开", "推迟", "The panel agreed to defer its decision until the figures arrived."),
  ], [
    question("从两张照片推断房间的用途，应选哪个动词？", "infer", "infer a conclusion from evidence 是从证据推出结论。"),
    question("把决定推迟到下周，用哪个动词？", "defer", "defer a decision 表示暂缓作出决定。"),
  ]),
  family("mit / miss", "拉丁语 mittere 表示送出，miss- 出现在多个名词形式中。", [
    derivative("transmit", "trans- 跨越 + mit 送", "传输", "The sensor can transmit readings even in heavy rain."),
    derivative("submit", "sub- 向下 + mit 送", "递交", "Please submit your travel claim by noon."),
    derivative("emission", "e- 向外 + miss 送 + -ion", "排放；排放物", "The inventory records each source of carbon emission separately."),
    derivative("permission", "per- 通过 + miss 送 + -ion", "许可", "Written permission is required to reproduce the image."),
  ], [
    question("把报销单交到财务处，哪个词直接接 claim？", "submit", "submit 指按程序提交。"),
    question("拍摄需先获得书面许可，written 后应接哪个词？", "permission", "permission 源自 permit，在此是不可数名词。"),
  ]),
  family("vert / vers", "拉丁语 vertere 表示转，vers- 是同源变体。", [
    derivative("divert", "di- 分开 + vert 转", "使改道；转移", "Roadworks will divert traffic away from the square."),
    derivative("revert", "re- 回 + vert 转", "恢复；回到", "The display will revert to its previous setting after ten seconds."),
    derivative("conversion", "con- 加强 + vers 转 + -ion", "改建；转换", "The conversion of the mill into flats took two years."),
    derivative("versatile", "vers 转 + -atile 能……的", "用途广的；多才多艺的", "A folding table is a versatile piece of furniture."),
  ], [
    question("设置会自动恢复原样，填 ___ to its previous setting。", "revert", "re- 表示回去，revert 后通常接 to。"),
    question("形容一张桌子可以胜任多种用途，应选哪个词？", "versatile", "由「能转向不同用途」理解 versatile。"),
  ]),
  family("tract", "拉丁语 trahere 表示拉，tract- 可追溯到它的过去分词。", [
    derivative("extract", "ex- 向外 + tract 拉", "提取；摘录", "The team used a scanner to extract text from the forms."),
    derivative("distract", "dis- 分开 + tract 拉", "使分心", "Incoming messages distract me when I am checking figures."),
    derivative("retract", "re- 向回 + tract 拉", "撤回；缩回", "The paper agreed to retract the inaccurate figure."),
    derivative("attraction", "at- 向着 + tract 拉 + -ion", "吸引力；景点", "The open-air pool is the town's main attraction."),
  ], [
    question("报纸公开撤回一项说法，选哪个动词？", "retract", "re- 向回，retract a claim 是收回说法。"),
    question("把数据从旧表单里提取出来，应用哪个动词？", "extract", "ex- 向外，extract data from a form 表示从表单中取出数据。"),
  ]),
  family("rupt", "拉丁语 rumpere 表示破裂，过去分词 ruptus 留下了 rupt 这一词干。", [
    derivative("interrupt", "inter- 在……之间 + rupt 断", "打断", "Could I interrupt for a moment to check that date?"),
    derivative("disruption", "dis- 分开 + rupt 断 + -ion", "中断；扰乱", "The revised route caused little disruption to passengers."),
    derivative("abrupt", "ab- 离开 + rupt 断", "突然的；生硬的", "The abrupt change of subject puzzled the interviewer."),
    derivative("erupt", "e- 向外 + rupt 破裂", "喷发；突然爆发", "A dispute can erupt when two teams share the same budget."),
  ], [
    question("谈话中想礼貌地插一句，Could I ___ for a moment?", "interrupt", "inter- 指介入两段话之间。"),
    question("改线对乘客造成的干扰很小，little 后接哪个名词？", "disruption", "disruption 指正常运转受影响。"),
  ]),
  family("cred", "拉丁语 credere 表示相信、信任，也与借贷中的信用有关。", [
    derivative("credible", "cred 相信 + -ible 能……的", "可信的", "The report needs a credible explanation for the missing entries."),
    derivative("creditor", "credit 信用、借贷 + -or 人", "债权人", "Each creditor received a copy of the repayment schedule."),
    derivative("discredit", "dis- 否定 + credit 信任", "使失去可信度", "One error does not discredit the entire survey."),
    derivative("credentials", "cred 相信 + -ential 表性质 + -s", "资历；资格证明", "The hospital checked her credentials before the interview."),
  ], [
    question("哪一词指有权要求对方还款的人？", "creditor", "creditor 是债权人，debtor 是债务人。"),
    question("雇主审核的是申请人的资格证明，应填哪个复数词？", "credentials", "credentials 通常以复数指能证明资历的材料。"),
  ]),
  family("bene / mal", "拉丁语 bene 表示好，male 表示坏。这两个相对的成分分别构成词族。", [
    derivative("beneficiary", "bene 好 + fic 做 + -ary 人（与 benefit 同源）", "受益人", "The named beneficiary will receive the scholarship directly."),
    derivative("benevolent", "bene 好 + vol 意愿 + -ent", "仁慈的；心怀善意的", "Even a benevolent landlord should put the agreement in writing."),
    derivative("malfunction", "mal- 不良 + function 运作", "出故障；故障", "A temporary malfunction stopped the lift between floors."),
    derivative("malnutrition", "mal- 不良 + nutrition 营养", "营养不良", "The survey included questions about the risk of malnutrition."),
  ], [
    question("奖学金实际发给谁，文件中可用哪个名词指受益者？", "beneficiary", "beneficiary 指从钱款、政策等获益的人。"),
    question("报告说设备运转失常，哪一个 mal- 词适用？", "malfunction", "function 表示运作，mal- 表示运作出了问题。"),
  ]),
  family("chron", "希腊语 chronos 表示时间。词首的 dia-、syn- 等可以提示时间关系。", [
    derivative("chronological", "chronology 年代顺序 → chronological 按年代顺序的", "按时间顺序的", "File the receipts in chronological order."),
    derivative("chronic", "chron 时间 + -ic 形容词后缀", "长期的；慢性的", "The report describes a chronic shortage of evening buses."),
    derivative("synchronise", "syn- 一起 + chron 时间 + -ise", "使同步", "Please synchronise the clocks before the recording starts."),
    derivative("chronicle", "chron 时间 → chronicle 编年记录", "按时间记述；编年史", "The letters chronicle the final months of the project."),
  ], [
    question("按发票日期由早到晚排列，___ order 应填什么？", "chronological", "chronological order 即时间顺序。"),
    question("让两台机器的时钟走到一致，应选哪个动词？", "synchronise", "syn- 表示一起，synchronise the clocks 即校准到同一时间。"),
  ]),
  family("bio / geo", "希腊语 bios 表示生命，gē 表示大地。这是两支不同的希腊语构词成分。", [
    derivative("biography", "bio 生命 + -graphy 书写", "传记", "Her biography draws on letters that the family had kept for decades."),
    derivative("biodiversity", "bio 生命 + diversity 多样性", "生物多样性", "The wetland survey records changes in local biodiversity."),
    derivative("geology", "geo 地球 + -logy 学科", "地质学", "A short course in geology helped us read the quarry walls."),
    derivative("geothermal", "geo 地球 + therm 热 + -al", "地热的", "Geothermal energy supplies heat to the swimming pool."),
  ], [
    question("讨论一种栖息地内多种生命形式共存，应选哪个词？", "biodiversity", "diversity 是多样性，bio 将范围缩到生命。"),
    question("从地下热源获得的能量属于哪一类 energy？", "geothermal", "geo 和 therm 分别指大地、热。"),
  ]),
  family("log", "希腊语 logos 可指话语、论述。-logue 与谈话相关，-logy 常用于学科名称。", [
    derivative("dialogue", "dia- 穿过、彼此之间 + -logue 话语", "对话", "The workshop opened a dialogue between engineers and residents."),
    derivative("monologue", "mono- 单一 + -logue 话语", "独白", "Her short monologue gave the audience a glimpse of the witness's doubts."),
    derivative("biology", "bio 生命 + -logy 学科", "生物学", "His interest in biology began with a pond behind the school."),
    derivative("logical", "logic 推理 + -al 形容词后缀", "合乎逻辑的", "That is a logical next step if the pilot succeeds."),
  ], [
    question("一人连续讲述自己的想法，剧本如何称呼这种独白？", "monologue", "mono- 指单一，说话者只有一个。"),
    question("讨论下一步行动合乎逻辑，选哪个形容词？", "logical", "logical 来自 logic，可修饰 step、argument 等。"),
  ]),
  family("scrib / script", "拉丁语 scribere 表示书写，过去分词 scriptus 解释了两种拼写的联系。", [
    derivative("transcribe", "trans- 转换 + scrib 写", "转写；誊录", "Could you transcribe the last minute of the interview?"),
    derivative("prescription", "pre- 预先 + script 写 + -ion", "处方", "Take the prescription to the pharmacy across the road."),
    derivative("manuscript", "manu 手 + script 写", "手稿；待出版稿件", "The editor returned the manuscript with a question in the margin."),
    derivative("inscription", "in- 在……上 + script 写 + -ion", "铭文；题词", "The inscription above the entrance names the original builder."),
  ], [
    question("把访谈录音逐字写下来，用哪个动词？", "transcribe", "transcribe a recording 指把语音转成文字。"),
    question("刻在桥墩上纪念建造者的文字叫什么？", "inscription", "in- 指在物体上，script 指书写。"),
  ]),
  family("port", "拉丁语 portare 表示搬运、携带。前缀常指明方向。", [
    derivative("import", "im- 向内 + port 搬运", "进口；导入", "You can import the timetable straight into your calendar."),
    derivative("export", "ex- 向外 + port 搬运", "出口；导出", "Please export the final chart as a PDF."),
    derivative("portable", "port 携带 + -able 能……的", "便携的", "A portable screen turns the meeting room into a small cinema."),
    derivative("transport", "trans- 跨越 + port 搬运", "运输", "The museum hired a specialist to transport the fragile model."),
  ], [
    question("一台设备能拎着走，用哪个形容词？", "portable", "-able 指可以，portable 的字面线索是可以携带。"),
    question("把外部日程表导入日历应用，用哪个动词？", "import", "im- 表示向内，数据进入当前应用。"),
  ]),
  family("struct", "拉丁语 struere 表示建造、堆叠，struct- 是其过去分词词干。", [
    derivative("construct", "con- 一起 + struct 建造", "建造；构建", "Use these figures to construct a simple cost comparison."),
    derivative("instructor", "in- 向内 + struct 建立 + -or 人", "指导员；授课者", "The instructor paused to let us try the exercise ourselves."),
    derivative("obstruction", "ob- 挡在前面 + struct 堆起 + -ion", "障碍物；阻塞", "A fallen branch caused an obstruction at the gate."),
    derivative("restructure", "re- 重新 + structure 结构", "重组", "They voted to restructure the service around local hubs."),
  ], [
    question("不增加人手，重新组织现有部门，应选哪个动词？", "restructure", "re- 指重新调整已有的结构。"),
    question("掉落的树枝堵住入口，用哪个名词表示通行障碍？", "obstruction", "ob- 指挡在前面，obstruction 表示阻塞或阻碍物。"),
  ]),
  family("grad / gress", "拉丁语 gradi 表示迈步，过去分词 gressus 与它同源。", [
    derivative("gradual", "grad 步 + -ual 表性质", "渐进的", "We noticed a gradual improvement in journey times."),
    derivative("progress", "pro- 向前 + gress 走", "进步；进展", "The builder sent weekly photographs to show progress."),
    derivative("regress", "re- 向后 + gress 走", "倒退", "The service could regress if the evening shift disappears."),
    derivative("digression", "di- 离开 + gress 走 + -ion", "离题；题外话", "A brief digression about ticket design drew the loudest laugh."),
  ], [
    question("一个月比一个月稍有改善，哪个形容词强调逐步发生？", "gradual", "grad 的基本意象是一步一步。"),
    question("发言者暂时偏离了题目，a brief ___ 指什么？", "digression", "di- 指离开原路，引申为离题。"),
  ]),
  family("vid / vis", "拉丁语 videre 表示看见。vid、vis 都能帮助识别与查看相关的词。", [
    derivative("visible", "vis 看 + -ible 能……的", "看得见的", "The house number is barely visible from the road."),
    derivative("revise", "re- 再 + vis 看", "修订；复习", "We need to revise the estimate after seeing the site."),
    derivative("evidence", "e- 向外 + vid 看 + -ence", "证据", "The photographs provide evidence of damage to the frame."),
    derivative("supervision", "super- 在上 + vis 看 + -ion", "监督；指导", "Trainees carry out their first interviews under supervision."),
  ], [
    question("获得新信息后需要重新看一遍预算并修订，用哪个动词？", "revise", "re- 和 vis 给出「再看」的线索。"),
    question("实习生在有经验的同事指导下工作，under 后接哪个名词？", "supervision", "under supervision 是在指导、监督之下。"),
  ]),
  family("cede / ceed", "拉丁语 cedere 表示走、让步；前缀决定向前走、退去还是让出。", [
    derivative("precede", "pre- 在前 + cede 走", "在……之前", "A two-minute introduction will precede the demonstration."),
    derivative("proceed", "pro- 向前 + ceed 走", "继续进行", "We can proceed once everyone has reviewed the draft."),
    derivative("recede", "re- 向后 + cede 走", "退去", "The path reappears as the floodwaters recede."),
    derivative("concede", "con- 加强 + cede 让步", "承认；让步", "I concede that the revised route serves more households."),
  ], [
    question("水位开始退下，哪个动词与 floodwaters 搭配？", "recede", "re- 指向后，水向后退。"),
    question("辩论中承认对方的一点有道理，可说 I ___ that…", "concede", "concede a point 是承认一点或作出让步。"),
  ]),
  family("press", "拉丁语 premere 表示按、压，过去分词 pressus 留下了 press。", [
    derivative("compress", "com- 一起 + press 压", "压缩", "Compress the attachment before you send it."),
    derivative("express", "ex- 向外 + press 压", "表达", "The form gives tenants space to express a concern in their own words."),
    derivative("suppress", "sup- 向下 + press 压", "抑制；压下", "The chair made no attempt to suppress disagreement."),
    derivative("impression", "im- 向内 + press 压 + -ion", "印象；压痕", "The pitch left a favourable impression on the panel."),
  ], [
    question("为了让附件更小，应对文件做什么？", "compress", "com- 表示聚在一起，compress a file 指压缩文件。"),
    question("把会上不同的声音压下去，应选哪个动词？", "suppress", "sup- 向下，suppress disagreement 即压制异议。"),
  ]),
  family("pos / pon", "拉丁语 ponere 表示放置，过去分词 positus 给出了 pos / posit 这一变体。", [
    derivative("position", "posit 放置 + -ion", "位置；安置", "Please mark the position of the leak on the plan."),
    derivative("deposit", "de- 向下 + posit 放", "押金；存放", "The landlord returned our deposit within a week."),
    derivative("postpone", "post- 往后 + pon 放", "推迟", "The council agreed to postpone the hearing until June."),
    derivative("component", "com- 一起 + pon 放 + -ent", "部件；组成部分", "The battery is the most expensive component to replace."),
  ], [
    question("把听证会日期往后放，选哪个词？", "postpone", "post- 是后，pon 是放，postpone a hearing 即延期举行。"),
    question("把零部件组合起来组成机器，单个部件叫什么？", "component", "com- 与 pon 合起来给出「放在一起组成」的线索。"),
  ]),
  family("tend / tens", "拉丁语 tendere 表示拉伸、朝向，tens- 也保留了绷紧的意象。", [
    derivative("extend", "ex- 向外 + tend 伸", "延长；扩展", "Could we extend the booking by one night?"),
    derivative("tension", "tens 绷紧 + -ion", "张力；紧张关系", "The new timetable eased tension between the two teams."),
    derivative("intense", "in- 加强 + tens 拉紧", "强烈的", "Public interest in the inquiry remained intense."),
    derivative("tendency", "tend 朝向 + -ency 性质", "倾向", "The figures show a tendency for weekday bookings to cluster around noon."),
  ], [
    question("希望住宿多延一天，哪个词能接 the booking？", "extend", "ex- 向外，extend 表示延伸时间或范围。"),
    question("两个团队关系紧绷，ease the ___ 应填哪个词？", "tension", "tension 从身体的拉紧引申到人际关系的紧张。"),
  ]),
  family("val / vail", "拉丁语 valere 表示有力量、有价值，经法语进入英语后可见 val、vail 等拼写。", [
    derivative("valid", "val 有效力 + -id 表性质", "有效的；有根据的", "This ticket is valid on local trains after nine."),
    derivative("evaluate", "e- 向外 + value 价值 + -ate", "评价；评估", "We need more than sales figures to evaluate the trial."),
    derivative("prevail", "pre- 在前 + vail 有力量", "占上风；流行", "A quieter approach eventually began to prevail."),
    derivative("available", "avail 有用 + -able 能……的", "可用的；有空的", "A smaller room is available if the hall is fully booked."),
  ], [
    question("判断车票是否仍有效，应选哪个形容词？", "valid", "a valid ticket 是被承认、仍有使用效力的票。"),
    question("一种意见最终占了上风，哪一个动词合适？", "prevail", "vail 联系到有力量，prevail 指占上风。"),
  ]),
  family("aud / dict", "拉丁语 audire 表示听，dicere 表示说。这两支词族分别从接收和发出话语的角度记忆。", [
    derivative("audible", "aud 听 + -ible 能……的", "听得见的", "The final announcement was barely audible from the rear carriage."),
    derivative("auditorium", "audit 听 + -orium 场所", "礼堂；观众厅", "The smaller auditorium has better acoustics for unamplified speech."),
    derivative("predict", "pre- 预先 + dict 说", "预测", "It is difficult to predict demand before the first term starts."),
    derivative("contradict", "contra- 相反 + dict 说", "反驳；与……矛盾", "The receipt appears to contradict the date on the delivery note."),
  ], [
    question("从最后一排勉强听得见，barely 后应填哪个形容词？", "audible", "aud 指听，-ible 指能够。"),
    question("两份记录所说的内容相互矛盾，用哪个动词？", "contradict", "contra- 表相反，contradict a statement 表示与说法相抵触。"),
  ]),
].map(({ name, origin, words, quiz }, i) => ({
  id: "r" + String(i + 1).padStart(2, "0"),
  name,
  origin,
  words,
  quiz: quiz.map(({ prompt, target, explanation }, q) => {
    const terms = words.map((w) => w.term);
    const start = (i + q) % terms.length;
    const options = [...terms.slice(start), ...terms.slice(0, start)];
    return { prompt, options, answer: options.indexOf(target), explanation };
  }),
}));
