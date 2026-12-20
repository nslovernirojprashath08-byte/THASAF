import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import Intro from './components/Intro.jsx';
import AccountPage from './components/AccountPage.jsx';
import AdminPage from './components/AdminPage.jsx';
import { loadAdmin, loadProducts, saveProducts, recordOrder } from './lib/store.js';

/*
 * THASAF store — structure modelled on professional watch retailers
 * (see docs/REFERENCE-ANALYSIS.md): separate Home / Shop / Product / Cart /
 * Checkout / Wishlist / About / Contact pages, light catalogue ground,
 * black-and-gold brand chrome.
 *
 * Motion system — easing rationale
 * ---------------------------------
 * Entrances use expo-out cubic-bezier(0.16, 1, 0.3, 1): commit immediately,
 * settle over a long tail — a watch hand sweeping into place. The hero is one
 * orchestrated sequence staggered at 80ms as the intro shutters part.
 * Scroll reveals: IntersectionObserver, 15% visibility, fire once, 0.6s,
 * 60ms stagger. Hover: 200ms, transform + opacity only, never box-shadow.
 * Signature moment: the magnetic hero CTA. prefers-reduced-motion collapses
 * everything to instant and the intro never plays.
 */

const EXPO_OUT = [0.16, 1, 0.3, 1];
const IMAGE_FILES = import.meta.glob('./assets/images/*.jpg', { eager: true, query: '?url', import: 'default' });
const img = (name) => IMAGE_FILES[`./assets/images/${name}`];

/* Launch-preview catalogue. Replace with the real inventory — including real
   brand names for Original Brand pieces — before launch. */
const PRODUCTS = [
  { id: 'heritage-gold-40', sku: 'TH-OB-1001', name: 'Heritage Gold 40', gender: 'men', classification: 'original', brand: '', price: 284500, oldPrice: 320000, imageName: 'hero-watch.jpg', image: img('hero-watch.jpg'), position: '50% 62%', alt: 'Gold watch with champagne dial and burgundy leather strap', caseSize: '40 mm', strap: 'Burgundy leather', movement: 'Quartz', water: '5 ATM', warranty: '2 years', stock: 'in', featured: true, bestseller: true, features: ['Champagne dial', 'Sapphire-coated glass', '2 year warranty'], note: 'Polished gold case, champagne dial, burgundy leather strap.' },
  { id: 'obsidian-chronograph-42', sku: 'TH-PC-2001', name: 'Obsidian Chronograph 42', gender: 'men', classification: 'premium', brand: '', price: 68900, oldPrice: 84500, imageName: 'men-chronograph.jpg', image: img('men-chronograph.jpg'), position: '50% 50%', alt: 'Black and gold chronograph watch with dark dial', caseSize: '42 mm', strap: 'Black leather', movement: 'Quartz chronograph', water: '5 ATM', warranty: '1 year', stock: 'in', featured: true, bestseller: true, features: ['Chronograph', 'Gold subdials', '1 year warranty'], note: 'Obsidian dial with gold subdials and a commanding 42 mm case.' },
  { id: 'pearl-mesh-32', sku: 'TH-OB-1002', name: 'Pearl Mesh 32', gender: 'women', classification: 'original', brand: '', price: 198000, imageName: 'women-watch.jpg', image: img('women-watch.jpg'), position: '50% 58%', alt: 'Elegant gold watch with mother-of-pearl dial and mesh bracelet', caseSize: '32 mm', strap: 'Gold mesh bracelet', movement: 'Quartz', water: '3 ATM', warranty: '2 years', stock: 'in', featured: true, bestseller: true, features: ['Mother-of-pearl dial', 'Mesh bracelet', '2 year warranty'], note: 'Mother-of-pearl dial on a slim gold mesh bracelet.' },
  { id: 'burgundy-dress-38', sku: 'TH-PC-2002', name: 'Burgundy Dress 38', gender: 'men', classification: 'premium', brand: '', price: 54900, imageName: 'gift-watch.jpg', image: img('gift-watch.jpg'), position: '50% 50%', alt: 'Gold watch with burgundy strap in a black gift box', caseSize: '38 mm', strap: 'Burgundy leather', movement: 'Quartz', water: '3 ATM', warranty: '1 year', stock: 'in', featured: true, features: ['Dress profile', 'Gift presentation', '1 year warranty'], note: 'A refined dress profile, presented ready to gift.' },
  { id: 'steel-navy-41', sku: 'TH-OB-1003', name: 'Steel Navy 41', gender: 'men', classification: 'original', brand: '', price: 164500, imageName: 'steel-navy.jpg', image: img('steel-navy.jpg'), position: '50% 50%', alt: 'Silver stainless-steel watch with navy blue dial', caseSize: '41 mm', strap: 'Stainless-steel bracelet', movement: 'Quartz', water: '10 ATM', warranty: '2 years', stock: 'in', isNew: true, featured: true, features: ['Navy dial', '10 ATM water resistance', '2 year warranty'], note: 'Brushed steel, deep navy dial, everyday versatility.' },
  { id: 'rose-mesh-30', sku: 'TH-PC-2003', name: 'Rose Mesh 30', gender: 'women', classification: 'premium', brand: '', price: 42900, imageName: 'rose-gold.jpg', image: img('rose-gold.jpg'), position: '50% 50%', alt: 'Rose-gold watch with white dial and mesh bracelet', caseSize: '30 mm', strap: 'Rose-gold mesh bracelet', movement: 'Quartz', water: '3 ATM', warranty: '1 year', stock: 'in', featured: true, bestseller: true, features: ['Rose-gold finish', 'Mesh bracelet', '1 year warranty'], note: 'Soft rose gold with a clean white dial.' },
  { id: 'skeleton-automatic-42', sku: 'TH-OB-1004', name: 'Skeleton Automatic 42', gender: 'men', classification: 'original', brand: '', price: 412000, imageName: 'skeleton-gold.jpg', image: img('skeleton-gold.jpg'), position: '50% 50%', alt: 'Gold automatic skeleton watch showing its movement', caseSize: '42 mm', strap: 'Black leather', movement: 'Automatic', water: '5 ATM', warranty: '2 years', stock: 'low', featured: true, features: ['Automatic movement', 'Skeleton dial', '2 year warranty'], note: 'The movement, on display. Automatic, gold, unmistakable.' },
  { id: 'noir-minimal-34', sku: 'TH-PC-2004', name: 'Noir Minimal 34', gender: 'women', classification: 'premium', brand: '', price: 38900, oldPrice: 46500, imageName: 'noir-minimal.jpg', image: img('noir-minimal.jpg'), position: '50% 50%', alt: 'Minimalist black watch with gold indices', caseSize: '34 mm', strap: 'Black leather', movement: 'Quartz', water: '3 ATM', warranty: '1 year', stock: 'in', featured: true, features: ['Minimal dial', 'Gold indices', '1 year warranty'], note: 'Matte black, fine gold indices, nothing unnecessary.' },
  { id: 'champagne-classic-36', sku: 'TH-PC-2005', name: 'Champagne Classic 36', gender: 'women', classification: 'premium', brand: '', price: 47900, imageName: 'hero-watch.jpg', image: img('hero-watch.jpg'), position: '50% 45%', alt: 'Gold watch with champagne dial, close view', caseSize: '36 mm', strap: 'Leather', movement: 'Quartz', water: '3 ATM', warranty: '1 year', stock: 'in', features: ['Champagne dial', 'Fine indices', '1 year warranty'], note: 'Warm champagne dial with fine applied indices.' },
  { id: 'noir-gold-34', sku: 'TH-OB-1005', name: 'Noir Gold 34', gender: 'women', classification: 'original', brand: '', price: 226000, imageName: 'women-watch.jpg', image: img('women-watch.jpg'), position: '50% 42%', alt: 'Gold mesh watch on dark stone, close view', caseSize: '34 mm', strap: 'Gold mesh bracelet', movement: 'Quartz', water: '3 ATM', warranty: '2 years', stock: 'low', features: ['Evening piece', 'Mesh bracelet', '2 year warranty'], note: 'An evening piece with a stone-set presence.' },
  { id: 'midnight-steel-40', sku: 'TH-PC-2006', name: 'Midnight Steel 40', gender: 'men', classification: 'premium', brand: '', price: 59800, imageName: 'men-chronograph.jpg', image: img('men-chronograph.jpg'), position: '50% 38%', alt: 'Dark chronograph watch, close view', caseSize: '40 mm', strap: 'Black leather', movement: 'Quartz chronograph', water: '5 ATM', warranty: '1 year', stock: 'out', features: ['Chronograph', 'Dark dial', '1 year warranty'], note: 'Midnight tones with a chronograph heart.' },
  { id: 'pearl-evening-28', sku: 'TH-OB-1006', name: 'Pearl Evening 28', gender: 'women', classification: 'original', brand: '', price: 248000, imageName: 'rose-gold.jpg', image: img('rose-gold.jpg'), position: '50% 42%', alt: 'Rose-gold mesh watch, close view', caseSize: '28 mm', strap: 'Mesh bracelet', movement: 'Quartz', water: '3 ATM', warranty: '2 years', stock: 'in', isNew: true, features: ['Petite case', 'Mesh bracelet', '2 year warranty'], note: 'A petite 28 mm case, finished like jewellery.' },
];

