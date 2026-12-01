# 拾阶英语 · IELTS Studio

面向四级起步至雅思 7 分目标的个人英语训练室。可选择 120 天「四级→雅思」路径，也可沿用每周 6 个学习日的 26 周课程。已作答题目、草稿和录音随账号同步。

## 使用

1. 用受邀的 ChatGPT 账号打开已发布的 Sites 网址。进入「雅思备考工作台」，点「开始限时阅读」即可从整篇诊断的第一题开始。
2. 「学习下一天」和「全部课程」可以提前学。中途退出后，通过「继续上次的练习」或「未完成的练习」返回。
3. 在「学习设置」选择 A/G 方向、总分与单项目标。基础课程和配套合成音频随站发布。三轮独立的原创模拟在「模拟考试」。
4. AI 按账号选配。日常练习推荐豆包 Seed 2.1 Lite 或 GPT-6 Luna，深度作文反馈可选择豆包 Seed 2.1 Pro 或 GPT-6.2 Sol。从「学习设置」选对应服务商，填入本人的密钥。OpenAI 设置入口是 `#/settings/openai`。可分别点击「测试日常模型」与「测试深度模型」，查看对同一英文示例的实际纠错。本机预览和云端按各自账号独立保存密钥。费用归该账号配置的 API 服务商。
5. 「学习报告」分别统计活动日期、已记录的练习时长和基础补练完成数。当天只做了未计时的练习，会显示「未计时」。四科专项和分科模考分别汇总，读听、搭配和听写的历史记录可打开对应的作答轮次。复习本按实际作答日期安排重练。

右上角的账号按钮可在 ChatGPT 主账号和本机已登录的最多 8 个站内账号之间直接切换。原有学习记录归主账号。换设备或换用另一个受邀 ChatGPT 账号时，用相同的站内用户名和密码登录即可继续该独立账号的进度。在「学习设置 → 账号与切换」中可修改昵称、密码或移除本机登录。

每日建议默认 30 分钟，可从工作台直接调整或在设置中输入 5–180 分钟。每日复习提取少量到期词和错题，首次使用从情境词开始。时长用于安排当日练习与复习，完整专项或模考仍可随时进入。

### 四级→雅思 120 天通关

在 `#/plan` 选择「120 天 · 四级→雅思通关」，保存后回到首页即可开始。指定考试日期后，路线图按考试日倒排。留空则从计划开始日推进。

| 天数 | 阶段 | 每日任务 |
| --- | --- | --- |
| 1–30 | 四级夯基 | 第一天学五大基本句型，听写校园词汇。随后轮换 12 个四级语法单元与 12 本主题词书，并用 L0 汉译英练习造句。 |
| 31–60 | 6.0 稳固 | 拆解四级衔接长句，完成三题微测、段落精读与日常听写。 |
| 61–95 | 6.5–7.0 突破 | 在同替定位后做限时听读，轮换大作文二稿、口语重录。 |
| 96–120 | 冲刺模考 | 分三轮做听说读写模考，回看证据，订正错题。 |

## 定时学习日报

打开 `#/settings/notifications`，勾选想收到的内容，再点「预览今日日报邮件」。预览直接使用当前账号的学习清单、到期词、错题和近七天进度，无需填写投递密钥。保存通道后可点「立即发送测试邮件」，在最近推送记录中查看服务商是否接受了请求。

