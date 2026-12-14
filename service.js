(function (global) {
  'use strict';

  var Seed = global.SkillSwapSeed;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getNow(nowInput) {
    return nowInput instanceof Date ? nowInput : new Date();
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(Seed.STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (
          parsed &&
          Array.isArray(parsed.members) &&
          Array.isArray(parsed.offers) &&
          Array.isArray(parsed.sessions) &&
          Array.isArray(parsed.ledger)
        ) {
          return parsed;
        }
      }
    } catch (err) {
      // Fall back to fresh seed state if localStorage is unavailable or corrupt
    }
    var fresh = Seed.createSeedState(new Date());
    saveState(fresh);
    return fresh;
  }

  function saveState(state) {
    try {
      global.localStorage.setItem(Seed.STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      // Ignore quota errors in restricted environments
    }
    return state;
  }

  function resetDemoState() {
    var fresh = Seed.createSeedState(new Date());
    saveState(fresh);
    return fresh;
  }

  function switchMember(state, memberId) {
    var exists = state.members.some(function (m) {
      return m.id === memberId;
    });
    if (!exists) {
      return { ok: false, error: 'Selected member was not found.' };
    }
    var next = clone(state);
    next.activeMemberId = memberId;
    saveState(next);
    return { ok: true, state: next };
  }

  function getMember(state, memberId) {
    return state.members.find(function (m) {
      return m.id === memberId;
    }) || null;
  }

  function getActiveMember(state) {
    return getMember(state, state.activeMemberId) || state.members[0];
  }

  function getMemberLedger(state, memberId) {
    return state.ledger
      .filter(function (entry) {
        return entry.memberId === memberId;
      })
      .slice()
      .sort(function (a, b) {
        var diff = new Date(b.date).getTime() - new Date(a.date).getTime();
        if (diff !== 0) return diff;
        return b.id.localeCompare(a.id);
      });
  }

  function getMemberBalance(state, memberId) {
    var member = getMember(state, memberId);
    if (!member) return 0;
    var ledgerSum = state.ledger.reduce(function (sum, entry) {
      return entry.memberId === memberId ? sum + entry.amount : sum;
    }, 0);
    return member.startingCredits + ledgerSum;
  }

  function getWalletSummary(state, memberId) {
    var member = getMember(state, memberId);
    var startingCredits = member ? member.startingCredits : Seed.STARTING_CREDITS;
    var entries = getMemberLedger(state, memberId);
    var ledgerSum = 0;
    var totalSpent = 0;
    var totalRefunded = 0;
    var totalEarned = 0;

    entries.forEach(function (entry) {
      ledgerSum += entry.amount;
      if (entry.type === 'booking') {
        totalSpent += Math.abs(entry.amount);
      } else if (entry.type === 'refund') {
        totalRefunded += entry.amount;
      } else if (entry.type === 'earning') {
        totalEarned += entry.amount;
      }
    });

    return {
      startingCredits: startingCredits,
      ledgerSum: ledgerSum,
      balance: startingCredits + ledgerSum,
      totalSpent: totalSpent,
      totalRefunded: totalRefunded,
      totalEarned: totalEarned,
      entries: entries
    };
  }

  function getOfferStats(offer, nowInput) {
    var nowMs = getNow(nowInput).getTime();
    var sortedSlots = offer.slots.slice().sort(function (a, b) {
      return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    });
    var openSlotList = sortedSlots.filter(function (slot) {
      return !slot.isBooked && new Date(slot.startTime).getTime() > nowMs;
    });
    var avgRating = offer.ratingCount > 0
      ? Number((offer.ratingSum / offer.ratingCount).toFixed(1))
      : 0;

    return {
      avgRating: avgRating,
      ratingCount: offer.ratingCount,
      openSlots: openSlotList.length,
      openSlotList: openSlotList,
      allSlots: sortedSlots
    };
  }

  function queryOffers(state, filters, nowInput) {
    var now = getNow(nowInput);
    var search = (filters && filters.search ? filters.search : '').trim().toLowerCase();
    var category = (filters && filters.category) || 'All';
    var level = (filters && filters.level) || 'All';
    var sortBy = (filters && filters.sortBy) || 'rating-desc';

    var enriched = state.offers.map(function (offer) {
      return {
        offer: offer,
        stats: getOfferStats(offer, now)
      };
    });

    var filtered = enriched.filter(function (item) {
      var o = item.offer;
      if (category !== 'All' && o.category !== category) return false;
      if (level !== 'All' && o.level !== level) return false;
      if (search) {
        var inTitle = o.title.toLowerCase().indexOf(search) !== -1;
        var inMentor = o.mentorName.toLowerCase().indexOf(search) !== -1;
        if (!inTitle && !inMentor) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      if (sortBy === 'rating-desc') {
        if (b.stats.avgRating !== a.stats.avgRating) {
          return b.stats.avgRating - a.stats.avgRating;
        }
        return b.stats.openSlots - a.stats.openSlots;
      }
      if (sortBy === 'rating-asc') {
        if (a.stats.avgRating !== b.stats.avgRating) {
          return a.stats.avgRating - b.stats.avgRating;
        }
        return a.offer.cost - b.offer.cost;
      }
      if (sortBy === 'cost-asc') {
        if (a.offer.cost !== b.offer.cost) {
          return a.offer.cost - b.offer.cost;
        }
        return b.stats.avgRating - a.stats.avgRating;
      }
      if (sortBy === 'cost-desc') {
        if (b.offer.cost !== a.offer.cost) {
          return b.offer.cost - a.offer.cost;
        }
        return b.stats.avgRating - a.stats.avgRating;
      }
      return 0;
    });

    return filtered;
  }

  function getActiveLearnerBookings(state, learnerId) {
    return state.sessions.filter(function (s) {
      return s.learnerId === learnerId && s.status === 'Booked';
    });
  }

  function slotsOverlap(startMsA, durationMinA, startMsB, durationMinB) {
    var endMsA = startMsA + durationMinA * 60 * 1000;
    var endMsB = startMsB + durationMinB * 60 * 1000;
    return startMsA < endMsB && startMsB < endMsA;
  }

  function bookSession(state, params, nowInput) {
    var now = getNow(nowInput);
    var offerId = params.offerId;
    var slotId = params.slotId;
    var learnerId = params.learnerId;

    var next = clone(state);
    var learner = getMember(next, learnerId);
    if (!learner) {
      return { ok: false, code: 'INVALID_LEARNER', error: 'Active member not found.' };
    }

    var offer = next.offers.find(function (o) {
      return o.id === offerId;
    });
    if (!offer) {
      return { ok: false, code: 'OFFER_NOT_FOUND', error: 'Skill offer not found.' };
    }

    // Rule 5: Prevent self-booking
    if (offer.mentorId === learnerId) {
      return {
        ok: false,
        code: 'SELF_BOOKING',
        error: 'You cannot book your own skill offer.'
      };
    }

    var slot = offer.slots.find(function (s) {
      return s.id === slotId;
    });
    if (!slot) {
      return {
        ok: false,
        code: 'SLOT_NOT_FOUND',
        error: 'Please select a valid time slot before booking.'
      };
    }

    // Rule 2: Slot is already taken or in the past (slotStart <= now)
    var slotStartMs = new Date(slot.startTime).getTime();
    if (slot.isBooked || slotStartMs <= now.getTime()) {
      return {
        ok: false,
        code: 'SLOT_UNAVAILABLE',
        error: 'This time slot is already taken or in the past.'
      };
    }

    // Rule 3: Learner already has 3 active (Booked) bookings
    var activeBookings = getActiveLearnerBookings(next, learnerId);
    if (activeBookings.length >= Seed.MAX_ACTIVE_BOOKINGS) {
      return {
        ok: false,
        code: 'MAX_BOOKINGS_REACHED',
        error: 'Booking blocked: you already have 3 active (Booked) sessions.'
      };
    }

    // Rule 4: Learner already has another Booked session overlapping that time slot
    var conflictingSession = activeBookings.find(function (existing) {
      return slotsOverlap(
        slotStartMs,
        offer.duration,
        new Date(existing.startTime).getTime(),
        existing.duration
      );
    });
    if (conflictingSession) {
      return {
        ok: false,
        code: 'TIME_OVERLAP',
        error:
          'Schedule conflict: this slot overlaps with your booked session "' +
          conflictingSession.skillTitle +
          '" (' +
          conflictingSession.id +
          ').'
      };
    }

    // Rule 1: Learner does not have enough credits (balance < cost)
    var balance = getMemberBalance(next, learnerId);
    if (balance < offer.cost) {
      return {
        ok: false,
        code: 'INSUFFICIENT_CREDITS',
        error:
          'Insufficient credits: this session costs ' +
          offer.cost +
          ' credits, but your balance is ' +
          balance +
          ' credits.'
      };
    }

    var bookingId = 'BK-' + next.nextBookingSeq;
    next.nextBookingSeq += 1;

    var txId = 'TX-' + next.nextTxSeq;
    next.nextTxSeq += 1;

    slot.isBooked = true;
    slot.bookedBySessionId = bookingId;

    var session = {
      id: bookingId,
      offerId: offer.id,
      slotId: slot.id,
      skillTitle: offer.title,
      mentorId: offer.mentorId,
      mentorName: offer.mentorName,
      learnerId: learner.id,
      learnerName: learner.name,
      startTime: slot.startTime,
      duration: offer.duration,
      credits: offer.cost,
      status: 'Booked',
      createdAt: now.toISOString(),
      completedAt: null,
      cancelledAt: null,
      rating: null,
      ratedAt: null
    };

    var ledgerEntry = {
      id: txId,
      memberId: learner.id,
      type: 'booking',
      amount: -offer.cost,
      date: now.toISOString(),
      sessionId: bookingId,
      description: 'Booked "' + offer.title + '" with ' + offer.mentorName
    };

    next.sessions.push(session);
    next.ledger.push(ledgerEntry);
    saveState(next);

    return {
      ok: true,
      state: next,
      session: session,
      ledgerEntry: ledgerEntry
    };
  }

  function cancelSession(state, params, nowInput) {
    var now = getNow(nowInput);
    var sessionId = params.sessionId;
    var actorId = params.actorId;

    var next = clone(state);
    var session = next.sessions.find(function (s) {
      return s.id === sessionId;
    });

    if (!session) {
      return { ok: false, error: 'Session not found.' };
    }

    if (session.learnerId !== actorId) {
      return { ok: false, error: 'Only the learner who booked this session can cancel it.' };
    }

    if (session.status !== 'Booked') {
      return {
        ok: false,
        error: 'Cannot cancel: session ' + session.id + ' is already ' + session.status + '.'
      };
    }

    var msUntilStart = new Date(session.startTime).getTime() - now.getTime();
    var isFullRefund = msUntilStart >= Seed.TWO_HOURS_MS;
    var refundAmount = isFullRefund
      ? session.credits
      : Math.floor(session.credits * 0.5);

    var policyLabel = isFullRefund
      ? '100% refund (>= 2 hours notice)'
      : '50% refund rounded down (< 2 hours notice)';

    // Reopen the slot
    var offer = next.offers.find(function (o) {
      return o.id === session.offerId;
    });
    if (offer) {
      var slot = offer.slots.find(function (sl) {
        return sl.id === session.slotId;
      });
      if (slot) {
        slot.isBooked = false;
        slot.bookedBySessionId = null;
      }
    }

    session.status = 'Cancelled';
    session.cancelledAt = now.toISOString();

    var txId = 'TX-' + next.nextTxSeq;
    next.nextTxSeq += 1;

    var ledgerEntry = {
      id: txId,
      memberId: session.learnerId,
      type: 'refund',
      amount: refundAmount,
      date: now.toISOString(),
      sessionId: session.id,
      description: 'Refund (' + policyLabel + ') for "' + session.skillTitle + '"'
    };

    next.ledger.push(ledgerEntry);
    saveState(next);

    return {
      ok: true,
      state: next,
      session: session,
      refundAmount: refundAmount,
      policyLabel: policyLabel,
      ledgerEntry: ledgerEntry
    };
  }

  function rateSession(state, params, nowInput) {
    var now = getNow(nowInput);
    var sessionId = params.sessionId;
    var learnerId = params.learnerId;
    var rating = Number(params.rating);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { ok: false, error: 'Please choose a rating between 1 and 5.' };
    }

    var next = clone(state);
    var session = next.sessions.find(function (s) {
      return s.id === sessionId;
    });

    if (!session) {
      return { ok: false, error: 'Session not found.' };
    }

    if (session.learnerId !== learnerId) {
      return { ok: false, error: 'Only the learner can rate this session.' };
    }

    if (session.status !== 'Completed') {
      return {
        ok: false,
        error: 'Only Completed sessions can be rated.'
      };
    }

    if (session.rating !== null && session.rating !== undefined) {
      return {
        ok: false,
        error: 'You have already rated session ' + session.id + ' (' + session.rating + '/5).'
      };
    }

    var offer = next.offers.find(function (o) {
      return o.id === session.offerId;
    });
    if (!offer) {
      return { ok: false, error: 'Related skill offer was not found.' };
    }

    session.rating = rating;
    session.ratedAt = now.toISOString();
    offer.ratingSum = Number((offer.ratingSum + rating).toFixed(2));
    offer.ratingCount += 1;

    saveState(next);

    return {
      ok: true,
      state: next,
      session: session,
      offer: offer
    };
  }

  function createOffer(state, payload, nowInput) {
    var now = getNow(nowInput);
    var next = clone(state);
    var mentor = getMember(next, payload.mentorId);
    if (!mentor) {
      return { ok: false, error: 'Mentor account not found.' };
    }

    var title = (payload.title || '').trim();
    if (title.length < 3) {
      return { ok: false, error: 'Skill title must be at least 3 characters long.' };
    }

    var description = (payload.description || '').trim();
    if (!description) {
      description = 'Interactive 1-on-1 peer mentoring session on ' + title + '.';
    }

    if (Seed.CATEGORIES.indexOf(payload.category) === -1) {
      return { ok: false, error: 'Please select a valid skill category.' };
    }

    if (Seed.LEVELS.indexOf(payload.level) === -1) {
      return { ok: false, error: 'Please select a valid skill level.' };
    }

    var duration = Number(payload.duration);
    if (Seed.DURATIONS.indexOf(duration) === -1) {
      return { ok: false, error: 'Session duration must be 30 or 60 minutes.' };
    }

    var cost = Number(payload.cost);
    if (!Number.isInteger(cost) || cost < Seed.MIN_CREDIT_COST || cost > Seed.MAX_CREDIT_COST) {
      return { ok: false, error: 'Credit cost must be an integer between 1 and 5 credits.' };
    }

    var rawSlots = Array.isArray(payload.slots) ? payload.slots : [];
    if (rawSlots.length === 0) {
      return { ok: false, error: 'Please add at least one future time slot.' };
    }

    var seenMs = {};
    var parsedSlots = [];
    for (var i = 0; i < rawSlots.length; i += 1) {
      var d = new Date(rawSlots[i]);
      if (isNaN(d.getTime())) {
        return { ok: false, error: 'One of the entered time slots is not a valid date/time.' };
      }
      if (d.getTime() <= now.getTime()) {
        return { ok: false, error: 'All offer time slots must be in the future.' };
      }
      if (seenMs[d.getTime()]) {
        return { ok: false, error: 'Duplicate time slots are not allowed on the same offer.' };
      }
      seenMs[d.getTime()] = true;
      parsedSlots.push({
        id: 's-' + next.nextSlotSeq,
        startTime: d.toISOString(),
        isBooked: false,
        bookedBySessionId: null
      });
      next.nextSlotSeq += 1;
    }

    parsedSlots.sort(function (a, b) {
      return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    });

    var offerId = 'off-' + next.nextOfferSeq;
    next.nextOfferSeq += 1;

    var newOffer = {
      id: offerId,
      title: title,
      description: description,
      category: payload.category,
      level: payload.level,
      duration: duration,
      cost: cost,
      mentorId: mentor.id,
      mentorName: mentor.name,
      ratingSum: 0,
      ratingCount: 0,
      slots: parsedSlots
    };

    next.offers.unshift(newOffer);
    saveState(next);

    return {
      ok: true,
      state: next,
      offer: newOffer
    };
  }

  function completeSession(state, params, nowInput) {
    var now = getNow(nowInput);
    var sessionId = params.sessionId;
    var mentorId = params.mentorId;

    var next = clone(state);
    var session = next.sessions.find(function (s) {
      return s.id === sessionId;
    });

    if (!session) {
      return { ok: false, error: 'Session not found.' };
    }

    if (session.mentorId !== mentorId) {
      return { ok: false, error: 'Only the mentor who owns this session can mark it completed.' };
    }

    if (session.status === 'Cancelled') {
      return {
        ok: false,
        error: 'Cannot complete session ' + session.id + ' because it was Cancelled.'
      };
    }

    if (session.status === 'Completed') {
      return {
        ok: false,
        error: 'Session ' + session.id + ' is already Completed.'
      };
    }

    if (session.status !== 'Booked') {
      return { ok: false, error: 'Only Booked sessions can be marked Completed.' };
    }

    var startMs = new Date(session.startTime).getTime();
    if (now.getTime() < startMs) {
      return {
        ok: false,
        error:
          'Cannot mark session ' +
          session.id +
          ' completed before its start time.'
      };
    }

    session.status = 'Completed';
    session.completedAt = now.toISOString();

    var txId = 'TX-' + next.nextTxSeq;
    next.nextTxSeq += 1;

    var ledgerEntry = {
      id: txId,
      memberId: session.mentorId,
      type: 'earning',
      amount: session.credits,
      date: now.toISOString(),
      sessionId: session.id,
      description:
        'Completed mentoring "' +
        session.skillTitle +
        '" for ' +
        session.learnerName
    };

    next.ledger.push(ledgerEntry);
    saveState(next);

    return {
      ok: true,
      state: next,
      session: session,
      ledgerEntry: ledgerEntry
    };
  }

  function getLearnerSessions(state, learnerId) {
    return state.sessions
      .filter(function (s) {
        return s.learnerId === learnerId;
      })
      .slice()
      .sort(function (a, b) {
        return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
      });
  }

  function getMentorBookings(state, mentorId) {
    return state.sessions
      .filter(function (s) {
        return s.mentorId === mentorId;
      })
      .slice()
      .sort(function (a, b) {
        return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
      });
  }

  function getMentorOffers(state, mentorId) {
    return state.offers.filter(function (o) {
      return o.mentorId === mentorId;
    });
  }

  global.SkillSwapService = {
    loadState: loadState,
    saveState: saveState,
    resetDemoState: resetDemoState,
    switchMember: switchMember,
    getMember: getMember,
    getActiveMember: getActiveMember,
    getMemberLedger: getMemberLedger,
    getMemberBalance: getMemberBalance,
    getWalletSummary: getWalletSummary,
    getOfferStats: getOfferStats,
    queryOffers: queryOffers,
    getActiveLearnerBookings: getActiveLearnerBookings,
    slotsOverlap: slotsOverlap,
    bookSession: bookSession,
    cancelSession: cancelSession,
    rateSession: rateSession,
    createOffer: createOffer,
    completeSession: completeSession,
    getLearnerSessions: getLearnerSessions,
    getMentorBookings: getMentorBookings,
    getMentorOffers: getMentorOffers
  };
})(window);