const rs = (n) => `Rs. ${n.toLocaleString('en-LK')}`;
const instalment = (n) => `or 3 × ${rs(Math.round(n / 3))} interest-free`;
const classLabel = (c) => (c === 'original' ? 'Original Brand' : c === 'other' ? 'Other Brands' : c === 'premium' ? 'THASAF Premium Collection' : c);
/* A brand name only ever shows for Original Brand pieces that carry a real one. */
const brandName = (p) => ((p.classification === 'original' || p.classification === 'other') && p.brand && p.brand.trim() ? p.brand.trim() : '');
const eyebrow = (p, genderLabel) => [brandName(p), classLabel(p.classification), genderLabel].filter(Boolean).join(' · ');
const stockLabel = (s) => (s === 'in' ? 'In stock' : s === 'low' ? 'Low stock' : 'Sold out');
const go = (path) => { window.location.hash = path; };
const withImage = (p) => ({ ...p, image: img(p.imageName || 'hero-watch.jpg'), stock: p.qty === 0 ? 'out' : p.qty <= (p.lowThreshold ?? 3) ? 'low' : 'in' });

function useHashRoute() {
  const parse = () => {
    const raw = window.location.hash.replace(/^#/, '') || '/';
    const [path, query = ''] = raw.split('?');
    return { path, params: new URLSearchParams(query), raw };
  };
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const onChange = () => {
      setRoute(parse());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

/** Scroll reveal: IntersectionObserver, 15% visibility, fires once, 60ms stagger via index. */
function Reveal({ as: Tag = 'div', index = 0, className = '', children, ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { setVisible(true); observer.disconnect(); }
      }),
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal${visible ? ' is-visible' : ''} ${className}`} style={{ transitionDelay: `${index * 60}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

/** Signature moment: hero CTA leans toward the cursor, transform only. */
function MagneticButton({ children, onClick, className = '' }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || window.matchMedia('(pointer: coarse)').matches) return undefined;
    let raf = 0; let tx = 0; let ty = 0; let x = 0; let y = 0;
    const loop = () => {
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      if (Math.abs(tx - x) > 0.05 || Math.abs(ty - y) > 0.05) raf = requestAnimationFrame(loop);
    };
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      tx = (e.clientX - (r.left + r.width / 2)) * 0.22;
      ty = (e.clientY - (r.top + r.height / 2)) * 0.32;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    };
    const onLeave = () => { tx = 0; ty = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); };
  }, [reduce]);
  return (
    <button type="button" ref={ref} className={`btn btn-gold magnetic ${className}`} onClick={onClick}>
      <span>{children}</span>
    </button>
  );
}

/* Page shift: a curtain with a gold seam names the destination while the
   outgoing page leaves and the incoming one rises into place. Mounted with a
   fresh key per navigation so the CSS sweep replays; never on first paint. */
const ROUTE_LABELS = {
  '/': ['Home', 'The house'],
  '/shop': ['Shop', 'Every watch'],
  '/cart': ['Your bag', 'Ready when you are'],
  '/checkout': ['Checkout', 'Nearly yours'],
  '/wishlist': ['Wishlist', 'Saved pieces'],
  '/about': ['The house', 'Since Colombo'],
  '/contact': ['Contact', 'We answer'],
  '/faq': ['Care', 'Delivery & returns'],
  '/account': ['Account', 'Your THASAF'], 
};
const routeLabel = (path) => {
  if (path.startsWith('/product/')) return ['Product', 'A closer look'];
  return ROUTE_LABELS[path] || ['THASAF', 'Beyond the Ordinary'];
};

function RouteCurtain({ seq, path }) {
  if (!seq) return null;
  const [title, sub] = routeLabel(path);
  return (
    <div className="route-curtain" key={seq} aria-hidden="true">
      <span className="route-curtain-label"><span><i>{sub}</i>{title}</span></span>
    </div>
  );
}

/** Pointer-lit controls: buttons bloom from the cursor, cards tilt toward it. */
function usePointerLighting(enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    let raf = 0;
    let btn = null;
    const frame = () => {
      raf = 0;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx', `${btn._mx - r.left}px`);
      btn.style.setProperty('--my', `${btn._my - r.top}px`);
    };
    const onMove = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const nextBtn = target && target.closest('.btn');
      if (nextBtn) {
        nextBtn._mx = e.clientX; nextBtn._my = e.clientY;
        if (btn !== nextBtn) { btn = nextBtn; }
        if (!raf) raf = requestAnimationFrame(frame);
      } else if (btn) { btn = null; }
      const card = target && target.closest('.card');
      if (card) {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--px', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--py', `${(py * 100).toFixed(1)}%`);
        card.style.setProperty('--ry', `${((px - 0.5) * 5).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${((0.5 - py) * 4).toFixed(2)}deg`);
      }
    };
    const onLeaveCard = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const card = target && target.closest('.card');
      if (card) { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); }
    };
    const onDown = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const el = target && target.closest('.btn');
      if (!el || el.disabled) return;
      const r = el.getBoundingClientRect();
      const ring = document.createElement('span');
      ring.className = 'ripple';
      ring.style.setProperty('--rx', `${((e.clientX - r.left) / r.width) * 100}%`);
      ring.style.setProperty('--ry', `${((e.clientY - r.top) / r.height) * 100}%`);
      el.appendChild(ring);
      window.setTimeout(() => ring.remove(), 700);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onLeaveCard, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onLeaveCard);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [enabled]);
}

function Monogram({ size = 30 }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id="mono-lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E9CD6B" /><stop offset=".5" stopColor="#D4AF37" /><stop offset="1" stopColor="#8F7420" />
        </linearGradient>
      </defs>
      <path fill="url(#mono-lg)" d="M16 20H84L86 34H81C79 28 75 27 67 27H55V69C55 73 57 75 63 76V79H37V76C43 75 45 73 45 69V27H33C25 27 21 28 19 34H14Z" />
      <path fill="url(#mono-lg)" d="M10 84C42 80 64 60 90 42C68 68 44 88 10 84Z" />
    </svg>
  );
}

