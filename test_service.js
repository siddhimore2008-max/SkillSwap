var window = this;
var store = {};
window.localStorage = {
  getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
  setItem: function (k, v) { store[k] = String(v); },
  removeItem: function (k) { delete store[k]; }
};

load('/Users/siddhiii/.gemini/antigravity/scratch/skillswap/js/seed.js');
load('/Users/siddhiii/.gemini/antigravity/scratch/skillswap/js/service.js');

var Seed = window.SkillSwapSeed;
var Service = window.SkillSwapService;

function assert(cond, msg) {
  if (!cond) {
    throw new Error('ASSERTION FAILED: ' + msg);
  }
}

function assertAllReconciled(state, label) {
  state.members.forEach(function (m) {
    var summary = Service.getWalletSummary(state, m.id);
    assert(
      summary.balance === m.startingCredits + summary.ledgerSum,
      label + ' reconciliation failed for ' + m.name
    );
    assert(m.startingCredits === 10, 'Starting credits must be 10');
  });
}

var now = new Date('2026-12-14T14:30:00.000Z');
var state = Seed.createSeedState(now);
Service.saveState(state);

assert(state.offers.length === 14, 'Expected 14 seeded offers, got ' + state.offers.length);
assertAllReconciled(state, 'initial seed');

// Verify Fully Booked offer off-6
var off6Stats = Service.getOfferStats(state.offers.find(function (o) { return o.id === 'off-6'; }), now);
assert(off6Stats.openSlots === 0, 'off-6 should be Fully Booked (0 open slots)');

// Verify combined filters & sorting
var progInter = Service.queryOffers(state, { search: 'Aarav', category: 'Programming', level: 'Intermediate', sortBy: 'cost-desc' }, now);
assert(progInter.length === 1 && progInter[0].offer.id === 'off-1', 'Combined filter failed');

// Verify Block 5: Self-booking
var rSelf = Service.bookSession(state, { offerId: 'off-2', slotId: 's-2a', learnerId: 'm-aarav' }, now);
assert(!rSelf.ok && rSelf.code === 'SELF_BOOKING', 'Expected SELF_BOOKING block');

// Verify Block 2: Taken slot and Past slot
var rTaken = Service.bookSession(state, { offerId: 'off-4', slotId: 's-4a', learnerId: 'm-rohan' }, now);
assert(!rTaken.ok && rTaken.code === 'SLOT_UNAVAILABLE', 'Expected SLOT_UNAVAILABLE for taken slot');
var rPast = Service.bookSession(state, { offerId: 'off-4', slotId: 's-4b', learnerId: 'm-rohan' }, new Date('2030-01-01T00:00:00.000Z'));
assert(!rPast.ok && rPast.code === 'SLOT_UNAVAILABLE', 'Expected SLOT_UNAVAILABLE for past slot');

// Verify Block 4: Overlapping booked session (Aarav has BK-1004 at now+75m, s-8a is at now+75m)
var rOverlap = Service.bookSession(state, { offerId: 'off-8', slotId: 's-8a', learnerId: 'm-aarav' }, now);
assert(!rOverlap.ok && rOverlap.code === 'TIME_OVERLAP', 'Expected TIME_OVERLAP block');

// Verify Block 1: Insufficient credits (Aarav has 4 credits, off-12 costs 5)
var rLow = Service.bookSession(state, { offerId: 'off-12', slotId: 's-12a', learnerId: 'm-aarav' }, now);
assert(!rLow.ok && rLow.code === 'INSUFFICIENT_CREDITS', 'Expected INSUFFICIENT_CREDITS block');

// Verify valid booking (Aarav books off-9 s-9a cost 2 -> balance becomes 2, active bookings becomes 3)
var rBook = Service.bookSession(state, { offerId: 'off-9', slotId: 's-9a', learnerId: 'm-aarav' }, now);
assert(rBook.ok && rBook.session.id.indexOf('BK-') === 0, 'Expected valid booking');
state = rBook.state;
assert(Service.getMemberBalance(state, 'm-aarav') === 2, 'Expected balance 2 after booking');
assertAllReconciled(state, 'after valid booking');

// Verify Block 3: Max 3 active bookings (Aarav now has 3 active bookings, trying off-13 cost 1 fails)
var rMax = Service.bookSession(state, { offerId: 'off-13', slotId: 's-13a', learnerId: 'm-aarav' }, now);
assert(!rMax.ok && rMax.code === 'MAX_BOOKINGS_REACHED', 'Expected MAX_BOOKINGS_REACHED block');

