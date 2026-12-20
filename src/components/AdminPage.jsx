import { useMemo, useState } from 'react';
import { loadAdmin, saveAdmin } from '../lib/store.js';
import { generateReportPdf } from '../lib/reportPdf.js';

/*
 * THASAF Admin — dummy authorization for now.
 * Login accepts the demo password shown on screen and a chosen role
 * (Owner / Manager / Viewer). Viewer is read-only. Professional
 * version: real accounts + server-side role checks (docs/ADMIN-PLAN.md);
 * this UI and the store interface stay the same.
 */

/* Dummy staff accounts until the professional backend (docs/ADMIN-PLAN.md).
   Change these before any public launch — they are visible in the code. */
const STAFF_ACCOUNTS = {
  'administrator@gmail.com': { password: 'admin0001', role: 'owner' },
  'staff01@gmail.com': { password: 'staff0001', role: 'manager' },
};
const rs = (n) => `Rs. ${Math.round(n).toLocaleString('en-LK')}`;
const dayKey = (iso) => new Date(iso).toDateString();
const IMAGES = ['hero-watch.jpg', 'men-chronograph.jpg', 'women-watch.jpg', 'gift-watch.jpg',
  'steel-navy.jpg', 'rose-gold.jpg', 'skeleton-gold.jpg', 'noir-minimal.jpg'];

function salesIn(orders, fromDaysAgo, toDaysAgo = 0) {
  const now = new Date(); now.setHours(23, 59, 59, 999);
  const from = new Date(); from.setDate(from.getDate() - fromDaysAgo); from.setHours(0, 0, 0, 0);
  const to = new Date(); to.setDate(to.getDate() - toDaysAgo); to.setHours(23, 59, 59, 999);
  const list = orders.filter((o) => { const d = new Date(o.date); return d >= from && d <= to && d <= now; });
  return { orders: list.length, revenue: list.reduce((a, o) => a + o.total, 0),
    units: list.reduce((a, o) => a + o.items.reduce((x, i) => x + i.qty, 0), 0) };
}

