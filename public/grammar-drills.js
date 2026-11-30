// Positions match the persistent accuracy:0 … accuracy:27 identifiers.
import { cleanAnswer } from "./mock-format.js";

export const drillLevels = ["四级夯基 · 易错单选", "雅思 6.5 · 语境填空", "雅思 7.0+ · 病句排查与高分句升级"];

export function choice(prompt, options, key, explanation) {
  return { type: "choice", prompt, options, answers: [options[key]], explanation };
}
export function gap(prompt, answers, explanation) {
  return { type: "gap", prompt, answers, explanation };
}
function unit(title, rule, contrasts, questions) {
  return { title, rule, contrasts, questions };
}

export function isDrillAnswerCorrect(question, value) {
  if (question.type === "choice") return question.answers.includes(value);
  const answer = cleanAnswer(String(value ?? "").trim());
  return Boolean(answer) && question.answers.some(form => cleanAnswer(form) === answer);
}

export function drillScore(drills = {}, count = 6) {
  return Array.from({ length: count }, (_, i) => drills?.["q" + (i + 1)])
    .filter(record => record?.checked && record.correct).length;
}

export const grammarDrills = [
  unit("限定结论", "先圈证据所及的人群，再用情态动词写出结论的力度。", [
    ["The pattern may suggests a link.", "The pattern may suggest a link.", "情态动词后接原形。"],
    ["A single interview proves all tenants feel unsafe.", "One tenant reported feeling unsafe.", "访谈记录只代表回答者。"],
    ["Noise is associated to poor sleep.", "Noise is associated with poor sleep.", "表达相关用 be associated with。"],
  ], [
    choice("The small trial may ___ a useful starting point.", ["provides", "provide", "providing", "provided"], 1, "may 已经承担情态功能，后面的实义动词用原形。"),
    choice("The two measures appear ___ related.", ["are", "being", "to be", "that"], 2, "appear to be 后接表语，表达观察所得的初步判断。"),
    gap("Only twelve households took part. The apparent saving ___ (may / must，选表可能性的词) reflect chance.", ["may"], "样本太小，偶然性只是可能的解释，不能用 must 作强推断。"),
    gap("In this survey, longer commutes were ___ (associate) with lower job satisfaction.", ["associated"], "were 后需过去分词，associated with 描述两项指标的联系。"),
    choice("自愿使用学习软件的学生成绩较好。哪句准确交代证据边界？", ["The software raises everyone's grades.", "Grades determine who can use the software.", "No other factor affects grades.", "In this sample, users tended to earn higher grades."], 3, "自选组可能本来就更投入。in this sample 限定人群，tended to 描述趋势。"),
    choice("两个部门试行弹性工时后缺勤减少，未设对照组。选择适合写进报告的结论。", ["Absence fell in both departments during the trial.", "Flexible hours eliminated absence at the company.", "Both departments would have had more absences without the trial.", "The trial rules out seasonal effects."], 0, "观测能支持试行期间缺勤下降。没有对照数据，无法断言若未试行会发生什么。"),
  ]),
  unit("比较基数", "by 写变化量，to 写终点；算人数时先找各年的分母。", [
    ["The share rose at 30% from 20%.", "The share rose to 30% from 20%.", "30% 是终值。"],
    ["From 10% to 15% is a five per cent increase.", "From 10% to 15% is a five-percentage-point increase.", "相差 5 个百分点，相对增幅为 50%。"],
    ["An absence rate of one in five equals 5%.", "An absence rate of one in five equals 20%.", "把 1 除以 5 得到占比。"],
  ], [
    choice("The recycling rate rose from 42% ___ 48%.", ["by", "of", "to", "for"], 2, "from A to B 报告起点和终点。"),
    choice("An increase from 30% to 34% is a rise of four ___.", ["percentage points", "per cents", "percentages of", "times"], 0, "两个百分数相减用 percentage points。若说相对增幅，需再除以 30%。"),
    gap("There were 160 members in May and 200 in June. Membership rose ___ (介词) 25%.", ["by"], "增量 40 除以原值 160 得 25%，by 引出这个相对变化量。"),
    gap("Sixty of the 240 commuters walked. They accounted ___ (介词) one quarter of the sample.", ["for"], "account for 表示占比；60/240 等于四分之一。"),
    choice("去年 200 人中 40% 报名，今年 120 人中 50% 报名。哪句准确？", ["Both numbers increased.", "The share rose, but enrolment fell from 80 to 60.", "Eighty people enrolled this year.", "Enrolment grew by ten people."], 1, "分别用各年的总数乘占比，去年 80 人、今年 60 人。"),
    choice("A 班支持率从 20% 升至 30%，B 班从 60% 升至 70%。哪句保留了比较口径？", ["Support doubled in A.", "Both classes gained ten supporters.", "The relative increases were equal.", "Both shares rose by ten percentage points."], 3, "两组占比都增加 10 个百分点。相对增幅分别为 50% 和约 16.7%，人数未知。"),
  ]),
  unit("让步与主句", "连词带完整句，介词带名词；让步说完，给主要判断留下主句。", [
    ["Although fares fell, but demand was flat.", "Although fares fell, demand was flat.", "although 已连接两部分。"],
    ["Despite it rained, the walk went ahead.", "Despite the rain, the walk went ahead.", "despite 是介词。"],
    ["Even though the library stayed open.", "Even though the library stayed open, few pupils came.", "让步从句需要主句承接。"],
  ], [
    choice("___ the steep rent, the shop stayed open.", ["Although", "Even though", "Despite", "However"], 2, "the steep rent 是名词短语，前接 despite。"),
    choice("Although the app is free, ___ users still need internet access.", ["but", "its", "despite", "although"], 1, "its users 是主句主语。although 后不再配 but。"),
    gap("用让步连词填空：___ buses ran later, night workers still needed taxis after midnight.", ["although", "even though", "though", "while", "whilst"], "空格后有主语 buses 和谓语 ran，需用连词引出与主句相反的事实。"),
    gap("In spite ___ (介词) offering free admission, the museum attracted few local families.", ["of"], "in spite of 是整体，后接 offering 这个动名词。"),
    choice("Which revision keeps low cost as the concession and poor access as the main point?", ["Because the course was cheap, everyone joined.", "Although the course was cheap, but access was limited.", "Despite the course was cheap, access was limited.", "Although fees were low, few rural learners could attend."], 3, "费用低是让步；乡村学生仍难参加是主判断。although 后接完整从句。"),
    choice("原意是尽管缺乏资金，诊所仍延长了营业时间。选择既简洁又完整的句子。", ["Despite limited funding, the clinic extended its hours.", "Because funding was limited, so hours were extended.", "The clinic extended its hours despite it lacked funding.", "Although lacking funding and extending its hours."], 0, "despite 接名词短语 limited funding；clinic extended 提供完整主句。"),
  ]),
  unit("反事实条件", "先定假设的时间，再决定 if 从句和结果分句各自的时态。", [
    ["If I have more time now, I would volunteer.", "If I had more time now, I would volunteer.", "与现在事实相反，用过去式拉开距离。"],
    ["If we would have left earlier, we would have won.", "If we had left earlier, we would have won.", "假设过去用 had + 过去分词。"],
    ["I would have took the bus.", "I would have taken the bus.", "完成结构里的 take 用 taken。"],
  ], [
    choice("I cannot drive. If I ___ a licence, I would share the journey.", ["have had", "will have", "had", "would have"], 2, "说话人现在没有驾照，假设现在用 had。"),
    choice("We missed the last bus. If we had left earlier, we ___ it.", ["will catch", "would have caught", "catch", "had catch"], 1, "错过末班车是既成事实，结果部分用 would have caught。"),
    gap("The alarm failed yesterday. Had it ___ (ring), the engineer would have woken up.", ["rung"], "Had it rung 是 If it had rung 的倒装，ring 的过去分词为 rung。"),
    gap("The old bridge is still shut. If repairs had finished yesterday, it ___ (be；用 would) open now.", ["would be"], "过去的虚拟条件对应现在的结果，now 决定用 would be。"),
    choice("市里去年没有拨款，球场因此没有建成。选择回顾去年另一种可能的表达。", ["If the city funds it, the pitch will open.", "If the city had funded it, the pitch could have been built.", "If the pitch had been built, the city must fund it now.", "If the city funded it tomorrow, it was built last year."], 1, "过去未实现的条件用 had funded；球场是被建造的，用 could have been built。"),
    choice("缺少去年培训是她现在不能检修设备的原因。哪句同时保留两个时间点？", ["If she trained next year, she could repair the equipment then.", "Had she trained last year, she could have repaired the equipment that winter.", "Had she trained last year, she could repair the equipment now.", "If she trained now, she could repair the equipment next month."], 2, "Had she trained 假设过去接受过培训；could repair 描述现在会有的能力。could have repaired … that winter 只讨论过去的结果。"),
  ]),
  unit("定语从句与指代", "先找先行词，再看从句里缺人、缺物，还是在评述整件事。", [
    ["The tutor which called left a message.", "The tutor who called left a message.", "人作从句主语，用 who。"],
    ["We interviewed people who their homes flooded.", "We interviewed people whose homes flooded.", "whose 表示与 homes 的所属关系。"],
    ["The lift failed, that delayed the tour.", "The lift failed, which delayed the tour.", "逗号后评述前述整件事用 which。"],
  ], [
    choice("The nurse ___ answered the call stayed until midnight.", ["whose", "whom", "who", "which"], 2, "answered 缺主语，先行词 nurse 指人，此处应选 who。"),
    choice("A pupil ___ bicycle was stolen reported the loss.", ["who", "whose", "which", "whom"], 1, "空后是名词 bicycle，需用 whose 表示所属。"),
    gap("The early train was cancelled, ___ (关系代词) left commuters waiting for an hour.", ["which"], "这里的先行内容是整件取消列车的事，非限定性从句用 which。"),
    gap("The workshop ___ (关系副词) volunteers repair bicycles opens on Fridays.", ["where"], "从句中 repair 已有主语和宾语，缺的是地点状语，相当于 in which。"),
    choice("要表达“调查由实习生而非主管完成”。哪句让施事最清楚？", ["Managers met interns after they completed it.", "The interns who completed the survey briefed their managers.", "Managers who completed the survey briefed interns.", "They completed it before they met them."], 1, "who completed the survey 紧贴 interns，读者能确定完成调查的是实习生。"),
    choice("末班渡轮被取消，这件事迫使游客留宿。选择能表达该因果关系的句子。", ["The last ferry, whose forced visitors to stay, was cancelled.", "The last ferry was cancelled, who forced visitors to stay.", "Visitors cancelled the ferry which they stayed in.", "The last ferry was cancelled, which forced visitors to stay overnight."], 3, "which 回指渡轮被取消这一事件，并在非限定性从句中作 forced 的主语。"),
  ]),
  unit("同口径比较", "写 than 前后先问：比较的是两组人，还是两组人的同一项指标？", [
    ["Rent here is higher than the suburb.", "Rent here is higher than rent in the suburb.", "租金要与租金相比较。"],
    ["This year's figures exceed that of last year.", "This year's figures exceed those of last year.", "复数 figures 用 those 指代。"],
    ["The second route is more shorter.", "The second route is shorter.", "比较级不叠加 more。"],
  ], [
    choice("The average fare on line A is lower than ___ on line B.", ["those", "that", "these", "they"], 1, "that 指代单数 average fare，保持比较对象一致。"),
    choice("Urban wages are higher than ___ in rural districts.", ["this", "that", "those", "it"], 2, "wages 是复数，用 those 避免重复。"),
    gap("A trip by tram is half as expensive ___ (连词) the same trip by taxi.", ["as"], "half as + 形容词 + as 比较相同旅程的价格。"),
    gap("At noon the two stations were equally busy, but by six North Station was ___ (busy) than South Station.", ["busier"], "than 引出比较，busy 变 y 为 i 再加 -er。"),
    choice("北区统计全年每户用电量，南区只统计冬季。哪个比较决定最严谨？", ["Compare the two totals and rank the districts.", "Treat winter use as annual use.", "Compare both districts over the same months per household.", "Divide one total by streets and the other by households."], 2, "先统一时间窗和统计单位，再作地区比较，才能排除口径差异。"),
    choice("改写 The price of a rail pass is lower than a bus pass，保留要比较的指标。", ["A rail pass costs less than a bus pass.", "The price of rail is a bus pass.", "A rail pass is lower than the cost of a bus.", "A bus pass spends more than rail."], 0, "用 costs 让两种通票都充当价格比较的对象，避免 price 与票本身比较。"),
  ]),
  unit("主谓一致与中心词", "先认中心词再定单复数，尤其分清 the number of 指一个总数、a number of 指多个个体。", [
    ["The cost of repairs have risen.", "The cost of repairs has risen.", "主语中心词是单数 cost。"],
    ["Each of the boxes contain a map.", "Each of the boxes contains a map.", "each 指逐个个体，谓语按单数。"],
    ["The guides, along with a driver, is ready.", "The guides, along with a driver, are ready.", "along with 引出的同伴不会改变主语的数。"],
  ], [
    choice("The list of available workshops ___ on the noticeboard.", ["are", "have been", "is", "were"], 2, "拿掉 of available workshops，剩下 The list is …；最近的复数名词并非主语。"),
    choice("A number of new tenants ___ requested a bike shed.", ["has", "have", "is", "was"], 1, "a number of 相当于 several，主语指多位租户，用 have。"),
    gap("Every spring, the proportion of samples with missing labels ___ (vary) from site to site.", ["varies"], "Every spring 给出经常性动作；主语 proportion 为单数，vary 变为 varies。"),
    gap("The results of the latest trial, together with a map of the sites, ___ (be；一般过去时) published last June.", ["were"], "主语是复数 results；together with 后的单数 map 不参与主谓配合。"),
    choice("找出既保留“人数”含义、又符合主谓一致的修订。原句：The number of cyclists have doubled.", ["Some cyclists have doubled.", "The cyclists' numbers has doubled.", "A number of cyclists has doubled.", "The number of cyclists has doubled."], 3, "the number of 表示一个总数，谓语用 has；换成 a number of 会改变所指。"),
    choice("哪句同时处理好了定语从句和主句中的主谓一致？", ["The stations that serve the estate are closing.", "The stations that serves the estate are closing.", "The stations that serve the estate is closing.", "The stations that serves the estate is closing."], 0, "两个谓语的主语都指 stations。that 在从句中指代复数 stations，因此分别用 serve 和 are。"),
  ]),
  unit("不可数名词与数量", "先判断名词能不能逐个数，再决定量词、词尾和谓语。", [
    ["We bought new equipments.", "We bought new equipment.", "equipment 泛指设备，不加复数词尾。"],
    ["She gave me an advice.", "She gave me a piece of advice.", "数一条建议须借助 piece。"],
    ["There are fewer traffic today.", "There is less traffic today.", "traffic 描述交通总量，用 less 和 is。"],
  ], [
    choice("The helpline gave us ___ about housing.", ["an information", "several informations", "a few information", "some information"], 3, "information 是不可数名词，some 可以限定不可数名词。"),
    choice("The new timetable requires ___ buses than the old one.", ["fewer", "less amount of", "much", "little"], 0, "buses 可逐辆计数，比较数量用 fewer。"),
    gap("At present, the furniture in both waiting rooms ___ (be) made from recycled wood.", ["is"], "家具的种类虽多，furniture 在英语中仍是不可数名词，谓语按单数。"),
    gap("The inspector collected three ___ (piece) of evidence from the site.", ["pieces"], "evidence 不变，计量词 piece 在 three 后变复数。"),
    choice("要报告“这条街减少了垃圾，也减少了垃圾袋的使用量”，哪句搭配准确？", ["The street produced fewer rubbish and used less bags.", "The street produced less rubbish and used fewer bags.", "The street produced a rubbish and used few bag.", "The street produced many rubbish and used little bags."], 1, "rubbish 是物质总量，bags 可数，分别用 less 和 fewer。"),
    choice("基金资助三个相互独立的研究项目。哪句准确表达项目数？", ["The fund paid for three research.", "The fund supported research at three separate sites.", "The fund supported three separate research projects.", "The fund supported a research team of three."], 2, "逐项计数时让 projects 作中心词。three sites 数的是地点，a team of three 数的是成员。"),
  ]),
  unit("分词的逻辑主语", "读完句首分词，看逗号后的主语能否亲自做这个动作，或承受它。", [
    ["Walking home, the streetlights went out.", "Walking home, I saw the streetlights go out.", "走路的人应成为主句主语。"],
    ["Building in 1998, the hall needs repairs.", "Built in 1998, the hall needs repairs.", "hall 承受建造，用过去分词。"],
    ["Having finish the survey, we left.", "Having finished the survey, we left.", "先完成的主动动作可用 having + 过去分词。"],
  ], [
    choice("___ from the roof, the canal looks narrow.", ["Seeing", "Seen", "Sees", "To seeing"], 1, "canal 是被俯视的对象，用 Seen from …。"),
    choice("Which subject can follow 'Cycling through the park, …'?", ["the path became wet", "a tree fell", "Min noticed a broken lamp", "the weather changed"], 2, "主句的 Min 能执行 cycling；天气、道路或树不能骑车。"),
    gap("___ (compare) with its predecessor, the new sensor uses less power.", ["compared"], "传感器被拿来比较；保留被动关系，用 Compared。"),
    gap("Having ___ (read) the consent form, the volunteers signed it.", ["read"], "having 后用过去分词；read 的过去分词拼写不变。签字者也是读表格的人。"),
    choice("改写 After inspecting the track, several cracks were found，保留“检查者发现裂缝”的意思。", ["After inspecting the track, the engineer found several cracks.", "Inspecting the track, several cracks appeared to the engineer.", "Several cracks inspected the track and were found.", "Inspected the track, several cracks were found."], 0, "把 engineer 放在主句主语位置，inspect 和 find 都有明确且相同的施事。"),
    choice("要表达新车厢是为轮椅使用者设计的，哪句没有悬垂修饰？", ["Designed for wheelchair users, passengers welcomed the carriage.", "Designing for wheelchair users, the carriage pleased passengers.", "Designed for wheelchair users, we boarded the carriage.", "Designed for wheelchair users, the carriage has wider doors."], 3, "过去分词 Designed 修饰承受设计的 carriage，而非 passengers 或 we。"),
  ]),
  unit("范围与否定", "把否定放回量词旁边，分清“并非全部”“没有一个”和“尚无证据”。", [
    ["Not all shops opened, so none opened.", "Not all shops opened: some remained shut.", "并非全部只说明至少有未开门的店。"],
    ["Hardly nobody replied.", "Hardly anybody replied.", "hardly 已带有否定意味。"],
    ["We did not find harm, so harm is impossible.", "We found no evidence of harm in this trial.", "说明搜索或研究的边界。"],
  ], [
    choice("Only six of the ten parks had toilets. Which statement is true?", ["None had toilets.", "Not all had toilets.", "No park lacked toilets.", "All had toilets."], 1, "六个有、四个没有，not all 表示局部否定。"),
    choice("There was hardly ___ room for more bicycles.", ["no", "many", "any", "none"], 2, "hardly any + 不可数名词表示几乎没有。"),
    gap("Only two of the eight sites passed. Complete the partial negation: ___ all of the sites passed.", ["not"], "否定词修饰 all 所表达的全称范围。"),
    gap("No complaints were recorded at either branch. ___ (两者都不) branch recorded a complaint.", ["neither"], "neither + 单数名词表示两者均不。"),
    choice("未在 20 份样品中检出某化学物。哪句适合放入结论？", ["The chemical has never existed here.", "All products in the country are free of the chemical.", "The chemical cannot reach this site.", "The chemical was not detected in the samples tested."], 3, "samples tested 限定为实际检测样本；未检出不能推出任何地点都不存在。"),
    choice("有些学生步行，有些骑车，两个群体都非空。哪句恰当地否定“人人步行”？", ["No student walks.", "Not every student walks.", "Every student avoids walking.", "Neither group walks."], 1, "Not every 否定普遍性，同时允许部分学生确实步行。"),
  ]),
  unit("过去时与完成时", "圈出结束的过去时间和延伸至今的时间段，再决定用过去式还是 have + 过去分词。", [
    ["Sales have fallen in March 2018.", "Sales fell in March 2018.", "明确且结束的过去时间配一般过去时。"],
    ["The clinic has operated since ten years.", "The clinic has operated for ten years.", "for 后接持续时长。"],
    ["The town has grew since 2001.", "The town has grown since 2001.", "have 后接过去分词 grown。"],
  ], [
    choice("The council ___ the bridge in 2014.", ["has opened", "opening", "opens", "opened"], 3, "in 2014 是已经结束的过去时间。"),
    choice("We have kept daily records ___ January.", ["since", "for", "during of", "until from"], 0, "January 标记起点，用 since。"),
    gap("The dashboard tracks this week's orders. So far the shop ___ (receive；用现在完成时) 73 orders.", ["has received"], "so far 截至目前；主语是单数 shop，故用 has received。"),
    gap("In 2022, the researchers ___ (analyse/analyze) samples from all four wells.", ["analysed", "analyzed"], "in 2022 要求一般过去时。analyse 和 analyze 的过去式分别保留英式和美式拼写。"),
    choice("2020 年调查已经结束。哪句报告其当年的发现，并且没有暗示调查延续至今？", ["The 2020 survey has found a gap last year.", "The 2020 survey found a gap between the districts.", "The survey finds a gap since 2020 last year.", "The survey has finding a gap in 2020."], 1, "对于明确结束的调查，用 found 报告当时的发现。"),
    choice("图表从 2018 年一直更新到今天，数值从 12 升至 19。哪句概括完整时段？", ["The figure fell from 19 to 12 today.", "The figure has rose by 19 since 2018.", "The figure has risen from 12 to 19 since 2018.", "The figure had raised 12 to 19 tomorrow."], 2, "since 2018 延伸至今；不及物动词 rise 的过去分词是 risen。"),
  ]),
  unit("平行结构", "圈出 and、or 或成对连词，再检查两端承担的句法成分是否相同。", [
    ["The role involves filing and to translate.", "The role involves filing and translating.", "并列的两项都作 involves 的宾语。"],
    ["The app is both cheap and convenience.", "The app is both cheap and convenient.", "两个表语都应为形容词。"],
    ["Either take the stairs or the lift is available.", "Either take the stairs or use the lift.", "两个备选行为用相同的动词结构。"],
  ], [
    choice("The team values listening, questioning and ___.", ["to reflect", "reflects", "reflecting", "reflected"], 2, "第三个并列宾语与 listening、questioning 一样用动名词。"),
    choice("The rooms are both spacious and ___.", ["quiet", "quietly", "quietness", "to quiet"], 0, "与 spacious 并列作表语，用形容词 quiet。"),
    gap("The course teaches apprentices to measure timber, mark joints and ___ (cut) panels.", ["cut"], "三个并列动词共享第一个 to，第三项用原形 cut。"),
    gap("The trial aimed at reducing waste and ___ (improve) safety.", ["improving"], "两个动名词均受介词 at 支配，improving 与 reducing 同形。"),
    choice("哪句用 not only … but also 清楚并列两个受益群体？", ["The pass not only helps commuters but also affordable.", "The pass helps not only commuters but also students.", "Not only the pass helps commuters but also to study.", "The pass helps not only commuting but also students pay it."], 1, "把 not only 放在第一个名词 commuters 前，but also 后接对应的 students。"),
    choice("原意是居民更喜欢步行而非开车去上学。选择平行且自然的偏好表达。", ["Residents prefer walking to drive to school.", "Residents prefer walk than driving to school.", "Residents prefer to walking than drive to school.", "Residents prefer walking to driving to school."], 3, "prefer A to B 中 to 是介词，两边比较的活动均用动名词。"),
  ]),
  unit("因果与条件", "先判断条件、原因还是相关，再检查 lead to 和 result from 的方向。", [
    ["A shortage resulted from delays. (本意：短缺导致延误)", "Delays resulted from a shortage.", "result from 前放结果，后放原因。"],
    ["The outage led delays.", "The outage led to delays.", "lead to 中的介词不能省。"],
    ["If it will rain tomorrow, the match will move indoors.", "If it rains tomorrow, the match will move indoors.", "真实未来条件从句通常用一般现在时。"],
  ], [
    choice("Insufficient rainfall can result ___ lower crop yields.", ["from", "in", "for", "by"], 1, "result in 后接结果，降雨不足可能导致减产。"),
    choice("Demand fell ___ ticket prices rose sharply.", ["because of", "owing to", "because", "despite of"], 2, "空后是完整的原因分句，需要连词 because。"),
    gap("Researchers cannot tell whether poor sleep results ___ (介词) long shifts or household stress.", ["from"], "两项都可能是原因，result from 表示源于。"),
    gap("If the chairperson ___ (approve；一般现在时) the design, work will start in June.", ["approves"], "if 引出可实现的未来条件；chairperson 指一人，approve 需加 -s。"),
    choice("住在公园附近的人较常运动，但研究未控制收入。哪句能区分关联与原因？", ["Income was proved irrelevant.", "Parks make everyone exercise.", "Exercise necessarily increases income.", "Park proximity was linked to exercise, though income may partly explain the pattern."], 3, "linked to 表达观测到的关系，并说明收入可能是共同影响因素。"),
    choice("维修必须以批准为前提，而批复仍未到。哪句保留这个条件？", ["Repairs can begin only if approval is granted.", "Repairs began because approval was granted.", "Approval will be granted because repairs have begun.", "Even without approval, repairs will certainly begin."], 0, "only if 表达必要条件，can begin 也没有声称维修已经开始。"),
  ]),
  unit("让数据支撑概览", "概览先写共同方向、分化或极值，再用端点检查每个判断。", [
    ["The number rose downwards.", "The number fell.", "用一个明确的方向词。"],
    ["Attendance remained at steadily 40.", "Attendance remained steady at 40.", "系动词后用形容词，数值前用 at。"],
    ["Sales rose every year: 20, 18, 23.", "Sales rose overall, despite a dip in the middle year.", "终点上升不代表逐年上升。"],
  ], [
    choice("The rate stayed ___ at 8% throughout June.", ["steadily", "steadiness", "steady", "steadiedly"], 2, "stay 在此是系动词，后接形容词作表语。"),
    choice("Visitor numbers peaked ___ 900 in July.", ["to", "at", "by", "from"], 1, "peak at 后面接峰值，in July 给出时间。"),
    gap("Monthly bookings went from 40 to 80 in one year. They ___ (double；一般过去时).", ["doubled"], "终值是起值的两倍，动词 doubled 准确概括幅度。"),
    gap("The east branch remained busy. ___ (介词) contrast, visits to the west branch declined.", ["by", "in"], "By contrast 和 In contrast 都能引出与前一句不同的趋势。"),
    choice("A 的月值为 15、18、25；B 为 34、31、27。哪个概览同时交代方向和排名？", ["A rose while B fell, although B stayed ahead.", "Both rose and A overtook B.", "Both fluctuated around 20.", "B increased more slowly than A."], 0, "A 一直上升，B 一直下降；末月仍是 27 大于 25，没有交叉。"),
    choice("图中仅有两条线路的乘客数，没有票价数据。哪句适合作为概览？甲 80→100，乙 40→60。", ["Lower fares caused demand to rise on both lines.", "The gap doubled.", "Both lines carried the same number at the end.", "Both gained 20 passengers, leaving the gap unchanged."], 3, "两条线路都增加 20 人，差距始终是 40；票价与原因都未给出。"),
  ]),
  unit("限定与非限定信息", "先问读者是否需要从句来认出对象，再决定从句两侧的逗号。", [
    ["My only sister, that lives in Leeds, teaches art.", "My only sister, who lives in Leeds, teaches art.", "补充说明中不能用 that。"],
    ["The jobs require night shifts pay more.", "The jobs that require night shifts pay more.", "关系词在限定性从句中作主语时要保留。"],
    ["My flat, which has one bedroom faces west.", "My flat, which has one bedroom, faces west.", "句中插入的补充说明前后要配对。"],
  ], [
    choice("The only station in town, ___ opened in 1950, is closed today.", ["that", "what", "which", "whose"], 2, "对象已由 only station 确定，逗号后补充开业时间用 which。"),
    choice("Which means only trained staff may operate the lift?", ["Only staff who have had training may operate the lift.", "All staff may operate the lift after today.", "Staff may operate the lift regardless of training.", "Every staff member may operate the lift."], 0, "没有逗号的限定从句 who have had training 筛选出受训员工，only 表明资格限于该群体。"),
    gap("Ms Park, ___ (关系代词) chairs the panel, will announce the result.", ["who"], "专有姓名后的逗号说明信息为补充；人作 chairs 的主语用 who。"),
    gap("Our only kiln, ___ (关系限定词) door is cracked, is out of use.", ["whose"], "从句需要表达窑门的所属关系，whose 也可以指物。"),
    choice("三批文件中只有盖章的那批可以归档。哪句保留筛选条件？", ["The files, all of which are stamped, can be archived.", "Only the files that have been stamped can be archived.", "The files can be archived before they are stamped.", "The files, stamped or not, can all be archived."], 1, "Only 配合限定从句明确缩小归档范围，并未声称所有文件均已盖章。"),
    choice("我们只有一位馆长，补充说明她曾任教师。哪句的标点和关系词均正确？", ["Our director, that used to teach, welcomed us.", "Our director who used to teach, welcomed us.", "Our director, who used to teach welcomed us.", "Our director, who used to teach, welcomed us."], 3, "馆长身份已明确，who 引导的补充信息嵌于句中，左右各需一个逗号。"),
  ]),
  unit("名词化与可读性", "找出是谁做了什么；需要承接前文时，再用名词概括已知动作。", [
    ["The team made a decide.", "The team made a decision.", "冠词后接名词 decision。"],
    ["The expansion the route took a year.", "The expansion of the route took a year.", "名词 expansion 用 of 接相关对象。"],
    ["The implementation of a reduction of fees was done by staff.", "Staff reduced the fees.", "执行者和动作清楚时可直接用动词。"],
  ], [
    choice("The ___ of the route took two months.", ["expand", "expanded", "expansion", "expansively"], 2, "The … of 结构需要名词 expansion。"),
    choice("Which verb directly expresses 'made a decision'?", ["decided", "decisive", "decision", "decisively"], 0, "decided 直接承担谓语，避免 make + 抽象名词。"),
    gap("To improve ___ (accurate), the team checked each entry twice.", ["accuracy"], "及物动词 improve 后需名词宾语 accuracy。"),
    gap("Managers revised the timetable. This ___ (revise) shortened two journeys.", ["revision"], "This revision 把前一句已经交代的动作作为新句主语，无须重述整件事。"),
    choice("原意是市议会拒绝了申请。哪个版本最清楚地交代责任方？", ["A rejection was in the making.", "The council rejected the application.", "There was rejection by a body.", "The application induced a rejection."], 1, "the council 作主语，rejected 直接带 application，施事和受事都明确。"),
    choice("The hospital introduced online booking. 哪个后续句清楚承接这一措施及其作用？", ["Introduction of introduction created a facilitation.", "There was an implementing of this.", "This change reduced waiting times.", "By the changing the introduction was reduced."], 2, "This change 精准回指前句措施；谓语 reduced 直接说明效果。"),
  ]),
  unit("主干识别与后置定语", "先括起名词后的介词、分词和定语从句，再找能独立成句的主语与谓语。", [
    ["A map of the tunnels near the stairs.", "A map of the tunnels hangs near the stairs.", "名词加修饰语还缺主句谓语。"],
    ["The keys left by the cleaner is on the desk.", "The keys left by the cleaner are on the desk.", "left by … 修饰 keys，主语为复数。"],
    ["The diagram that labels the pipes and shows every valve.", "The diagram that labels the pipes shows every valve.", "保留 shows 作为主句谓语。"],
  ], [
    choice("The benches outside the old station ___ replacing.", ["needs", "need", "needing", "to need"], 1, "拿掉 outside the old station，主干是 The benches need replacing。"),
    choice("What is the main verb in 'The label attached to the jars lists the contents'?", ["attached", "jars", "lists", "contents"], 2, "attached to the jars 是过去分词短语。主干为 The label lists the contents。"),
    gap("A row of cottages overlooking the fields ___ (belong；一般现在时) to the council.", ["belongs"], "中心词 A row 是单数；of … 与 overlooking … 都不改变谓语形式。"),
    gap("The revised figures, ___ (publish；用分词) online yesterday, show a smaller deficit.", ["published"], "show 已是主句谓语。figures 承受 publish，用过去分词作后置修饰。"),
    choice("提取主干：A cluster of homes beside the tidal pools that draw summer visitors needs flood protection.", ["Summer visitors need flood protection.", "The tidal pools need flood protection.", "The homes draw a cluster.", "A cluster needs flood protection."], 3, "从句 that draw … 修饰 pools；主句的单数 needs 与 A cluster 对应。"),
    choice("两件事实是“靠门的抽屉装有文件”和“抽屉已上锁”。哪句把上锁写成主句判断、把内容写成补充说明？", ["The drawer, which is by the door and contains the files, is locked.", "The locked drawer by the door contains the files.", "The drawer by the door, which contains the files and is locked.", "The files in the drawer by the door are locked away."], 0, "去掉 which 引出的补充说明，主干为 The drawer is locked。The locked drawer … contains … 则把装文件写成了主要判断。"),
  ]),
  unit("被动语态与流程描述", "把原料或产品放在主语位置，用 be 表时态，用过去分词表处理动作。", [
    ["The beans are dry by workers.", "The beans are dried by workers.", "dry 作动词时，被动形式为 are dried。"],
    ["The tunnel completed in 2021 by engineers.", "The tunnel was completed in 2021 by engineers.", "被动谓语不能漏掉 be。"],
    ["A fault was occurred during testing.", "A fault occurred during testing.", "occur 为不及物动词，不能构成该被动结构。"],
  ], [
    choice("At the final stage, each box ___ with tape.", ["is sealed", "seals by", "is seal", "sealed by is"], 0, "箱子承受密封动作，常规流程用一般现在时被动。"),
    choice("Which verb fits without a passive form? A leak ___ last night.", ["was happened", "was occurred", "occurred", "is occur"], 2, "occur 自身表示发生，过去时间用 occurred。"),
    gap("Before loading, the barrels must ___ (weigh；用被动形式).", ["be weighed"], "must 后接原形 be，接下来用过去分词 weighed。"),
    gap("By the time shipping began, each crate ___ (label；用过去完成时被动).", ["had been labelled", "had been labeled"], "贴签早于过去的发货节点。英式 labelled 和美式 labeled 都可。"),
    choice("图示只给出了工序，不说明工人身份。选择准确描述过滤→加热顺序的句子。", ["The liquid is heated before being filtered.", "After being filtered, the liquid is heated.", "Filtering follows heating the liquid.", "The liquid heats the filter before use."], 1, "After being filtered 说明液体先被过滤，主句描述下一步加热。"),
    choice("检查在进行中，桥还没重新开放。哪句体现动作正在被实施？", ["The bridge has been inspected and is ready to reopen.", "The bridge will be inspected after it reopens.", "The bridge is inspected every time it reopens.", "The bridge is being inspected before it reopens."], 3, "is being inspected 表示桥正在接受检查。has been inspected 强调已完成，is inspected every time 描述惯例。"),
  ]),
  unit("情态动词与委婉建议", "先分建议、选择、禁止与义务，再让情态动词直接带动词原形。", [
    ["The city should to add lighting.", "The city should add lighting.", "should 后直接跟 add。"],
    ["Visitors mustn't book: booking is optional.", "Visitors needn't book: booking is optional.", "needn't 表示无须；mustn't 表示禁止。"],
    ["The council might considers a pilot.", "The council might consider a pilot.", "情态动词后不加第三人称单数词尾。"],
  ], [
    choice("As an optional first step, residents could ___ a lift-sharing group.", ["forming", "form", "formed", "to form"], 1, "could 后用动词原形，提出一个可选方案。"),
    choice("The rule forbids parking here. Drivers ___ park by the gate.", ["needn't", "might", "mustn't", "could"], 2, "明文禁止用 mustn't；needn't 会误解为没有必要。"),
    gap("The advisory note says the council ought ___ (一词) consult night-shift workers.", ["to"], "ought to + 动词原形是给建议的固定结构。"),
    gap("Visitors do not need to print tickets. They ___ (填 need 的否定情态形式) print them.", ["need not", "needn't"], "need not 和 needn't 都表示无需做某事，可出示电子票。"),
    choice("预算尚未确定，哪项建议保留协商空间？", ["The board has already paid for every sensor.", "Every town must buy sensors immediately.", "Sensors are certainly the only solution.", "The board could test a few sensors before committing funds."], 3, "could test 给出可行的小规模试行建议，和预算未定的背景相符。"),
    choice("这份通知既要表达安全带是硬性要求，又要把提前到场写成建议。", ["Passengers must wear a belt and should arrive early.", "Passengers could wear a belt but must arrive early.", "Passengers need not wear a belt and cannot arrive early.", "Passengers might wear a belt and mustn't arrive early."], 0, "must 对应安全规定，should 对应建议，两者约束力不同。"),
  ]),
  unit("名词性从句与形式主语", "先留出主语或宾语的位置；嵌入的问题用陈述语序，太长的主语可移到 it 后。", [
    ["It is clear what the route is unsafe. (本意：路线不安全)", "It is clear that the route is unsafe.", "陈述完整事实用 that 引出。"],
    ["We asked where was the exit.", "We asked where the exit was.", "间接问句中主语在谓语前。"],
    ["That we need is a date.", "What we need is a date.", "从句内 need 缺宾语，what 在内部承担成分。"],
  ], [
    choice("___ matters most is the response time.", ["That", "It", "What", "Which it"], 2, "what 同时引导主语从句并充当 matters 的主语。"),
    choice("The notice explains where ___.", ["the buses stop", "do the buses stop", "stop do buses", "are stop buses"], 0, "宾语从句保留陈述语序 the buses stop。"),
    gap("___ (形式主语) remains unclear whether the grant will continue.", ["it"], "whether 从句是真正讨论的内容，句首用 It 占主语位置。"),
    gap("___ (填表示“是否”的连词) the repairs will finish on time remains uncertain.", ["whether"], "位于句首的主语从句用 whether 引出是否问题。"),
    choice("研究者需要知道变化为何发生。哪句把疑问正确嵌入陈述句？", ["Researchers need to know why did the change occur.", "Researchers need to know why the change occurred.", "Researchers need to know that why occurred the change.", "Researchers need to know the change why did occur it."], 1, "why 引导宾语从句，主语 the change 后接过去式 occurred。"),
    choice("哪句用形式主语把耗时的活动放在句末？", ["Verifying each entry is time-consuming.", "We find it time-consuming to verify each entry.", "Each entry takes time to verify.", "It is time-consuming to verify each entry."], 3, "D 中 It 占据主语位。We find it … 里的 it 是形式宾语；Verifying each entry … 则直接用动名词短语作主语。"),
  ]),
  unit("介词前置定语从句", "先还原动词或名词原有的介词，再把它移到 whom 或 which 前。", [
    ["The nurse to who I spoke was helpful.", "The nurse to whom I spoke was helpful.", "人作前置介词宾语用 whom。"],
    ["The chair on that I sat was wet.", "The chair on which I sat was wet.", "前置介词后不能接 that。"],
    ["The report on which we relied on was outdated.", "The report on which we relied was outdated.", "前置的介词不在句尾重复。"],
  ], [
    choice("The office in ___ we met has moved.", ["that", "which", "where", "it"], 1, "先还原 we met in the office，前置 in 后用 which。"),
    choice("The adviser from ___ we sought help has retired.", ["whose", "which", "whom", "that"], 2, "seek help from someone；人作 from 的宾语，正式写法为 whom。"),
    gap("The estimate ___ (介词) which the budget depends will be revised.", ["on", "upon"], "还原 the budget depends on/upon the estimate，再把 depends 后的介词移到关系代词 which 前。"),
    gap("The process by ___ (关系代词) water is purified has three stages.", ["which"], "by the process 意为通过这一过程，by 后的物用 which。"),
    choice("The speaker referred to three surveys. 合并为定语从句，保留 refer 的搭配。", ["The surveys to that the speaker referred were recent.", "The surveys to which the speaker referred to were recent.", "The surveys which the speaker referred were recent.", "The surveys to which the speaker referred were recent."], 3, "refer to 的 to 前置之后，后面跟 which，句尾无需第二个 to。"),
    choice("想表达“这些机构是项目合作的伙伴”。哪个正式版本保留 collaborate 的关系？", ["The agencies with which the project collaborates meet monthly.", "The agencies on which the project depends meet monthly.", "The agencies to which the project reports meet monthly.", "The agencies with which the project collaborates with meet monthly."], 0, "collaborate with an agency；机构用 which，介词 with 前置后不可重复。depends on 和 reports to 描述的是依赖和汇报关系。"),
  ]),
  unit("分词作结果与伴随状语", "伴随动作先找共同施事，结果分词再问它是否由前面的整件事引出。", [
    ["She crossed the yard, carried a lamp in one hand.", "She crossed the yard, carrying a lamp in one hand.", "同时发生的主动动作可用 -ing。"],
    ["The road flooded, force buses to turn back.", "The road flooded, forcing buses to turn back.", "forcing 表示前事造成的结果。"],
    ["The pipe burst, caused by a delay. (本意：造成延误)", "The pipe burst, causing a delay.", "causing 引出结果；caused by 会反转因果。"],
  ], [
    choice("The guide walked ahead, ___ a blue flag.", ["holds", "holding", "held by", "to holding"], 1, "拿旗和走路由同一个人同时完成，主动伴随用 holding。"),
    choice("The screen went blank, ___ the session to an abrupt end.", ["brought", "brings", "bringing", "was bringing"], 2, "主句已完整，逗号后用 bringing 表示黑屏造成的结果。"),
    gap("The dam released more water, ___ (raise；用分词) the level downstream.", ["raising"], "raise 是及物动词，后接 the level；raising 表示放水带来的结果。"),
    gap("The nurse moved from bed to bed, ___ (check；用分词) each patient's pulse.", ["checking"], "护士边巡视边查脉搏，两动作共享施事，用 checking。"),
    choice("警报响了，结果全楼人员疏散。哪句让事件方向清楚？", ["The alarm sounded, prompting everyone to leave.", "Everyone left the building, triggering the alarm.", "Having left the building, everyone heard the alarm.", "The alarm sounded after everyone had left."], 0, "prompting 引出警报带来的后果。triggering the alarm 反转因果；having left 与 had left 把离开设为在先。"),
    choice("设计师边展示草图边解释修改。哪句准确表达伴随关系？", ["Explaining the changes, the sketches were shown by the designer.", "The sketches explained the changes, showing the designer.", "The designer explained the changes after putting all sketches away.", "The designer explained the changes, showing us the sketches as she spoke."], 3, "主句和 showing 的施事均为 designer。as she spoke 明确两个动作同期发生。"),
  ]),
  unit("条件、目的与结果状语", "if 给前提，so that 交代意图，so … that 连接程度与结果。", [
    ["Unless you do not book, you cannot enter. (本意：须预约)", "Unless you book, you cannot enter.", "unless 本身包含 if … not 的意义。"],
    ["They moved closer for hear the guide.", "They moved closer to hear the guide.", "不定式可以表示目的。"],
    ["It was such cold that the lake froze.", "It was so cold that the lake froze.", "so 直接修饰形容词；such 搭配名词短语。"],
  ], [
    choice("Take a spare key ___ you lose the main one.", ["in case", "because of", "despite", "so as"], 0, "预防可能出现的情况用 in case，后接完整分句。"),
    choice("There was ___ a long queue that we missed the start.", ["so", "too", "such", "very"], 2, "a long queue 是名词短语，使用 such a … that。"),
    gap("The hall was ___ (so / such) crowded that staff opened a side door.", ["so"], "crowded 是形容词，so crowded that 随后说明实际结果。"),
    gap("We enlarged the signs in order ___ (一词) make them easier to read.", ["to"], "in order to + 原形引出设计目的。"),
    choice("加开晚班车的意图是让人看完戏再回家，但尚未调查效果。哪句避免把目的写成已实现的结果？", ["All spectators now take the bus home.", "A later bus was added so that spectators could travel home after the show.", "The later bus was full, so every spectator got home.", "Spectators travelled home, which proves the change worked."], 1, "so that … could 陈述安排目的；没有声称所有观众实际乘坐。"),
    choice("只有门禁卡有效，使用者才能进实验室。哪句准确表达必要条件？", ["Users can enter even if their cards have expired.", "As soon as users enter, the cards are valid.", "Users enter so that their cards will be valid.", "Users can enter the laboratory only if their cards are valid."], 3, "only if 明确有效卡是必要条件，且没有把进入实验室说成办卡目的。"),
  ]),
  unit("否定倒装与句首强调", "否定或限制成分前置时倒装主句，已有助动词前移，没有时借 do。", [
    ["Rarely the line runs late.", "Rarely does the line run late.", "一般现在时借 does，实义动词还原。"],
    ["Only after the survey ended we understood the error.", "Only after the survey ended did we understand the error.", "倒装发生在主句，从句仍用原语序。"],
    ["Never have the board approved such a fee. (board 作单一机构)", "Never has the board approved such a fee.", "助动词仍需与单数主语一致。"],
  ], [
    choice("Seldom ___ this lift break down.", ["has", "did it", "does", "is"], 2, "一般现在时的 break 需用 does 帮助倒装，后保留原形。"),
    choice("Never before ___ we seen the bay so still.", ["have", "do", "are", "were"], 0, "seen 是过去分词，完成时的 have 移到主语 we 前。"),
    gap("Only when the lamps went out ___ (填助动词) the guard notice the fault.", ["did"], "过去时间用 did 与原形 notice 搭配；when 从句自身不倒装。"),
    gap("Under no circumstances ___ (填 must 或 mustn't) the cover be removed while the motor is running.", ["must"], "否定意义来自 Under no circumstances，倒装用 must，避免双重否定。"),
    choice("检查后才发现两张表重复。选出语序和时态都恰当的改写。", ["Only after did we check the forms we notice the duplicate.", "Only after we checked the forms did we notice the duplicate.", "Only after we checked the forms we did noticed the duplicate.", "Only after checked we the forms noticed the duplicate."], 1, "Only after … 前置触发主句 did we notice，时间从句 we checked 不受影响。"),
    choice("Only two routes serve the village. 为什么此句用正常语序？", ["Only always requires a question mark.", "Serve is already an auxiliary.", "The verb follows a negative time phrase.", "Only modifies the subject rather than a fronted adverbial."], 3, "Only two routes 整体是主语。only 修饰主语时不触发主谓倒装。"),
  ]),
  unit("强调句与信息焦点", "先写普通句，再用 It was … that/who 单独框出要纠正的那部分信息。", [
    ["It was Tuesday when we chose, not Friday. (强调选定的日期)", "It was Tuesday that we chose, not Friday.", "选定的是 Tuesday，that 后的 chose 缺宾语。"],
    ["It was in May that the gate opened it.", "It was in May that the gate opened.", "还原普通句，移除多余代词。"],
    ["What the team needs are a translator.", "What the team needs is a translator.", "单数表语 a translator 配 is。"],
  ], [
    choice("It was the caretaker ___ found the keys. 选能突出人物的关系词。", ["whom", "whose", "who", "which"], 2, "caretaker 是 found 的施事，who 作主语。"),
    choice("The noise began on Monday. Which phrase should fill 'It was ___ that the noise began' to highlight time?", ["the noise", "on Monday", "began", "the residents"], 1, "把时间短语 on Monday 放进焦点框架，其余部分还原为 the noise began。"),
    gap("It was outside the clinic ___ (填 that 或 what) the queue formed.", ["that"], "强调地点 outside the clinic 后用 that，去掉强调框架仍是完整普通句。"),
    gap("___ (一个词，意为“……的事物”) the inspectors need is access to the roof.", ["what"], "What the inspectors need 整体作主语，what 在从句中是 need 的宾语。"),
    choice("调查显示等待时间令人不满，票价并非抱怨重点。哪句恰把焦点放在等待时间？", ["It was the wait, rather than the fare, that upset passengers.", "It was passengers, rather than the wait, who set the fare.", "What upset the wait was the fare.", "It was the fare that passengers blamed for everything."], 0, "It was the wait … that 将被抱怨的因素单独突出，后半句的 upset passengers 与其衔接。"),
    choice("It was the spare pump that the engineer tested. 还原成不带强调框架的句子。", ["The engineer tested a replacement for the spare pump.", "The pump tested the engineer's spare equipment.", "The engineer was tested on the spare pump.", "The engineer tested the spare pump."], 3, "焦点 spare pump 是 tested 的直接宾语。a replacement for the spare pump 把受测对象改成了另一台设备。"),
  ]),
  unit("逗号拼接与连写句排错", "先数独立分句；逗号独自接不住两个句子，选连词、分号或句号。", [
    ["The bus stopped, everyone got off.", "The bus stopped, and everyone got off.", "两个独立句可用逗号加并列连词连接。"],
    ["The room was full, however, we found a seat.", "The room was full. However, we found a seat.", "however 是连接副词，需要真正的句界。"],
    ["Since the sign was missing. We took a wrong turn.", "Since the sign was missing, we took a wrong turn.", "原因从句不能被单独切成残句。"],
  ], [
    choice("The gate was locked, ___ the guard opened a side entrance.", ["however", "therefore", "but", "despite"], 2, "逗号后需要能连接两个分句的连词 but。however 不能单独完成这种连接。"),
    choice("哪一项是两个独立分句之间正确的标点？The kettle boiled ___ I turned off the stove.", ["a comma alone", "a semicolon", "no punctuation", "an apostrophe"], 1, "两个结构完整且紧密关联的分句可用分号连接。"),
    gap("用 and 或 but 将转折写清楚：The fare was low, ___ the journey took three hours.", ["but"], "两项陈述形成代价上的对比，but 是表示转折的并列连词。"),
    gap("把原因变为从句：___ (填意为“因为”的一个连词) the screen had cracked, we replaced it.", ["because", "since", "as"], "Because、Since 和 As 都能引出此处的原因从句，we replaced it 是主句。"),
    choice("原句 The lift failed, therefore the tour started late. 哪句保留因果且句界正确？", ["The lift failed therefore, the tour started late.", "The lift failed, the tour therefore started late.", "The lift failed, as a result the tour started late.", "The lift failed. Therefore, the tour started late."], 3, "Therefore 可作句首连接副词，前句先用句号结束。换成 as a result 也不能靠逗号拼接。"),
    choice("哪句既表达让步，又避开残句和连写句？", ["Although the room was small, all six desks fitted inside.", "Although the room was small. All six desks fitted inside.", "The room was small all six desks fitted inside.", "The room was small, all six desks fitted inside."], 0, "although 引出依赖分句，逗号后接完整主句；从属关系解决了原有的拼接问题。"),
  ]),
  unit("同位语与学术信息压缩", "若两个名词短语指同一对象，可把解释性短语紧贴该对象并用逗号括起。", [
    ["Mia, the lead engineer approved the plan.", "Mia, the lead engineer, approved the plan.", "句中同位语的边界要完整。"],
    ["Our system, it is a solar pump, needs water.", "Our system, a solar pump, needs water.", "用名词短语同位说明，避免插入独立分句。"],
    ["The report described a tunnel, a civil engineer.", "The report described Luis, a civil engineer.", "同位语与被说明的名词必须指向同一对象。"],
  ], [
    choice("Dr Chen, ___, will lead the survey.", ["she studies birds", "is a biologist", "a field biologist", "studies in June"], 2, "中间需名词短语，与 Dr Chen 指同一个人，主句谓语是 will lead。"),
    choice("In 'Aisha, the site manager, signed the form', which words rename Aisha?", ["signed the form", "the site manager", "the form", "manager signed"], 1, "the site manager 补充说明 Aisha 的身份。"),
    gap("The survey covered Elm Bay, ___ (填不定冠词) isolated fishing village.", ["an"], "同位语是以单数 village 为中心的名词短语；isolated 以元音音素开头。"),
    gap("Mina and Joel, both experienced ___ (translate；填表示人的名词复数), reviewed the bilingual signs.", ["translators"], "同位语与两个人同指，因此用复数职业名词 translators。"),
    choice("研究的是 Tidewatch 这个非营利项目。哪句把性质紧贴正确对象？", ["Researchers, a nonprofit project, evaluated Tidewatch.", "Researchers evaluated Tidewatch, a nonprofit project.", "Researchers evaluated a project, they are nonprofit.", "A nonprofit project, researchers evaluated Tidewatch."], 1, "a nonprofit project 紧接 Tidewatch，避免错误修饰 researchers。"),
    choice("两句合一：Lea designed the shelter. Lea is the town architect. 选择同位语和主干均清楚的改写。", ["Lea, she is the town architect, designed the shelter.", "The shelter, the town architect, was designed by Lea.", "Lea the town architect designed it she designed the shelter.", "Lea, the town architect, designed the shelter."], 3, "去掉夹在逗号中的身份说明，仍能得到 Lea designed the shelter 的完整主干。"),
  ]),
  unit("长难句拆解与重组", "先在关系词和从属连词处分层，读出主句，再把比较、条件和限制逐一放回。", [
    ["The bridge that crosses the marsh and which needs repairs.", "The bridge that crosses the marsh needs repairs.", "保留 needs 作为主句核心。"],
    ["Although fares fell buses that served the village, were empty.", "Although fares fell, buses that served the village were empty.", "逗号标示让步边界，不能割开主语和谓语。"],
    ["The proposals which the committee rejected them were costly.", "The proposals which the committee rejected were costly.", "还原从句时不要重复填入同一宾语。"],
  ], [
    choice("Although the day was cold, the boats that carried visitors ran on time. 找出主句核心。", ["The day was cold.", "Visitors carried boats.", "The boats ran on time.", "The boats were cold."], 2, "先剥开 Although 从句，再拿掉 that carried visitors，主干是 The boats ran on time。"),
    choice("The shops that the new road serves ___ busy on Saturdays.", ["are", "is", "serves", "being"], 0, "that the new road serves 修饰 shops，复数主语需要 are。"),
    gap("Although complaints have fallen, the plan that residents approved last winter still ___ (require；一般现在时) extra funding.", ["requires"], "从句 approved 的主语是 residents；主句的主语是单数 plan，需要 requires。"),
    gap("The vans that the depot ___ (buy；一般过去时) last summer can travel farther on one charge.", ["bought"], "the depot 是从句施事，last summer 对应 bought；主句谓语为 can travel。"),
    choice("只要天气允许，向导就会带访客走昨天勘察过的路线。选择同时保留条件、施事与修饰范围的改写。", ["The route will guide visitors if it inspected the weather.", "If the weather permits, the guides will follow the route they inspected yesterday and take the visitors with them.", "Visitors inspected the guides yesterday, so the route will open.", "Weather permitting, yesterday's visitors will inspect the guides."], 1, "if 保留前提；they inspected yesterday 限定 route，主句明确 guides 带领 visitors。"),
    choice("While the subsidy lowered fares on routes that serve the centre, outlying villages saw no change in ticket prices. 哪个概括保留原句范围？", ["Ticket prices fell everywhere.", "Villages lost all their bus routes.", "The subsidy raised prices in villages.", "Fares fell on routes serving the centre but stayed the same in outlying villages."], 3, "that serve the centre 限定降价线路；逗号后主句限定村庄票价没有变化。"),
  ]),
];
