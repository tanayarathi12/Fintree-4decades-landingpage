/**
 * "₹6,999", outlined from Archivo ExtraBold (1000 units to the em, y up), and a way to build it
 * from slabs. Each row of slabs is cut to the outline's own edges, so the curves stay true.
 * The comma is redrawn as one bar at the logo's lean.
 * To change the price, export new outlines with fontTools and replace these two strings.
 */
const WIDE = 'M299 0 66 230V364H289Q324 364 346 379Q368 394 376 422H66V496H376Q368 524 346 539Q325 554 289 554H66V687H646V613H512Q532 590 544 560Q557 531 561 496H646V422H560Q554 363 525 320Q495 277 448 253Q401 230 338 230H307L538 0ZM972 -12Q902 -12 848 7Q794 26 757 66Q720 107 701 171Q683 235 683 325Q683 428 701 499Q720 571 756 615Q792 659 846 679Q900 699 971 699Q1053 699 1110 672Q1168 645 1199 595Q1229 545 1229 475H1072Q1072 509 1060 533Q1048 556 1026 567Q1003 579 970 579Q923 579 898 557Q872 535 863 491Q854 447 853 382Q870 398 895 411Q920 424 950 432Q980 440 1011 440Q1083 440 1137 414Q1191 387 1220 339Q1250 290 1250 222Q1250 149 1215 96Q1180 44 1118 16Q1055 -12 972 -12ZM970 108Q1007 108 1032 122Q1057 135 1070 160Q1083 185 1083 218Q1083 252 1070 277Q1057 301 1033 315Q1008 329 970 329Q934 329 908 315Q883 302 870 277Q857 253 857 218Q857 185 870 160Q883 135 908 122Q933 108 970 108ZM1392 169H1530L1440 -93H1302ZM1886 -12Q1805 -12 1747 15Q1689 43 1658 93Q1627 143 1627 212H1785Q1785 178 1797 155Q1809 131 1831 120Q1854 108 1887 108Q1934 108 1959 130Q1984 153 1994 196Q2003 240 2003 305Q1988 290 1963 277Q1937 263 1907 255Q1878 247 1846 247Q1774 247 1720 274Q1666 300 1637 349Q1607 398 1607 465Q1607 539 1642 591Q1677 644 1739 671Q1802 699 1884 699Q1955 699 2009 680Q2063 661 2100 621Q2137 581 2156 516Q2174 452 2174 362Q2174 259 2156 188Q2137 116 2101 72Q2065 28 2011 8Q1957 -12 1886 -12ZM1886 358Q1923 358 1949 371Q1974 385 1987 410Q2000 434 2000 468Q2000 502 1987 527Q1974 551 1949 565Q1924 579 1887 579Q1850 579 1825 565Q1800 551 1787 527Q1774 502 1774 468Q1774 435 1787 410Q1799 385 1824 372Q1849 358 1886 358ZM2516 -12Q2435 -12 2377 15Q2319 43 2288 93Q2257 143 2257 212H2415Q2415 178 2427 155Q2439 131 2461 120Q2484 108 2517 108Q2564 108 2589 130Q2614 153 2624 196Q2633 240 2633 305Q2618 290 2593 277Q2567 263 2537 255Q2508 247 2476 247Q2404 247 2350 274Q2296 300 2267 349Q2237 398 2237 465Q2237 539 2272 591Q2307 644 2369 671Q2432 699 2514 699Q2585 699 2639 680Q2693 661 2730 621Q2767 581 2786 516Q2804 452 2804 362Q2804 259 2786 188Q2767 116 2731 72Q2695 28 2641 8Q2587 -12 2516 -12ZM2516 358Q2553 358 2579 371Q2604 385 2617 410Q2630 434 2630 468Q2630 502 2617 527Q2604 551 2579 565Q2554 579 2517 579Q2480 579 2455 565Q2430 551 2417 527Q2404 502 2404 468Q2404 435 2417 410Q2429 385 2454 372Q2479 358 2516 358ZM3146 -12Q3065 -12 3007 15Q2949 43 2918 93Q2887 143 2887 212H3045Q3045 178 3057 155Q3069 131 3091 120Q3114 108 3147 108Q3194 108 3219 130Q3244 153 3254 196Q3263 240 3263 305Q3248 290 3223 277Q3197 263 3167 255Q3138 247 3106 247Q3034 247 2980 274Q2926 300 2897 349Q2867 398 2867 465Q2867 539 2902 591Q2937 644 2999 671Q3062 699 3144 699Q3215 699 3269 680Q3323 661 3360 621Q3397 581 3416 516Q3434 452 3434 362Q3434 259 3416 188Q3397 116 3361 72Q3325 28 3271 8Q3217 -12 3146 -12ZM3146 358Q3183 358 3209 371Q3234 385 3247 410Q3260 434 3260 468Q3260 502 3247 527Q3234 551 3209 565Q3184 579 3147 579Q3110 579 3085 565Q3060 551 3047 527Q3034 502 3034 468Q3034 435 3047 410Q3059 385 3084 372Q3109 358 3146 358Z';
const NARROW = 'M236 0 39 234V342H183Q213 342 234 361Q255 380 260 421H39V496H260Q256 538 237 556Q219 575 183 575H39V687H526V612H385Q400 589 408 560Q416 530 418 496H526V421H418Q412 355 385 311Q358 266 309 246Q260 226 189 233L196 278L435 0ZM734 -12Q684 -12 646 4Q608 20 583 58Q559 96 546 162Q534 228 534 326Q534 435 546 507Q559 579 584 621Q610 663 647 681Q685 699 736 699Q793 699 832 676Q871 652 891 602Q911 552 911 473H784Q784 515 779 540Q774 564 763 576Q751 587 732 587Q706 587 693 566Q680 545 675 500Q671 454 671 379Q680 398 697 412Q713 425 734 432Q754 439 776 439Q824 439 858 416Q892 393 910 346Q928 299 928 229Q928 144 904 91Q880 38 837 13Q794 -12 734 -12ZM733 100Q757 100 771 114Q784 127 789 154Q793 181 793 220Q793 256 789 280Q784 305 771 317Q758 330 734 330Q711 330 697 317Q684 305 678 280Q673 256 673 220Q673 180 678 154Q683 127 696 114Q709 100 733 100ZM1026 158H1122L1036 -92H940ZM1350 -12Q1294 -12 1255 12Q1215 36 1195 86Q1175 136 1175 215H1303Q1303 173 1307 148Q1312 123 1323 111Q1335 100 1354 100Q1380 100 1393 121Q1406 142 1410 188Q1415 234 1415 309Q1406 290 1390 276Q1373 262 1353 255Q1332 248 1310 248Q1262 248 1228 271Q1194 295 1176 342Q1158 388 1158 458Q1158 544 1182 597Q1206 650 1250 675Q1293 699 1352 699Q1402 699 1440 684Q1478 668 1503 629Q1528 591 1540 526Q1552 460 1552 362Q1552 253 1540 181Q1527 108 1502 66Q1476 24 1439 6Q1401 -12 1350 -12ZM1352 357Q1376 357 1389 370Q1402 383 1408 407Q1413 432 1413 467Q1413 507 1408 534Q1403 560 1390 574Q1377 587 1353 587Q1329 587 1315 574Q1302 560 1297 534Q1292 507 1292 467Q1292 431 1297 407Q1303 382 1315 370Q1328 357 1352 357ZM1776 -12Q1720 -12 1681 12Q1641 36 1621 86Q1601 136 1601 215H1729Q1729 173 1733 148Q1738 123 1749 111Q1761 100 1780 100Q1806 100 1819 121Q1832 142 1836 188Q1841 234 1841 309Q1832 290 1816 276Q1799 262 1779 255Q1758 248 1736 248Q1688 248 1654 271Q1620 295 1602 342Q1584 388 1584 458Q1584 544 1608 597Q1632 650 1676 675Q1719 699 1778 699Q1828 699 1866 684Q1904 668 1929 629Q1954 591 1966 526Q1978 460 1978 362Q1978 253 1966 181Q1953 108 1928 66Q1902 24 1865 6Q1827 -12 1776 -12ZM1778 357Q1802 357 1815 370Q1828 383 1834 407Q1839 432 1839 467Q1839 507 1834 534Q1829 560 1816 574Q1803 587 1779 587Q1755 587 1741 574Q1728 560 1723 534Q1718 507 1718 467Q1718 431 1723 407Q1729 382 1741 370Q1754 357 1778 357ZM2202 -12Q2146 -12 2107 12Q2067 36 2047 86Q2027 136 2027 215H2155Q2155 173 2159 148Q2164 123 2175 111Q2187 100 2206 100Q2232 100 2245 121Q2258 142 2262 188Q2267 234 2267 309Q2258 290 2242 276Q2225 262 2205 255Q2184 248 2162 248Q2114 248 2080 271Q2046 295 2028 342Q2010 388 2010 458Q2010 544 2034 597Q2058 650 2102 675Q2145 699 2204 699Q2254 699 2292 684Q2330 668 2355 629Q2380 591 2392 526Q2404 460 2404 362Q2404 253 2392 181Q2379 108 2354 66Q2328 24 2291 6Q2253 -12 2202 -12ZM2204 357Q2228 357 2241 370Q2254 383 2260 407Q2265 432 2265 467Q2265 507 2260 534Q2255 560 2242 574Q2229 587 2205 587Q2181 587 2167 574Q2154 560 2149 534Q2144 507 2144 467Q2144 431 2149 407Q2155 382 2167 370Q2180 357 2204 357Z';
const CAP = 687, OVER = 12, TAIL = 95; // height of a flat-topped digit, how far round ones overshoot, how far the comma hangs