const Icon = ({ d, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const ICONS = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm10 17-4.35-4.35',
  heart: 'M12 20.5C7 16.5 3.5 13.3 3.5 9.6 3.5 7 5.5 5 8 5c1.7 0 3.2.9 4 2.3C12.8 5.9 14.3 5 16 5c2.5 0 4.5 2 4.5 4.6 0 3.7-3.5 6.9-8.5 10.9Z',
  bag: 'M5 8h14l-1.2 12H6.2L5 8Zm3.5 0V6.5a3.5 3.5 0 0 1 7 0V8',
  shield: 'M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z',
  truck: 'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  card: 'M3 6h18v12H3zM3 10h18',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm-3.5 1L7 21l5-2.6L17 21l-1.5-5',
  refresh: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4',
  phone: 'M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  pin: 'M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  user: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-7.5 9c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5',
};

function ProductCard({ product, s, index = 0 }) {
  const fav = s.favourites.has(product.id);
  const soldOut = product.stock === 'out';
  return (
    <Reveal as="article" index={index % 4} className="card">
      <div className="card-media">
        <button type="button" className="card-img-btn" onClick={() => go(`/product/${product.id}`)} aria-label={`View ${product.name}`}>
          <img src={product.image} alt={product.alt} style={{ objectPosition: product.position }} loading="lazy" decoding="async" />
        </button>
        <div className="card-badges">
          {soldOut && <span className="tag tag-out">Sold out</span>}
          {!soldOut && product.oldPrice && <span className="tag tag-sale">Sale</span>}
          {!soldOut && product.isNew && <span className="tag tag-new">New</span>}
          {product.stock === 'low' && <span className="tag tag-low">Low stock</span>}
        </div>
        <button type="button" className={`fav${fav ? ' active' : ''}`} aria-pressed={fav} aria-label={`${fav ? 'Remove' : 'Save'} ${product.name} ${fav ? 'from' : 'to'} wishlist`} onClick={() => s.toggleFavourite(product)}>
          {fav ? '♥' : '♡'}
        </button>
      </div>
      <div className="card-body">
        <p className={`card-class ${product.classification}`}>{eyebrow(product, product.gender === 'men' ? 'For Him' : 'For Her')}</p>
        <h3><button type="button" onClick={() => go(`/product/${product.id}`)}>{product.name}</button></h3>
        <p className="card-sku">SKU {product.sku}</p>
        <p className="card-features">{product.features.join(' · ')}</p>
        <p className="card-price">
          {rs(product.price)}
          {product.oldPrice && <s>{rs(product.oldPrice)}</s>}
        </p>
        <p className="card-instalment">{instalment(product.price)}</p>
        <div className="card-actions">
          <button type="button" className="btn btn-dark btn-block" disabled={soldOut} onClick={() => s.addToBag(product)}>
            <span>{soldOut ? 'Sold out' : 'Add to cart'}</span>
          </button>
          <button type="button" className={`compare-btn${s.compare.includes(product.id) ? ' active' : ''}`} aria-pressed={s.compare.includes(product.id)} onClick={() => s.toggleCompare(product)}>
            {s.compare.includes(product.id) ? 'Comparing' : 'Compare'}
          </button>
        </div>
      </div>
    </Reveal>
  );
}

function Header({ s, route }) {
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileHidden, setMobileHidden] = useState(false);
  const menuOpenRef = useRef(menuOpen);
  useEffect(() => { menuOpenRef.current = menuOpen; }, [menuOpen]);
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 860px)');
    let lastY = window.scrollY;
    let downDistance = 0;
    let upDistance = 0;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      setScrolled(y > 90);
      if (!mobile.matches) {
        setMobileHidden(false);
        downDistance = 0;
        upDistance = 0;
      } else if (menuOpenRef.current || y < 48) {
        setMobileHidden(false);
        downDistance = 0;
        upDistance = 0;
      } else if (y > lastY) {
        downDistance += y - lastY;
        upDistance = 0;
        if (downDistance >= 12 && y > 110) {
          setMobileHidden(true);
          downDistance = 0;
        }
      } else if (y < lastY) {
        upDistance += lastY - y;
        downDistance = 0;
        if (upDistance >= 8) {
          setMobileHidden(false);
          upDistance = 0;
        }
      }
      lastY = y;
    };
    const onResize = () => {
      lastY = window.scrollY;
      downDistance = 0;
      upDistance = 0;
      if (!mobile.matches) setMobileHidden(false);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  useEffect(() => {
    setMenuOpen(false);
    setMobileHidden(false);
  }, [route.raw]);
  const submitSearch = (e) => {
    e.preventDefault();
    go(`/shop?q=${encodeURIComponent(query.trim())}`);
  };
  const nav = [
    ['Home', '/'], ['Shop all', '/shop'], ['For Him', '/shop?gender=men'], ['For Her', '/shop?gender=women'],
    ['Original Brands', '/shop?class=original'], ['Premium Collection', '/shop?class=premium'],
    ...[...new Set(s.products.map((p) => p.classification))]
      .filter((c) => c !== 'original' && c !== 'premium')
      .map((c) => [loadAdmin().sections.find((x) => x.id === c)?.name || classLabel(c), `/shop?class=${c}`]),
    ['About', '/about'], ['Contact', '/contact'],
  ];
  const isActive = (path) => route.raw === path || (path !== '/' && route.path === path.split('?')[0] && route.raw === path);
  return (
    <header
      className={`site-header${scrolled ? ' scrolled' : ''}${mobileHidden ? ' mobile-hidden' : ''}`}
      inert={mobileHidden}
    >
      <div className="header-main container">
        <button type="button" className="menu-btn" aria-expanded={menuOpen} aria-label="Toggle menu" onClick={() => setMenuOpen((v) => !v)}>
          <span /><span /><span />
        </button>
        <a className="logo" href="#/" aria-label="THASAF home">
          <Monogram size={34} />
          <span className="logo-text">THASAF<small>Beyond the Ordinary</small></span>
        </a>
        <form className="header-search" onSubmit={submitSearch} role="search">
          <Icon d={ICONS.search} size={18} />
          <label className="sr-only" htmlFor="site-search">Search watches</label>
          <input id="site-search" type="search" placeholder="Search watches…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="submit">Search</button>
        </form>
        <div className="header-actions">
          <button type="button" className="icon-btn" onClick={() => go('/account')} aria-label={s.user ? `Account, ${s.user.name}` : 'Sign up or log in'}>
            {s.user
              ? <span className="account-initial" aria-hidden="true">{s.user.name.charAt(0).toUpperCase()}</span>
              : <Icon d={ICONS.user} />}
            <small>{s.user ? s.user.name.split(' ')[0] : 'Account'}</small>
          </button>
          <button type="button" className="icon-btn" onClick={() => go('/wishlist')} aria-label={`Wishlist, ${s.favourites.size} items`}>
            <Icon d={ICONS.heart} />
            {s.favourites.size > 0 && <span className="count" key={`fav-${s.favourites.size}`}>{s.favourites.size}</span>}
            <small>Wishlist</small>
          </button>
          <button type="button" className="icon-btn" onClick={() => go('/cart')} aria-label={`Cart, ${s.bagCount} items`}>
            <Icon d={ICONS.bag} />
            {s.bagCount > 0 && <span className="count" key={`bag-${s.bagCount}`}>{s.bagCount}</span>}
            <small>Cart</small>
          </button>
        </div>
      </div>
      <form className="header-search mobile-search" onSubmit={submitSearch} role="search">
        <Icon d={ICONS.search} size={18} />
        <label className="sr-only" htmlFor="mobile-search">Search watches</label>
        <input id="mobile-search" type="search" placeholder="Search watches…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="submit">Search</button>
      </form>
      <nav className={`main-nav${menuOpen ? ' open' : ''}`} aria-label="Primary">
        <div className="container nav-inner">
          {nav.map(([label, path]) => (
            <a key={label} href={`#${path}`} className={isActive(path) ? 'active' : ''}>{label}</a>
          ))}
          <a href="#/shop?sale=1" className="nav-sale">Sale</a>
        </div>
      </nav>
    </header>
  );
}

function Footer() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <a className="logo light" href="#/">
            <Monogram size={36} />
            <span className="logo-text">THASAF<small>Beyond the Ordinary</small></span>
          </a>
          <p>A premium online watch destination in Sri Lanka — original brand timepieces and the THASAF Premium Collection, clearly distinguished on every piece.</p>
          <p className="footer-contact"><Icon d={ICONS.pin} size={16} /> Colombo, Sri Lanka</p>
          <p className="footer-contact"><Icon d={ICONS.mail} size={16} /> hello@thasaf.lk</p>
        </div>
        <nav aria-label="Shop">
          <h3>Shop</h3>
          <a href="#/shop">All watches</a>
          <a href="#/shop?gender=men">Men's watches</a>
          <a href="#/shop?gender=women">Women's watches</a>
          <a href="#/shop?class=original">Original Brand Watches</a>
          <a href="#/shop?class=premium">THASAF Premium Collection</a>
          <a href="#/shop?sale=1">Sale</a>
        </nav>
        <nav aria-label="Customer care">
          <h3>Customer care</h3>
          <a href="#/contact">Contact us</a>
          <a href="#/faq">Delivery &amp; returns</a>
          <a href="#/faq">Warranty</a>
          <a href="#/faq">Instalment plans</a>
          <a href="#/faq">FAQ</a>
          <a href="#/admin">Admin</a>
          <a href="#/cart">Your cart</a>
        </nav>
        <div className="footer-news">
          <h3>New arrivals, first</h3>
          <p>Private previews, new arrivals and seasonal offers — directly to your inbox.</p>
          {done ? (
            <p className="news-done" role="status">Welcome to the list.</p>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) setDone(true); }}>
              <label className="sr-only" htmlFor="footer-email">Email address</label>
              <input id="footer-email" type="email" required placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button type="submit" className="btn btn-gold"><span>Subscribe</span></button>
            </form>
          )}
          <div className="pay-chips" aria-label="Accepted payment methods">
            <span>Visa</span><span>Mastercard</span><span>Amex</span><span>Bank transfer</span><span>Cash on delivery</span>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>© 2026 THASAF · thasaf.lk · Beyond the Ordinary.</p>
          <p className="preview-note">Launch preview — catalogue, prices, contact details and policies to be confirmed before launch.</p>
        </div>
      </div>
    </footer>
  );
}

