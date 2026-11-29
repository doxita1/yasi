const facts = ["TRUE", "FALSE", "NOT GIVEN"];
const notices = ["A", "B", "C", "D", "E"];

export default [
  {
    title: "Taking part in the Larch Street clothes exchange",
    text: `A. Bringing clothes on Friday. We accept clean adult coats, jackets and jumpers for the exchange on Saturday. Lay your items on the counter yourself while a volunteer checks them. Please look in all pockets before you set off. Last month a set of house keys travelled home in the wrong coat. You will receive one blue ticket for each item we accept, up to a maximum of four tickets. You may leave additional suitable items as donations if you wish. We cannot store bags in the entrance, so please bring a bag that you can take home with you. If the queue extends outside, join it on the bakery side of the building and leave the chemist's doorway clear. The last check begins at six, even when people are already waiting.

B. Using your tickets on Saturday. Each blue ticket can be exchanged for one item of clothing, whatever the size or original price. The first hour is reserved for ticket holders, and companions who are helping them. From eleven onwards anyone may come in and choose an item for a small cash payment. Children are welcome with an adult throughout the morning. They do not need a ticket to enter. If a friend is choosing something on your behalf, give them the paper ticket. A photograph of it will not be accepted because we collect the ticket when an item leaves. Tickets have the date of the exchange printed on them and cannot be carried forward to the next event. You can give an unused one to another visitor before the exchange closes.

C. At the fitting area. The folding screens beside the stage are for trying things on. You may take two items behind a screen at a time. Leave your own jacket at the chair beside the mirror and take the numbered peg from its back. Give the peg to the attendant when you collect your jacket. The attendant can look after jackets only, so keep your bag with you. If the things you try are unsuitable, place them on the rail marked RETURN, so that a volunteer can take them back to the correct size section. Please leave the screens free for people getting changed. The full-length mirror can be used from outside the screens if you just want to check the length of a sleeve.

D. Advice at the mending table. One of our volunteer tailors can show you how to make a small alteration to something you have chosen. There are six short appointments in the afternoon. Write your first name in an empty space on the list beside the stage clock. To see a tailor you need an appointment even if you hold a blue exchange ticket. Bring the garment and, if you have one, a button or length of ribbon that you plan to add. Practice material is provided, so you can try a stitch on a spare piece first. The tailor will demonstrate the technique and watch you repeat it. The garment goes home with you, even if you decide to finish the alteration on another day. Please cancel by crossing out your name if you change your plans.

E. Getting an item home. The community minibus does not take passengers on exchange day. Its driver can, however, deliver a bulky parcel within the Larch Street district on Monday afternoon. Ask at the exit before you leave on Saturday. You must have chosen your items already and put them together in a closed bag. The exit volunteer will attach a label carrying your name and address and give you a green receipt for the parcel. Show that receipt to the driver when the parcel arrives. If nobody will be at home, arrange collection from the hall on Tuesday instead. We do not leave bags on steps, even when a downstairs neighbour says that you will return shortly. Any ordinary shopping that you brought in from elsewhere should travel home with you. The space in the minibus is for exchange items only.`,
    questions: [
      {
        prompt: "Which notice explains how someone else can choose clothes for you?",
        choices: notices,
        answer: "B",
        explanation: "B 告知代选衣物的朋友须持纸票，手机照片不算。",
      },
      {
        prompt: "Which notice tells visitors how to give up a reserved time?",
        choices: notices,
        answer: "D",
        explanation: "D 规定取消缝纫指导预约时要在名单上划去自己的姓名。",
      },
      {
        prompt: "Which notice asks people in a queue to keep a nearby business entrance free?",
        choices: notices,
        answer: "A",
        explanation: "A 要求队伍沿面包店一侧排，给药店门口留出通道。",
      },
      {
        prompt: "Which notice describes an alternative if you cannot receive a delivery?",
        choices: notices,
        answer: "E",
        explanation: "E 说明周一没人收件时，可改约周二到礼堂自取。",
      },
      {
        prompt: "A person who brings six acceptable coats on Friday is entitled to six blue tickets.",
        choices: facts,
        answer: "FALSE",
        explanation: "A 规定每人至多获得四张蓝票，多出的合适衣物可作为捐赠。",
      },
      {
        prompt: "The price originally paid for a jumper affects how many tickets are needed to take it.",
        choices: facts,
        answer: "FALSE",
        explanation: "B 说不论尺码和原价，每件只需一张票。",
      },
      {
        prompt: "A ticket holder may give a spare ticket to another visitor during the exchange.",
        choices: facts,
        answer: "TRUE",
        explanation: "B 明确允许闭场前把没有用掉的票转给其他来客。",
      },
      {
        prompt: "All of the volunteer tailors work in the same local shop.",
        choices: facts,
        answer: "NOT GIVEN",
        explanation: "D 介绍志愿裁缝提供的服务，没有提及他们平时就职的商店。",
      },
      {
        prompt: "Complete with ONE WORD from notice C. Keep hold of the numbered ____ while trying clothes on.",
        answer: "peg",
        explanation: "C 让试衣者拿好椅背上的编号夹，取回自己的外套时交还。",
      },
      {
        prompt: "Complete with ONE WORD from notice C. Unwanted items should be hung on a rail with the word ____ on it.",
        answer: "RETURN",
        explanation: "C 指定退回试穿衣物的挂杆标有 RETURN。",
      },
      {
        prompt: "Complete with ONE WORD from notice D. The appointment list is displayed next to the stage ____.",
        answer: "clock",
        explanation: "D 中的预约表在 stage clock 旁，和活动本身的预约分开。",
      },
      {
        prompt: "What happens to a garment if its alteration is unfinished?",
        choices: [
          "The owner takes it away.",
          "It stays at the table until Tuesday.",
          "The tailor delivers it with the next parcel.",
        ],
        answer: "The owner takes it away.",
        explanation: "D 说明即便打算日后才改完，衣物当天也随主人带走。",
      },
      {
        prompt: "Complete with ONE WORD from notice E. When the minibus arrives, show the driver your green ____.",
        answer: "receipt",
        explanation: "E 说出口志愿者给顾客绿色收据，司机上门时凭它核对。",
      },
    ],
  },
  {
    title: "Working a shift at a touring book fair",
    text: `A. Message from the fair coordinator. When we move to a new school, the first shift begins forty minutes before the advertised opening time. Come to the visitors' entrance and ask for the fair coordinator rather than reporting to the school office. The office does not hold our list of helpers. I will issue each person with a name badge bearing the name of the school as well as the date. Return the badge to me when you finish, even if you expect to help again tomorrow. Occasionally two schools share the same hall during a busy week, and yesterday's badge makes it difficult to tell who belongs to which session. There is a tray for coats behind my desk, but please keep your travel card and anything valuable on you.

B. From the display team's folder. The diagram in the top drawer shows where to put the folding tables. Follow the arrows from the entrance and you will find a clear route round them to the payment desk. We use a low table for picture books so that younger visitors can see the covers. Do not pile books on the folding chair beside it. An adult may want to sit there and read with a child. A copy with a yellow dot on the back is for display. Open that copy when a visitor wants to look inside a book that is sold in sealed wrapping. It should remain on the table even if sealed copies of that title run out. Take names for the next delivery instead.

C. An extract from the payment desk guide. Pupils may bring printed vouchers issued by the school. Enter the price of the books in the white column of the sales sheet and the value of the voucher in the grey column. A pupil may pay the remainder in cash. If the books cost less than the voucher, explain before taking it that we cannot give change on a voucher or save its unused value. Do not put the used voucher in the cash box. Cross it out in ink and put it in the envelope marked with today's date. At the end of the session that envelope goes to the school secretary, who checks its contents against the grey column. The coordinator takes the sales sheet and the cash box back to the van.

D. Note for helpers handling class orders. A teacher sometimes wants several copies of one book to arrive together. Use a separate order card even when there is enough stock on the tables for part of the order. Record the complete quantity, the school and the teacher's email address. Then read the title back to the teacher, since some of our titles differ by only one word. Place the white copy in the van folder and hand the pink copy to the teacher. The school will receive a single parcel with an invoice inside. Do not ask a teacher to pay for a class order at the payment desk. If the teacher later requests a change, the order number on the pink copy is the quickest way for the office to find the original.

E. Closing routine. Count unopened copies by title while the coordinator is still in the hall. Keep the yellow-dot display copies out of that count. Any unopened copy with a torn wrapper goes on the inspection shelf in the van. List it separately even if the book itself seems fine. Put the school's name on every list. A difference between a count and the sales sheet should be marked with a circle. Please leave both original figures legible so that the coordinator can follow them up. Once the boxes are back in the van, walk the visitor route once more. Small belongings found there should be handed to the school caretaker. Books that the fair owns go back to the van, including books that have slipped underneath the low table.

F. For anyone swapping a shift. You may arrange a swap with another registered helper, but tell the coordinator by email before either of the two shifts starts. Include both dates and both helpers' names in the same message. A reply saying that the list has been changed confirms the swap. Until then, the original helper remains responsible for attending. If you wake up ill on the morning of a shift, call the coordinator's mobile instead of waiting for an email reply. The number is printed on your welcome sheet. The office at the next school on the tour is unable to organise cover for today's event.`,
    questions: [
      {
        prompt: "Complete with NO MORE THAN TWO WORDS from A. On arrival, helpers should go to the ____.",
        answer: "visitors' entrance",
        alternatives: ["visitors entrance"],
        explanation: "A 的签到点是 visitors' entrance，要找活动协调员；学校办公室没有名单。",
      },
      {
        prompt: "Complete with ONE WORD from A. Even if they are returning the next day, helpers must give back their ____.",
        answer: "badge",
        alternatives: ["badges"],
        explanation: "A 中的证件有校名和日期，用完须交回，避免不同场次混淆。",
      },
      {
        prompt: "What is the folding chair near the picture books intended for?",
        choices: [
          "Displaying the next delivery list",
          "Giving a reader a seat beside a child",
          "Storing extra sealed copies",
        ],
        answer: "Giving a reader a seat beside a child",
        explanation: "B 说明椅子留给陪儿童读书的大人。",
      },
      {
        prompt: "The yellow-dot copy should be sold when the last sealed copy of its title has gone.",
        choices: facts,
        answer: "FALSE",
        explanation: "B 要求即便封装本售罄，展示本仍留在桌上，另登记下一批需求。",
      },
      {
        prompt: "Complete with ONE WORD from C. The face value of a school voucher belongs in the ____ column.",
        answer: "grey",
        alternatives: ["gray"],
        explanation: "C 区分了白栏书价和灰栏代金券金额。",
      },
      {
        prompt: "Complete with ONE WORD from C. After cancellation, a voucher goes in a dated ____.",
        answer: "envelope",
        explanation: "C 规定用墨水划销后，将券放入标有当天日期的信封。",
      },
      {
        prompt: "A pupil can use cash to cover the part of a purchase that exceeds a voucher's value.",
        choices: facts,
        answer: "TRUE",
        explanation: "C 中的 pay the remainder in cash 允许现金补差价。",
      },
      {
        prompt: "The book fair charges a delivery fee for every class order.",
        choices: facts,
        answer: "NOT GIVEN",
        explanation: "D 提到合并寄送及随包发票，未说明班级订单是否收取运费。",
      },
      {
        prompt: "Why should a helper read a class order's title aloud to the teacher?",
        choices: [
          "The invoice is printed immediately.",
          "The white copy has no space for a title.",
          "Some titles are easily confused with others.",
        ],
        answer: "Some titles are easily confused with others.",
        explanation: "D 说部分书名仅差一个词，复述书名是为核准所订书目。",
      },
      {
        prompt: "Complete with ONE WORD from D. A teacher wanting to revise an order can find its number on the ____ copy.",
        answer: "pink",
        explanation: "D 说明粉色联交教师保留，后续更改时可凭其编号查询。",
      },
      {
        prompt: "Complete with NO MORE THAN TWO WORDS from E. A book with damaged wrapping belongs on the ____ in the van.",
        answer: "inspection shelf",
        explanation: "E 规定包装破损的未拆封书放入车上的 inspection shelf，另行记录。",
      },
      {
        prompt: "Which action is required when the stock count and the sales sheet disagree?",
        choices: [
          "Erase the smaller of the two figures.",
          "Circle the difference and keep both figures readable.",
          "Ask the school caretaker to sign the sales sheet.",
        ],
        answer: "Circle the difference and keep both figures readable.",
        explanation: "E 规定用圆圈标差异，保留原始数字供协调员追查。",
      },
      {
        prompt: "When is an arranged shift swap confirmed?",
        choices: [
          "When the coordinator replies that the list has changed",
          "As soon as another registered helper volunteers",
          "When either school office receives a copy of the email",
        ],
        answer: "When the coordinator replies that the list has changed",
        explanation: "F 区分双方达成安排与名单正式变更。收到协调员确认回信后才算换班成功。",
      },
    ],
  },
  {
    title: "The newspaper at the end of a telephone line",
    text: `A. Every Friday a thin newspaper used to fall through the doors of Bracken Vale. It carried little national news, but it might tell you that a footpath was closing or that somebody had found a tortoise in a vegetable patch. When one reader, Mabel Fry, found the small print increasingly hard to read, her neighbour began ringing up to read a few items aloud. Other neighbours asked to be included. Soon the neighbour was reading the same paragraph six times over the course of an evening. A group at the village hall wondered whether a recording could do the job, leaving the neighbour free to have an ordinary conversation with Mabel.

B. At first the group made six cassettes and sent them out by hand. They soon discovered that returning a cassette could be harder than receiving one. A reader who depended on somebody else for a lift might have to keep a finished tape for several days. That delayed the next recording. One volunteer had an answering machine that played a recorded message to callers. The group connected the borrowed machine to a separate telephone line in a cupboard at the village hall. A caller could listen to the recorded bulletin at a time of their choosing, and nothing had to be carried back to the hall afterwards. A single light above the cupboard door showed when the line was in use.

C. The change brought a problem that the cassettes had never presented. A person holding a cassette could stop it, make tea and then continue in the same place. On the telephone an interruption meant hanging up. When the listener rang back the recording began again at the beginning. The readers had been opening with a lengthy welcome and then reading items in the order in which they appeared in print. After several callers mentioned hearing only the welcome, the team moved notices with a deadline to the start and reduced the greeting to the name and date of the bulletin. The most urgent news now reached even somebody who had time only for a short call.

D. Choosing what to read turned out to require judgement. The editor of the printed newspaper gave permission for the group to use its stories, on condition that it named the paper in each bulletin. Volunteers initially left out the small advertisements because they thought only news articles mattered. Their listeners disagreed. A notice offering a second-hand child's coat could be useful, but so could the knowledge that a particular family was moving away. The team set aside two minutes for advertisements chosen by a different volunteer each week. It kept a box for written suggestions in the post office, where a family member could leave a note on a listener's behalf.

E. Another lesson concerned numbers. Readers could look back at a printed telephone number, but someone hearing a string of digits had to keep up. Simply speaking more loudly did little to help. The volunteers began to say the number in groups, leave a pause and then repeat the entire number. To check a new recording, a volunteer who had not seen the paper tried writing down the numbers during playback. If the recording team itself did the checking, members who already knew a number sometimes wrote what they expected to hear. The unfamiliar listener occasionally caught a missing digit and saved callers a frustrating conversation with the wrong household.

F. When a bridge closed for repairs, the paper printed a map of a temporary bus stop at the foot of Sower Lane. The volunteer recording the bulletin described it as Mill Turning. People who had lived in the village for years knew exactly where to wait. A recently arrived caller, however, spent ten minutes looking for Mill Turning in a street directory. Mabel suggested giving both names aloud, starting with the wording on the street sign. A familiar description would then help older neighbours, while somebody following the signs could find the stop without asking for directions. The volunteers have used this rule for directions ever since.

G. Today a longer version of the bulletin is also available online. A grant helped the volunteers make that addition but did not require them to close the telephone service. Each format has acquired its own small audience, and some people use both. The online version includes interviews collected over several years, while the telephone recording still begins with dated local notices. When new readers join, they are invited to ring the line from the hall kitchen, where a kettle may be boiling and someone is quite likely to start a conversation. After that experience it is generally easy to persuade them to keep the welcome short.`,
    questions: [
      {
        prompt: "Why did the hall group first consider making a recording?",
        choices: [
          "The newspaper would no longer deliver to Mabel.",
          "A neighbour was repeating the same reading to several people.",
          "The editor wanted someone to collect national stories.",
        ],
        answer: "A neighbour was repeating the same reading to several people.",
        explanation: "A 段说邻居一晚要把同段新闻读六遍，录音能腾出时间与 Mabel 正常交谈。",
      },
      {
        prompt: "What made the cassette arrangement difficult to maintain?",
        choices: [
          "Making each cassette required a new machine.",
          "People were unwilling to lend their newspapers.",
          "Delays returning tapes held up the next edition.",
        ],
        answer: "Delays returning tapes held up the next edition.",
        explanation: "B 段解释听完的磁带常因交通不便迟迟送不回，下一期录制只好推迟。",
      },
      {
        prompt: "Complete with ONE WORD from B. The group kept its borrowed telephone equipment in a ____.",
        answer: "cupboard",
        explanation: "B 段说借来的答录机和单设电话线装在村礼堂的 cupboard 中。",
      },
      {
        prompt: "Complete with ONE WORD from B. A ____ indicated that the telephone line was busy.",
        answer: "light",
        explanation: "B 段末句写到柜门上方的 light 提示线路正在使用。",
      },
      {
        prompt: "Complete with ONE WORD from C. Notices that had a ____ were moved nearer the beginning.",
        answer: "deadline",
        explanation: "C 段把有截止时间的通知提前，让通话较短的听众也能听到。",
      },
      {
        prompt: "What did the newspaper editor ask the volunteers to do?",
        choices: [
          "Send him the list of subscribers.",
          "Mention the paper in every bulletin.",
          "Record the stories in their printed order.",
        ],
        answer: "Mention the paper in every bulletin.",
        explanation: "D 段说授权条件是在每期节目里报出报纸的名字。",
      },
      {
        prompt: "Why does the writer mention a family moving away?",
        choices: [
          "To illustrate how an advert could also convey community news",
          "To identify the people who provided the answering machine",
          "To explain why publication stopped during the flood",
        ],
        answer: "To illustrate how an advert could also convey community news",
        explanation: "D 段说明小广告除了发布交易需求，也能让人了解邻里的近况。",
      },
      {
        prompt: "Complete with NO MORE THAN TWO WORDS from D. People could leave ideas for future bulletins at the ____.",
        answer: "post office",
        explanation: "D 段的建议箱设在 post office，家人也可代听众投递便条。",
      },
      {
        prompt: "Speaking more loudly largely solved the difficulty listeners had with telephone numbers.",
        choices: facts,
        answer: "FALSE",
        explanation: "E 段说单纯提高音量帮助有限，分组报数、停顿并重读才针对问题。",
      },
      {
        prompt: "Knowing a number beforehand could make a checker overlook a recording mistake.",
        choices: facts,
        answer: "TRUE",
        explanation: "E 段解释熟悉号码的人可能记下预期听到的数字，忽视录音实际漏读。",
      },
      {
        prompt: "The replacement bus service operated less frequently than the normal service during the bridge closure.",
        choices: facts,
        answer: "NOT GIVEN",
        explanation: "F 段介绍临时站点的位置及叫法，没有给出维修期间的班次频率。",
      },
      {
        prompt: "The grant obliged the group to replace the telephone line with its online edition.",
        choices: facts,
        answer: "FALSE",
        explanation: "G 段明确说明资助增加网络版本，同时允许电话服务继续。",
      },
      {
        prompt: "Why did Mabel suggest giving two names for the same turning?",
        choices: [
          "One name was reserved for bus drivers.",
          "New arrivals and long-term residents used different clues to find it.",
          "The volunteer was unsure which lane the newspaper meant.",
        ],
        answer: "New arrivals and long-term residents used different clues to find it.",
        explanation: "F 段中老居民熟悉俗称，新住户靠目录与路牌。两种名称兼顾两种找路方式。",
      },
      {
        prompt: "Why are new readers asked to listen from the kitchen?",
        choices: [
          "It is the only place with both versions of the bulletin.",
          "They need to record the noise of a boiling kettle.",
          "Interruptions there help them understand a listener's situation.",
        ],
        answer: "Interruptions there help them understand a listener's situation.",
        explanation: "G 段的水壶声与交谈让新志愿者亲历收听时可能出现的干扰，从而理解简短开场的价值。",
      },
    ],
  },
];
