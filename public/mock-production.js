export const writtenTasks = [
  {
    academic: [
      {
        title: "Task 1 · Commuting in Daleport",
        prompt:
          "The table shows the percentage of commuters in the fictional town of Daleport who used each main form of transport in 2010 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
        table: [
          ["Main transport", "2010 (%)", "2025 (%)"],
          ["Private car", "55", "39"],
          ["Bus", "22", "26"],
          ["Bicycle", "9", "18"],
          ["Walking", "14", "17"],
        ],
        cues: [
          "Give an overview of the fall in car use and the increases in the other categories.",
          "Compare the largest and smallest changes in percentage points.",
          "Check that a change from 9% to 18% is nine percentage points.",
        ],
      },
      {
        title: "Task 2 · Learning in public spaces",
        prompt:
          "Some people think public libraries should devote more space to classes and group activities. Others believe they should protect quiet areas for individual learning. Discuss both views and give your own opinion.",
        cues: [
          "Explain how a group activity could widen access.",
          "Consider a learner who relies on a quiet place.",
          "Support your own position with a practical example.",
        ],
      },
    ],
    general: [
      {
        title: "Task 1 · An unsuitable meeting room",
        prompt:
          "Your employer booked a room for a training session at a local hotel. On arrival you found that the room was unsuitable. Write a letter to the hotel manager. Describe what you booked, explain the problem and its effect, and say what action you would like the hotel to take. Begin your letter “Dear Sir or Madam,”.",
        cues: [
          "State the booking and the mismatch.",
          "Describe a specific consequence for participants.",
          "Ask for a practical remedy in an appropriate tone.",
        ],
      },
      {
        title: "Task 2 · Work experience",
        prompt:
          "Some people believe a young person learns more by taking a job in their local community than by attending a short course. To what extent do you agree or disagree? Give reasons and examples.",
        cues: [
          "Make your position clear.",
          "Compare the types of learning in both settings.",
          "Explain one specific example in depth.",
        ],
      },
    ],
  },
  {
    academic: [
      {
        title: "Task 1 · Water use in two districts",
        prompt:
          "The table shows average daily water use per household in two fictional districts in 2005 and 2025. Figures are in litres. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
        table: [
          [
            "Household use",
            "Brook 2005",
            "Brook 2025",
            "Hill 2005",
            "Hill 2025",
          ],
          ["Garden", "60", "35", "40", "38"],
          ["Washing", "75", "62", "70", "55"],
          ["Cooking and drinking", "25", "26", "24", "25"],
        ],
        cues: [
          "Identify the overall change in both districts.",
          "Contrast the changes in garden use.",
          "Keep litres and years clear in comparisons.",
        ],
      },
      {
        title: "Task 2 · Measuring public services",
        prompt:
          "Some people believe public services should be judged mainly by the number of people who use them. Others argue that the quality of help given is more important. Discuss both views and give your opinion.",
        cues: [
          "Explain one benefit of measuring numbers.",
          "Give an example in which numbers conceal an important outcome.",
          "State how you would judge a service.",
        ],
      },
    ],
    general: [
      {
        title: "Task 1 · Helping a new colleague",
        prompt:
          "A colleague from another city is joining your team next month and has asked for advice about living near your workplace. Write a letter to this colleague. Describe one suitable area, explain how to travel to work from there, and offer some help for the first week. Begin your letter “Dear Alex,”.",
        cues: [
          "Describe a specific area and why it suits the colleague.",
          "Give a usable travel instruction.",
          "Make an appropriate offer with a concrete time or activity.",
        ],
      },
      {
        title: "Task 2 · Changing working hours",
        prompt:
          "Some people prefer to begin work early and finish early. Others prefer a later start. Should all employers allow workers to choose their starting time? Give reasons for your answer and relevant examples.",
        cues: [
          "Consider a role that allows individual flexibility.",
          "Explain a case in which colleagues depend on one another.",
          "Make the limits of your position clear.",
        ],
      },
    ],
  },
  {
    academic: [
      {
        title: "Task 1 · Clothing collected in Coastbridge",
        prompt:
          "The table shows what happened to unwanted clothing collected by the council in Coastbridge in three years. The figures are average kilograms per household in each year. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
        table: [
          ["Destination of collected clothing", "2008 (kg)", "2016 (kg)", "2024 (kg)"],
          ["Sold as second-hand clothing", "2", "3", "5"],
          ["Converted into industrial cloth", "1", "2", "4"],
          ["Sent to landfill", "7", "6", "3"],
        ],
        cues: [
          "Give an overview of the shift away from landfill and the modest rise in the total collected.",
          "Use the first and last years to show which destination moved from first to last place.",
          "Distinguish kilograms per household from the percentage of households taking part. Can you support the change in destinations with a pair of figures?",
        ],
      },
      {
        title: "Task 2 · Towns with a short tourist season",
        prompt:
          "In some towns, most tourists visit during just a few weeks each year. What difficulties can this pattern create for local people? What could towns do to attract visitors at other times of the year? Give reasons for your answer and include any relevant examples from your own knowledge or experience.",
        cues: [
          "Answer both questions. Identify a consequence for residents during the peak or during the rest of the year.",
          "Explain the steps connecting concentrated demand to that consequence, for example through temporary employment or transport capacity.",
          "Name an off-season attraction and explain who would come for it and why they could travel then.",
        ],
      },
    ],
    general: [
      {
        title: "Task 1 · Photographs for a club anniversary",
        prompt:
          "A club you used to belong to is planning an anniversary exhibition and has asked former members for material. Write a letter to the club secretary. Describe the photographs you can lend, explain what visitors could learn from them, and suggest how and when the club should return them. Begin your letter “Dear Ms Evans,”.",
        cues: [
          "Identify yourself as a former member and describe at least one photograph clearly enough for the secretary to recognise its subject.",
          "Explain why a visitor might value a detail in the picture.",
          "Specify a return method and time, keeping the request polite throughout.",
        ],
      },
      {
        title: "Task 2 · Paid time for volunteering",
        prompt:
          "Some employers give every employee a paid day each year to volunteer for a local organisation. Do the advantages of this policy outweigh the disadvantages? Give reasons for your answer and include any relevant examples from your own knowledge or experience.",
        cues: [
          "Consider the effect of a day of skilled help on a local organisation as well as on the employee.",
          "Explain a cost such as covering a shift or training short-term volunteers.",
          "Make a judgement about the relative importance of the effects you discuss.",
        ],
      },
    ],
  },
];
export const mockRounds = writtenTasks.map((_, index) => index);

