'use strict';
const photos = require('../gui/public/photos/credits.json');
const registrations = require('./registration.json');
const { place, settle, release } = require('../src/holds.cjs');
const colourCodes = {
  White: 'WHI',
  Grey: 'GRY',
  Silver: 'SIL',
  Red: 'RED',
  Blue: 'BLU',
  Black: 'BLK',
};
const specs = {
  'M3 LR': ['Model 3', 'Long Range'],
  'M3 RWD': ['Model 3', 'Rear-Wheel Drive'],
  'M3 PRF': ['Model 3', 'Performance'],
  'MY LR': ['Model Y', 'Long Range'],
  'MY RWD': ['Model Y', 'Rear-Wheel Drive'],
  'MY PRF': ['Model Y', 'Performance'],
};
function vintage(date) {
  // Never treat monthly aggregates as individual cars or as a feed of today's stock.
  const available = new Set(
    registrations.sources.filter((s) => s.resource_created.slice(0, 10) < date).map((s) => s.month),
  );
  return registrations.rows
    .filter((r) => available.has(r[0]) && Object.hasOwn(specs, r[2]) && r[5] > 0)
    .reverse();
}
function build(date = '2026-11-17', variant = 1) {
  const noon = new Date(date + 'T00:00:00Z');
  const hour = +new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Sydney',
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(noon);
  const at = (min) => new Date(+noon + ((10 - hour) * 60 + min) * 60000).toISOString();
  const now = at(11),
    pool = vintage(date),
    basis = [];
  const order =
    variant === 3
      ? null
      : {
          order_id: 'ORD-' + date.replaceAll('-', ''),
          description: 'Original vehicle order',
          status: 'active',
        };
  const buyer = 'buyer-lee';
  const listings = Object.entries(photos).map(([photo, { model, colour }], i) => {
    const listing_id = 'F' + String(i + 1).padStart(2, '0');
    const trim = ['Long Range', 'Rear-Wheel Drive', 'Performance'][(i + variant) % 3];
    const candidate = pool.find(
      (r) =>
        specs[r[2]][0] === model &&
        specs[r[2]][1] === trim &&
        r[3] === colourCodes[colour] &&
        r[4] <= +date.slice(0, 4) &&
        r[4] >= +date.slice(0, 4) - 1,
    );
    const year = candidate?.[4] || +date.slice(0, 4) - (i % 2);
    basis.push({
      listing_id,
      configuration: candidate ? 'mixed' : 'synthetic',
      month: candidate?.[0] || null,
      line: candidate?.[1] || null,
    });
    const seats = model === 'Model Y' && (i % 4 === 2 || i === 4) ? 7 : 5;
    const location =
      seats === 7 && i < 12
        ? 'Parramatta'
        : ['Alexandria', 'Parramatta', 'Chatswood'][(i + variant) % 3];
    const price =
      (model === 'Model Y' ? 55800 : 48700) +
      ((i * 7 + variant * 3 + noon.getUTCMonth()) % 19) * 550;
    const publish_at = at(
      i === 23 ? 15 + variant : i === 2 ? 9 : i === 0 ? 0 : -30 - ((i + variant) % 20),
    );
    const offer = {
      offer_id: listing_id + '-cash',
      account_id: buyer,
      route: 'independent',
      order_id: null,
      opens_at: publish_at,
      cutoff: at(i === 0 ? 12 : i === 2 ? 20 : 54 + variant),
      expires_at: at(120 + (i % 5)),
      receipt_minutes: i === 0 ? 2 : i === 1 ? 1 : 3 + (i % 4),
      discount: 500 + (i % 4) * 250,
      installation_credit: 0,
      freeze: [200, 150, 300, 100, 50][i % 5],
      refund:
        i % 3 === 2
          ? 'No separate refund guarantee. Frozen funds return on release or expiry.'
          : 'Full temporary freeze returned on release or expiry.',
      terms_at_release: i % 2 === 1,
    };
    const offers = [offer];
    if (order)
      offers.push({
        ...offer,
        offer_id: listing_id + '-order',
        route: 'existing_order',
        order_id: order.order_id,
        discount: 0,
        installation_credit: i % 2 ? 850 : 1400,
        freeze: 0,
        refund:
          'No new payment. Original order fee unchanged. Credit requires installation approval.',
      });
    return {
      listing_id,
      vin: 'SYD' + date.replaceAll('-', '') + String(variant) + String(i + 1).padStart(5, '0'),
      model,
      trim,
      colour,
      year,
      seats,
      condition: i % 3 === 0 ? 'demonstrator' : 'new',
      location,
      photo,
      price,
      delivery_at: at(1440 * (2 + ((i * 7 + variant) % 13))),
      publish_at,
      offers,
    };
  });
  if (variant === 2) {
    const first = listings[0];
    listings.push({
      ...first,
      listing_id: 'F25',
      publish_at: at(6),
      price: first.price + 500,
      offers: first.offers.map((o) => ({
        ...o,
        opens_at: at(6),
        offer_id: o.offer_id.replace('F01', 'F25'),
      })),
    });
    basis.push({ ...basis[0], listing_id: 'F25' });
  }
  const data = {
    account_id: buyer,
    owner_person_id: 'person-lee',
    opening_balance: variant === 1 ? 500 : 600 + variant * 100,
    order,
    listings,
    holds: [],
    ledger: [],
    settled_at: now,
  };
  if (variant === 1) {
    place(data, listings[1], 'F02-cash', at(3));
    place(data, listings[0], 'F01-cash', at(10));
  }
  if (variant === 3) {
    place(data, listings[3], 'F04-cash', at(1));
    settle(data, at(9));
    release(data, 'H1', at(9));
  }
  settle(data, now);
  return { date, variant, now, data, basis };
}
function* episodes() {
  for (let month = 0; month < 24; month++)
    for (let i = 0; i < 4; i++) {
      const date =
        i === 3
          ? new Date(Date.UTC(2025, month + 1, 0))
          : new Date(Date.UTC(2025, month, [1, 9, 17][i]));
      yield build(date.toISOString().slice(0, 10), i);
    }
}
if (require.main === module)
  console.log(JSON.stringify(build(process.argv[2], Number(process.argv[3] ?? 1)), null, 2));
module.exports = { build, episodes };
