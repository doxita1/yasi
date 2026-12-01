import { listeningScripts } from "./mock-listening.js";
import { listeningQuestions } from "./mock-listening-questions.js";

// The first two mock exams already have complete recordings. Reuse their
// scripts, answer keys and MP3s, with turn indices for evidence replay.
const sections = [
  ["workshop-booking", "社区木工坊预约", "核对日期、费用与入场准备。", "0d697cfa962808c41fc832", ["Maya", "Caller"], [3,4,6,6,8,10,12,14,14,16]],
  ["kingsley-market", "金斯利市集志愿者导览", "听出工作地点与值班安排的变化。", "32978f375dd21ed4034b4b", ["Coordinator"], [0,0,1,1,2,2,3,3,4,4]],
  ["survey-planning", "通勤问卷的试调查", "跟随两位学生修订问卷并分配任务。", "a5bceace1e2ee7cbcc08c6", ["Student A", "Student B"], [1,3,5,7,7,9,10,11,13,13]],
  ["urban-shade", "公交站遮阳调查", "区分观测条件、研究方法与调查结论。", "2bde0499a18220e55a742b", ["Lecturer"], [1,1,1,2,2,2,3,3,4,5]],
  ["food-club", "邻里烹饪小组报名", "听准开放时间、个人偏好与首次活动费用。", "7c48c40630c2ad11821231", ["Liam", "Ellen"], [2,3,4,4,6,8,8,9,10,12]],
  ["sports-centre", "社区运动中心导览", "定位设施，分清教练与志愿者的职责。", "ed04f61685f35a24b7b20a", ["Coordinator"], [0,0,1,1,2,3,3,4,4,5]],
  ["design-prototype", "设计原型的取舍", "记录设计反馈、测试分工与交付日期。", "f5601569d7fcd4e7798bce", ["Adam", "Dr Bell"], [2,4,4,6,7,8,9,11,13,13]],
  ["map-repair", "旧地图修复讲座", "按工序追踪修复材料、工具与陈列方法。", "10e9d478df85a3c33a0e3e", ["Lecturer"], [0,1,1,1,2,2,3,3,4,5]],
];

export const mockListeningSets = sections.map(([id, title, subtitle, audioFile, speakers, evidence], i) => ({
  id, title, subtitle, part: i % 4 + 1, audioUrl: "/audio/" + audioFile + ".mp3",
  turns: listeningScripts[i][1].split("\n\n").map((text, j) => [speakers[j % speakers.length], text]),
  questions: listeningQuestions[i].map(({ prompt, answer, alternatives = [], explanation, choices }, j) => ({
    prompt, answer, explanation, turn: evidence[j],
    ...(choices ? {kind: "choice", options: choices} : {
      kind: "gap", alternatives,
      limit: Math.max(...[answer, ...alternatives].map(value => value.split(/\s+/).length)),
    }),
  })),
}));