function Breadcrumbs({ items }) {
  return (
    <nav className="breadcrumbs container" aria-label="Breadcrumb">
      {items.map((item, i) => (
        <span key={i}>
          {i > 0 && <i aria-hidden="true">/</i>}
          {item.path ? <a href={`#${item.path}`}>{item.label}</a> : <span aria-current="page">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

function TrustBar() {
  const items = [
    [ICONS.shield, 'Clearly classified', 'Original Brand or THASAF Premium, stated on every watch'],
    [ICONS.award, 'Warranty included', 'Every piece covered, with warranty card in the box'],
    [ICONS.truck, 'Island-wide delivery', 'Secure, tracked delivery across Sri Lanka'],
    [ICONS.card, 'Pay in 3 instalments', 'Interest-free instalments at checkout'],
  ];
  return (
    <section className="trust-bar" aria-label="Why shop with THASAF">
      <div className="container trust-grid">
        {items.map(([icon, title, text], i) => (
          <Reveal key={title} index={i} className="trust-item">
            <Icon d={icon} size={26} />
            <div><h3>{title}</h3><p>{text}</p></div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ============================== MOTION PIECES ============================== */
function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });
  return <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}

function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          type="button"
          className="back-to-top"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          initial={{ opacity: 0, transform: 'translateY(18px) scale(0.92)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          exit={{ opacity: 0, transform: 'translateY(18px) scale(0.92)' }}
          transition={{ duration: 0.45, ease: EXPO_OUT }}
        >
          ↑
        </motion.button>
      )}
    </AnimatePresence>
  );
}

function Marquee() {
  const items = ['Original Brand Watches', 'THASAF Premium Collection', 'Beyond the Ordinary', 'Island-wide Delivery', '3 Interest-free Instalments'];
  const row = [...items, ...items];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {[0, 1].map((half) => (
          <div className="marquee-half" key={half}>
            {row.map((item, i) => (
              <span key={i}>{item}<i>✦</i></span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================== HOME ============================== */
function HomePage({ s, revealed }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 700], [0, reduce ? 0 : 56]);
  const heroCopyY = useTransform(scrollY, [0, 700], [0, reduce ? 0 : -28]);
  const [giftWho, setGiftWho] = useState('any');
  const [giftBudget, setGiftBudget] = useState('100000');
  const featured = s.products.filter((p) => p.featured);
  const bestsellers = s.products.filter((p) => p.bestseller);
  const heroContainer = { hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : 0.08 } } };
  const heroItem = {
    hidden: { opacity: 0, transform: 'translateY(26px)' },
    show: { opacity: 1, transform: 'translateY(0px)', transition: { duration: reduce ? 0 : 0.9, ease: EXPO_OUT } },
  };
  const categories = [
    ['For Him', 'Everyday & formal', img('men-chronograph.jpg'), '/shop?gender=men'],
    ['For Her', 'Elegant & refined', img('women-watch.jpg'), '/shop?gender=women'],
    ['Original Brands', 'Genuine established brands', img('skeleton-gold.jpg'), '/shop?class=original'],
    ['Premium Collection', 'Curated by THASAF', img('rose-gold.jpg'), '/shop?class=premium'],
  ];
  return (
    <>
      <section className="hero">
        <div className="aurora aurora-gold" aria-hidden="true" />
        <div className="aurora aurora-burgundy" aria-hidden="true" />
        <div className="container hero-grid">
          <motion.div style={{ y: heroCopyY }} variants={heroContainer} initial={reduce ? false : 'hidden'} animate={revealed ? 'show' : 'hidden'}>
            <motion.p className="hero-kicker" variants={heroItem}>Premium watches · Sri Lanka</motion.p>
            <motion.h1 variants={heroItem}>Beyond<br />the <em>ordinary.</em></motion.h1>
            <motion.p className="hero-sub" variants={heroItem}>
              Original brand timepieces and the THASAF Premium Collection for men and
              women — every watch clearly classified, honestly priced, and presented
              like it matters.
            </motion.p>
            <motion.div className="hero-ctas" variants={heroItem}>
              <MagneticButton onClick={() => go('/shop')}>Shop watches</MagneticButton>
              <button type="button" className="btn btn-outline-light" onClick={() => go('/shop?class=original')}>
                <span>Original brands</span>
              </button>
            </motion.div>
            <motion.p className="hero-proof" variants={heroItem}>
              Warranty included · Island-wide delivery · 3 interest-free instalments
            </motion.p>
          </motion.div>
          <motion.div style={{ y: heroY }}>
          <motion.figure
            className="hero-visual"
            initial={reduce ? false : { opacity: 0, transform: 'translateY(32px) scale(0.985)' }}
            animate={revealed ? { opacity: 1, transform: 'translateY(0px) scale(1)' } : { opacity: 0, transform: 'translateY(32px) scale(0.985)' }}
            transition={{ duration: reduce ? 0 : 1.1, delay: reduce ? 0 : 0.24, ease: EXPO_OUT }}
          >
            <img className="ken-burns" src={img('hero-watch.jpg')} alt="Gold watch with champagne dial and burgundy leather strap" />
            <figcaption>
              <span>Heritage Gold 40 · {rs(284500)}</span>
              <button type="button" onClick={() => go('/product/heritage-gold-40')}>View watch</button>
            </figcaption>
          </motion.figure>
          </motion.div>
        </div>
      </section>

      <Marquee />
      <TrustBar />

      <section className="section container" aria-labelledby="cat-title">
        <div className="section-head">
          <div>
            <p className="kicker">Collections</p>
            <h2 id="cat-title">Shop by category</h2>
          </div>
          <a className="text-link" href="#/shop">View all watches</a>
        </div>
        <div className="category-grid">
          {categories.map(([title, sub, image, path], i) => (
            <Reveal key={title} index={i} className="category-tile">
              <a
                href={`#${path}`}
                onPointerMove={(e) => {
                  if (window.matchMedia('(pointer: coarse)').matches) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  const rx = ((e.clientY - r.top) / r.height - 0.5) * -7;
                  const ry = ((e.clientX - r.left) / r.width - 0.5) * 9;
                  e.currentTarget.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
                }}
                onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}
              >
                <img src={image} alt="" loading="lazy" decoding="async" />
                <span className="category-copy"><strong>{title}</strong><small>{sub}</small></span>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section section-alt" aria-labelledby="featured-title">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="kicker">The launch edit</p>
              <h2 id="featured-title">Featured watches</h2>
            </div>
            <a className="text-link" href="#/shop">Shop all</a>
          </div>
          <div className="product-grid">
            {featured.map((p, i) => <ProductCard key={p.id} product={p} s={s} index={i} />)}
          </div>
        </div>
      </section>

      <section className="section container" aria-labelledby="class-title">
        <p className="kicker">Two collections, clearly distinguished</p>
        <h2 id="class-title" className="section-title">Know exactly what is on your wrist</h2>
        <div className="class-grid">
          <Reveal className="class-panel original">
            <p className="class-tag">Classification I</p>
            <h3>Original Brand Watches</h3>
            <p>Genuine timepieces from established watch brands, with clear brand identification, full specifications and warranty — priced for authenticity and heritage.</p>
            <button type="button" className="btn btn-dark" onClick={() => go('/shop?class=original')}><span>Shop original brands</span></button>
          </Reveal>
          <Reveal index={1} className="class-panel premium">
            <p className="class-tag">Classification II</p>
            <h3>THASAF Premium Collection</h3>
            <p>Premium-style watches carefully selected by THASAF for design, quality and value — an accessible premium collection, never presented as original branded products.</p>
            <button type="button" className="btn btn-dark" onClick={() => go('/shop?class=premium')}><span>Shop Premium Collection</span></button>
          </Reveal>
        </div>
      </section>

      <section className="gift-band" aria-labelledby="gift-title">
        <div className="container gift-grid">
          <Reveal>
            <p className="kicker gold">The gift finder</p>
            <h2 id="gift-title">Their perfect watch, in two taps.</h2>
            <p>Choose who it's for and what you'd like to spend. Every watch arrives in THASAF gift presentation.</p>
          </Reveal>
          <Reveal index={1} className="gift-form">
            <div>
              <span className="gift-label">Who is it for?</span>
              <div className="chip-row" role="group" aria-label="Gift recipient">
                {[['men', 'For him'], ['women', 'For her'], ['any', 'Either']].map(([value, label]) => (
                  <button key={value} type="button" className={giftWho === value ? 'chip active' : 'chip'} aria-pressed={giftWho === value} onClick={() => setGiftWho(value)}>{label}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="gift-label" htmlFor="gift-budget">Budget</label>
              <select id="gift-budget" value={giftBudget} onChange={(e) => setGiftBudget(e.target.value)}>
                <option value="50000">Under Rs. 50,000</option>
                <option value="100000">Under Rs. 100,000</option>
                <option value="250000">Under Rs. 250,000</option>
                <option value="9999999">No limit</option>
              </select>
            </div>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => go(`/shop?${giftWho !== 'any' ? `gender=${giftWho}&` : ''}max=${giftBudget}`)}
            >
              <span>Find gifts</span>
            </button>
          </Reveal>
        </div>
      </section>

      <section className="section container" aria-labelledby="best-title">
        <div className="section-head">
          <div>
            <p className="kicker">Most wanted</p>
            <h2 id="best-title">Best sellers</h2>
          </div>
          <a className="text-link" href="#/shop?sale=1">Shop the sale</a>
        </div>
        <div className="product-grid">
          {bestsellers.map((p, i) => <ProductCard key={p.id} product={p} s={s} index={i} />)}
        </div>
      </section>

      <section className="section section-alt" aria-labelledby="house-title">
        <div className="container house-grid">
          <Reveal className="house-media">
            <img src={img('gift-watch.jpg')} alt="Gold watch presented in a matte black THASAF gift box" loading="lazy" decoding="async" />
          </Reveal>
          <div>
            <Reveal as="p" className="kicker">The house of THASAF</Reveal>
            <Reveal as="h2" index={1} id="house-title" className="section-title">Curated, presented, and made to be given.</Reveal>
            <Reveal as="p" index={2} className="house-copy">
              THASAF is a premium watch destination, not an ordinary online store. Each
              piece is selected, classified honestly, and presented so that opening the
              box feels like the occasion itself.
            </Reveal>
            <div className="principles">
              {[
                ['Curated collections', 'Fewer, better watches — chosen, not accumulated.'],
                ['Honest classification', 'Original Brand or THASAF Premium, stated on every card and product page.'],
                ['Aftercare guidance', 'Warranty support and care advice after your watch arrives.'],
              ].map(([title, text], i) => (
                <Reveal key={title} index={i} className="principle">
                  <h3>{title}</h3><p>{text}</p>
                </Reveal>
              ))}
            </div>
            <Reveal index={3}>
              <button type="button" className="btn btn-outline" onClick={() => go('/about')}><span>Our story</span></button>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}

/* ============================== SHOP ============================== */
const PRICE_RANGES = [
  ['all', 'All prices', 0, Infinity],
  ['under50', 'Under Rs. 50,000', 0, 50000],
  ['50to100', 'Rs. 50,000 – 100,000', 50000, 100000],
  ['100to250', 'Rs. 100,000 – 250,000', 100000, 250000],
  ['over250', 'Over Rs. 250,000', 250000, Infinity],
];

function ShopPage({ s, params }) {
  const [gender, setGender] = useState(params.get('gender') || 'all');
  const [classification, setClassification] = useState(params.get('class') || 'all');
  const [priceRange, setPriceRange] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const query = (params.get('q') || '').toLowerCase();
  const saleOnly = params.get('sale') === '1';
  const maxPrice = Number(params.get('max') || Infinity);

  const title = saleOnly ? 'Sale' : query ? `Results for “${params.get('q')}”`
    : gender === 'men' ? "Men's watches" : gender === 'women' ? "Women's watches"
    : classification === 'original' ? 'Original Brand Watches'
    : classification === 'premium' ? 'THASAF Premium Collection'
    : classification === 'other' ? 'Other Brands' : 'All watches';

  const results = useMemo(() => {
    const [, , min, max] = PRICE_RANGES.find(([id]) => id === priceRange) || PRICE_RANGES[0];
    const filtered = s.products.filter((p) =>
      (gender === 'all' || p.gender === gender) &&
      (classification === 'all' || p.classification === classification) &&
      p.price >= min && p.price < max && p.price <= maxPrice &&
      (!inStockOnly || p.stock !== 'out') &&
      (!saleOnly || p.oldPrice) &&
      (!query || `${p.name} ${p.sku} ${brandName(p)} ${classLabel(p.classification)} ${p.gender}`.toLowerCase().includes(query)),
    );
    const sorted = [...filtered];
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'new') sorted.sort((a, b) => Number(b.isNew || false) - Number(a.isNew || false));
    return sorted;
  }, [gender, classification, priceRange, inStockOnly, sort, query, saleOnly, maxPrice]);

  const clearFilters = () => { setGender('all'); setClassification('all'); setPriceRange('all'); setInStockOnly(false); };
  const radioGroup = (label, value, setValue, options) => (
    <fieldset className="filter-group">
      <legend>{label}</legend>
      {options.map(([v, l]) => (
        <label key={v} className="filter-option">
          <input type="radio" name={label} value={v} checked={value === v} onChange={() => setValue(v)} />
          <span>{l}</span>
        </label>
      ))}
    </fieldset>
  );

  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Shop', path: '/shop' }, { label: title }]} />
      <div className="container page-head">
        <h1>{title}</h1>
        <p>{results.length} {results.length === 1 ? 'watch' : 'watches'}{saleOnly ? ' on sale' : ''} · Prices in LKR · Pay in 3 interest-free instalments</p>
      </div>
      <div className="container shop-layout">
        <button type="button" className="filters-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((v) => !v)}>
          Filters {filtersOpen ? '−' : '+'}
        </button>
        <aside className={`shop-filters${filtersOpen ? ' open' : ''}`} aria-label="Product filters">
          {radioGroup('Category', gender, setGender, [['all', 'All watches'], ['men', 'Men'], ['women', 'Women']])}
          {radioGroup('Classification', classification, setClassification, [['all', 'All sections'], ['original', 'Original Brand'], ['premium', 'THASAF Premium'], ...[...new Set(s.products.map((p) => p.classification))].filter((c) => c !== 'original' && c !== 'premium').map((c) => [c, loadAdmin().sections.find((x) => x.id === c)?.name || classLabel(c)])])}
          {radioGroup('Price', priceRange, setPriceRange, PRICE_RANGES.map(([id, label]) => [id, label]))}
          <fieldset className="filter-group">
            <legend>Availability</legend>
            <label className="filter-option">
              <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
              <span>In stock only</span>
            </label>
          </fieldset>
          <button type="button" className="text-link" onClick={clearFilters}>Clear all filters</button>
          <div className="filter-help">
            <h3>Need help choosing?</h3>
            <p>Tell us who it's for and your budget — we'll shortlist pieces for you.</p>
            <a className="text-link" href="#/contact">Contact THASAF</a>
          </div>
        </aside>
        <div className="shop-main">
          <div className="shop-toolbar">
            <p>Showing {results.length} of {s.products.length} watches</p>
            <label>
              Sort by
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="featured">Featured</option>
                <option value="new">Newest</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="name">Name A–Z</option>
              </select>
            </label>
          </div>
          {results.length === 0 ? (
            <div className="empty-state">
              <h2>No watches match those filters</h2>
              <p>Try widening the price range or clearing a filter.</p>
              <button type="button" className="btn btn-dark" onClick={clearFilters}><span>Clear filters</span></button>
            </div>
          ) : (
            <div className="product-grid shop-grid" key={`${gender}-${classification}-${priceRange}-${sort}-${query}`}>
              {results.map((p, i) => <ProductCard key={p.id} product={p} s={s} index={i} />)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ============================== PRODUCT ============================== */
function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="accordion">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {title}<span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      <div className={`accordion-body${open ? ' open' : ''}`}><div>{children}</div></div>
    </div>
  );
}

function ProductPage({ s, id }) {
  const reduceMotionGallery = useReducedMotion();
  const product = s.productById(id);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  useEffect(() => { setQty(1); setView(0); }, [id]);
  if (!product) {
    return (
      <div className="container empty-state page-empty">
        <h1>Watch not found</h1>
        <p>That piece may have sold out or moved.</p>
        <button type="button" className="btn btn-dark" onClick={() => go('/shop')}><span>Browse all watches</span></button>
      </div>
    );
  }
  const soldOut = product.stock === 'out';
  const views = [product.position, '50% 38%', '50% 72%'];
  const related = s.products.filter((p) => p.id !== product.id && (p.gender === product.gender || p.classification === product.classification)).slice(0, 4);
  const specs = [
    ['Classification', classLabel(product.classification)],
    ['SKU', product.sku],
    ['Case size', product.caseSize],
    ['Strap', product.strap],
    ['Movement', product.movement],
    ['Water resistance', product.water],
    ['Warranty', product.warranty],
    ['Availability', stockLabel(product.stock)],
  ];
  return (
    <>
      <Breadcrumbs items={[
        { label: 'Home', path: '/' },
        { label: product.gender === 'men' ? "Men's watches" : "Women's watches", path: `/shop?gender=${product.gender}` },
        { label: product.name },
      ]} />
      <div className="container product-layout">
        <div className="gallery">
          <div className="gallery-main">
            <motion.img
              key={view}
              src={product.image}
              alt={product.alt}
              style={{ objectPosition: views[view] }}
              initial={reduceMotionGallery ? false : { opacity: 0, transform: 'scale(1.05)' }}
              animate={{ opacity: 1, transform: 'scale(1)' }}
              transition={{ duration: 0.7, ease: EXPO_OUT }}
            />
            <div className="card-badges">
              {soldOut && <span className="tag tag-out">Sold out</span>}
              {!soldOut && product.oldPrice && <span className="tag tag-sale">Sale</span>}
              {!soldOut && product.isNew && <span className="tag tag-new">New</span>}
            </div>
          </div>
          <div className="gallery-thumbs">
            {views.map((pos, i) => (
              <button key={i} type="button" className={view === i ? 'active' : ''} aria-label={`View ${i + 1} of ${product.name}`} aria-pressed={view === i} onClick={() => setView(i)}>
                <img src={product.image} alt="" style={{ objectPosition: pos }} />
              </button>
            ))}
          </div>
        </div>
        <div className="product-info">
          <p className={`card-class ${product.classification}`}>{eyebrow(product, product.gender === 'men' ? "Men's" : "Women's")}</p>
          <h1>{product.name}</h1>
          <p className="product-sku">SKU {product.sku} · <span className={`stock ${product.stock}`}>{stockLabel(product.stock)}</span></p>
          <p className="product-price-lg">
            {rs(product.price)}
            {product.oldPrice && <s>{rs(product.oldPrice)}</s>}
          </p>
          <p className="card-instalment">{instalment(product.price)} · Island-wide delivery</p>
          <p className="product-desc">{product.note} Selected and classified by THASAF, presented in signature gift packaging with warranty card.</p>
          <ul className="feature-list">
            {product.features.map((f) => <li key={f}>{f}</li>)}
            <li>{product.caseSize} case · {product.strap}</li>
          </ul>
          <div className="buy-row">
            <div className="qty" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <span>{qty}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQty(Math.min(9, qty + 1))}>+</button>
            </div>
            <button type="button" className="btn btn-dark grow" disabled={soldOut} onClick={() => s.addToBag(product, qty)}>
              <span>{soldOut ? 'Sold out' : 'Add to cart'}</span>
            </button>
          </div>
          <button
            type="button"
            className="btn btn-gold btn-block"
            disabled={soldOut}
            onClick={() => { s.addToBag(product, qty, true); go('/checkout'); }}
          >
            <span>Buy now</span>
          </button>
          <div className="product-secondary">
            <button type="button" onClick={() => s.toggleFavourite(product)}>
              {s.favourites.has(product.id) ? '♥ Saved to wishlist' : '♡ Add to wishlist'}
            </button>
            <button type="button" onClick={() => s.toggleCompare(product)}>
              {s.compare.includes(product.id) ? 'Comparing' : 'Compare'}
            </button>
          </div>
          <div className="product-trust">
            <span><Icon d={ICONS.shield} size={17} /> {product.warranty} warranty</span>
            <span><Icon d={ICONS.truck} size={17} /> Island-wide delivery</span>
            <span><Icon d={ICONS.refresh} size={17} /> 7-day exchange*</span>
          </div>
          <Accordion title="Specifications" defaultOpen>
            <table className="spec-table">
              <tbody>
                {specs.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}
              </tbody>
            </table>
          </Accordion>
          <Accordion title="What's in the box">
            <p>1 × {product.name}, THASAF presentation box, warranty card, and care guide.{product.classification === 'original' ? ' Original brand packaging and papers included where supplied by the brand.' : ''}</p>
          </Accordion>
          <Accordion title="Delivery & returns">
            <p>Island-wide delivery, tracked and insured. Free delivery on orders over Rs. 100,000. Unworn watches may be exchanged within 7 days in original packaging. *Final policy to be confirmed before launch.</p>
          </Accordion>
          <Accordion title="Classification promise">
            <p>{product.classification === 'original'
              ? 'This is an Original Brand watch: a genuine timepiece from an established brand, identified openly on this page.'
              : 'This piece belongs to the THASAF Premium Collection: selected by THASAF for design, quality and value. It is not presented as an original branded product.'}</p>
          </Accordion>
        </div>
      </div>
      <section className="section container" aria-labelledby="related-title">
        <div className="section-head">
          <div><p className="kicker">Continue browsing</p><h2 id="related-title">You may also like</h2></div>
          <a className="text-link" href="#/shop">View all</a>
        </div>
        <div className="product-grid">
          {related.map((p, i) => <ProductCard key={p.id} product={p} s={s} index={i} />)}
        </div>
      </section>
    </>
  );
}

/* ============================== CART / CHECKOUT ============================== */
const FREE_DELIVERY_OVER = 100000;
const DELIVERY_FEE = 750;
const deliveryFor = (subtotal) => (subtotal === 0 || subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE);

function CartPage({ s }) {
  if (s.bagItems.length === 0) {
    return (
      <>
        <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Cart' }]} />
        <div className="container empty-state page-empty">
          <h1>Your cart is empty</h1>
          <p>Beautiful timepieces are waiting.</p>
          <button type="button" className="btn btn-dark" onClick={() => go('/shop')}><span>Browse watches</span></button>
        </div>
      </>
    );
  }
  const delivery = deliveryFor(s.bagTotal);
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Cart' }]} />
      <div className="container page-head"><h1>Your cart</h1><p>{s.bagCount} {s.bagCount === 1 ? 'item' : 'items'}</p></div>
      <div className="container cart-layout">
        <div className="cart-items">
          <AnimatePresence initial={false}>
          {s.bagItems.map(({ product, qty }) => (
            <motion.article
              key={product.id}
              className="cart-item"
              layout
              initial={{ opacity: 0, transform: 'translateY(16px)' }}
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              exit={{ opacity: 0, transform: 'translateX(-36px)' }}
              transition={{ duration: 0.5, ease: EXPO_OUT }}
            >
              <button type="button" className="cart-thumb" onClick={() => go(`/product/${product.id}`)} aria-label={`View ${product.name}`}>
                <img src={product.image} alt={product.alt} style={{ objectPosition: product.position }} />
              </button>
              <div className="cart-item-info">
                <p className={`card-class ${product.classification}`}>{classLabel(product.classification)}</p>
                <h3><button type="button" onClick={() => go(`/product/${product.id}`)}>{product.name}</button></h3>
                <p className="card-sku">SKU {product.sku} · {stockLabel(product.stock)}</p>
                <div className="cart-item-row">
                  <div className="qty" aria-label={`Quantity of ${product.name}`}>
                    <button type="button" aria-label="Decrease quantity" onClick={() => s.setQty(product.id, qty - 1)}>−</button>
                    <span>{qty}</span>
                    <button type="button" aria-label="Increase quantity" onClick={() => s.setQty(product.id, qty + 1)}>+</button>
                  </div>
                  <button type="button" className="remove-btn" onClick={() => s.setQty(product.id, 0)}>Remove</button>
                </div>
              </div>
              <p className="cart-line-price">{rs(product.price * qty)}</p>
            </motion.article>
          ))}
          </AnimatePresence>
          <a className="text-link" href="#/shop">Continue shopping</a>
        </div>
        <aside className="summary-card" aria-label="Order summary">
          <h2>Order summary</h2>
          <p><span>Subtotal</span><strong>{rs(s.bagTotal)}</strong></p>
          <p><span>Delivery</span><strong>{delivery === 0 ? 'Free' : rs(delivery)}</strong></p>
          {delivery > 0 && <p className="summary-note">Free island-wide delivery on orders over {rs(FREE_DELIVERY_OVER)}.</p>}
          <p className="summary-total"><span>Total</span><strong>{rs(s.bagTotal + delivery)}</strong></p>
          <p className="card-instalment">{instalment(s.bagTotal + delivery)}</p>
          <button type="button" className="btn btn-gold btn-block" onClick={() => go('/checkout')}><span>Proceed to checkout</span></button>
          <p className="summary-note"><Icon d={ICONS.shield} size={15} /> Warranty included · Secure checkout</p>
        </aside>
      </div>
    </>
  );
}

function CheckoutPage({ s }) {
  const [placed, setPlaced] = useState(null);
  const [payment, setPayment] = useState('card');
  if (placed) {
    return (
      <div className="container empty-state page-empty">
        <p className="kicker">Order confirmed</p>
        <h1>Thank you.</h1>
        <p>Order <strong>{placed}</strong> is being prepared in THASAF gift presentation. A confirmation will be sent to your email.</p>
        <button type="button" className="btn btn-dark" onClick={() => go('/shop')}><span>Continue shopping</span></button>
      </div>
    );
  }
  if (s.bagItems.length === 0) {
    return (
      <div className="container empty-state page-empty">
        <h1>Nothing to check out yet</h1>
        <p>Add a watch to your cart first.</p>
        <button type="button" className="btn btn-dark" onClick={() => go('/shop')}><span>Browse watches</span></button>
      </div>
    );
  }
  const delivery = deliveryFor(s.bagTotal);
  const total = s.bagTotal + delivery;
  const field = (label, name, type = 'text', autoComplete, required = true) => (
    <label className="field">
      <span>{label}{required ? ' *' : ''}</span>
      <input name={name} type={type} autoComplete={autoComplete} required={required} />
    </label>
  );
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Cart', path: '/cart' }, { label: 'Checkout' }]} />
      <div className="container page-head"><h1>Checkout</h1><p>Secure checkout · Prices in LKR</p></div>
      <form
        className="container cart-layout"
        onSubmit={(e) => {
          e.preventDefault();
          const orderNo = `TH-${Date.now().toString().slice(-6)}`;
          recordOrder({ id: orderNo, date: new Date().toISOString(), demo: false, status: 'new',
            items: s.bagItems.map(({ product, qty }) => ({ name: product.name, classification: product.classification, brand: product.brand || '', price: product.price, qty })),
            total: s.bagTotal });
          s.clearBag();
          setPlaced(orderNo);
          window.scrollTo({ top: 0 });
        }}
      >
        <div className="checkout-forms">
          <section className="form-card" aria-labelledby="co-contact">
            <h2 id="co-contact">Contact</h2>
            <div className="field-grid">
              {field('Full name', 'name', 'text', 'name')}
              {field('Phone', 'phone', 'tel', 'tel')}
              {field('Email', 'email', 'email', 'email')}
            </div>
          </section>
          <section className="form-card" aria-labelledby="co-shipping">
            <h2 id="co-shipping">Delivery address</h2>
            <div className="field-grid">
              {field('Address', 'address', 'text', 'street-address')}
              {field('City', 'city', 'text', 'address-level2')}
              {field('Postal code', 'postal', 'text', 'postal-code', false)}
              <label className="field">
                <span>District *</span>
                <select name="district" required defaultValue="">
                  <option value="" disabled>Select district</option>
                  {['Colombo', 'Gampaha', 'Kandy', 'Galle', 'Kurunegala', 'Negombo', 'Other'].map((d) => <option key={d}>{d}</option>)}
                </select>
              </label>
            </div>
            <label className="field">
              <span>Order notes</span>
              <textarea name="notes" rows="3" placeholder="Gift message, delivery instructions…" />
            </label>
          </section>
          <section className="form-card" aria-labelledby="co-payment">
            <h2 id="co-payment">Payment</h2>
            {[
              ['card', 'Card payment', 'Visa, Mastercard, Amex — pay in full or 3 interest-free instalments'],
              ['cod', 'Cash on delivery', 'Pay when your watch arrives'],
              ['bank', 'Bank transfer', 'Details shared after you place the order'],
            ].map(([value, label, desc]) => (
              <label key={value} className={`pay-option${payment === value ? ' active' : ''}`}>
                <input type="radio" name="payment" value={value} checked={payment === value} onChange={() => setPayment(value)} />
                <span><strong>{label}</strong><small>{desc}</small></span>
              </label>
            ))}
          </section>
        </div>
        <aside className="summary-card" aria-label="Order summary">
          <h2>Order summary</h2>
          {s.bagItems.map(({ product, qty }) => (
            <p key={product.id} className="summary-item">
              <span>{product.name} × {qty}</span><strong>{rs(product.price * qty)}</strong>
            </p>
          ))}
          <p><span>Subtotal</span><strong>{rs(s.bagTotal)}</strong></p>
          <p><span>Delivery</span><strong>{delivery === 0 ? 'Free' : rs(delivery)}</strong></p>
          <p className="summary-total"><span>Total</span><strong>{rs(total)}</strong></p>
          <p className="card-instalment">{instalment(total)}</p>
          <button type="submit" className="btn btn-gold btn-block"><span>Place order</span></button>
          <p className="summary-note">Launch preview — payment processing connects before launch.</p>
        </aside>
      </form>
    </>
  );
}

function WishlistPage({ s }) {
  const items = s.products.filter((p) => s.favourites.has(p.id));
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'Wishlist' }]} />
      <div className="container page-head"><h1>Wishlist</h1><p>{items.length} saved {items.length === 1 ? 'watch' : 'watches'}</p></div>
      <div className="container section-tight">
        {items.length === 0 ? (
          <div className="empty-state">
            <h2>Nothing saved yet</h2>
            <p>Tap the heart on any watch to keep it here.</p>
            <button type="button" className="btn btn-dark" onClick={() => go('/shop')}><span>Browse watches</span></button>
          </div>
        ) : (
          <div className="product-grid">
            {items.map((p, i) => <ProductCard key={p.id} product={p} s={s} index={i} />)}
          </div>
        )}
      </div>
    </>
  );
}

/* ============================== ABOUT / CONTACT / FAQ ============================== */
function AboutPage() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: 'About THASAF' }]} />
      <section className="about-hero">
        <div className="container about-hero-grid">
          <Reveal>
            <p className="kicker gold">About THASAF</p>
            <h1>A premium watch destination, built on honest classification.</h1>
            <p>THASAF began with a simple observation: in Sri Lanka, buying a beautiful watch online too often means guessing what you are really buying. We built the store we wanted to shop at — curated pieces, clear classification, and presentation worthy of the occasion.</p>
          </Reveal>
          <Reveal index={1} className="about-media">
            <img src={img('hero-watch.jpg')} alt="Gold THASAF watch with burgundy leather strap" />
          </Reveal>
        </div>
      </section>
      <TrustBar />
      <section className="section container">
        <p className="kicker">Our promise</p>
        <h2 className="section-title">Two collections. No ambiguity.</h2>
        <div className="class-grid">
          <Reveal className="class-panel original">
            <p className="class-tag">Classification I</p>
            <h3>Original Brand Watches</h3>
            <p>Genuine watches from established brands. Brand identity, specifications and warranty are stated openly on every product page.</p>
            <button type="button" className="btn btn-dark" onClick={() => go('/shop?class=original')}><span>Shop original brands</span></button>
          </Reveal>
          <Reveal index={1} className="class-panel premium">
            <p className="class-tag">Classification II</p>
            <h3>THASAF Premium Collection</h3>
            <p>Premium-style watches selected by THASAF for appearance, design, quality and value — accessible premium, never misrepresented as original branded products.</p>
            <button type="button" className="btn btn-dark" onClick={() => go('/shop?class=premium')}><span>Shop Premium Collection</span></button>
          </Reveal>
        </div>
        <div className="principles about-principles">
          {[
            ['Curated, not accumulated', 'Every piece earns its place in the collection.'],
            ['Priced transparently', 'Clear LKR pricing with interest-free instalment options.'],
            ['Presented to be given', 'Signature packaging that honours the person receiving it.'],
            ['Cared for after delivery', 'Warranty support and guidance long after checkout.'],
          ].map(([title, text], i) => (
            <Reveal key={title} index={i} className="principle"><h3>{title}</h3><p>{text}</p></Reveal>
          ))}
        </div>
      </section>
    </>
  );
}

const FAQS = [
  ['How do I know if a watch is an original brand?', 'Every product card and product page carries a classification badge: gold for Original Brand Watches, burgundy for the THASAF Premium Collection. Premium Collection pieces are selected by THASAF and are never presented as original branded products.'],
  ['Do you deliver island-wide?', 'Yes — tracked, insured delivery across Sri Lanka. Delivery is free on orders over Rs. 100,000; otherwise a flat Rs. 750 applies. Final delivery terms are confirmed before launch.'],
  ['Can I pay in instalments?', 'Yes. Eligible orders can be paid in 3 interest-free instalments at checkout. The instalment amount is shown on every product.'],
  ['What warranty do watches include?', 'Original Brand watches include the brand warranty stated on the product page (typically 2 years). THASAF Premium Collection watches include a 1 year THASAF warranty. Your warranty card arrives in the box.'],
  ['Can I exchange a watch?', 'Unworn watches in original packaging may be exchanged within 7 days of delivery. Contact us and we will arrange it.'],
  ['Is gift presentation included?', 'Yes. Every order leaves in THASAF signature gift presentation, ready to give.'],
];

function ContactPage({ faqOnly = false }) {
  const [sent, setSent] = useState(false);
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', path: '/' }, { label: faqOnly ? 'FAQ & policies' : 'Contact us' }]} />
      <div className="container page-head">
        <h1>{faqOnly ? 'FAQ & policies' : 'Contact us'}</h1>
        <p>{faqOnly ? 'Delivery, warranty, instalments and returns.' : 'We reply within one business day.'}</p>
      </div>
      <div className="container contact-layout">
        {!faqOnly && (
          <section className="form-card" aria-labelledby="contact-form-title">
            <h2 id="contact-form-title">Send a message</h2>
            {sent ? (
              <p className="news-done" role="status">Thank you — your message is on its way.</p>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
                <div className="field-grid">
                  <label className="field"><span>Your name *</span><input required autoComplete="name" /></label>
                  <label className="field"><span>Email *</span><input type="email" required autoComplete="email" /></label>
                  <label className="field"><span>Phone</span><input type="tel" autoComplete="tel" /></label>
                  <label className="field"><span>Topic</span>
                    <select defaultValue="Choosing a watch">
                      <option>Choosing a watch</option><option>Order enquiry</option><option>Warranty & service</option><option>Returns & exchange</option><option>Other</option>
                    </select>
                  </label>
                </div>
                <label className="field"><span>Message *</span><textarea rows="5" required placeholder="How can we help?" /></label>
                <button type="submit" className="btn btn-dark"><span>Send message</span></button>
              </form>
            )}
            <div className="contact-info">
              <p><Icon d={ICONS.mail} size={17} /> hello@thasaf.lk</p>
              <p><Icon d={ICONS.pin} size={17} /> Colombo, Sri Lanka</p>
              <p><Icon d={ICONS.phone} size={17} /> Phone & WhatsApp — to be confirmed before launch</p>
            </div>
          </section>
        )}
        <section aria-labelledby="faq-title" className={faqOnly ? 'faq-wide' : ''}>
          <h2 id="faq-title" className="section-title small">Frequently asked questions</h2>
          {FAQS.map(([q, a], i) => (
            <Accordion key={q} title={q} defaultOpen={i === 0}><p>{a}</p></Accordion>
          ))}
        </section>
      </div>
    </>
  );
}

function BottomNav({ s, route }) {
  const items = [
    ['Home', '/', 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10'],
    ['Shop', '/shop', ICONS.search],
    ['Wishlist', '/wishlist', ICONS.heart],
    ['Cart', '/cart', ICONS.bag],
    ['Account', '/account', ICONS.user],
  ];
  return (
    <nav className="bottom-nav" aria-label="Mobile">
      {items.map(([label, path, icon]) => {
        const count = label === 'Wishlist' ? s.favourites.size : label === 'Cart' ? s.bagCount : 0;
        const active = path === '/' ? route.path === '/' : route.path.startsWith(path);
        return (
          <a key={label} href={`#${path}`} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>
            <span className="bottom-nav-icon">
              <Icon d={icon} size={21} />
              {count > 0 && <span className="count">{count}</span>}
            </span>
            <small>{label}</small>
          </a>
        );
      })}
    </nav>
  );
}

/* ============================== APP ROOT ============================== */
export default function App() {
  const reduce = useReducedMotion();
  const route = useHashRoute();
  const [introPlaying, setIntroPlaying] = useState(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (sessionStorage.getItem('thasaf-intro-seen')) return false;
    const hash = window.location.hash.replace(/^#/, '');
    return hash === '' || hash === '/';
  });
  const [revealed, setRevealed] = useState(() => !introPlaying);
  const [products, setProductsRaw] = useState(() => loadProducts(PRODUCTS).map(withImage));
  const setProducts = (next) => { const list = typeof next === 'function' ? next(products) : next; const mapped = list.map(withImage); setProductsRaw(mapped); saveProducts(mapped); };
  const productById = (id) => products.find((p) => p.id === id);
  const [favourites, setFavourites] = useState(() => new Set());
  const [bag, setBag] = useState({});
  const [compare, setCompare] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('thasaf-user') || 'null'); } catch { return null; }
  });
  const toastTimer = useRef(0);
  const [navSeq, setNavSeq] = useState(0);
  const lastPath = useRef(route.path);
  usePointerLighting(!reduce);
  useEffect(() => {
    if (lastPath.current !== route.path) {
      lastPath.current = route.path;
      setNavSeq((n) => n + 1);
    }
  }, [route.path]);

  const onReveal = useCallback(() => setRevealed(true), []);
  const onIntroDone = useCallback(() => {
    sessionStorage.setItem('thasaf-intro-seen', '1');
    setIntroPlaying(false);
  }, []);

  useEffect(() => {
    document.body.style.overflow = introPlaying || compareOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [introPlaying, compareOpen]);

  useEffect(() => {
    const titles = {
      '/': 'THASAF — Beyond the Ordinary | Premium Watches Sri Lanka',
      '/shop': 'Shop Watches | THASAF',
      '/cart': 'Your Cart | THASAF',
      '/checkout': 'Checkout | THASAF',
      '/wishlist': 'Wishlist | THASAF',
      '/about': 'About THASAF',
      '/contact': 'Contact Us | THASAF',
      '/faq': 'FAQ & Policies | THASAF',
      '/account': 'Your Account | THASAF',
      '/admin': 'Admin | THASAF',
    };
    if (route.path.startsWith('/product/')) {
      const p = productById(route.path.split('/')[2]);
      document.title = p ? `${p.name} | THASAF` : 'THASAF';
    } else {
      document.title = titles[route.path] || 'THASAF — Beyond the Ordinary';
    }
  }, [route.path]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setCompareOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showToast = (message, action) => {
    setToast({ message, action });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  const bagItems = Object.entries(bag)
    .map(([id, qty]) => ({ product: productById(id), qty }))
    .filter((i) => i.product && i.qty > 0);
  const bagCount = bagItems.reduce((sum, i) => sum + i.qty, 0);
  const bagTotal = bagItems.reduce((sum, i) => sum + i.qty * i.product.price, 0);

  const s = {
    favourites, compare, bagItems, bagCount, bagTotal, user, products, setProducts, productById, img, rs,
    signIn(nextUser) {
      setUser(nextUser);
      try { localStorage.setItem('thasaf-user', JSON.stringify(nextUser)); } catch { /* private mode */ }
      showToast(`Welcome${nextUser.name ? `, ${nextUser.name.split(' ')[0]}` : ''} — you are signed in`);
    },
    signOut() {
      setUser(null);
      try { localStorage.removeItem('thasaf-user'); } catch { /* private mode */ }
      showToast('Signed out — see you soon');
    },
    toggleFavourite(product) {
      setFavourites((prev) => {
        const next = new Set(prev);
        if (next.has(product.id)) { next.delete(product.id); showToast(`${product.name} removed from wishlist`); }
        else { next.add(product.id); showToast(`${product.name} saved to wishlist`, { label: 'View wishlist', path: '/wishlist' }); }
        return next;
      });
    },
    addToBag(product, qty = 1, silent = false) {
      setBag((prev) => ({ ...prev, [product.id]: (prev[product.id] || 0) + qty }));
      if (!silent) showToast(`${product.name} added to cart`, { label: 'View cart', path: '/cart' });
    },
    setQty(id, qty) {
      setBag((prev) => {
        const next = { ...prev };
        if (qty <= 0) delete next[id]; else next[id] = qty;
        return next;
      });
    },
    clearBag() { setBag({}); },
    toggleCompare(product) {
      setCompare((prev) => {
        if (prev.includes(product.id)) return prev.filter((id) => id !== product.id);
        if (prev.length >= 3) { showToast('Compare up to three watches at a time'); return prev; }
        return [...prev, product.id];
      });
    },
  };

  let page;
  if (route.path === '/' || route.path === '') page = <HomePage s={s} revealed={revealed} />;
  else if (route.path === '/shop') page = <ShopPage key={route.raw} s={s} params={route.params} />;
  else if (route.path.startsWith('/product/')) page = <ProductPage s={s} id={route.path.split('/')[2]} />;
  else if (route.path === '/cart') page = <CartPage s={s} />;
  else if (route.path === '/checkout') page = <CheckoutPage s={s} />;
  else if (route.path === '/wishlist') page = <WishlistPage s={s} />;
  else if (route.path === '/about') page = <AboutPage />;
  else if (route.path === '/contact') page = <ContactPage />;
  else if (route.path === '/faq') page = <ContactPage faqOnly />;
  else if (route.path === '/account') page = <AccountPage s={s} go={go} />;
  else if (route.path === '/admin') page = <AdminPage s={s} go={go} />;
  else page = (
    <div className="container empty-state page-empty">
      <h1>Page not found</h1>
      <p>The page you are looking for has moved.</p>
      <button type="button" className="btn btn-dark" onClick={() => go('/')}><span>Go home</span></button>
    </div>
  );

  return (
    <div className="page">
      {introPlaying && <Intro onReveal={onReveal} onDone={onIntroDone} />}
      <a className="skip-link" href="#/shop">Skip to shop</a>
      <ScrollProgress />
      {route.path !== '/admin' && <Header s={s} route={route} />}
      {!reduce && <RouteCurtain seq={navSeq} path={route.path} />}
      <AnimatePresence mode="wait">
        <motion.main
          key={route.path}
          initial={reduce ? false : { opacity: 0, transform: 'translateY(26px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-14px)' }}
          transition={{ duration: reduce ? 0 : 0.72, ease: EXPO_OUT, opacity: { duration: reduce ? 0 : 0.45, ease: 'linear' } }}
        >
          {page}
        </motion.main>
      </AnimatePresence>
      {route.path !== '/admin' && <Footer />}
      {route.path.startsWith('/product/') && (() => {
        const product = productById(route.path.split('/')[2]);
        if (!product) return null;
        const soldOut = product.stock === 'out';
        return (
          <div className="sticky-buy" aria-label="Quick buy">
            <div className="sticky-buy-price">
              <strong>{rs(product.price)}</strong>
              <small>{instalment(product.price)}</small>
            </div>
            <button type="button" className="btn btn-gold" disabled={soldOut} onClick={() => s.addToBag(product)}>
              <span>{soldOut ? 'Sold out' : 'Add to cart'}</span>
            </button>
          </div>
        );
      })()}
      <BottomNav s={s} route={route} />
      <BackToTop />

      <AnimatePresence>
        {compare.length > 0 && !compareOpen && (
          <motion.div
            className="compare-tray"
            initial={{ opacity: 0, transform: 'translate(-50%, 24px)' }}
            animate={{ opacity: 1, transform: 'translate(-50%, 0px)' }}
            exit={{ opacity: 0, transform: 'translate(-50%, 24px)' }}
            transition={{ duration: reduce ? 0 : 0.45, ease: EXPO_OUT }}
          >
            <span>{compare.length} selected to compare</span>
            <button type="button" className="btn btn-gold btn-small" disabled={compare.length < 2} onClick={() => setCompareOpen(true)}>
              <span>Compare now</span>
            </button>
            <button type="button" className="tray-clear" onClick={() => setCompare([])}>Clear</button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {compareOpen && (
          <>
            <motion.div className="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.3 }} onClick={() => setCompareOpen(false)} />
            <motion.div
              className="compare-modal" role="dialog" aria-modal="true" aria-label="Compare watches"
              initial={{ opacity: 0, transform: 'translate(-50%, -46%) scale(0.98)' }}
              animate={{ opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }}
              exit={{ opacity: 0, transform: 'translate(-50%, -46%) scale(0.98)' }}
              transition={{ duration: reduce ? 0 : 0.5, ease: EXPO_OUT }}
            >
              <div className="drawer-head">
                <h2>Compare watches</h2>
                <button type="button" className="drawer-close" aria-label="Close comparison" onClick={() => setCompareOpen(false)}>×</button>
              </div>
              <div className="compare-scroll">
                <table>
                  <thead>
                    <tr>
                      <th aria-label="Attribute" />
                      {compare.map((id) => {
                        const p = productById(id);
                        return <th key={id}><img src={p.image} alt={p.alt} style={{ objectPosition: p.position }} />{p.name}</th>;
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['Classification', (p) => classLabel(p.classification)],
                      ['For', (p) => (p.gender === 'men' ? 'Men' : 'Women')],
                      ['Case', (p) => p.caseSize],
                      ['Strap', (p) => p.strap],
                      ['Movement', (p) => p.movement],
                      ['Water resistance', (p) => p.water],
                      ['Warranty', (p) => p.warranty],
                      ['Availability', (p) => stockLabel(p.stock)],
                      ['Price', (p) => rs(p.price)],
                    ].map(([label, get]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        {compare.map((id) => <td key={id}>{get(productById(id))}</td>)}
                      </tr>
                    ))}
                    <tr>
                      <th aria-label="Action" />
                      {compare.map((id) => {
                        const p = productById(id);
                        return (
                          <td key={id}>
                            <button type="button" className="btn btn-dark btn-small" disabled={p.stock === 'out'} onClick={() => s.addToBag(p)}>
                              <span>{p.stock === 'out' ? 'Sold out' : 'Add to cart'}</span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast" role="status"
            initial={{ opacity: 0, transform: 'translate(-50%, 16px)' }}
            animate={{ opacity: 1, transform: 'translate(-50%, 0px)' }}
            exit={{ opacity: 0, transform: 'translate(-50%, 16px)' }}
            transition={{ duration: reduce ? 0 : 0.4, ease: EXPO_OUT }}
          >
            <span>{toast.message}</span>
            {toast.action && (
              <button type="button" onClick={() => { setToast(null); go(toast.action.path); }}>{toast.action.label}</button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
