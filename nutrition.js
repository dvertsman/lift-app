/* =====================================================================
   Lift Log · Bulk & nutrition module
   Food tracker (USDA FoodData Central + Open Food Facts), meal plan, grocery list,
   weight tracking with adaptive calorie targets, and a built-in coach that reads your data.
   Loaded before app.js; everything here runs inside functions, so app.js globals are ready by then.
   Data (all private to the signed-in user, in public.docs):
     nutrition/profile   goal, stats, targets, target history, dismissed recommendations
     nutrition/plan      chosen meal options per day + ingredient swaps
     nutrition/grocery   checked items + your own prices
     nutrition/favs      favorite foods
     food/<yyyy-mm-dd>   that day's food log
     weights/<yyyy-mm-dd> that morning's body weight
     myfoods/<id>        foods you created
     meals/<id>          meals you saved
   ===================================================================== */

/* ---------- foods used by the meal plan: USDA FoodData Central values per 100 g ---------- */
// cat = grocery category; buy = purchase as (key of raw item) with factor; pkg = typical package size
const PF = {
  whey:    {n: 'CBUM Itholate whey isolate', per: {k: 333, p: 75.8, c: 6.1, f: 0}, unit: {l: 'scoop', g: 33}, cat: 'Supplements', pkg: {l: 'tub, 25 scoops', g: 825}, note: 'Typical flavor label: 1 scoop = 110 kcal, 25 g protein. Flavors differ by 10–40 kcal; scan your tub to log your exact label.', grp: 'powder'},
  oats:    {n: 'Old-fashioned oats (dry)', usda: 173904, per: {k: 379, p: 13.2, c: 67.7, f: 6.52}, unit: {l: 'cup dry', g: 81}, cat: 'Carbs & grains', pkg: {l: '42 oz canister', g: 1190}, grp: 'cereal'},
  cheerios:{n: 'Cheerios', usda: 173884, per: {k: 372, p: 12.4, c: 73.2, f: 6.6}, unit: {l: 'cup', g: 28}, cat: 'Carbs & grains', pkg: {l: 'family-size box, ~18 oz', g: 510}, grp: 'cereal'},
  cor:     {n: 'Cream of rice (dry)', usda: 173900, per: {k: 370, p: 6.3, c: 82.4, f: 0.5}, unit: {l: 'cup dry', g: 180}, cat: 'Carbs & grains', pkg: {l: '28 oz box', g: 794}, note: 'Using RAW Nutrition Chocolate Cake Creamy Rice? Scan the tub once and log that label instead.', grp: 'cereal'},
  bagel:   {n: 'Plain bagel', usda: 174899, per: {k: 264, p: 10.6, c: 52.4, f: 1.32}, unit: {l: 'bagel', g: 105}, cat: 'Carbs & grains', pkg: {l: '6-pack', g: 630}, grp: 'bread'},
  bread:   {n: 'White bread', usda: 174924, per: {k: 266, p: 8.85, c: 49.4, f: 3.33}, unit: {l: 'slice', g: 27}, cat: 'Carbs & grains', pkg: {l: '20 oz loaf', g: 567}, grp: 'bread'},
  emuffin: {n: 'English muffin', usda: 174994, per: {k: 227, p: 8.87, c: 44.2, f: 1.69}, unit: {l: 'muffin', g: 57}, cat: 'Carbs & grains', pkg: {l: '6-pack', g: 342}, grp: 'bread'},
  tort:    {n: 'Flour tortillas (burrito size)', usda: 175037, per: {k: 306, p: 8.2, c: 49.4, f: 7.99}, unit: {l: 'tortilla', g: 49}, cat: 'Carbs & grains', pkg: {l: '8-count pack', g: 392}, grp: 'bread'},
  rice:    {n: 'White rice (cooked)', usda: 168878, per: {k: 130, p: 2.69, c: 28.2, f: 0.28}, unit: {l: 'cup cooked', g: 158}, buy: {key: 'riceDry', factor: 130 / 365}, grp: 'starch'},
  riceDry: {n: 'Long-grain white rice (dry)', usda: 168877, per: {k: 365, p: 7.13, c: 80, f: 0.66}, unit: {l: 'cup dry', g: 185}, cat: 'Carbs & grains', pkg: {l: '5 lb bag', g: 2268}},
  pasta:   {n: 'Pasta (cooked)', usda: 169737, per: {k: 158, p: 5.8, c: 30.9, f: 0.93}, unit: {l: 'cup cooked', g: 140}, buy: {key: 'pastaDry', factor: 158 / 371}, grp: 'starch'},
  pastaDry:{n: 'Pasta (dry)', per: {k: 371, p: 13, c: 74.7, f: 1.51}, usda: 169736, unit: {l: '2 oz dry', g: 56}, cat: 'Carbs & grains', pkg: {l: '1 lb box', g: 454}},
  potr:    {n: 'Russet potatoes (raw)', usda: 170027, per: {k: 79, p: 2.14, c: 18.1, f: 0.08}, unit: {l: 'medium potato', g: 213}, cat: 'Fruits & vegetables', pkg: {l: '5 lb bag', g: 2268}, grp: 'starch'},
  spotr:   {n: 'Sweet potatoes (raw)', usda: 168482, per: {k: 86, p: 1.57, c: 20.1, f: 0.05}, unit: {l: 'medium sweet potato', g: 130}, cat: 'Fruits & vegetables', pkg: {l: 'about 3 lb (loose)', g: 1361}, grp: 'starch'},
  pretz:   {n: 'Hard pretzels', usda: 167555, per: {k: 384, p: 10, c: 80.4, f: 2.93}, unit: {l: 'oz', g: 28.35}, cat: 'Snacks & misc', pkg: {l: '16 oz bag', g: 454}, grp: 'snackcarb'},
  chickc:  {n: 'Chicken breast (cooked)', usda: 171477, per: {k: 165, p: 31, c: 0, f: 3.57}, unit: {l: 'oz cooked', g: 28.35}, buy: {key: 'chickr', factor: 165 / 120}, grp: 'meatc'},
  chickr:  {n: 'Boneless skinless chicken breast (raw)', usda: 171077, per: {k: 120, p: 22.5, c: 0, f: 2.62}, unit: {l: 'oz raw', g: 28.35}, cat: 'Meat & protein', pkg: {l: 'family pack, ~3 lb', g: 1361}, grp: 'meatr'},
  beefc:   {n: '93/7 ground beef (cooked crumbles)', usda: 174755, per: {k: 209, p: 28.9, c: 0, f: 9.51}, unit: {l: 'oz cooked', g: 28.35}, buy: {key: 'beefr', factor: 209 / 152}, grp: 'meatc'},
  beefr:   {n: '93/7 lean ground beef (raw)', usda: 173110, per: {k: 152, p: 20.8, c: 0, f: 7}, unit: {l: 'oz raw', g: 28.35}, cat: 'Meat & protein', pkg: {l: '1 lb pack', g: 454}, grp: 'meatr'},
  turkeyr: {n: '93/7 ground turkey (raw)', usda: 172850, per: {k: 150, p: 18.7, c: 0, f: 8.34}, unit: {l: 'oz raw', g: 28.35}, cat: 'Meat & protein', pkg: {l: '1 lb pack', g: 454}, grp: 'meatr'},
  tuna:    {n: 'Chunk light tuna in water (drained)', usda: 334194, per: {k: 90, p: 19, c: 0.08, f: 0.94}, unit: {l: 'can, drained', g: 113}, cat: 'Meat & protein', pkg: {l: '5 oz can', g: 113}, grp: 'meatc'},
  egg:     {n: 'Large eggs', usda: 171287, per: {k: 143, p: 12.6, c: 0.72, f: 9.51}, unit: {l: 'large egg', g: 50}, cat: 'Meat & protein', pkg: {l: 'dozen', g: 600}, grp: 'egg'},
  ewhite:  {n: 'Liquid egg whites', usda: 172183, per: {k: 52, p: 10.9, c: 0.73, f: 0.17}, unit: {l: 'cup', g: 243}, cat: 'Meat & protein', pkg: {l: '32 oz carton', g: 907}, grp: 'egg'},
  greek:   {n: 'Nonfat plain Greek yogurt', usda: 330137, per: {k: 61, p: 10.3, c: 3.64, f: 0.37}, unit: {l: 'cup', g: 227}, cat: 'Dairy', pkg: {l: '32 oz tub', g: 907}, grp: 'dairyp'},
  cottage: {n: 'Low-fat (1%) cottage cheese', usda: 173417, per: {k: 72, p: 12.4, c: 2.72, f: 1.02}, unit: {l: 'cup', g: 226}, cat: 'Dairy', pkg: {l: '16 oz tub', g: 454}, grp: 'dairyp'},
  milk1:   {n: '1% milk', usda: 170872, per: {k: 42, p: 3.37, c: 4.99, f: 0.97}, unit: {l: 'cup', g: 244}, cat: 'Dairy', pkg: {l: '1 gallon', g: 3900}, grp: 'milk'},
  skim:    {n: 'Fat-free (skim) milk', usda: 171269, per: {k: 34, p: 3.37, c: 4.96, f: 0.08}, unit: {l: 'cup', g: 245}, cat: 'Dairy', pkg: {l: '1 gallon', g: 3900}, grp: 'milk'},
  banana:  {n: 'Bananas', usda: 173944, per: {k: 89, p: 1.09, c: 22.8, f: 0.33}, unit: {l: 'medium banana', g: 118}, cat: 'Fruits & vegetables', pkg: {l: 'bunch of ~6', g: 708}, grp: 'fruit'},
  blueb:   {n: 'Blueberries', usda: 171711, per: {k: 57, p: 0.74, c: 14.5, f: 0.33}, unit: {l: 'cup', g: 148}, cat: 'Fruits & vegetables', pkg: {l: 'pint (or 12 oz frozen bag)', g: 340}, grp: 'fruit'},
  straw:   {n: 'Strawberries', usda: 167762, per: {k: 32, p: 0.67, c: 7.68, f: 0.3}, unit: {l: 'cup sliced', g: 166}, cat: 'Fruits & vegetables', pkg: {l: '1 lb clamshell', g: 454}, grp: 'fruit'},
  raisin:  {n: 'Raisins', usda: 168165, per: {k: 299, p: 3.3, c: 79.3, f: 0.25}, unit: {l: 'small box', g: 43}, cat: 'Snacks & misc', pkg: {l: '12 oz canister', g: 340}, grp: 'fruit'},
  broc:    {n: 'Broccoli (fresh or frozen)', usda: 170379, per: {k: 34, p: 2.82, c: 6.64, f: 0.37}, unit: {l: 'cup chopped', g: 91}, cat: 'Fruits & vegetables', pkg: {l: '12 oz bag', g: 340}, grp: 'veg'},
  honey:   {n: 'Honey', usda: 169640, per: {k: 304, p: 0.3, c: 82.4, f: 0}, unit: {l: 'tbsp', g: 21}, cat: 'Snacks & misc', pkg: {l: '12 oz bottle', g: 340}, grp: 'sweet'},
  jam:     {n: 'Jam / preserves', usda: 169641, per: {k: 278, p: 0.37, c: 68.9, f: 0.07}, unit: {l: 'tbsp', g: 20}, cat: 'Snacks & misc', pkg: {l: '18 oz jar', g: 510}, grp: 'sweet'},
  maple:   {n: 'Maple syrup', usda: 169661, per: {k: 260, p: 0.04, c: 67, f: 0.06}, unit: {l: 'tbsp', g: 20}, cat: 'Snacks & misc', pkg: {l: '12 oz bottle', g: 354}, grp: 'sweet'},
  pb:      {n: 'Peanut butter', usda: 172470, per: {k: 598, p: 22.2, c: 22.3, f: 51.4}, unit: {l: 'tbsp', g: 16}, cat: 'Snacks & misc', pkg: {l: '16 oz jar', g: 454}, grp: 'fat'},
  oil:     {n: 'Olive oil', usda: 171413, per: {k: 884, p: 0, c: 0, f: 100}, unit: {l: 'tsp', g: 4.5}, cat: 'Snacks & misc', pkg: {l: '17 oz bottle', g: 460}, grp: 'fat'},
  bbq:     {n: 'BBQ sauce', usda: 174523, per: {k: 172, p: 0.82, c: 40.8, f: 0.63}, unit: {l: 'tbsp', g: 17}, cat: 'Snacks & misc', pkg: {l: '18 oz bottle', g: 510}, grp: 'sauce'},
  avo:     {n: 'Avocado', usda: 171705, per: {k: 160, p: 2, c: 8.53, f: 14.66}, unit: {l: 'avocado', g: 136}, cat: 'Fruits & vegetables', pkg: {l: 'avocado', g: 136}, grp: 'fat'},
  apple:   {n: 'Apples', usda: 171688, per: {k: 52, p: 0.26, c: 13.8, f: 0.17}, unit: {l: 'medium apple', g: 182}, cat: 'Fruits & vegetables', pkg: {l: '3 lb bag (~7 apples)', g: 1361}, grp: 'fruit'},
  salsa:   {n: 'Salsa', usda: 174524, per: {k: 29, p: 1.52, c: 6.64, f: 0.17}, unit: {l: 'tbsp', g: 16}, cat: 'Snacks & misc', pkg: {l: '16 oz jar', g: 454}, grp: 'sauce'},
};
// Which macro to hold steady when swapping one ingredient for another in the same group
const SWAP_BY = {cereal: 'c', bread: 'c', starch: 'c', snackcarb: 'c', fruit: 'c', sweet: 'c', meatc: 'p', meatr: 'p', egg: 'p', dairyp: 'p', fat: 'f', milk: 'g', sauce: 'g', veg: 'g', powder: 'p'};

const SLOTS = [
  {id: 'B', name: 'Breakfast', log: 'breakfast'},
  {id: 'L', name: 'Lunch', log: 'lunch'},
  {id: 'P', name: 'Pre-gym', log: 'pre'},
  {id: 'D', name: 'Dinner (post-gym)', log: 'dinner'},
  {id: 'S', name: 'Snack', log: 'snacks'},
];
// Built from the foods Dylan eats. Weights: beef cooked, rice cooked, sweet potato and cream of rice as weighed before cooking.
const MEALS = {
  B1: {n: 'Cheerios, milk & banana', items: [['cheerios', 100], ['milk1', 360], ['banana', 118]], quick: true},
  B2: {n: 'Cheerios with whey milk & strawberries', items: [['cheerios', 100], ['milk1', 360], ['whey', 33], ['straw', 150]], quick: true, how: 'Shake the scoop of whey into the milk first, then pour over the cereal.'},
  L1: {n: 'Beef, rice & avocado bowl', items: [['beefc', 170], ['rice', 450], ['avo', 50]], prep: true},
  L2: {n: 'Beef, sweet potato & avocado', items: [['beefc', 170], ['spotr', 550], ['avo', 50]], prep: true},
  P1: {n: 'Cream of rice, whey drizzle & blueberries', items: [['cor', 110], ['whey', 33], ['blueb', 100]], how: 'Cook the cream of rice with water (2–3 min). Mix the whey with a splash of water into a thick drizzle and pour it on top. Add berries.'},
  P2: {n: 'Cream of rice, whey drizzle & banana', items: [['cor', 110], ['whey', 33], ['banana', 118]], how: 'Cook the cream of rice with water (2–3 min). Mix the whey with a splash of water into a thick drizzle and pour it on top. Slice the banana on.'},
  D1: {n: 'Beef & sweet potato', items: [['beefc', 170], ['spotr', 600]], prep: true, how: 'Sweet potato weight is raw. Microwave whole 6–8 min or roast cubes at 425°F for 30 min.'},
  D2: {n: 'Beef & rice', items: [['beefc', 170], ['rice', 450]], prep: true},
  S1: {n: 'Apple & peanut butter', items: [['apple', 182], ['pb', 24]], quick: true},
  S2: {n: 'Banana & peanut butter', items: [['banana', 118], ['pb', 24]], quick: true},
};
const DEFAULT_PICK = {B: 'B1', L: 'L1', P: 'P1', D: 'D1', S: 'S1'};
const LOG_SLOTS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snacks', 'Snacks'], ['pre', 'Pre-workout'], ['post', 'Post-workout']];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const GROCERY_CATS = ['Meat & protein', 'Dairy', 'Carbs & grains', 'Fruits & vegetables', 'Snacks & misc', 'Supplements'];

/* ---------- state ---------- */
const N = {
  profile: {}, plan: null, grocery: {}, favs: [], food: {}, weights: {}, myfoods: [], meals: [],
  date: null, sheet: null, mealSlot: null, coachLog: [], edit: null, setup: null, wEdit: null,
};
const r0 = x => Math.round(x || 0);
const r1 = x => Math.round((x || 0) * 10) / 10;
const pos = x => (typeof x === 'number' && isFinite(x) ? Math.max(0, x) : 0);
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const fmtG = g => g >= 1000 ? r1(g / 1000) + ' kg' : r0(g) + ' g';
const lbFmt = x => x == null ? '—' : (Math.round(x * 10) / 10).toFixed(1);

