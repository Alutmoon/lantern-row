// Lantern Row — Night Market Tycoon: tuning and constants.
// All money is in coins ($). A day lasts DAY_SECONDS of real time at 1x speed.
export const STEP = 1 / 60;
export const DAY_SECONDS = 75;
export const TOTAL_DAYS = 14;
export const START_CASH = 350;
export const WIN_NET_WORTH = 2500;
export const DAILY_RENT = 15;
export const STAFF_WAGE = 25;
export const BEST_KEY = 'lantern-row-best-worth';

// The plaza: 3 x 3 buildable plots, drawn on a 1280 x 720 stage.
export const STAGE = { width: 1280, height: 720 };
export const PLOT = { cols: 3, rows: 3, x: 330, y: 150, w: 190, h: 130, gapX: 26, gapY: 22 };
export const GATE = { x: 640, y: 700 };

// Six stall types. price = build cost, serve = seconds to serve one customer,
// ticket = coins per sale, appeal = how strongly customers prefer it,
// upkeep = coins charged every morning, colour = awning colour.
export const BUILDINGS = {
  noodle:  { name: 'Noodle Cart',   short: 'Noodles', price: 60,  serve: 3.0, ticket: 3, appeal: 1.00, upkeep: 4,  colour: '#e4572e', roof: '#f4a259', desc: 'Fast, cheap, always a queue.' },
  sweet:   { name: 'Sweet Stand',   short: 'Sweets',  price: 90,  serve: 3.5, ticket: 4, appeal: 1.05, upkeep: 5,  colour: '#e56b8c', roof: '#f7a8b8', desc: 'Candied fruit and honey cakes.' },
  toy:     { name: 'Toy Stall',     short: 'Toys',    price: 120, serve: 4.0, ticket: 5, appeal: 1.10, upkeep: 6,  colour: '#4d96ff', roof: '#8fc1ff', desc: 'Wooden toys, kites and tops.' },
  tea:     { name: 'Tea House',     short: 'Tea',     price: 150, serve: 5.0, ticket: 6, appeal: 1.25, upkeep: 8,  colour: '#2e933c', roof: '#7bc47f', desc: 'Slow brews, patient big spenders.' },
  lantern: { name: 'Lantern Shop',  short: 'Lanterns',price: 220, serve: 4.5, ticket: 8, appeal: 1.35, upkeep: 10, colour: '#f2b705', roof: '#ffd94d', desc: 'Paper lanterns that light the row.' },
  stage:   { name: 'Music Stage',   short: 'Stage',   price: 350, serve: 0,   ticket: 0, appeal: 0,    upkeep: 15, colour: '#7b2fbe', roof: '#b388eb', desc: 'Buskers draw +45% more visitors.' },
};
export const BUILD_ORDER = ['noodle', 'sweet', 'toy', 'tea', 'lantern', 'stage'];

export const UPGRADE_COST = 150;      // per stall, once: +60% ticket, -25% serve time
export const UPGRADE_TICKET_MULT = 1.6;
export const UPGRADE_SERVE_MULT = 0.75;
export const STAGE_FOOTFALL_MULT = 1.45;
export const STAFF_SERVE_MULT = 0.5;  // a hired hand halves serve time
export const MAX_QUEUE = 4;           // customers waiting at one stall

// Footfall: visitors per second at fame 0, scaled by fame, stage and the day's event.
export const BASE_FOOTFALL = 0.34;
export const FAME_FOOTFALL_PER_POINT = 0.004;
export const FAME_PER_HAPPY = 0.6;
export const FAME_PER_ANGRY = -1.5;
export const FAME_PER_LANTERN = 0.02; // per second, each lit lantern shop

export const PATIENCE = 26;           // seconds a customer waits before storming off
export const TIP_CHANCE = 0.18;
export const TIP_MULT = 0.5;

export const EVENTS = [
  { id: 'festival', name: 'Lantern Festival', text: 'Festival night! The crowds pour in.', mult: 1.6, weight: 3 },
  { id: 'rain',     name: 'Rainy Night',      text: 'Drizzle keeps half the town home.', mult: 0.6, weight: 2 },
  { id: 'critic',   name: 'Food Critic',      text: 'A critic is in town — serve fast for a big tip!', mult: 1.0, weight: 2, critic: true },
  { id: 'quiet',    name: 'Quiet Night',      text: 'A calm night on the Row.', mult: 1.0, weight: 3 },
  { id: 'market',   name: 'Market Day',       text: 'Day-trippers flood the square.', mult: 1.3, weight: 3 },
];
