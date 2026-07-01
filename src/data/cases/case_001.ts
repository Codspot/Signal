import type { DetectiveCase } from '../caseSchema';

/**
 * Case 001 — "The Quiet House"
 * The flagship case from PART 6 of the master plan.
 */
const case001: DetectiveCase = {
  id: 'case_001',
  title: 'The Quiet House',
  subtitle: 'She vanished without a trace',
  cover: 'cover/the_quiet_house',
  difficulty: 3,
  estimatedTime: 20,
  dailyCase: false,
  releaseDate: '2026-07-01',

  characters: {
    victim: {
      name: 'Sarah Mehta',
      age: 28,
      occupation: 'Architect',
      photo: 'characters/sarah_mehta.png',
      voiceId: 'female_calm',
      dob: '12 October 1993',
    },
    suspects: [
      {
        id: 'mark_harrison',
        name: 'Mark Harrison',
        relation: 'Husband',
        photo: 'characters/mark_harrison.png',
        voiceId: 'male_nervous',
        guilty: true,
        motive: 'Insurance money + affair',
        alibi: 'Claims he was home all evening',
        alibiBreaker: 'cctv_001',
        persona:
          'Outwardly grieving but rehearsed. Controlled, slightly condescending. Deflects with "I loved her" and self-pity. Cracks only when shown hard proof; gets defensive and clipped under pressure.',
      },
      {
        id: 'priya_mehta',
        name: 'Priya Mehta',
        relation: 'Sister',
        photo: 'characters/priya_mehta.png',
        voiceId: 'female_worried',
        guilty: false,
        motive: 'None',
        alibi: 'Work CCTV confirms presence',
        persona:
          'Genuinely distraught and cooperative. Worried about her sister, answers openly, occasionally tearful. Has nothing to hide and will say so plainly.',
      },
    ],
  },

  devices: {
    phone: {
      owner: 'sarah_mehta',
      locked: true,
      passcode: '1210',
      passcodeHint:
        'People often use their own birthday. Hers is in the case file — enter it as day, then month.',
      wallpaper: 'scenes/couple_beach.png',
      lockDate: 'Thursday, 23 October',
      apps: {
        messages: [
          {
            contact: 'Mark Harrison',
            thread: [
              {
                sender: 'mark',
                text: "Don't come home tonight",
                time: 'Tue 11:23 PM',
                isClue: true,
                clueId: 'msg_mark_001',
                clueText: 'Mark told Sarah not to come home the night she vanished',
              },
              { sender: 'sarah', text: 'What? Why??', time: 'Tue 11:24 PM' },
            ],
          },
          {
            contact: 'Unknown Number',
            thread: [
              {
                sender: 'unknown',
                text: 'I saw what happened at the office',
                time: 'Mon 3:15 AM',
                isClue: true,
                clueId: 'msg_unknown_001',
                clueText: 'An unknown number claims to have witnessed something',
              },
            ],
          },
        ],
        photos: [
          {
            file: 'evidence/photo_three_people.png',
            date: 'Sat Oct 12',
            isClue: true,
            clueId: 'photo_001',
            clueText: 'Sarah with Mark and an unknown woman',
            hotspots: [
              {
                id: 'photo_hidden_ring',
                x: 0.31,
                y: 0.62,
                r: 0.12,
                label: 'A wedding ring on the “unknown” woman\'s hand',
                clueText: 'The other woman is wearing a wedding ring — matching Mark\'s',
              },
              {
                id: 'photo_hidden_reflection',
                x: 0.74,
                y: 0.28,
                r: 0.12,
                label: 'A fourth person reflected in the window',
                clueText: 'A fourth figure is reflected in the glass behind them',
              },
            ],
          },
        ],
        browserHistory: [
          {
            url: 'divorce lawyer Mumbai',
            date: 'Mon',
            isClue: true,
            clueId: 'browser_001',
            clueText: 'Sarah searched for a divorce lawyer',
          },
          { url: 'how to protect assets', date: 'Mon' },
        ],
        maps: [
          {
            savedLocation: 'Riverbend Forest',
            savedTime: 'Sun 10:45 PM',
            isClue: true,
            clueId: 'maps_001',
            clueText: 'A location saved late at night, far from home',
          },
          { savedLocation: 'Home', savedTime: 'Daily' },
        ],
        notes: [
          {
            title: 'Account passwords',
            body: 'Laptop: SARAH1993\nBank app: 4471',
            date: 'Sep 3',
            isClue: true,
            clueId: 'note_001',
            clueText: 'Sarah saved the laptop & bank passwords in a note',
          },
          {
            title: 'Groceries',
            body: 'Milk, eggs, coffee, paint thinner',
            date: 'Oct 10',
          },
        ],
        callLog: [
          {
            name: 'Mark Harrison',
            type: 'missed',
            time: 'Tue 11:31 PM',
            isClue: true,
            clueId: 'call_001',
            clueText: 'A missed call from Mark minutes after his warning text',
          },
          { name: 'Mom', type: 'incoming', time: 'Tue 8:02 PM', duration: '4m 12s' },
          { name: 'Unknown Number', type: 'missed', time: 'Mon 3:14 AM' },
        ],
      },
    },
    bank: {
      locked: true,
      unlockedBy: 'laptop_password',
      unlockClueId: 'note_001',
      pin: '4471',
      pinHint: 'She saved her PINs in a note on her phone. Find it.',
      records: [
        {
          description: 'ATM Withdrawal',
          amount: -85000,
          date: 'Tue',
          time: '11:47 PM',
          location: 'Highway 9 ATM',
          isClue: true,
          clueId: 'bank_001',
          clueText: '₹85,000 withdrawn near the Industrial Zone',
        },
      ],
    },
    cctv: {
      footage: [
        {
          file: 'evidence/cctv_industrial.png',
          location: 'Industrial Zone',
          timestamp: 'Tue 11:52 PM',
          isClue: true,
          clueId: 'cctv_001',
          clueText: "Mark's car seen 40km from home",
        },
      ],
    },
  },

  interrogation: {
    mark_harrison: {
      opening: "I don't know why I'm here. Sarah left me.",
      questions: [
        {
          id: 'q_whereabouts',
          text: 'Where were you Tuesday night?',
          answer: 'Home. All evening. I barely left the couch.',
          isLie: true,
          lieExposedBy: 'cctv_001',
          lieReveal: 'Our cameras show your car 40km away at 11:52pm.',
        },
        {
          id: 'q_withdrawal',
          text: 'Can you explain the ₹85,000 withdrawal?',
          answer: 'I needed cash for... personal reasons.',
          isLie: true,
          lieExposedBy: 'bank_001',
          lieReveal: 'Highway 9 ATM. 4 minutes from Industrial Zone.',
        },
      ],
    },
  },

  timeline: [
    {
      id: 'tl_maps',
      order: 10,
      time: 'Sun 10:45 PM',
      label: 'Sarah saves a remote location: Riverbend Forest',
      place: 'Riverbend Forest',
      source: 'MAPS',
      clueId: 'maps_001',
    },
    {
      id: 'tl_home',
      order: 20,
      time: 'Tue 9:00 PM',
      label: 'Sarah last confirmed at home',
      place: 'Home',
      source: 'ESTABLISHED',
    },
    {
      id: 'tl_claim',
      order: 25,
      time: 'Tue · all evening',
      label: '“I was home all evening. I barely left the couch.”',
      place: 'Home',
      source: 'TESTIMONY',
      claimBy: 'mark_harrison',
    },
    {
      id: 'tl_msg',
      order: 30,
      time: 'Tue 11:23 PM',
      label: 'Mark texts Sarah: “Don\'t come home tonight”',
      source: 'MESSAGE',
      clueId: 'msg_mark_001',
    },
    {
      id: 'tl_call',
      order: 33,
      time: 'Tue 11:31 PM',
      label: 'Missed call from Mark to Sarah',
      source: 'CALL',
      clueId: 'call_001',
    },
    {
      id: 'tl_bank',
      order: 40,
      time: 'Tue 11:47 PM',
      label: '₹85,000 withdrawn at Highway 9 ATM',
      place: 'Highway 9 ATM',
      source: 'BANK',
      clueId: 'bank_001',
      contradicts: 'tl_claim',
    },
    {
      id: 'tl_cctv',
      order: 45,
      time: 'Tue 11:52 PM',
      label: "Mark's car on CCTV — Industrial Zone, 40km from home",
      place: 'Industrial Zone',
      source: 'CCTV',
      clueId: 'cctv_001',
      contradicts: 'tl_claim',
    },
  ],

  solution: {
    culprit: 'mark_harrison',
    requiredClues: ['msg_mark_001', 'cctv_001', 'bank_001'],
    // NOTE: photo_hidden_ring / photo_hidden_reflection hotspots are kept in the
    // photo data for a future "zoom-to-find" feature, but are intentionally NOT
    // listed here so no bonus clue is uncollectable in v1.
    bonusClues: ['photo_001', 'browser_001', 'maps_001'],
    deduction: {
      methodOptions: [
        { id: 'staged', label: 'Staged her disappearance' },
        { id: 'passion', label: 'A fight that went too far' },
        { id: 'hired', label: 'Hired someone else to do it' },
        { id: 'accident', label: 'An accident he covered up' },
      ],
      correctMethod: 'staged',
      motiveOptions: [
        { id: 'insurance_affair', label: 'Insurance payout + another woman' },
        { id: 'divorce', label: 'To dodge the divorce settlement' },
        { id: 'debt', label: 'Drowning in secret debt' },
        { id: 'jealousy', label: 'Jealous rage' },
      ],
      correctMotive: 'insurance_affair',
      provingClues: ['msg_mark_001', 'cctv_001', 'bank_001'],
    },
    endingFull:
      "Mark planned Sarah's disappearance to collect her insurance and run off with another woman. The evidence trail was airtight.",
    endingPartial:
      'You identified Mark but missed key evidence — the case against him is shaky.',
    endingWrong: 'You accused the wrong person. Mark walks free.',
  },

  scoring: {
    basePoints: 1000,
    timeBonus: 10,
    clueBonus: 50,
    liesCaughtBonus: 100,
    wrongAccusationPenalty: -500,
  },
};

export default case001;
