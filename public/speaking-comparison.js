import { esc, icon } from "./icons.js";

function pair(standard, advanced, upgrades) {
  return { standard, advanced, upgrades: upgrades.map(([phrase, note]) => ({ phrase, note })) };
}

// Both speakers tell the same story. Each teaching note points to words the learner can hear.
export const speakingComparisons = {
  "s-new-team": pair(
    "I joined a team that packed orders for a bookshop. Everyone was friendly, but I got a bit confused on my first morning. I packed some books that were meant to stay in the shop. A colleague explained the labels to me, and after that I checked them more carefully.",
    "On my first shift at the bookshop, I thought I was getting the hang of things. Then a colleague opened a box I'd just packed and said, ‘Hang on, those are for the window.’ I'd taken ‘display’ to mean our stall at the book fair. She walked me round the shop and showed me where each pile went. After that, if a label could mean two things, I'd ask before I taped the box shut.",
    [
      ["getting the hang of things", "先说自己逐渐上手，让接下来的误会更出人意料。"],
      ["those are for the window", "借同事的一句原话，说清这批书原本要摆在哪里。"],
      ["before I taped the box shut", "用封箱前先问这个动作，收住故事里的教训。"],
    ],
  ),
  "s-appointments": pair(
    "I had a meeting with a client on Friday. My train was cancelled, so I called her and asked if we could meet the following week. I gave her two dates to choose from. We agreed on Tuesday morning, which worked for both of us.",
    "I was on the platform when Friday's train disappeared from the board. The client had set aside her lunch break for me, so I rang her straight away. I had my diary open and gave her two mornings I could definitely make. Tuesday suited her because she'd be in town anyway. I think having a couple of dates ready took some of the sting out of that phone call.",
    [
      ["set aside her lunch break", "点出对方为见面空出了哪段时间。"],
      ["two mornings I could definitely make", "用 make 表示能赴约，说清自己给了什么选择。"],
      ["took some of the sting out of", "用 some of 表达有限的缓解，语气更有分寸。"],
    ],
  ),
  "s-directions": pair(
    "I was going to a friend's flat by train. The two lines looked close together on the map, so I thought changing trains would be easy. In fact, I had to walk quite a long way. I missed my train and got to her flat ten minutes late.",
    "On the map the two lines met at a neat little dot, so I'd allowed five minutes to change trains. What that dot didn't tell me was that the other platform was across a main road. By the time I'd found the crossing, I could see my train pulling away. I sent my friend a photo of the platform clock. She knew the station and wrote back, ‘That dot got me too.’",
    [
      ["a neat little dot", "用地图上看得见的一个点解释误判。"],
      ["across a main road", "交代换乘具体难在哪里。"],
      ["By the time I'd found the crossing", "把找到路口和错过列车扣进同一个时间点。"],
    ],
  ),
  "s-customer": pair(
    "I bought a pair of shoes online, but the shop sent me the wrong size. I took a photo of the label and asked for a refund. At first they offered me credit. I explained that my size was sold out, and they gave me my money back.",
    "The box said size six, but I could barely get my toes into the shoes. Sure enough, the label inside said four. I sent the shop a photo with both labels in the frame. They offered me credit, which would've been fine if they'd had a six left. Once I pointed that out, they sent a return label and put the money straight back on my card.",
    [
      ["Sure enough", "自然接出查标签后得到的证实。"],
      ["both labels in the frame", "让听者看见一张照片怎样说明问题。"],
      ["which would've been fine if they'd had a six left", "用假设解释为何这次不能接受购物额度。"],
    ],
  ),
  "s-experience": pair(
    "I wanted to learn how to fix a flat tyre because I cycle to work. A friend showed me how to find a hole in an inner tube. I practised at home, and a few weeks later I managed to fix my bike on the way to work.",
    "My friend taught me to mend a puncture in her kitchen. You pump a little air into the tube, dip it in the water and look for bubbles. The real test came on a wet Tuesday when my back tyre went flat halfway to work. There wasn't a sink handy, obviously. I held the tube up to my cheek and felt a tiny puff of air. That was the first time I'd found the hole on my own.",
    [
      ["mend a puncture", "给补车胎这个动作一个简洁的日常说法。"],
      ["The real test came on a wet Tuesday", "从家里练习自然转到第一次独自处理。"],
      ["a tiny puff of air", "用脸上能感觉到的细节讲清技能迁移。"],
    ],
  ),
  "s-handover": pair(
    "I used to work at a print shop, and one Friday I was making signs for a flower show. A woman from the show had checked the words that morning. She liked the size of the letters, but she still had to choose a colour.\n\nMy shift ended at lunchtime, so I needed to explain the job to the person coming in after me. I wrote a note and left it with the sample. I asked him to cut the boards because we already knew the size. I also asked him to wait for a phone call before printing anything.\n\nHe called me at about three to say the woman had chosen green. When I went in the next morning, the signs were ready, and she came to collect them while I was there. I felt quite pleased because everything had gone to plan. Since then, when I leave a job for somebody else, I write down what they still need to do.",
    "One Friday at the print shop we were doing signs for a flower show. The customer had signed off on the wording. The colour was still up in the air, though. She wanted to hold a sample against the tent before she made up her mind. Fair enough, except that my shift finished at lunch and I wouldn't be there when she rang.\n\nMy first thought was to leave a blue sample on the printer with her number on it. Then I pictured the next guy walking in, seeing the sample and running off twenty blue signs. So I turned it over and wrote, ‘Cut the boards now. Wait for her call before you print.’ I put the note where he'd have to move it to switch the printer on.\n\nWhen I came back the next morning, there was a stack of green signs by the door. He'd even left me a note on top: ‘Good thing you said to wait!’ I still do that when I hand something over. I try to picture what the next person will actually see.",
    [
      ["signed off on the wording", "说明客户已经确认了哪一项。"],
      ["still up in the air, though", "把 though 放在句尾，顺势补出尚未定下的事。"],
      ["a stack of green signs", "成品的颜色让听者自己明白交接为何有用。"],
    ],
  ),
  "s-housing": pair(
    "I looked at two flats before starting a new job. I liked the cheaper one, but it was further from work. I often finished after the last bus, so I would have needed a taxi. I chose the flat within walking distance instead.",
    "I was pretty much sold on the cheaper flat until I checked the bus timetable. Twice a week I'd be locking up the shop at ten, and the last bus went at quarter to. Two taxi rides would've eaten up most of what I'd saved that week. So I took the little place round the corner. Being able to walk home after a late shift swung it for me.",
    [
      ["pretty much sold on", "讲原先的倾向，给随后改变主意留出空间。"],
      ["locking up the shop at ten", "用下班锁门和末班车的具体时间说明冲突。"],
      ["swung it for me", "用简短的口语表达点明决定性因素。"],
    ],
  ),
  "s-clarify": pair(
    "At an information desk, we were asked to count our visitors. I counted each person, but my colleague counted each question. Our totals were quite different. We checked with our manager and started using separate columns for people and questions.",
    "Our manager asked us to keep count at the information desk. I made a mark for every person who came up. My colleague made one every time somebody asked a question. It only clicked when a man asked about parking, lunch and the toilets in the same breath. I had one mark on my sheet and she had three. We showed both sheets to the manager and came away with two column headings.",
    [
      ["It only clicked when", "说出在哪个瞬间才弄明白误会。"],
      ["in the same breath", "让连续发问的场景听起来像现场发生的一样。"],
      ["one mark on my sheet and she had three", "同一个人留下不同笔数，清楚展示两种理解。"],
    ],
  ),
  "s-locker": pair(
    "My neighbour hadn't used a parcel locker before. I helped him find the collection code on his phone and showed him where to enter it. The code was only valid until six. He collected his parcel before work and did it by himself the next time.",
    "My neighbour handed me his phone at the parcel locker. I gave it back and asked him to talk me through what he could see. He found the code straight away. The bit he'd missed was the tiny line underneath it: ‘Collect by six today.’ He'd been planning to come back after work, so we opened the locker there and then. Next time, he picked up his parcel without even knocking on my door.",
    [
      ["talk me through what he could see", "让对方边看边说，体现你实际用了什么教法。"],
      ["The bit he'd missed", "把注意力转到最容易漏看的信息。"],
      ["there and then", "用一个自然的时间短语说明当场取件。"],
    ],
  ),
  "s-complaint": pair(
    "I booked a coach home, but it was cancelled at short notice and I had to take a train. The company refunded the ticket. I also asked them to pay the difference in price. A woman in customer service looked at my receipt and agreed.",
    "The coach company gave me my fare back before I even asked. The thing was, the only train left that night cost twice as much. When I rang, I was all set to explain the whole story again. The woman on the phone already had my booking in front of her. She asked for a photo of the train ticket and covered the difference. That saved me a second phone call as well as the money.",
    [
      ["The thing was", "承接退款的好消息，引出仍未解决的困难。"],
      ["all set to explain the whole story again", "交代打电话前你原本预期会遇到什么。"],
      ["covered the difference", "准确说出客服补的是差价。"],
    ],
  ),
  "s-figures": pair(
    "I helped at a bike workshop. We had more phone calls in June, so I thought we had repaired more bikes. Then I checked the collection book. Fewer people had actually collected a bike, and some had called more than once about the same repair.",
    "Our phone hardly stopped ringing in June. I took that as a sign we were getting through more repairs. Then I opened the collection book. We'd handed back twelve bikes, down from eighteen in May. Some of those calls were people chasing the same missing part. Looking back, the phone told me how busy the desk felt. I needed the book to see what had actually left the workshop.",
    [
      ["getting through more repairs", "用动词搭配表达做完更多维修。"],
      ["people chasing the same missing part", "用重复来电的原因解释数字为什么会让人误判。"],
      ["Looking back", "在给出数据后，自然转入回顾。"],
    ],
  ),
  "s-error": pair(
    "Our team shortened a form that cleaners used to report broken equipment. Fewer faults were reported the next week, so we thought things had improved. Then we found out that fewer rooms had been checked. We started counting the checks as well as the faults.",
    "We'd made the cleaners' fault form much shorter, and the next week the number of reports dropped by half. At first we gave ourselves a bit of a pat on the back. Then one cleaner mentioned that a whole floor had been closed for painting. Of course there were fewer reports. There were fewer rooms to check. These days we put the number of rooms checked right beside the fault total.",
    [
      ["dropped by half", "直接交代报告减少的幅度。"],
      ["a bit of a pat on the back", "带一点自嘲地讲当时的反应。"],
      ["a whole floor had been closed for painting", "引入可以具体解释变化的另一种原因。"],
    ],
  ),
  "s-position": pair(
    "At work we discussed recording our training sessions. I thought that everyone should attend in person. A colleague on night shifts said she missed most of the sessions. The recordings would help her, so I changed my mind, although I still wanted people to practise together.",
    "I used to say, ‘If the training matters, go in person.’ Then a woman on our night shift asked me which bit of her shift she was supposed to miss. That stopped me in my tracks. A recording would let her watch the demonstration over breakfast. Mind you, she'd still need someone beside her the first time she used the machine. I ended up arguing for both, which surprised me more than anyone.",
    [
      ["which bit of her shift she was supposed to miss", "让同事的实际处境回应原先的主张。"],
      ["stopped me in my tracks", "表现当时愣住、开始重新考虑的反应。"],
      ["Mind you", "保留对亲自练习的看法，让转变更有层次。"],
    ],
  ),
  "s-price": pair(
    "I helped order chairs for a club. One supplier offered a lower price, but we'd have to take all the chairs at once and pay for storage. The other supplier could deliver them when we needed them. We chose the second offer because it cost less overall.",
    "I was buying chairs for our new club room. One quote looked like a bargain until I noticed the delivery date. We'd have forty chairs on the pavement and no keys to the room for another fortnight. By the time we'd paid for a van and somewhere to keep them, the saving was gone. I rang the other supplier. He could hang on to the chairs until moving day, so he got the order.",
    [
      ["looked like a bargain", "用 looked like 暂时保留对低价的判断。"],
      ["forty chairs on the pavement", "把提前到货这笔隐性成本讲成画面。"],
      ["hang on to the chairs", "用日常搭配说明第二家能暂时代为保管。"],
    ],
  ),
  "s-survey": pair(
    "Our council asked cyclists at the station what they wanted to improve. Most asked for more bike racks. My sister used to cycle there but had stopped because of a busy road. I realised that people like her hadn't been asked, so we held another meeting.",
    "We stood by the station racks asking cyclists what would get more people riding. Better racks came up time and again. Over tea my sister said, ‘Well, you wouldn't have caught me there.’ She'd given up cycling after a close call at the roundabout. It hadn't crossed my mind that everyone we'd spoken to had already made it past that junction. We took the next batch of questionnaires to the bus stop.",
    [
      ["came up time and again", "说清一个回答怎样反复出现。"],
      ["after a close call at the roundabout", "用险些出事的具体地点解释放弃骑车。"],
      ["It hadn't crossed my mind", "在姐姐的原话后接入自己的反思。"],
    ],
  ),
  "s-priority": pair(
    "At our community centre, a sign was broken and a handrail was loose. Several people wanted us to fix the sign first because they couldn't find the entrance. I thought the rail was more urgent. We closed the steps and put up a temporary sign.",
    "On Saturday morning our sign had blown down and the handrail by the back steps was wobbling. We had a queue of people asking for directions. Nobody had mentioned the rail, but one good tug and it could come away in your hand. I roped off the steps first. Then I stood out front pointing people towards the door until someone found a marker and a sheet of card.",
    [
      ["a queue of people asking for directions", "让听者理解为什么指路这件事催得急。"],
      ["one good tug", "用一次有力拉扯，说明栏杆有多危险。"],
      ["roped off the steps", "给出处理最高风险的具体动作。"],
    ],
  ),
  "s-feedback": pair(
    "A colleague asked me to test her booking guide. At first I just said it was confusing. That wasn't much help, so I showed her where I had clicked the wrong button. She moved one of the instructions, and I was able to finish the booking.",
    "I'd written ‘a bit confusing’ in the margin of my colleague's booking guide. She looked at the page and said, ‘Which bit?’ I sat down with her and tried it again. My finger went straight to ‘Save’ when I still hadn't picked a date. ‘That's where you lose me,’ I said. She moved the date instruction up a line and asked me to have another go. That time I got a booking number.",
    [
      ["in the margin", "说明起初的笼统意见是怎么给出去的。"],
      ["That's where you lose me", "用当面会说的话，准确指出卡住的位置。"],
      ["have another go", "自然接出修改后再试一次的动作。"],
    ],
  ),
  "s-environment": pair(
    "Our café started lending reusable cups. Customers paid a small deposit and got it back when they returned the cup. More cups came back in the second month, so we thought the scheme was improving. Then we realised we'd also lent out a lot more cups.",
    "At the café we tried lending out cups for a pound each, which you got back when you brought the cup in. After a month we had this lovely pile of clean cups by the till. It looked like the scheme was catching on. What I hadn't counted were the cups still sitting on people's desks. Now we look at how many come back out of every hundred we lend. The pile on its own was a bit misleading.",
    [
      ["by the till", "用柜台旁的一摞杯子还原自己的第一印象。"],
      ["the scheme was catching on", "用 catching on 表达做法逐渐流行起来。"],
      ["out of every hundred we lend", "用口头容易听懂的比例说明后来怎样判断效果。"],
    ],
  ),
  "s-transfer": pair(
    "I learned to use the booking screen at work by copying my trainer. I could do it quickly until the screen changed. Then I couldn't find the button to move a booking. A colleague explained how the system worked, and I found the new button myself.",
    "I could move a booking on our old screen almost with my eyes shut. Then the buttons changed places, and there I was with a customer waiting and my finger hovering over a blank corner. My colleague asked, ‘What are you trying to change, the person or the date?’ Once she put it like that, I knew which menu to open. If I were training someone now, I'd start with that question.",
    [
      ["almost with my eyes shut", "用口语化的夸张表现原先有多熟练。"],
      ["my finger hovering over a blank corner", "用手指停在哪里展示失去熟悉界面后的窘境。"],
      ["If I were training someone now", "顺着这次教训，自然设想自己会怎么教别人。"],
    ],
  ),
  "s-pressure": pair(
    "I was organising a children's class. There was a leak in the hall, and nobody knew when it would reopen. I moved the class to the library and sent a message to the parents. The hall reopened later that morning, but by then everybody knew where to go.",
    "Twenty minutes before our Saturday class, the caretaker rang. Water was dripping through the hall ceiling, and he couldn't give me a time for the inspection. I could picture parents turning up with children and nowhere dry to wait. So I booked the library room and sent one message with the new address. As it turned out, the hall was open by eleven. I'd probably make the same call again, given what we knew at ten.",
    [
      ["couldn't give me a time", "点明决策时缺失的是哪条信息。"],
      ["As it turned out", "用自然衔接词引入事后得知的结果。"],
      ["given what we knew at ten", "把事后判断限定在当时掌握的信息内。"],
    ],
  ),
  "s-sources": pair(
    "I was taking my grandmother to a concert. The website and our paper map showed different entrances. I rang the hall to check which one was open. We used the new entrance, but we kept the paper map because it showed us how to avoid the steps.",
    "I had the concert hall's website open on my phone and an old map spread out on the table. According to the site, we needed the east gate. On the map that gate led straight to a flight of steps, which my gran couldn't manage. I rang the box office. It turned out there was a ramp round the side. I drew it in on the paper map, and that's the map we took with us.",
    [
      ["spread out on the table", "用空间细节把两份信息放进同一场景。"],
      ["a flight of steps", "用自然搭配说清通行具体难在哪里。"],
      ["It turned out", "接出打电话核实后的新发现。"],
    ],
  ),
  "s-evidence": pair(
    "Our town started a shuttle bus, and a poster said it had taken thirty cars off the road. That sounded good, but the number came from a survey of passengers. Some might have shared a car. I thought the service was useful, although the poster was too confident.",
    "There was a poster on our new shuttle saying it had taken thirty cars off the road. I was quite impressed until I read the small print. Thirty passengers had ticked a box saying they'd otherwise have gone by car. My parents both ticked it, and they share one little blue car. That made me pause. The bus probably did cut traffic, but I'd be careful about putting an exact figure on it.",
    [
      ["read the small print", "用自然搭配引出数字的来源。"],
      ["they share one little blue car", "用家里的一辆车说明两份问卷未必代表两辆车。"],
      ["I'd be careful about putting an exact figure on it", "承认可能有效，同时为具体数字留余地。"],
    ],
  ),
  "s-interview": pair(
    "In a job interview I was asked how quickly I could make a leaflet. I said two days. Then the interviewer asked who would check it before printing. I hadn't allowed time for that, so I changed my answer and explained when the first draft would be ready.",
    "At an interview for a print shop, I said I could turn a leaflet round in two days. The interviewer slid a sample across the table and asked, ‘Whose signature goes in that box?’ I'd been counting my own time and nobody else's. I could still get a proof to the customer by Tuesday. The print run, though, would have to wait until they'd signed it. I felt much happier giving a firm date for the bit I could control.",
    [
      ["turn a leaflet round", "用工作场景里的口语说法谈交付。"],
      ["Whose signature goes in that box?", "用追问原话呈现自己忽略的环节。"],
      ["The print run, though", "句中插入 though，把初稿和正式印刷分开说。"],
    ],
  ),
  "s-recommend": pair(
    "Our library asked whether it should open earlier every day. A few commuters said they would use it, but we didn't know how many would actually come. I suggested opening early on two mornings a week for a month and counting the visitors before deciding.",
    "People kept asking the library to open before work. I could see the appeal, but we'd heard mostly from the same three commuters. I suggested giving Tuesday and Thursday mornings a go for a month. The librarian already had a little counter by the door, so keeping track wouldn't create much extra work. If people were still coming in on a wet Thursday at half past seven, we'd have something to go on.",
    [
      ["I could see the appeal", "先认可建议为什么吸引人，再说依据的局限。"],
      ["giving Tuesday and Thursday mornings a go", "把试行方案说成具体可执行的两天。"],
      ["something to go on", "用常见口语说明试行结果能成为判断依据。"],
    ],
  ),
  "s-review": pair(
    "I wrote directions for people visiting our office. A colleague followed them and got lost near the lifts. I added a detail about which lift to take. The next visitor found us easily, so now I try to test directions with someone who doesn't know the building.",
    "I wrote the directions for visitors to our office. They made perfect sense to me until I watched a colleague walk straight past the little lift behind reception. I'd written ‘take the lift’, as if there were only one. I changed it to ‘use the lift with the green doors’ and handed the new sheet to our next visitor. When she turned up at my desk without ringing from downstairs, I knew that line had earned its place.",
    [
      ["walk straight past", "用走过头的动作找出说明中的问题。"],
      ["as if there were only one", "顺势指出原句暗含的错误假设。"],
      ["that line had earned its place", "用访客的反馈说明新句子为何值得保留。"],
    ],
  ),
  "s-decision": pair(
    "Our repair club often had a long queue. Some volunteers wanted to add another repair table. We decided to put someone at the door first to check what people had brought. People with things we couldn't repair got advice without having to wait so long.",
    "At our repair club the queue used to snake right round the room. We talked about squeezing in another table, but that meant finding another volunteer who could fix things. One Saturday I stood by the door and asked people what they'd brought. A woman with a cracked phone screen was delighted to get the address of a phone shop before she'd spent an hour in the queue. We've had someone on the door ever since.",
    [
      ["snake right round the room", "用动作动词让听者看见队伍的长度。"],
      ["squeezing in another table", "一个动词就带出加桌子时的空间限制。"],
      ["before she'd spent an hour in the queue", "让一个来访者省下的时间说明新办法的效果。"],
    ],
  ),
  "s-patient-teacher": pair(
    "My aunt taught me to use a sewing machine. I wanted to shorten some trousers, but the material kept moving and the stitching wasn't straight. She helped me practise on an old shirt first. I still use the method she showed me whenever I fix my own clothes.",
    "My aunt taught me to sew using scraps from a shirt she'd cut up for cleaning cloths. That took the pressure off straight away. When my seam wandered all over the place, she drew a pencil line on the cloth and asked me to watch that instead of the needle. My next line was almost straight. I still hear her saying ‘eyes on the line’ whenever I turn up a pair of trousers.",
    [
      ["took the pressure off", "说明为什么从旧布开始让人放松。"],
      ["my seam wandered all over the place", "形象地说出缝线歪到了什么程度。"],
      ["eyes on the line", "用记到今天的一句原话回应这堂课的影响。"],
    ],
  ),
  "s-good-neighbour": pair(
    "I met my neighbour when the lift in our building stopped working. He offered to bring my shopping upstairs because I'd hurt my knee. I invited him in for tea to thank him. My knee is better now, and we still see each other every week.",
    "We'd lived on the same landing for a year and barely got beyond saying hello. Then the lift broke just as I was getting over a knee injury. My neighbour spotted me on the stairs with a bag in each hand and carried both bags up. I put the kettle on, and somehow a quick thank-you turned into a two-hour chat about gardening. These days he comes round on Thursdays, usually with something he's grown.",
    [
      ["barely got beyond saying hello", "交代帮助发生之前两人有多陌生。"],
      ["with a bag in each hand", "补一个看得见的细节，让帮助显得顺理成章。"],
      ["a quick thank-you turned into a two-hour chat", "用时间长短写出关系发生变化的那一刻。"],
    ],
  ),
  "s-quiet-place": pair(
    "There's a bench behind a greenhouse near my office. I found it one day when the park was busy. I go there with my lunch if the weather is good. It's fairly quiet, and I like having a few minutes to myself before I go back to work.",
    "My lunch spot is a bench tucked away behind the old greenhouse. I found it by accident when all the seats by the fountain were taken. You can still hear the buses pulling away, only the brick wall takes the edge off the noise. On a warm day I sit there with my sandwich and watch the gardener tie up the tomatoes. Ten minutes of that and I feel ready to face my inbox again.",
    [
      ["tucked away", "用短语表现长椅的位置有点隐蔽。"],
      ["takes the edge off the noise", "说出声音减弱的程度，让安静更可信。"],
      ["watch the gardener tie up the tomatoes", "用午休时看到的小动作补足现场感。"],
    ],
  ),
  "s-street-stalls": pair(
    "I went to a street market near the river with my cousin. A woman at a fruit stall let us try two kinds of pear. I liked the smaller kind, but she'd nearly sold out. I'd like to go back a little earlier in the season and buy a whole bag.",
    "My cousin took me to a market down by the river. We were just having a browse when a woman cut open a pear and passed us a slice on the flat of her knife. It was crisp and a little sharp, nothing like the soft ones I buy at home. I went back after lunch for a bag and she'd sold the lot. Next time the pears are coming home with me on the first trip.",
    [
      ["just having a browse", "让听者知道起初只是随便逛逛。"],
      ["crisp and a little sharp", "分别讲口感和味道，比笼统说好吃更准确。"],
      ["she'd sold the lot", "用一句自然的口语解释为什么想再去。"],
    ],
  ),
  "s-handmade-gift": pair(
    "I made a cloth case for my sister's paintbrushes because she often takes them on trips. It took me a while to sew the pockets in the right sizes. She used it the following weekend and sent me a photo. I was pleased to see that all the brushes fitted.",
    "My sister used to carry her brushes in a biscuit tin. You could hear them rattling about from halfway down the street. I made her a canvas roll with a pocket for each brush. Getting the pockets just wide enough was the fiddly bit. I kept borrowing brushes from her desk and sneaking them back. The week after her birthday she sent me a photo from the beach. The roll was already covered in blue paint, which made my day.",
    [
      ["rattling about", "用听得到的声音说明原先的收纳问题。"],
      ["the fiddly bit", "用口语讲最费手工、最需要耐心的部分。"],
      ["already covered in blue paint", "用真实使用留下的痕迹表达收礼人的反应。"],
    ],
  ),
  "s-helpful-app": pair(
    "I use a bus app when I go to concerts. I used to keep checking a photo of the timetable. A friend showed me how to put the last bus on my phone screen. Now I can see when I need to leave without opening the app.",
    "I used to spend the last song of a gig squinting at a photo of the bus timetable. A friend showed me how to pin the last bus home to my phone screen. Now one glance tells me whether I can stay for the encore. I still take a paper timetable when I go walking out of town, though. A very clever app isn't much use when my phone's run out of charge.",
    [
      ["squinting at a photo", "用动作写出以前查时刻表有多不方便。"],
      ["stay for the encore", "把节省时间落到能不能再听一首歌这个决定上。"],
      ["when my phone's run out of charge", "给纸质时刻表保留一个可信的使用场景。"],
    ],
  ),
  "s-first-performance": pair(
    "I sang at a school concert for the first time. I was very nervous, and the beginning was a bit quiet. Then I saw my brother in the audience and felt better. I sang the rest of the song more confidently and was glad I'd agreed to take part.",
    "I was supposed to open our school concert with a song I knew backwards. At home I could sing it over the sound of the kettle. On stage my first line came out as a whisper. Then I spotted my brother in the second row, mouthing every word along with me. By the chorus I could hear my voice bouncing off the back wall. That's the bit I remember, even more than the applause.",
    [
      ["a song I knew backwards", "说明准备得很熟练，让上台后的表现更有反差。"],
      ["mouthing every word", "具体说出台下的人怎样帮你找回节奏。"],
      ["bouncing off the back wall", "用听见的变化表现信心恢复。"],
    ],
  ),
  "s-changed-plans": pair(
    "A friend and I planned to take a ferry to an island. The wind was too strong, so the ferry didn't run. We walked along the harbour and visited a boat shed instead. A man showed us how he worked, and we enjoyed the day after all.",
    "We'd packed a picnic for a day on the island, but at the harbour the ferry was still tied up. Too windy, the skipper said. We ate our sandwiches on the steps and followed the sound of hammering to a shed. A man inside was bending a strip of wood round the side of a boat. He let us hold it while he fixed it in place. Funnily enough, that's the day out my friend still talks about.",
    [
      ["the ferry was still tied up", "先描述到港看到的情况，再交代原因。"],
      ["followed the sound of hammering", "用锤击声把两段行程自然连起来。"],
      ["Funnily enough", "自然转入回顾，带出临时行程留下的印象。"],
    ],
  ),
  "s-study-partner": pair(
    "A classmate and I practised describing graphs. We took turns speaking and listening. She noticed that I had read a percentage as a number of people. I started checking the labels more carefully, and I made fewer mistakes in the next lesson.",
    "We were taking turns describing a graph when my partner stopped me. ‘Thirty people?’ she said. ‘Thirty out of how many?’ I'd seen the number thirty and completely missed the little percentage sign next to it. She made me explain the blue line again with the graph face down. That did the trick. Now I say what the numbers measure before I even think about whether the line goes up or down.",
    [
      ["Thirty out of how many?", "用搭档的一句追问揭示误解。"],
      ["with the graph face down", "通过一个可以复现的动作说明练习方法。"],
      ["That did the trick", "用短句承接练习，顺势讲后来的改变。"],
    ],
  ),
  "s-wildlife-project": pair(
    "Our school left some grass beside the playground uncut. Flowers started to grow there, and the children saw bees on them in summer. They like watching for different insects. I think a small sign would help people understand why the grass is long.",
    "There's a strip of grass by our school gate that the caretaker used to mow every Friday. This spring he left it to grow, and by June it was dotted with little purple flowers. On the way in, my son would crouch down and count the bees on one patch. I couldn't tell you whether there are more bees across the whole town. I can tell you they find plenty to eat by our gate.",
    [
      ["dotted with little purple flowers", "用花的分布和颜色呈现变化。"],
      ["crouch down and count the bees", "从孩子每天会做的事讲亲眼观察到的结果。"],
      ["I couldn't tell you whether", "自然限定自己的判断范围，避免把一个地点推及全城。"],
    ],
  ),
};

