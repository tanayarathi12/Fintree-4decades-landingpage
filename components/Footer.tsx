import { href } from '@/lib/content';
import { Lockup } from './Mark';
import css from './Footer.module.css';

const links = [['Log in', href.login], ['About us', href.about], ['Contact', href.contact], ['Partner with us', href.partners], ['Privacy policy', href.privacy], ['Terms and conditions', href.terms], ['Refund policy', href.refund], ['Shipping and delivery', href.shipping]];
const social = [['YouTube', href.youtube], ['Instagram', href.instagram], ['LinkedIn', href.linkedin]];
const out = { target: '_blank', rel: 'noopener noreferrer' };

export function Footer() {
  return (
    <footer className={css.foot} data-tone="dark" data-cover>
      <div className={`five ${css.top}`}>
        <div className={css.home}>
          <a href={href.home} aria-label="4Decades By FinTree, home"><Lockup /></a>
          <p className={css.legal}>© 2026 FinTree Education Private Limited</p>
        </div>
        <ul className={css.links}>{links.map(([t, h]) => <li key={h}><a href={h}>{t}</a></li>)}</ul>
        <div className={css.talk}>
          <a href={href.whatsapp} {...out}>+91 88887 33330<span className="sr"> on WhatsApp, opens in a new tab</span></a>
          <a href={href.email}>support@4decades.careers</a>
          <ul>{social.map(([t, h]) => <li key={h}><a href={h} {...out}>{t}<span className="sr">, opens in a new tab</span></a></li>)}</ul>
        </div>
      </div>
    </footer>
  );
}
