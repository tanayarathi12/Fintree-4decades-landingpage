/**
 * The lists and longer copy. Taken from 4decades.careers (landing, FAQs and About pages), lightly edited.
 */

/** Where the app lives. Set NEXT_PUBLIC_APP_ORIGIN to an empty string once this page is served by the app itself. */
const ORIGIN = process.env.NEXT_PUBLIC_APP_ORIGIN ?? 'https://4decades.careers';
const to = (path: string) => `${ORIGIN}${path}`;

export const href = {
  /** this page is the home page */
  home: '/',
  signup: to('/signup'),
  reserve: to('/signup?redirectTo=%2Fcheckout'),
  login: to('/login'),
  demo: to('/demo'),
  about: to('/about'),
  contact: to('/contact'),
  partners: to('/partners'),
  faqs: to('/faqs'),
  privacy: to('/privacy'),
  terms: to('/terms'),
  refund: to('/refund-policy'),
  shipping: to('/shipping-policy'),
  whatsapp: 'https://wa.me/918888733330?text=Hi%2C%20I%20have%20a%20question%20about%20the%204Decades%20career%20programme.',
  email: 'mailto:support@4decades.careers',
  youtube: 'https://www.youtube.com/@4DecadesCareers',
  instagram: 'https://www.instagram.com/4decades.careers/',
  linkedin: 'https://www.linkedin.com/company/4decadescareers/',
};

export const YEARS = 40;
export const WEEKS_PER_YEAR = 52;
export const WEEKS = YEARS * WEEKS_PER_YEAR; // 2,080

export type CareerId = 'research' | 'banking' | 'venture' | 'wealth';
export interface Career {
  id: CareerId;
  name: string;
  fit: [string, string];
  what: string;
  goodFit: string;
  /** a second, shorter form is for phones */
  path: (string | [full: string, short: string])[];
  colour: string;
  /** One small call from the job. The same made-up tea company runs through all four. */
  call: { ask: string; options: [{ label: string; reply: string }, { label: string; reply: string }] };
}
/** In the order of the slabs in the logo: white, yellow, sage, cyan. */
export const careers: Career[] = [
  {
    id: 'research', name: 'Equity Research', fit: ['Equity', 'Research'], colour: '#faf5ec',
    what: 'Study a company, form a view on the stock and defend it.',
    goodFit: 'you like being right and can explain why.',
    path: ['Analyst', 'Sector lead', 'Head of research'],
    call: {
      ask: 'In one year the tea company’s profit grew 20% and its share price doubled. Your view?',
      options: [
        { label: 'Still worth buying', reply: 'The yellow is your forecast, still climbing. Now explain what everyone else has missed.' },
        { label: 'Too expensive', reply: 'Good company, wrong price. Now defend that to a room that disagrees.' },
      ],
    },
  },
  {
    id: 'banking', name: 'Investment Banking', fit: ['Investment', 'Banking'], colour: '#ffda00',
    what: 'Work on a deal: the model, the pitch and the pressure.',
    goodFit: 'you like pace, detail and big outcomes.',
    path: ['Analyst', 'VP', 'Managing director'],
    call: {
      ask: 'You advise the tea company on its sale. The night before signing, the buyer wants 10% off. What do you tell your client?',
      options: [
        { label: 'Take the lower price', reply: 'Signed by morning, once you’ve redone the model tonight.' },
        { label: 'Hold the price', reply: 'The room goes quiet. Now find out what each side really wants.' },
      ],
    },
  },
  {
    id: 'wealth', name: 'Private Wealth', fit: ['Private', 'Wealth'], colour: '#9cb6ae',
    what: 'Plan a client’s money and earn their trust.',
    goodFit: 'you like long relationships and advising people.',
    path: [['Relationship manager', 'RM'], 'Senior advisor', 'Head of wealth'],
    call: {
      ask: 'Markets fell hard today. At 11 pm the tea founder, now your client, calls: “Sell everything.”',
      options: [
        { label: 'Sell everything', reply: 'You’ll sell when markets open. But you never asked what the money was for. Asking is the job.' },
        { label: 'Stay on the line', reply: '“My daughter’s fees are due in June.” Now you know what to protect.' },
      ],
    },
  },
  {
    id: 'venture', name: 'Venture Capital', fit: ['Venture', 'Capital'], colour: '#00cce8',
    what: 'Size up startups and decide which one deserves the money.',
    goodFit: 'you like people, bets and new ideas.',
    path: ['Analyst', 'Principal', 'Partner'],
    call: {
      ask: 'The tea founder has a new idea: lunch counters in metro stations. No sales yet, and she wants ₹2 crore for 10% of the company.',
      options: [
        { label: 'Back her', reply: 'You’ve just said an idea with no sales is worth ₹20 crore. You could lose all of it. That’s the job.' },
        { label: 'Wait for proof', reply: 'Safer. But another fund has just backed her rival. That’s the job.' },
      ],
    },
  },
];