export function highlightSpeakingUpgrades(text, upgrades) {
  const ranges = upgrades.map(({ phrase }) => ({
    start: text.indexOf(phrase),
    length: phrase.length,
  })).filter(({ start, length }) => start >= 0 && length > 0)
    .sort((a, b) => a.start - b.start);
  let html = "";
  let cursor = 0;
  for (const { start, length } of ranges) {
    if (start < cursor) continue;
    html += esc(text.slice(cursor, start)) + "<mark>" + esc(text.slice(start, start + length)) + "</mark>";
    cursor = start + length;
  }
  return html + esc(text.slice(cursor));
}

export function renderSpeakingComparison(item) {
  if (!Object.hasOwn(speakingComparisons, item.id)) return "";
  const { standard, advanced, upgrades } = speakingComparisons[item.id];
  const kind = item.id === "s-handover" ? "完整回答" : "回答片段";
  return `<section class="ol-panel sp-compare" data-sp-topic="${esc(item.id)}" data-sp-active="75" aria-labelledby="sp-compare-title">
    <div class="sp-compare-head">
      <div><p class="ol-label">Part 2 · ${kind}</p><h2 id="sp-compare-title">同题示范对照</h2></div>
      <div class="sp-compare-audio">
        <select aria-label="示范朗读语速" data-sp-rate><option value="0.9" selected>0.9×</option><option value="1">1.0×</option></select>
        <button type="button" data-sp-shadow aria-pressed="false">${icon("play", 16)}<span>示范朗读</span></button>
      </div>
    </div>
    <p class="sp-compare-cue" lang="en">${esc(item.cue)}</p>
    <p data-sp-shadow-status role="status" aria-live="polite"></p>
    <div class="sp-compare-tabs" role="tablist" aria-label="选择示范版本">
      <button type="button" role="tab" id="sp-tab-65" aria-controls="sp-band-65" aria-selected="false" tabindex="-1" data-sp-tab="65">6.5 稳健版</button>
      <button type="button" role="tab" id="sp-tab-75" aria-controls="sp-band-75" aria-selected="true" data-sp-tab="75">7.5+ 高分版</button>
    </div>
    <div class="sp-compare-grid">
      <article class="sp-compare-card" id="sp-band-65" data-sp-band="65">
        <h3><span lang="en">Band 6.5</span> 稳健版</h3>
        ${standard.split("\n\n").map(p => `<p lang="en">${esc(p)}</p>`).join("\n\n")}
      </article>
      <article class="sp-compare-card" id="sp-band-75" data-sp-band="75">
        <h3><span lang="en">Band 7.5+</span> 高分版</h3>
        ${advanced.split("\n\n").map(p => `<p lang="en">${highlightSpeakingUpgrades(p, upgrades)}</p>`).join("\n\n")}
      </article>
    </div>
    <div class="sp-compare-key"><h3>提分关键点</h3><ul>${upgrades.map(({ phrase, note }) =>
      `<li><strong lang="en">${esc(phrase)}</strong><span>${esc(note)}</span></li>`).join("")}</ul></div>
  </section>`;
}

