import { passage, locate, truth, selectOne, gaps } from "./reading-model.js";

// Vermeer's alterations: https://www.mauritshuis.nl/en/press-releases/closer-to-vermeer-and-the-girl
// Infrared contrast: https://www.nationalgallery.org.uk/paintings/glossary/infrared
// Superimposing images: https://www.nationalgallery.org.uk/media/15735/saunders_cupitt1995.pdf
// Elemental and molecular identification: https://www.getty.edu/projects/researching-florentine-workshop-practice/study-of-works-on-parchment/
// The panel with the altered cuff and its archival documents form a separate, hypothetical example.

export const archivalPigments = passage(
  "ac-18-archival-pigments",
  "Chemistry Under the Varnish",
  "academic",
  [
    "Few visitors looking at Vermeer's Girl with a Pearl Earring would hesitate over the position of the girl's ear. It sits where the turn of her head seems to require it. Yet an investigation led by the Mauritshuis found that Vermeer had shifted the ear while working on the picture. There were changes to the outline of the headscarf and the neck as well. Such discoveries have given museums a new sort of caption to write. A gallery can now show visitors a decision that disappeared as the paint went on. The difficulty comes in choosing a verb to describe it. A painter who moved an ear has demonstrably altered a composition. Whether he corrected a mistake is quite another question.",
    "One way into a picture is through the drawing on the prepared surface, or ground, beneath the paint. In infrared reflectography the camera records radiation returned from the picture at wavelengths beyond visible red. Some upper paint layers transmit enough of this radiation for a line beneath them to become legible. A drawing made with the pigment carbon black can appear dark because it absorbs infrared radiation, while a white ground can reflect enough to give the line a light surround. A gallery might consequently obtain a clear image of a figure's hand and lose the drawing altogether where the same wrist passes beneath a sleeve. A change in the covering paint could account for that interruption even if the draughtsman's line continued unbroken.",
    "X-ray fluorescence spectroscopy approaches the same surface with a different question. The instrument directs X-rays at a spot and records the energies of the X-rays that atoms there emit in response. Certain energies betray the presence of particular elements. Repeating the measurement across a panel allows the operator to plot where the instrument picked up a strong signal for lead, for instance. Both lead white and lead-tin yellow could contribute to that signal. Nor does an ordinary map made this way assign each contribution to a separate depth. Paint in a lower layer can contribute alongside paint at the surface. Where a yellow sleeve crosses a white collar, the lead map alone can leave a conservator with several possible readings of a single bright patch.",
    "Consider an imaginary panel in which a faint curved line appears just outside the painted edge of a cuff. To compare an infrared image and a colour photograph, the conservator must first bring corresponding points together, a procedure called registration. Suppose she chooses several small cracks visible in both images and reserves one further crack as a check. After adjustment, the reserved crack still has two distinct positions in the combined image. A gap of that size between the cuff and the faint line would then provide poor grounds for announcing an alteration. The discrepancy could have arisen in fitting one image to the other. Using the cuff itself to adjust the fit would make matters worse by assuming the very correspondence under investigation.",
    "Now suppose that improved alignment leaves a genuine difference between the outline in the infrared image and the one in the photograph. An archive supplies a second line of inquiry. An authenticated photograph taken in 1880 shows the earlier cuff exposed at the surface. Another, taken in 1910, shows the wider cuff that visitors see today. In this example the photographs bracket the change without naming the person who made it. An invoice dated 1894 records a payment for treating the panel but says nothing about the sleeve. Its date falls temptingly between the two photographs. A payment covering the repair of a split at the opposite end of the panel would fit the wording of the invoice equally well.",
    "What might a museum put beside this imaginary picture? The two photographs, reproduced at the same scale, would allow visitors to see a sleeve acquire its present width within a particular interval. A tracing of the infrared line could show how closely that buried outline follows the earlier photograph. To label the change a concession to fashion would require another sort of evidence, perhaps a letter from the owner asking for a wider cuff to match the latest court dress. There is an attraction in the modest label that the available material can support. Someone examining a different panel might recognise the sleeve, remember a letter filed under a sitter's name and supply the missing link. An account that says exactly how far the evidence goes leaves room for that reader.",
  ],
  [
    locate([
      ["a financial record whose date makes it more suggestive than its wording warrants", "E",
        "An invoice dated 1894 records a payment for treating the panel but says nothing about the sleeve. Its date falls temptingly between the two photographs.",
        "1894 年的发票正好落在两张照片之间，措辞却只记录画板接受了处理，无法证明款项用于修改袖口。",
        "financial record 对应 invoice，its wording 指账目究竟写明了哪一种工作。"],
      ["a check that uses a feature deliberately left out when two images are fitted together", "D",
        "Suppose she chooses several small cracks visible in both images and reserves one further crack as a check.",
        "修复师先用几处裂纹对齐图像，再用预留的另一处裂纹检验对齐效果。只有本段谈及有意留出的检验点。",
        "deliberately left out 对应 reserves one further crack，fitted together 指两幅图像配准。"],
      ["revisions to several features of a figure by an identified painter", "A",
        "Vermeer had shifted the ear while working on the picture. There were changes to the outline of the headscarf and the neck as well.",
        "原文点名维米尔，并具体列出耳朵、头巾轮廓和颈部的变化。后文的袖口来自假设案例，没有点名画家。",
        "revisions 对应 shifted 和 changes，several features 包括耳朵、头巾与颈部。"],
    ], "F"),
    truth([
      ["An uninterrupted drawn line can appear broken in an infrared image because of the paint above it.", "TRUE", "B",
        "A change in the covering paint could account for that interruption even if the draughtsman's line continued unbroken.",
        "即使原来的线条连续，上方颜料改变也可能遮蔽其中一段。题干和原文都只主张这种情况可能发生。",
        "appear broken 对应 interruption，paint above it 对应 covering paint。"],
      ["The ordinary fluorescence map described in the passage reports a separate depth for every contribution to a lead signal.", "FALSE", "C",
        "Nor does an ordinary map made this way assign each contribution to a separate depth.",
        "普通元素分布图不能给叠加的信号逐项标注深度，同一位置可同时收到表层和下层的信号。题干与原文直接矛盾。",
        "reports a separate depth 对应原文否定的 assign each contribution to a separate depth。"],
      ["In the cuff example, the photographer who made the 1880 photograph also took the 1910 photograph.", "NOT GIVEN", "E",
        "An authenticated photograph taken in 1880 shows the earlier cuff exposed at the surface. Another, taken in 1910, shows the wider cuff that visitors see today.",
        "本段给了两次拍摄的年份和各自记录的袖口样貌，没有说明摄影者身份。相隔三十年并不能确定是否出自同一人。",
        "another 指另一张照片，不能推出作者相同或不同。"],
      ["The gap between the cuff outlines could be genuine even after the two images have been aligned more accurately.", "TRUE", "E",
        "Now suppose that improved alignment leaves a genuine difference between the outline in the infrared image and the one in the photograph.",
        "作者设定了一个配准改善后仍有真实差异的情形。题干只问能否出现这一情形，与原文的假设一致。",
        "could be genuine 对应 suppose ... a genuine difference，aligned more accurately 对应 improved alignment。"],
    ]),
    selectOne([
      ["What distinction does the writer draw at the end of paragraph A?", [
        "An alteration to the headscarf is easier to date than an alteration to the ear.",
        "Evidence of a changed design is different from evidence that the artist judged the first version faulty.",
        "A change made while painting is easier to see from the gallery floor than in an image.",
        "Dating a painting is a more important museum task than describing its composition.",
      ], 1, "A", "A painter who moved an ear has demonstrably altered a composition. Whether he corrected a mistake is quite another question.",
      "轮廓移动能证明构图有改动。要把原画法称为错误，则涉及画家对前一版本的判断，这是另一层推断。",
      "judged the first version faulty 对应 corrected a mistake，changed design 对应 altered a composition。"],
      ["Why would using the cuff as an alignment point weaken the conservator's investigation?", [
        "It would prevent her from recording the radiation returned by the ground.",
        "It would place the two archival photographs in the wrong order.",
        "It would show the number of cracks but conceal their width.",
        "It would force the two outlines to agree at the point where agreement is being tested.",
      ], 3, "D", "Using the cuff itself to adjust the fit would make matters worse by assuming the very correspondence under investigation.",
      "袖口边缘是否重合正是待检验的问题。把它用作配准点会预先制造重合，从而丢失独立比较的依据。",
      "force ... to agree 对应 assuming ... correspondence，being tested 对应 under investigation。"],
      ["What would a letter of the kind suggested in paragraph F help the museum explain?", [
        "Why a wider cuff was wanted.",
        "Which wavelengths penetrated the sleeve.",
        "How accurately the cracks in the two images matched.",
        "Where the earlier cuff was visible in the 1880 photograph.",
      ], 0, "F", "To label the change a concession to fashion would require another sort of evidence, perhaps a letter from the owner asking for a wider cuff to match the latest court dress.",
      "讨论的是能否把修改归因于时尚。若有信件表明业主要求袖口仿照当时的宫廷服饰加宽，就有了说明动机的文献线索。",
      "why ... was wanted 指修改动机，to match the latest court dress 对应业主提出修改的原因。"],
    ]),
    gaps([
      ["The passage names ______ as the dark drawing pigment that absorbs infrared radiation.", "carbon black", "B",
        "A drawing made with the pigment carbon black can appear dark because it absorbs infrared radiation",
        "题干要求颜料名称。原文 the pigment 后的 carbon black 是完整专名，carbon 单独只表示元素。",
        "dark drawing pigment 对应 pigment carbon black，absorbs 指它呈暗色的原因。"],
      ["Paragraph C explains how the instrument identifies elements by recording the different ______ at which their atoms emit X-rays.", "energies", "C",
        "The instrument directs X-rays at a spot and records the energies of the X-rays that atoms there emit in response. Certain energies betray the presence of particular elements.",
        "C 段两次指出仪器利用射线的特征能量区分元素。空格前的 different 和原文的复数形式对应，应填 energies。",
        "identifies elements 对应 betray the presence of particular elements，recording 对应 records。"],
      ["The technical term given in paragraph D for bringing corresponding image points together is ______.", "registration", "D",
        "the conservator must first bring corresponding points together, a procedure called registration.",
        "这里要填把两幅图像中对应点对齐的操作名称。原文用 a procedure called 引出专名 registration。",
        "technical term 提示寻找 a procedure called 后给出的操作名称。"],
    ]),
  ],
  "非侵入式光谱、绘画底稿与古典油画的修改痕迹",
  "雅思 7.5+",
);
