/* Made by scripts/fit.mjs from scripts/headlines.json. To change a headline, change it there and run `npm run fit`. */
/** the words, their font-stretch in %, and the empty space their first letter carries, in ems */
export type Line = readonly [text: string, stretch: number, inset: number];
/** `size` is the font size in hundredths of the headline's own width */
export interface FitSet { size: number; lines: readonly Line[] }
export const SPACING = -0.006;
export const fits = {
  heroWide: { size: 6.821, lines: [["Find the career that fits you.", 108.5, 0.0782], ["Not the one you fall into.", 125, 0.0845]] },
  heroTall: { size: 14.197, lines: [["Find the career", 96, 0.0718], ["that fits you.", 117, 0.0237], ["Not the one", 125, 0.0845], ["you fall into.", 119.75, 0.0023]] },
  advice: { size: 8.431, lines: [["Everyone has advice.", 115, 0.0813], ["Nobody lets you try.", 125, 0.0845]] },
  adviceTall: { size: 21.423, lines: [["Everyone", 101.75, 0.0765], ["has advice.", 83.25, 0.0518], ["Nobody", 125, 0.0845], ["lets you try.", 83.5, 0.052]] },
  demo: { size: 17.956, lines: [["Try a year on", 90.75, 0.0215], ["an equity", 125, 0.0378], ["research desk.", 74.25, 0.0462]] },
  years: { size: 18.098, lines: [["A career lasts", 80.25, 0.0038], ["40 years.", 125, 0.0235], ["4 Decades.", 102, 0.0258]], zero: 0.7804, years: 4.0529, decades: 4.9842 },
  weeks: { size: 13.212, lines: [["Try the work", 125, 0.0244], ["for 3 weeks first.", 94.5, 0.011]] },
  steps: { size: 22.513, lines: [["Your next", 95.75, 0.0071], ["5 steps", 125, 0.0436]] },
  research: { size: 26.404, lines: [["Equity", 125, 0.0845], ["Research", 79.25, 0.0588]] },
  banking: { size: 20.397, lines: [["Investment", 87.25, 0.065], ["Banking", 125, 0.0845]] },
  wealth: { size: 23.955, lines: [["Private", 122.75, 0.0836], ["Wealth", 125, 0.0082]] },
  venture: { size: 23.615, lines: [["Venture", 110.25, 0.0133], ["Capital", 125, 0.055]] },
  again: { size: 11.602, lines: [["Which one felt", 124.25, 0.0082], ["most like you?", 125, 0.065]] },
  advisors: { size: 8.966, lines: [["Meet our advisors.", 125, 0.0845]] },
  count: { size: 20.53, lines: [["80,000+", 125, 0.0435]] },
  price: { size: 2.983, lines: [["Try 4 careers for less than one wrong choice costs you.", 125, 0.0244]] },
  priceTall: { size: 9.98, lines: [["Try 4 careers for", 125, 0.0244], ["less than one wrong", 103, 0.0621], ["choice costs you.", 118, 0.0426]] },
  faq: { size: 16.369, lines: [["Questions before", 68.75, 0.0341], ["you start?", 125, 0.0023]] },
  finale: { size: 18.328, lines: [["Your 40 years.", 77.25, 0.0016], ["Your call.", 125, 0.0175]] },
} as const satisfies Record<string, FitSet & Record<string, unknown>>;
