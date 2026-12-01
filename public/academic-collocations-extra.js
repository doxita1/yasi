// Additional book practice. Each expression occurs in the local Cambridge papers.
// The ten dictated items in each input-lexis module keep their original order.
const books = {
  "academic-1": [
    ["research findings", "n. phr.", "研究得出的结果", "publish research findings", "The journal asks authors to share their ____ with the participants."],
    ["previous research", "n. phr.", "前人的研究", "build on previous research", "Our study builds on ____ into the effects of noise on sleep."],
    ["further research", "n. phr.", "有待开展的进一步研究", "call for further research", "The small sample means that ____ is needed to confirm the link."],
    ["research methods", "n. phr.", "研究方法", "compare research methods", "Students compare two ____ for measuring how far bees travel."],
    ["scientific evidence", "n. phr.", "科学证据", "weigh the scientific evidence", "The committee examined the ____ before changing its guidance."],
    ["data collection", "n. phr.", "数据收集", "standardise data collection", "To keep measurements consistent, ____ took place at noon each day."],
    ["carry out research", "v. phr.", "开展研究", "carry out research into sleep", "The university received a grant to ____ into sleep patterns."],
  ],
  "academic-2": [
    ["public transport", "n. phr.", "公共交通", "improve public transport", "Reliable ____ helps people reach jobs outside their neighbourhood."],
    ["local government", "n. phr.", "地方政府", "funded by local government", "In this region, ____ is responsible for maintaining public parks."],
    ["traffic congestion", "n. phr.", "交通拥堵", "ease traffic congestion", "The council added bus lanes to reduce ____ during rush hour."],
    ["population growth", "n. phr.", "人口增长", "rapid population growth", "The town needs more housing to keep pace with ____."],
  ],
  "academic-3": [
    ["climate change", "n. phr.", "气候变化", "adapt to climate change", "Farmers are testing crops that can withstand the longer droughts associated with ____."],
    ["renewable energy", "n. phr.", "可再生能源", "generate renewable energy", "The island generates ____ using offshore wind turbines."],
    ["fossil fuels", "n. phr.", "化石燃料", "burn fossil fuels", "The report compares the emissions from burning ____ such as coal and oil."],
    ["greenhouse gases", "n. phr.", "温室气体", "release greenhouse gases", "Carbon dioxide and methane are ____ that trap heat in the atmosphere."],
    ["natural resources", "n. phr.", "自然资源", "manage natural resources", "The agreement covers the use of ____ such as water and timber."],
    ["native species", "n. phr.", "本地物种", "protect native species", "The garden grows only ____ that occurred here before the settlement was built."],
    ["endangered species", "n. phr.", "濒危物种", "monitor endangered species", "The reserve provides a breeding area for several ____ at risk of extinction."],
    ["food chain", "n. phr.", "食物链", "at the top of the food chain", "Pollutants may accumulate as they pass up the ____ from prey to predator."],
    ["loss of habitat", "n. phr.", "栖息地丧失", "prevent loss of habitat", "Clearing these wetlands would cause a ____ for nesting birds."],
  ],
  "academic-4": [
    ["technological advances", "n. phr.", "技术进步", "recent technological advances", "Recent ____ have made it possible to inspect bridges with drones."],
    ["skilled workers", "n. phr.", "熟练工人", "recruit skilled workers", "The factory needs ____ who can repair its computer-controlled equipment."],
  ],
  "academic-5": [
    ["higher education", "n. phr.", "高等教育", "access to higher education", "The grant covers tuition for adults returning to ____."],
    ["academic achievement", "n. phr.", "学业成就", "assess academic achievement", "The researchers used exam results as one measure of ____."],
    ["social skills", "n. phr.", "社交技能", "develop social skills", "Working in pairs gives children a chance to practise their ____."],
    ["equal opportunities", "n. phr.", "平等机会", "provide equal opportunities", "The admissions policy aims to give candidates from all backgrounds ____ to study abroad."],
  ],
  "academic-6": [
    ["in comparison with", "prep. phr.", "与……相比较", "low in comparison with last year", "The new estimate is modest ____ the original forecast."],
    ["on average", "adv. phr.", "按平均值计算", "cost less on average", "Households in the survey spent less on fuel ____ than the national figure."],
    ["the extent to which", "n. phr.", "……所达到的程度", "measure the extent to which", "The survey measured ____ students felt able to challenge a source."],
    ["a high proportion of", "n. phr.", "占很大比例的", "a high proportion of respondents", "Although few students cycled in winter, ____ them walked to class."],
  ],
  "academic-8": [
    ["be regarded as", "v. phr.", "被视为", "be regarded as a reliable indicator", "A single observation should never ____ conclusive proof."],
    ["consist of", "v. phr.", "由……组成", "consist of several layers", "The new walls will ____ an outer shell and an insulating core."],
  ],
  "academic-9": [
    ["as a result of", "prep. phr.", "由于……的结果", "as a result of increased demand", "The reservoir level fell ____ a prolonged drought."],
    ["bring about", "v. phr.", "促成某种变化", "bring about lasting change", "A change in pricing alone may ____ a reduction in waste."],
    ["result in", "v. phr.", "导致某种结果", "result in higher costs", "Repeated exposure to noise can ____ permanent hearing loss."],
    ["result from", "v. phr.", "起因于", "result from a shortage", "These differences may ____ the way the samples were stored."],
    ["in turn", "adv. phr.", "进而引发下一环节", "which in turn affects supply", "The lower fare attracted more passengers, which ____ increased overall revenue."],
    ["have an impact on", "v. phr.", "对……产生影响", "have an impact on water quality", "Even a small rise in temperature can ____ the survival of young fish."],
  ],
  "academic-10": [
    ["in favour of", "prep. phr.", "支持或赞成", "an argument in favour of reform", "Three speakers argued ____ keeping the library open later."],
    ["on the other hand", "adv. phr.", "另一方面（引出相反考虑）", "but on the other hand", "The route is short, but ____ it requires two changes of train."],
    ["in principle", "adv. phr.", "原则上", "agree in principle", "Both sides agreed ____ while leaving the exact costs open."],
  ],
  "academic-11": [
    ["an upward trend", "n. phr.", "上升趋势", "show an upward trend", "Despite a brief fall in June, passenger numbers showed ____ over the year."],
    ["a gradual increase", "n. phr.", "逐步增加", "a gradual increase in demand", "The graph shows ____ in enrolment over the five years."],
    ["a decline in", "n. phr.", "……方面的下降", "a decline in sales", "The final quarter saw ____ the number of new registrations."],
    ["a rise in", "n. phr.", "……方面的上升", "a rise in household spending", "The chart shows ____ demand after tickets became cheaper."],
    ["in excess of", "prep. phr.", "超过某一数值", "in excess of ten million", "By July the total stood ____ the previous record of six million."],
  ],
  "academic-12": [
    ["job security", "n. phr.", "工作稳定性", "improve job security", "For many applicants a permanent contract offers greater ____ than a higher hourly rate."],
  ],
};

export const academicAdditions = Object.entries(books).map(([id, entries]) => ({
  id,
  rows: entries.map(([term, pos, gloss, collocation, gap]) => ({
    term, pos, gloss, collocation, gap,
    example: gap.replace("____", term),
    url: "/core-audio/" + term.replaceAll(" ", "-") + ".mp3",
  })),
}));