/* called by app.js applyDocs() */
function nReset() { N.profile = {}; N.plan = null; N.grocery = {}; N.favs = []; N.food = {}; N.weights = {}; N.myfoods = []; N.meals = []; }
function nCollect(path, data) {
  const [col, id] = path.split('/');
  if (col === 'food') N.food[id] = data;
  else if (col === 'weights') N.weights[id] = data;
  else if (col === 'myfoods') N.myfoods.push({...data, id: 'my:' + id, docId: id});
  else if (col === 'meals') N.meals.push({...data, id});
  else if (path === 'nutrition/profile') N.profile = data || {};
  else if (path === 'nutrition/plan') N.plan = data;
  else if (path === 'nutrition/grocery') N.grocery = data || {};
  else if (path === 'nutrition/favs') N.favs = (data && data.items) || [];
}

/* ---------- targets ---------- */
const ACTIVITY = [
  {v: 1.45, l: 'Lifting 3–4 days a week'},
  {v: 1.55, l: 'Lifting 5 days a week'},
  {v: 1.65, l: 'Lifting 6–7 days, active student'},
  {v: 1.75, l: 'Lifting 6–7 days + cardio or a physical job'},
];
function calcTargets(pr) {
  const lb = pos(pr.weight) || 170, kg = lb * 0.453592, cm = (pos(pr.heightIn) || 70) * 2.54, age = pos(pr.age) || 21;
  const bmr = 10 * kg + 6.25 * cm - 5 * age + (pr.sex === 'f' ? -161 : 5);          // Mifflin–St Jeor
  const tdee = bmr * (pr.activity || 1.65);
  const surplus = pr.surplus != null ? pr.surplus : 350;                                // ≈ 0.5–0.75 lb/week after the first-week water bump
  const kcal = Math.round((tdee + surplus) / 50) * 50;
  const p = Math.round(Math.min(lb * 1.1, 220) / 5) * 5;                               // ~1.1 g per lb
  const f = Math.round(Math.max(lb * 0.35, kcal * 0.18 / 9) / 5) * 5;                 // ≥0.35 g/lb, ~18% of calories
  const c = Math.round((kcal - p * 4 - f * 9) / 4 / 5) * 5;
  return {kcal, p, c, f, bmr: Math.round(bmr), tdee: Math.round(tdee), surplus};
}
const targets = () => N.profile.targets || null;
const hasProfile = () => !!(N.profile && N.profile.targets);

/* ---------- food log math ---------- */
const entryMacros = e => e.per ? {k: e.per.k * e.g / 100, p: e.per.p * e.g / 100, c: e.per.c * e.g / 100, f: e.per.f * e.g / 100} : {k: e.k || 0, p: e.p || 0, c: e.c || 0, f: e.f || 0};
function sumEntries(list) { const t = {k: 0, p: 0, c: 0, f: 0}; for (const e of list || []) { const m = entryMacros(e); t.k += m.k; t.p += m.p; t.c += m.c; t.f += m.f; } return t; }
const dayEntries = d => ((N.food[d] || {}).entries) || [];
const dayTotals = d => sumEntries(dayEntries(d));
function weekAverages(endDate, days = 7) {
  let n = 0; const t = {k: 0, p: 0, c: 0, f: 0};
  for (let i = 0; i < days; i++) { const d = addDays(endDate, -i); const es = dayEntries(d); if (!es.length) continue; const x = sumEntries(es); n++; t.k += x.k; t.p += x.p; t.c += x.c; t.f += x.f; }
  return n ? {k: t.k / n, p: t.p / n, c: t.c / n, f: t.f / n, days: n} : null;
}
function saveDay(d, entries) { saveDoc('food/' + d, {entries}); }

/* ---------- weight math ---------- */
function weightSeries() { return Object.entries(N.weights).filter(([, v]) => v && v.lb > 0).map(([d, v]) => ({d, lb: v.lb, t: parseYmd(d).getTime()})).sort((a, b) => a.t - b.t); }
function avgAround(series, endDate, days = 7) {
  const end = parseYmd(endDate).getTime(), start = end - (days - 1) * DAY;
  const xs = series.filter(s => s.t >= start && s.t <= end);
  return xs.length ? {avg: xs.reduce((a, s) => a + s.lb, 0) / xs.length, n: xs.length} : null;
}
function trendRate(series, days = 21) {
  // least-squares slope over the last `days`, in lb per week (uses every weigh-in, so one heavy morning barely moves it)
  if (!series.length) return null;
  const end = series[series.length - 1].t, xs = series.filter(s => s.t >= end - days * DAY);
  if (xs.length < 5 || (xs[xs.length - 1].t - xs[0].t) < 9 * DAY) return null;
  const mx = xs.reduce((a, s) => a + s.t, 0) / xs.length, my = xs.reduce((a, s) => a + s.lb, 0) / xs.length;
  let num = 0, den = 0; for (const s of xs) { num += (s.t - mx) * (s.lb - my); den += (s.t - mx) ** 2; }
  return den ? num / den * 7 * DAY : null;
}
function weightStats() {
  const s = weightSeries(), pr = N.profile;
  const start = pr.startWeight || (s[0] && s[0].lb) || null;
  const goal = pr.goalWeight || null;
  const last = s[s.length - 1] || null;
  const a7 = last ? avgAround(s, last.d, 7) : null, prev7 = last ? avgAround(s, addDays(last.d, -7), 7) : null;
  const current = a7 ? a7.avg : last ? last.lb : start;
  const rate = trendRate(s);
  const gained = current != null && start != null ? current - start : null;
  const remaining = goal != null && current != null ? goal - current : null;
  const pct = goal && start && goal !== start && current != null ? Math.max(0, Math.min(100, (current - start) / (goal - start) * 100)) : null;
  let eta = null;
  if (remaining != null && remaining <= 0) eta = 'reached';
  else if (rate && rate > 0.05 && remaining != null) { const d = new Date(Date.now() + remaining / rate * 7 * DAY); eta = ymd(d); }
  return {series: s, start, goal, last, current, weekChange: a7 && prev7 ? a7.avg - prev7.avg : null, rate, gained, remaining, pct, eta};
}

/* ---------- the coach: recommendations from your real data ---------- */
function weeksIn() { const sd = N.profile.startDate; return sd ? (Date.now() - parseYmd(sd).getTime()) / (7 * DAY) : null; }
/* Weekly check-in: this week's average weight vs last week's, read against what you actually ate.
   Suggests a calorie change (carbs first) and re-scales protein/fat to your current weight. Applied only when you tap Apply. */
function mondayOf(d) { const x = parseYmd(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x); }
function newTargetsFor(kcal, lb) {
  const p = Math.round(Math.min(lb * 1.1, 220) / 5) * 5, f = Math.round(Math.max(lb * 0.35, kcal * 0.18 / 9) / 5) * 5;
  return {kcal, p, f, c: Math.round((kcal - p * 4 - f * 9) / 4 / 5) * 5};
}
function weeklyCheckin() {
  const t = targets(); if (!t) return null;
  const s = weightSeries(), end = addDays(today(), -0);
  const thisW = avgAround(s, end, 7), lastW = avgAround(s, addDays(end, -7), 7);
  const intake = weekAverages(addDays(today(), -1), 7);
  const wk = weeksIn() || 0, rate = trendRate(s);
  const change = thisW && lastW && thisW.n >= 3 && lastW.n >= 3 ? thisW.avg - lastW.avg : null;
  // weekly signal: average of the week-over-week change and the 3-week trend when both exist
  const signal = change != null && rate != null ? (change + rate) / 2 : change != null ? change : rate;
  const out = {week: mondayOf(today()), thisW, lastW, change, rate, signal, intake, wk};
  const id = kind => `${out.week}:${kind}`;
  const cur = thisW ? thisW.avg : (s.length ? s[s.length - 1].lb : N.profile.weight || 170);
  if (signal == null) { out.rec = {id: id('data'), kind: 'data', title: 'Building your baseline', body: `I need two weeks of weigh-ins (3+ per week) to compare weekly averages. ${s.length} weigh-in${s.length === 1 ? '' : 's'} so far. Keep logging food daily too.`}; return out; }
  if (!intake || intake.days < 4) { out.rec = {id: id('log'), kind: 'log', title: 'Log more days before changing anything', body: `Only ${intake ? intake.days : 0} of the last 7 days have food logged. Without that I can't tell whether the scale is moving because of the target or because of missed meals.`}; return out; }
  const under = t.kcal - intake.k;
  const fmtSig = (signal >= 0 ? '+' : '') + r1(signal) + ' lb/week';
  if (wk < 1.5 && signal > 1) { out.rec = {id: id('water'), kind: 'hold', title: 'Hold: first-week water gain', body: `You're up ${fmtSig}. In the first 1–2 weeks most of that is extra glycogen and water from the higher carbs, which is expected. Same targets this week; the real rate shows up after.`}; return out; }
  if (under > 200 && signal < 0.4) { out.rec = {id: id('eat'), kind: 'eat', title: 'Hit your target before raising it', body: `Weight is moving ${fmtSig}, but you averaged ${r0(intake.k).toLocaleString()} kcal, ${r0(under)} under your ${t.kcal.toLocaleString()} target (${intake.days}/7 days logged). Eat the full target this week. The snack in your meal plan (fruit and peanut butter) covers about 250 kcal.`}; return out; }
  let delta = 0, why = '';
  if (signal < 0) { delta = 250; why = `You lost ${r1(-signal)} lb/week on ${r0(intake.k).toLocaleString()} kcal, so your maintenance is higher than estimated.`; }
  else if (signal < 0.25) { delta = 150; why = `Only ${fmtSig} while averaging ${r0(intake.k).toLocaleString()} kcal. That's below the 0.5–0.75 lb/week lean-bulk range.`; }
  else if (signal < 0.4) { delta = 100; why = `${fmtSig} is close but a bit under the 0.5–0.75 lb/week range.`; }
  else if (signal <= 1.0) { out.rec = {id: id('hold'), kind: 'hold', title: 'On pace. Keep everything the same', body: `${fmtSig} at ${r0(intake.k).toLocaleString()} kcal/day is right in the lean-bulk range. Same targets for another week.${Math.abs(newTargetsFor(t.kcal, cur).p - t.p) >= 5 ? ` Your weight has gone up enough that protein should rise to ${newTargetsFor(t.kcal, cur).p} g.` : ''}`, change: Math.abs(newTargetsFor(t.kcal, cur).p - t.p) >= 5 ? newTargetsFor(t.kcal, cur) : null}; return out; }
  else if (wk >= 1.5) { delta = signal > 1.5 ? -250 : -150; why = `${fmtSig} is faster than muscle can be built. Past ~1 lb/week most of the extra is fat.`; }
  else { out.rec = {id: id('hold'), kind: 'hold', title: 'Hold for now', body: `${fmtSig}. Still early, so watch one more week before changing anything.`}; return out; }
  const nt = newTargetsFor(t.kcal + delta, cur);
  out.rec = {id: id(delta > 0 ? 'up' : 'down'), kind: delta > 0 ? 'up' : 'down', delta, change: nt,
    title: `${delta > 0 ? 'Add' : 'Cut'} ${Math.abs(delta)} kcal a day`,
    body: `${why} New targets: ${nt.kcal.toLocaleString()} kcal · ${nt.p} g protein · ${nt.c} g carbs · ${nt.f} g fat. Most of the change is carbs (${nt.c - t.c >= 0 ? '+' : ''}${nt.c - t.c} g), with protein scaled to your current ${r1(cur)} lb.${delta > 0 ? ` ${delta} kcal is about ${delta >= 200 ? 'a bagel with jam' : 'a banana and a tablespoon of honey'}.` : ''}`};
  return out;
}
function recommendation() { const w = weeklyCheckin(); return w && w.rec && w.rec.kind !== 'data' ? w.rec : null; }
function dailyAssessment() {
  const t = targets(); if (!t) return 'Set your goal under Weight to get daily feedback.';
  const y = addDays(today(), -1), yt = dayTotals(y), ye = dayEntries(y).length;
  const td = dayTotals(today()), ws = weightStats();
  const parts = [];
  if (ye) {
    const kp = yt.k / t.kcal;
    parts.push(`Yesterday you hit ${r0(kp * 100)}% of calories (${r0(yt.k).toLocaleString()} of ${t.kcal.toLocaleString()}) with ${r0(yt.p)} g protein${yt.p >= t.p * 0.95 ? ', protein on point' : `, ${r0(t.p - yt.p)} g short on protein`}${yt.f > t.f + 10 ? `, and fat ran ${r0(yt.f - t.f)} g over` : ''}.`);
  } else parts.push('Nothing logged yesterday. Gaps make the weekly averages less reliable.');
  const left = t.kcal - td.k;
  parts.push(td.k ? `Today: ${r0(td.k).toLocaleString()} kcal in, ${left > 0 ? `${r0(left).toLocaleString()} to go` : `${r0(-left)} over`} and ${r0(Math.max(0, t.p - td.p))} g protein left.` : `Today: nothing logged yet. ${t.kcal.toLocaleString()} kcal and ${t.p} g protein to hit.`);
  if (ws.rate != null) parts.push(`Weight trend: ${ws.rate >= 0 ? '+' : ''}${r1(ws.rate)} lb/week ${ws.rate >= 0.4 && ws.rate <= 1 ? '(right on pace).' : ws.rate < 0.4 ? '(a little slow).' : '(on the fast side).'}`);
  else if (ws.series.length) parts.push(`Weigh in most mornings; about 10 days of data gives a reliable trend (${ws.series.length} so far).`);
  return parts.join(' ');
}

/* words people use for the plan's ingredients (for "I have rice, eggs and bagels") */
const KW = {rice: ['rice'], egg: ['egg'], bagel: ['bagel'], oats: ['oat'], cheerios: ['cereal', 'cheerio'], chick: ['chicken'], beef: ['beef', 'burger'], turkey: ['turkey'], tuna: ['tuna'], potr: ['potato'], spotr: ['sweet potato'],
  pasta: ['pasta', 'noodle', 'spaghetti'], bread: ['bread', 'toast'], milk: ['milk'], greek: ['yogurt', 'yoghurt'], cottage: ['cottage'], whey: ['whey', 'protein powder', 'protein shake', 'cbum'], banana: ['banana'],
  berries: ['berries', 'blueberr', 'strawberr'], pb: ['peanut butter', 'pb'], tort: ['tortilla', 'wrap'], emuffin: ['english muffin'], pretz: ['pretzel'], cor: ['cream of rice', 'creamy rice'], broc: ['broccoli'], raisin: ['raisin'], avo: ['avocado'], apple: ['apple']};
const KEYBASE = {apple: 'apple', avo: 'avo', chickc: 'chick', chickr: 'chick', beefc: 'beef', beefr: 'beef', turkeyr: 'turkey', ewhite: 'egg', milk1: 'milk', skim: 'milk', blueb: 'berries', straw: 'berries'};
/* combinations of two foods that land on a protein + carb amount */
const PROT = ['whey', 'beefc', 'chickc', 'ewhite', 'greek', 'tuna', 'cottage'];
const CARB = ['rice', 'spotr', 'cor', 'cheerios', 'banana', 'apple', 'potr', 'bagel', 'oats', 'pasta', 'bread', 'pretz'];
function solvePair(P, C, maxFat) {
  const out = [];
  for (const a of PROT) for (const b of CARB) {
    const A = PF[a].per, B = PF[b].per;
    const det = A.p * B.c - B.p * A.c; if (Math.abs(det) < 1e-6) continue;
    const ga = (P * B.c - C * B.p) / det * 100, gb = (A.p * C - A.c * P) / det * 100;
    if (ga < 20 || gb < 20 || ga > 700 || gb > 900) continue;
    const ra = Math.round(ga / 5) * 5, rb = Math.round(gb / 5) * 5;
    const m = {k: (A.k * ra + B.k * rb) / 100, p: (A.p * ra + B.p * rb) / 100, c: (A.c * ra + B.c * rb) / 100, f: (A.f * ra + B.f * rb) / 100};
    if (maxFat != null && m.f > maxFat + 3) continue;
    out.push({items: [[a, ra], [b, rb]], m});
  }
  // prefer everyday portions and low fat, and never repeat a food across the suggestions
  const score = o => o.m.f + o.items.reduce((a, [k, g]) => a + Math.max(0, g - (k === 'rice' || k === 'potr' || k === 'pasta' ? 400 : 250)) / 25, 0) + (['spotr', 'pretz'].includes(o.items[1][0]) ? 4 : 0);
  const used = new Set(), pick = [];
  for (const o of out.sort((x, y) => score(x) - score(y))) { if (used.has(o.items[0][0]) || used.has(o.items[1][0])) continue; pick.push(o); used.add(o.items[0][0]); used.add(o.items[1][0]); if (pick.length === 3) break; }
  return pick;
}
const comboHtml = list => list.map(o => `<div class="combo">${o.items.map(([k, g]) => `<span>${V(r0(g) + ' g')} ${esc(PF[k].n.replace(/ \(.+\)$/, ''))}</span>`).join('<span class="dim">+</span>')}<span class="dim small">${macroLine(o.m)}</span></div>`).join('');
const macroLine = m => `${V(r0(m.k))} kcal · ${V(r0(m.p))}P ${V(r0(m.c))}C ${V(r0(m.f))}F`;

