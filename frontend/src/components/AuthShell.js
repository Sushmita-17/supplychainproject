import { ShieldCheck, Truck, Warehouse } from 'lucide-react';
import { BRAND } from '../config/brand';

const PILLARS = [
  {
    icon: Warehouse,
    title: 'Godown & Procurement Control',
    desc: 'Track landed stock, purchase orders, reorder thresholds, and supplier lead times across branches.',
  },
  {
    icon: Truck,
    title: 'Regional Corridor Dispatch',
    desc: 'Monitor shipments connecting Birgunj, Kathmandu, Pokhara, Biratnagar, Butwal, and regional hubs.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Governance',
    desc: 'Full visibility for business owners and restricted operational queues for warehouse and sales teams.',
  },
];

export default function AuthShell({ children }) {
  return (
    <div className="scm-auth-grid" style={s.root}>
      {/* Left: Brand & Nepal Trade Context Pane */}
      <aside className="scm-auth-brand-pane" style={s.brandPane}>
        <div style={s.brandHeader}>
          <div style={s.logoBox}>{BRAND.shortName}</div>
          <div>
            <div style={s.brandName}>{BRAND.name}</div>
            <div style={s.brandTag}>{BRAND.tagline}</div>
          </div>
        </div>

        <div style={s.heroBlock}>
          <div style={s.eyebrow}>Nepal Trade Infrastructure</div>
          <h2 style={s.heroTitle}>
            One operating system for importers, wholesalers &amp; distributors.
          </h2>
          <p style={s.heroDesc}>
            Replace fragmented spreadsheets, paper challans, and phone-call follow-ups with structured procurement, stock control, dispatch tracking, and financial visibility.
          </p>

          <div style={s.pillarList}>
            {PILLARS.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} style={s.pillarRow}>
                  <div style={s.pillarIcon}>
                    <Icon size={16} color="#7dc4f0" />
                  </div>
                  <div>
                    <div style={s.pillarTitle}>{p.title}</div>
                    <div style={s.pillarDesc}>{p.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={s.corridorFooter}>
          <div style={s.corridorLabel}>Active Trade Corridors</div>
          <div style={s.corridorLine}>
            Birgunj · Kathmandu · Pokhara · Biratnagar · Butwal · Bharatpur
          </div>
        </div>
      </aside>

      {/* Right: Auth Form Pane */}
      <main style={s.formPane}>
        <div style={s.mobileBrand}>
          <div style={s.logoBoxSm}>{BRAND.shortName}</div>
          <span style={{ fontWeight: 700, fontSize: 14, color: '#10202e' }}>{BRAND.name}</span>
        </div>
        <div style={s.formWrap}>{children}</div>
      </main>
    </div>
  );
}

const s = {
  root: {
    minHeight: '100vh',
    display: 'grid',
    gridTemplateColumns: 'minmax(380px, 1.05fr) minmax(360px, 1fr)',
    background: '#f3f5f7',
  },
  brandPane: {
    background: '#10202e',
    color: '#ffffff',
    padding: '36px 44px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    borderRight: '1px solid #1d3245',
    backgroundImage:
      'radial-gradient(rgba(125, 196, 240, 0.09) 1px, transparent 1px)',
    backgroundSize: '26px 26px',
  },
  brandHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  logoBox: {
    width: 44,
    height: 30,
    borderRadius: 3,
    background: '#0f5a8a',
    border: '1px solid rgba(255,255,255,0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 800,
    letterSpacing: '0.07em',
    flexShrink: 0,
  },
  logoBoxSm: {
    width: 34,
    height: 24,
    borderRadius: 3,
    background: '#0f5a8a',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.06em',
  },
  brandName: {
    fontSize: 15,
    fontWeight: 700,
    color: '#f8fafc',
    lineHeight: 1.2,
  },
  brandTag: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.62)',
    marginTop: 1,
  },
  heroBlock: {
    maxWidth: 460,
    margin: '32px 0',
  },
  eyebrow: {
    display: 'inline-block',
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: '#7dc4f0',
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 700,
    lineHeight: 1.22,
    letterSpacing: '-0.02em',
    color: '#f8fafc',
    margin: 0,
  },
  heroDesc: {
    fontSize: 13.5,
    lineHeight: 1.65,
    color: 'rgba(226, 232, 240, 0.78)',
    marginTop: 14,
  },
  pillarList: {
    marginTop: 28,
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  pillarRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
  },
  pillarIcon: {
    width: 32,
    height: 32,
    borderRadius: 4,
    background: 'rgba(15, 90, 138, 0.35)',
    border: '1px solid rgba(125, 196, 240, 0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  pillarTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: '#f1f5f9',
  },
  pillarDesc: {
    fontSize: 12,
    color: 'rgba(203, 213, 225, 0.72)',
    marginTop: 2,
    lineHeight: 1.45,
  },
  corridorFooter: {
    borderTop: '1px solid rgba(255,255,255,0.12)',
    paddingTop: 16,
  },
  corridorLabel: {
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 4,
  },
  corridorLine: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.78)',
    letterSpacing: '0.02em',
  },
  formPane: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '32px 24px',
    background: '#f3f5f7',
  },
  mobileBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
    alignSelf: 'center',
  },
  formWrap: {
    width: '100%',
    maxWidth: 420,
    background: '#ffffff',
    border: '1px solid #d8dee6',
    borderRadius: 4,
    padding: '28px 30px',
    boxShadow: '0 2px 10px rgba(16, 32, 46, 0.05)',
  },
};