/** the figure's own box, edge to edge and baseline to flat top, in font units: the page reserves exactly this shape */
export const FIGURE = {
  wide: { left: 66, width: 3368, height: CAP, stretch: 104, comma: { left: 1302, top: 169, low: -93, thick: 138 } },
  narrow: { left: 39, width: 2365, height: CAP, stretch: 66, comma: { left: 940, top: 158, low: -92, thick: 96 } },
};

type Point = [x: number, y: number];

/** outline to straight pieces; the curves are quadratic */
function trace(d: string): Point[][] {
  const tok = d.match(/[MLHVQZ]|-?\d+/g)!, out: Point[][] = [];
  let i = 0, x = 0, y = 0, cmd = '', line: Point[] = [];
  const n = () => Number(tok[i++]);
  while (i < tok.length) {
    if (/[A-Z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'Z') { out.push(line); line = []; continue; }
    if (cmd === 'M') { x = n(); y = n(); line = [[x, y]]; cmd = 'L'; continue; }
    if (cmd === 'H') x = n(); else if (cmd === 'V') y = n(); else if (cmd === 'L') { x = n(); y = n(); } else {
      const a = n(), b = n(), c = n(), e = n();
      for (let k = 1; k < 9; k++) { const t = k / 9, u = 1 - t; line.push([u * u * x + 2 * u * t * a + t * t * c, u * u * y + 2 * u * t * b + t * t * e]); }
      x = c; y = e;
    }
    line.push([x, y]);
  }
  return out;
}

/** the parts of a horizontal line that fall inside the figure */
function inside(shape: Point[][], y: number): [number, number][] {
  const hits: [number, number][] = [];
  for (const line of shape) for (let k = 0; k < line.length; k++) {
    const [x0, y0] = line[k], [x1, y1] = line[(k + 1) % line.length];
    if ((y0 <= y) !== (y1 <= y)) hits.push([x0 + ((y - y0) / (y1 - y0)) * (x1 - x0), y1 > y0 ? 1 : -1]);
  }
  hits.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  let wind = 0, from = 0;
  for (const [x, dir] of hits) { if (wind === 0) from = x; wind += dir; if (wind === 0 && x - from > 6) out.push([from, x]); }
  return out;
}

export interface Figure { cells: Float32Array; count: number; size: number; width: number; height: number; lift: number; front: number }

/**
 * Lay about `total` slabs, two deep, into the figure at `height` world units tall.
 * Cells are x, y, z triples: x centred, y from the floor with the comma's tail just clear of it.
 */
export function figure(narrow: boolean, height: number, total: number, slab: { w: number; h: number; d: number; lean: number }): Figure {
  const shape = trace(narrow ? NARROW : WIDE), box = narrow ? FIGURE.narrow : FIGURE.wide, unit = height / CAP;
  const mid = box.left + box.width / 2, lift = TAIL * unit + 0.2;
  const lay = (s: number) => {
    const out: number[] = [], wide = (slab.w * s) / unit;
    /* a whole number of rows between the baseline and the top, so every digit starts and ends on a clean edge */
    const rows = Math.round((CAP * unit) / (slab.d * 1.1 * s)), row = CAP / rows, below = Math.ceil(TAIL / row);
    for (let r = -below; r < rows; r++) {
      const y = (r + 0.5) * row;
      if (y < -TAIL) continue;
      /* squash the overshoot of the round digits into those same rows, and take the first and last
         rows from a little further in, or every curve would end in a nub */
      const inward = r < 0 ? 0 : r < 2 ? 0.42 : r > rows - 3 ? -0.42 : 0, at = y < 0 ? y : -OVER + ((y + inward * row) / CAP) * (CAP + 2 * OVER);
      for (const [a, b] of inside(shape, at)) {
        /* never a hole: where slabs don't divide evenly they overlap a little instead */
        const n = Math.max(1, Math.ceil((b - a) / wide - 0.04));
        for (let k = 0; k < n; k++) {
          const x = n === 1 ? (a + b) / 2 : a + wide / 2 + (k / (n - 1)) * (b - a - wide);
          /* slabs lean as they go back, so their front edges are what has to meet the outline */
          for (const z of [0.5, -0.5]) out.push((x - mid) * unit + slab.lean * slab.h * s * (0.5 + (0.5 - z) * 1.03), y * unit + lift + (k % 2) * 0.006, z * slab.h * s * 1.03 + (k % 2) * 0.012);
        }
      }
    }
    return out;
  };
  /* the answer for today's price and 2,080 slabs. If either changes this no longer fits, and the search below finds the new one */
  const known = narrow ? 0.7324 : 0.835, first = lay(known), fits = first.length / 3 <= total && first.length / 3 > total - 80;
  let lo = 0.3, hi = fits ? known : 1.6, best = fits ? first : lay(hi), size = hi;
  for (let k = 0; !fits && k < 15; k++) { const s = (lo + hi) / 2, c = lay(s); if (c.length / 3 > total) lo = s; else { hi = size = s; best = c; } }
  return { cells: new Float32Array(best), count: best.length / 3, size, width: box.width * unit, height, lift, front: slab.h * size * 1.015 };
}