export const speakingTasks = [
  [
    {
      title: "Part 1 · Work and daily routines",
      questions: [
        "Do you work or study at the moment?",
        "Which part of your normal day do you enjoy most?",
        "How do you usually organise a busy morning?",
        "Do you like making plans with other people? Why?",
        "Has your journey to work or study changed recently?",
      ],
    },
    {
      title: "Part 2 · A change of plan",
      questions: [
        "Describe a time when you had to change an arrangement with someone. Say what you had arranged, why the change was necessary, how you explained it, and how the other person responded.",
      ],
      follow: "Would you deal with a similar situation differently now?",
    },
    {
      title: "Part 3 · Communicating changes",
      questions: [
        "Why do people sometimes delay telling others about a problem?",
        "When is an email a better way to communicate than a telephone call?",
        "How can managers make it easier for staff to speak honestly about delays?",
        "Do people expect faster replies today than in the past? Why?",
      ],
    },
  ],
  [
    {
      title: "Part 1 · Places and learning",
      questions: [
        "What sort of place do you prefer for studying?",
        "Do you enjoy learning practical skills?",
        "When did you last ask someone for directions?",
        "What is one useful service near your home?",
        "Would you like to change anything about your neighbourhood?",
      ],
    },
    {
      title: "Part 2 · Teaching someone",
      questions: [
        "Describe a practical skill you helped another person learn. Say who the person was, what the skill involved, how you explained it, and what you learned from teaching it.",
      ],
      follow:
        "How did you know that the person could do the task independently?",
    },
    {
      title: "Part 3 · Sharing skills",
      questions: [
        "Why do people find some skills easier to demonstrate than to describe?",
        "How important is formal training for learning a practical job?",
        "Should workplaces give experienced staff time to teach new employees?",
        "How might people check the quality of advice they find online?",
      ],
    },
  ],
  [
    {
      title: "Part 1 · Keeping everyday things",
      questions: [
        "Where do you usually keep the things you use every day?",
        "Is there anything you often forget to take with you when you go out?",
        "When did you last find something you thought you had lost?",
        "Do you take many photographs of everyday life? Why or why not?",
        "How do you decide which photographs to keep?",
      ],
      cues: [
        "Did you give a direct answer before adding a reason or a small detail?",
        "Listen again to the answer about the lost item. Could a listener follow when you lost it and when it turned up?",
      ],
    },
    {
      title: "Part 2 · An old object that matters to someone",
      questions: [
        "Describe an old object that is important to someone you know. You should say what it is, how that person got it, where it is kept, and explain why it still matters to the person.",
      ],
      follow: "Would you like to keep an object like that yourself?",
      cues: [
        "Can a listener picture the object from one precise detail you gave?",
        "Did you connect its history with the owner's feelings today? Replay the transition from past to present and listen for the verb forms.",
      ],
    },
    {
      title: "Part 3 · Objects and shared memories",
      questions: [
        "Why might an everyday object tell us something a formal historical record leaves out?",
        "When a museum has limited space, how should it decide what local people can donate?",
        "How far can a digital image replace an original object for someone learning about the past?",
        "Should the public help decide which objects a town passes on to the next generation? Why?",
      ],
      cues: [
        "Did you develop a general claim with an example, a comparison or a condition?",
        "Replay one longer explanation. Do pauses and sentence stress help a listener follow the point you wanted to emphasise?",
      ],
    },
  ],
];