// Verify Cancel < 2 hours (BK-1004 cost 3 at now+75m -> floor(3*0.5) = 1 refund)
var rCancelHalf = Service.cancelSession(state, { sessionId: 'BK-1004', actorId: 'm-aarav' }, now);
assert(rCancelHalf.ok && rCancelHalf.refundAmount === 1, 'Expected 50% rounded down refund = 1');
state = rCancelHalf.state;
assert(Service.getMemberBalance(state, 'm-aarav') === 3, 'Expected balance 3 after 1cr refund');
assertAllReconciled(state, 'after <2h cancel');

// Verify Cancel >= 2 hours (BK-1008 cost 2 at now+26h -> 100% = 2 refund)
var rCancelFull = Service.cancelSession(state, { sessionId: 'BK-1008', actorId: 'm-aarav' }, now);
assert(rCancelFull.ok && rCancelFull.refundAmount === 2, 'Expected 100% refund = 2');
state = rCancelFull.state;
assert(Service.getMemberBalance(state, 'm-aarav') === 5, 'Expected balance 5 after 2cr refund');

// Block cancelling already Cancelled or Completed
assert(!Service.cancelSession(state, { sessionId: 'BK-1008', actorId: 'm-aarav' }, now).ok, 'Block re-cancel');
assert(!Service.cancelSession(state, { sessionId: 'BK-1005', actorId: 'm-aarav' }, now).ok, 'Block cancel completed');

// Verify Rating once on Completed session BK-1005
var rRate = Service.rateSession(state, { sessionId: 'BK-1005', learnerId: 'm-aarav', rating: 5 }, now);
assert(rRate.ok, 'Expected valid rating on BK-1005');
state = rRate.state;
assert(!Service.rateSession(state, { sessionId: 'BK-1005', learnerId: 'm-aarav', rating: 4 }, now).ok, 'Block duplicate rating');
assert(!Service.rateSession(state, { sessionId: 'BK-1008', learnerId: 'm-aarav', rating: 4 }, now).ok, 'Block rating cancelled');

// Verify Mentor Desk: Create Offer validation & success
assert(!Service.createOffer(state, { mentorId: 'm-rohan', title: 'X', category: 'Music', level: 'Beginner', duration: 30, cost: 2, slots: [new Date(now.getTime() + 86400000).toISOString()] }, now).ok, 'Reject short title');
assert(!Service.createOffer(state, { mentorId: 'm-rohan', title: 'Valid Skill', category: 'Music', level: 'Beginner', duration: 45, cost: 2, slots: [new Date(now.getTime() + 86400000).toISOString()] }, now).ok, 'Reject invalid duration');
assert(!Service.createOffer(state, { mentorId: 'm-rohan', title: 'Valid Skill', category: 'Music', level: 'Beginner', duration: 30, cost: 6, slots: [new Date(now.getTime() + 86400000).toISOString()] }, now).ok, 'Reject invalid cost');
assert(!Service.createOffer(state, { mentorId: 'm-rohan', title: 'Valid Skill', category: 'Music', level: 'Beginner', duration: 30, cost: 3, slots: [] }, now).ok, 'Reject empty slots');
assert(!Service.createOffer(state, { mentorId: 'm-rohan', title: 'Valid Skill', category: 'Music', level: 'Beginner', duration: 30, cost: 3, slots: [new Date(now.getTime() - 60000).toISOString()] }, now).ok, 'Reject past slot');

var rCreate = Service.createOffer(state, { mentorId: 'm-rohan', title: 'SQL Query Tuning', category: 'Programming', level: 'Intermediate', duration: 60, cost: 3, slots: [new Date(now.getTime() + 86400000).toISOString()] }, now);
assert(rCreate.ok && rCreate.state.offers.length === 15, 'Expected offer created');
state = rCreate.state;

// Verify Mentor Desk: Mark Completed (BK-1001 started 90m ago -> succeeds; BK-1002 starts in 26h -> blocked)
assert(!Service.completeSession(state, { sessionId: 'BK-1002', mentorId: 'm-aarav' }, now).ok, 'Block completing before start time');
var rComp = Service.completeSession(state, { sessionId: 'BK-1001', mentorId: 'm-aarav' }, now);
assert(rComp.ok && Service.getMemberBalance(rComp.state, 'm-aarav') === 9, 'Expected +4 earning to Aarav (5 -> 9)');
state = rComp.state;
assert(!Service.completeSession(state, { sessionId: 'BK-1008', mentorId: 'm-kabir' }, now).ok, 'Block completing cancelled session');
assertAllReconciled(state, 'final');

print('ALL SERVICE TESTS PASSED');
