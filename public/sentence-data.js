import { additionalReadings, core, modifier, logic, clause, word, structure, synonym } from "./sentence-pattern-readings.js";

// Each span has one teaching role. A space between spans recovers the spoken text.
export const syntaxRoles = {
  core: "主干 · Core",
  modifier: "修饰 / 定语 · Modifier",
  logic: "状语 / 逻辑 · Logic",
  clause: "从句 / 非谓语 / 插入 · Clause",
};
const topics = ["科技与 AI", "生态与气候", "教育与认知", "城市与经济", "历史与考古", "医疗与健康", "文化与媒介", "职场与政策", "四级衔接阶梯", "TED 演讲高光句式"];
const foundation = "四级衔接", intermediate = "雅思 6.5", advanced = "雅思 7.5+";
const pattern = (id, name, enName, formula, tip, difficulty) => ({ id, name, enName, formula, tip, difficulty });
export const sentencePatterns = [
  pattern("relative", "多重定语从句与介词 + which", "Relative clauses and prepositional relatives", "先行词 + [who / which / 介词 + which 或 whom + 从句] + 主句谓语", "先把每个关系词换回它修饰的名词，再问介词表达地点、途径还是所属。", intermediate),
  pattern("nominal", "名词性从句与形式主语/宾语", "Noun clauses and anticipatory it", "It + 系动词 + 形容词 + [that / whether…]；主语 + find it + 形容词 + [that…]", "把整个从句缩成「这件事」，再试着把它放回主语、宾语、表语或名词后面。", intermediate),
  pattern("adverbial", "状语从句与多重逻辑关系", "Adverbial clauses and logical relations", "[Although / Whereas…], 主句 + [provided that / unless…]；so…that + 结果", "先读主句的结论，再逐个追问它在什么条件下成立、遇到什么反例仍成立。", foundation),
  pattern("nonfinite", "非谓语动词作定语、状语与补语", "Participles, infinitives and complements", "[Doing / Done…], 主语 + 限定谓语 + 宾语 + [doing / done / to do…]", "圈出有时态的谓语，再给每个非谓语找动作发出者或承受者。", intermediate),
  pattern("absolute", "独立主格与 with 复合结构", "Absolute constructions and with-phrases", "[(With +) 名词 + doing / done / 介词短语], 主语 + 谓语", "分别给主句和背景短语找主语，再把背景还原成原因、时间或伴随情况。", advanced),
  pattern("inversion", "倒装句（部分倒装 / 全部倒装 / Only 倒装）", "Partial and full inversion", "Only when / Seldom / Not only… + 助动词 + 主语 + 动词；地点 + 动词 + 主语", "把主语搬回谓语前读一次；Only when 引出的从句内部保持陈述语序。", advanced),
  pattern("cleft", "强调句与分裂句（It-cleft 与 What-cleft）", "It-clefts and what-clefts", "It is / was + 焦点 + that / who…；What… + is / was + 焦点", "把 it 强调框架拿掉，或把 what 从句读成「……的事」；看看作者究竟突出了谁或什么。", intermediate),
  pattern("subjunctive", "虚拟语气与含蓄条件句", "Counterfactuals and the mandative subjunctive", "Had + 主语 + done, 主语 + would have done；recommend that + 主语 + (should) do", "先看假设和结果各自的时间；遇到建议或要求，再找 that 后的动词原形。", advanced),
  pattern("parallel", "平行并列、对比与省略结构", "Parallelism, contrast and ellipsis", "同一主干 + A, B and C；not A but B；比较项 + than + [省略的重复成分]", "给并列项各画一条边界，把共用的主语、助动词或介词分别补回去。", foundation),
  pattern("split", "插入语、同位语与主谓分隔结构", "Parenthesis, apposition and interrupted subjects", "主语中心词 + [双逗号 / 破折号插入语或长定语] + 主句谓语", "暂时遮住插入语或长定语，读通两端，再把补充信息送回它解释的名词。", intermediate),
  pattern("negation", "否定转移、部分否定与比较陷阱", "Negation, scope and comparison", "not all + 名词；I don't think + 从句；A is no more… than B；A rather than B", "先圈出否定词或比较词，标明它管到哪里，再判断结论排除了多少人、哪种解释。", advanced),
  pattern("synthesis", "剑雅真题级超长综合句", "Extended academic sentences", "[背景从句] + 主语 + [插入解释] + 谓语 + [关系从句 / 非谓语] + [逻辑限定]", "第一遍连起主语和谓语，第二遍追关系词的指向，最后核对因果、时间与作者的判断范围。", advanced),
];