export default function AdminPage({ s, go }) {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('thasaf-admin') || 'null'); } catch { return null; }
  });
  const [admin, setAdminRaw] = useState(loadAdmin);
  const [tab, setTab] = useState('dashboard');
  const [period, setPeriod] = useState('week');
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');

  const setAdmin = (next) => { setAdminRaw(next); saveAdmin(next); };
  const audit = (action) => [{ at: new Date().toISOString(), by: session?.email || 'admin', role: session?.role, action }, ...admin.audit].slice(0, 60);
  const canEdit = session && session.role !== 'viewer';

  const alerts = useMemo(() => {
    const list = [];
    s.products.forEach((p) => {
      if (p.lost) list.push({ type: 'lost', level: 'critical', text: `${p.name} (${p.sku}) is marked lost / missing from stock.` });
      else if (p.qty === 0) list.push({ type: 'out', level: 'critical', text: `${p.name} (${p.sku}) is out of stock.` });
      else if (p.qty <= (p.lowThreshold ?? 3)) list.push({ type: 'low', level: 'warning', text: `${p.name} (${p.sku}) is low — only ${p.qty} left.` });
      if ((p.demand ?? 0) >= 80 && p.qty > 0) list.push({ type: 'demand', level: 'info', text: `${p.name} is in high demand (score ${p.demand}) — consider reordering / featuring.` });
    });
    const today = salesIn(admin.orders, 0);
    if (today.orders) list.push({ type: 'sales', level: 'info', text: `${today.orders} order(s) today totalling ${rs(today.revenue)}.` });
    return list.filter((a) => admin.settings.alerts[a.type] !== false);
  }, [s.products, admin.orders, admin.settings.alerts]);

  if (!session) return <AdminLogin onLogin={(next) => {
    sessionStorage.setItem('thasaf-admin', JSON.stringify(next)); setSession(next);
  }} />;

  const periods = { today: [0, 0], yesterday: [1, 1], week: [6, 0], month: [29, 0] };
  const report = salesIn(admin.orders, ...periods[period]);
  const periodLabel = period === 'week' ? 'This week' : period === 'month' ? 'Last 30 days'
    : period[0].toUpperCase() + period.slice(1);
  const periodOrders = admin.orders.filter((o) => {
    const [fromDays, toDays] = periods[period];
    const from = new Date(); from.setDate(from.getDate() - fromDays); from.setHours(0, 0, 0, 0);
    const to = new Date(); to.setDate(to.getDate() - toDays); to.setHours(23, 59, 59, 999);
    const d = new Date(o.date); return d >= from && d <= to;
  });
  const bySection = {};
  admin.orders.forEach((o) => o.items.forEach((i) => {
    bySection[i.classification] = (bySection[i.classification] || 0) + i.price * i.qty;
  }));

  const saveWatch = (form) => {
    const slug = form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const watch = { ...form, id: form.id || slug, price: Number(form.price), qty: Number(form.qty),
      lowThreshold: Number(form.lowThreshold), demand: Number(form.demand),
      features: String(form.features).split(',').map((x) => x.trim()).filter(Boolean) };
    s.setProducts(form.id ? s.products.map((p) => (p.id === form.id ? watch : p)) : [...s.products, watch]);
    setAdmin({ ...admin, audit: audit(`${form.id ? 'Edited' : 'Added'} watch ${watch.name}`) });
    setEditing(null); setNotice(`${watch.name} saved — it is live in the shop now.`);
  };

  const navItems = [['dashboard', 'Overview', '◫'], ['watches', 'Watches', '◷'],
    ['brands', 'Sections & brands', '▧'], ['reports', 'Reports', '▥'],
    ['alerts', 'Alerts', '♧'], ['settings', 'Notifications & audit', '⚙']];
  const tabLabel = navItems.find(([id]) => id === tab)?.[1] || 'Overview';

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="#/admin"><span className="admin-brand-mark">T</span>
          <span><strong>THASAF</strong><small>ADMIN STUDIO</small></span></a>
        <div className="admin-store-switch"><span className="admin-store-dot" />
          <span><b>THASAF Watches</b><small>Demo workspace</small></span><span className="admin-chevron">⌄</span></div>
        <div className="admin-nav-label">WORKSPACE</div>
        <nav className="admin-nav" aria-label="Admin sections">
          {navItems.map(([id, label, icon]) => (
            <button key={id} type="button" className={tab === id ? 'is-active' : ''} onClick={() => setTab(id)}>
              <span className="admin-nav-icon">{icon}</span>{label}
              {id === 'alerts' && alerts.length > 0 && <span className="admin-nav-count">{alerts.length}</span>}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-help-card"><span>✳</span><b>Need a hand?</b>
            <p>Dummy admin — data saves in this browser only until the professional backend.</p>
            <button type="button" onClick={() => go('/shop')}>View shop <span>↗</span></button></div>
          <div className="admin-profile"><div className="admin-avatar">{session.email.charAt(0).toUpperCase()}</div>
            <span><b>{session.email}</b><small>{session.role} access{!canEdit && ' · read-only'}</small></span>
            <button type="button" className="admin-signout" onClick={() => { sessionStorage.removeItem('thasaf-admin'); setSession(null); }}>Sign out</button></div>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-crumbs"><span>THASAF</span><i>/</i><b>{tabLabel}</b></div>
          <div className="admin-top-actions"><span className="admin-demo-pill"><span /> DEMO DATA</span>
            <button type="button" className="admin-icon-btn" aria-label="Alerts" onClick={() => setTab('alerts')}>♧{alerts.length > 0 && <em />}</button>
            <div className="admin-top-avatar">{session.email.charAt(0).toUpperCase()}</div></div>
        </header>
        <p className="admin-sub admin-session-line">{session.email} · role: <strong>{session.role}</strong></p>
        <p className="auth-demo admin-demo-notice" role="note"><span>ⓘ</span><span><b>Preview only.</b> Dummy admin — data saves in this browser only. Professional version connects a real database + server-checked roles. Demo orders are labelled.</span></p>
        {notice && <p className="admin-notice" role="status">{notice}</p>}

      {tab === 'dashboard' && (
        <>
          <p className="admin-date">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()}</p>
          <div className="admin-page-head"><div><h1>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, Admin</h1>
          <p>Here's a snapshot of your store activity. Demo orders are labelled.</p></div>
          <button type="button" className="admin-add-btn" onClick={() => { setTab('watches'); setEditing({}); }}>+ Add a watch</button></div>
          <div className="admin-cards">
            {[['Today', salesIn(admin.orders, 0)], ['Yesterday', salesIn(admin.orders, 1, 1)],
              ['This week', salesIn(admin.orders, 6)], ['Last 30 days', salesIn(admin.orders, 29)]].map(([label, r]) => (
              <article key={label} className="admin-card">
                <span>{label}</span><strong>{rs(r.revenue)}</strong>
                <small>{r.orders} orders · {r.units} watches sold</small>
              </article>
            ))}
            <article className="admin-card"><span>Live watches</span><strong>{s.products.length}</strong>
              <small>{s.products.filter((p) => p.qty > 0).length} in stock · {alerts.length} active alerts</small></article>
          </div>
          <h2 className="admin-h2">Needs your attention</h2>
          <AlertList alerts={alerts.slice(0, 6)} />
        </>
      )}

      {tab === 'watches' && (
        <>
          <div className="admin-row-between">
            <h2 className="admin-h2">Watches</h2>
            {canEdit && <button type="button" className="btn btn-gold" onClick={() => setEditing(blankWatch())}><span>Add watch</span></button>}
          </div>
          {editing && canEdit && (
            <WatchForm initial={editing} sections={admin.sections} brands={admin.brands}
              onCancel={() => setEditing(null)} onSave={saveWatch} />
          )}
          <div className="admin-table-wrap"><table className="admin-table">
            <thead><tr><th>Watch</th><th>Section</th><th>Brand</th><th>Price</th><th>Qty</th><th>Demand</th><th>Status</th><th /></tr></thead>
            <tbody>{s.products.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.name}</strong><small>{p.sku} · {p.gender}</small></td>
                <td>{admin.sections.find((x) => x.id === p.classification)?.name || p.classification}</td>
                <td>{p.brand || '—'}</td><td>{rs(p.price)}</td><td>{p.qty}</td><td>{p.demand ?? '—'}</td>
                <td>{p.lost ? 'Lost' : p.qty === 0 ? 'Out of stock' : p.qty <= (p.lowThreshold ?? 3) ? 'Low stock' : 'In stock'}</td>
                <td className="admin-actions">
                  {canEdit && <>
                    <button type="button" onClick={() => setEditing({ ...p, features: (p.features || []).join(', ') })}>Edit</button>
                    <button type="button" onClick={() => {
                      s.setProducts(s.products.map((x) => x.id === p.id ? { ...x, lost: !x.lost } : x));
                      setAdmin({ ...admin, audit: audit(`${p.lost ? 'Recovered' : 'Marked lost'} ${p.name}`) });
                    }}>{p.lost ? 'Recover' : 'Mark lost'}</button>
                    <button type="button" className="is-danger" onClick={() => {
                      if (!window.confirm(`Delete ${p.name}?`)) return;
                      s.setProducts(s.products.filter((x) => x.id !== p.id));
                      setAdmin({ ...admin, audit: audit(`Deleted watch ${p.name}`) });
                    }}>Delete</button>
                  </>}
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        </>
      )}

      {tab === 'brands' && (
        <SectionsBrands admin={admin} setAdmin={setAdmin} audit={audit} canEdit={canEdit} products={s.products} />
      )}

      {tab === 'reports' && (
        <>
          <div className="admin-row-between">
            <h2 className="admin-h2">Sales reports</h2>
            <button type="button" className="admin-add-btn" onClick={() => generateReportPdf({
              periodLabel, report, orders: periodOrders, products: s.products,
              sections: admin.sections, alerts, bySection,
            }).then(() => setNotice(`PDF report for ${periodLabel.toLowerCase()} downloaded.`))}>
              Download PDF report</button>
            <div className="admin-periods">
              {Object.keys(periods).map((id) => (
                <button key={id} type="button" className={period === id ? 'is-active' : ''} onClick={() => setPeriod(id)}>
                  {id === 'week' ? 'This week' : id === 'month' ? 'Last 30 days' : id[0].toUpperCase() + id.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="admin-cards">
            <article className="admin-card"><span>Revenue</span><strong>{rs(report.revenue)}</strong><small>{report.orders} orders</small></article>
            <article className="admin-card"><span>Watches sold</span><strong>{report.units}</strong><small>average order {report.orders ? rs(report.revenue / report.orders) : '—'}</small></article>
            {Object.entries(bySection).map(([id, value]) => (
              <article key={id} className="admin-card"><span>{admin.sections.find((x) => x.id === id)?.name || id}</span>
                <strong>{rs(value)}</strong><small>all recorded sales</small></article>
            ))}
          </div>
          <div className="admin-table-wrap"><table className="admin-table">
            <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>{periodOrders.slice(0, 20).map((o) => (
              <tr key={o.id}><td><strong>{o.id}</strong>{o.demo && <small>demo order</small>}</td>
                <td>{new Date(o.date).toLocaleDateString('en-LK')}</td>
                <td>{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</td>
                <td>{rs(o.total)}</td><td>{o.status}</td></tr>
            ))}</tbody>
          </table></div>
        </>
      )}

      {tab === 'alerts' && (
        <>
          <h2 className="admin-h2">Intelligent alerts</h2>
          <p className="admin-sub">Low stock, out of stock, lost stock, high demand and daily sales — checked against live catalogue data.</p>
          <AlertList alerts={alerts} />
        </>
      )}

      {tab === 'settings' && (
        <Settings admin={admin} setAdmin={setAdmin} audit={audit} canEdit={canEdit} alerts={alerts} setNotice={setNotice} />
      )}
      </main>
    </div>
  );
}

const blankWatch = () => ({ id: '', name: '', sku: `TH-${Date.now().toString().slice(-6)}`, gender: 'men',
  classification: 'other', brand: '', price: 50000, qty: 5, lowThreshold: 3, demand: 40, lost: false,
  imageName: 'hero-watch.jpg', position: '50% 50%', alt: '', caseSize: '40 mm', strap: 'Leather',
  movement: 'Quartz', water: '5 ATM', warranty: '1 year', featured: false, bestseller: false,
  features: '', note: '' });

function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  return (
    <div className="admin-login-wrap"><div className="admin-login">
      <p className="kicker">THASAF Admin</p>
      <h1>Authorization</h1>
      <p className="admin-sub">Staff only. Sign in with your administrator or staff account.</p>
      <form onSubmit={(e) => {
        e.preventDefault();
        const account = STAFF_ACCOUNTS[email.trim().toLowerCase()];
        if (!account || account.password !== password) return setError('Wrong email or password.');
        onLogin({ email: email.trim().toLowerCase(), role: account.role });
      }}>
        <label>Staff email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@thasaf.lk" required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button type="submit">Enter admin panel</button>
      </form>
    </div></div>
  );
}

function AlertList({ alerts }) {
  if (!alerts.length) return <p className="admin-empty">All clear — no active alerts.</p>;
  return <ul className="admin-alerts">{alerts.map((a, i) => (
    <li key={i} className={a.level}><span className="admin-alert-type">{a.type}</span>{a.text}</li>
  ))}</ul>;
}

function WatchForm({ initial, sections, brands, onCancel, onSave }) {
  const [f, setF] = useState(initial);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <form className="admin-form" onSubmit={(e) => { e.preventDefault(); onSave(f); }}>
      <h3>{f.id ? `Edit ${f.name}` : 'Add a watch'}</h3>
      <div className="admin-grid">
        <label>Name<input value={f.name} onChange={set('name')} required /></label>
        <label>SKU<input value={f.sku} onChange={set('sku')} required /></label>
        <label>Section<select value={f.classification} onChange={set('classification')}>
          {sections.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label>Brand<input value={f.brand || ''} onChange={set('brand')} list="thasaf-brands" placeholder="Local brand name" />
          <datalist id="thasaf-brands">{brands.map((b) => <option key={b} value={b} />)}</datalist></label>
        <label>Gender<select value={f.gender} onChange={set('gender')}>
          <option value="men">Men</option><option value="women">Women</option></select></label>
        <label>Price (Rs.)<input type="number" min="0" value={f.price} onChange={set('price')} required /></label>
        <label>Stock qty<input type="number" min="0" value={f.qty} onChange={set('qty')} required /></label>
        <label>Low-stock alert at<input type="number" min="0" value={f.lowThreshold} onChange={set('lowThreshold')} /></label>
        <label>Demand score (0–100)<input type="number" min="0" max="100" value={f.demand} onChange={set('demand')} /></label>
        <label>Photo<select value={f.imageName} onChange={set('imageName')}>
          {IMAGES.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
        <label>Case<input value={f.caseSize} onChange={set('caseSize')} /></label>
        <label>Strap<input value={f.strap} onChange={set('strap')} /></label>
        <label>Movement<input value={f.movement} onChange={set('movement')} /></label>
        <label>Water resistance<input value={f.water} onChange={set('water')} /></label>
        <label>Warranty<input value={f.warranty} onChange={set('warranty')} /></label>
        <label>Features (comma separated)<input value={f.features} onChange={set('features')} /></label>
      </div>
      <label>Description<textarea value={f.note} onChange={set('note')} rows="2" /></label>
      <div className="admin-checks">
        <label><input type="checkbox" checked={!!f.featured} onChange={set('featured')} /> Featured</label>
        <label><input type="checkbox" checked={!!f.bestseller} onChange={set('bestseller')} /> Bestseller</label>
        <label><input type="checkbox" checked={!!f.lost} onChange={set('lost')} /> Lost / missing</label>
      </div>
      <div className="admin-row">
        <button type="submit" className="btn btn-gold"><span>Save watch</span></button>
        <button type="button" className="auth-signout" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function SectionsBrands({ admin, setAdmin, audit, canEdit, products }) {
  const [section, setSection] = useState('');
  const [brand, setBrand] = useState('');
  const slug = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return (
    <div className="admin-two">
      <section>
        <h2 className="admin-h2">Sections</h2>
        <ul className="admin-list">{admin.sections.map((x) => (
          <li key={x.id}><span><strong>{x.name}</strong><small>{products.filter((p) => p.classification === x.id).length} watches{x.locked ? ' · core section' : ''}</small></span>
            {canEdit && !x.locked && <button type="button" className="is-danger" onClick={() =>
              setAdmin({ ...admin, sections: admin.sections.filter((y) => y.id !== x.id), audit: audit(`Deleted section ${x.name}`) })}>Delete</button>}
          </li>))}</ul>
        {canEdit && <form className="admin-inline" onSubmit={(e) => { e.preventDefault(); if (!section.trim()) return;
          setAdmin({ ...admin, sections: [...admin.sections, { id: slug(section), name: section.trim() }], audit: audit(`Added section ${section}`) }); setSection(''); }}>
          <input value={section} onChange={(e) => setSection(e.target.value)} placeholder="New section, e.g. Local Brands" />
          <button type="submit" className="btn btn-gold"><span>Add section</span></button></form>}
      </section>
      <section>
        <h2 className="admin-h2">Brands</h2>
        <ul className="admin-list">
          {[...new Set([...admin.brands, ...products.map((p) => p.brand).filter(Boolean)])].map((b) => (
            <li key={b}><span><strong>{b}</strong><small>{products.filter((p) => p.brand === b).length} watches</small></span>
              {canEdit && <button type="button" className="is-danger" onClick={() =>
                setAdmin({ ...admin, brands: admin.brands.filter((y) => y !== b), audit: audit(`Removed brand ${b}`) })}>Remove</button>}
            </li>))}
          {!admin.brands.length && <li className="admin-empty">No brands yet — add local watch brands here, then assign them under Other Brands.</li>}
        </ul>
        {canEdit && <form className="admin-inline" onSubmit={(e) => { e.preventDefault(); if (!brand.trim()) return;
          setAdmin({ ...admin, brands: [...admin.brands, brand.trim()], audit: audit(`Added brand ${brand}`) }); setBrand(''); }}>
          <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="New brand name" />
          <button type="submit" className="btn btn-gold"><span>Add brand</span></button></form>}
      </section>
    </div>
  );
}

function Settings({ admin, setAdmin, audit, canEdit, alerts, setNotice }) {
  const st = admin.settings;
  const update = (patch) => setAdmin({ ...admin, settings: { ...st, ...patch } });
  return (
    <div className="admin-two">
      <section>
        <h2 className="admin-h2">Notification channels</h2>
        <p className="admin-sub">Dummy sending for now — test alerts are logged here. Professional version sends via email (Resend), SMS gateway and WhatsApp Business API.</p>
        <div className="admin-form">
          <label>Alert email<input value={st.email} disabled={!canEdit} onChange={(e) => update({ email: e.target.value })} placeholder="owner@thasaf.lk" /></label>
          <label>SMS number<input value={st.sms} disabled={!canEdit} onChange={(e) => update({ sms: e.target.value })} placeholder="+94 7X XXX XXXX" /></label>
          <label>WhatsApp number<input value={st.whatsapp} disabled={!canEdit} onChange={(e) => update({ whatsapp: e.target.value })} placeholder="+94 7X XXX XXXX" /></label>
          <div className="admin-checks">
            {Object.keys(st.channels).map((c) => (
              <label key={c}><input type="checkbox" disabled={!canEdit} checked={st.channels[c]}
                onChange={(e) => update({ channels: { ...st.channels, [c]: e.target.checked } })} /> {c}</label>
            ))}
          </div>
          <div className="admin-checks">
            {Object.keys(st.alerts).map((a) => (
              <label key={a}><input type="checkbox" disabled={!canEdit} checked={st.alerts[a]}
                onChange={(e) => update({ alerts: { ...st.alerts, [a]: e.target.checked } })} /> {a} alerts</label>
            ))}
          </div>
          {canEdit && <button type="button" className="btn btn-gold" onClick={() => {
            const channels = Object.keys(st.channels).filter((c) => st.channels[c]);
            const entry = { at: new Date().toISOString(), channels, count: alerts.length,
              text: `Test digest: ${alerts.length} active alert(s) would be sent via ${channels.join(', ') || 'no channel'} (dummy — nothing actually sent).` };
            setAdmin({ ...admin, alertLog: [entry, ...admin.alertLog], audit: audit('Sent test alert digest (dummy)') });
            setNotice(entry.text);
          }}><span>Send test alert digest</span></button>}
        </div>
        {!!admin.alertLog.length && <ul className="admin-list">{admin.alertLog.slice(0, 5).map((x, i) => (
          <li key={i}><span>{x.text}<small>{new Date(x.at).toLocaleString('en-LK')}</small></span></li>))}</ul>}
      </section>
      <section>
        <h2 className="admin-h2">Audit log</h2>
        <ul className="admin-list">
          {admin.audit.slice(0, 15).map((x, i) => (
            <li key={i}><span><strong>{x.action}</strong><small>{x.by} ({x.role}) · {new Date(x.at).toLocaleString('en-LK')}</small></span></li>
          ))}
          {!admin.audit.length && <li className="admin-empty">No admin actions yet.</li>}
        </ul>
      </section>
    </div>
  );
}
