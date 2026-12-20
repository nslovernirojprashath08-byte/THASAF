import { jsPDF } from 'jspdf';
import logoUrl from '../assets/logo.jpg';

/* THASAF admin PDF report — generated in the browser from live admin data.
   Plain Helvetica throughout so every number stays easy to read. */

const rs = (n) => `Rs. ${Math.round(n).toLocaleString('en-LK')}`;
const INK = [37, 38, 34], MUTED = [136, 137, 129], GOLD = [178, 138, 80],
  LINE = [233, 231, 224], PAPER = [251, 250, 248], RED = [169, 87, 79], GREEN = [71, 122, 99];

async function logoDataUrl() {
  const res = await fetch(logoUrl);
  const blob = await res.blob();
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

export async function generateReportPdf({ periodLabel, report, orders, products, sections, alerts, bySection }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 16;
  let y = 0, page = 1;

  const footer = () => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...MUTED);
    doc.text('THASAF — Beyond the Ordinary', M, 290);
    doc.text(`Page ${page}`, W - M, 290, { align: 'right' });
  };
  const newPage = () => { footer(); doc.addPage(); page += 1; y = 18; };
  const need = (h) => { if (y + h > 282) newPage(); };
  const heading = (text) => {
    need(14); y += 6;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...INK);
    doc.text(text, M, y); y += 2;
    doc.setDrawColor(...GOLD); doc.setLineWidth(0.6); doc.line(M, y, M + 18, y); y += 7;
  };
  const row = (cells, widths, bold = false, color = INK) => {
    need(8);
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(9.5); doc.setTextColor(...color);
    let x = M;
    cells.forEach((c, i) => {
      const align = i === cells.length - 1 && widths.length > 1 ? 'right' : 'left';
      const tx = align === 'right' ? x + widths[i] : x;
      doc.text(String(c), tx, y, { align, maxWidth: widths[i] - 2 });
      x += widths[i];
    });
    y += 6.5;
    doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, y - 2.2, W - M, y - 2.2);
  };

  /* Header band with logo */
  doc.setFillColor(11, 11, 11); doc.rect(0, 0, W, 34, 'F');
  try { doc.addImage(await logoDataUrl(), 'JPEG', M, 5, 24, 24); } catch { /* logo optional */ }
  doc.setTextColor(245, 230, 200); doc.setFont('helvetica', 'bold'); doc.setFontSize(19);
  doc.text('THASAF', M + 29, 16);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(212, 175, 55);
  doc.text('BEYOND THE ORDINARY', M + 29, 22);
  doc.setTextColor(245, 230, 200); doc.setFontSize(11);
  doc.text('Store Report', W - M, 15, { align: 'right' });
  doc.setFontSize(9); doc.setTextColor(200, 195, 180);
  doc.text(periodLabel, W - M, 21, { align: 'right' });
  doc.text(`Generated ${new Date().toLocaleString('en-LK')}`, W - M, 26, { align: 'right' });
  y = 44;

  /* Summary */
  heading('Summary');
  const avg = report.orders ? report.revenue / report.orders : 0;
  const summary = [
    ['Total revenue', rs(report.revenue)],
    ['Orders', String(report.orders)],
    ['Watches sold', String(report.units)],
    ['Average order value', report.orders ? rs(avg) : '—'],
    ['Live watches in catalogue', String(products.length)],
    ['Watches in stock', String(products.filter((p) => p.qty > 0).length)],
    ['Active alerts', String(alerts.length)],
  ];
  summary.forEach(([k, v]) => row([k, v], [130, 48]));

  /* Revenue by section */
  heading('Revenue by section (all recorded sales)');
  const sectionRows = Object.entries(bySection);
  if (!sectionRows.length) row(['No sales recorded yet', ''], [130, 48], false, MUTED);
  sectionRows.forEach(([id, value]) => {
    const name = sections.find((x) => x.id === id)?.name || id;
    row([name, rs(value)], [130, 48]);
  });

  /* Orders in period */
  heading(`Orders — ${periodLabel.toLowerCase()}`);
  row(['Order', 'Date', 'Items', 'Total'], [38, 28, 74, 38], true, MUTED);
  if (!orders.length) row(['No orders in this period', '', '', ''], [38, 28, 74, 38], false, MUTED);
  orders.forEach((o) => {
    row([o.id + (o.demo ? ' (demo)' : ''), new Date(o.date).toLocaleDateString('en-LK'),
      o.items.map((i) => `${i.name} x ${i.qty}`).join(', '), rs(o.total)], [38, 28, 74, 38]);
  });

  /* Inventory */
  heading('Inventory status');
  row(['Watch', 'Section', 'Price', 'Qty', 'Status'], [62, 40, 34, 16, 26], true, MUTED);
  products.forEach((p) => {
    const status = p.lost ? 'Lost' : p.qty === 0 ? 'Out of stock'
      : p.qty <= (p.lowThreshold ?? 3) ? 'Low stock' : 'In stock';
    const color = status === 'In stock' ? GREEN : status === 'Low stock' ? GOLD : RED;
    const section = sections.find((x) => x.id === p.classification)?.name || p.classification;
    row([`${p.name} (${p.sku})`, section, rs(p.price), String(p.qty), status],
      [62, 40, 34, 16, 26], false, INK);
    doc.setTextColor(...color);
  });

  /* Alerts */
  heading('Active alerts');
  if (!alerts.length) row(['All clear — no active alerts', ''], [150, 28], false, GREEN);
  alerts.forEach((a) => row([a.type.toUpperCase(), a.text], [28, 150]));

  /* Notes */
  heading('Notes');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...MUTED);
  const notes = [
    'Demo orders are labelled (demo) and are sample data until the professional backend is connected.',
    'Original Brand Watches and the THASAF Premium Collection are reported separately by section.',
    'Other Brands appears in the store only while at least one watch is categorized under it.',
  ];
  notes.forEach((n) => { need(10); doc.text(doc.splitTextToSize(`•  ${n}`, W - M * 2), M, y); y += 9; });

  footer();
  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`THASAF-report-${periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${stamp}.pdf`);
}
