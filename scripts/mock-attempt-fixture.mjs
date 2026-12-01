import { mockKey, mockSections, scoreMock } from "../public/mocks.js";

// Use the same question order, alternatives and persisted shape as a submitted paper.
export function objectiveSubmission(skill, isRight, round = 2, track = "academic") {
  const sections = mockSections(round, skill, track);
  const answers = {};
  for (const [index, question] of sections.flatMap(part => part.questions).entries()) {
    const correct = isRight(index, question);
    const text = correct ? (question.alternatives?.[0] || question.answer) :
      question.choices?.find(choice => choice !== question.answer);
    if (text) answers[index] = { text, submitted: true, correct };
  }
  const { correct, total } = scoreMock(sections, answers);
  return [mockKey(round, skill, track), {
    mock: true, skill, round: round + 1, track, completed: true, answers,
    completedAt: "2025-10-13T09:00:00Z", correct, graded: total, submittedBy: "learner",
  }];
}