// Each legacy analysis is tied to its immutable reading ID and to wording in its recording.
const lesson = (pattern, level, formula, whyRepresentative) => ({ pattern, level, formula, whyRepresentative });
const legacyLessons = {
  s01: lesson("adverbial", intermediate, "Although + 软件的能力, estimates [for nurses who…] remained unreliable, reflecting…", "先读 estimates remained unreliable，再读 Although 引出的能力范围，才能看出日班预测不能直接推广到夜班。"),
  s02: lesson("nonfinite", intermediate, "[Tested only on…], the assistant earned a score [that…], even though…", "句首 tested 的承受者要到逗号后才出现；把它还原成 the assistant was tested 就能读出测试范围的局限。"),
  s03: lesson("relative", intermediate, "A decision [that takes a computer seconds to produce] may cost an applicant weeks to challenge + unless…", "把 decision 同时放回 produce 和 challenge 的宾语位置，数秒和数周描述的就是对同一决定的两种操作。"),
  s04: lesson("relative", intermediate, "The engineer removed a graph [whose smooth line suggested certainty], choosing to… because…", "whose 指图与曲线的所属关系，建议读到逗号处就把 suggested 的主语与 removed 的主语分开。"),
  s05: lesson("adverbial", intermediate, "When + 格式停用, an archive… can still lose access, forcing… to preserve A as well as B", "When 给出失去读取能力的条件，still 保留让人意外的事实，forcing 再承接这个事实对馆员的影响。"),
  s06: lesson("relative", advanced, "Tracking…, the team recorded changes [in departure dates] [that matched…] even where…", "that 修饰的是启程日期的变化；读到 even where 时，观察的地点才出现，先别把它当作另一条定语链。"),
  s07: lesson("split", intermediate, "The marsh [that villagers had once hoped to drain] absorbed…, buying… before…", "villagers 和 hoped 插在 marsh 与 absorbed 之间；把这段历史暂时遮住，就能找到真正挡住洪水的主体。"),
  s08: lesson("negation", intermediate, "If a city counts only X, emissions vanish from A without disappearing from B", "only 限制核算口径，without 限制消失发生在哪里；两个表示消失的动词指向账册和大气这两个不同范围。"),
  s09: lesson("adverbial", intermediate, "Planting… is unlikely to… unless water can…, carrying sediment [that…]", "unless 写出恢复湿地所需的水文条件；译成「除非」能保留原句对单靠植树的保留态度。"),
  s10: lesson("adverbial", intermediate, "While a pale roof reflects…, the shade [that a street tree casts…] can make…", "While 并列比较屋顶与站台两种降温情境；主句评价的是候车人得到的直接好处。"),
  s11: lesson("nonfinite", intermediate, "[Asked to retrieve… before rereading it], students noticed gaps [that…], although…", "asked 是学生接受的指令，retrieve 和 reread 才是学生做的事，读清主动与被动就能排出练习次序。"),
  s12: lesson("nominal", intermediate, "A diagram [whose…] can give… until the learner tries to explain [why one arrow points backwards]", "why 引导的间接问句整体作 explain 的宾语，还原成「解释这件事」就知道学生缺少哪一层理解。"),
  s13: lesson("adverbial", foundation, "When teachers pause…, pupils [who need time…] get a chance… without competing…", "When 引出教学动作，主句指出受益者，without 则交代学生发言时少了一层压力。"),
  s14: lesson("nonfinite", intermediate, "The researcher simplified instructions [that…], leaving + the numbers + untouched + so that…", "leave 后的过去分词 untouched 说明 numbers 的状态；把它和 simplified 对照，就能区分实验中改变和保持的变量。"),
  s15: lesson("nominal", advanced, "Even after…, a problem… proved difficult, revealing [how closely the rule was tied to…]", "how closely 引出的整个从句充当 revealing 的宾语，说明新问题暴露出的依赖程度。"),
  s16: lesson("parallel", intermediate, "A late bus [that…] may [carry few passengers] yet [save the night staff a substantial sum] by doing…", "carry 与 save 共用 may，却衡量客流和省下的费用两个不同指标；读到 yet 时把主语补回来。"),
  s17: lesson("negation", intermediate, "Based… on advertised rents, the map overstates… because homes seldom appear in the listings [used to…]", "seldom 指老租约房源入样的频率很低，能推出样本偏向，不能据此断言这类房源全都没有入样。"),
  s18: lesson("split", advanced, "Once…, traders [whose customers relied on foot traffic] found + the cheaper stalls + a poor bargain, having lost…", "跨过 whose 从句把 traders 连到 found，才能识别 a poor bargain 是商贩给摊位的评价。"),
  s19: lesson("parallel", intermediate, "The timetable promises…, but passengers [who…] may miss it, turning A into B", "but 把纸面安排与实际换乘相对照，前后分句分别以 timetable 和 passengers 为主语。"),
  s20: lesson("adverbial", intermediate, "Although both districts house…, the district [with shops…] supports…, reducing…", "Although 先固定相同的人口密度，再比较另一项条件下的步行便利，防止把差异误归于密度。"),
  s21: lesson("negation", intermediate, "A pot [found…] may be much older than the soil [that surrounds it], since a family could have kept…", "than 两边比较器物与周围土层的年龄，may 和 could have kept 只提出可能的年代差。"),
  s22: lesson("negation", advanced, "Because A survives more readily than B, a plan… risks presenting the town as wealthier than it was", "前一个 than 比较建筑留存的难易，后一个 than 比较呈现出的富裕程度与真实水平，两者方向相扣。"),
  s23: lesson("nominal", advanced, "The inscription… suggests contact… without proving [that its owner ever went there], given [how easily money passes…]", "把 that 从句整体放到 proving 后，便能区分硬币支持的接触史与尚未证实的个人行程。"),
  s24: lesson("relative", intermediate, "Working from…, the maker produced three replicas [that differed in pitch] because…", "that 把 differed 的主语锁定为三件复制品，随后 because 才解释同一原型为何做出不同的音高。"),
  s25: lesson("split", intermediate, "When…, the people [who were exempt] could disappear…, making the list…", "主语与 could disappear 之间夹着 who 从句，漏读 exempt 会恰好颠倒被账册遗漏的是哪群人。"),
  s26: lesson("relative", advanced, "A reminder [that reaches only…] may improve… while widening…, particularly those [where families move…]", "把 that 接回 reminder，把 where 接回 those 所代的 neighbourhoods，两个关系从句就各有着落。"),
  s27: lesson("relative", intermediate, "Parked beside…, the clinic attracted workers [whose shifts overlapped with…] because…", "whose 后要补出「这些职工的」班次，它精确限定了从车站诊所受益的人群。"),
  s28: lesson("nonfinite", advanced, "After patients misread a label [telling them to…], the pharmacist rewrote…, specifying X and Y", "telling 限定旧标签上的指令，specifying 写药剂师改写时做的事；同样的 -ing 有不同的依附对象。"),
  s29: lesson("negation", advanced, "The rise [in diagnoses reported…] may partly reflect A rather than B, a distinction…", "rather than 把检出能力与疾病本身的改变分开；partly 又提醒读者，这只是增幅的一部分解释。"),
  s30: lesson("adverbial", intermediate, "Even if the instructions are accurate, a patient [whose…] may need… to turn A into B", "even if 先承认医学准确这一有利条件，后半句仍保留患者需要示范的可能性。"),
  s31: lesson("nonfinite", intermediate, "The translator kept the pause [that…], replacing the pun with a different joke because…", "replacing 与 kept 有同一个施事者；抓住这组动作，就能区分译者保留的节奏与替换的文字。"),
  s32: lesson("nonfinite", intermediate, "When…, viewers lost the reference [that…], making + a remark + sound like…", "making 表示丢失来源信息造成的结果，它后面的 sound 是使役动词 make 所接的宾补。"),
  s33: lesson("split", intermediate, "A recording [that removes every rustle from a live performance] may sound clearer while giving…", "长定语占据 recording 和 may sound 之间的位置；恢复主干后，再比较清晰度与空间感。"),
  s34: lesson("subjunctive", advanced, "A label [written by…] draws attention to a handle [that visitors might otherwise overlook] because…", "otherwise 压缩了「假如没有这张标签」这一条件，might overlook 写的是另一种情形中可能发生的事。"),
  s35: lesson("nominal", advanced, "Although…, the cut removed a qualification [that limited…], leaving… the impression [that the finding applied everywhere]", "第一个 that 在从句中作主语，第二个 that 后是完整陈述，它给出 impression 的具体内容。"),
  s36: lesson("negation", advanced, "A manager [who…] may hear from fewer colleagues than expected if…, exposing…", "fewer…than expected 比较实际与预期的发言人数，不能据此推断持有异议的人也较少。"),
  s37: lesson("negation", advanced, "Unless… before…, a policy [that…] may offer little practical relief, however generous its wording", "little 修饰能够兑现的帮助；however generous 保留对政策措辞的肯定，不会抵消这个限制。"),
  s38: lesson("nonfinite", intermediate, "Comparing… without checking…, the committee missed a distinction [that…], since…", "把 comparing 和 checking 的逻辑主语都接回 committee，便看清了调查做过的比较与漏掉的核对。"),
  s39: lesson("nominal", advanced, "The firms [that…] were already training…, so success cannot establish [whether the subsidy would work elsewhere]", "whether 从句整体是 establish 的宾语，elsewhere 标出研究尚不能回答的是政策在别处是否有效。"),
  s40: lesson("nominal", advanced, "Before…, the supervisor asks… to restate…, turning A into a check on [what people have actually understood]", "what 既引出介词 on 后的内容，又充当 understood 的宾语，可还原成「大家真正理解的内容」。"),
  s41: lesson("relative", foundation, "After class, students [who missed the first lesson] can borrow… to practise…", "who 从句限定哪些学生可以借录音；把它暂时合上，主干是 students can borrow。"),
  s42: lesson("split", foundation, "The library [beside our school] stays open…, giving pupils…", "beside our school 把 library 和 stays 隔开；这个短短的介词短语适合用来练习跨过修饰语找谓语。"),
  s43: lesson("nonfinite", foundation, "[Keeping a notebook of useful phrases] helps + beginners + remember… because…", "keeping 短语整体作主语，remember 作宾补；找到唯一主句限定动词 helps 就能判明三者关系。"),
  s44: lesson("adverbial", foundation, "A passenger… can change… without paying again, provided that + the last journey starts…", "provided that 引出票规给出的换乘条件；判断时对照 starts，检查最后一程的出发时间。"),
  s45: lesson("split", foundation, "Although…, the comment [that Mei remembered best] was a suggestion [to move…]", "remembered 属于 Mei 所在的定语从句，主语 comment 的谓语要一直读到 was。"),
  s46: lesson("nominal", intermediate, "Comparing…, the volunteers discovered [that the sensor… gave higher readings whenever…]", "discovered 后的整个 that 从句是发现的内容；whenever 在这项发现内部说明读数何时升高。"),
  s47: lesson("split", intermediate, "Even though…, the cost [of collecting the rubbish left by weekend visitors] still falls on residents, including…", "隔在 cost 与 falls 之间的是一整串费用说明，主语中心词仍是单数 cost。"),
  s48: lesson("negation", intermediate, "The level of support… may say more about A than about B, making… worthwhile", "more about A than about B 比较两种推论有多大根据；民调数字可以成立，代表全镇的推论仍可能不稳。"),
  s49: lesson("nominal", advanced, "While…, figures cannot tell us [whether former drivers changed…] or [whether existing cyclists changed…]", "两个 whether 从句并列作 tell 的内容，把「谁改习惯」与「谁改路线」保留为不同解释。"),
  s50: lesson("parallel", intermediate, "International bodies… have begun [to develop policies…] and [to consider implications…]", "剑雅原句用两个 to 把 develop 与 consider 并排，两项行动都受 have begun 支配。"),
  s51: lesson("parallel", intermediate, "S creates…, and the problem… is not [that A], but [that B]", "not 与 but 各领一个结构完整的表语从句，先替换整块判断，再比较 untrue 与 incomplete 的差别。"),
  s52: lesson("parallel", intermediate, "I felt as if [the books needed me], and [they were calling out to me] and [I was forsaking them]", "连续的 and 让书与人轮流作主语，译时沿着 needed、were calling、was forsaking 保留情绪推进。"),
  s53: lesson("relative", foundation, "We're running systems [where mistakes are the worst thing [(that) you can make]]", "where 回指制度，thing 后还藏着省略关系代词的从句；补出 make a mistake 就能看见内外两层。"),
  s54: lesson("parallel", foundation, "The greatest originals are the ones [who fail the most], because they're the ones [who try the most]", "两处 the ones who… 结构相同，只有关键动作从 fail 换成 try，重复本身揭示了失败与尝试的关系。"),
  s55: lesson("subjunctive", intermediate, "What would… be like if we were speaking… to people [who…] in environments [which…]?", "would 和 if…were speaking 把听者带入设想的现在，再由两条关系从句补足听者和环境的条件。"),
  s56: lesson("parallel", foundation, "Both brains have A, but the procrastinator's brain also has B", "从 both 切到单数 brain，比较范围随主语缩小；also 表明第二种大脑仍具备前一项特征。"),
  s57: lesson("parallel", intermediate, "As long as…, bonuses worked as…, the higher the pay, the better the performance", "the higher… the better… 两边都省去易懂的系动词，As long as 规定这种对应关系适用于哪类任务。"),
  s58: lesson("split", intermediate, "I learned that [when I made… changes, (things I could keep doing), they were more likely to stick]", "things I could keep doing 用另一种说法解释 changes，跨过插入成分后要把 they 接回这些小改变。"),
  s59: lesson("parallel", intermediate, "Grit is usually [unrelated], or even [inversely related], to measures of talent", "把句尾 to measures of talent 分别补到两个形容词后，便能区分无相关和负相关。"),
  s60: lesson("nonfinite", intermediate, "I was Patient Zero of [losing a personal reputation] + 范围介词短语 + 时间副词", "of 后把 lose 写成 losing，整段描述名誉受损这件事；on a global scale 和 instantaneously 再分别说明范围与速度。"),
};
function reading(title, segments, translation, words, answer, hint, imitation) {
  return { title, segments, translation, words, cloze: { answer, hint }, imitation };
}

