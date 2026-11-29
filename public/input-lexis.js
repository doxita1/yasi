// Each entry is an original usage task: English paraphrase, Chinese distinction, constrained gap, answer, related form.
const group = (title, focus, transfer, rows) => ({
  title,
  focus,
  transfer,
  terms: rows
    .trim()
    .split("\n")
    .map((line) => {
      const [term, definition, nuance, gap, answer, stem] = line.split("|");
      return {
        term,
        definition,
        nuance,
        gap,
        answer,
        stem,
        example: gap.replace("____", answer),
      };
    }),
});
export const lexisModules = [
  group(
    "研究与证据",
    "区分测量误差、相关与因果",
    "向导师解释为什么一项试点结果还不足以支持全面实施。",
    `
confounding variable|a third factor that can distort an apparent link|混杂变量同时牵涉解释变量和结果，不能笼统写成任何未知因素。|Income was a possible ____ in the analysis of diet and illness.|confounding variable|confound
selection bias|distortion caused by the way participants are recruited|选择偏差指样本进入研究的机制有偏，扩大同一来源样本未必能消除。|Recruiting only regular cyclists introduced ____ into the survey.|selection bias|select / bias
corroborate|provide independent support for a claim|常搭配 findings、account 或 evidence，强调外部证据相互印证。|The satellite records ____ the residents' account of a longer drought.|corroborate|corroboration
tentative conclusion|a judgement that still needs stronger support|tentative 表示证据尚有限，可以修订，区别于 vague。|With data from only two schools, this must remain a ____.|tentative conclusion|tentatively / conclude
replicate a finding|obtain a similar result in an independent test|强调其他样本或研究者能再现结果，区别于反复抄写同一数字。|A second laboratory was unable to ____ obtained in the pilot.|replicate a finding|replication / find
underlying mechanism|the process that explains how an effect occurs|描述现象背后的作用过程，单纯列举相关性并未说明 mechanism。|The interviews offered clues to the ____ behind the drop in applications.|underlying mechanism|underlie / mechanism
statistically significant|unlikely under a stated statistical null model at the chosen threshold|统计显著不等于效果大，通常还需说明效应量或实际意义。|The improvement was ____ but too small to notice in daily use.|statistically significant|statistics / significance
account for variation|explain why measured outcomes differ|account for 接差异或变化；account to 是向人说明责任。|Differences in soil depth may ____ in crop yields.|account for variation|account / vary
empirical evidence|information based on observation or measurement|强调可观察数据，区别于道理上 plausible 的推测。|The proposal has a coherent rationale but little ____ to support it.|empirical evidence|empirically / evidence
warrant caution|justify a careful interpretation or decision|warrant 作动词直接接名词，语气比 prove 更审慎。|The missing records ____ when interpreting the apparent improvement.|warrant caution|warrant / cautious
`,
  ),
  group(
    "城市与政策",
    "政策干预、分配与替代效应",
    "给市议会写一段分析，说明交通政策可能让谁得益、让谁承担代价。",
    `
unintended consequence|an outcome that was not part of a policy's aim|不一定是负面结果；写清受影响群体才有分析价值。|A longer queue at suburban clinics was an ____ of closing the central clinic.|unintended consequence|intend / consequent
disproportionate burden|a cost falling unusually heavily on one group|disproportionate 是相对份额失衡，不能只理解为绝对数额很大。|A flat transport levy places a ____ on low-income commuters.|disproportionate burden|proportion / burden
targeted intervention|an action directed at a specified group or problem|targeted 比 general 更强调对象和范围，常与 universal measure 对照。|Free evening buses were designed as a ____ for shift workers.|targeted intervention|target / intervene
allocate resources|assign limited means to competing uses|allocate X to Y；避免 allocate for somebody X 的机械搭配。|Councils must ____ across housing, transport and public health.|allocate resources|allocation / resource
regulatory framework|the set of rules governing an activity|framework 是制度整体，rule 是其中一项要求。|Short-term rentals expanded before a coherent ____ was in place.|regulatory framework|regulate / framework
unmet demand|need for a service that the current supply fails to satisfy|指需求未得到满足，必须区分没有需求与没有能力提供服务。|Long queues after the last bus point to considerable ____ for late-night travel.|unmet demand|meet / demand
spatial distribution|the pattern of locations across an area|指地理分布，不是平面图的绘制方法。|A citywide average conceals the ____ of public parks.|spatial distribution|space / distribute
public consultation|a formal process for seeking people's views|consultation 表示公众参与流程，不等于最终依投票决定。|The route was revised after a ____ revealed concerns about pedestrian access.|public consultation|public / consult
offset the cost|counterbalance an expense wholly or partly|offset 可能仅抵消一部分，未说明时不要擅自写完全消除。|Revenue from parking permits could ____ of maintaining bus shelters.|offset the cost|offset / costly
policy compliance|the degree to which rules are followed|compliance with 后接规定；区别于 whether the rule is effective。|Clearer signs improved ____ without changing the penalties.|policy compliance|policy / comply
`,
  ),
  group(
    "环境与资源",
    "生态修复、暴露与有限资源",
    "讨论用单一指标评价湿地修复工作的局限。",
    `
habitat fragmentation|the division of a habitat into disconnected patches|生境破碎化不同于面积全毁，即便总面积相近也会影响迁移。|The new service road accelerated ____ along the valley.|habitat fragmentation|habitat / fragment
restore biodiversity|bring back a wider variety of living organisms|restore 指恢复曾存在的状况，不能用一个物种数量替代多样性。|Planting a single fast-growing species will not necessarily ____.|restore biodiversity|restoration / biodiverse
cumulative impact|the combined effect of repeated or separate actions|强调时间或来源的叠加，区别于某一次事件的冲击。|The assessment considered the ____ of several small drainage schemes.|cumulative impact|accumulate / impact
finite resource|a supply that has a limited total quantity|finite 指总量有上限，scarce 指当前相对需求不足。|Usable groundwater is a ____ in this basin.|finite resource|finite / resource
ecological resilience|the capacity of an ecosystem to recover after disturbance|resilience 不是完全不受影响，而是受扰后仍能恢复功能。|A diverse seed bank can increase ____ after a fire.|ecological resilience|ecology / resilient
mitigate damage|reduce the severity of harm|mitigate 搭配 damage 或 risk，不能直接理解为彻底预防。|Vegetated strips can ____ caused by runoff from farmland.|mitigate damage|mitigation / damaging
seasonal fluctuation|a recurring change associated with the time of year|fluctuation 指上下波动，与单向长期增长不同。|One dry month may reflect a ____ rather than a permanent decline.|seasonal fluctuation|season / fluctuate
exceed a threshold|go beyond the point at which a response changes|threshold 是效应或行动的临界点，非任意平均值。|Nutrient levels must ____ before the warning system is triggered.|exceed a threshold|excess / threshold
resource depletion|the progressive exhaustion of a supply|depletion 强调储量变少，不能仅用消耗量很大代替长期趋势。|Faster extraction has raised concerns about ____ in the region.|resource depletion|resource / deplete
conservation priority|an issue selected for early protection efforts|作为 priority 必须有取舍依据，如濒危程度或可恢复性。|Reconnecting the two wetlands became a ____ once migration data were available.|conservation priority|conserve / prioritise
`,
  ),
  group(
    "技术与工作",
    "采用新工具时的效率、权衡与问责",
    "给项目经理解释自动化提高效率的条件和需要保留的人工环节。",
    `
operational efficiency|how effectively routine work uses time and resources|强调投入与产出的关系，不能只以人员减少为证。|Automating routine checks improved ____ but increased the need for specialist oversight.|operational efficiency|operate / efficient
adopt a precautionary approach|act cautiously when potential harm is uncertain|形容词 precautionary 修饰 approach，通常说明为何证据不足时先限制风险。|The hospital chose to ____ before replacing human review.|adopt a precautionary approach|precaution / approach
implementation barrier|an obstacle to putting a plan into practice|关注执行阶段，与设计目标本身不同。|A lack of training proved a greater ____ than the cost of the software.|implementation barrier|implement / barrier
retain oversight|keep responsibility for supervising a process|oversight 在此是监督，也可能表示疏忽；需结合动词判断。|Managers should ____ of exceptions even when routine decisions are automated.|retain oversight|retention / oversee
informed consent|permission given with an understanding of the relevant facts|告知用途和风险后自愿同意，不能等同于沉默接受。|Collecting identifiable recordings required ____ from each participant.|informed consent|inform / consent
technical feasibility|whether a proposal can be achieved with available methods|技术可行不自动等于经济划算或伦理可接受。|The trial demonstrated ____ but did not establish long-term affordability.|technical feasibility|technical / feasible
transferable skills|abilities useful across different roles or settings|transferable 表示可迁移，通常举沟通、组织或分析能力。|The programme prioritises ____ rather than knowledge of one software version.|transferable skills|transfer / skill
reduce dependency|make a system less reliant on something else|dependency on 后接被依赖对象；必要时写明依赖主体。|Training two coordinators could ____ on a single expert.|reduce dependency|reduce / dependent
systematic error|a repeatable tendency to produce biased measurements|误差有方向或规律，重复测量不能像随机噪声那样简单抵消。|The same calibration fault introduced a ____ into every reading.|systematic error|systematically / error
allocate responsibility|assign ownership of a decision or task|明确谁负责；与分配预算 allocate funding 区分。|The agreement must ____ for reviewing decisions the software cannot explain.|allocate responsibility|allocation / responsible
`,
  ),
  group(
    "教育与社会",
    "准入机会、评价指标和长期效果",
    "评价一个助学计划是否真正改善了参与机会，而不仅是提高了报名量。",
    `
equitable access|a fair opportunity to obtain a service or resource|equitable 强调公平，可因需要给予不同支持，并非人人份额相同。|A digital-only application process may undermine ____ for rural applicants.|equitable access|equity / accessible
attainment gap|a difference in educational outcomes between groups|指结果差距，不直接说明是努力、能力还是机会造成。|The extra tuition narrowed the ____ in mathematics but not in reading.|attainment gap|attain / gap
prior attainment|achievement measured before a later intervention|对比组间原有成绩，避免把起点差误判为干预效果。|We adjusted the comparison for ____ at the start of the course.|prior attainment|prior / attain
intrinsic motivation|the desire to do something for its own sake|内在动机与为奖金或惩罚驱动的 external incentive 相区分。|Removing the prize did little to reduce learners' ____.|intrinsic motivation|intrinsically / motivate
sustain engagement|maintain active involvement over time|强调持续参与，不仅仅是点击报名或一次出席。|Short feedback sessions helped tutors ____ after the initial workshop.|sustain engagement|sustainable / engage
unequal distribution|an uneven allocation across people or groups|说清分配的对象和群体，避免抽象宣称不公平。|The headline figure disguises the ____ of mentoring time across schools.|unequal distribution|unequal / distribute
social mobility|movement between social or economic positions|不是人口地理迁移；常结合代际机会讨论。|The scholarship was intended to support ____ across generations.|social mobility|social / mobile
positive externality|a benefit accruing to people outside the original transaction|强调第三方获得额外收益，区别于购买服务者直接获得的好处。|Reduced disease transmission among unvaccinated residents is a ____ of vaccination.|positive externality|positive / external
benchmark performance|compare outcomes against a clearly defined reference|benchmark 常接 against，说明参照对象；与只记录成绩有别。|Teachers used a common assessment to ____ against national standards.|benchmark performance|benchmark / perform
longitudinal study|research that follows observations over an extended period|追踪时间变化，区别于同一时点查看不同群体。|A ____ would show whether the improvement lasted beyond graduation.|longitudinal study|longitudinal / study
`,
  ),
  group(
    "数据与论证",
    "界定范围、比较幅度以及审慎表达",
    "在研究小结里区分绝对增加、相对变化与尚待验证的解释。",
    `
relative increase|growth expressed in relation to the starting value|相对增幅以起始值为分母；从 10% 到 15% 是五个百分点，也是 50% 的相对增长。|A rise from ten to fifteen represents a fifty per cent ____.|relative increase|relatively / increase
absolute difference|the numerical distance between two values|强调原始单位的差，区别于百分比变化。|The ____ between the two waiting times was three minutes.|absolute difference|absolutely / differ
hold other variables constant|keep other relevant factors fixed while comparing an effect|是分析时的控制条件；不能只凭起点与终点相同就宣称中间都稳定。|To isolate the role of tuition fees, analysts must ____.|hold other variables constant|hold / vary / constancy
substantial variation|a considerable spread or difference in observations|variation 不等同于误差，可来自真实群体差异。|Similar averages can conceal ____ between individual neighbourhoods.|substantial variation|substantially / vary
qualified support|agreement that includes reservations or conditions|qualified 在此是有保留的，非获得资格的。|The review offered ____ for expansion, conditional on independent monitoring.|qualified support|qualify / support
counter an argument|respond to an opposing claim with reasons or evidence|counter 是及物动词，不能写 counter to an argument。|One example alone cannot ____ based on a large body of data.|counter an argument|counter / argue
a plausible explanation|an account that could reasonably be true|plausible 表示合理可能，并不意味着已被证明。|Seasonal demand provides ____ for the temporary price rise.|a plausible explanation|plausibly / explain
outweigh the drawbacks|have benefits greater than the disadvantages|outweigh 直接接比较对象；论证要说明比较依据。|In remote districts the savings may ____ of a less frequent service.|outweigh the drawbacks|outweigh / drawback
draw a distinction|identify a meaningful difference between two things|常用 between A and B，区别于 draw a conclusion。|The report should ____ between reduced demand and inadequate supply.|draw a distinction|draw / distinct
interpret with caution|treat a finding as provisional because of limits in the evidence|可用于审慎限定推论；具体写出限制比只堆模糊词更有力。|These self-reported estimates are figures we should ____.|interpret with caution|interpretation / cautious
`,
  ),
  group(
    "听力高频同义替换",
    "听清预订、收费与行程变更中的限定条件",
    "向迟到的队友转述活动安排，说清哪些费用已含、哪些服务需要另付费。",
    `
reserve in advance|book before the day of a visit|题干中的 advance booking 对应先订再来；walk in 表示现场直接到访。|School groups must ____ because each workshop has only twelve places.|reserve in advance|reservation / advance
at no extra charge|included in the price already paid|听到 included in the fee 应区分已付费用和完全免费。|Guests who buy a day pass can use the lockers ____.|at no extra charge|extra / charge
join the waiting list|add one's name to the queue for a place that may become free|听到 take your name if someone cancels 代表候补，仍要等空位。|Since both workshops are full, the receptionist suggests we ____.|join the waiting list|wait / list
collect in person|go to a place oneself to pick something up|听到 come to the desk yourself 对应本人自取；留意是否取消了邮寄服务。|Tickets ordered after Monday are available to ____ at the theatre.|collect in person|collection / person
a refundable deposit|money paid up front that can be returned|听到 get it back 要核对退款条件；区分押金和不退的预订费。|To borrow a recorder, students leave ____ at the desk.|a refundable deposit|refund / deposit
proof of identity|a document showing who someone is|Bring something with your name and photo 指向身份证明；账单通常用于证明住址。|Visitors collecting a badge must show ____ at the gate.|proof of identity|prove / identify
limited places|a small number of spots available|听到 room for only eight 指名额有限；是否已经满员需听后文。|There are ____ on the archive tour because the lift is so small.|limited places|limit / place
bring the date forward|move an event to an earlier day|听到 a week earlier 应前移；put back 则是推迟。|The organisers want to ____ so that trainees can attend before term ends.|bring the date forward|bring / forward
optional extra|something available in addition to the basic package|听到 you can add it for a fee 说明可加购；基础套餐并不包含该项。|The guided walk is an ____ for visitors who buy the standard ticket.|optional extra|option / extra
an alternative entrance|another way into a building or site|题干 another way in 对应备用入口；跟紧维修期间的指示，别选平时的入口。|While the front steps are being repaired, the ramp provides ____.|an alternative entrance|alternative / enter
`,
  ),
  group(
    "阅读高频同义替换",
    "从改写后的题干定位原文，核对范围、程度与时间",
    "为一项考古发现写两句摘要，分别说明数据支持的解释和目前仍缺少的证据。",
    `
conceal information|keep facts from being seen or known|原文里的 hide details 可对应 conceal，但要核对是谁隐瞒、向谁隐瞒。|The design of a citywide average may ____ about individual districts.|conceal information|concealment / inform
be reluctant to|be unwilling or hesitant to do something|reluctant 表示意愿低；不能据此推定当事人最终拒绝行动。|Farmers may ____ share records if the purpose of the survey is unclear.|be reluctant to|reluctance / willingness
be confined to|be limited to a particular place or group|对应 only found in；原文说 mostly in 时尚有例外，不能改为仅限。|During the first trial, recruitment will ____ the two coastal districts.|be confined to|confine / confinement
trace the origin of|identify where something began or came from|题干问来源时要定位产地或起点；用途和最后发现的位置可能不同。|Researchers used the clay's mineral profile to ____ the ceramic bowls.|trace the origin of|trace / originate
prior to settlement|before people established a permanent community|prior to 标记发生顺序；看到 settlers arrived later 要把两件事放回时间轴。|Pollen records reveal which trees grew on the island ____.|prior to settlement|prior / settle
serve the same purpose|perform the same function|在功能上相同不要求外形或材料相同；purpose 指用途。|Although they differ in shape, these two tools ____.|serve the same purpose|serve / purpose
little is known about|there is limited knowledge of a subject|little 指研究不足；不能把资料稀少推成相关活动从未发生。|Despite several excavations, ____ the workers' diet.|little is known about|little / knowledge
in the absence of|when something needed is missing|题干 without dates 对应缺失日期；找清被省略的信息具体是什么。|A sequence of repairs is difficult to establish ____ dated records.|in the absence of|absent / absence
be attributed to|be explained as a result of a stated factor|被动结构里 to 后是被认为的原因；注意 may 等限定词。|The change in surface colour may ____ prolonged exposure to salt.|be attributed to|attribute / attribution
remain intact|stay whole and undamaged|intact 描述保存状况；仍在原址并不能直接说明保存完好。|The outer walls could ____ even if the timber roof collapsed.|remain intact|remain / intact
`,
  ),
  group(
    "因果与影响论证",
    "区分触发因素、作用过程、长期影响和因果归属",
    "讨论票价补贴怎样影响通勤选择，并指出一个也可能解释乘客增长的因素。",
    `
give rise to|cause something new to develop|to 后接结果名词，常用来引出一种新问题或需求。|A sudden fall in fares can ____ demand for later trains.|give rise to|rise / give
stem from|have a particular source or cause|主语是待解释的结果，from 后接成因，留意方向。|Delays at this junction often ____ uneven spacing between buses.|stem from|stem / source
set off a chain reaction|trigger a sequence in which one change causes the next|需要说清至少一个中间环节，说明为何最初的小变化会继续传导。|Closing the only village shop could ____ as fewer visitors stop nearby.|set off a chain reaction|chain / react
ease pressure on|make a demand or burden on something less severe|on 后说明承压对象；用候诊时间等可观察指标支持判断。|Evening clinics may ____ hospital waiting rooms.|ease pressure on|ease / pressure
place a strain on|increase the demands made on a limited resource|strain 指资源承压，常接 staff、budgets 或 services。|Extra departures may ____ the depot's small maintenance team.|place a strain on|strain / demand
compound the problem|make an existing difficulty more serious|前文需先有问题，再引入加重它的另一因素。|Cutting evening services would ____ for workers who already face long waits.|compound the problem|compound / problem
a knock-on effect|an indirect consequence of an earlier change|区分直接变化与后续传导，常用 an effect on 引出受影响对象。|Faster unloading had ____ on delivery times further down the route.|a knock-on effect|knock-on / effect
act as a deterrent|discourage someone from taking a particular action|deterrent to 后可接名词或动名词；侧重对行为意愿的抑制。|An unpredictable closing time may ____ to families planning a visit.|act as a deterrent|act / deter
reinforce existing inequalities|make established differences in opportunity more persistent|必须指明原有差异及其被加强的过程，如宽带接入影响在线申请。|Requiring every applicant to own a laptop could ____.|reinforce existing inequalities|reinforce / unequal
break the cycle|interrupt a repeating sequence of causes and effects|先明确循环中的反馈关系，再写干预切断的是哪一环。|A travel grant can ____ of missing interviews because transport is unaffordable.|break the cycle|break / cyclical
`,
  ),
  group(
    "观点、让步与反驳",
    "承认部分依据、提出检验条件并限定结论",
    "回应「延长开放时间就一定能增加使用率」，承认一个合理前提并举一个例外。",
    `
a valid objection|a reasonable point raised against an idea|valid 肯定异议有依据，随后可讨论它是否足以推翻结论。|The lack of night buses is ____ to moving every class to the evening.|a valid objection|valid / object
concede the point|accept a specific part of another person's argument|只承认前述的具体论点，接下来可以保留总体立场。|Even supporters of the trial should ____ that early users had extra help.|concede the point|concession / point
open to debate|still subject to reasonable disagreement|常用 whether 引出争议；应交代争论的依据或尚待澄清的条件。|Whether evening classes suit parents with young children remains ____.|open to debate|open / debatable
a necessary condition|a requirement without which an outcome cannot occur|必要条件只说明缺少它时目标无法实现；具备它后仍可能需要别的条件。|For a remote interview, a working connection is ____ for taking part.|a necessary condition|necessity / conditional
weigh the evidence|consider how convincing the available information is|weigh 强调比较证据的质量和分量，常放在下结论之前。|Before replacing the service, councillors should ____ from both towns.|weigh the evidence|weigh / evidence
call into question|cast doubt on a claim or assumption|后接被质疑的名词；质疑证据力度不等于已经推翻论点。|The missing weekend figures ____ the claim that all users saved time.|call into question|call / question
rest on an assumption|depend on something accepted without proof|可接 that 从句说明论证依赖的前提，再检查前提是否成立。|Both cost estimates ____ that the venue will waive its fee.|rest on an assumption|rest / assume
an isolated case|a single occurrence without an established pattern|用于限制个案推广；多个独立样本才有助于判断普遍性。|One cancelled session may be ____ rather than evidence of poor planning.|an isolated case|isolate / case
qualify a claim|make a statement more precise by adding limits|说明适用的人群或条件，避免把局部判断推广到所有情形。|A writer can ____ about late opening by specifying which branches gained readers.|qualify a claim|qualification / claim
reach a consensus|come to a shared judgement after discussion|常接 on 加议题；达成共识并不说明判断必然正确。|The panel could not ____ on whether to extend the scheme.|reach a consensus|reach / consensus
`,
  ),
  group(
    "图表与变化趋势搭配",
    "准确描述趋势、峰谷、交叉以及份额差距",
    "用两三句英文描述某馆每月到访人数：一月 800，三月 1,200，此后三个月维持在 1,200 左右。",
    `
rise steadily|increase at a fairly consistent pace|steadily 描述速度较平稳；需要多个连续时点支持。|The monthly totals ____ from 400 in April to 600 in June in equal steps.|rise steadily|rise / steady
fall sharply|decrease by a large amount over a short interval|sharply 描述陡降；写清发生在哪段时间。|After the summer peak, visitor numbers ____ in the first week of September.|fall sharply|fall / sharp
level off|stop rising or falling and become relatively stable|前面应有升降趋势；后接 at 引出稳定后的水平。|After three months of growth, the monthly figures ____ at about 1,200.|level off|level / stable
peak at|reach a highest recorded level of|at 后跟峰值，可另用 in 引出时间。|The projections suggest that passenger numbers will ____ 90,000 in August.|peak at|peak / maximum
reach a low of|fall to the lowest recorded figure of|of 后给数值，月份另用 in；需在比较范围内确为最低。|During the winter break, daily bookings ____ just thirty.|reach a low of|reach / low
fluctuate around|move up and down near a stated level|around 后接中心值，不能据单次下降就判断波动。|In the chart, weekly rents ____ 200 pounds without a sustained rise or fall.|fluctuate around|fluctuation / around
account for half|make up fifty per cent of a total|of 后交代总体；不要把份额和增长率混写。|At 600 out of 1,200 entries, local residents ____ of all visits.|account for half|account / half
percentage points|units measuring the absolute difference between percentages|份额从 20% 到 26% 增加 6 个百分点；相对增幅则为 30%。|The bus share rose from 20 to 26 per cent, a gain of six ____.|percentage points|percentage / point
narrow the gap|reduce the difference between two values|差距缩小不必然意味着后来者超过前者，需核对两条序列。|Faster growth in the smaller town helped ____ between the two totals.|narrow the gap|narrow / gap
overtake rail travel|move from below to above the figure for rail travel|写明交叉前后的排序；单个时点较高不足以说明反超。|In trips per resident, cycling is projected to ____ by 2030.|overtake rail travel|overtake / rail
`,
  ),
  group(
    "职场与生活高频词伙",
    "描述求职、排班、休假及个人预算安排",
    "为刚接受轮班工作的朋友提出两条建议，解释如何应对排班变化或安排家庭支出。",
    `
extend the deadline|move the latest accepted date for a task to a later point|雇主同意 give you another week 表示延期；留意新期限是否已经确定。|The supervisor agreed to ____ so that the samples could be tested twice.|extend the deadline|extension / deadline
work flexible hours|have some choice over when to start and finish work|flexible 指时间可调整；不能据此断定每周总工时更少。|Parents may ____ if someone is available to cover the reception desk.|work flexible hours|work / flexibility
swap shifts|exchange scheduled work periods with a colleague|swap 表示双方互换班次；仅替别人代班则可说 cover a shift。|Could we ____ so that I work your Friday and you take my Tuesday?|swap shifts|swap / shift
apply for leave|formally ask for time away from work|apply for 后接申请的事项，apply to 后通常接受理方。|Staff must ____ before buying tickets for the trip.|apply for leave|application / leave
take on responsibility|agree to be in charge of a task or decision|介词 on 含主动承担之意，responsibility for 后面写明职责。|After training, Maya agreed to ____ for the weekend rota.|take on responsibility|take / responsible
gain practical experience|develop skills by actually doing a task|practical 强调动手实践，可以用于实习、志愿服务和项目任务。|Working alongside a repair technician helped Jin ____.|gain practical experience|practical / experience
job satisfaction|the fulfilment a person gets from their work|描述对工作本身的满意程度，可结合自主权或同事关系说明。|Greater control over shift times improved ____ among the kitchen staff.|job satisfaction|job / satisfied
make ends meet|manage to pay for one's basic needs|常用于说明固定开支与有限收入之间的压力。|When the rent went up, fewer shifts made it harder to ____.|make ends meet|ends / meet
set money aside|save part of one's income for later use|后接 for 说明用途；表示留存资金的动作。|The family tries to ____ each month for urgent repairs.|set money aside|set / aside
share household chores|divide routine work at home between people|chores 指反复要做的小家务，常与 share 或 do 搭配。|With both partners working late, they agreed to ____ more evenly.|share household chores|household / chore
`,
  ),
];
const glosses = [
  "混杂变量|选择偏差|佐证|暂定结论|复现研究发现|潜在机制|统计上显著的|解释差异|实证证据|需要谨慎",
  "意外后果|不成比例的负担|针对性干预|分配资源|监管框架|尚未满足的需求|空间分布|公众咨询|抵消成本|政策遵从",
  "生境破碎化|恢复生物多样性|累积影响|有限资源|生态韧性|减轻损害|季节性波动|超过阈值|资源耗竭|保护工作的优先事项",
  "运营效率|采取审慎措施|执行障碍|保留监督权|知情同意|技术可行性|可迁移技能|减少依赖|系统性误差|分配职责",
  "公平享有机会|学业表现差距|先前学业成就|内在动机|维持参与度|分布不均|社会流动性|正外部性|对标评估表现|纵向研究",
  "相对增幅|绝对差值|保持其他变量不变|显著差异|有保留的支持|反驳论点|一种合理的解释|利大于弊|加以区分|审慎解读",
  "提前预订|无需额外付费|加入候补名单|本人自取|一笔可退还的押金|身份证明|有限的名额|将日期提前|可另选的附加项目|另一个入口",
  "隐去信息|不情愿做某事|被限制在……范围内|追溯……的来源|在定居之前|起相同作用|对……所知甚少|在缺少……的情况下|被归因于|保持完好",
  "引发|源自|引发连锁反应|减轻……的压力|给……带来负担|使问题加重|一个间接的连锁影响|起遏制作用|强化既有的不平等|打破循环",
  "一项有理据的异议|承认对方这一点有道理|尚有争议|一个必要条件|权衡证据|使……受到质疑|依赖某项假设|一个孤立个案|限定说法的适用范围|达成共识",
  "稳步上升|急剧下降|趋于平稳|达到……的峰值|降至……的最低值|在……附近波动|占一半|百分点|缩小差距|超过铁路出行的数值",
  "延长截止期限|实行弹性工时|互换班次|申请休假|承担责任|获得实践经验|工作满意度|维持基本生计|存下一些钱|分担家务",
];
lexisModules.forEach((module, m) =>
  module.terms.forEach((term, i) => {
    term.gloss = glosses[m].split("|")[i];
  }),
);
const models = [
  "Although the pilot produced statistically significant gains, staff experience may be a confounding variable. An independent team should try to replicate a finding of this size before the programme is expanded.",
  "A flat parking levy places a disproportionate burden on night-shift workers who cannot take a bus. A targeted intervention, such as late services on two routes, could offset the cost for this group.",
  "An increase in bird counts may reflect seasonal fluctuation. Monitoring habitat fragmentation as well would give a clearer picture of ecological resilience after wetland restoration.",
  "Technical feasibility alone does not justify full automation. The team should retain oversight of unusual claims and allocate responsibility for decisions the system cannot explain.",
  "More applications tell us little about equitable access. A longitudinal study that accounts for prior attainment could test whether the scheme supports social mobility.",
  "The relative increase in bookings looks impressive because the original number was small. A plausible explanation is the temporary discount, so the figures are estimates we should interpret with caution.",
  "Please reserve in advance because the afternoon session is nearly fully booked. You can borrow a helmet at no extra charge, but the guided walk is an optional extra.",
  "The carvings remain intact, which helped the team trace the origin of the stone. In the absence of dated records, little is known about the people who commissioned them.",
  "Lower fares could ease pressure on household budgets and give rise to more leisure trips. Some of the increase may also stem from the new evening timetable.",
  "I concede the point that longer opening hours give workers more choice. Yet the missing weekend figures call into question the claim that every branch will attract more readers.",
  "The figures rise steadily from 800 in January to 1,200 in March. They then level off at around 1,200 a month for the following three months.",
  "Find out who can swap shifts with you if your timetable changes. If your hours vary from week to week, try to set money aside in busier months to help pay the rent.",
];
lexisModules.forEach((m, i) => {
  m.productionExample = models[i];
});