export const oldWays = ['A senior’s advice', 'What friends picked', 'What pays the most', 'What parents want'];
export const betterWays = [
  { title: 'Know yourself', text: 'How you think and decide' },
  { title: 'See the job', text: 'What the work really looks like' },
  { title: 'Try the work', text: 'Do the job in a simulation' },
  { title: 'See what fits', text: 'One report on your fit' },
];

export type StepId = 'compass' | 'videos' | 'simulation' | 'echo' | 'report';
export interface Step { id: StepId; name: string; line: string; text: string; points: string[] }
export const steps: Step[] = [
  {
    id: 'compass', name: 'Mind Compass Test', line: 'Start with how you think.',
    text: '48 questions on how you think, decide and like to work. There are no right or wrong answers, only yours.',
    points: ['Shows how you think, decide and work', 'Unlocks your Career Insights Videos when you finish'],
  },
  {
    id: 'videos', name: 'Career Insights Videos', line: 'See what the job really involves.',
    text: 'Short videos for each of the four careers: what people in the role actually do, the skills that matter and where it can lead.',
    points: ['Watch at your own pace', 'Finish a career’s videos to unlock its simulation'],
  },
  {
    id: 'simulation', name: 'Career Simulations', line: 'Do the work. Don’t just read about it.',
    text: 'Story-style simulations that put you in the role. You make the calls in Equity Research, Investment Banking, Private Wealth and Venture Capital, and each one plays out like a day on the job.',
    points: ['Real decisions and short written answers', 'Every choice you make shapes your report'],
  },
  {
    id: 'echo', name: 'Mind Echo Test', line: 'Look back at how each one felt.',
    text: 'You’ve learned about each career and stepped into the role. Now see how your interests and decisions have changed, and which work felt most like you.',
    points: ['Opens after all four simulations', 'No right or wrong answers'],
  },
  {
    id: 'report', name: 'Career Fit Report', line: 'See where you fit.',
    text: 'One report that brings it all together: how you think, what you did and how each career felt. You’ll see your strongest fit and what to explore next.',
    points: ['Clear next steps for the career you choose', 'Take something with you: a badge for each career you finish, and a certificate'],
  },
];