const readingChecks = {
  s01: [
    structure("去掉让步和修饰成分，哪项是主句的判断？", "估算仍不可靠", "护士仍在上夜班", "软件预测了工作日的缺勤", "remained 的主语是 estimates。Although 引出软件做得到的事，不能替代主句。"),
    synonym("a gap in the records", "missing information in the records", "a sudden rise in absences", "a conflict between nurses", "gap 在训练记录中指资料缺口，不能理解成缺勤人数增加。"),
  ],
  s02: [
    structure("开头 Tested only on short questions 描述谁接受了测试？", "语音助手", "设计者", "对话中的说话者", "过去分词 tested 表被动，它的逻辑主语与主句的 the assistant 相同。"),
    synonym("lost track of the speaker", "could no longer tell who was speaking", "could no longer hear any sound", "stopped the conversation on purpose", "这里的问题是辨别说话者身份，不涉及静音或有意中断。"),
  ],
  s03: [
    structure("may cost 的主语是什么？", "一项决定", "申请人", "那台电脑", "先行词 decision 后接 that 定语从句，读过 produce 就回到主句。"),
    synonym("challenge", "formally dispute", "rapidly implement", "quietly accept", "联系后面的 appeal，这里指按程序质疑决定。"),
  ],
  s04: [
    structure("whose smooth line 中的 whose 指向什么？", "被移除的图", "工程师", "一个数值范围", "whose 把曲线作为 graph 的特征，与后面要展示的 range 无关。"),
    synonym("concealed", "hid", "measured", "removed", "单一估值使差异看不出来，实际差异仍存在。"),
  ],
  s05: [
    structure("哪一项是迫使馆员连软件也保存的原因？", "文件完整但可能无法打开", "馆藏被图书馆借出", "软件可在所有设备运行", "forcing 概括前面 can still lose access 的后果。"),
    synonym("falls out of use", "is no longer commonly used", "becomes available to everyone", "is accidentally deleted", "一种格式退出使用，不等于某个文件被删除。"),
  ],
  s06: [
    structure("that closely matched… 中，和昆虫出现时间吻合的是什么？", "启程日期的变化", "团队的跟踪设备", "当地气温的变化", "that 回接 changes in departure dates，even where 另引地点条件。"),
    synonym("had barely shifted", "had changed very little", "had fallen sharply", "had fluctuated widely", "barely 表示几乎没有，不能改成显著波动。"),
  ],
  s07: [
    structure("主句中，谁接住了第一波洪水？", "沼泽", "村民", "水泵", "The marsh 与主句谓语被 that 从句隔开。村民是 hoped 的主语。"),
    synonym("buying precious time", "allowing extra time", "paying for repairs", "tracking the exact time", "buy time 是争取时间，和金钱交易无关。"),
  ],
  s08: [
    structure("without disappearing… 与哪件事构成对照？", "排放量从账上消失", "商品停止进口", "城市边界扩大", "主句说的是账面变化，without 说明实际排放并未改变。"),
    synonym("the ledger", "the accounting record", "the outer boundary", "the layer of air", "counts 和 ledger 提示统计核算语境，这里指账册。"),
  ],
  s09: [
    structure("句末 carrying 这个动作由谁完成？", "流到根部的水", "种树的人", "红树林的树根", "紧邻的分句以 water 为主语。流动的水携带泥沙。"),
    synonym("at the right intervals", "with suitable gaps between arrivals", "at a single fixed depth", "without any interruption", "interval 说的是两次到来之间的时间，非深度或持续不断。"),
  ],
  s10: [
    structure("主句认为能使候车人直接受益的是什么？", "树投下的阴凉", "屋顶反射的阳光", "晚点的车辆", "主语 shade 后面跟着限定它的 that 从句，谓语是 can make。"),
    synonym("a delayed service", "a bus running late", "a cancelled route", "a shorter wait", "乘客在车站等待，service 指班车，delayed 说明晚点。"),
  ],
  s11: [
    structure("rereading it 里的 it 代替什么？", "原先要回忆的解释", "第一次尝试", "学生注意到的缺口", "reread 的对象沿用前面的 an explanation。"),
    synonym("concealed", "hidden from view", "made worse", "fully addressed", "熟悉的页面让学生察觉不到缺口，未必让缺口扩大。"),
  ],
  s12: [
    structure("whose arrows 中的 whose 指向什么？", "示意图", "黑板", "学习者", "whose arrows 修饰前面的 diagram，说明图上的箭头从哪儿来。"),
    synonym("copied straight from the board", "reproduced directly from the board", "redesigned after class", "drawn in straight lines", "straight 在这里是直接，而非形容箭头笔直。"),
  ],
  s13: [
    structure("谁无需与人抢答就有了发言机会？", "需要整理思路的学生", "提出难题的老师", "抢先开口的学生", "get 的主语是 pupils，who 从句限定是哪些学生。"),
    synonym("pause", "wait briefly", "give up teaching", "repeat the question", "问题问完后短暂等待，没有重问或放弃的意思。"),
  ],
  s14: [
    structure("leaving the numbers untouched 的逻辑主语是谁？", "研究者", "算术题的说明文字", "有阅读困难的孩子", "研究者同时做了两件事，简化文字并保留数字。"),
    synonym("mask", "obscure", "evaluate", "strengthen", "文字理解困难可能让真正的数学推理能力难以看出来。"),
  ],
  s15: [
    structure("proved surprisingly difficult 评价的对象是什么？", "换了情境的一道题", "已经讲解的例题", "已经掌握例题的班级", "主语 a problem 被 with 短语修饰。Even after 从句只是铺垫。"),
    synonym("was tied to", "was closely connected with", "was deliberately hidden from", "was easily transferred beyond", "新场景下解题困难，说明规则的使用与原情境紧密关联。"),
  ],
  s16: [
    structure("carry 和 save 共用哪个主语？", "夜班公交", "医院", "夜班职工", "yet 连接两个谓语，二者都受 may 支配。"),
    synonym("sum", "amount of money", "number of passengers", "change of route", "sum 在节省出租车费的语境中是钱数。"),
  ],
  s17: [
    structure("their homes 中 their 指谁的？", "仍按旧合同租住的房客", "发布新房源的工作人员", "计算均价的研究者", "their 沿用前面 tenants on older contracts，解释这部分房源较少进入挂牌样本。"),
    synonym("the listings", "advertisements for homes to rent", "signed agreements with tenants", "tables of rents actually paid", "advertised rents 提示 listings 是挂牌租房广告。"),
  ],
  s18: [
    structure("谁觉得便宜的摊位并不划算？", "依靠过路客的商贩", "租用摊位的顾客", "决定搬迁的市场管理者", "先看到 traders，再跳过 whose 从句找 found。"),
    synonym("passing trade", "business from people walking past", "goods sent to another town", "a short-term rent discount", "与 foot traffic 呼应，指路过的人顺便带来的生意。"),
  ],
  s19: [
    structure("may miss it 中 it 指什么？", "时刻表安排的换乘", "一条繁忙的马路", "寒冷的站台", "miss a connection 指未赶上衔接的班次。"),
    synonym("a short connection", "a brief interval between services", "a short road between platforms", "an express journey without stops", "乘客要赶下一班车，connection 指车次衔接，short 描写预留换乘的时间。"),
  ],
  s20: [
    structure("reducing… 表示什么结果？", "步行能办更多事，短途开车需求下降", "人口密度下降，店铺越来越少", "每户居民必须减少出行", "分词短语承接主句中地面商店给步行办事带来的便利。"),
    synonym("daily errands", "small everyday tasks outside the home", "daily journeys to distant workplaces", "regular sporting activities", "errands 指购物、办事之类的短途日常事务。"),
  ],
  s21: [
    structure("that surrounds it 中 it 指什么？", "出土的陶罐", "沟渠中的泥土", "收藏陶罐的家庭", "soil 是 surrounds 的主语，被土包围的是 pot。"),
    synonym("the vessel", "the pot", "the ship", "the ditch", "这里讨论陶器的使用史，vessel 表容器。"),
  ],
  s22: [
    structure("risks presenting 的主语是什么？", "根据废墟绘制的图", "较贫穷的住户", "现存石质建筑", "drawn from… 修饰 a plan，原因从句里的 buildings 不支配 risks。"),
    synonym("more readily", "more easily", "more recently", "more deliberately", "石材建筑比木屋更容易留存，比较的是留存难易。"),
  ],
  s23: [
    structure("ever went there 中 there 是哪里？", "远方的商贸城市", "发现硬币的港口旁", "铸币工人家中", "there 承接 a distant trading city，讨论的是人是否亲身到过该地。"),
    synonym("passes from hand to hand", "changes owners", "is inspected by experts", "loses its value", "货币易手解释了为何硬币上的铭文不能证明持币人去过远方。"),
  ],
  s24: [
    structure("that differed in pitch 描述谁的音高不同？", "三件复制品", "三个音孔", "制作者们的声音", "关系从句就近修饰 replicas，原笛只提供复原的线索。"),
    synonym("a slight change", "a small alteration", "a complete replacement", "an unexpected similarity", "even 强调很小的变动也能造成音高差异。"),
  ],
  s25: [
    structure("主句中，可能从记录里消失的是哪一群人？", "免缴税款的人", "负责登记的官员", "有纳税义务的住户", "who 限定 the people。这些人不在有纳税义务的住户之列。"),
    synonym("a poor guide to", "an unreliable basis for estimating", "a cheap manual about", "a precise record of", "免税者被遗漏，使税册不适合估算总人口。"),
  ],
  s26: [
    structure("particularly those 回指什么？", "各个街区", "最新的电话号码", "提醒短信", "those 替代 neighbourhoods，后面的 where 进一步限定这些地方。"),
    synonym("up-to-date numbers", "current phone numbers", "a growing number of appointments", "high patient counts", "提醒靠号码联系患者，因此说的是仍在使用的联系方式。"),
  ],
  s27: [
    structure("whose shifts 中 whose 指向谁？", "前来看诊的职工", "流动诊所", "车站旁的医生", "whose shifts 给出 workers 的工作时间特征。"),
    synonym("taking half a day off", "being away from work for half a day", "reducing every appointment by half", "extending a shift by half a day", "take time off 是请假离开工作岗位，和每次看诊时长不同。"),
  ],
  s28: [
    structure("that had caused… 修饰什么？", "原先的用药说明", "患者", "改写说明的药剂师", "限定从句跟在 instruction 后，定位的是引发误读的文字。"),
    synonym("specifying", "stating precisely", "estimating roughly", "listing alternatives to", "改后明确写出每次的数量和时间，强调具体清楚。"),
  ],
  s29: [
    structure("may partly reflect 的主语中心词是哪一个？", "rise", "diagnoses", "campaign", "The rise 是整个主语短语的中心，in diagnoses 指出上升的指标。"),
    synonym("partly reflect", "be explained in part by", "give a complete account of", "certainly result in", "这只是对增幅的一种部分解释，既未说是唯一原因，也未颠倒因果方向。"),
  ],
  s30: [
    structure("whose first language 的先行词是谁？", "患者", "医生", "示范者", "patient 是 may need 的主语，whose 从句限定需要示范的人。"),
    synonym("a demonstration", "a practical showing of the steps", "a word-for-word translation", "a second written prescription", "与 written routine 对照，患者可能需要看到步骤是怎样操作的。"),
  ],
  s31: [
    structure("以 that made… 开头的从句修饰什么？", "停顿", "笑话", "翻译者", "定语从句说明的是 the pause 造成的预期。"),
    synonym("sounded nothing alike", "had completely different sounds", "meant exactly the same thing", "could barely be heard", "双关依赖近似发音，nothing alike 说明换语言后发音不相像。"),
  ],
  s32: [
    structure("making… sound like… 解释了哪件事的后果？", "观众失去了辨认原说话者的线索", "播出者解释了讽刺用意", "片段被加上结尾字幕", "主句先讲 lost the reference，后面的 making 再给出理解上的后果。"),
    synonym("circulated", "was passed around", "was recorded again", "was taken off the air", "此处的片段在人们之间传播，原始署名信息却缺失了。"),
  ],
  s33: [
    structure("clues to its size 中 its 回指什么？", "演出场地", "录音设备", "被去掉的杂音", "前文 less sense of the room 提供先行词，大小指房间的大小。"),
    synonym("rustle", "soft shuffling noise", "sung note", "spoken introduction", "rustle 常指纸张、衣物轻轻摩擦的窸窣声。"),
  ],
  s34: [
    structure("draws attention 的主语是哪一项？", "工人撰写的标签", "策展人的介绍", "参观者", "Placed… 是开头分词，written by… 是后置修饰，去掉二者还能留下 a label draws attention。"),
    synonym("merit a second glance", "deserve another look", "require a repair", "return a visitor's gaze", "merit 作动词意为值得，强调这个把手原本不引人注意。"),
  ],
  s35: [
    structure("that limited the claim… 的先行词是什么？", "被删掉的限定说明", "作出发现的城镇", "观看节目的观众", "qualification 在此是限制结论适用范围的说明，后面的 that 解释其作用。"),
    synonym("retained", "kept unchanged", "translated loosely", "quoted from memory", "exact words 表明编辑保留了科学家的原话。"),
  ],
  s36: [
    structure("before their ideas… 中 their 回指谁？", "初级员工", "所有经理", "反对意见的收件人", "exposing junior staff to criticism 先点明了承担风险的人。"),
    synonym("have taken shape", "have become clearly formed", "have been formally accepted", "have been publicly rejected", "想法尚在成形，形成和获得批准是两个阶段。"),
  ],
  s37: [
    structure("may offer 的主语是什么？", "允许家长申请弹性工时的政策", "提前公布的排班", "已经分配的托育名额", "主语是 a policy，that grants… 限定其内容。Unless 从句给出实际约束。"),
    synonym("are allocated", "are assigned", "are advertised", "are requested", "分配名额意味着作出归属安排，和公布或提出申请不同。"),
  ],
  s38: [
    structure("Comparing monthly pay… 的比较动作由谁完成？", "委员会", "兼职员工", "每月工资较高的人", "句首现在分词的逻辑主语与主句的 the committee 相同。"),
    synonym("contracted hours", "hours agreed in an employment contract", "hours already worked as overtime", "hours removed from a timetable", "contracted 在此与雇用协议相关，不能按缩短的字面义翻译。"),
  ],
  s39: [
    structure("their success alone 中 their 指哪些企业？", "自愿参与试点的企业", "所有领取补贴的企业", "未参与试点的小作坊", "先行词 firms 受 that volunteered for the pilot 限定，不能扩大到全部企业。"),
    synonym("cannot establish whether", "cannot demonstrate whether", "cannot decide when", "cannot predict exactly where", "这里判断证据能否证明有效性，whether 引出有无效果。"),
  ],
  s40: [
    structure("that remains unresolved 限定什么？", "一项风险", "下个班组", "交班过程", "that 紧接 the one risk，未解决的是风险。"),
    synonym("routine handover", "standard transfer of responsibility", "unexpected warning", "formal assessment of pay", "交接班的场景中，handover 是责任和情况的交接。"),
  ],
  s41: [
    structure("who missed the first lesson 限定谁？", "某些学生", "第一堂课的老师", "借出的录音", "who 回指 students。限定从句缩小主语范围，主句谓语是 can borrow。"),
    synonym("missed the first lesson", "were absent from the first class", "forgot what the teacher had said", "wished the first class had been longer", "miss 与 lesson 搭配指缺席，借录音是为了补学。"),
  ],
  s42: [
    structure("stays open 的主语是什么？", "图书馆", "我们学校", "学生", "beside our school 是位置修饰语，主句从 The library 接到 stays open。"),
    synonym("finish their homework", "complete their assignments", "check their classmates' work", "take work home", "finish 和 complete 都表示完成，assignments 在此指作业。"),
  ],
  s43: [
    structure("helps 用单数，因为整个主语指什么？", "记短语笔记这项活动", "短语本里的多条表达", "所有初学者", "动名词短语整体作主语时通常看作一件事。beginners 是 helps 的宾语。"),
    synonym("revisit each phrase", "look at each expression again", "travel back to the classroom", "replace each expression", "re- 表示再次，这里是复习语言材料。"),
  ],
  s44: [
    structure("主句中，哪一类乘客可以换乘？", "持有一日票的乘客", "所有在午夜前抵达的乘客", "乘坐最后一班车的乘客", "with a day ticket 修饰 passenger。句末条件进一步要求最后一程在午夜前开始。"),
    synonym("without paying again", "at no extra charge", "after buying another ticket", "after receiving a refund", "不需再次付款等于没有额外费用，和先付后退不同。"),
  ],
  s45: [
    structure("that Mei remembered best 中，Mei 记住了什么？", "一条评语", "一整个班级", "一个开头段", "that 在定语从句中作 remembered 的宾语，先行词是 comment。"),
    synonym("the opening paragraph", "the first paragraph", "the clearest paragraph", "the paragraph with no conclusion", "opening 在文章结构中表示开头的位置。"),
  ],
  s46: [
    structure("宾语从句里，gave 的主语是什么？", "最靠近厨房的传感器", "参与试验的志愿者", "提出试验的研究者", "that 引出的宾语从句有自己的主语 sensor，nearest the kitchen 进一步限定它。"),
    synonym("whenever", "each time that", "only if nobody", "immediately before", "whenever 表示这种对应关系反复出现。"),
  ],
  s47: [
    structure("those who rarely use the park 指哪一群人？", "不常去公园的居民", "不付钱的外地游客", "专门打扫公园的人", "including 表示属于前面 residents 的一个子集。"),
    synonym("falls on", "is borne by", "is donated by", "is collected from visitors by", "与 cost 搭配时指费用落在谁身上，即由谁承担。"),
  ],
  s48: [
    structure("reported in the survey 修饰哪一部分？", "较高的支持程度", "主动回复的人", "第二轮访谈", "reported 是过去分词，修饰主语中的支持程度，主句谓语是 may say。"),
    synonym("the town as a whole", "the entire local community", "only the people who responded", "the local authority alone", "as a whole 将范围扩到整个社区，正好与答卷者这个子群体对比。"),
  ],
  s49: [
    structure("第二个 whether… 与哪个成分并列？", "第一个 whether 引导的宾语从句", "while 引导的让步从句", "who 引导的定语从句", "两个 whether 分别提出一种解释，共同补足 tell us 的内容。"),
    synonym("the figures alone", "the numbers by themselves", "the figures for one cyclist", "the figures from one lane only", "alone 限定的是证据来源，指单凭这些数字。"),
  ],
  s50: [
    structure("and to consider 与什么并列？", "to develop policies", "children's right to play", "leisure facilities", "两个不定式都受 have begun 支配。right to play 插在第一个宾语内部。"),
    synonym("concerned with", "dealing with", "worried by", "separate from", "主语是 policies，过去分词短语说明政策涉及的议题。"),
  ],
  s51: [
    structure("最后一个分句中 they 指什么？", "刻板印象", "多个故事", "被谈论的人们", "第二个分句连续用两个表语从句评判 stereotypes。"),
    synonym("creates stereotypes", "gives rise to oversimplified beliefs", "tests whether a story is factual", "reveals both sides of a disagreement", "stereotypes 把复杂的人和事归为固定印象。creates 表明单一叙事会助长这种看法。"),
  ],
  s52: [
    structure("they 和 them 在两个分句里共同指什么？", "那些书", "同营的孩子", "在家的亲人", "把书写成会呼唤主人的对象，由此表达自己舍不得离开阅读。"),
    synonym("calling out to me", "crying out to attract my attention", "telephoning my family", "ordering me to leave", "这是拟人，用呼唤写出书对讲者的吸引力。"),
  ],
  s53: [
    structure("where 引出的情形发生在哪里？", "前述教育体系中", "讲者此刻所在的会场", "孩子长大后的家庭中", "where 跟在 systems 后，相当于 in which。"),
    synonym("the worst thing you can make", "the most unwelcome outcome", "the hardest project to complete", "the simplest problem to solve", "这是在强调教育体系如何看待错误，worst 说的是它被评价为多么糟糕。"),
  ],
  s54: [
    structure("because they're… 中 they 指谁？", "前文那些有独创精神的人", "被尝试过的各种想法", "被记录下来的失败", "重复的 the ones who… 把失败者和尝试者指向同一群人。"),
    synonym("try the most", "make the greatest number of attempts", "have the highest success rate", "face the most difficult task", "这里说尝试次数多，没有比较成功比例或任务难度。"),
  ],
  s55: [
    structure("which were actually fit for purpose 的先行词是什么？", "交流的环境", "专心倾听的人", "假想中的世界", "which 回接复数 environments，who 才引出描述人的从句。"),
    synonym("fit for purpose", "suitable for the intended use", "easy to build", "open to everyone", "演讲者希望环境能支持表达与聆听，重点在用途是否合适。"),
  ],
  s56: [
    structure("in them 中 them 指什么？", "两类人的大脑", "两位决策者", "两种即时回报", "首句先提出二者共有的理性角色，再用 but 增加拖延者的特征。"),
    synonym("Rational Decision-Maker", "a figure that weighs choices logically", "a figure that acts on every impulse", "a figure that avoids all decisions", "Rational 表示基于理性判断，这个形象和追求眼前快乐的猴子形成对照。"),
  ],
  s57: [
    structure("as they would be expected 中 they 指什么？", "奖金", "任务", "技能", "与复数主语 bonuses 呼应，描述奖励机制在该条件下的表现。"),
    synonym("mechanical skill", "ability to perform routine actions", "talent for novel ideas", "ability to set overall goals", "这里强调按程序执行任务的技能，不限于修理机器。"),
  ],
  s58: [
    structure("they were more likely… 中 they 指什么？", "小而可持续的改变", "许多不同的人", "三十天中的每一天", "逗号中的 things… 是 changes 的同位说明。they 引出宾语从句内的主要判断，指的就是这些改变。"),
    synonym("stick", "last over time", "slow progress down", "catch someone's attention", "主语指行为上的改变，stick 表示保持下来。"),
  ],
  s59: [
    structure("这句对哪两者的关系作了判断？", "毅力与天赋指标", "两项天赋指标", "采集数据的时点与毅力", "主语是 grit，to measures of talent 补足两种关系描述。句首短语给出观察范围。"),
    synonym("measures of talent", "indicators used to assess ability", "steps taken to reward ability", "people with remarkable ability", "与 data 和 related 搭配，measures 是测量指标。"),
  ],
  s60: [
    structure("almost instantaneously 修饰什么事件？", "名誉在全球受损", "获得医学诊断", "开始准备演讲", "时间副词描写 losing 这一变化的速度，Patient Zero 在这里是比喻。"),
    synonym("on a global scale", "worldwide", "in a single community", "at an increasing speed", "global 指的是影响范围，速度由句末副词另行说明。"),
  ],
};