function coachAnswer(qRaw) {
  const q = qRaw.toLowerCase(), t = targets();
  if (!t) return 'Set up your goal first (Weight → Set up your bulk). Then I can answer from your numbers.';
  const td = dayTotals(today()), left = {k: t.kcal - td.k, p: t.p - td.p, c: t.c - td.c, f: t.f - td.f};
  const ws = weightStats(), avg = weekAverages(addDays(today(), -1), 7);
  const nums = (q.match(/\d+(\.\d+)?/g) || []).map(Number);
  const want = (re) => re.test(q);
  // "80g of carbs and 40g of protein"
  const pm = q.match(/(\d+)\s*g?\s*(of\s*)?(protein|prot)/), cm = q.match(/(\d+)\s*g?\s*(of\s*)?(carb|carbs|carbohydrates)/);
  if (pm || cm) {
    const P = pm ? +pm[1] : 30, C = cm ? +cm[1] : 60;
    const sol = solvePair(P, C, null);
    return sol.length ? `Options that land on about ${C} g carbs and ${P} g protein (amounts are cooked weights for meat, rice and pasta):${comboHtml(sol)}` : `I couldn't build a clean two-food combo for that. Try a shake (1 scoop whey + 300 ml skim milk = 34 g P, 17 g C) plus a bagel (52 g C).`;
  }
  if (want(/protein (left|remaining)|how much protein/)) return `${left.p > 0 ? `${r0(left.p)} g protein left today` : `You've hit protein (${r0(td.p)} g of ${t.p} g)`}. ${left.p > 0 ? `That's about ${r1(left.p / 25)} scoops of whey, or ${r0(left.p / 0.289)} g of cooked ground beef.` : ''}`;
  if (want(/calories? (left|remaining)|how many calories|macros? (left|remaining)|what('s| is) left/)) return `Left today: ${V(r0(Math.max(0, left.k)).toLocaleString())} kcal, ${V(r0(Math.max(0, left.p)))} g protein, ${V(r0(Math.max(0, left.c)))} g carbs, ${V(r0(Math.max(0, left.f)))} g fat.`;
  if (want(/tonight|hit my macros|rest of (the )?day|what should i eat/)) {
    if (left.k < 150) return `You're within ${r0(Math.max(0, left.k))} kcal of your target, so nothing big is needed. If you're hungry, have a piece of fruit.`;
    const sol = solvePair(Math.max(10, left.p), Math.max(20, left.c), Math.max(5, left.f));
    return `To close today out you need about ${V(r0(left.k))} kcal: ${V(r0(Math.max(0, left.p)))} g protein, ${V(r0(Math.max(0, left.c)))} g carbs, ${V(r0(Math.max(0, left.f)))} g fat. Easy ways to get there:${comboHtml(sol)}${left.f < 5 ? '<p class="dim small">You\'re nearly out of fat for today, so these stick to lean options.</p>' : ''}`;
  }
  if (want(/without (too much )?fat|low fat|less fat/)) {
    const sol = solvePair(Math.max(10, left.p), Math.max(30, left.c), Math.max(3, Math.min(left.f, 8)));
    return `Lowest-fat ways to fill the remaining ${V(r0(Math.max(0, left.k)))} kcal:${comboHtml(sol)}<p class="dim small">Also near zero fat: cream of rice, rice, sweet potato, Cheerios, fruit and whey.</p>`;
  }
  if (want(/enough|eating enough|bulk(ing)? enough/)) {
    if (!avg) return 'Log a few full days of food first. I need at least 4 of the last 7 days to judge.';
    const ok = avg.k >= t.kcal * 0.93;
    return `Last ${avg.days} logged days averaged ${V(r0(avg.k).toLocaleString())} kcal against your ${V(t.kcal.toLocaleString())} target (${r0(avg.k / t.kcal * 100)}%). ${ws.rate != null ? `Your weight trend is ${ws.rate >= 0 ? '+' : ''}${r1(ws.rate)} lb/week. ` : ''}${ok ? (ws.rate != null && ws.rate < 0.25 ? 'You are eating the target but the scale is flat, so the target itself is a bit low. See the recommendation on the Coach page.' : 'Yes, you\'re eating enough for a lean bulk.') : 'Not quite. Eat every meal in the plan, including the snack, before we raise anything.'}`;
  }
  if (want(/pace|rate|gaining|right speed|too fast|too slow|on track/)) {
    if (ws.rate == null) return `I need about 10 days of morning weigh-ins to read a trend (${ws.series.length} so far). Weigh after the bathroom, before eating, same scale.`;
    return `Trend: ${V((ws.rate >= 0 ? '+' : '') + r1(ws.rate) + ' lb/week')} (smoothed over your last 3 weeks of weigh-ins). Target is 0.5–0.75 lb/week. ${ws.rate < 0.4 ? 'That\'s slow; see the calorie recommendation on this page.' : ws.rate > 1 ? 'That\'s faster than lean gain, so expect some extra fat. Consider trimming 150 kcal.' : 'That\'s right in the lean-bulk sweet spot.'} ${ws.eta && ws.eta !== 'reached' ? `At this pace you reach ${N.profile.goalWeight} lb around ${fmtDate(ws.eta, {month: 'short', day: 'numeric', year: 'numeric'})}.` : ''}`;
  }
  if (want(/meal plan|change.*plan|plan.*change/)) {
    const dt = planDayTotals();
    const diff = dt.k - t.kcal;
    return `Your plan for today totals ${V(r0(dt.k).toLocaleString())} kcal, ${V(r0(dt.p))} P / ${V(r0(dt.c))} C / ${V(r0(dt.f))} F vs target ${t.kcal.toLocaleString()} / ${t.p} / ${t.c} / ${t.f}. ${Math.abs(diff) < 150 ? 'It\'s within 150 kcal of target, so no change needed.' : diff < 0 ? `It's ${r0(-diff)} kcal short. Add a bigger rice or sweet potato portion at lunch or dinner.` : `It's ${r0(diff)} kcal over. Use a smaller rice or sweet potato portion.`} ${avg && avg.f > t.f + 10 ? 'Your logged fat runs high: go lighter on peanut butter and avocado, and drain the beef.' : ''}`;
  }
  if (want(/quick meal|ingredients|i have|got /)) {
    const have = Object.keys(KW).filter(k => KW[k].some(w => q.includes(w)));
    const base = k => KEYBASE[k] || k;
    const pick = Object.entries(MEALS).filter(([, m]) => m.items.every(([k]) => have.includes(base(k)) || ['honey', 'jam', 'salsa', 'oil', 'bbq', 'maple'].includes(k)))
      .sort((a, b) => b[1].items.length - a[1].items.length);
    if (pick.length) return `With what you have, you can make:${pick.slice(0, 4).map(([id, m]) => `<div class="combo"><b>${esc(m.n)}</b><span class="dim small">${macroLine(mealTotals(id))}</span></div>`).join('')}`;
    return `Fastest no-cook meals in your plan: ${Object.entries(MEALS).filter(([, m]) => m.quick).slice(0, 5).map(([, m]) => esc(m.n)).join(', ')}. Tell me what's in your fridge (like "I have rice, eggs and bagels") and I'll match it.`;
  }
  return `I can answer from your logged data. Try "How much protein do I have left today?", "What should I eat tonight to hit my macros?", "What gives me 80g of carbs and 40g of protein?", "Am I gaining at the right pace?" or "Am I eating enough to bulk?".`;
}

/* ---------- meal plan ---------- */
const planDoc = () => (N.plan && N.plan.v === 2 ? N.plan : {v: 2, pick: {...DEFAULT_PICK}, swaps: {}});
const planPick = () => ({...DEFAULT_PICK, ...(planDoc().pick || {})});
const planDayItems = () => SLOTS.map(s => planPick()[s.id]).filter(id => MEALS[id]);
function mealItems(id) {
  const m = MEALS[id]; if (!m) return [];
  const sw = (planDoc().swaps || {});
  return m.items.map(([k, g], i) => {
    const alt = sw[id + ':' + i];
    if (!alt || !PF[alt]) return [k, g];
    const by = SWAP_BY[PF[k].grp] || 'g';
    let g2 = by === 'g' ? g : Math.round(g * (PF[k].per[by] || 1) / (PF[alt].per[by] || 1) / 5) * 5;
    if (/^medium/.test(PF[alt].unit.l)) g2 = Math.max(1, Math.round(g2 / PF[alt].unit.g)) * PF[alt].unit.g;   // whole fruit
    return [alt, g2];
  });
}
function itemMacros(k, g) { const p = PF[k].per; return {k: p.k * g / 100, p: p.p * g / 100, c: p.c * g / 100, f: p.f * g / 100}; }
function mealTotals(id) { const t = {k: 0, p: 0, c: 0, f: 0}; for (const [k, g] of mealItems(id)) { const m = itemMacros(k, g); t.k += m.k; t.p += m.p; t.c += m.c; t.f += m.f; } return t; }
function planDayTotals() { const t = {k: 0, p: 0, c: 0, f: 0}; for (const id of planDayItems()) { const m = mealTotals(id); t.k += m.k; t.p += m.p; t.c += m.c; t.f += m.f; } return t; }
function savePlan(p) { saveDoc('nutrition/plan', p); }
function weekNeeds() {
  // grams of each item to buy for 7 days of the plan (cooked items converted to what you buy raw/dry)
  const need = {};
  for (const id of planDayItems()) for (const [k, g] of mealItems(id)) {
    const buy = PF[k].buy; const key = buy ? buy.key : k; const grams = (buy ? g * buy.factor : g) * 7;
    need[key] = (need[key] || 0) + grams;
  }
  return need;
}
function prepNeeds(nDays) {
  const need = {};
  for (const id of planDayItems()) { if (!MEALS[id].prep) continue; for (const [k, g] of mealItems(id)) if (['chickc', 'beefc', 'beefr', 'turkeyr', 'rice', 'pasta', 'potr', 'spotr'].includes(k)) need[k] = (need[k] || 0) + g * nDays; }
  return need;
}

/* ---------- food objects ---------- */
function normFood(row) {
  // a row from public.foods (or a saved snapshot) → the shape the logger uses
  if (!row) return null;
  if (row.per) return row;
  return {id: row.id, name: row.name, brand: row.brand || null, src: row.source, barcode: row.barcode || null,
    per: {k: pos(+row.kcal), p: pos(+row.protein), c: pos(+row.carbs), f: pos(+row.fat)},
    serving_g: row.serving_g ? +row.serving_g : null, serving_label: row.serving_label || null, portions: row.portions || null, detail: !!row.detail_loaded, srvOnly: !!row.serving_only};
}
function unitsFor(f) {
  if (f.srvOnly && f.serving_g) return [{k: 'srv', l: f.serving_label || 'serving', g: f.serving_g}];
  const u = [];
  if (f.serving_g) u.push({k: 'srv', l: 'serving' + (f.serving_label ? ` · ${f.serving_label}` : ` (${r0(f.serving_g)} g)`), g: f.serving_g});
  for (const [i, p] of (f.portions || []).entries()) if (p.g && !(f.serving_g && Math.abs(p.g - f.serving_g) < 0.5 && i === 0)) u.push({k: 'p' + i, l: `${p.label} (${r1(p.g)} g)`, g: p.g});
  u.push({k: 'g', l: 'grams', g: 1}, {k: 'oz', l: 'oz', g: 28.3495}, {k: 'lb', l: 'lb', g: 453.592});
  return u;
}
const SRC_LABEL = {'usda-foundation': 'USDA', 'usda-sr': 'USDA', 'usda-survey': 'USDA', 'usda-branded': 'USDA label', off: 'Open Food Facts', my: 'My food', plan: 'USDA', restaurant: 'Restaurant nutrition chart'};
function planFoodObj(k) { const f = PF[k]; return {id: 'plan:' + k, name: f.n, brand: null, src: 'plan', per: {...f.per}, serving_g: f.unit.g, serving_label: `1 ${f.unit.l} (${r1(f.unit.g)} g)`, portions: null, note: f.note || null}; }
function recentFoods(limit = 30) {
  const out = [], seen = new Set();
  const days = Object.keys(N.food).sort().reverse();
  for (const d of days) for (const e of [...dayEntries(d)].reverse()) {
    if (!e.food) continue; const key = e.food.id || e.food.name;
    if (seen.has(key)) continue; seen.add(key); out.push({...e.food, lastQty: e.qty, lastUnit: e.unit});
    if (out.length >= limit) return out;
  }
  return out;
}
const isFav = f => N.favs.some(x => x.id === f.id);
function toggleFav(f) {
  const items = isFav(f) ? N.favs.filter(x => x.id !== f.id) : [{...f, lastQty: undefined, lastUnit: undefined}, ...N.favs].slice(0, 80);
  saveDoc('nutrition/favs', {items});
}

/* ---------- views: overview cards (shown on Home) ---------- */
function ring(pct, label, sub) {
  const r = 52, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
  return `<svg class="ring" viewBox="0 0 128 128" role="img" aria-label="${esc(label)} ${esc(sub)}">
    <circle cx="64" cy="64" r="${r}" class="ring-bg"/><circle cx="64" cy="64" r="${r}" class="ring-fg ${pct > 1.05 ? 'over' : ''}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 64 64)"/>
    <text x="64" y="62" text-anchor="middle" class="ring-n">${esc(label)}</text><text x="64" y="82" text-anchor="middle" class="ring-s">${esc(sub)}</text></svg>`;
}
function macroBar(name, eaten, target, unit = 'g') {
  const pct = target ? eaten / target : 0, left = target - eaten;
  return `<div class="mbar"><div class="mbar-h"><span>${name}</span><span>${V(r0(eaten))}<span class="dim"> / ${r0(target)}${unit}</span></span></div>
    <div class="mbar-t"><i style="width:${Math.min(100, pct * 100)}%" class="${pct > 1.08 ? 'over' : ''}"></i></div>
    <div class="mbar-s dim">${left >= 0 ? `${V(r0(left))} ${unit} left` : `${V(r0(-left))} ${unit} over`}</div></div>`;
}
function nutritionSummary(d, compact) {
  const t = targets();
  if (!t) return `<section class="card"><h2 class="h2">Bulk tracker</h2><p class="dim small" style="margin:0">Set your goal once and Lift Log works out your calories and macros, meal plan, grocery list and weekly check-ins.</p><button class="btn primary" data-n="go" data-v="weight">Set up your bulk</button></section>`;
  const tot = dayTotals(d), kLeft = t.kcal - tot.k;
  return `<section class="card nsum">
    <div class="row"><h2 class="h2">${d === today() ? 'Today’s nutrition' : fmtDate(d, {weekday: 'short', month: 'short', day: 'numeric'})}</h2><span class="spacer"></span>${compact ? `<button class="btn sm primary" data-n="add" data-slot="${suggestSlot()}">+ Log food</button>` : ''}</div>
    <div class="nsum-g">
      ${ring(tot.k / t.kcal, kLeft >= 0 ? r0(kLeft).toLocaleString() : '+' + r0(-kLeft).toLocaleString(), kLeft >= 0 ? 'kcal left' : 'kcal over')}
      <div class="mbars">
        <div class="kline">${V(r0(tot.k).toLocaleString())} <span class="dim">of ${t.kcal.toLocaleString()} kcal</span></div>
        ${macroBar('Protein', tot.p, t.p)}${macroBar('Carbs', tot.c, t.c)}${macroBar('Fat', tot.f, t.f)}
      </div>
    </div>
  </section>`;
}
function suggestSlot() { const h = new Date().getHours(); return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 17 ? 'pre' : h < 21 ? 'dinner' : 'snacks'; }
function nHomeCards() {
  const t = targets(), ws = weightStats(), avg = weekAverages(addDays(today(), -1), 7), d = today();
  const meals = LOG_SLOTS.map(([k, l]) => { const es = dayEntries(d).filter(e => e.slot === k); return es.length ? `<div><span>${l}</span>${V(r0(sumEntries(es).k) + ' kcal')}</div>` : ''; }).join('');
  const tot = dayTotals(d), kc = tot.p * 4 + tot.c * 4 + tot.f * 9 || 1;
  const rec = recommendation(); const dismissed = (N.profile.dismissed || []).includes(rec && rec.id);
  return `${nutritionSummary(d, true)}
    ${t ? `<section class="card">
      <div class="row"><h2 class="h2">Today’s meals</h2><span class="spacer"></span><button class="btn sm quiet" data-n="go" data-v="food">Food log ›</button></div>
      <button class="btn block eatbtn" data-n="eat">What should I eat for the rest of today?</button>
      ${meals ? `<div class="lastex">${meals}</div>
      <div class="split3" aria-label="Macro breakdown"><i style="width:${tot.p * 4 / kc * 100}%" class="sp"></i><i style="width:${tot.c * 4 / kc * 100}%" class="sc"></i><i style="width:${tot.f * 9 / kc * 100}%" class="sf"></i></div>
      <div class="dim small">Calories from protein ${V(r0(tot.p * 4 / kc * 100) + '%')} · carbs ${V(r0(tot.c * 4 / kc * 100) + '%')} · fat ${V(r0(tot.f * 9 / kc * 100) + '%')}</div>` : '<p class="dim small" style="margin:0">Nothing logged yet today.</p>'}
      ${avg ? `<div class="stats3"><div><span class="eyebrow">7-day avg kcal</span><b>${r0(avg.k).toLocaleString()}</b></div><div><span class="eyebrow">7-day avg protein</span><b>${r0(avg.p)} g</b></div><div><span class="eyebrow">Days logged</span><b>${avg.days}/7</b></div></div>` : ''}
    </section>
    <section class="card">
      <div class="row"><h2 class="h2">Weight</h2><span class="spacer"></span><button class="btn sm quiet" data-n="go" data-v="weight">Progress ›</button></div>
      <div class="stats3">
        <div><span class="eyebrow">7-day avg</span><b>${lbFmt(ws.current)}</b></div>
        <div><span class="eyebrow">Goal</span><b>${lbFmt(ws.goal)}</b></div>
        <div><span class="eyebrow">Trend</span><b>${ws.rate == null ? '—' : (ws.rate >= 0 ? '+' : '') + r1(ws.rate) + '/wk'}</b></div>
      </div>
      ${ws.pct != null ? `<div class="mbar-t"><i style="width:${ws.pct}%"></i></div>` : ''}
      ${N.weights[today()] ? `<div class="dim small">Logged ${V(lbFmt(N.weights[today()].lb) + ' lb')} this morning.</div>` : `<div class="row"><input class="field wquick" id="wq" data-nb="wq" inputmode="decimal" placeholder="Today’s weight (lb)" aria-label="Today's weight in pounds"><button class="btn sm primary" data-n="wsave-quick">Save</button></div>`}
    </section>
    <section class="card">
      <div class="row"><h2 class="h2">Coach</h2><span class="spacer"></span><button class="btn sm quiet" data-n="go" data-v="coach">Ask ›</button></div>
      <p class="small" style="margin:0;color:var(--red-text)">${dailyAssessment()}</p>
      ${rec && rec.change && !dismissed ? `<button class="banner recb" data-n="go" data-v="coach">Weekly check-in: <b>${esc(rec.title)}</b>. Tap to review</button>` : rec ? `<div class="dim small">Weekly check-in: ${esc(rec.title)}</div>` : ''}
    </section>` : ''}`;
}

/* ---------- view: food log ---------- */
function viewFood() {
  const d = N.date || today(), es = dayEntries(d), t = targets();
  const isToday = d === today();
  let html = `<div class="narrow">
    <div class="row" style="align-items:flex-end"><div style="flex:1"><div class="eyebrow">Nutrition</div><h1 class="page-h">Food log</h1></div></div>
    <div class="datebar">
      <button class="icon-btn" data-n="day" data-v="-1" aria-label="Previous day">${ICON.up.replace('M6 15l6-6 6 6', 'M15 6l-6 6 6 6')}</button>
      <button class="datebtn" data-n="day" data-v="0">${isToday ? 'Today' : fmtDate(d, {weekday: 'long', month: 'short', day: 'numeric'})}</button>
      <button class="icon-btn" data-n="day" data-v="1" aria-label="Next day" ${isToday ? 'disabled' : ''}>${ICON.up.replace('M6 15l6-6 6 6', 'M9 6l6 6-6 6')}</button>
      <input type="date" class="field datein" data-nb="date" value="${d}" max="${today()}" aria-label="Pick a date">
    </div>
    ${t ? nutritionSummary(d, false) : nutritionSummary(d, false)}
    <div class="row"><button class="btn primary block" data-n="add" data-slot="${isToday ? suggestSlot() : 'snacks'}" style="flex:1">+ Add food</button><button class="btn" data-n="scan" data-slot="${isToday ? suggestSlot() : 'snacks'}">Scan barcode</button></div>
    ${isToday && t ? `<button class="btn block eatbtn" data-n="eat">What should I eat for the rest of today?</button>` : ''}`;
  for (const [k, l] of LOG_SLOTS) {
    const list = es.map((e, i) => ({e, i})).filter(x => x.e.slot === k);
    const st = sumEntries(list.map(x => x.e));
    html += `<section class="card slot">
      <div class="row"><h2 class="h2">${l}</h2><span class="spacer"></span>${list.length ? `<span class="dim small">${macroLine(st)}</span>` : ''}</div>
      ${list.map(({e, i}) => { const m = entryMacros(e); return `<button class="fentry" data-n="edit" data-i="${i}">
          <span class="fe-n">${esc(e.name)}${e.brand ? ` <span class="dim">· ${esc(e.brand)}</span>` : ''}<span class="dim small">${e.per ? V(qtyLabel(e)) : 'Quick add'}</span></span>
          <span class="fe-k">${V(r0(m.k))}<span class="dim small">${r0(m.p)}P ${r0(m.c)}C ${r0(m.f)}F</span></span></button>`; }).join('')}
      <div class="row slot-acts">
        <button class="btn sm" data-n="add" data-slot="${k}">+ Add</button>
        ${list.length ? `<button class="btn sm quiet" data-n="savemeal" data-slot="${k}">Save as meal</button>` : ''}
        ${dayEntries(addDays(d, -1)).some(e => e.slot === k) ? `<button class="btn sm quiet" data-n="copyprev" data-slot="${k}">Copy yesterday</button>` : ''}
      </div></section>`;
  }
  html += `<div class="row"><button class="btn sm quiet" data-n="quick" data-slot="snacks">Quick add calories</button><button class="btn sm quiet" data-n="custom">Create a food</button>${dayEntries(addDays(d, -1)).length && !es.length ? `<button class="btn sm quiet" data-n="copyday">Copy all of yesterday</button>` : ''}</div></div>`;
  return html;
}
function qtyLabel(e) {
  const u = (e.units || []).find(x => x.k === e.unit);
  const name = !u ? 'g' : u.k === 'g' ? 'g' : u.k === 'oz' ? 'oz' : u.k === 'lb' ? 'lb' : u.k === 'srv' ? (+e.qty === 1 ? 'serving' : 'servings') : u.l.replace(/ \([\d.]+ g\)$/, '');
  if (e.food && e.food.srvOnly) return `${r1(e.qty)} × ${u ? u.l : 'serving'}`;
  return `${r1(e.qty)} ${name}${u && u.k !== 'g' ? ` · ${r0(e.g)} g` : ''}`;
}

/* ---------- the add-food sheet ---------- */
function openSheet(opts) { N.sheet = {tab: 'search', q: '', results: [], remote: [], loading: false, slot: opts.slot || suggestSlot(), food: null, qty: '', unit: 'g', editIndex: null, ...opts}; renderSheet(); }
function closeSheet() { stopScan(); N.sheet = null; N.eat = null; renderSheet(); }
function renderSheet() {
  const host = $('#nmodal');
  if (N.eat) { renderEat(); return; }
  if (!N.sheet) { host.innerHTML = ''; return; }
  const s = N.sheet;
  if (!host.querySelector('#fq')) {
    host.innerHTML = `<div class="overlay" data-n="close"><div class="sheet nsheet" role="dialog" aria-modal="true" aria-label="Add food">
      <div class="sheet-h"><input id="fq" placeholder="Search any food or brand" autocomplete="off" aria-label="Search foods"><button class="btn quiet sm" data-n="close">Close</button></div>
      <div class="gchips" id="ftabs"></div><div class="sheet-b" id="fbody"></div></div></div>`;
    const q = $('#fq'); q.value = s.q || '';
    q.addEventListener('input', () => { s.q = q.value; s.food = null; if (s.tab !== 'search') s.tab = 'search'; doSearch(); });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doSearch(true); } if (e.key === 'Escape') closeSheet(); });
    if (!s.food && s.tab === 'search') setTimeout(() => q.focus(), 40);
  }
  const tabs = s.build ? [['build', `Your meal (${s.build.items.length})`], ['search', 'Search'], ['rest', 'Restaurants'], ['scan', 'Scan'], ['recent', 'Recent'], ['favs', 'Favorites'], ['mine', 'My foods'], ['plan', 'Plan foods'], ['custom', 'Create']]
    : [['search', 'Search'], ['rest', 'Restaurants'], ['recent', 'Recent'], ['favs', 'Favorites'], ['mine', 'My foods'], ['meals', 'Meals'], ['plan', 'Plan foods'], ['scan', 'Scan'], ['quick', 'Quick add'], ['custom', 'Create']];
  $('#ftabs').innerHTML = tabs.map(([k, l]) => `<button data-n="tab" data-v="${k}" aria-pressed="${s.tab === k && !s.food}">${l}</button>`).join('');
  $('#fbody').innerHTML = s.food ? foodDetail() : sheetBody();
  if (s.tab === 'scan' && !s.food) setTimeout(startScan, 50); else stopScan();
}
const slotSelect = (cur, id = 'fslot') => `<select class="sel" id="${id}" data-nb="slot" aria-label="Meal">${LOG_SLOTS.map(([k, l]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
function foodRow(f, extra = '') {
  const p0 = !f.serving_g && f.portions && f.portions[0] && f.portions[0].g ? f.portions[0] : null;
  const sv = f.serving_g ? ` · ${r0(f.per.k * f.serving_g / 100)} kcal per ${f.serving_label && f.serving_label.length < 28 ? esc(f.serving_label) : r0(f.serving_g) + ' g'}` : p0 ? ` · ${r0(f.per.k * p0.g / 100)} kcal per ${esc(String(p0.label).replace(/ [\d.]+ oz$/, ''))}` : '';
  const right = f.srvOnly ? `${V(r0(f.per.k * f.serving_g / 100))}<span class="dim small">kcal each</span>` : `${V(r0(f.per.k))}<span class="dim small">kcal/100g</span>`;
  return `<button class="pi frow" data-n="pick" data-id="${esc(f.id)}"><span class="fr-n">${esc(f.name)}${f.brand ? `<span class="dim small"> · ${esc(f.brand)}</span>` : ''}<span class="dim small fr-s">${SRC_LABEL[f.src] || f.src || ''}${f.srvOnly ? '' : sv}${extra}</span></span>
    <span class="fr-k">${right}</span></button>`;
}
const CHAINS = [['chipotle', 'Chipotle'], ['mcdonalds', 'McDonald’s'], ['taco bell', 'Taco Bell'], ['chick fil a', 'Chick-fil-A'], ['wendys', 'Wendy’s'], ['burger king', 'Burger King'], ['subway', 'Subway'], ['popeyes', 'Popeyes'], ['kfc', 'KFC'], ['pizza hut', 'Pizza Hut'], ['dominos', 'Domino’s'], ['papa johns', 'Papa John’s'], ['little caesars', 'Little Caesars'], ['applebees', 'Applebee’s'], ['olive garden', 'Olive Garden'], ['dennys', 'Denny’s']];
let searchT = null, searchSeq = 0;
const remoteCache = new Map();
function builderBody() {
  const b = N.sheet.build, tot = sumEntries(b.items);
  return `<div class="formgrid builder">
    <label class="eyebrow" for="bname">Meal name</label><input class="field" id="bname" data-nb="bname" value="${esc(b.name || '')}" placeholder="e.g. Chipotle bowl, Dining hall breakfast">
    ${b.items.length ? `<div class="bitems">${b.items.map((it, i) => { const m = entryMacros(it); return `<div class="bitem"><button class="pi" data-n="bedit" data-i="${i}"><span class="fe-n">${esc(it.name)}${it.brand ? ` <span class="dim">· ${esc(it.brand)}</span>` : ''}<span class="dim small">${V(qtyLabel(it))} · ${macroLine(m)}</span></span></button><button class="btn sm quiet" data-n="bdel" data-i="${i}" aria-label="Remove ${esc(it.name)}">✕</button></div>`; }).join('')}</div>
      <div class="btot"><b>${V(r0(tot.k))} kcal</b><span class="dim small">${r0(tot.p)}P · ${r0(tot.c)}C · ${r0(tot.f)}F</span></div>`
    : '<p class="dim small" style="margin:0">No foods yet. Search above or scan a barcode, set the amount, and tap “Add to meal”.</p>'}
    <div class="row"><button class="btn" data-n="tab" data-v="search" style="flex:1">+ Search a food</button><button class="btn" data-n="tab" data-v="scan" style="flex:1">Scan barcode</button></div>
    <button class="btn primary block" data-n="bsave">${b.id ? 'Save changes' : 'Save meal'}</button>
    ${b.id ? `<button class="btn sm quiet ${S.confirm === 'bdelmeal' ? 'armed' : ''}" data-n="bdelmeal">${S.confirm === 'bdelmeal' ? 'Tap again to delete this meal' : 'Delete this meal'}</button>` : ''}
  </div>`;
}
function sheetBody() {
  const s = N.sheet;
  if (s.tab === 'build' && s.build) return builderBody();
  if (s.tab === 'search') {
    if (!s.q || s.q.trim().length < 2) {
      const rec = recentFoods(8);
      return `${rec.length ? `<div class="pg">Recent</div>${rec.map(f => { N._pool[f.id] = f; return foodRow(f); }).join('')}` : ''}<p class="dim small" style="padding:8px">Search 8,000+ USDA foods plus brands and restaurants (USDA label data + Open Food Facts). Type at least 2 letters.</p>`;
    }
    const mine = N.myfoods.filter(f => f.name.toLowerCase().includes(s.q.toLowerCase()));
    const local = s.results;
    let out = '';
    if (mine.length) out += `<div class="pg">My foods</div>` + mine.map(f => { N._pool[f.id] = f; return foodRow(f); }).join('');
    const isRest = f => f.src === 'restaurant' || isOldChainItem(f);
    const rest = local.filter(isRest), gen = local.filter(f => !isRest(f));
    if (rest.length) out += `<div class="pg">Restaurants</div>` + rest.map(f => foodRow(f)).join('');
    if (gen.length) out += `<div class="pg">Generic foods · USDA</div>` + gen.map(f => foodRow(f)).join('');
    if (s.remote.length) out += `<div class="pg">Brands &amp; packaged foods</div>` + s.remote.map(f => foodRow(f)).join('');
    if (s.loading) out += `<p class="dim small" style="padding:10px">Searching brands…</p>`;
    if (s.err) out += `<p class="dim small" style="padding:10px">${esc(s.err)}</p>`;
    if (!out) out = `<p class="dim" style="padding:12px">No matches yet.</p>`;
    out += `<div class="row" style="padding:8px"><button class="btn sm quiet" data-n="tab" data-v="custom">Can’t find it? Create a food</button><button class="btn sm quiet" data-n="tab" data-v="scan">Scan barcode</button></div>`;
    return out;
  }
  if (s.tab === 'rest') return `<p class="dim small" style="padding:8px 8px 0;margin:0">Tap a restaurant to see its items, or type it with the item in the search box (e.g. “mcdonalds mcchicken”).</p>
    <div class="gchips plain" style="padding:8px">${CHAINS.map(([q, l]) => `<button data-n="chain" data-v="${esc(q)}">${esc(l)}</button>`).join('')}</div>
    <p class="dim small" style="padding:0 8px">Chipotle uses Chipotle’s own nutrition chart, so you can build your exact bowl (add each ingredient). Other chains come from USDA’s restaurant analyses plus Open Food Facts, which cover the classics but not every new item. Missing something? Open the restaurant’s app or site, find the item’s nutrition, and use <button class="linkbtn" data-n="tab" data-v="quick">Quick add</button> or <button class="linkbtn" data-n="tab" data-v="custom">Create a food</button> (saved for next time).</p>`;
  if (s.tab === 'recent') { const rec = recentFoods(40); return rec.length ? rec.map(f => { N._pool[f.id] = f; return foodRow(f, f.lastQty ? ` · last: ${r1(f.lastQty)} ${f.lastUnit === 'srv' ? 'serving' : f.lastUnit}` : ''); }).join('') : '<p class="dim" style="padding:12px">Foods you log show up here.</p>'; }
  if (s.tab === 'favs') return N.favs.length ? N.favs.map(f => { N._pool[f.id] = f; return foodRow(f); }).join('') : '<p class="dim" style="padding:12px">Tap ☆ on any food to keep it here.</p>';
  if (s.tab === 'mine') return (N.myfoods.length ? N.myfoods.map(f => { N._pool[f.id] = f; return foodRow(f); }).join('') : '<p class="dim" style="padding:12px">Foods you create show up here.</p>') + `<div style="padding:8px"><button class="btn sm" data-n="tab" data-v="custom">+ Create a food</button></div>`;
  if (s.tab === 'plan') return Object.keys(PF).filter(k => !PF[k].buy || true).map(k => { const f = planFoodObj(k); N._pool[f.id] = f; return foodRow(f); }).join('');
  if (s.tab === 'meals') return N.meals.length ? N.meals.map(m => `<div class="mealrow"><div><b>${esc(m.name)}</b><div class="dim small">${macroLine(sumEntries(m.items))} · ${m.items.length} items</div></div><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm primary" data-n="logmeal" data-id="${m.id}">Log</button><button class="btn sm quiet ${S.confirm === 'mdel-' + m.id ? 'armed' : ''}" data-n="delmeal" data-id="${m.id}">${S.confirm === 'mdel-' + m.id ? 'Delete?' : '✕'}</button></div></div>`).join('') : '<p class="dim" style="padding:12px">Build meals under Meal plan → My meals, or tap “Save as meal” on a meal in your food log.</p>';
  if (s.tab === 'scan') return `<div class="scanwrap"><div id="scanner"></div><p class="dim small">Point the camera at the barcode. If the camera doesn’t start, type the number under the barcode:</p>
    <div class="row"><input class="field" id="bcin" data-nb="bc" inputmode="numeric" placeholder="e.g. 016000275287" style="flex:1"><button class="btn primary" data-n="bclookup">Look up</button></div>${s.scanMsg ? `<p class="small" style="color:var(--val)">${esc(s.scanMsg)}</p>` : ''}</div>`;
  if (s.tab === 'quick') return `<div class="formgrid">
    <label class="eyebrow" for="qa-name">Label</label><input class="field" id="qa-name" data-nb="qa.name" placeholder="e.g. Dining hall dinner" value="${esc((s.qa || {}).name || '')}">
    <div class="fg4">${['k', 'p', 'c', 'f'].map(x => `<label><span class="eyebrow">${{k: 'Calories', p: 'Protein g', c: 'Carbs g', f: 'Fat g'}[x]}</span><input class="field c" inputmode="decimal" data-nb="qa.${x}" value="${esc((s.qa || {})[x] ?? '')}"></label>`).join('')}</div>
    <label class="eyebrow">Meal</label>${slotSelect(s.slot)}
    <button class="btn primary block" data-n="qasave">Add to log</button></div>`;
  if (s.tab === 'custom') { const c = s.cf || {}; return `<div class="formgrid">
    <p class="dim small" style="margin:0">Copy the numbers from the package's Nutrition Facts label. Saved foods stay in My foods.</p>
    <label class="eyebrow" for="cf-name">Food name</label><input class="field" id="cf-name" data-nb="cf.name" value="${esc(c.name || '')}" placeholder="e.g. Chocolate Cake Creamy Rice">
    <label class="eyebrow" for="cf-brand">Brand (optional)</label><input class="field" id="cf-brand" data-nb="cf.brand" value="${esc(c.brand || '')}" placeholder="e.g. RAW Nutrition">
    <div class="fg2"><label><span class="eyebrow">Serving size (g)</span><input class="field c" inputmode="decimal" data-nb="cf.g" value="${esc(c.g ?? '')}" placeholder="e.g. 40"></label><label><span class="eyebrow">Serving name</span><input class="field" data-nb="cf.sl" value="${esc(c.sl || '')}" placeholder="1 scoop"></label></div>
    <div class="fg4">${['k', 'p', 'c', 'f'].map(x => `<label><span class="eyebrow">${{k: 'Calories', p: 'Protein g', c: 'Carbs g', f: 'Fat g'}[x]}</span><input class="field c" inputmode="decimal" data-nb="cf.${x}" value="${esc(c[x] ?? '')}"></label>`).join('')}</div>
    <p class="dim small" style="margin:0">Per serving, exactly as printed.</p>
    <button class="btn primary block" data-n="cfsave">Save food</button></div>`; }
  return '';
}
const CHAIN_RE = /^(mcdonald|taco bell|burger king|wendy|kfc|pizza hut|subway|popeyes|domino|chick-fil|papa john|little caesar|arby|denny|applebee|olive garden|t\.g\.i|on the border|cracker barrel|digiorno)/i;
const isOldChainItem = f => f.src === 'usda-sr' && CHAIN_RE.test(f.name);
function foodDetail() {
  const s = N.sheet, f = s.food, units = unitsFor(f);
  if (!units.some(u => u.k === s.unit)) s.unit = units[0].k;
  const u = units.find(x => x.k === s.unit) || units[0];
  const qty = num(s.qty); const g = qty != null ? qty * u.g : 0;
  const m = {k: f.per.k * g / 100, p: f.per.p * g / 100, c: f.per.c * g / 100, f: f.per.f * g / 100};
  return `<div class="fdetail">
    <div class="row"><button class="btn sm quiet" data-n="back">‹ Back</button><span class="spacer"></span><button class="btn sm quiet" data-n="fav" aria-pressed="${isFav(f)}">${isFav(f) ? '★ Favorite' : '☆ Favorite'}</button></div>
    <div><div class="fd-n">${esc(f.name)}</div><div class="dim small">${f.brand ? esc(f.brand) + ' · ' : ''}${SRC_LABEL[f.src] || ''} · per 100 g: ${macroLine(f.per)}</div>${f.note ? `<p class="dim small" style="margin:6px 0 0">${esc(f.note)}</p>` : ''}${isOldChainItem(f) ? '<p class="dim small" style="margin:6px 0 0">USDA’s lab analysis of this menu item, done years ago. Recipes and sizes change; if the restaurant’s app shows different numbers, use Quick add with those.</p>' : ''}${s.detailLoading ? '<p class="dim small" style="margin:6px 0 0">Loading cup and piece sizes…</p>' : ''}</div>
    <div class="qtyrow"><input class="num" id="fqty" inputmode="decimal" data-nb="qty" value="${esc(s.qty)}" aria-label="Amount"><select class="sel" data-nb="unit" aria-label="Unit">${units.map(x => `<option value="${x.k}" ${x.k === u.k ? 'selected' : ''}>${esc(x.l)}</option>`).join('')}</select></div>
    <div class="fd-mac" id="fdmac">${fdMac(m, g, f.srvOnly)}</div>
    ${s.build ? '' : `<label class="eyebrow">Meal</label>${slotSelect(s.slot)}`}
    <button class="btn primary block" data-n="addfood">${s.build ? (s.buildEdit != null ? 'Update in meal' : 'Add to meal') : s.editIndex != null ? 'Save changes' : 'Add to log'}</button>
    ${s.editIndex != null && !s.build ? `<div class="row"><button class="btn sm quiet" data-n="dupe">Duplicate</button><span class="spacer"></span><button class="btn sm quiet ${S.confirm === 'fdel' ? 'armed' : ''}" data-n="fdel">${S.confirm === 'fdel' ? 'Tap again to delete' : 'Delete entry'}</button></div>` : ''}
  </div>`;
}
const fdMac = (m, g, so) => `<div><b>${V(r0(m.k))}</b><span>kcal</span></div><div><b>${V(r1(m.p))}</b><span>protein</span></div><div><b>${V(r1(m.c))}</b><span>carbs</span></div><div><b>${V(r1(m.f))}</b><span>fat</span></div>${so ? '' : `<div class="dim small" style="grid-column:1/-1">${r1(g)} g</div>`}`;
function refreshDetailMacros() {
  const s = N.sheet; if (!s || !s.food) return; const el = $('#fdmac'); if (!el) return;
  const u = unitsFor(s.food).find(x => x.k === s.unit) || {g: 1}; const q = num(s.qty); const g = q != null ? q * u.g : 0;
  el.innerHTML = fdMac({k: s.food.per.k * g / 100, p: s.food.per.p * g / 100, c: s.food.per.c * g / 100, f: s.food.per.f * g / 100}, g, s.food.srvOnly);
}
async function doSearch(force) {
  const s = N.sheet; if (!s) return; const q = (s.q || '').trim(); const seq = ++searchSeq;
  if (q.length < 2) { s.results = []; s.remote = []; renderSheet(); return; }
  clearTimeout(searchT);
  searchT = setTimeout(async () => {
    try {
      const {data, error} = await sb.rpc('search_foods', {q, max_results: CHAINS.some(c => c[0] === q.toLowerCase()) ? 80 : 40});
      if (seq !== searchSeq || !N.sheet) return;
      if (error) throw error;
      s.results = (data || []).map(normFood); s.results.forEach(f => { N._pool[f.id] = f; }); s.err = null;
    } catch (e) { s.err = navigator.onLine ? 'Search had a problem. Try again.' : 'You’re offline. Recent, Favorites and My foods still work.'; }
    if (!s.food) $('#fbody').innerHTML = sheetBody();
    if (q.length >= 3 && navigator.onLine) remoteSearch(q, seq, force);
  }, force ? 0 : 250);
}
async function remoteSearch(q, seq, force) {
  const s = N.sheet; if (!s) return;
  const key = q.toLowerCase();
  if (remoteCache.has(key)) { s.remote = remoteCache.get(key); if (!s.food) $('#fbody').innerHTML = sheetBody(); return; }
  await new Promise(r => setTimeout(r, force ? 0 : 650));           // wait for a pause in typing (Open Food Facts allows ~10 searches a minute)
  if (seq !== searchSeq || !N.sheet) return;
  s.loading = true; if (!s.food) $('#fbody').innerHTML = sheetBody();
  try {
    const {data, error} = await sb.functions.invoke('food', {body: {action: 'search', q}});
    if (error) throw error;
    const seen = new Set((s.results || []).map(f => f.id));
    const list = (data.foods || []).map(normFood).filter(f => f && !seen.has(f.id) && f.per.k > 0);
    // order: exact word matches first, then those with a serving size
    const words = key.split(/\s+/);
    list.sort((a, b) => (words.filter(w => (b.name + ' ' + (b.brand || '')).toLowerCase().includes(w)).length - words.filter(w => (a.name + ' ' + (a.brand || '')).toLowerCase().includes(w)).length) || (!!b.serving_g - !!a.serving_g));
    list.forEach(f => { N._pool[f.id] = f; });
    remoteCache.set(key, list.slice(0, 40));
    if (seq === searchSeq && N.sheet) s.remote = list.slice(0, 40);
  } catch (e) { if (N.sheet) s.err = 'Brand search is unavailable right now. Generic foods still work.'; }
  if (N.sheet) { s.loading = false; if (!s.food && seq === searchSeq) $('#fbody').innerHTML = sheetBody(); }
}
N._pool = {};
async function pickFood(f, qty, unit) {
  const s = N.sheet; s.food = f;
  const units = unitsFor(f);
  s.unit = unit || (f.serving_g ? 'srv' : 'g'); s.qty = qty != null ? String(qty) : (s.unit === 'g' ? '100' : '1');
  if (!units.some(u => u.k === s.unit)) { s.unit = 'g'; s.qty = '100'; }
  renderSheet();
  setTimeout(() => { const el = $('#fqty'); if (el) { el.focus(); el.select(); } }, 30);
  if (f.src && f.src.startsWith('usda') && !f.detail && f.src !== 'usda-branded' && navigator.onLine) {
    s.detailLoading = true; renderSheet();
    try {
      const {data} = await sb.functions.invoke('food', {body: {action: 'detail', id: f.id}});
      if (data && data.food && N.sheet && N.sheet.food && N.sheet.food.id === f.id) { const nf = normFood(data.food); N._pool[nf.id] = nf; N.sheet.food = nf; }
    } catch (e) {}
    if (N.sheet) { N.sheet.detailLoading = false; renderSheet(); }
  }
}
function snapshotFood(f) { return {id: f.id, name: f.name, brand: f.brand || null, src: f.src, per: f.per, serving_g: f.serving_g || null, serving_label: f.serving_label || null, portions: f.portions || null, detail: !!f.detail, srvOnly: !!f.srvOnly}; }
function addFoodFromSheet() {
  const s = N.sheet, f = s.food, units = unitsFor(f), u = units.find(x => x.k === s.unit) || units[0];
  const qty = num(s.qty); if (!qty) { toast('Enter an amount'); return; }
  const e = {id: uid(), slot: s.slot, name: f.name, brand: f.brand || null, qty, unit: u.k, g: Math.round(qty * u.g * 10) / 10, per: f.per, units: units.map(x => ({k: x.k, l: x.l, g: x.g})), food: snapshotFood(f), t: Date.now()};
  if (s.build) {
    const {id, t, slot, ...item} = e;
    if (s.buildEdit != null) s.build.items[s.buildEdit] = item; else s.build.items.push(item);
    toast(`${s.buildEdit != null ? 'Updated' : 'Added'} ${f.name.length > 28 ? f.name.slice(0, 28) + '…' : f.name}`);
    s.food = null; s.buildEdit = null; s.tab = 'build'; s.q = ''; const q = $('#fq'); if (q) q.value = ''; renderSheet(); return;
  }
  const d = N.date || today(), list = dayEntries(d).slice();
  if (s.editIndex != null) { e.id = list[s.editIndex].id; e.t = list[s.editIndex].t; list[s.editIndex] = e; } else list.push(e);
  saveDay(d, list);
  toast(`${s.editIndex != null ? 'Updated' : 'Added'} ${f.name.length > 28 ? f.name.slice(0, 28) + '…' : f.name}: ${r0(entryMacros(e).k)} kcal`);
  closeSheet(); render();
}


