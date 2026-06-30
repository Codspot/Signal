import type { DetectiveCase } from '../caseSchema';

/**
 * The rotating daily case. In production this is fetched/rotated from the
 * backend; for now it's a static second mystery so the Home screen has a live
 * daily card to feature.
 */
const caseDaily: DetectiveCase = {
  id: 'case_daily',
  title: 'The Last Message',
  subtitle: 'A text sent 3 minutes after he died',
  cover: 'cover/the_last_message',
  difficulty: 4,
  estimatedTime: 18,
  dailyCase: true,
  releaseDate: '2026-06-28',

  characters: {
    victim: {
      name: 'Daniel Roy',
      age: 41,
      occupation: 'Startup Founder',
      photo: 'characters/daniel_roy.png',
      voiceId: 'male_calm',
    },
    suspects: [
      {
        id: 'aria_sen',
        name: 'Aria Sen',
        relation: 'Co-founder',
        photo: 'characters/aria_sen.png',
        voiceId: 'female_cold',
        guilty: true,
        motive: 'Sole control of the company',
        alibi: 'Says she was at the airport',
        alibiBreaker: 'phone_ping_001',
      },
      {
        id: 'vikram_roy',
        name: 'Vikram Roy',
        relation: 'Brother',
        photo: 'characters/vikram_roy.png',
        voiceId: 'male_tired',
        guilty: false,
        motive: 'Gambling debt',
        alibi: 'Ride-share log confirms he was across town',
      },
    ],
  },

  devices: {
    phone: {
      owner: 'daniel_roy',
      locked: false,
      apps: {
        messages: [
          {
            contact: 'Aria Sen',
            thread: [
              {
                sender: 'aria',
                text: "We need to settle this tonight. Office. Come alone.",
                time: 'Thu 9:02 PM',
                isClue: true,
                clueId: 'msg_aria_001',
                clueText: 'Aria summoned Daniel to the office the night he died',
              },
            ],
          },
        ],
        browserHistory: [
          {
            url: 'transfer of shares on death',
            date: 'Wed',
            isClue: true,
            clueId: 'browser_d001',
            clueText: 'Someone researched share transfer on death',
          },
        ],
      },
    },
    cctv: {
      footage: [
        {
          file: 'evidence/cctv_lobby.png',
          location: 'Office Lobby',
          timestamp: 'Thu 9:41 PM',
          isClue: true,
          clueId: 'phone_ping_001',
          clueText: "Aria's phone pinged the office tower, not the airport",
        },
      ],
    },
  },

  interrogation: {
    aria_sen: {
      opening: "I was boarding a flight. Check the airline.",
      questions: [
        {
          id: 'q_location',
          text: 'Where were you at 9:40 PM?',
          answer: 'At the airport gate. I have the boarding pass.',
          isLie: true,
          lieExposedBy: 'phone_ping_001',
          lieReveal: 'Your phone pinged the office tower at 9:41 PM.',
        },
      ],
    },
  },

  timeline: [
    {
      id: 'tl_summon',
      order: 10,
      time: 'Thu 9:02 PM',
      label: 'Aria summons Daniel: “Settle this tonight. Office. Come alone.”',
      place: 'Office',
      source: 'MESSAGE',
      clueId: 'msg_aria_001',
    },
    {
      id: 'tl_claim',
      order: 20,
      time: 'Thu · 9:40 PM',
      label: '“I was boarding a flight. Check the airline.”',
      place: 'Airport',
      source: 'TESTIMONY',
      claimBy: 'aria_sen',
    },
    {
      id: 'tl_ping',
      order: 30,
      time: 'Thu 9:41 PM',
      label: "Aria's phone pings the office tower — not the airport",
      place: 'Office Tower',
      source: 'CCTV',
      clueId: 'phone_ping_001',
      contradicts: 'tl_claim',
    },
    {
      id: 'tl_text',
      order: 40,
      time: 'Thu 9:44 PM',
      label: 'A goodbye text is sent from Daniel\'s phone — 3 min after he died',
      source: 'ESTABLISHED',
    },
  ],

  solution: {
    culprit: 'aria_sen',
    requiredClues: ['msg_aria_001', 'phone_ping_001'],
    bonusClues: ['browser_d001'],
    deduction: {
      methodOptions: [
        { id: 'staged_suicide', label: 'Faked it as a suicide' },
        { id: 'robbery', label: 'Disguised it as a robbery' },
        { id: 'poison', label: 'Slow poison over weeks' },
        { id: 'accident', label: 'Made it look like an accident' },
      ],
      correctMethod: 'staged_suicide',
      motiveOptions: [
        { id: 'control', label: 'Sole control of the company' },
        { id: 'revenge', label: 'Revenge for being pushed out' },
        { id: 'debt', label: 'To clear a gambling debt' },
        { id: 'affair', label: 'A relationship gone wrong' },
      ],
      correctMotive: 'control',
      provingClues: ['msg_aria_001', 'phone_ping_001'],
    },
    endingFull:
      "Aria killed Daniel to seize sole control of the company, then forged a goodbye text to fake a suicide. The tower ping unravelled it.",
    endingPartial: 'You named Aria but the timeline has gaps.',
    endingWrong: 'Wrong call. The real killer keeps the company.',
  },

  scoring: {
    basePoints: 1200,
    timeBonus: 12,
    clueBonus: 50,
    liesCaughtBonus: 120,
    wrongAccusationPenalty: -600,
  },
};

export default caseDaily;