export function mountSpeakingComparison(container, { canSpeak = () => true, beforeSpeak = () => {} } = {}) {
  const panel = container.matches(".sp-compare") ? container : container.querySelector(".sp-compare");
  if (!panel) return () => {};
  const tabs = [...panel.querySelectorAll("[data-sp-tab]")];
  const cards = [...panel.querySelectorAll("[data-sp-band]")];
  const play = panel.querySelector("[data-sp-shadow]");
  const rate = panel.querySelector("[data-sp-rate]");
  const status = panel.querySelector("[data-sp-shadow-status]");
  const narrow = window.matchMedia("(max-width: 760px)");
  const synth = window.speechSynthesis;
  const Utterance = window.SpeechSynthesisUtterance;
  let utterance = null;
  let sentence = 0;
  // Short utterances preserve natural sentence breaks and avoid long-text limits in some voices.
  const sentences = speakingComparisons[panel.dataset.spTopic].advanced.match(/[^.!?]+(?:[.!?]+[’”"']*|$)/g);

  function syncTabs() {
    const selected = panel.dataset.spActive;
    for (const tab of tabs) {
      const active = tab.dataset.spTab === selected;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    for (const card of cards) {
      card.hidden = narrow.matches && card.dataset.spBand !== selected;
      if (narrow.matches) {
        card.setAttribute("role", "tabpanel");
        card.setAttribute("aria-labelledby", "sp-tab-" + card.dataset.spBand);
        card.tabIndex = 0;
      } else {
        card.removeAttribute("role");
        card.removeAttribute("aria-labelledby");
        card.removeAttribute("tabindex");
      }
    }
  }

  function showPlayback(active) {
    play.setAttribute("aria-pressed", String(active));
    play.innerHTML = (active ? '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><rect x="3" y="3" width="10" height="10" rx="1.5" fill="currentColor"/></svg>' : icon("play", 16)) +
      (active ? "<span>停止朗读</span>" : "<span>示范朗读</span>");
  }

  function stop() {
    if (!utterance) return;
    utterance.onend = utterance.onerror = null;
    utterance = null;
    synth.cancel();
    showPlayback(false);
  }

  function readSentence() {
    try {
      const current = new Utterance(sentences[sentence].trim());
      utterance = current;
      current.lang = "en-GB";
      current.rate = Number(rate.value);
      const voice = synth.getVoices?.().find(v => /^en[-_]GB(?:$|[-_])/i.test(v.lang));
      if (voice) current.voice = voice;
      current.onend = () => {
        if (utterance !== current) return;
        utterance = null;
        if (++sentence < sentences.length) readSentence();
        else showPlayback(false);
      };
      current.onerror = (event) => {
        if (utterance !== current) return;
        utterance = null;
        showPlayback(false);
        if (!["canceled", "interrupted"].includes(event.error)) status.textContent = "暂时无法朗读，请检查设备的英语语音设置。";
      };
      synth.speak(current);
    } catch {
      utterance = null;
      showPlayback(false);
      status.textContent = "暂时无法朗读，请检查设备的英语语音设置。";
    }
  }

  function toggleSpeech() {
    if (utterance) {
      stop();
      return;
    }
    if (!canSpeak()) {
      status.textContent = "录音结束后即可跟读示范。";
      return;
    }
    beforeSpeak();
    status.textContent = "";
    panel.dataset.spActive = "75";
    syncTabs();
    sentence = 0;
    showPlayback(true);
    readSentence();
  }

  function selectTab(event) {
    const tab = event.currentTarget;
    const other = tabs.find(t => t !== tab);
    let target = tab;
    if (event.type === "keydown") {
      if (["ArrowLeft", "ArrowRight"].includes(event.key)) target = other;
      else if (event.key === "Home") target = tabs[0];
      else if (event.key === "End") target = tabs[1];
      else return;
      event.preventDefault();
      target.focus();
    }
    panel.dataset.spActive = target.dataset.spTab;
    if (target.dataset.spTab === "65") stop();
    syncTabs();
  }

  function updateRate() {
    if (!utterance) return;
    stop();
    showPlayback(true);
    readSentence();
  }

  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  for (const tab of tabs) {
    tab.addEventListener("keydown", selectTab, options);
    tab.addEventListener("click", selectTab, options);
  }
  if (synth && Utterance) {
    play.addEventListener("click", toggleSpeech, options);
    rate.addEventListener("change", updateRate, options);
  } else {
    play.disabled = rate.disabled = true;
    status.textContent = "当前浏览器未提供语音朗读。";
  }
  narrow.addEventListener("change", syncTabs, options);
  syncTabs();
  const dispose = () => {
    listeners.abort();
    stop();
  };
  dispose.stop = stop;
  return dispose;
}
