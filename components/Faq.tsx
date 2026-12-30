import { faqs, href } from '@/lib/content';
import { fits } from '@/lib/fits';
import { Arrow } from './Arrow';
import { Fit, flushed } from './Fit';
import { Reveal } from './Reveal';
import css from './Faq.module.css';

export function Faq() {
  return (
    <section id="faq" className={css.faq} data-tone="light" data-cover aria-labelledby="faq-title">
      <Reveal className={`five ${css.in}`} amount={0.15}>
        <div className={css.head}>
          <Fit id="faq-title" className="hold" fit={fits.faq} />
          <p className={`${css.lead}`}>Straight answers. For refunds, devices, certificates and everything else, every answer is in one place.</p>
          <a className={`btn ${css.all}`} href={href.faqs}>Read all FAQs <Arrow /></a>
        </div>
        <dl className={css.list}>
          {faqs.map((f) => (
            <div key={f.id}>
              <dt>{f.q}</dt>
              <dd><strong style={flushed(f.short)}>{f.short}</strong> <span>{f.a}</span></dd>
            </div>
          ))}
        </dl>
      </Reveal>
      <div className={css.more}>
        <p>Run a counselling agency or a college? <a className="link" href={href.partners}>See our partner programme</a></p>
        <p>More fields coming. <a className="link" href={href.contact}>Tell us which career you want to try next</a></p>
      </div>
    </section>
  );
}