// Lead each bank with the clearest model of its defining contrast, independently of recording order.
const featuredReadings = {
  relative: ["s104", "s04", "s03"], nominal: ["s105", "s12", "s15"],
  adverbial: ["s106", "s01", "s05"], nonfinite: ["s02", "s14", "s11"],
  absolute: ["s61", "s62"], inversion: ["s70", "s71"], cleft: ["s79", "s80"],
  subjunctive: ["s88", "s55", "s34"], parallel: ["s50", "s16", "s19"],
  split: ["s108", "s07", "s18"], negation: ["s107", "s17", "s08"], synthesis: ["s95", "s96"],
};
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
  ], "impressed", "使某人留下深刻印象，与 earned 的时态一致。", "先用 Tested only on… 交代测试范围，再试用 only to do 写出意外结果：The assistant scored highly, only to lose track of the speaker in a longer exchange."),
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
  ], "overstates", "把数字说得比实际更高，主语为 the map。", "试着用否定转移评价一张图。I don't think the map shows what long-term tenants actually pay. 把它译成「我认为地图没有反映……」，看看否定落在哪个判断上。"),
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
  ], "detection", "detect 的名词，表示发现病例的能力或过程。", "换用 Far from doing… 检验一项推断：Far from proving that illness has become more common, the rise may reflect better detection. 用同一结构写一例调查结果。"),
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
  reading("从一句话里找出需要练习的人", [
    logic("After class,"), core("students"), modifier("who missed the first lesson"), core("can borrow a recording"), clause("to practise the new sounds at home."),
  ], "下课后，错过第一堂课的学生可以借一份录音，在家练习新学的发音。", [
    word("missed", "错过了", "miss 错过 + -ed 过去式；a missed lesson 指错过的一课"), word("borrow", "借入", "borrow 借入 → borrower 借入者；-er 表示做这个动作的人"), word("recording", "录音", "record 录制 + -ing，指录下来的内容"),
  ], "borrow", "说话的人把东西借进来，can 后填动词原形。", "用 Students who… can… 说明哪一群学生能得到什么帮助。"),
  reading("图书馆为什么多开一小时", [
    core("The library"), modifier("beside our school"), core("stays open an hour longer"), logic("on Fridays,"), clause("giving pupils a quiet place to finish their homework."),
  ], "我们学校旁边的图书馆每逢周五多开一个小时，让学生有个安静的地方写完作业。", [
    word("beside", "在……旁边", "beside 由表示「在……旁」的成分与 side（侧面）构成，可联想 by the side of"), word("longer", "更久", "long + -er，比较持续的时间"), word("quiet", "安静的", "quiet 安静的 → quietly 安静地；加 -ness 得 quietness（安静）"),
  ], "longer", "比平日多开一小时，long 用比较级。", "用 A place stays open…，再用 giving… 补出延长开放时间的好处。"),
  reading("把动作放在主语位置", [
    core("Keeping a notebook"), modifier("of useful phrases"), core("helps beginners remember expressions"), logic("because"), clause("they can revisit each phrase in its original context."),
  ], "记一本常用短语笔记能帮助初学者记住表达，因为他们可以回到每个短语原来的语境里复习。", [
    word("keeping", "持续记、使用", "keep a notebook，动词加 -ing 可让整个动作作主语"), word("revisit", "重新查看", "re- 再 + visit 访问"), word("context", "上下文", "con- 一起 + text- 编织；context 的语境义来自前后文字交织成的整体"),
  ], "context", "短语原来出现的上下文，是 in its original 后的名词。", "用 Keeping… helps… because… 写一个确实有用的学习习惯。"),
  reading("写在车票上的换乘条件", [
    core("A passenger"), modifier("with a day ticket"), core("can change buses"), clause("without paying again,"), logic("provided that the last journey starts before midnight."),
  ], "持一日票的乘客换乘公交时不用再付费，条件是最后一趟行程要在午夜前开始。", [
    word("passenger", "乘客", "与 passage（行程、通行）同族，可将 passenger 与乘车、乘船的人联系起来"), word("provided", "条件是", "provide 作出规定 → provided，过去分词形式可与 that 合用引出条件"), word("midnight", "午夜", "mid- 中间 + night 夜晚"),
  ], "provided", "填 p 开头的连词，与 that 合在一起表条件。", "用 can… without… provided that… 说明一条借用或预约规则。"),
  reading("哪一句话让建议更具体", [
    logic("Although the tutor praised the whole class,"), core("the comment"), modifier("that Mei remembered best"), core("was a suggestion"), clause("to move her strongest example into the opening paragraph."),
  ], "老师虽然表扬了全班，但小梅记得最清楚的是一条具体建议，把最有说服力的例子移到开头段。", [
    word("tutor", "导师", "tutor 导师 → tutorial 辅导课；tutoring 指辅导这一活动"), word("comment", "评语", "comment 评语 → commentary 评述、解说；commentator 指评论者"), word("suggestion", "建议", "suggest 提议 → suggestion 一条建议"),
  ], "suggestion", "suggest 对应的可数名词，后面的不定式写出建议内容。", "用 The comment that I remember best was… 写一条你用过的反馈。"),
  reading("烤箱门一开，什么变了", [
    clause("Comparing their notes after the trial,"), core("the volunteers discovered"), clause("that the sensor"), modifier("nearest the kitchen"), clause("gave higher readings"), logic("whenever someone opened the oven door."),
  ], "志愿者们在试验后比对记录，发现每当有人打开烤箱门，离厨房最近的传感器就会给出较高的读数。", [
    word("trial", "试验", "try 尝试 → trial（试验），-al 在此构成表示行为的名词"), word("sensor", "传感器", "sense 感知 → sensor 感应装置"), word("readings", "仪表读数", "read 读数 → a reading 一次读得的数值"),
  ], "readings", "仪器多次显示的数值，填复数名词。", "用 Comparing…，the team discovered that… 描述一次观察，再用 whenever 补充出现规律。"),
  reading("谁承担了免费的成本", [
    logic("Even though nobody pays to enter the park,"), core("the cost"), modifier("of collecting the rubbish left by weekend visitors"), core("still falls on residents,"), clause("including those who rarely use the park themselves."),
  ], "尽管公园免收门票，清理周末游客所留垃圾的成本仍由居民承担，其中也包括很少去公园的人。", [
    word("collecting", "清理、收集", "collect 收集 + -ing；同族 collection 可表示收集这一过程"), word("residents", "居民", "reside 居住 → resident 居民"), word("rarely", "很少", "rare 少见的 + -ly 副词后缀"),
  ], "residents", "住在当地的人，后面的 those 指其中一部分，填复数。", "用 Even though…，the cost of… still falls on… 解释免费服务由谁出钱。"),
  reading("一次调查能代表多少人", [
    core("The high level of support"), modifier("reported in the survey"), core("may say more about the people"), modifier("who chose to reply"), logic("than about the town as a whole,"), clause("making a second round of interviews worthwhile."),
  ], "调查显示支持率很高，这可能更多地反映了主动答卷者的想法，而非全镇居民的想法，因此值得再做一轮访谈。", [
    word("survey", "调查", "survey 调查 → surveyor 调查员、测量员；-or 表示从业者"), word("support", "支持", "sup-（sub- 在下的变体）+ port 搬运、支撑，support 由「从下托住」引申为支持"), word("worthwhile", "值得花时间的", "worth 值得 + while 一段时间"),
  ], "worthwhile", "表示值得投入精力，在 make + 宾语 + 形容词中描述第二轮访谈的价值。", "用 may say more about A than about B 解释某个样本可能代表哪些人。"),
  reading("先后发生就一定有因果吗", [
    logic("While the number of cyclists rose after the new lane opened,"), core("the figures alone cannot tell us"), clause("whether people"), modifier("who had previously driven to work"), clause("changed their habits"), logic("or"), clause("whether existing cyclists simply changed their route."),
  ], "新车道开放后骑车人数有所上升，但单凭这些数字无法分辨是原先开车上班的人改换了通勤方式，还是本来就骑车的人换了一条路。", [
    word("figures", "数据", "figure 数字 + -s 复数；与形容词 double-figure（两位数的）联记"), word("previously", "此前", "previous 先前的 + -ly"), word("existing", "原有的", "exist 存在 → existing 已有的"),
  ], "previously", "修饰过去完成时 had driven，表示此前。", "用 cannot tell us whether… or whether… 给一项变化提出两种解释。"),
  { ...reading("真题拆读：两件同步推进的事", [
    core("International bodies"), modifier("like the United Nations and the European Union"), core("have begun"), clause("to develop policies concerned with children's right to play,"), logic("and"), clause("to consider implications for leisure facilities and educational programmes."),
  ], "联合国、欧盟等国际机构已开始制定涉及儿童玩耍权利的政策，并考虑这些政策对休闲设施和教育项目的影响。", [
    word("bodies", "机构", "body 在此指有组织的团体，复数 bodies"), word("implications", "可能带来的影响", "implicate 涉及、暗示 → implication 含义、可能的影响；-ion 构成名词"), word("facilities", "设施", "facility 设施 → facilities，辅音字母 + y 结尾的名词变复数时 y 改为 ies"),
  ], "implications", "consider 后面表示潜在影响的复数名词，常与 for 搭配。", "把原句的两项行动扩成三项，检查每个 to 后的动词是否都能接回 agreed。The council agreed to extend the park's opening hours, to repair the path used by wheelchair users and to provide a quiet space for children who find crowds overwhelming."),
    source: { label: "Cambridge IELTS 14 Academic · Test 1 · Reading Passage 1 · The importance of children's play（本地语法讲义第十讲）" } },
  { ...reading("单一故事忽略了什么", [
    core("The single story creates stereotypes,"), logic("and"), core("the problem"), modifier("with stereotypes"), core("is not"), clause("that they are untrue,"), logic("but"), clause("that they are incomplete."),
  ], "单一叙事制造刻板印象。刻板印象的问题在于，它们呈现的只是部分事实。", [
    word("single", "单一的", "single 单一的 → singly 单独地；复合词 single-sided 指单面的"), word("stereotypes", "刻板印象", "stereo- 源自表示「坚固」的希腊语成分，type 指印模；由固定的印版引申为刻板印象"), word("incomplete", "不完整的", "in- 否定 + complete 完整的"),
  ], "incomplete", "与 untrue 区分，表示没能涵盖全貌的形容词。", "用 The problem with… is not that… but that… 澄清批评的准确落点。"),
    source: talk("Chimamanda Ngozi Adichie", "The danger of a single story", "chimamanda_ngozi_adichie_the_danger_of_a_single_story") },
  { ...reading("在营地里，书也会想念主人", [
    core("I felt"), logic("as if"), clause("the books needed me"), modifier("somehow,"), logic("and"), clause("they were calling out to me"), logic("and"), clause("I was forsaking them."),
  ], "我仿佛觉得那些书也需要我，仿佛它们在呼唤我，而我却抛弃了它们。", [
    word("somehow", "不知怎的", "some + how，表示方式不确定"), word("calling", "呼唤", "call 呼唤 + -ing，与 were 组成过去进行时，描述想象中持续的呼唤"), word("forsaking", "抛弃", "forsake 抛弃 → forsaking（分词），过去式 forsook，过去分词 forsaken"),
  ], "forsaking", "f 开头，表示抛弃所珍惜的东西，was 后接 -ing。", "用 I felt as if… 给一个物品赋予情感，再用进行时描写它的动作。"),
    source: talk("Susan Cain", "The power of introverts", "susan_cain_the_power_of_introverts") },
  { ...reading("我们是如何看待错误的", [
    core("And we're"), logic("now"), core("running national education systems"), modifier("where mistakes are the worst thing"), clause("you can make."),
  ], "如今我们管理着这样的国家教育体系，在其中，犯错被看作最糟糕的事。", [
    word("running", "管理、运作", "run 经营、运作 → running；单音节末尾双写 n 再加 -ing"), word("national", "全国性的", "nation 国家 + -al 形容词后缀"), word("mistakes", "错误", "mis- 错误 + take → mistake，此处是可数名词的复数形式"),
  ], "running", "此处指管理一套体系，we're 后填分词。", "用 a system where… 说明一种制度给身处其中的人怎样的信号。"),
    source: talk("Sir Ken Robinson", "Do schools kill creativity?", "sir_ken_robinson_do_schools_kill_creativity") },
  { ...reading("失败次数与尝试次数", [
    core("The greatest originals are the ones"), modifier("who fail the most,"), logic("because"), clause("they're the ones who try the most."),
  ], "最有原创力的人也是失败次数最多的人，因为他们尝试得最多。", [
    word("originals", "有独创精神的人", "origin 起源 → original 原创的；作名词时可指有独创性的人，-s 表复数"), word("fail", "失败", "fail 失败 → failure 失败、失败之事；动词和名词同族"), word("try", "尝试", "try 尝试 → tried（过去式）、trying（分词），可联记 trial（试验）"),
  ], "originals", "original 作名词指富有独创性的人，are 要求复数主语。", "模仿 the ones who…，because they're the ones who…，让两次重复表达因果。"),
    source: talk("Adam Grant", "The surprising habits of original thinkers", "adam_grant_the_surprising_habits_of_original_thinkers") },
  { ...reading("一个关于倾听的假想世界", [
    core("What would the world be like"), logic("if"), clause("we were speaking powerfully to people"), modifier("who were listening consciously"), logic("in environments"), modifier("which were actually fit for purpose?"),
  ], "如果我们能有力地表达，听众能用心倾听，交流的环境也恰如其分，世界会是什么样子？", [
    word("powerfully", "有感染力地", "powerful 有力量的 + -ly"), word("consciously", "有意识地", "conscious 有意识的 + -ly"), word("environments", "环境", "environ 围绕 + -ment 名词后缀 → environment；-s 表示多种环境"),
  ], "consciously", "修饰 listening，强调听者主动投入注意力。", "用 What would… be like if…? 请听众想象一种可能，再用 who… 限定参与者。"),
    source: talk("Julian Treasure", "How to speak so that people want to listen", "julian_treasure_how_to_speak_so_that_people_want_to_listen") },
  { ...reading("拖延者大脑里的另一位乘客", [
    core("Both brains have a Rational Decision-Maker"), modifier("in them,"), logic("but"), clause("the procrastinator's brain also has an Instant Gratification Monkey."),
  ], "两种大脑里都有一位理性决策者，但拖延者的大脑还住着一只追求即时满足的猴子。", [
    word("rational", "理性的", "拉丁语 ratio 有「理性、道理」义，rational 与 rationality（理性）同族"), word("procrastinator", "拖延者", "procrastinate 拖延 + -or 指人"), word("gratification", "满足感", "gratify 使满足 → gratification"),
  ], "gratification", "在讲者为猴子起的名字中，这个词指愿望得到满足时的愉悦。", "模仿 Both… have…，but… also has…，给两种做法各自的特点起一个形象的名字。"),
    source: talk("Tim Urban", "Inside the mind of a master procrastinator", "tim_urban_inside_the_mind_of_a_master_procrastinator") },
  { ...reading("奖金在哪类任务中奏效", [
    logic("As long as"), clause("the task involved"), modifier("only mechanical skill,"), core("bonuses worked"), clause("as they would be expected:"), core("the higher the pay, the better the performance."),
  ], "只要任务只涉及机械性技能，奖金就会按预期起效，报酬越高，表现越好。", [
    word("mechanical", "机械性的", "machine 机器 → mechanical 机械的"), word("bonuses", "奖金", "bonus 的复数为 bonuses"), word("performance", "表现", "perform 执行、表现 + -ance"),
  ], "bonuses", "与基本工资之外的奖励有关，用复数呼应后面的 they。", "先用 As long as… 写出结论适用的条件，再用 the more…，the better… 描述关系。"),
    source: talk("Daniel H. Pink", "The puzzle of motivation", "dan_pink_the_puzzle_of_motivation") },
  { ...reading("为什么有些改变留了下来", [
    core("I learned"), clause("that"), logic("when I made small, sustainable changes,"), modifier("things I could keep doing,"), clause("they were more likely to stick."),
  ], "我发现，当我做出幅度小、能持续的改变，也就是那些我可以一直做下去的事，这些改变就更容易成为习惯。", [
    word("sustainable", "可持续的", "sustain 维持 + -able 能够……的"), word("likely", "可能的", "likely 可能的 → unlikely 不大可能的；likelihood 是表示可能性的名词"), word("stick", "坚持下来、持续有效", "stick 粘住 → sticky 黏的；从黏附的本义可联想到习惯留得住"),
  ], "sustainable", "指能长期维持，和后面的 keep doing 呼应。", "用 I learned that when…，… were more likely to…，写出一次亲身实践得到的规律。"),
    source: talk("Matt Cutts", "Try something new for 30 days", "matt_cutts_try_something_new_for_30_days") },
  { ...reading("给研究结论划出边界", [
    logic("In our data,"), core("grit is usually unrelated,"), clause("or even inversely related,"), core("to measures"), modifier("of talent."),
  ], "在我们的数据中，毅力通常与衡量天赋的指标没有关联，甚至呈负相关。", [
    word("grit", "毅力", "grit 毅力 → gritty 坚毅的；加 -y 时双写 t"), word("inversely", "反向地", "inverse 相反的 + -ly"), word("measures", "衡量指标", "measure 衡量、指标 + -s 复数；measurement 表示测量或测量结果"),
  ], "inversely", "表示关联方向相反，用副词修饰 related。", "用 In our data…，or even… 描述观察结果，同时限定结论的适用范围。"),
    source: talk("Angela Lee Duckworth", "Grit: The power of passion and perseverance", "angela_lee_duckworth_grit_the_power_of_passion_and_perseverance") },
  { ...reading("把网络羞辱比作一次传播", [
    core("I was Patient Zero"), clause("of losing a personal reputation"), logic("on a global scale"), modifier("almost instantaneously."),
  ], "我像是网络羞辱的首例，个人名誉几乎在一瞬间就在全球范围内毁掉了。", [
    word("reputation", "名誉", "repute 名望、声誉 → reputation 名誉；同族 reputable 表示声誉良好的"), word("global", "全球的", "globe 地球 + -al"), word("instantaneously", "瞬间", "instantaneous 瞬时的 + -ly"),
  ], "reputation", "人们对一个人的评价，可以用 lose one's… 表达名誉受损。", "选一个熟悉领域的形象作比喻，用时间和范围说明它为什么贴切。"),
    source: talk("Monica Lewinsky", "The price of shame", "monica_lewinsky_the_price_of_shame") },
  ...additionalReadings,
].map(({ checks, ...entry }, i) => {
  const number = String(i + 1).padStart(2, "0");
  const topicIndex = i < 40 ? Math.floor(i / 5) : 8 + Math.floor((i - 40) / 10);
  const id = "s" + number;
  const quiz = (checks ?? readingChecks[id]).map(({ prompt, choices, explanation }, q) => {
    const start = (i + q) % choices.length;
    const options = [...choices.slice(start), ...choices.slice(0, start)];
    return { prompt, options, answer: options.indexOf(choices[0]), explanation };
  });
  const lesson = { ...entry, ...legacyLessons[id] };
  const representativeOrder = featuredReadings[lesson.pattern].indexOf(id) + 1;
  return {
    ...lesson, id, quiz, representative: representativeOrder > 0,
    representativeOrder: representativeOrder || null,
    source: entry.source ?? (checks ? { label: "拾阶英语 · 原创例句" } : undefined),
    topic: entry.topic ?? topics[topicIndex],
    text: entry.segments.map(segment => segment.text).join(" "),
    audio: "/studio-audio/w6-sentence-" + number + ".mp3",
  };
});

function talk(speaker, title, slug) {
  return { label: speaker + " · " + title, url: "https://www.ted.com/talks/" + slug + "?view=transcript" };
}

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