/* ---------- "What should I eat?": split what's left today into N meals from your foods ---------- */
// Each idea lists [food, min g, max g]; amounts are solved to hit that meal's protein, carbs and fat.
const EAT_IDEAS = [
  {n: 'Beef & rice', fam: 'beef', items: [['beefc', 60, 320], ['rice', 0, 650], ['avo', 0, 70]]},
  {n: 'Beef & sweet potato', fam: 'beef', items: [['beefc', 60, 320], ['spotr', 0, 650], ['avo', 0, 70]]},
  {n: 'Cream of rice with whey drizzle', fam: 'cor', items: [['cor', 30, 170], ['whey', 0, 66], ['blueb', 0, 150], ['pb', 0, 32]]},
  {n: 'Cheerios with whey milk', fam: 'cereal', items: [['cheerios', 30, 140], ['milk1', 120, 480], ['whey', 0, 66], ['banana', 0, 236]]},
  {n: 'Whey shake, banana & PB', fam: 'shake', items: [['whey', 0, 66], ['milk1', 0, 480], ['banana', 0, 236], ['pb', 0, 32]]},
  {n: 'Beef, rice & sweet potato', fam: 'beef', items: [['beefc', 60, 320], ['rice', 0, 400], ['spotr', 0, 500]]},
  {n: 'Apple, PB & whey shake', fam: 'fruit', items: [['apple', 0, 364], ['pb', 0, 32], ['whey', 0, 66]]},
  {n: 'Cream of rice, whey & banana', fam: 'cor', items: [['cor', 30, 170], ['whey', 0, 66], ['banana', 0, 236]]},
  {n: 'Rice & whey shake (low fat)', fam: 'rice', items: [['rice', 0, 650], ['whey', 0, 66], ['straw', 0, 300]]},
];
function eatLeft() {
  const t = targets(); if (!t) return null;
  const d = dayTotals(today());
  return {k: t.kcal - d.k, p: t.p - d.p, c: t.c - d.c, f: t.f - d.f};
}
function solveIdea(idea, T) {
  // bounded coordinate descent on relative macro error; T = {p, c, f} grams for this meal
  const per = idea.items.map(([k]) => PF[k].per), M = ['p', 'c', 'f'], W = {p: 1.3, c: 1, f: 0.8};
  const sc = {p: Math.max(T.p, 8), c: Math.max(T.c, 10), f: Math.max(T.f, 5)};
  const x = idea.items.map(([, lo, hi]) => (lo + hi) / 4 > lo ? (lo + hi) / 4 : lo);
  const tot = () => M.reduce((o, m) => (o[m] = x.reduce((a, g, i) => a + per[i][m] * g / 100, 0), o), {});
  for (let it = 0; it < 120; it++) {
    for (let i = 0; i < x.length; i++) {
      let num = 0, den = 0;
      const cur = tot();
      for (const m of M) { const a = per[i][m] / 100, rest = cur[m] - a * x[i]; num += W[m] * a * (T[m] - rest) / (sc[m] * sc[m]); den += W[m] * a * a / (sc[m] * sc[m]); }
      const [, lo, hi] = idea.items[i];
      x[i] = den > 0 ? Math.min(hi, Math.max(lo, num / den)) : lo;
    }
  }
  // round to amounts you can actually measure
  const items = idea.items.map(([k], i) => {
    let g = x[i]; const u = PF[k].unit;
    if (k === 'whey') g = Math.round(g / (u.g / 2)) * (u.g / 2);                    // half scoops
    else if (/^medium/.test(u.l)) g = Math.round(g / (u.g / 2)) * (u.g / 2);        // half pieces of fruit
    else if (k === 'pb') g = Math.round(g / 8) * 8;                                 // half tablespoons
    else g = Math.round(g / 5) * 5;
    return [k, g];
  }).filter(([k, g]) => g >= (k === 'pb' || k === 'avo' ? 8 : 15));
  const m = items.reduce((t, [k, g]) => { const a = itemMacros(k, g); t.k += a.k; t.p += a.p; t.c += a.c; t.f += a.f; return t; }, {k: 0, p: 0, c: 0, f: 0});
  const err = M.reduce((a, mm) => a + W[mm] * Math.abs(m[mm] - T[mm]) / sc[mm], 0) + Math.abs(m.k - (T.p * 4 + T.c * 4 + T.f * 9)) / Math.max(150, T.p * 4 + T.c * 4 + T.f * 9);
  return {n: idea.n, fam: idea.fam, items, m, err};
}
const EAT_ORDER = ['breakfast', 'lunch', 'pre', 'dinner', 'snacks'];
function eatPlan() {
  const left = eatLeft(), n = N.eat.n;
  const T = {p: Math.max(0, left.p) / n, c: Math.max(0, left.c) / n, f: Math.max(0, left.f) / n};
  const ranked = EAT_IDEAS.map(idea => solveIdea(idea, T)).filter(o => o.items.length).sort((a, b) => a.err - b.err);
  const good = ranked.filter(o => o.err < ranked[0].err + 0.6);
  const start = Math.max(0, EAT_ORDER.indexOf(suggestSlot()));
  const used = new Set();
  return {T, meals: Array.from({length: n}, (_, i) => {
    // rotate through the good ideas, and avoid repeating the same kind of meal when there's another option
    const rot = good.map((_, j) => good[(j + (N.eat.alt[i] || 0)) % good.length]);
    const pick = rot.find(o => !used.has(o.fam)) || rot[0];
    used.add(pick.fam);
    return {i, slot: N.eat.slot[i] || EAT_ORDER[Math.min(start + i, 4)], opt: pick, count: good.length};
  })};
}
function openEat() { N.eat = {n: 2, alt: [], slot: []}; renderSheet(); }
function renderEat() {
  const host = $('#nmodal'), left = eatLeft();
  let body;
  if (!left) body = '<p class="dim">Set up your bulk under Weight first, so I know your targets.</p>';
  else if (left.k < 150) body = `<p>${left.k < 0 ? `You’re ${V(r0(-left.k))} kcal over your target today.` : `Only ${V(r0(left.k))} kcal left.`} You’ve covered today, nothing more needed.${left.p > 15 && left.k > -150 ? ` If anything, ${r1(Math.min(left.p, 50) / 25)} scoop${left.p > 30 ? 's' : ''} of whey would close the last ${r0(left.p)} g of protein.` : ''}</p>`;
  else {
    const plan = eatPlan(), n = N.eat.n;
    body = `<div class="eat-left"><span class="eyebrow">Left today</span><b>${V(r0(left.k).toLocaleString())} kcal</b><span class="dim small">${r0(Math.max(0, left.p))} g protein · ${r0(Math.max(0, left.c))} g carbs · ${r0(Math.max(0, left.f))} g fat</span></div>
      <div class="row" style="gap:8px"><span class="eyebrow" style="flex:1">How many more meals?</span><div class="seg" role="group" aria-label="Meals left">${[1, 2, 3, 4, 5].map(k => `<button data-n="eatn" data-v="${k}" aria-pressed="${k === n}">${k}</button>`).join('')}</div></div>
      <p class="dim small" style="margin:0">Each meal ≈ ${V(r0((plan.T.p * 4 + plan.T.c * 4 + plan.T.f * 9)))} kcal: ${r0(plan.T.p)} g protein, ${r0(plan.T.c)} g carbs, ${r0(plan.T.f)} g fat. Built from your foods; amounts are cooked beef and rice, raw sweet potato, dry cream of rice.</p>
      ${left.f < 0 ? '<p class="small" style="margin:0;color:var(--val)">You’re already past your fat for today, so these stick to near-zero-fat foods.</p>' : ''}
      ${plan.meals.map(({i, slot, opt, count}) => `<section class="card eat-meal">
        <div class="row" style="flex-wrap:nowrap"><div style="flex:1;min-width:0"><div class="eyebrow">Meal ${i + 1}</div><b class="eat-n">${esc(opt.n)}</b></div>
          ${count > 1 ? `<button class="btn sm quiet" data-n="eatalt" data-i="${i}">Another idea</button>` : ''}</div>
        <div class="pm-items">${opt.items.map(([k, g]) => `<div><span>${esc(shortName(k))}</span><span class="dim">${V(r0(g) + ' g')}${household(k, g)}</span></div>`).join('')}</div>
        <div class="dim small">${macroLine(opt.m)}</div>
        <div class="row" style="gap:8px"><select class="sel" data-nb="eatslot" data-i="${i}" aria-label="Log meal ${i + 1} as">${LOG_SLOTS.map(([k, l]) => `<option value="${k}" ${k === slot ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn sm primary" data-n="eatlog" data-i="${i}" style="flex:1">I ate this · log it</button></div>
      </section>`).join('')}`;
    N._eatPlan = plan;
  }
  host.innerHTML = `<div class="overlay" data-n="close"><div class="sheet nsheet eatsheet" role="dialog" aria-modal="true" aria-label="What should I eat?">
    <div class="sheet-h"><h2 class="h2" style="flex:1;margin:0">What should I eat?</h2><button class="btn quiet sm" data-n="close">Close</button></div>
    <div class="sheet-b eat-b">${body}</div></div></div>`;
}

/* ---------- barcode scanning (free, on-device: html5-qrcode, loaded only when you open Scan) ---------- */
let scanner = null, scanLib = null;
function loadScanLib() {
  if (scanLib) return scanLib;
  scanLib = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/html5-qrcode.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  return scanLib;
}
async function startScan() {
  const s = N.sheet; if (!s || s.tab !== 'scan' || scanner || !$('#scanner')) return;
  try {
    await loadScanLib();
    const L = window.__Html5QrcodeLibrary__; const F = L.Html5QrcodeSupportedFormats;
    scanner = new L.Html5Qrcode('scanner', {formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E], verbose: false});
    await scanner.start({facingMode: 'environment'}, {fps: 10, qrbox: {width: 260, height: 140}}, code => { stopScan(); lookupBarcode(code); }, () => {});
  } catch (e) { scanner = null; if (N.sheet) { N.sheet.scanMsg = 'Camera unavailable here. Allow camera access, or type the barcode number below.'; const b = $('#fbody'); if (b && N.sheet.tab === 'scan') b.innerHTML = sheetBody(); } }
}
function stopScan() { if (scanner) { const sc = scanner; scanner = null; sc.stop().then(() => sc.clear()).catch(() => {}); } }
async function lookupBarcode(code) {
  const s = N.sheet; if (!s) return; code = String(code || '').replace(/\D/g, '');
  if (code.length < 8) { s.scanMsg = 'That barcode looks too short.'; renderSheet(); return; }
  s.scanMsg = 'Looking up ' + code + '…'; renderSheet();
  const mine = N.myfoods.find(f => f.barcode === code); if (mine) return pickFood(mine);
  try {
    const {data, error} = await sb.functions.invoke('food', {body: {action: 'barcode', code}});
    if (error) throw error;
    if (data && data.food) { const f = normFood(data.food); N._pool[f.id] = f; return pickFood(f); }
    s.scanMsg = `No nutrition data found for ${code}. Create it from the label once and it’s saved for next time.`;
    s.tab = 'custom'; s.cf = {...(s.cf || {}), barcode: code}; renderSheet();
  } catch (e) { s.scanMsg = 'Lookup failed. Check your connection and try again.'; renderSheet(); }
}

/* ---------- view: weight ---------- */
function setupCard() {
  const p = N.profile, st = N.setup || (N.setup = {sex: p.sex || 'm', age: p.age || '', ft: p.heightIn ? Math.floor(p.heightIn / 12) : '', inch: p.heightIn ? p.heightIn % 12 : '', weight: p.weight || (weightStats().current ? r1(weightStats().current) : ''), goalWeight: p.goalWeight || '', goalDate: p.goalDate || '', activity: p.activity || 1.65});
  const prof = {sex: st.sex, age: num(st.age), heightIn: (num(st.ft) || 0) * 12 + (num(st.inch) || 0), weight: num(st.weight), activity: +st.activity};
  const ready = prof.age && prof.heightIn > 48 && prof.weight;
  const t = ready ? calcTargets(prof) : null;
  const gw = num(st.goalWeight), gd = st.goalDate;
  let pace = '';
  if (t && gw && gd && prof.weight) {
    const weeks = Math.max(0.5, (parseYmd(gd).getTime() - Date.now()) / (7 * DAY)), need = gw - prof.weight, perWk = need / weeks;
    const realistic = prof.weight + 1.5 + 0.65 * weeks;   // first-week water/glycogen bump + lean-bulk pace
    pace = `<div class="banner okmsg small">To go from ${prof.weight} to ${gw} lb by ${fmtDate(gd, {month: 'short', day: 'numeric'})} you'd need <b>${r1(perWk)} lb/week</b>${perWk > 1 ? ', which is mostly fat and water past ~1 lb/week' : ''}. A lean bulk is about <b>0.5–0.75 lb/week</b> after a 1–2 lb bump in week one as your muscles store more carbs and water. Realistic for ${fmtDate(gd, {month: 'short', day: 'numeric'})}: about <b>${r0(Math.min(gw, realistic))} lb</b>${gw > realistic ? `, with ${gw} lb around <b>${fmtDate(ymd(new Date(Date.now() + ((gw - prof.weight - 1.5) / 0.65) * 7 * DAY)), {month: 'short', day: 'numeric', year: 'numeric'})}</b>` : ''}. The targets below are set for lean gain; the weekly check-ins adjust them from your real trend.</div>`;
  }
  return `<section class="card setup">
    <h2 class="h2">${hasProfile() ? 'Edit your goal' : 'Set up your bulk'}</h2>
    <div class="fg4">
      <label><span class="eyebrow">Sex</span><select class="sel" data-nb="setup.sex"><option value="m" ${st.sex === 'm' ? 'selected' : ''}>Male</option><option value="f" ${st.sex === 'f' ? 'selected' : ''}>Female</option></select></label>
      <label><span class="eyebrow">Age</span><input class="field c" inputmode="numeric" data-nb="setup.age" value="${esc(st.age)}"></label>
      <label><span class="eyebrow">Height ft</span><input class="field c" inputmode="numeric" data-nb="setup.ft" value="${esc(st.ft)}"></label>
      <label><span class="eyebrow">in</span><input class="field c" inputmode="decimal" data-nb="setup.inch" value="${esc(st.inch)}"></label>
    </div>
    <div class="fg3">
      <label><span class="eyebrow">Weight now (lb)</span><input class="field c" inputmode="decimal" data-nb="setup.weight" value="${esc(st.weight)}"></label>
      <label><span class="eyebrow">Goal weight (lb)</span><input class="field c" inputmode="decimal" data-nb="setup.goalWeight" value="${esc(st.goalWeight)}"></label>
      <label><span class="eyebrow">Goal date</span><input class="field" type="date" data-nb="setup.goalDate" value="${esc(st.goalDate)}"></label>
    </div>
    <label><span class="eyebrow">Training</span><select class="sel" data-nb="setup.activity" style="width:100%">${ACTIVITY.map(a => `<option value="${a.v}" ${+st.activity === a.v ? 'selected' : ''}>${a.l}</option>`).join('')}</select></label>
    <button class="btn sm quiet" data-n="setupcalc">Recalculate</button>
    ${t ? `<div class="tgrid"><div><span class="eyebrow">Calories</span><b>${t.kcal.toLocaleString()}</b></div><div><span class="eyebrow">Protein</span><b>${t.p} g</b></div><div><span class="eyebrow">Carbs</span><b>${t.c} g</b></div><div><span class="eyebrow">Fat</span><b>${t.f} g</b></div></div>
      <p class="dim small" style="margin:0">Maintenance is about ${V(t.tdee.toLocaleString())} kcal (Mifflin–St Jeor BMR ${t.bmr.toLocaleString()} × your activity). Plus ${t.surplus} kcal = a lean surplus. Protein ~1.1 g/lb, fat kept low but adequate, the rest carbs to fuel training.</p>${pace}
      <button class="btn primary block" data-n="setupsave">${hasProfile() ? 'Save new targets' : 'Start my bulk'}</button>` : '<p class="dim small" style="margin:0">Fill in age, height and weight to see your targets.</p>'}
    ${hasProfile() ? `<button class="btn sm quiet" data-n="setupclose">Cancel</button>` : ''}
  </section>`;
}
function viewWeight() {
  const ws = weightStats(), p = N.profile, t = targets();
  if (!hasProfile() || N.setup) return `<div class="narrow"><div><div class="eyebrow">Weight progress</div><h1 class="page-h">Your bulk</h1></div>${setupCard()}</div>`;
  const tw = N.weights[today()];
  const list = [...ws.series].reverse().slice(0, 30);
  return `<div class="narrow">
    <div class="row" style="align-items:flex-end"><div style="flex:1"><div class="eyebrow">Weight progress</div><h1 class="page-h">${lbFmt(ws.current)} <span class="dim" style="font-size:.45em">lb</span></h1></div><button class="btn sm quiet" data-n="setupopen">Edit goal</button></div>
    <section class="card">
      <h2 class="h2">This morning</h2>
      <div class="row"><input class="num wbig" id="wtoday" data-nb="wtoday" inputmode="decimal" placeholder="${ws.last ? lbFmt(ws.last.lb) : 'lb'}" value="${tw ? tw.lb : ''}" aria-label="Today's weight in pounds"><span class="dim">lb</span><button class="btn primary" data-n="wsave">${tw ? 'Update' : 'Save'}</button></div>
      <p class="dim small" style="margin:0">Weigh after the bathroom, before eating or drinking, same scale. Daily numbers swing 1–3 lb from water and food, so decisions use the 7-day average and the 3-week trend.</p>
    </section>
    <div class="tiles">
      <div class="tile"><div class="l">Start</div><div class="v">${lbFmt(ws.start)}</div></div>
      <div class="tile"><div class="l">Goal</div><div class="v">${lbFmt(ws.goal)}</div></div>
      <div class="tile"><div class="l">Gained</div><div class="v">${ws.gained == null ? '—' : (ws.gained >= 0 ? '+' : '') + r1(ws.gained)}</div></div>
      <div class="tile"><div class="l">To go</div><div class="v">${ws.remaining == null ? '—' : r1(Math.max(0, ws.remaining))}</div></div>
    </div>
    <section class="card">
      <div class="row"><h2 class="h2">Progress</h2><span class="spacer"></span><span class="dim small">${ws.pct == null ? '' : V(r0(ws.pct) + '%') + ' of the way'}</span></div>
      <div class="mbar-t big"><i style="width:${ws.pct || 0}%"></i></div>
      <div class="stats3">
        <div><span class="eyebrow">Trend</span><b>${ws.rate == null ? '—' : (ws.rate >= 0 ? '+' : '') + r1(ws.rate) + ' lb/wk'}</b></div>
        <div><span class="eyebrow">This week vs last</span><b>${ws.weekChange == null ? '—' : (ws.weekChange >= 0 ? '+' : '') + r1(ws.weekChange)}</b></div>
        <div><span class="eyebrow">Est. ${lbFmt(ws.goal)} lb</span><b>${ws.eta === 'reached' ? 'Reached' : ws.eta ? fmtDate(ws.eta, {month: 'short', day: 'numeric'}) : '—'}</b></div>
      </div>
      ${ws.rate == null ? `<p class="dim small" style="margin:0">Trend and estimate appear after about 10 days of weigh-ins (${ws.series.length} so far).</p>` : ''}
      <div class="chart" id="wchart" role="img" aria-label="Weight over time with 7-day average"></div>
      <div class="legend"><span><i class="lg-dot"></i>Daily weigh-in</span><span><i class="lg-line"></i>7-day average</span><span><i class="lg-goal"></i>Goal</span></div>
    </section>
    <section class="card">
      <h2 class="h2">Targets</h2>
      <div class="tgrid"><div><span class="eyebrow">Calories</span><b>${t.kcal.toLocaleString()}</b></div><div><span class="eyebrow">Protein</span><b>${t.p} g</b></div><div><span class="eyebrow">Carbs</span><b>${t.c} g</b></div><div><span class="eyebrow">Fat</span><b>${t.f} g</b></div></div>
      ${(p.history || []).length ? `<div class="dim small">${(p.history || []).slice(-4).reverse().map(h => `${fmtDate(h.date)}: ${V(h.kcal.toLocaleString() + ' kcal')} · ${esc(h.reason)}`).join('<br>')}</div>` : ''}
    </section>
    <section class="card">
      <h2 class="h2">Weigh-ins</h2>
      ${list.length ? `<div class="wlist">${list.map(s => `<div class="wrow"><span>${fmtDate(s.d, {weekday: 'short', month: 'short', day: 'numeric'})}</span>${V(lbFmt(s.lb) + ' lb')}<button class="icon-btn ${S.confirm === 'wdel-' + s.d ? 'armed' : ''}" data-n="wdel" data-v="${s.d}" aria-label="${S.confirm === 'wdel-' + s.d ? 'Tap again to delete' : 'Delete'} weigh-in ${s.d}">${ICON.x}</button></div>`).join('')}</div>` : '<p class="dim small" style="margin:0">No weigh-ins yet.</p>'}
      <div class="row"><input type="date" class="field" data-nb="wpastd" max="${today()}" value="${esc(N.wPastD || '')}" aria-label="Date"><input class="field c" data-nb="wpastv" inputmode="decimal" placeholder="lb" style="width:90px" value="${esc(N.wPastV || '')}" aria-label="Weight"><button class="btn sm" data-n="wpast">Add past weigh-in</button></div>
    </section>
  </div>`;
}
function drawWeightChart() {
  const el = $('#wchart'); if (!el) return;
  const ws = weightStats(), s = ws.series;
  if (s.length < 2) { el.innerHTML = '<div class="empty" style="margin-top:8px">Your chart starts after 2 weigh-ins.</div>'; return; }
  const W = Math.max(280, el.clientWidth), H = 240, m = {l: 44, r: 16, t: 16, b: 28}, iw = W - m.l - m.r, ih = H - m.t - m.b;
  const avg = s.map(p => ({t: p.t, v: avgAround(s, p.d, 7).avg}));
  const ys = s.map(p => p.lb).concat(ws.goal ? [ws.goal] : []);
  const lo = Math.floor(Math.min(...ys) - 1), hi = Math.ceil(Math.max(...ys) + 1);
  const x0 = s[0].t, x1 = Math.max(s[s.length - 1].t, x0 + 7 * DAY);
  const X = t => m.l + (t - x0) / (x1 - x0) * iw, Y = v => m.t + ih - (v - lo) / (hi - lo) * ih;
  const step = Math.max(1, Math.ceil((hi - lo) / 5));
  let g = '';
  for (let v = lo; v <= hi; v += step) g += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="axis-n" x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  const days = (x1 - x0) / DAY, every = days > 60 ? 14 : days > 21 ? 7 : days > 10 ? 3 : 1;
  for (let t = x0; t <= x1 + 1; t += every * DAY) g += `<text class="axis-t" x="${X(t)}" y="${H - 8}" text-anchor="middle">${new Date(t).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</text>`;
  if (ws.goal && ws.goal >= lo && ws.goal <= hi) g += `<line class="goal" x1="${m.l}" x2="${W - m.r}" y1="${Y(ws.goal)}" y2="${Y(ws.goal)}"/><text class="axis-t" x="${W - m.r}" y="${Y(ws.goal) - 5}" text-anchor="end">Goal ${ws.goal}</text>`;
  const line = avg.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`).join('');
  g += `<path class="ln" d="${line}"/>`;
  g += s.map(p => `<circle class="wdot" cx="${X(p.t)}" cy="${Y(p.lb)}" r="3.5"/>`).join('');
  g += `<rect class="hit" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}"/>`;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="height:${H}px">${g}</svg>`;
  const svg = el.querySelector('svg');
  const move = e => { const r = svg.getBoundingClientRect(); const px = (e.clientX - r.left) * (W / r.width); let b = 0, bd = Infinity; s.forEach((p, i) => { const dd = Math.abs(X(p.t) - px); if (dd < bd) { bd = dd; b = i; } });
    showTip(`${new Date(s[b].t).toLocaleDateString(undefined, {weekday: 'short', month: 'short', day: 'numeric'})}<br>Weigh-in: ${V(lbFmt(s[b].lb) + ' lb')}<br>7-day avg: ${V(lbFmt(avg[b].v) + ' lb')}`, r.left + X(s[b].t) * (r.width / W), r.top + Y(s[b].lb) * (r.height / H)); };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move); svg.addEventListener('pointerleave', hideTip);
}
function saveWeight(d, v) {
  const lb = num(v); if (!lb || lb < 60 || lb > 600) { toast('Enter your weight in lb'); return false; }
  saveDoc('weights/' + d, {lb: Math.round(lb * 10) / 10, t: Date.now()});
  if (!N.profile.startWeight && hasProfile()) saveDoc('nutrition/profile', {...N.profile, startWeight: Math.round(lb * 10) / 10});
  return true;
}

