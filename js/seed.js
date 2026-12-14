(function (global) {
  'use strict';

  var STORAGE_KEY = 'skillswap_state_v1';
  var ROLL_NUMBER = '2601040092';
  var STARTING_CREDITS = 10;
  var MAX_ACTIVE_BOOKINGS = 3;
  var MIN_CREDIT_COST = 1;
  var MAX_CREDIT_COST = 5;
  var TWO_HOURS_MS = 2 * 60 * 60 * 1000;

  var CATEGORIES = [
    'Programming',
    'Design',
    'Languages',
    'Music',
    'Academics',
    'Productivity'
  ];

  var LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
  var DURATIONS = [30, 60];

  function addMinutesIso(baseDate, minutes) {
    return new Date(baseDate.getTime() + minutes * 60 * 1000).toISOString();
  }

  function addDayHourIso(baseDate, days, hour, minute) {
    var d = new Date(baseDate.getTime());
    d.setDate(d.getDate() + days);
    d.setHours(hour, minute || 0, 0, 0);
    return d.toISOString();
  }

  function createSeedState(nowInput) {
    var now = nowInput instanceof Date ? nowInput : new Date();

    var members = [
      {
        id: 'm-aarav',
        name: 'Aarav Sharma',
        roleTag: 'Systems & Algorithms',
        avatarInitials: 'AS',
        startingCredits: STARTING_CREDITS
      },
      {
        id: 'm-diya',
        name: 'Diya Patel',
        roleTag: 'Product & UI Design',
        avatarInitials: 'DP',
        startingCredits: STARTING_CREDITS
      },
      {
        id: 'm-kabir',
        name: 'Kabir Nair',
        roleTag: 'Languages & Acoustic Music',
        avatarInitials: 'KN',
        startingCredits: STARTING_CREDITS
      },
      {
        id: 'm-meera',
        name: 'Meera Joshi',
        roleTag: 'Math & Study Systems',
        avatarInitials: 'MJ',
        startingCredits: STARTING_CREDITS
      },
      {
        id: 'm-rohan',
        name: 'Rohan Kulkarni',
        roleTag: 'Automation & Deep Work',
        avatarInitials: 'RK',
        startingCredits: STARTING_CREDITS
      }
    ];

    // Relative timestamps so tests work cleanly right after opening/resetting
    var tMinus90m = addMinutesIso(now, -90);
    var tMinus1d = addDayHourIso(now, -1, 16, 0);
    var tMinus2d = addDayHourIso(now, -2, 15, 0);
    var tPlus75m = addMinutesIso(now, 75);
    var tPlus26h = addMinutesIso(now, 26 * 60);

    var offers = [
      {
        id: 'off-1',
        title: 'TypeScript & Clean Architecture',
        description: 'Refactor messy front-end modules into typed, testable service layers.',
        category: 'Programming',
        level: 'Intermediate',
        duration: 60,
        cost: 4,
        mentorId: 'm-aarav',
        mentorName: 'Aarav Sharma',
        ratingSum: 24,
        ratingCount: 5,
        slots: [
          { id: 's-1a', startTime: tMinus90m, isBooked: true, bookedBySessionId: 'BK-1001' },
          { id: 's-1b', startTime: tPlus26h, isBooked: true, bookedBySessionId: 'BK-1002' },
          { id: 's-1c', startTime: addDayHourIso(now, 3, 11, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-1d', startTime: addDayHourIso(now, 5, 17, 0), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-2',
        title: 'Data Structures & Graph Algorithms',
        description: 'Master BFS/DFS, shortest paths, and interview problem decomposition.',
        category: 'Programming',
        level: 'Advanced',
        duration: 60,
        cost: 5,
        mentorId: 'm-aarav',
        mentorName: 'Aarav Sharma',
        ratingSum: 34.3,
        ratingCount: 7,
        slots: [
          { id: 's-2a', startTime: addDayHourIso(now, 2, 18, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-2b', startTime: addDayHourIso(now, 4, 18, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-2c', startTime: addDayHourIso(now, 6, 11, 0), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-3',
        title: 'Git Workflows & Pull Request Reviews',
        description: 'Branching strategies, interactive rebase, and constructive code reviews.',
        category: 'Programming',
        level: 'Beginner',
        duration: 30,
        cost: 1,
        mentorId: 'm-aarav',
        mentorName: 'Aarav Sharma',
        ratingSum: 19,
        ratingCount: 4,
        slots: [
          { id: 's-3a', startTime: tMinus1d, isBooked: true, bookedBySessionId: 'BK-1003' },
          { id: 's-3b', startTime: addDayHourIso(now, 2, 10, 30), isBooked: false, bookedBySessionId: null },
          { id: 's-3c', startTime: addDayHourIso(now, 6, 15, 30), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-4',
        title: 'Figma Auto-Layout & Design Systems',
        description: 'Build responsive component libraries with tokens, variants, and constraints.',
        category: 'Design',
        level: 'Intermediate',
        duration: 60,
        cost: 3,
        mentorId: 'm-diya',
        mentorName: 'Diya Patel',
        ratingSum: 39.2,
        ratingCount: 8,
        slots: [
          { id: 's-4a', startTime: tPlus75m, isBooked: true, bookedBySessionId: 'BK-1004' },
          { id: 's-4b', startTime: addDayHourIso(now, 3, 14, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-4c', startTime: addDayHourIso(now, 5, 16, 0), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-5',
        title: 'UI Accessibility & Contrast Audits',
        description: 'Practical WCAG checks for typography, keyboard focus, and readable palettes.',
        category: 'Design',
        level: 'Beginner',
        duration: 30,
        cost: 2,
        mentorId: 'm-diya',
        mentorName: 'Diya Patel',
        ratingSum: 23.5,
        ratingCount: 5,
        slots: [
          { id: 's-5a', startTime: tMinus2d, isBooked: true, bookedBySessionId: 'BK-1005' },
          { id: 's-5b', startTime: addDayHourIso(now, 1, 16, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-5c', startTime: addDayHourIso(now, 4, 11, 30), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-6',
        title: 'Motion Prototyping in Figma',
        description: 'Micro-interactions, smart animate transitions, and interactive handoff flows.',
        category: 'Design',
        level: 'Advanced',
        duration: 60,
        cost: 4,
        mentorId: 'm-diya',
        mentorName: 'Diya Patel',
        ratingSum: 13.5,
        ratingCount: 3,
        slots: [
          { id: 's-6a', startTime: addDayHourIso(now, 2, 15, 0), isBooked: true, bookedBySessionId: 'BK-1006' },
          { id: 's-6b', startTime: addDayHourIso(now, 5, 14, 0), isBooked: true, bookedBySessionId: 'BK-1007' }
        ]
      },
      {
        id: 'off-7',
        title: 'Conversational Spanish Essentials',
        description: 'Everyday pronunciation, travel dialogues, and natural listening practice.',
        category: 'Languages',
        level: 'Beginner',
        duration: 30,
        cost: 2,
        mentorId: 'm-kabir',
        mentorName: 'Kabir Nair',
        ratingSum: 28.8,
        ratingCount: 6,
        slots: [
          { id: 's-7a', startTime: tPlus26h, isBooked: true, bookedBySessionId: 'BK-1008' },
          { id: 's-7b', startTime: addDayHourIso(now, 4, 17, 30), isBooked: false, bookedBySessionId: null },
          { id: 's-7c', startTime: addDayHourIso(now, 6, 12, 0), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-8',
        title: 'Japanese Hiragana & Everyday Phrases',
        description: 'Read basic kana with confidence and practice polite introductions.',
        category: 'Languages',
        level: 'Intermediate',
        duration: 60,
        cost: 3,
        mentorId: 'm-kabir',
        mentorName: 'Kabir Nair',
        ratingSum: 18.8,
        ratingCount: 4,
        slots: [
          // Intentionally overlaps Aarav's BK-1004 (tPlus75m) to verify overlap block
          { id: 's-8a', startTime: tPlus75m, isBooked: false, bookedBySessionId: null },
          { id: 's-8b', startTime: addDayHourIso(now, 3, 18, 30), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-9',
        title: 'Acoustic Guitar Fingerpicking Basics',
        description: 'Thumb-index patterns, clean chord transitions, and rhythm control.',
        category: 'Music',
        level: 'Beginner',
        duration: 30,
        cost: 2,
        mentorId: 'm-kabir',
        mentorName: 'Kabir Nair',
        ratingSum: 44.1,
        ratingCount: 9,
        slots: [
          { id: 's-9a', startTime: addDayHourIso(now, 1, 19, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-9b', startTime: addDayHourIso(now, 4, 19, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-9c', startTime: addDayHourIso(now, 7, 11, 0), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-10',
        title: 'Music Theory & Chord Progressions',
        description: 'Understand diatonic harmony, inversions, and modal interchange by ear.',
        category: 'Music',
        level: 'Intermediate',
        duration: 60,
        cost: 3,
        mentorId: 'm-kabir',
        mentorName: 'Kabir Nair',
        ratingSum: 13.8,
        ratingCount: 3,
        slots: [
          { id: 's-10a', startTime: addDayHourIso(now, 2, 17, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-10b', startTime: addDayHourIso(now, 5, 18, 0), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-11',
        title: 'Linear Algebra & Eigenvalues Intuition',
        description: 'Visual geometric intuition behind matrices, SVD, and eigen-decomposition.',
        category: 'Academics',
        level: 'Intermediate',
        duration: 60,
        cost: 3,
        mentorId: 'm-meera',
        mentorName: 'Meera Joshi',
        ratingSum: 28.8,
        ratingCount: 6,
        slots: [
          { id: 's-11a', startTime: addDayHourIso(now, 1, 11, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-11b', startTime: addDayHourIso(now, 3, 15, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-11c', startTime: addDayHourIso(now, 6, 10, 0), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-12',
        title: 'Applied Probability & Hypothesis Testing',
        description: 'Distributions, p-values, confidence intervals, and A/B test pitfalls.',
        category: 'Academics',
        level: 'Advanced',
        duration: 60,
        cost: 5,
        mentorId: 'm-meera',
        mentorName: 'Meera Joshi',
        ratingSum: 24.5,
        ratingCount: 5,
        slots: [
          { id: 's-12a', startTime: addDayHourIso(now, 2, 14, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-12b', startTime: addDayHourIso(now, 5, 11, 0), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-13',
        title: 'Notion Second Brain & Study Systems',
        description: 'Organize lecture notes, spaced repetition, and weekly exam sprints.',
        category: 'Productivity',
        level: 'Beginner',
        duration: 30,
        cost: 1,
        mentorId: 'm-meera',
        mentorName: 'Meera Joshi',
        ratingSum: 31.5,
        ratingCount: 7,
        slots: [
          { id: 's-13a', startTime: addDayHourIso(now, 1, 15, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-13b', startTime: addDayHourIso(now, 3, 10, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-13c', startTime: addDayHourIso(now, 6, 16, 30), isBooked: false, bookedBySessionId: null }
        ]
      },
      {
        id: 'off-14',
        title: 'Deep Work & Time-Blocking Blueprint',
        description: 'Design distraction-proof study blocks, weekly reviews, and energy budgets.',
        category: 'Productivity',
        level: 'Advanced',
        duration: 30,
        cost: 1,
        mentorId: 'm-rohan',
        mentorName: 'Rohan Kulkarni',
        ratingSum: 18.8,
        ratingCount: 4,
        slots: [
          { id: 's-14a', startTime: addDayHourIso(now, 2, 9, 30), isBooked: false, bookedBySessionId: null },
          { id: 's-14b', startTime: addDayHourIso(now, 4, 16, 0), isBooked: false, bookedBySessionId: null },
          { id: 's-14c', startTime: addDayHourIso(now, 7, 14, 0), isBooked: false, bookedBySessionId: null }
        ]
      }
    ];

    var sessions = [
      {
        id: 'BK-1001',
        offerId: 'off-1',
        slotId: 's-1a',
        skillTitle: 'TypeScript & Clean Architecture',
        mentorId: 'm-aarav',
        mentorName: 'Aarav Sharma',
        learnerId: 'm-diya',
        learnerName: 'Diya Patel',
        startTime: tMinus90m,
        duration: 60,
        credits: 4,
        status: 'Booked',
        createdAt: tMinus2d,
        completedAt: null,
        cancelledAt: null,
        rating: null,
        ratedAt: null
      },
      {
        id: 'BK-1002',
        offerId: 'off-1',
        slotId: 's-1b',
        skillTitle: 'TypeScript & Clean Architecture',
        mentorId: 'm-aarav',
        mentorName: 'Aarav Sharma',
        learnerId: 'm-kabir',
        learnerName: 'Kabir Nair',
        startTime: tPlus26h,
        duration: 60,
        credits: 4,
        status: 'Booked',
        createdAt: tMinus1d,
        completedAt: null,
        cancelledAt: null,
        rating: null,
        ratedAt: null
      },
      {
        id: 'BK-1003',
        offerId: 'off-3',
        slotId: 's-3a',
        skillTitle: 'Git Workflows & Pull Request Reviews',
        mentorId: 'm-aarav',
        mentorName: 'Aarav Sharma',
        learnerId: 'm-meera',
        learnerName: 'Meera Joshi',
        startTime: tMinus1d,
        duration: 30,
        credits: 1,
        status: 'Completed',
        createdAt: tMinus2d,
        completedAt: addMinutesIso(new Date(tMinus1d), 45),
        cancelledAt: null,
        rating: 5,
        ratedAt: addMinutesIso(new Date(tMinus1d), 60)
      },
      {
        id: 'BK-1004',
        offerId: 'off-4',
        slotId: 's-4a',
        skillTitle: 'Figma Auto-Layout & Design Systems',
        mentorId: 'm-diya',
        mentorName: 'Diya Patel',
        learnerId: 'm-aarav',
        learnerName: 'Aarav Sharma',
        startTime: tPlus75m,
        duration: 60,
        credits: 3,
        status: 'Booked',
        createdAt: tMinus1d,
        completedAt: null,
        cancelledAt: null,
        rating: null,
        ratedAt: null
      },
      {
        id: 'BK-1005',
        offerId: 'off-5',
        slotId: 's-5a',
        skillTitle: 'UI Accessibility & Contrast Audits',
        mentorId: 'm-diya',
        mentorName: 'Diya Patel',
        learnerId: 'm-aarav',
        learnerName: 'Aarav Sharma',
        startTime: tMinus2d,
        duration: 30,
        credits: 2,
        status: 'Completed',
        createdAt: addDayHourIso(now, -3, 12, 0),
        completedAt: addMinutesIso(new Date(tMinus2d), 40),
        cancelledAt: null,
        rating: null,
        ratedAt: null
      },
      {
        id: 'BK-1006',
        offerId: 'off-6',
        slotId: 's-6a',
        skillTitle: 'Motion Prototyping in Figma',
        mentorId: 'm-diya',
        mentorName: 'Diya Patel',
        learnerId: 'm-kabir',
        learnerName: 'Kabir Nair',
        startTime: addDayHourIso(now, 2, 15, 0),
        duration: 60,
        credits: 4,
        status: 'Booked',
        createdAt: tMinus1d,
        completedAt: null,
        cancelledAt: null,
        rating: null,
        ratedAt: null
      },
      {
        id: 'BK-1007',
        offerId: 'off-6',
        slotId: 's-6b',
        skillTitle: 'Motion Prototyping in Figma',
        mentorId: 'm-diya',
        mentorName: 'Diya Patel',
        learnerId: 'm-meera',
        learnerName: 'Meera Joshi',
        startTime: addDayHourIso(now, 5, 14, 0),
        duration: 60,
        credits: 4,
        status: 'Booked',
        createdAt: tMinus1d,
        completedAt: null,
        cancelledAt: null,
        rating: null,
        ratedAt: null
      },
      {
        id: 'BK-1008',
        offerId: 'off-7',
        slotId: 's-7a',
        skillTitle: 'Conversational Spanish Essentials',
        mentorId: 'm-kabir',
        mentorName: 'Kabir Nair',
        learnerId: 'm-aarav',
        learnerName: 'Aarav Sharma',
        startTime: tPlus26h,
        duration: 30,
        credits: 2,
        status: 'Booked',
        createdAt: tMinus90m,
        completedAt: null,
        cancelledAt: null,
        rating: null,
        ratedAt: null
      }
    ];

    // Ledger entries match every booked & completed session exactly
    var ledger = [
      {
        id: 'TX-1001',
        memberId: 'm-aarav',
        type: 'booking',
        amount: -2,
        date: addDayHourIso(now, -3, 12, 0),
        sessionId: 'BK-1005',
        description: 'Booked "UI Accessibility & Contrast Audits" with Diya Patel'
      },
      {
        id: 'TX-1002',
        memberId: 'm-diya',
        type: 'earning',
        amount: 2,
        date: addMinutesIso(new Date(tMinus2d), 40),
        sessionId: 'BK-1005',
        description: 'Completed mentoring "UI Accessibility & Contrast Audits" for Aarav Sharma'
      },
      {
        id: 'TX-1003',
        memberId: 'm-meera',
        type: 'booking',
        amount: -1,
        date: tMinus2d,
        sessionId: 'BK-1003',
        description: 'Booked "Git Workflows & Pull Request Reviews" with Aarav Sharma'
      },
      {
        id: 'TX-1004',
        memberId: 'm-aarav',
        type: 'earning',
        amount: 1,
        date: addMinutesIso(new Date(tMinus1d), 45),
        sessionId: 'BK-1003',
        description: 'Completed mentoring "Git Workflows & Pull Request Reviews" for Meera Joshi'
      },
      {
        id: 'TX-1005',
        memberId: 'm-diya',
        type: 'booking',
        amount: -4,
        date: tMinus2d,
        sessionId: 'BK-1001',
        description: 'Booked "TypeScript & Clean Architecture" with Aarav Sharma'
      },
      {
        id: 'TX-1006',
        memberId: 'm-kabir',
        type: 'booking',
        amount: -4,
        date: tMinus1d,
        sessionId: 'BK-1002',
        description: 'Booked "TypeScript & Clean Architecture" with Aarav Sharma'
      },
      {
        id: 'TX-1007',
        memberId: 'm-aarav',
        type: 'booking',
        amount: -3,
        date: tMinus1d,
        sessionId: 'BK-1004',
        description: 'Booked "Figma Auto-Layout & Design Systems" with Diya Patel'
      },
      {
        id: 'TX-1008',
        memberId: 'm-kabir',
        type: 'booking',
        amount: -4,
        date: tMinus1d,
        sessionId: 'BK-1006',
        description: 'Booked "Motion Prototyping in Figma" with Diya Patel'
      },
      {
        id: 'TX-1009',
        memberId: 'm-meera',
        type: 'booking',
        amount: -4,
        date: tMinus1d,
        sessionId: 'BK-1007',
        description: 'Booked "Motion Prototyping in Figma" with Diya Patel'
      },
      {
        id: 'TX-1010',
        memberId: 'm-aarav',
        type: 'booking',
        amount: -2,
        date: tMinus90m,
        sessionId: 'BK-1008',
        description: 'Booked "Conversational Spanish Essentials" with Kabir Nair'
      }
    ];

    return {
      version: 1,
      activeMemberId: 'm-aarav',
      nextBookingSeq: 1009,
      nextTxSeq: 1011,
      nextOfferSeq: 15,
      nextSlotSeq: 100,
      members: members,
      offers: offers,
      sessions: sessions,
      ledger: ledger
    };
  }

  global.SkillSwapSeed = {
    STORAGE_KEY: STORAGE_KEY,
    ROLL_NUMBER: ROLL_NUMBER,
    STARTING_CREDITS: STARTING_CREDITS,
    MAX_ACTIVE_BOOKINGS: MAX_ACTIVE_BOOKINGS,
    MIN_CREDIT_COST: MIN_CREDIT_COST,
    MAX_CREDIT_COST: MAX_CREDIT_COST,
    TWO_HOURS_MS: TWO_HOURS_MS,
    CATEGORIES: CATEGORIES,
    LEVELS: LEVELS,
    DURATIONS: DURATIONS,
    createSeedState: createSeedState
  };
})(window);