- **邮箱**。填写个人 Resend API Key 和收件地址。默认发件人 `onboarding@resend.dev` 可用于给 Resend 账号本人的邮箱试发。给其他地址发送时请填写已验证域名上的发件地址。[Resend 发件域名说明](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)
- **Webhook**。填写 HTTPS 公网机器人地址。学习室按机器人通道发送纯文本，通用 Webhook 收到主题和所选板块的正文。发往群机器人的日报会对该群成员可见。
- **本机定时**。启动 `npm run dev` 后，预览进程每分钟检查一次。电脑和服务须在设定日运行。设置环境变量 `YASI_NOTIFICATION_SCHEDULER=0` 可关闭本机检查，测试环境自动关闭。
- **云端定时**。自管 Workers 可在该 Worker 上添加 Cron Trigger `* * * * *`。所有账号共享这一触发器，服务端按各自时区和星期决定是否投递。定时邮件中的学习室地址来自保存配置时访问的站点，可用 Worker 环境变量 `NOTIFICATION_SITE_URL` 显式指定。[Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
- **外部定时**。设置页可生成专属 Token 并复制 GitHub Actions 或 Windows 计划任务模板。定时器向 `POST /api/notifications/dispatch` 发送 Bearer Token，本机地址可由同一电脑的计划任务访问。私有 Sites 若启用了网关访问控制，外部任务还需用 `OAI-Sites-Authorization` 请求头提供站点服务访问凭据。轮换专属 Token 后请同步替换任务里的旧值。

同一账号在所选本地日期到点后可补发当天日报。常规触发会检查当日投递记录。若通道已经收到请求，但连接中断或只接受了部分消息，记录会显示「待核实」，当日暂停自动重发。请先核对收件记录，有需要时再通过外部任务传入 `{"force":true}` 补发。设置页的测试邮件独立记账。通道密钥复用 `AI_VAULT_KEY` 加密，专属 Token 只保存 SHA-256 哈希。

## 专项与资料精练

- 工作台、全部课程和学习报告共享「站内训练资源总览」。各项从在用题库计算，点数字可打开对应训练。
- 「智能计划」和「新手指南 → 评分估算」提供四科算分器，可分别试算 A 类、G 类阅读，查看总分进位所需的单科分数和练习入口。学习报告和模拟考试也可直接打开 `#/plan/calculator`。
- `#/dictation/part1` 提供 48 道 Part 1 速记题，按电话与编号、数字与金额、日期与时间、拼写与邮编分组。可任选一组或做混合 10 题速测，提交后查看录音原文、标准答案和易错点。
- `#/words` 收录 106 本词书、2,717 个独立词条。四级入门有 12 本主题词书、192 词，可从 `#/words/cet4-campus/train` 开始练语境辨义、闭卷提取与盲听拼写。进阶可选 24 本「真题高频」（768 词）和 16 本「题目疑难」（512 词），这 40 本词书均配本地 MP3。Ctrl+K 搜词书标题可直接开始该书训练，搜英文或中文释义可打开单词卡。`#/words/errors` 可重练错词。
- `#/words/all` 支持按真题频次排序，可单看真题答案词、题目疑难词或四级夯基词。点击词条旁的出处可回到对应的剑雅卷、听读训练或站内练习。词卡与做题判分后的解析也可查看同一份出处记录。
- 剑雅阅读和听力卷、40 篇站内阅读、28 套听力训练（含 TED）都可打开「本卷高频与疑难词表」。面板默认折叠，展开可筛词、听发音、加入账号复习本或跳到单词卡。交卷后会标出当前卷填空答案中出现的词。
- 阅读训练室收录 34 篇 Academic（18 篇原创深度长文、16 篇 TED 精读）和 6 套 General Training，共 520 道原创题。每篇 13 题，限时随篇幅、难度与题型调整。目录可按方向筛选，也可搜索标题、讲者、话题或题型。交卷后可从每题的同义替换提示跳到原文高亮，保留笔记、划线和历次重做记录。
- `#/accuracy` 先列「四级基础入门」12 单元，再列 28 个雅思进阶单元。点 `#/accuracy/cet4-1` 从五大句型起步，再学名词、冠词、代词、时态、情态与被动、比较、介词、并列、从句和非谓语。每课读正误对照，做 4 道选择与 4 道填空，最后自己造句并与例句对照。96 道新题支持逐题核对、全部批改和只重做错题；错题收入复习本，迁移草稿自动保存。Ctrl+K 可按课名直达。四级作答使用 `accuracy:cet4-1` 至 `accuracy:cet4-12`，与既有进阶记录分开同步。
- 原有进阶课程继续使用 `#/accuracy/1` 至 `#/accuracy/28`。每单元有 6 道阶梯题与填空、改稿、迁移三项训练。两个阶段共 40 个语法单元、264 道阶梯题。
- 听力精练共 28 套、280 道题，包括 Part 1–4 各五套和 8 场 TED 精听。交卷后可定位到每题的录音依据。目录中的「去精听盲听」可打开逐句听写，用五档倍速重听、核对拼写，并将漏听词存入复习本。词汇听写还包含课程、学术搭配和高频陷阱，陷阱专项有 4 组共 48 项，可查看重听记录并单练错词。
- 写作共 116 题。38 道独立题覆盖图表、地图、流程、书信和议论文，78 道周配题来自每周的 A 类数据报告、G 类书信和 A/G 共用议论文。可按题型筛选，对照 12 篇逐段讲评范文和 6 / 7 / 8 分量表修改二稿。新增的原创 Task 2 练习涵盖人工智能课堂、城市公园与住房、青年远程办公和快时尚浪费，每题附双语论证思路、4 组范文词伙及四种颜色的结构拆解。市场地图题用 2014、2025 年的平面图和 2028 年的规划练习区分已发生与拟议中的变化。
- 口语共 36 个话题，包括 26 道周主题和 10 道独立话题，每题含 Part 1、限时 Part 2、Part 3 追问和带中文释义的口语表达。
- 延伸教材和商业书籍的原文、私人作文以及旧预测卷由资料持有人在本地参阅。所有必做练习及音频随站提供。官方格式、评分与训练产品参照 [IELTS](https://ielts.org/take-a-test/preparation-resources/sample-test-questions)、[IELTS Ready](https://takeielts.britishcouncil.org/prepare/ielts-ready) 和 [IDP 熟悉考试](https://ielts.idp.com/about/ielts-familiarisation-tests)。

### Wave 11 · TED 演讲精听与深度精读

14 个专题共新增 158 道题。每份材料均基于真实 TED 或 TEDx 演讲的核心观点与结构编创，英语训练稿、中文对译、题目和本地合成朗读相互对应。专题卡提供讲者、英文原题和原版视频入口。

| 入口 | 选题与使用方法 |
| --- | --- |
| `#/listening` → TED 演讲精听 | 从 Tim Urban 的拖延、Celeste Headlee 的沟通和 Julian Treasure 的表达入门，也可听睡眠、创造力、坚毅、15 分钟城市与 AI。每场 10 题。考试按一次连续播放，直接研读或交卷复盘可按句跳播、循环，切换双语、英文或盲听，以 0.75、1.0 或 1.25 倍速重听。 |
| `#/reading` → TED 深度精读 | 从 Susan Cain 的内向者主题入门，延伸至压力、神经可塑性、记忆宫殿、计算机视觉与地球边界。每篇 650–850 词、13 题。可开始 20 分钟考试，也可进入「精读双语与听读」跟随段落朗读、显隐译文。交卷后能回查证据和同义替换。 |

专题中的核心表达支持加入复习本。Ctrl+K 可用讲者或中英文标题搜索专题。四级起步阶段和每日拓展会轮换推荐 CET-4 友好内容。Lara Boyd 的演讲来自 TEDxVancouver，其原片亦收录在 TED 的官方专题中。[TEDx Talks 原片](https://www.youtube.com/watch?v=LNHBMFCzznE) · [TED 官方收录](https://tedxbillion.ted.com/)

### 资料精练与本地资料库

`#/materials` 提供 20 组原创工作坊，可按科目、难度和学习状态筛选，也可搜索考点与英文词。全库共 80 道客观题和 20 次表达迁移。核对答案后可以查看原文证据、收藏同替表达，再写下自己的改写、对照范文或交给 AI 私教精批。错题本可跳回原题，学习报告汇总已完成的工作坊和首次作答成绩。

26 周中，13 个奇数周的第五天各有一组主练。第 1、3、5、7、9、11 周沿用原有六组，第 13 周起依次练听力同替、语料库拼写、段落标题、同义定位、写作论证、词伙和口语拓展。第 25 周另有评分标准工作坊，可用当周的议论文练习区分 6 分和 7 分的论点展开。调整过排期的学习日也能打开原先绑定的工作坊，旧作答、改写稿和复盘均可继续使用。

页面底部的「E:\yasi 本地资料库联动指南」按七个方向列出可在磁盘上找到的资料、使用顺序和站内练习入口。

| 本地资料方向 | 对应站内训练 |
| --- | --- |
| 12 讲语法、配套讲义、Grammar in Use | `#/accuracy` |
| 11 单元词汇、核心词表自测与答案、精准词汇讲义、570 AWL | `#/words`、`#/dictation` |
| 王陆剑 18 语料库、自动改错 Excel 与音频、179 同替、黑眼睛 | `#/dictation`、`#/listening` |
| 刘洪波阅读真经、教主公开课、538 阅读考点词 | `#/reading` |
| Simon 写作视频与 Ideas、顾家北词伙与写作 | `#/writing` |
| 口语场景图文书、Golden Idioms、Collins 口语 | `#/speaking` |
| 剑雅 1–20、精讲与视频解析、9 分达人、官方评分标准与答题卡 | `#/mocks`、`#/materials/band-criteria` |

「全部课程」底部另附官方样题、评分量表与备考工具对照说明。想核查作文是否回应了题目，或口语录音哪里影响连贯性，可以从那里打开官方评分说明。

### 通识与深度精进

| 入口 | 练习 | 本地教研参考 |
| --- | --- | --- |
| `#/sentences` | 12 类语法结构，每类 9 句，共 108 句、324 道微测。可按 10 个话题与 3 档难度组合筛选，另有 24 组词根。 | 田静《雅思基础语法》配套讲义、《100个句子记完7000个雅思单词》、Word Power Made Easy、随句标注的剑雅及 TED 材料 |
| `#/realenglish` | 18 个双边议题、84 条情境表达、12 组对话。记录自己的立场，或遮住 B 角台词开口跟读。 | Taking Sides 系列、Simon 的 Ideas for IELTS Topics、English Conversation、Golden Idioms for Speaking |
| `#/translation` | 80 道汉译英。L0 四级夯实 16 句，L1 职场生活 22 句，L2 核心论证 26 句，L3 学术复杂句 16 句。每题可逐级看提示，核对词伙后对照错句、错因、参考译文与 7+ 拓展写法。 | 《100句翻译》及答案、《顾家北手把手教你雅思词伙》2.0 版 |

Wave 14 的精读默认按语法结构浏览。点类别可查看结构公式、拆句口诀和已练进度，目录顶部的「典范代表句」适合先读。每句均可在原句、四色解剖与三题微测之间切换，并对照本句骨架、代表性点拨与核心词构词。九句综合训练各有 40–60 个英文词。「按话题 / 难度」可选「四级衔接」「雅思 6.5」「雅思 7.5+」，其中分数是本站练习难度标签。

新增的 `s61` 至 `s108` 是根据教材拆句与词汇教学方法编写的原创练习。已有剑雅原句、TED 短引保留随句出处。`#/sentences/read/s01` 至 `#/sentences/read/s60` 及旧学习记录继续可用。按 Ctrl+K 输入「独立主格」可进入结构分类，输入句子编号（如 `s108`）、英文原句、中文译文或标题可打开单句。学习报告汇总本账号的完成进度。

## 本地运行

Windows 可双击「打开学习室.cmd」启动本机版本。需要 Node.js 22.13 以上。运行 `npm ci`，然后运行 `npm run dev`，打开终端输出的回环地址。预览使用 SQLite 和本地录音目录，数据与开发用加密密钥位于已忽略的 `.local`。本地预览身份仅在本机回环服务生效。

本机的 AI 请求可使用 Node.js 22.21 起支持的环境代理。启动时优先使用你显式设置的 `HTTPS_PROXY`、`HTTP_PROXY` 和 `NO_PROXY`。Windows 上也会识别当前用户已启用的手动 HTTP/HTTPS 代理。本机练习和存档始终直连回环地址。改变代理后重启本机启动器即可生效。

本机可运行 `npm run dev -- --check-openai-network`。要检查云端，请在云端学习室的 OpenAI 设置中点击「检查网络（免密钥）」。两种检查都由对应环境的服务端向官方 `POST /v1/responses` 发送空 JSON 对象，没有密钥、模型或练习内容，也不会产生模型用量。收到官方 JSON 鉴权响应（HTTP 401）表示这次连接成功。若收到重定向，检查会停止。在当前环境下选择「测试日常模型」或「测试深度模型」，可以看到用自己密钥生成的实际纠错，这一步按服务商用量计费。

运行 `npm test` 验证题库、排期、旧学习记录、账号隔离和同步等逻辑。`npm run test:browser` 启动独立的回环服务和临时数据库，在桌面与移动视口验证跨设备续学、资料筛选与报告、模考、阅读、听写、写作、口语、词库路由和 AI 设置。阅读流程也可单独运行 `node scripts/exam-level-browser.mjs`。浏览器测试需要本地 Chromium 内核浏览器，可用 `BROWSER_PATH` 指定可执行程序。

词库或题库更新后，运行 `node scripts/build-exam-word-index.mjs` 重建 `public/exam-word-index.json`。索引记录实际出现次数、真题填空答案次数、代表性出处、各卷选词与本卷答案。`node scripts/generate-exam-vocab-audio.mjs --verify` 校验 1,280 个真题与题目词的本地 MP3，以及卷内用到的早期词头录音的 MP3 副本。浏览器验收会在 `.local/wave17-shots/` 写入米纸词库页和夜读真题词表的评审截图。

Wave 12 的 192 个四级词使用本地英语语音合成，随站打包为 22,050 Hz、48 kbps 单声道 MP3，合计约 1.52 MB。在装有英语 System.Speech 桌面语音和 FFmpeg 的 Windows 上运行 `node scripts/generate-cet4-audio.mjs` 可重新生成。可用 `FFMPEG_PATH` 指定编码器。`node scripts/generate-cet4-audio.mjs --verify` 可跨平台校验文件清单、MP3 帧格式与体积，浏览器测试另行解码全部 192 个词并检查实际学习和复习播放入口。

Wave 1 音频已随站打包。维护者可在装有英语 System.Speech 桌面语音和 FFmpeg 的 Windows 上运行 `node scripts/generate-wave1-audio.mjs`，重新生成 208 个 MP3 及新增听力的逐段时间点。可用 `FFMPEG_PATH` 指定 FFmpeg 可执行文件。

Wave 46 的四套 IELTS 练习使用 Piper VCTK 分角色朗读。安装 Piper、NumPy 和 FFmpeg 后，可用 `python scripts/generate-wave46-audio.py --model path/to/en_GB-vctk-medium.onnx` 重新合成。请将模型配套的 `.onnx.json` 放在同一目录。运行 `node scripts/measure-listening-cues.mjs --verify` 可核对已发布的 IELTS 录音与时间点。运行 `node scripts/wave46-review.mjs` 可在 Chromium 中验收新题、逐句播放和盲听，并把四张桌面截图保存到 `.local/wave46-shots/`。

Wave 47 的四组 Part 1 录音可用 Piper 1.8.0 和同一模型执行 `python scripts/generate-wave47-part1-audio.py --model path/to/en_GB-vctk-medium.onnx` 生成。运行 `npm test` 核对算分、答案、拼写与音频边界。运行 `npm run build` 后，`node scripts/wave47-review.mjs` 可验收八款主题与移动布局，并保存四张截图到 `.local/wave47-shots/`。

Wave 48 在学习报告中按八类听读题型汇总已批改的作答，错题本可直达优先攻克项。顶栏「专注」提供四档时长、雨声、书馆底噪与海浪声。写作工坊新增四篇原创 Task 2 练习及四色拆解范文。构建后运行 `node scripts/wave48-review.mjs` 可复核八款主题的文字对比度，并将四张评审截图保存到 `.local/wave48-shots/`。

TED 训练使用同一 Windows 语音引擎。运行 `node scripts/generate-ted-audio.mjs --missing` 可增量合成缺失的录音，全库共 24 个 48 kbps、22050 Hz 单声道 MP3。听力的段落和逐句起点写入 `public/input-audio/marks.json`。阅读使用 `public/ted-audio/marks.json` 记录段落起点，其中第 13–16 篇还记录每句的起点，可点句播放与单句循环。时间点按各句段调速后的实际 PCM 样本数累计。运行 `node scripts/generate-ted-audio.mjs --verify` 会逐文件完整解码，核对稿件、时间轴和 MP3 指纹，并检查总量不超过 26 MB。校验可跨平台运行，使用 FFmpeg 及同目录的 FFprobe，也可分别设置 `FFMPEG_PATH` 和 `FFPROBE_PATH`。

同一环境下运行 `node scripts/generate-wave6-audio.mjs` 可为 `public/studio-audio/` 增量合成缺失或文本变化的录音。音频库共 320 段，其中 108 段为精读朗读。Wave 14 新增 `w6-sentence-61.mp3` 至 `w6-sentence-108.mp3`。加 `--force` 可重新合成全库，`--verify` 可核对文本及文件指纹、逐帧验证 32 kbps 单声道 MP3，并检查 13.7 MB（13,700,000 字节）总量上限。

三轮模考共含 12 段本地录音、120 道听力题和 240 道 A/G 类阅读题。更新模考听力原文后，运行 `node scripts/generate-audio.mjs` 生成缺少的 MP3 和音频清单，再用 `node scripts/generate-audio.mjs --verify` 校验。

## 构建与云端

运行 `npm run build` 生成 Sites Worker、浏览器资源和 D1 迁移。生产从 Sites 网关取得主账号身份，使用站内账号时再校验该账号的会话。D1 绑定名为 `DB`，私有 R2 绑定名为 `BUCKET`。后端将录音的对象键关联到当前用户。访问范围在 Sites 的站点访问管理中维护。只有站点所有者指定的受邀账号可以使用云端学习室。

服务端密钥 `AI_VAULT_KEY` 是安全随机生成的 32 字节 Base64 值，用于加密用户提供的模型密钥。通过托管平台的密钥设置配置。发布和后续更新须保留同一把加密密钥。平台网关签发的身份头只适用于该受控托管环境；本地预览自行模拟身份。

## 教材与评估

### 本地剑雅真题重建

真题中心位于 `#/pastpapers`。已生成的题目按册存放在 `public/real-exams/`。浏览器按需读取对应分片和题图。网页支持为当前段导入自备 MP3，也可通过文件名与大小匹配整册音频。本地预览另可按开发工具中的来源清单直接播放原版录音。

重建使用 Python、PyMuPDF、Pillow 和 Node.js。将本机资料放在 `E:\yasi`，也可用 `--root` 指定资料根目录。首次重建需准备英文 Tesseract 模型。以下 PowerShell 命令取得固定版本并核对 SHA-256。

```powershell
New-Item -ItemType Directory -Force .local/tessdata | Out-Null
Invoke-WebRequest https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/eng.traineddata -OutFile .local/tessdata/eng.traineddata
if ((Get-FileHash .local/tessdata/eng.traineddata).Hash -ne '7D4322BD2A7749724879683FC3912CB542F19906C83BCC1A52132556427170B2') { throw '英文 OCR 模型校验失败' }
python scripts/extract-real-exams.py --root E:\yasi
node scripts/verify-real-exams.mjs
```

脚本逐册读取 PDF，按本地版本的内容指纹核对官方答案页，保留题号、题组、原书页码与图题。生成目录在自动验收后替换正式索引。原书与配套录音的相对路径保存在开发工具的 `scripts/real-exam-sources.json` 中。各册导入情况和待核验内容见 `scripts/real-exam-quality-report.json`。历年大作文按资料中的年份和日期整理，同一日期的不同考题分别保留，缺印日期的题目注明所在页。

剑 1 至剑 10 合订本中的 19 套 G 类阅读与写作附卷可从目录单独打开。剑 1、2 的早期听读卷以及原书指令与答案相冲突的两套剑 11 阅读卷可按物理页码查阅原题。

自编训练区的案例、问题、解析和译例由本项目编写。剑雅真题中心使用目录标明的本地原书。精读采用的剑桥真题例句和 TED 演讲短引附有出处，本地合成音频按所示英文朗读。课程库的延伸阅读列出可用性核验和适用场景。雅思样题用于了解真实题型与评分标准，本站练习反馈供自学参考。[IELTS 官方样题](https://ielts.org/take-a-test/preparation-resources/sample-test-questions) · [官方评分](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) · [British Council 职场课程](https://learnenglish.britishcouncil.org/free-resources/business/business/magazine/flexible-working) · [British Council 语法](https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/present-perfect)

首页伦敦插画由 ImageGen 根据本项目设计生成，使用淡黄色纸纹、深绿色套色和钟楼河景。