/* ---------- view: meal plan ---------- */
const SHORT = {beefc: 'Ground beef 93/7', whey: 'Whey (CBUM)', cor: 'Cream of rice', spotr: 'Sweet potato', avo: 'Avocado', milk1: '1% milk', skim: 'Skim milk', banana: 'Banana', apple: 'Apple', blueb: 'Blueberries', straw: 'Strawberries', rice: 'White rice', pb: 'Peanut butter', cheerios: 'Cheerios'};
const shortName = k => SHORT[k] || PF[k].n.replace(/ \((cooked|raw|dry)\)$/, '');
function mealName(id) {
  const m = MEALS[id], sw = planDoc().swaps || {};
  if (!m.items.some((_, i) => sw[id + ':' + i])) return m.n;
  const ns = mealItems(id).map(([k]) => shortName(k).replace(/ \(.+\)$/, '').replace(/ 93\/7$/, '')).map((x, i) => i ? x.toLowerCase().replace(/^cbum/, 'CBUM') : x);
  return ns.length > 1 ? ns.slice(0, -1).join(', ') + ' & ' + ns[ns.length - 1] : ns[0];
}
const MY_FOODS = ['cheerios', 'milk1', 'skim', 'banana', 'straw', 'blueb', 'apple', 'beefc', 'rice', 'spotr', 'avo', 'cor', 'whey', 'pb'];
const household = (k, g) => { const f = PF[k], n = g / f.unit.g; return n >= 0.2 && n <= 12 ? ` · ${r1(n)} ${f.unit.l}` : ''; };
function planMealCard(s, id) {
  const m = MEALS[id], opts = Object.keys(MEALS).filter(k => k[0] === s.id), items = mealItems(id), tot = mealTotals(id);
  const swaps = items.map(([k, g], ii) => {
    const orig = m.items[ii][0], alts = MY_FOODS.filter(x => x !== k && PF[x].grp === PF[orig].grp);
    if (!alts.length && orig === k) return '';
    return `<label class="swaprow"><span>${esc(shortName(k))}</span><select class="sel sm" data-nb="swap" data-key="${id}:${ii}" aria-label="Swap ${esc(PF[k].n)}"><option value="">Keep</option>${orig !== k ? `<option value="__reset">${esc(shortName(orig))} (original)</option>` : ''}${alts.filter(x => x !== orig).map(x => `<option value="${x}">${esc(shortName(x))}</option>`).join('')}</select></label>`;
  }).join('');
  return `<section class="card pmeal" data-pslot="${s.id}">
    <div class="row pm-h"><div style="flex:1;min-width:0"><div class="eyebrow">${s.name}</div><h2 class="h2">${esc(mealName(id))}</h2></div><button class="btn sm primary" data-n="logplan" data-v="${id}" data-slot="${s.log}">Log</button></div>
    <div class="pm-items">${items.map(([k, g]) => `<div><span>${esc(shortName(k))}</span><span class="dim">${V(r0(g) + ' g')}${PF[k].buy || k === 'spotr' || k === 'cor' ? `<span class="small"> ${k === 'cor' ? 'dry' : k === 'spotr' ? 'raw' : 'cooked'}</span>` : ''}${household(k, g)}</span></div>`).join('')}</div>
    <div class="dim small">${macroLine(tot)}</div>
    ${opts.length > 1 || swaps ? `<details class="pm-more"><summary class="dim small">Switch or swap foods</summary>
      ${opts.length > 1 ? `<div class="gchips plain">${opts.map(k => `<button data-n="pickmeal" data-slot="${s.id}" data-v="${k}" aria-pressed="${id === k}">${esc(MEALS[k].n)}</button>`).join('')}</div>` : ''}
      ${swaps ? `<div class="swaps">${swaps}</div>` : ''}
      ${m.how ? `<p class="dim small" style="margin:0">${esc(m.how)}</p>` : ''}
    </details>` : ''}
  </section>`;
}
function openDetails(slot) { const d = document.querySelector(`[data-pslot="${slot}"] details`); if (d) d.open = true; }
function viewPlan() {
  const t = targets(), dt = planDayTotals(), pick = planPick();
  let html = `<div class="narrow">
    <div><div class="eyebrow">Meal plan</div><h1 class="page-h">What to eat</h1></div>
    <section class="card pday"><div class="pday-row">${[['kcal', dt.k, t && t.kcal], ['protein', dt.p, t && t.p], ['carbs', dt.c, t && t.c], ['fat', dt.f, t && t.f]].map(([l, v, tg]) => `<div><b>${r0(v).toLocaleString()}${l === 'kcal' ? '' : 'g'}</b><span class="dim small">${l}${tg ? ` · goal ${tg.toLocaleString()}` : ''}</span></div>`).join('')}</div>
      <p class="dim small" style="margin:0">${t ? 'The whole day below adds up to your targets. Tap Log after you eat each meal.' : 'Set up your bulk under Weight so this can be checked against your targets.'}</p></section>`;
  for (const s of SLOTS) html += planMealCard(s, pick[s.id]);
  // my meals
  const logTo = N.mealSlot || suggestSlot();
  html += `<section class="card">
    <div class="row"><h2 class="h2" style="flex:1">My meals</h2><button class="btn sm primary" data-n="build">+ Build a meal</button></div>
    <p class="dim small" style="margin:0">For anything outside the plan: search or scan the foods once, save it, then log it with one tap.</p>
    ${N.meals.length ? `<div class="row" style="gap:8px"><span class="dim small">Log to</span>${slotSelect(logTo, 'mslot').replace('data-nb="slot"', 'data-nb="mslot"')}</div>
      <div class="mymeals">${N.meals.slice().sort((a, b) => a.name.localeCompare(b.name)).map(m => `<div class="mealrow"><div style="min-width:0"><b>${esc(m.name)}</b><div class="dim small">${macroLine(sumEntries(m.items))} · ${m.items.length} item${m.items.length === 1 ? '' : 's'}</div></div>
        <div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm primary" data-n="logmymeal" data-id="${m.id}">Log</button><button class="btn sm quiet" data-n="editmeal" data-id="${m.id}">Edit</button></div></div>`).join('')}</div>` : ''}
  </section>`;
  // prep, folded away
  const prepLine = need => Object.entries(need).map(([k, g]) => { const f = PF[k]; const raw = f.buy ? g * f.buy.factor : g; const rk = f.buy ? f.buy.key : k;
    const extra = rk === 'riceDry' ? ` (${r1(raw / 185)} cups dry)` : ['beefr', 'spotr', 'chickr', 'potr', 'turkeyr'].includes(rk) ? ` (${r1(raw / 453.6)} lb)` : '';
    return `<div><span>${esc(PF[rk].n)}</span>${V(fmtG(raw) + extra)}</div>`; }).join('') || '<div><span class="dim">Nothing to batch-cook.</span></div>';
  html += `<details class="card pm-prep"><summary class="h2">Meal prep</summary>
    <p class="dim small">Cook twice a week so nothing sits in the fridge more than 4 days. Amounts are raw beef, dry rice and raw sweet potato.</p>
    <div class="prep"><div><b class="ptitle">Sunday · for Sun–Tue</b><div class="lastex">${prepLine(prepNeeds(3))}</div></div><div><b class="ptitle">Wednesday · for Wed–Sat</b><div class="lastex">${prepLine(prepNeeds(4))}</div></div></div>
    <ul class="tips">
      <li><b>Beef:</b> brown it all in one big pan (about 10 min) to 160°F, drain, then weigh into containers.</li>
      <li><b>Rice:</b> 1 cup dry makes about 3 cups cooked. Spread it out to cool and refrigerate within 2 hours.</li>
      <li><b>Sweet potatoes:</b> roast cubes at 425°F for 30 min, or microwave whole 6–8 min.</li>
      <li><b>Storage:</b> cooked beef, rice and sweet potato keep 3–4 days in the fridge, or 2–3 months frozen.</li>
    </ul></details></div>`;
  return html;
}

