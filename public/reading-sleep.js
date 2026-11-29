import { passage, truth, locate, gaps } from "./reading-model.js";

export const sleep = passage(
  "ac-09-sleep-and-consolidation",
  "A Map Learned Before Sleep",
  "academic",
  [
    "A person who learns the position of a new bus stop in the evening may find it surprisingly easy to point it out the next morning. Something may have happened to the memory during the night. Equally, the person may simply be better at the task after breakfast than at the end of a working day. Researchers use the term consolidation for changes that make a newly formed memory more stable over time. A rise in a test score is one possible clue to such a change. It does not, by itself, identify which part of the night made the difference.",
    "Consider an experiment that could separate some of these possibilities. Volunteers learn a map of an imaginary town in the afternoon. Each building has a distinctive sound. A bell accompanies the market, for example, while a short whistle accompanies the station. During this learning stage, the sound is played only when the building is visible in its correct location. Before the volunteers lie down, the labels are removed and each person places the buildings on a blank map. This first test supplies a starting measurement for every building. If a position is already badly remembered, a large error on the following test would hardly be surprising.",
    "While the volunteers nap, a computer plays the sounds belonging to half of the buildings. The other half receive no reminder. To decide which sounds to play, the researchers first make pairs of buildings for which a particular volunteer made similar errors on the first test. They then select one member of each pair by chance. Otherwise, a selection consisting mainly of buildings that were easy to learn might appear to benefit from the sounds even if the reminders had done nothing. Every participant will later be tested on both sets of buildings, so the two sets share the same sleeper and the same afternoon.",
    "The hour on a wall clock is an inadequate guide to what is happening inside a sleeping head. During some periods of sleep, recordings of electrical activity at the scalp show large, slow waves. A study might wait for a sustained run of these waves before playing a reminder. If the pattern gives way to signs of waking, the operator can interrupt the sequence. This rule means that two volunteers who spend equal amounts of time in bed need not hear the same number of reminders. What triggers the next sound is a feature of the recording, even if the laboratory sessions start at the same hour.",
    "Once the volunteers are awake, the researchers ask them to reconstruct the town again. For each building they measure how far the new position lies from the correct one, then subtract the error made on the first test. Suppose the error grows for both sets but grows less for the buildings whose sounds were played. In everyday speech one might say that sleep improved those memories. A more exact description is that the reminders were associated with less forgetting. Even in the group of buildings that apparently benefited, the reconstruction was less accurate after the nap than before it.",
    "There is a further difficulty in deciding what a reminder did. A sound might briefly disturb the sleeper without producing an obvious awakening. A separate condition could use unfamiliar sounds, matched in loudness to the reminders but never associated with buildings. This would help distinguish the effect of hearing a familiar cue from the effect of having the sleeper's quiet interrupted. Researchers could also ask on waking whether the volunteers remember hearing anything. Such a report concerns conscious awareness. Failure to report a sound cannot settle whether the sleeping brain responded to it.",
    "The map exercise deliberately makes remembering a matter of distance. A volunteer who puts the market on the wrong side of the river might still place it fairly close to the correct spot. Someone who puts it farther away but on the right bank might have retained a useful relationship that the distance score misses. A second task could ask volunteers to name the bank on which each building stood. Agreement between the two tasks would make the conclusion easier to interpret. A difference between them would be informative too, since preserving a rough arrangement and preserving an exact position are quite different accomplishments.",
  ],
  [
    truth(
      [
        [
          "In the proposed experiment, volunteers take a memory test before their nap.",
          "TRUE",
          "B",
          "Before the volunteers lie down, the labels are removed and each person places the buildings on a blank map.",
          "躺下前在空白地图上复原位置就是第一次记忆测验；后测才用于观察变化。",
          "before their nap → before the volunteers lie down",
        ],
        [
          "The paired buildings are chosen because the volunteer made very different errors for them at the outset.",
          "FALSE",
          "C",
          "the researchers first make pairs of buildings for which a particular volunteer made similar errors on the first test.",
          "配对依据是初测误差相近，题干把相近改成了相差很大。",
          "at the outset → on the first test；very different ↔ similar",
        ],
        [
          "The computer is set to play the market bell more loudly than the station whistle.",
          "NOT GIVEN",
          "C",
          "While the volunteers nap, a computer plays the sounds belonging to half of the buildings.",
          "文中说明选择哪些建筑的声音，没有比较钟声与哨声的音量。F 段匹配的是另一实验条件的音量。",
          "sounds belonging to ... buildings 可定位声音；more loudly than 缺少两种声音的比较",
        ],
        [
          "Equal time in bed guarantees that two volunteers hear equal numbers of sounds.",
          "FALSE",
          "D",
          "two volunteers who spend equal amounts of time in bed need not hear the same number of reminders.",
          "能否播放取决于脑电波形，卧床时长一致并不能保证播放次数一致。",
          "guarantees equal numbers ↔ need not hear the same number",
        ],
        [
          "In the hypothetical result, accuracy declined even for the buildings linked to reminders.",
          "TRUE",
          "E",
          "Even in the group of buildings that apparently benefited, the reconstruction was less accurate after the nap than before it.",
          "提示组只是比未提示组遗忘得少，与自身初测相比，重建位置仍更不准确。",
          "accuracy declined → less accurate after the nap than before it",
        ],
      ],
    ),
    locate(
      [
        [
          "An example in which a small numerical mistake could conceal an important geographical mistake",
          "G",
          "A volunteer who puts the market on the wrong side of the river might still place it fairly close to the correct spot.",
          "数值上的距离小不代表街区关系正确；把市场放到河对岸正是这种偏差。",
          "small numerical mistake → fairly close；geographical mistake → wrong side of the river",
        ],
        [
          "A possible explanation for better performance that concerns the time of day when someone is tested",
          "A",
          "the person may simply be better at the task after breakfast than at the end of a working day.",
          "早餐后与工作日结束时的状态差异，也能解释两次表现不同，不能把变化直接归因于巩固。",
          "time of day → after breakfast / at the end of a working day",
        ],
        [
          "A proposal to use sounds with no previous link to any item in the learning task",
          "F",
          "A separate condition could use unfamiliar sounds, matched in loudness to the reminders but never associated with buildings.",
          "用同样响但从未与建筑配对的声音，可以对照一般声音干扰的影响。",
          "no previous link → never associated with buildings",
        ],
        [
          "A procedure intended to prevent initial difficulty from favouring one set of items",
          "C",
          "the researchers first make pairs of buildings for which a particular volunteer made similar errors on the first test. They then select one member of each pair by chance.",
          "根据初测误差配对，再随机选其中一个建筑进入提示组，降低两组起始难度不均的可能。",
          "initial difficulty → errors on the first test；prevent ... favouring → select one member ... by chance",
        ],
      ],
      "G",
    ),
    gaps(
      [
        [
          "For the starting measurement, each volunteer recreates the town on a ______.",
          "blank map",
          "B",
          "each person places the buildings on a blank map.",
          "前测材料是抹去标签的空白地图，空格位于冠词 a 之后。",
          "recreates the town → places the buildings",
          [
            "map",
          ],
        ],
        [
          "Researchers can use recordings from the ______ to decide when to present a sound.",
          "scalp",
          "D",
          "recordings of electrical activity at the scalp show large, slow waves.",
          "研究者分析在头皮处记录的电活动，决定何时播放，不是看墙上的钟。",
          "recordings from → recordings of electrical activity at",
        ],
        [
          "To calculate the change for a building, the researchers subtract its earlier ______ from its later one.",
          "error",
          "E",
          "then subtract the error made on the first test.",
          "被减去的是初测的定位误差，这才得到定位误差的变化量。",
          "earlier → on the first test",
        ],
        [
          "When a volunteer reports remembering a sound, the report addresses the question of ______.",
          "conscious awareness",
          "F",
          "Such a report concerns conscious awareness.",
          "醒后报告能说明的是自觉听到声音与否，研究者不能仅凭未报告判定大脑未响应。",
          "addresses the question of → concerns",
          [
            "awareness",
          ],
        ],
      ],
      2,
    ),
  ],
  "睡眠节律、声音线索与记忆巩固实验中的对照",
);
