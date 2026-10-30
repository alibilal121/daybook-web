import { Camera, Check, Crown, Download, Gift, GraduationCap, Heart, Headphones, Image, Infinity, Languages, Users } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';

const BENEFIT_KEYS = ["title", "description", "preview", "name", "coverAction", "badge", "cover", "coverDetail", "lessons", "lessonsDetail", "members", "membersDetail", "imageLabel", "hearts", "heartsDetail", "languageOffline", "languageOfflineDetail", "schoolOffline", "schoolOfflineDetail", "support", "supportDetail", "competitions", "competitionsDetail", "comingSoon", "offlineNote"];

export default function ProBenefitsPreview() {
  const { lang, t } = useLocale();
  const text = Object.fromEntries(BENEFIT_KEYS.map(key => [key, t(`pro.benefits.${key}`)]));
  return <section className="pro-benefits-preview" aria-labelledby="pro-benefits-heading">
    <header><h2 id="pro-benefits-heading">{text.title}</h2><p>{text.description}</p></header>
    <div className="pro-benefits-layout">
      <figure className="pro-profile-preview" aria-label={text.imageLabel}>
        <div className="pro-profile-preview-cover">
          <svg viewBox="0 0 640 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect width="640" height="240" fill="#244f46"/><circle cx="500" cy="55" r="37" fill="#e4d6ae"/>
            <path d="M0 164Q115 48 245 143T490 130T670 132V240H0Z" fill="#468577"/>
            <path d="M0 207Q150 103 320 186T670 154V240H0Z" fill="#173d35"/>
            <path d="M0 228Q240 164 440 219T660 194V240H0Z" fill="#102e28"/>
          </svg>
          <span className="pro-preview-cover-action"><Camera size={14} aria-hidden="true"/>{text.coverAction}</span>
        </div>
        <div className="pro-profile-preview-identity"><span className="pro-preview-avatar" aria-hidden="true">{lang === 'ar' ? 'أ' : 'E'}</span><strong>{text.name}</strong></div>
        <figcaption><span className="pro-preview-label"><Crown size={14} aria-hidden="true"/>{text.badge}</span><span>{text.preview}</span></figcaption>
      </figure>
      <ul className="pro-benefit-list">
        {[{ Icon: Heart, title: text.hearts, detail: text.heartsDetail }, { Icon: Infinity, title: text.lessons, detail: text.lessonsDetail }, { Icon: Languages, title: text.languageOffline, detail: text.languageOfflineDetail }, { Icon: GraduationCap, title: text.schoolOffline, detail: text.schoolOfflineDetail }, { Icon: Headphones, title: text.support, detail: text.supportDetail }, { Icon: Image, title: text.cover, detail: text.coverDetail }, { Icon: Users, title: text.members, detail: text.membersDetail }].map(({ Icon, title, detail }) => <li key={title}><span className="pro-benefit-icon"><Icon size={21} aria-hidden="true"/></span><div><h3><Check size={14} aria-hidden="true"/>{title}</h3><p>{detail}</p></div></li>)}
      </ul>
    </div>
    <p className="pro-offline-note"><Download size={16} aria-hidden="true"/>{text.offlineNote}</p>
    <aside className="pro-competition-preview">
      <span className="pro-benefit-icon"><Gift size={22} aria-hidden="true"/></span>
      <div><h3>{text.competitions}<span className="pro-preview-label">{text.comingSoon}</span></h3><p>{text.competitionsDetail}</p></div>
    </aside>
  </section>;
}
