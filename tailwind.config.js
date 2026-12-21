import plugin from 'tailwindcss/plugin';

// Pastel design system (Short Commit tokens). Colour roles are CSS variables set in
// src/index.css for the `day` (default) and `night` themes; see docs/design-system.md.
const PASTELS = {
  mint:   { fill: '#CEF2E2', mark: '#9FE6C8' },
  coral:  { fill: '#FFD6CC', mark: '#FFB4A2' },
  lilac:  { fill: '#E4DEFF', mark: '#C4B8FF' },
  yellow: { fill: '#FFF0BB', mark: '#FFD84D' },
  sky:    { fill: '#D3E9FF', mark: '#A6D0FF' },
  pink:   { fill: '#FFDBED', mark: '#FF9FD2' },
  orange: { fill: '#FFE2C1', mark: '#FFC685' },
  grey:   { fill: '#F1F2F8', mark: '#D2D5E0' },
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // Section pastels are picked at runtime (t-${tone}), so keep them all.
  safelist: Object.keys(PASTELS).map(k => `t-${k}`),
  darkMode: ['selector', '.night'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        page: 'var(--page)',
        surface: 'var(--surface)',
        cover: 'var(--cover)',
        tint: 'var(--tint)',
        glass: 'var(--glass)',
        'glass-strong': 'var(--glass-strong)',
        edge: 'var(--edge)',
        tile: 'var(--tile)',
        'tile-strong': 'var(--tile-strong)',
        fill: 'var(--fill)',
        soft: 'var(--soft)',
        ink: 'var(--text)',
        body: 'var(--body)',
        sub: 'var(--sub)',
        accent: 'var(--accent)',
        'on-accent': 'var(--on-accent)',
        line: 'var(--border)',
        rule: 'var(--rule)',
        ring: 'var(--ring)',
        dash: 'var(--dash)',
        mint: 'var(--mint)',
        red: 'var(--red)',
        mk: 'var(--mk)',
        'pastel-ink': '#0D0F1A',
        pf: 'var(--pf)',
        pm: 'var(--pm)',
        p: Object.fromEntries(Object.entries(PASTELS).map(([k, v]) => [k, v])),
      },
      fontFamily: {
        sans: ['"Figtree Variable"', 'Figtree', 'system-ui', 'sans-serif'],
        hand: ['Caveat', 'cursive'],
      },
      fontSize: {
        hello: ['34px', { lineHeight: '40px', letterSpacing: '-1px', fontWeight: '800' }],
        title: ['30px', { lineHeight: '36px', letterSpacing: '-0.8px', fontWeight: '800' }],
        'plan-title': ['25px', { lineHeight: '30px', letterSpacing: '-0.6px', fontWeight: '800' }],
        h2: ['22px', { lineHeight: '28px', letterSpacing: '-0.4px', fontWeight: '800' }],
        lead: ['16px', { lineHeight: '22px' }],
        copy: ['15px', { lineHeight: '21px', fontWeight: '500' }],
        'row-title': ['15px', { lineHeight: '19px', fontWeight: '700' }],
        meta: ['13px', { lineHeight: '18px' }],
        cap: ['12px', { lineHeight: '16px', letterSpacing: '1.6px', fontWeight: '700' }],
        btn: ['17px', { lineHeight: '20px', fontWeight: '700' }],
        'btn-sm': ['15px', { lineHeight: '18px', fontWeight: '700' }],
        pill: ['13px', { lineHeight: '16px', fontWeight: '700' }],
        tab: ['12px', { lineHeight: '15px', fontWeight: '600' }],
        badge: ['11px', { lineHeight: '14px', fontWeight: '700' }],
        hand: ['22px', { lineHeight: '24px', fontWeight: '700' }],
        huge: ['56px', { lineHeight: '56px', letterSpacing: '-2px', fontWeight: '800' }],
      },
      borderRadius: {
        thumb: '10px',
        icon: '11px',
        inset: '16px',
        card: '20px',
        panel: '22px',
        sheet: '26px',
        device: '44px',
        pill: '999px',
      },
      boxShadow: {
        shade: 'var(--shade)',
        float: 'var(--float)',
      },
      backdropBlur: {
        glass: '18px',
        'glass-strong': '22px',
      },
      keyframes: {
        flow: { to: { strokeDashoffset: '-24' } },
        pop: { '0%': { transform: 'scale(0.96)' }, '60%': { transform: 'scale(1.03)' }, '100%': { transform: 'scale(1)' } },
        flashgood: { '0%': { boxShadow: '0 0 0 0 rgba(43,201,138,0.7)' }, '100%': { boxShadow: '0 0 0 18px rgba(43,201,138,0)' } },
        flashbad: { '0%': { boxShadow: '0 0 0 0 rgba(229,72,77,0.6)' }, '100%': { boxShadow: '0 0 0 18px rgba(229,72,77,0)' } },
        beat: { '0%': { transform: 'scale(1.25)' }, '100%': { transform: 'scale(1)' } },
      },
      animation: {
        flow: 'flow 0.6s linear infinite',
        pop: 'pop 0.25s ease-out',
        good: 'flashgood 0.6s ease-out',
        bad: 'flashbad 0.6s ease-out',
        beat: 'beat 0.15s ease-out',
      },
    },
  },
  plugins: [
    plugin(({ addUtilities, addComponents }) => {
      // .t-<colour> sets the section pastel: --pf fill, --pm marker.
      addUtilities(Object.fromEntries(Object.entries(PASTELS).map(([k, v]) => [
        `.t-${k}`, { '--pf': v.fill, '--pm': v.mark },
      ])));
      addComponents({
        // The yellow marker under one word per heading. At night the word turns yellow.
        '.mk': {
          background: 'linear-gradient(transparent 56%, var(--mk) 56%, var(--mk) 94%, transparent 94%)',
          padding: '0 5px', margin: '0 -5px',
          '-webkit-box-decoration-break': 'clone', 'box-decoration-break': 'clone',
        },
        '.night .mk': { background: 'none', color: 'var(--mk)' },
        // The same in the section's own pastel, for section titles.
        '.mkt': {
          background: 'linear-gradient(transparent 54%, var(--pm) 54%, var(--pm) 94%, transparent 94%)',
          padding: '0 5px', margin: '0 -5px',
        },
        '.night .mkt': { background: 'none', color: 'var(--pm)' },
      });
    }),
  ],
};
