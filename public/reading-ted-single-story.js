import { tedReading } from "./reading-ted-model.js";
import { headings, locate, selectOne, gaps } from "./reading-model.js";

export const singleStory = tedReading("ted-r9-single-story", "What Fits on a Museum Label?", {
  speaker: "Chimamanda Ngozi Adichie", talkTitle: "The Danger of a Single Story", zhTitle: "单一故事的危险",
  level: "雅思 6.5–7.0", topic: "文化与叙事",
  watchUrl: "https://www.ted.com/talks/chimamanda_ngozi_adichie_the_danger_of_a_single_story",
}, [
  [
    "A town museum borrows a blue dress from a woman who once worked in a clothing factory. The label gives her wage, her working hours and the year the factory closed. A class visits on Friday. Asked what the woman did, every pupil writes that she sewed clothes for very little money. All three facts on the label are correct. Yet the woman made this particular dress at home for her own wedding, cutting the sleeves twice until she could lift her arms to dance. Of all the questions a visitor might have put to her, the label has already chosen which ones deserve an answer.",
    "镇上的博物馆向一位曾在制衣厂工作的女士借来一条蓝裙子。展签上写着她的工资、工时和工厂关闭的年份。星期五，一个班的学生来参观。被问起这位女士做过什么时，每个学生都写道，她靠缝衣服挣微薄的工资。展签上的三项事实都正确。但眼前这条裙子，是她在家为自己的婚礼做的。为了能举起双臂跳舞，她把袖子重新裁过一次。参观者原本可以问她许多问题，展签却已经替大家选好了哪些问题值得回答。",
  ], [
    "In her TED talk, Nigerian novelist Chimamanda Ngozi Adichie recalls the books she read as a child and the people who appeared in her earliest stories. Familiar with British and American children's books, she gave her own characters experiences drawn from those pages. A child growing up in Nigeria could imagine snow long before she imagined that her own surroundings belonged in a book. Reading African writers widened her idea of who could appear on the page. She still valued the foreign books. What changed was her sense of what she herself had permission to write, although nobody had ever handed her a list of rules.",
    "尼日利亚小说家奇玛曼达·恩戈兹·阿迪契在 TED 演讲中回忆童年读过的书，以及自己最早写的故事里都出现了谁。她熟悉的是英国和美国的童书，便把书页里的经历放进了自己的人物身上。一个在尼日利亚长大的孩子，早早就会想象下雪，却迟迟没想到身边的生活也可以写进书里。非洲作家的作品拓宽了她对文学人物的想象。她依然珍惜那些外国书；变化在于，她觉得自己有资格写的东西更多了，尽管从来没有人交给她一张写作规则清单。",
  ], [
    "Another memory complicates any simple division between those who describe others and those who get described. Adichie had heard about the poverty of the family of Fide, a boy who worked in her family's home. On a visit she saw a basket made by his brother. The surprise was hers. She had been able to imagine the family's needs in detail and had scarcely imagined the skill of its members. The basket did nothing to change their income. It exposed a gap in the visitor's knowledge. Someone capable of recognising a narrow portrait of herself can still carry a narrow portrait of a neighbour.",
    "另一段回忆让讲述者和被讲述者的分界变得不那么分明。菲德在阿迪契家帮工。她听说过菲德家境贫寒，一次去探访，却看到他兄弟编的一只篮子。感到意外的是她。她本来对这家人的困难有许多具体的想象，对他们有什么手艺却几乎没有想过。篮子并没有改变这家的收入，它让来访者看见的是自己所知的缺口。一个能意识到别人把自己看得太片面的人，同样可能对邻人抱有片面的印象。",
  ], [
    "Return to the blue dress. The curator might try putting up a second label celebrating the maker's talent. If every object from the factory district now illustrates courage, visitors may leave with another picture just as narrow as the first. Consider two women who worked at the same cutting table. One remembers how quickly her neighbour taught her to use a difficult tool. The other remembers being too tired to talk on the tram home. A display can give both women space to speak about the same shift. Their accounts need not agree in tone to be accurate about the work.",
    "回到那条蓝裙子。策展人可以再挂一张展签，称赞制作者的才华。但如果工厂所在街区的每件展品现在都用来讲勇气，观众带走的新印象也可能和从前一样单薄。设想两个共用一张裁剪台的女工：一个记得旁边的工友很快就教会她用一件难上手的工具，另一个记得下班坐电车时累得连话都不想说。展览可以让她们都来讲同一个班次。两人的叙述即使情绪和口吻不同，也都可能准确反映当时的工作。",
  ], [
    "Selection also happens before an object reaches a museum. Suppose an editor writes a short history of a local strike. If the opening scene is a crowd blocking a gate, readers first meet the workers as people preventing others from entering. Begin a month earlier, with their letters about unpaid wages, and the same crowd enters the account with a history. Both versions may record the same day at the gate. The difference lies in where the editor starts the clock. A reader can ask what had to happen before the first sentence became possible, then look for a record of those earlier events.",
    "筛选在展品进入博物馆以前就已经开始。假设一位编辑要写当地一次罢工的小史。若开篇就是人群堵住大门，读者初次认识这些工人时，看到的是一群阻止别人进门的人。如果从一个月前写起，先写他们就欠薪发出的信，同一群人在叙述中出现时便有了来历。两种写法记录的可以是大门前同一天的事，差别在于编辑从何时开始计时。读者可以追问：在开篇这句话所描述的场面发生之前，先发生了什么？然后再去找那些早先事件的记录。",
  ], [
    "Even a generous invitation to contribute stories has its limits. Imagine that the museum accepts recordings from anyone but supplies captions only for interviews in the language used by the local schools. A pupil searching the written captions for the name of a street may find three interviews and assume that only three residents mentioned it. A fourth resident named the street in another language. Her recording is safely stored, but the search cannot reach it. The museum could ask speakers of that language to help prepare captions and pay them for the work. Keeping someone's voice and helping others find it are two different jobs.",
    "博物馆即使诚心邀请人们提供故事，也仍有局限。设想它接受所有人的录音，却只为使用当地学校教学语言的采访制作字幕。学生在字幕里搜索某条街名，找到三段采访，或许会以为只有三个居民提过这条街。其实第四位居民也提了，只是用了另一种语言。她的录音保存得好好的，搜索却找不到。博物馆可以请懂那种语言的人协助制作字幕，并为这份工作付费。保存一个人的声音和帮别人找到这个声音，是两项不同的工作。",
  ], [
    "What might the pupils write on their next visit? One might ask the owner to show how she altered a sleeve. Another might ask whether the factory taught her that skill, or whether she brought it with her on her first day. The owner might remember learning from an aunt. She might also decline to discuss the wedding. A fuller account depends on leaving her some say over the questions as well as the answers. The blue dress can stay where it is. Beside it there is room for the maker to tell a visitor which detail she would like them to notice first.",
    "学生们下次参观会写些什么？有人也许会请裙子的主人演示怎样改袖子，也有人会问，她是在厂里学的，还是进厂第一天就会这门手艺。她可能想起当年是一位姨妈教的，也可能不愿谈自己的婚礼。要得到更完整的叙述，就得让她既能决定怎么答，也能决定愿意谈什么。蓝裙子可以继续陈列在那里，旁边也可以给制作者留个位置，让她亲口告诉来访者，最想请他们先看哪处细节。",
  ],
], [
  headings([
    "i. A skill missing from a visitor's mental picture",
    "ii. The limits of substituting one theme for another",
    "iii. Deciding whether a disputed account is genuine",
    "iv. Discovering that familiar surroundings belong in fiction",
    "v. The influence of a narrator's starting point",
    "vi. How the factory chose its apprentices",
  ], [
    ["B", 3, "Reading African writers widened her idea of who could appear on the page.", "童年阅读经验限定了她想象中的小说人物，后来读到非洲作家的书，才把熟悉的人和环境也纳入创作。", "belong in fiction 对应 belonged in a book，familiar surroundings 指她身边的尼日利亚生活。"],
    ["C", 0, "She had been able to imagine the family's needs in detail and had scarcely imagined the skill of its members.", "篮子让阿迪契意识到，自己把这个家庭的贫困看得很清楚，却一直没有想过他们的本领。", "missing from a visitor's mental picture 对应来访前 scarcely imagined。"],
    ["D", 1, "If every object from the factory district now illustrates courage, visitors may leave with another picture just as narrow as the first.", "从只讲艰辛变成只讲勇气，仍然会遮住工人各自的经验。段落后面的两个回忆具体说明这一点。", "substituting one theme for another 指用勇气替代贫困，limits 指视角依旧狭窄。"],
    ["E", 4, "The difference lies in where the editor starts the clock.", "同一群人在门口的同一行动，因为开头选在堵门或先前的欠薪交涉，会给读者不同的第一印象。", "a narrator's starting point 对应 where the editor starts the clock。"],
  ]),
  locate([
    ["A person's right to keep part of a remembered occasion private", "G", "She might also decline to discuss the wedding.", "最后一段给制作者保留了不谈婚礼的权利，以此说明完整叙述还要考虑当事人的意愿。", "keep ... private 对应 decline to discuss，即选择不公开谈论。"],
    ["An example of an interview that is preserved but absent from a pupil's search results", "F", "Her recording is safely stored, but the search cannot reach it.", "第四位居民的录音已经妥善存档，但因缺少可检索的字幕，学生搜街名时找不到她。", "is preserved 对应 safely stored，absent 对应 cannot reach it。"],
    ["Details about earnings and hours which become the pupils' main impression of a worker", "A", "Asked what the woman did, every pupil writes that she sewed clothes for very little money.", "展签列出工时和工资；学生写下的统一回答表明，这些信息主导了他们对制作者的印象。", "earnings 对应 wage，main impression 体现在 every pupil 给出的相似回答。"],
  ]),
  selectOne([
    ["Why does the author say the basket did nothing to change the family's income?", ["To question how much the basket could sell for", "To suggest that Fide's account was unreliable", "To show that the new discovery and the earlier fact could both be true", "To explain why the visit produced no lasting effect"], 2, "C", "The basket did nothing to change their income. It exposed a gap in the visitor's knowledge.", "手艺和贫困可以同时是事实。改变的是来访者对这个家庭的认识，并非家庭经济状况。", "new discovery 指编篮手艺，earlier fact 指原先了解到的贫困。"],
    ["What do the two workers' memories in paragraph D suggest?", ["Different aspects of one shift can support different accounts of it.", "Working at different tables is likely to produce conflicting evidence.", "The curator should choose the more cheerful of the accounts.", "A worker's later account is likely to be more accurate."], 0, "D", "Their accounts need not agree in tone to be accurate about the work.", "一人记住同事教自己，另一人记住疲惫。描述同一个班次时两种感受都可以真实。", "different aspects 指工友的帮助和身体的疲惫，one shift 是同一个班次。"],
  ]),
  gaps([
    ["The owner recut the dress's ______ so that she could dance freely.", "sleeves", "A", "cutting the sleeves twice until she could lift her arms to dance", "为让双臂抬得起来，制作者重新裁了的是袖子。原文用复数，指裙子两边的袖子。", "recut 对应 cutting ... twice，dance freely 指抬手跳舞不受限制。"],
    ["In the earlier opening to the strike history, the workers had written about unpaid ______.", "wages", "E", "with their letters about unpaid wages", "编辑若从一个月前写起，会先写工人催讨工资的信件，这为后来的堵门行动提供了背景。", "had written about 对应 their letters about，unpaid 限定工资尚未付清。"],
    ["In the proposed improvement, the museum would pay people to help produce ______.", "captions", "F", "help prepare captions and pay them for the work", "缺口在字幕。博物馆请懂该语言的人做字幕，录音内容才有机会被搜索到。", "produce 对应 prepare，pay people 对应 pay them for the work。"],
    ["Asked where she acquired her skill, the maker might name an ______ who taught her.", "aunt", "G", "The owner might remember learning from an aunt.", "题目保留了原文的推测语气。女士若在家中学过手艺，可能会说是姨妈教的。", "acquired her skill 对应 learning，name 指说出是哪个亲属。"],
  ], 1),
], [
  ["put to her", "向她提出"], ["widened her idea of", "拓宽了她对……的认识"],
  ["exposed a gap", "揭示了一处空缺"], ["agree in tone", "在口吻上保持一致"],
  ["starts the clock", "选定叙述的时间起点"], ["some say over", "对……有一些发言权"],
]);