/* ---------- view: grocery ---------- */
function groceryItems() {
  const need = weekNeeds();
  return Object.entries(need).map(([k, g]) => { const f = PF[k]; const pk = f.pkg || {l: '', g: 0}; const count = pk.g ? Math.max(1, Math.ceil(g / pk.g - 0.05)) : 1; return {k, f, g, pk, count}; })
    .sort((a, b) => GROCERY_CATS.indexOf(a.f.cat) - GROCERY_CATS.indexOf(b.f.cat) || a.f.n.localeCompare(b.f.n));
}
function viewGrocery() {
  const items = groceryItems(), gr = N.grocery || {}, checked = gr.checked || {}, prices = gr.prices || {};
  const done = items.filter(x => checked[x.k]).length;
  let total = 0, priced = 0;
  for (const x of items) { const pr = num(prices[x.k]); if (pr != null) { total += pr * x.count; priced++; } }
  let html = `<div class="narrow">
    <div class="row" style="align-items:flex-end"><div style="flex:1"><div class="eyebrow">ShopRite list · this week</div><h1 class="page-h">Groceries</h1></div><span class="dim small">${V(done)} of ${V(items.length)} in cart</span></div>
    <p class="dim small" style="margin:0">Built from your 7-day meal plan and updated whenever you change it. Quantities are what to buy (raw meat, dry rice and pasta). Package sizes are typical; ShopRite sizes vary, so check the shelf. Add your own prices to see a weekly total; the app doesn't guess prices.</p>
    <div class="row"><button class="btn sm quiet" data-n="groreset">Start a new week (uncheck all)</button><span class="spacer"></span>${priced ? `<span class="small">Estimated total: ${V('$' + total.toFixed(2))}${priced < items.length ? `<span class="dim"> (${priced}/${items.length} priced)</span>` : ''}</span>` : ''}</div>`;
  for (const cat of GROCERY_CATS) {
    const xs = items.filter(x => x.f.cat === cat); if (!xs.length) continue;
    html += `<section class="card"><h2 class="h2">${cat}</h2><div class="glist">${xs.map(x => `<div class="gitem ${checked[x.k] ? 'got' : ''}">
      <button class="gcheck" data-n="grocheck" data-v="${x.k}" aria-pressed="${!!checked[x.k]}" aria-label="${checked[x.k] ? 'Uncheck' : 'Check'} ${esc(x.f.n)}">${ICON.check}</button>
      <div class="gmain"><span class="gname">${esc(x.f.n)}</span><span class="dim small">Need ${V(fmtG(x.g))}${x.g > 300 && !['milk1', 'skim'].includes(x.k) ? ` (${r1(x.g / 453.6)} lb)` : ''}${['milk1', 'skim'].includes(x.k) ? ` (${r1(x.g / 3900 * 128)} fl oz)` : ''} · buy ${V(x.count + ' × ' + x.pk.l)}</span></div>
      <label class="gprice"><span class="sr">Price per package</span>$<input class="field c" inputmode="decimal" data-nb="price" data-key="${x.k}" value="${esc(prices[x.k] ?? '')}" placeholder="—"></label>
    </div>`).join('')}</div></section>`;
  }
  return html + '</div>';
}

