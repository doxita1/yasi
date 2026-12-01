// Membership changes for published cards. Their original sequence and recordings
// stay in cet4-words.js and core-headwords.js.
export const foundationMoves = {
  before: "cet4-daily",
  after: "cet4-daily",
  already: "cet4-daily",
  still: "cet4-daily",
  almost: "cet4-daily", // telling the time
  cashier: "cet4-career",
  breakfast: "cet4-lifestyle",
  message: "cet4-opinion",
  discuss: "cet4-opinion",
  return: "cet4-campus", // returning a library book
  cite: "evidence",
  credible: "evidence",
  consent: "evidence", // obtaining research participants' consent
  duration: "charts", // a survey measuring the length of a visit
  recoverable: "economy", // costs recouped through savings
  occupational: "workplace",
  retain: "workplace", // retaining experienced staff
  symptom: "health-medical",
  urban: "policy",
  district: "policy",
  voluntary: "policy", // voluntary participation in a reporting pilot
};

// CET-4 selections occur in at least ten distinct 2021–25 papers in the
// corpus author's lemmatised document-frequency table:
// https://github.com/yiyisheh/CET4-vocabulary/blob/554387c984718cbc504171ad65d694e8c7a6a870/output/high_freq_lemma_df.csv
// Academic selections are attested in the local Cambridge papers indexed
// by scripts/build-exam-word-index.mjs. All teaching examples are original.
export const foundationAdditions = Object.entries({
  "cet4-campus": `
student|n.|学生|a first-year student|As a first-year ____, I needed a map to find my lecture hall.
university|n.|大学|go to university|After finishing school, Mei went to ____ to study engineering.
degree|n.|学位|a degree in history|After three years of study, Jo earned a ____ in history.
study|v.|学习；研读|study English|I ____ English for half an hour before breakfast.
learn|v.|学会；掌握|learn a new skill|It took me a month to ____ how to type without looking at the keys.
class|n.|一节课；班级|an art class|My art ____ begins at ten and lasts forty minutes.
teacher|n.|教师|a maths teacher|Our maths ____ showed the class three ways to solve the problem.
college|n.|学院；高等专科学校|a local college|The local ____ offers evening courses in nursing and design.`,
  "cet4-daily": `
morning|n.|早晨；上午|every morning|I open the curtains every ____ as soon as I wake up.
hour|n.|小时|half an hour|The washing machine takes one ____ to finish a full cycle.
week|n.|星期；一周|once a week|I put the bins out once a ____, always on Tuesday evening.`,
  "cet4-people": `
friend|n.|朋友|a close friend|I told a close ____ my news before I shared it with the whole class.
family|n.|家人；家庭|a large family|She comes from a large ____ with four brothers and three sisters.
worry|v.|担心；发愁|worry about a friend|My parents ____ about me when I forget to call after a long trip.
happy|adj.|高兴的|feel happy|I felt ____ when my friend surprised me with a birthday cake.
fear|n.|害怕；恐惧|a fear of heights|His ____ of heights kept him from stepping onto the glass bridge.
relationship|n.|人际关系|a close relationship|Working on the project together helped us build a closer ____.`,
  "cet4-lifestyle": `
sleep|n.|睡眠|a good night's sleep|I got eight hours of ____ and woke up feeling rested.
sport|n.|体育运动；运动项目|a team sport|Volleyball is a team ____ that we can play in the gym.
doctor|n.|医生|see a doctor|The pain lasted a week, so I made an appointment to see a ____.
health|n.|健康|in good health|My grandfather is in good ____ and still walks to the market every day.
walk|n.|散步|take a walk|After dinner we took a short ____ around the lake.`,
  "cet4-travel": `
arrive|v.|抵达|arrive at the station|Our train should ____ in London just before noon.
travel|v.|旅行；出行|travel by train|We plan to ____ by train because neither of us has a car.
road|n.|道路；公路|cross the road|Wait for the green light before you cross the ____.
driver|n.|驾驶员|a bus driver|I showed my ticket to the bus ____ as I got on.`,
  "cet4-career": `
team|n.|团队；工作组|work in a team|Our ____ has six members who take turns leading meetings.
company|n.|公司|work for a company|She works for a small ____ that sells office furniture.
worker|n.|工人；劳动者|a factory worker|Each factory ____ wears a helmet near the machines.
business|n.|企业；生意|run a small business|The two sisters run a small ____ repairing bikes.
manage|v.|管理；负责|manage a team|After her promotion she will ____ a team of five designers.`,
  "cet4-opinion": `
question|n.|问题；提问|ask a question|At the end of the talk I raised my hand to ask a ____.
answer|n.|回答；答复|give an answer|The caller asked for a date, but I could not give a definite ____.
describe|v.|描述|describe a problem|Could you ____ the missing bag so we know what to look for?
express|v.|表达；表露|express an opinion|We each had a minute to ____ our views on the new timetable.`,
  "cet4-action": `
become|v.|变成；成为|become familiar|With practice the movements will ____ familiar enough to do without looking.
grow|v.|生长；长大|grow quickly|Young plants ____ quickly if they get enough light and water.
move|v.|移动；搬动|move a chair|Could you ____ this chair a little closer to the window?
bring|v.|带来|bring a notebook|Please ____ a pen with you when you come to the office.
keep|v.|保留；保存|keep a copy|Please ____ a copy of the letter in case the original is lost.
hold|v.|握住；拿着|hold a handle|Use both hands to ____ the handles while I lift the lid.
receive|v.|收到；接到|receive a letter|You should ____ a letter from the college within a week.
follow|v.|遵循；照着做|follow the instructions|Please ____ the steps on the box to put the shelf together.
develop|v.|逐步培养；发展|develop a habit|A short daily walk helped me ____ a habit of regular exercise.
continue|v.|继续做|continue working|We stopped for lunch and agreed to ____ the work at two.
raise|v.|抬高；举起|raise your hand|Please ____ your hand if you need another sheet of paper.
achieve|v.|实现；达到目标|achieve a goal|I made a weekly plan to help me ____ my goal of running five kilometres.
prepare|v.|准备|prepare a meal|We need half an hour to ____ dinner before our guests arrive.`,
  evidence: `
data|n.|数据；资料|collect data|The team collected temperature ____ from twenty sensors along the river.
analyse|v.|分析|analyse survey results|We will ____ the interview transcripts to identify recurring concerns.
approach|n.|研究路径；处理方法|a qualitative approach|An interview-based ____ allowed us to explore why some residents refused the service.
evaluate|v.|评价；衡量成效|evaluate an intervention|The researchers compared the two groups to ____ the new teaching method.
consistent|adj.|与……一致的|consistent with the evidence|The pattern was ____ with earlier findings from two independent surveys.
establish|v.|证实；确立|establish a link|A larger study is needed to ____ whether the association holds across age groups.
obtain|v.|取得；获得|obtain permission|The researchers had to ____ written permission before opening the school records.`,
  charts: `
percentage|n.|百分比|a small percentage|The graph gives the ____ of households with solar panels, expressed as a share out of one hundred.
average|n.|平均数|the annual average|Adding the four quarterly figures and dividing by four gives the annual ____.
vary|v.|不尽相同；有所变化|vary by region|The figures ____ by region, with twice as many daily trips in the south.
minimum|n.|最小值|an observed minimum|The daily count ranged from a ____ of six to a peak of thirty.
maximum|n.|最大值|a recorded maximum|The highest point on the curve marks a ____ of sixty trips per hour.`,
  environment: `
environment|n.|自然环境|protect the environment|The report examines how untreated waste affects the river and its surrounding ____.
ecological|adj.|生态的|an ecological impact|The report describes the ____ effects of the dam on fish and wetland plants.
cycle|n.|循环过程|the water cycle|Evaporation and rainfall are stages in the water ____.
land|n.|土地；用地|arable land|Salty irrigation water reduced the amount of ____ suitable for growing vegetables.
natural|adj.|天然的；自然界的|natural resources|The island's ____ resources include freshwater springs and mature woodland.`,
  society: `
adult|n.|成年人|an adult learner|Every ____ on the evening course had left school at least five years earlier.
learning|n.|学习过程|lifelong learning|The library supports lifelong ____ by offering free classes to people of every age.
vocational|adj.|职业教育的|vocational training|The college offers ____ courses for trainees who want to qualify as electricians.
equality|n.|平等|equality of opportunity|Free school transport helped promote ____ of opportunity for pupils in remote areas.`,
  policy: `
scheme|n.|有组织的计划；方案|a housing scheme|The council launched a ____ that helps tenants pay for better insulation.
local|adj.|当地的；地方的|local government|The national ministry sets the rules, while ____ councils issue permits in each town.
service|n.|公共服务项目|a public service|The rural bus is a public ____ that connects villages to the nearest hospital.`,
  science: `
react|v.|发生化学反应|react with an acid|The samples began to ____ with the acid, giving off bubbles of gas.
element|n.|化学元素|a chemical element|Copper is an ____ whose atoms all contain twenty-nine protons.
compound|n.|化合物|a chemical compound|Water is a ____ made from two elements in a fixed ratio.
convert|v.|使转化；转换|convert light into electricity|The cells ____ light into electrical energy when the panel faces the lamp.
formula|n.|公式|apply a formula|The students used a ____ to calculate density from the mass and volume of the liquid.
model|n.|模型|a physical model|The team built a scale ____ of the bridge to test its response to wind.`,
  argument: `
concept|n.|概念|define a concept|The author introduces the ____ of fairness before comparing the two policies.
define|v.|给……下定义|define a term|Before comparing the studies, we need to ____ exactly what counts as success.
contrary|adj.|相反的；相抵触的|contrary to expectations|The survey findings were ____ to the widely held belief that cost mattered most.
aspect|n.|一个方面|an important aspect|The article covers the financial ____ of the scheme but says little about safety.`,
  workplace: `
technical|adj.|技术方面的|technical support|The help desk provides ____ support when staff cannot connect to the server.
function|n.|功能；用途|a useful function|The scanner has a search ____ that helps staff find files by name.
transfer|v.|转移；传输|transfer files|The technician used a cable to ____ the files to a replacement laptop.
professional|adj.|专业人员的；职业的|professional development|The firm pays for ____ development so its engineers can update their skills.`,
  economy: `
goods|n.|商品；货物|consumer goods|The price index tracks everyday ____ such as clothing and household appliances.
sector|n.|经济部门；行业|the retail sector|Employment in the retail ____ fell as several large shops closed.
exchange|n.|兑换；汇兑|an exchange rate|The daily ____ rate determines how many euros one pound will buy.
earnings|n.|劳动所得；收入|average weekly earnings|Average weekly ____ rose after the factory introduced a higher hourly wage.`,
}).map(([id, text]) => {
  const directory = id.startsWith("cet4-") ? "cet4-audio" : "core-audio";
  const rows = text.trim().split("\n").map(line => {
    const [term, pos, gloss, collocation, gap] = line.split("|");
    return { term, pos, gloss, collocation, gap, example: gap.replace("____", term), url: "/" + directory + "/" + term + ".mp3" };
  });
  return { id, rows };
});
