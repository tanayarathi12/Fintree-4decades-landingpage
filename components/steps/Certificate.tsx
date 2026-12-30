import { Mark } from '../Mark';
import css from './Certificate.module.css';

/** The certificate of completion, redrawn from the live site's. Always marked as a sample. */
export function Certificate({ className }: { className?: string }) {
  return (
    <div className={`${css.card} ${className ?? ''}`} role="img" aria-label="A sample certificate of completion">
      <svg className={css.curves} viewBox="0 0 800 566" preserveAspectRatio="none" aria-hidden="true">
        <path transform="translate(95 0)" d="M470-20C430 90 470 214 590 210 690 206 730 110 830 96" fill="none" stroke="#5fdcef" strokeWidth="38" />
        <path d="M-20 500C40 470 84 512 70 590" fill="none" stroke="#5fdcef" strokeWidth="38" />
        <path d="M830 380C740 380 700 420 716 470 730 512 722 540 706 590" fill="none" stroke="#f6d94a" strokeWidth="38" />
      </svg>
      <div className={css.face} aria-hidden="true">
        <p className={css.brand}><Mark /><span>4Decades<small>By FinTree</small></span></p>
        <p className={css.big}>Certificate</p>
        <p className={css.of}>of Completion</p>
        <div className={css.row}>
          <div><p className={css.small}>Presented to</p><p className={css.name}>Student Name</p></div>
          <p className={css.for}>For gaining insight into the role, responsibilities and daily work of an Equity Research professional at 4Decades.</p>
        </div>
      </div>
      <span className={css.sample} aria-hidden="true">Sample</span>
    </div>
  );
}