/* ---------- view: coach ---------- */
function checkinCard(full) {
  if (!hasProfile()) return `<section class="card"><h2 class="h2">Weekly check-in</h2><p class="dim small" style="margin:0">Set up your bulk under Weight to start weekly check-ins.</p><button class="btn sm primary" data-n="go" data-v="weight">Set up</button></section>`;
  const w = weeklyCheckin(), t = targets(), rec = w.rec, dismissed = rec && (N.profile.dismissed || []).includes(rec.id);
  const stat = (l, v) => `<div><span class="eyebrow">${l}</span><b>${v}</b></div>`;
  return `<section class="card rec">
    <div class="row"><h2 class="h2">Weekly check-in</h2><span class="spacer"></span><span class="dim small">week of ${fmtDate(w.week)}</span></div>
    <div class="stats3">
      ${stat('Avg weight', w.thisW ? lbFmt(w.thisW.avg) : '—')}
      ${stat('vs last week', w.change == null ? '—' : (w.change >= 0 ? '+' : '') + r1(w.change))}
      ${stat('3-wk trend', w.rate == null ? '—' : (w.rate >= 0 ? '+' : '') + r1(w.rate) + '/wk')}
      ${stat('Avg intake', w.intake ? r0(w.intake.k).toLocaleString() : '—')}
    </div>
    ${rec ? `<div class="recbox ${rec.kind}"><b>${esc(rec.title)}</b><p style="margin:4px 0 0">${rec.body}</p></div>
      ${rec.change && !dismissed ? `<div class="tgrid"><div><span class="eyebrow">Calories</span><b>${t.kcal.toLocaleString()} → ${rec.change.kcal.toLocaleString()}</b></div><div><span class="eyebrow">Protein</span><b>${t.p} → ${rec.change.p} g</b></div><div><span class="eyebrow">Carbs</span><b>${t.c} → ${rec.change.c} g</b></div><div><span class="eyebrow">Fat</span><b>${t.f} → ${rec.change.f} g</b></div></div>
        <div class="row"><button class="btn primary" data-n="recaccept">Apply new targets</button><button class="btn quiet" data-n="recdismiss">Not this week</button></div>
        <p class="dim small" style="margin:0">Nothing changes until you tap Apply.</p>` : rec.change && dismissed ? '<p class="dim small" style="margin:0">Skipped this week. A fresh check-in comes next Monday.</p>' : ''}` : ''}
    ${full && (N.profile.history || []).length > 1 ? `<details><summary class="dim small">Target history</summary><div class="dim small">${(N.profile.history || []).slice().reverse().map(h => `${fmtDate(h.date, {month: 'short', day: 'numeric'})}: ${V(h.kcal.toLocaleString() + ' kcal')} · ${h.p}P ${h.c}C ${h.f}F, ${esc(h.reason)}`).join('<br>')}</div></details>` : ''}
  </section>`;
}