export interface Advisor { id: string; career: CareerId; field: string; name: string; short: string; long: string; linkedin: string }
export const advisors: Advisor[] = [
  {
    id: 'shantanu-sudame', career: 'research', field: 'Equity Research', name: 'Shantanu Sudame, CFA',
    short: 'Investment professional at Oaklane Capital, covering Indian equities.',
    long: 'Shantanu Sudame is a CFA charterholder and a computer science engineer by qualification, with more than three years of experience in Indian equities. He follows a range of sectors and themes and has a keen interest in hunting for new investment ideas with a risk-first mindset. He is also deeply interested in AI and its applications in investing.',
    linkedin: 'https://www.linkedin.com/in/shantanu-sudame-cfa-7b2296198/',
  },
  {
    id: 'siddharth-jain', career: 'banking', field: 'Investment Banking', name: 'Siddharth Jain',
    short: 'Started at Goldman Sachs. Now in India-focused M&A advisory.',
    long: 'Siddharth is an MBA graduate and a CFA Level III cleared candidate (Charter Pending), with experience across Investment Banking. He began his career at Goldman Sachs, supporting global investment banking teams, before transitioning to India-focused M&A advisory. His experience spans the entire transaction lifecycle, including deal origination, pitching, financial modelling, due diligence, negotiations and execution, with a focus on mid-market transactions.',
    linkedin: 'https://www.linkedin.com/in/siddharth-jain-11a864157',
  },
  {
    id: 'jigar-k-shah', career: 'venture', field: 'Venture Capital', name: 'Jigar K Shah',
    short: 'Founder, 2718 VC. Ex-head of Avendus Wealth’s VC/PE business ($1.2B AUM). Early investor in Atomberg and Blue Tokai.',
    long: 'Jigar has 20+ years of full capital lifecycle experience. He brings a rare combination of being a founder, VC, and fund raising for PE/VC funds. He recently headed Avendus Wealth’s VC/PE business and managed $1.2B AUM. He is the former co-founder of 82°E with global icon Deepika Padukone, and also headed her family office. He is an early investor in companies like Mokobara, Atomberg, Blue Tokai, Supertails, Rabitat, Nua and Play Shifu, among others. Earlier he worked with Transit Capital, which invested in companies like Truecaller (IPO), Ixigo (IPO), IndusOS (acquired) and Healthify, among others.',
    linkedin: 'https://www.linkedin.com/in/jigar-k-shah-5ab3a38/',
  },
  {
    id: 'aditi-dave-furtado', career: 'wealth', field: 'Private Wealth', name: 'Aditi Dave Furtado, CFA',
    short: '25+ years in wealth at Kotak, HDFC Bank and IndusInd Bank.',
    long: 'A seasoned finance professional with over 25 years of experience, Aditi has held senior leadership positions with leading financial institutions, including the Kotak Group, HDFC Bank and IndusInd Bank. Her expertise spans Private Wealth Management, HNI and UHNI client relationships, business development and strategic leadership, with a proven track record of driving business growth, building high-performing teams and managing complex client relationships.',
    linkedin: 'https://www.linkedin.com/in/aditi-steve-furtado-cfa-9b7654128/',
  },
];

export const reviews = [
  { name: 'Ketan Srivastava', quote: 'The simulations were great and the videos were genuinely insightful. It was interactive and gave me a great degree of clarity related to the career I wanted to choose in Finance.' },
  { name: 'Viraj Shete', quote: 'Got clarity on how to approach each of the 4 industries. Actually get to experience them by keeping my foot in the shoe of these professionals.' },
  { name: 'Sarvesh Saraf', quote: 'The simulation exercise helped me to get an idea of how various finance professions vary from each other and what personality traits should I develop for each profession.' },
];

export const included = [
  'All 4 careers: Career Simulations and Career Insights Videos',
  'Mind Compass Test and Mind Echo Test',
  'One Career Fit Report across all four careers, plus badges and a certificate',
];

/**
 * Answers are the FAQ page's own; `short` is the same answer in a word. These are the ones the price
 * section above doesn't already give (cost, start date, refunds, finance background, jobs).
 */
export const faqs = [
  { id: 'working', q: 'Can I join if I’m already working?', short: 'Yes.', a: 'It’s fully online with no live sessions, so you can fit it around your job.' },
  { id: 'behind', q: 'What if I fall behind?', short: 'Tell us.', a: 'Our team will check your progress and tell you what options you have to catch up.' },
  { id: 'all-four', q: 'Do I have to try all four careers?', short: 'Yes.', a: 'That’s how you compare them. Most people start sure about one career, and trying all four is how you check.' },
  { id: 'phone', q: 'Can I do it on my phone?', short: 'No.', a: 'You can sign up on your phone, but the programme needs a laptop or desktop computer with Google Chrome. Please avoid Safari, as parts of the programme may not work properly there.' },
  { id: 'internship', q: 'Is it an internship or a course?', short: 'Neither.', a: 'An internship shows you one job at one company. A course teaches skills for a job you’ve already chosen. 4Decades comes before both, so you can choose which one to go after.' },
  { id: 'counselling', q: 'Is 4Decades career counselling?', short: 'No.', a: 'Counselling tells you about a career. 4Decades lets you do the work and decide for yourself. If you want to talk it through after, you can book a paid one-on-one session with an advisor.' },
];

export const advisorById = (id: string) => advisors.find((a) => a.id === id)!;
export const careerById = (id: CareerId) => careers.find((c) => c.id === id)!;