function viewCoach() {
  const chips = ['How much protein do I have left today?', 'What should I eat tonight to hit my macros?', 'What gives me 80g of carbs and 40g of protein?', 'Am I gaining weight at the right pace?', 'Am I eating enough to bulk?', 'How can I hit my remaining calories without much fat?', 'What should I change about my meal plan?', 'Quick meal: I have rice, beef and avocado'];
  return `<div class="narrow">
    <div><div class="eyebrow">Coach</div><h1 class="page-h">Your coach</h1></div>
    <section class="card"><h2 class="h2">Today’s check-in</h2><p style="margin:0;color:var(--red-text)">${dailyAssessment()}</p>${targets() ? '<button class="btn block eatbtn" data-n="eat">What should I eat for the rest of today?</button>' : ''}</section>
    ${checkinCard(true)}
    <section class="card">
      <h2 class="h2">Ask</h2>
      <div class="chat" id="chat">${N.coachLog.map(m => `<div class="msg ${m.who}">${m.who === 'me' ? esc(m.text) : m.text}</div>`).join('') || '<p class="dim small" style="margin:0">Answers come from your logged food, weight and plan. Pick a question or type your own.</p>'}</div>
      <div class="gchips plain">${chips.map(c => `<button data-n="ask" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <form class="row" data-nform="ask"><input class="field" id="askin" data-nb="ask" placeholder="Ask about your food, macros or weight" style="flex:1" autocomplete="off"><button class="btn primary" type="submit">Ask</button></form>
      <p class="dim small" style="margin:0">The coach runs inside the app on your own data. It's free and needs no outside AI service.</p>
    </section>
  </div>`;
}
function ask(q) { q = String(q || '').trim(); if (!q) return; N.coachLog.push({who: 'me', text: q}, {who: 'bot', text: coachAnswer(q)}); N.coachLog = N.coachLog.slice(-20); render(); const c = $('#chat'); if (c) c.lastElementChild?.scrollIntoView({block: 'nearest'}); }

/* ---------- routing hooks used by app.js ---------- */
function nView(tab) {
  if (tab === 'food') return viewFood();
  if (tab === 'plan') return viewPlan();
  if (tab === 'weight') return viewWeight();
  if (tab === 'grocery') return viewGrocery();
  if (tab === 'coach') return viewCoach();
  return null;
}
function nAfterRender() { if (S.tab === 'weight') requestAnimationFrame(drawWeightChart); renderSheet(); }
addEventListener('resize', () => { if (S.tab === 'weight') drawWeightChart(); });

/* ---------- events (data-n attributes; app.js handles everything else) ---------- */
function setN(path, v) { const ks = path.split('.'); let o = N; for (const k of ks.slice(0, -1)) { if (o[k] == null) o[k] = {}; o = o[k]; } o[ks[ks.length - 1]] = v; }
document.addEventListener('click', e => {
  const el = e.target.closest('[data-n]'); if (!el) return;
  const a = el.dataset.n;
  if (a === 'close' && !(e.target === el || el.tagName === 'BUTTON')) return;
  e.stopPropagation();
  if (S.menuOpen) { S.menuOpen = false; renderMenu(); }
  if (!/^(fdel|wdel|delmeal|bdelmeal)$/.test(a)) S.confirm = null;
  const s = N.sheet;
  switch (a) {
    case 'go': go(el.dataset.v); break;
    case 'close': closeSheet(); break;
    case 'add': openSheet({slot: el.dataset.slot}); break;
    case 'scan': openSheet({slot: el.dataset.slot, tab: 'scan'}); break;
    case 'quick': openSheet({slot: el.dataset.slot, tab: 'quick', qa: {}}); break;
    case 'custom': openSheet({tab: 'custom', cf: {}}); break;
    case 'tab': s.tab = el.dataset.v; s.food = null; s.editIndex = null; s.buildEdit = null; if (s.tab === 'search') doSearch(); renderSheet(); break;
    case 'pick': { const f = N._pool[el.dataset.id]; if (f) pickFood(f, f.lastQty, f.lastUnit); break; }
    case 'back': s.food = null; s.editIndex = null; s.buildEdit = null; if (s.build && s.tab === 'build') s.tab = 'build'; renderSheet(); break;
    case 'fav': toggleFav(s.food); renderSheet(); break;
    case 'addfood': addFoodFromSheet(); break;
    case 'edit': {
      const d = N.date || today(), en = dayEntries(d)[+el.dataset.i]; if (!en) break;
      if (!en.per) { openSheet({tab: 'quick', slot: en.slot, qa: {name: en.name, k: en.k, p: en.p, c: en.c, f: en.f}, qaEdit: +el.dataset.i}); break; }
      const f = en.food || {id: 'entry:' + en.id, name: en.name, brand: en.brand, per: en.per, serving_g: null, portions: null};
      openSheet({slot: en.slot, editIndex: +el.dataset.i}); N.sheet.food = f; N.sheet.qty = String(en.qty); N.sheet.unit = en.unit; renderSheet(); break;
    }
    case 'dupe': { const d = N.date || today(), list = dayEntries(d).slice(), en = list[s.editIndex]; list.push({...clone(en), id: uid(), t: Date.now()}); saveDay(d, list); toast('Duplicated'); closeSheet(); render(); break; }
    case 'fdel': if (S.confirm === 'fdel') { const d = N.date || today(), list = dayEntries(d).slice(); list.splice(s.editIndex, 1); saveDay(d, list); S.confirm = null; toast('Entry deleted'); closeSheet(); render(); } else { S.confirm = 'fdel'; renderSheet(); } break;
    case 'qasave': {
      const q = s.qa || {}, k = num(q.k), p = num(q.p) || 0, c = num(q.c) || 0, f = num(q.f) || 0;
      const kcal = k != null ? k : p * 4 + c * 4 + f * 9; if (!kcal) { toast('Enter calories or macros'); break; }
      const d = N.date || today(), list = dayEntries(d).slice();
      const en = {id: uid(), slot: s.slot, name: (q.name || 'Quick add').trim() || 'Quick add', k: kcal, p, c, f, t: Date.now()};
      if (s.qaEdit != null) { en.id = list[s.qaEdit].id; list[s.qaEdit] = en; } else list.push(en);
      saveDay(d, list); toast('Added ' + r0(kcal) + ' kcal'); closeSheet(); render(); break;
    }
    case 'cfsave': {
      const c = s.cf || {}, g = num(c.g), k = num(c.k), p = num(c.p) || 0, cc = num(c.c) || 0, f = num(c.f) || 0;
      if (!(c.name || '').trim() || !g || k == null) { toast('Name, serving size (g) and calories are required'); break; }
      const id = uid(); const per = {k: k / g * 100, p: p / g * 100, c: cc / g * 100, f: f / g * 100};
      const food = {name: c.name.trim(), brand: (c.brand || '').trim() || null, src: 'my', per, serving_g: g, serving_label: `${(c.sl || '').trim() || '1 serving'} (${r1(g)} g)`, barcode: c.barcode || null};
      saveDoc('myfoods/' + id, food);
      const nf = {...food, id: 'my:' + id}; N._pool[nf.id] = nf; toast('Saved to My foods'); pickFood(nf, 1, 'srv'); break;
    }
    case 'eat': openEat(); break;
    case 'eatn': N.eat.n = +el.dataset.v; N.eat.alt = []; renderSheet(); break;
    case 'eatalt': { const i = +el.dataset.i; N.eat.alt[i] = (N.eat.alt[i] || 0) + 1; renderSheet(); break; }
    case 'eatlog': {
      const i = +el.dataset.i, meal = N._eatPlan && N._eatPlan.meals[i]; if (!meal) break;
      const slot = N.eat.slot[i] || meal.slot, d = today(), list = dayEntries(d).slice();
      for (const [k, g] of meal.opt.items) { const f = planFoodObj(k); list.push({id: uid(), slot, name: f.name, brand: null, qty: g, unit: 'g', g, per: f.per, units: unitsFor(f).map(x => ({k: x.k, l: x.l, g: x.g})), food: snapshotFood(f), t: Date.now()}); }
      saveDay(d, list); toast(`Logged ${meal.opt.n} (${r0(meal.opt.m.k)} kcal)`);
      N.eat.n = Math.max(1, N.eat.n - 1); N.eat.alt.splice(i, 1); N.eat.slot.splice(i, 1); render(); renderSheet(); break;
    }
    case 'chain': { s.q = el.dataset.v; s.tab = 'search'; s.food = null; const q = $('#fq'); if (q) q.value = s.q; renderSheet(); doSearch(true); break; }
    case 'bclookup': lookupBarcode(($('#bcin') || {}).value); break;
    case 'savemeal': {
      const d = N.date || today(), items = dayEntries(d).filter(x => x.slot === el.dataset.slot); if (!items.length) break;
      const name = `${LOG_SLOTS.find(x => x[0] === el.dataset.slot)[1]}: ${items.map(x => x.name.split(',')[0]).slice(0, 3).join(', ')}`.slice(0, 60);
      saveDoc('meals/' + uid(), {name, items: items.map(x => { const {id, t, slot, ...rest} = x; return rest; })}); toast('Saved. Find it under Meals when adding food.'); break;
    }
    case 'logmeal': { const m = N.meals.find(x => x.id === el.dataset.id); if (!m) break; const d = N.date || today(), list = dayEntries(d).slice(); for (const it of m.items) list.push({...clone(it), id: uid(), slot: s.slot, t: Date.now()}); saveDay(d, list); toast(`Logged ${m.name}`); closeSheet(); render(); break; }
    case 'delmeal': if (S.confirm === 'mdel-' + el.dataset.id) { saveDoc('meals/' + el.dataset.id, null); S.confirm = null; } else S.confirm = 'mdel-' + el.dataset.id; renderSheet(); break;
    case 'copyprev': { const d = N.date || today(), list = dayEntries(d).slice(); for (const it of dayEntries(addDays(d, -1)).filter(x => x.slot === el.dataset.slot)) list.push({...clone(it), id: uid(), t: Date.now()}); saveDay(d, list); toast('Copied from yesterday'); render(); break; }
    case 'copyday': { const d = N.date || today(), list = dayEntries(addDays(d, -1)).map(it => ({...clone(it), id: uid(), t: Date.now()})); saveDay(d, list); toast('Copied all of yesterday'); render(); break; }
    case 'day': { const v = +el.dataset.v, cur = N.date || today(); N.date = v === 0 ? today() : addDays(cur, v) > today() ? today() : addDays(cur, v); render(); break; }
    case 'build': openSheet({tab: 'build', build: {id: null, name: '', items: []}}); break;
    case 'editmeal': { const m = N.meals.find(x => x.id === el.dataset.id); if (!m) break; openSheet({tab: 'build', build: {id: m.id, name: m.name, items: clone(m.items)}}); break; }
    case 'bdel': s.build.items.splice(+el.dataset.i, 1); renderSheet(); break;
    case 'bedit': { const it = s.build.items[+el.dataset.i]; if (!it) break; s.food = it.food || {id: 'item:' + el.dataset.i, name: it.name, brand: it.brand, per: it.per, serving_g: null, portions: null}; s.qty = String(it.qty); s.unit = it.unit; s.buildEdit = +el.dataset.i; renderSheet(); break; }
    case 'bsave': {
      const b = s.build, name = (b.name || '').trim();
      if (!b.items.length) { toast('Add at least one food'); break; }
      if (!name) { toast('Give the meal a name'); const i = $('#bname'); if (i) i.focus(); break; }
      saveDoc('meals/' + (b.id || uid()), {name, items: b.items}); toast(`Saved “${name}”: ${r0(sumEntries(b.items).k)} kcal`); closeSheet(); render(); break;
    }
    case 'bdelmeal': if (S.confirm === 'bdelmeal') { saveDoc('meals/' + s.build.id, null); S.confirm = null; toast('Meal deleted'); closeSheet(); render(); } else { S.confirm = 'bdelmeal'; renderSheet(); } break;
    case 'logmymeal': { const m = N.meals.find(x => x.id === el.dataset.id); if (!m) break; const slot = N.mealSlot || suggestSlot(), d = today(), list = dayEntries(d).slice(); for (const it of m.items) list.push({...clone(it), id: uid(), slot, t: Date.now()}); saveDay(d, list); toast(`Logged ${m.name} to ${LOG_SLOTS.find(x => x[0] === slot)[1]}`); render(); break; }
    case 'logplan': {
      const id = el.dataset.v, d = today(), list = dayEntries(d).slice();
      for (const [k, g] of mealItems(id)) { const f = planFoodObj(k); list.push({id: uid(), slot: el.dataset.slot, name: f.name, brand: null, qty: g, unit: 'g', g, per: f.per, units: unitsFor(f).map(x => ({k: x.k, l: x.l, g: x.g})), food: snapshotFood(f), t: Date.now()}); }
      saveDay(d, list); toast(`Logged ${mealName(id)} (${r0(mealTotals(id).k)} kcal)`); render(); break;
    }
    case 'pickmeal': { const p = clone(planDoc()); p.pick = {...planPick(), [el.dataset.slot]: el.dataset.v}; savePlan(p); N.plan = p; render(); openDetails(el.dataset.slot); break; }
    case 'grocheck': { const g = clone(N.grocery || {}); g.checked = g.checked || {}; g.checked[el.dataset.v] = !g.checked[el.dataset.v]; saveDoc('nutrition/grocery', g); render(); break; }
    case 'groreset': { const g = clone(N.grocery || {}); g.checked = {}; saveDoc('nutrition/grocery', g); toast('List reset for a new week'); render(); break; }
    case 'wsave': { const v = ($('#wtoday') || {}).value; if (saveWeight(today(), v)) { toast('Weight saved'); render(); } break; }
    case 'wsave-quick': { const v = ($('#wq') || {}).value; if (saveWeight(today(), v)) { toast('Weight saved'); render(); } break; }
    case 'wpast': { if (!N.wPastD) { toast('Pick a date'); break; } if (saveWeight(N.wPastD, N.wPastV)) { N.wPastV = ''; toast('Weigh-in saved'); render(); } break; }
    case 'wdel': if (S.confirm === 'wdel-' + el.dataset.v) { saveDoc('weights/' + el.dataset.v, null); S.confirm = null; toast('Weigh-in deleted'); render(); } else { S.confirm = 'wdel-' + el.dataset.v; render(); } break;
    case 'setupopen': N.setup = null; setupCard(); render(); window.scrollTo(0, 0); break;
    case 'setupclose': delete N.setup; render(); break;
    case 'setupcalc': render(); break;
    case 'setupsave': {
      const st = N.setup; const prof = {sex: st.sex, age: num(st.age), heightIn: (num(st.ft) || 0) * 12 + (num(st.inch) || 0), weight: num(st.weight), activity: +st.activity};
      const t = calcTargets(prof); const old = N.profile;
      const history = (old.history || []).concat([{date: today(), kcal: t.kcal, p: t.p, c: t.c, f: t.f, reason: old.targets ? 'Goal edited' : 'Starting targets'}]);
      saveDoc('nutrition/profile', {...old, ...prof, goalWeight: num(st.goalWeight), goalDate: st.goalDate || null, startWeight: old.startWeight || prof.weight, startDate: old.startDate || today(), targets: {kcal: t.kcal, p: t.p, c: t.c, f: t.f}, history});
      if (!N.weights[today()] && prof.weight) saveDoc('weights/' + today(), {lb: prof.weight, t: Date.now()});
      N.setup = undefined; delete N.setup; toast('Targets saved'); render(); break;
    }
    case 'recaccept': {
      const rec = recommendation(); if (!rec || !rec.change) break;
      const t = {kcal: rec.change.kcal, p: rec.change.p, c: rec.change.c, f: rec.change.f};
      saveDoc('nutrition/profile', {...N.profile, targets: t, history: (N.profile.history || []).concat([{date: today(), kcal: t.kcal, p: t.p, c: t.c, f: t.f, reason: rec.title}]), dismissed: (N.profile.dismissed || []).concat([rec.id])});
      toast('New targets applied'); render(); break;
    }
    case 'recdismiss': { const rec = recommendation(); if (rec) saveDoc('nutrition/profile', {...N.profile, dismissed: (N.profile.dismissed || []).concat([rec.id]).slice(-30)}); render(); break; }
    case 'ask': ask(el.dataset.v); break;
  }
}, true);
document.addEventListener('input', e => {
  const t = e.target, b = t.dataset && t.dataset.nb; if (!b) return;
  const s = N.sheet;
  if (b === 'qty') { s.qty = t.value; refreshDetailMacros(); }
  else if (b === 'unit') { const units = unitsFor(s.food), from = units.find(x => x.k === s.unit), to = units.find(x => x.k === t.value); const q = num(s.qty); if (from && to && q != null) s.qty = String(Math.round(q * from.g / to.g * 100) / 100); s.unit = t.value; renderSheet(); }
  else if (b === 'slot') { if (s) s.slot = t.value; }
  else if (b.startsWith('qa.') || b.startsWith('cf.')) setN('sheet.' + b, t.value);
  else if (b.startsWith('setup.')) { setN(b, t.value); if (t.tagName === 'SELECT' || t.type === 'date') setTimeout(render, 0); }
  else if (b === 'date') { if (t.value) { N.date = t.value > today() ? today() : t.value; render(); } }
  else if (b === 'price') { const g = clone(N.grocery || {}); g.prices = g.prices || {}; g.prices[t.dataset.key] = t.value; N.grocery = g; clearTimeout(N._pt); N._pt = setTimeout(() => saveDoc('nutrition/grocery', g), 600); }
  else if (b === 'swap') { const p = clone(planDoc()); p.swaps = p.swaps || {}; if (t.value === '__reset') delete p.swaps[t.dataset.key]; else if (t.value) p.swaps[t.dataset.key] = t.value; savePlan(p); N.plan = p; const slot = t.dataset.key[0]; setTimeout(() => { render(); openDetails(slot); }, 0); }
  else if (b === 'mslot') N.mealSlot = t.value;
  else if (b === 'eatslot') { if (N.eat) N.eat.slot[+t.dataset.i] = t.value; }
  else if (b === 'bname') { if (s && s.build) s.build.name = t.value; }
  else if (b === 'wpastd') N.wPastD = t.value; else if (b === 'wpastv') N.wPastV = t.value;
}, true);
document.addEventListener('submit', e => { const f = e.target.closest('[data-nform]'); if (!f) return; e.preventDefault(); e.stopPropagation(); const i = $('#askin'); const q = i ? i.value : ''; ask(q); }, true);
document.addEventListener('keydown', e => {
  const t = e.target; if (!t.dataset) return;
  if (e.key === 'Enter' && t.dataset.nb === 'qty') { e.preventDefault(); addFoodFromSheet(); }
  if (e.key === 'Enter' && (t.dataset.nb === 'wtoday' || t.dataset.nb === 'wq')) { e.preventDefault(); document.querySelector(t.dataset.nb === 'wq' ? '[data-n="wsave-quick"]' : '[data-n="wsave"]')?.click(); }
  if (e.key === 'Enter' && t.dataset.nb === 'bc') { e.preventDefault(); lookupBarcode(t.value); }
}, true);
// typed setup fields refresh the target preview when you leave the field
document.addEventListener('change', e => { const b = e.target.dataset && e.target.dataset.nb; if (b && b.startsWith('setup.')) setTimeout(render, 0); }, true);
