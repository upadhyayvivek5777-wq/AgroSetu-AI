// Ek page A4 Finance Report PDF — bada logo, broad heading, pura page bhara
// hua lining/table ke saath. Bina koi nayi library ke: backend seedha PDF
// file bhejta hai, browser print nahi. Text Roman Hindi/English me hai
// (PDF ke standard font me Devanagari nahi hota, Roman sab jagah saaf khulta hai).
const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;
const M = 36; // margin
const W = PAGE_W - M * 2;
const GREEN = '0.07 0.42 0.21';
const DARK = '0.05 0.32 0.16';

const clean = (v) => String(v ?? '-')
  .replace(/₹/g, 'Rs. ').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
  .replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim() || '-';
const esc = (v) => clean(v).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const inr = (n) => 'Rs. ' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const num = (n) => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const cut = (v, n) => { const s = clean(v); return s.length > n ? s.slice(0, Math.max(1, n - 1)) + '.' : s; };

function financeReportPdf({ summary = {}, harvests = [], sales = [], expenses = [], farmer = '', generatedAt = new Date() } = {}) {
  const ops = [];
  const f = (n) => Number(n).toFixed(1);
  const rect = (x, yy, w, h, fill) => ops.push(`${fill} rg ${f(x)} ${f(yy)} ${f(w)} ${f(h)} re f`);
  const box = (x, yy, w, h, gray = '0.72') => ops.push(`${gray} G 0.8 w ${f(x)} ${f(yy)} ${f(w)} ${f(h)} re S`);
  const line = (x1, y1, x2, y2, gray = '0.75', wdt = 0.7) => ops.push(`${gray} G ${wdt} w ${f(x1)} ${f(y1)} m ${f(x2)} ${f(y2)} l S`);
  const text = (x, yy, s, size = 10, bold = false, color = '0.1 0.1 0.1', align = 'left') => {
    const w = clean(s).length * size * (bold ? 0.58 : 0.52);
    const xx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${color} rg ${f(xx)} ${f(yy)} Td (${esc(s)}) Tj ET`);
  };
  // Bada logo: safed gola, andar hara ankur (tana + do patte).
  const logo = (cx, cy, r) => {
    const k = 0.5523 * r;
    ops.push(`1 1 1 rg ${f(cx - r)} ${f(cy)} m ${f(cx - r)} ${f(cy + k)} ${f(cx - k)} ${f(cy + r)} ${f(cx)} ${f(cy + r)} c ${f(cx + k)} ${f(cy + r)} ${f(cx + r)} ${f(cy + k)} ${f(cx + r)} ${f(cy)} c ${f(cx + r)} ${f(cy - k)} ${f(cx + k)} ${f(cy - r)} ${f(cx)} ${f(cy - r)} c ${f(cx - k)} ${f(cy - r)} ${f(cx - r)} ${f(cy - k)} ${f(cx - r)} ${f(cy)} c f`);
    ops.push(`${GREEN} RG 3.4 w 1 J ${f(cx)} ${f(cy - r * 0.52)} m ${f(cx)} ${f(cy + r * 0.18)} l S`);
    // Baaya patta
    ops.push(`${GREEN} rg ${f(cx)} ${f(cy + r * 0.05)} m ${f(cx - r * 0.62)} ${f(cy + r * 0.08)} ${f(cx - r * 0.66)} ${f(cy + r * 0.55)} ${f(cx - r * 0.58)} ${f(cy + r * 0.66)} c ${f(cx - r * 0.18)} ${f(cy + r * 0.62)} ${f(cx - r * 0.02)} ${f(cy + r * 0.38)} ${f(cx)} ${f(cy + r * 0.05)} c f`);
    // Daaya patta
    ops.push(`0.16 0.58 0.28 rg ${f(cx)} ${f(cy + r * 0.18)} m ${f(cx + r * 0.62)} ${f(cy + r * 0.22)} ${f(cx + r * 0.66)} ${f(cy + r * 0.68)} ${f(cx + r * 0.58)} ${f(cy + r * 0.78)} c ${f(cx + r * 0.18)} ${f(cy + r * 0.74)} ${f(cx + r * 0.02)} ${f(cy + r * 0.5)} ${f(cx)} ${f(cy + r * 0.18)} c f`);
    // Neeche mitti wali line
    ops.push(`${DARK} RG 3 w 1 J ${f(cx - r * 0.5)} ${f(cy - r * 0.58)} m ${f(cx + r * 0.5)} ${f(cy - r * 0.58)} l S`);
  };

  // ---- Layout pehle naap lo, taaki pura page bhara lage, khali jagah kam ho.
  const miniCount = (d) => (d.length ? Math.min(d.length, 4) + (d.length > 4 ? 0.8 : 0) : 1);
  const miniRows = miniCount(harvests) + miniCount(sales) + miniCount(expenses);
  // Record zyada hon to bar chart hata kar tables ko jagah do, taaki
  // ek page me kuch kate nahi. Bachi jagah rows me baant do: page bhara lage.
  const showBars = miniRows <= 7.5;
  const fixed = 100 + 24 + 56 + 30 + 42 + (showBars ? 100 : 0) + 111 + 38;
  const avail = (PAGE_H - M * 2) - fixed - 6;
  const rowH = Math.max(17, Math.min(25, avail / (8 + miniRows * 0.8)));
  const miniH = Math.max(14, Math.min(22, rowH * 0.8));

  let y = PAGE_H - M;
  // Heading band: bada logo + broad bada heading
  rect(M, y - 88, W, 88, GREEN);
  rect(M, y - 88, W, 6, '0.55 0.78 0.35');
  logo(M + 50, y - 44, 33);
  text(M + 100, y - 40, 'AgroSetu AI Finance Report', 25, true, '1 1 1');
  text(M + 102, y - 60, 'Kisan ki katai, bikri aur kharcha - ek page pura hisaab', 12, false, '0.88 0.96 0.9');
  text(M + 102, y - 77, 'Smart Farming  |  Mausam  |  Fasal  |  Hisaab', 9.5, true, '0.75 0.9 0.78');
  y -= 88 + 12;
  const when = new Date(generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' IST';
  text(M, y, `Kisan / Farmer: ${cut(farmer, 40)}`, 12.5, true);
  text(M + W, y, `Tareekh / Date: ${when}`, 11, false, '0.25 0.25 0.25', 'right');
  y -= 11; line(M, y, M + W, y, '0.07', 1.6); y -= 13;

  // Teen bade card: kul aamdani / kul kharcha / shudh aamdani
  const cards = [
    ['Kul aamdani / Gross', inr(summary.grossRevenue), '0.93 0.97 0.93'],
    ['Kul kharcha / Costs', inr(Number(summary.totalExpenses || 0) + Number(summary.transportExpenses || 0) + Number(summary.deductions || 0)), '0.98 0.95 0.9'],
    ['Shudh aamdani / Net', inr(summary.estimatedNetReturn), '0.82 0.93 0.84'],
  ];
  const cardW = (W - 20) / 3;
  cards.forEach(([label, value, fill], i) => {
    const x = M + i * (cardW + 10);
    rect(x, y - 44, cardW, 44, fill); box(x, y - 44, cardW, 44, '0.6');
    rect(x, y - 44, 6, 44, GREEN);
    text(x + cardW / 2 + 3, y - 17, label, 10, true, '0.3 0.3 0.3', 'center');
    text(x + cardW / 2 + 3, y - 38, value, 16, true, DARK, 'center');
  });
  y -= 44 + 12;

  // Summary table — puri lining ke saath
  const rows = [
    ['Kul katai / Total harvest', num(summary.totalHarvestQuantity)],
    ['Kul bikri / Total sold', num(summary.totalSoldQuantity)],
    ['Bacha hua / Remaining', num(summary.remainingQuantity)],
    ['Kul aamdani / Gross revenue', inr(summary.grossRevenue)],
    ['Kharcha / Expenses', inr(summary.totalExpenses)],
    ['Transport kharcha / Transport', inr(summary.transportExpenses)],
    ['Katauti / Deductions', inr(summary.deductions)],
    ['Anumanit shudh aamdani / Estimated net return', inr(summary.estimatedNetReturn)],
  ];
  text(M, y, 'Hisaab / Summary', 15, true, GREEN); y -= 8;
  rect(M, y - 22, W, 22, '0.88 0.94 0.89'); box(M, y - 22, W, 22, '0.55');
  text(M + 12, y - 16, 'Vivaran / Detail', 11.5, true);
  text(M + W - 12, y - 16, 'Matra / Rakam', 11.5, true, '0.1 0.1 0.1', 'right');
  line(M + W * 0.68, y, M + W * 0.68, y - 22, '0.55');
  y -= 22;
  rows.forEach(([label, value], i) => {
    const last = i === rows.length - 1;
    const h = last ? rowH + 6 : rowH;
    if (last) rect(M, y - h, W, h, '0.8 0.92 0.83');
    else if (i % 2) rect(M, y - h, W, h, '0.965 0.98 0.965');
    box(M, y - h, W, h, last ? '0.35' : '0.72');
    line(M + W * 0.68, y, M + W * 0.68, y - h, last ? '0.35' : '0.72');
    text(M + 12, y - h / 2 - 4, label, last ? 12 : 11, last);
    text(M + W - 12, y - h / 2 - 4, value, last ? 14 : 11.5, last, last ? DARK : '0.1 0.1 0.1', 'right');
    y -= h;
  });
  y -= 16;
  text(M, y, 'Note: Shudh aamdani = kul aamdani - kharcha - transport - katauti.', 10, false, '0.35 0.35 0.35'); y -= 13;
  text(M, y, 'Koi kharcha app me likha na ho to ye sirf anuman hai.', 10, false, '0.35 0.35 0.35'); y -= 13;

  // Bar chart: aamdani vs kharcha ek nazar me
  if (showBars) {
  text(M, y, 'Aamdani aur kharcha / Money chart', 14, true, GREEN); y -= 14;
  const bars = [
    ['Kul aamdani', Number(summary.grossRevenue || 0), GREEN],
    ['Kharcha + transport', Number(summary.totalExpenses || 0) + Number(summary.transportExpenses || 0), '0.85 0.55 0.15'],
    ['Katauti', Number(summary.deductions || 0), '0.75 0.3 0.25'],
    ['Shudh aamdani', Number(summary.estimatedNetReturn || 0), '0.16 0.58 0.28'],
  ];
  const maxBar = Math.max(1, ...bars.map((b) => b[1]));
  bars.forEach(([label, value, fill]) => {
    text(M, y - 4, label, 10.5, true);
    const bx = M + 150, bw = W - 150 - 92;
    rect(bx, y - 12, bw, 13, '0.93 0.95 0.93'); box(bx, y - 12, bw, 13, '0.8');
    if (value > 0) rect(bx, y - 12, Math.max(3, bw * value / maxBar), 13, fill);
    text(M + W, y - 4, inr(value), 10.5, true, '0.15 0.15 0.15', 'right');
    y -= 20;
  });
  y -= 6;
  }

  // Chhoti tables: katai / bikri / kharcha. Ek page rahe isliye har table
  // me pehle 4 record; zyada hon to neeche "+N aur record app me" likha aata hai.
  const mini = (title, heads, widths, data, fmt) => {
    text(M, y, title, 13.5, true, GREEN); y -= 8;
    rect(M, y - 19, W, 19, '0.88 0.94 0.89'); box(M, y - 19, W, 19, '0.55');
    let x = M;
    heads.forEach((h, i) => { text(x + 9, y - 14, h, 10, true); if (i) line(x, y, x, y - 19, '0.55'); x += widths[i]; });
    y -= 19;
    if (!data.length) {
      box(M, y - miniH, W, miniH);
      text(M + 9, y - miniH / 2 - 3.5, 'Koi record nahi hai / No records yet', 10, false, '0.4 0.4 0.4');
      y -= miniH + 10; return;
    }
    data.slice(0, 4).forEach((item, r) => {
      if (r % 2) rect(M, y - miniH, W, miniH, '0.965 0.98 0.965');
      box(M, y - miniH, W, miniH);
      let xx = M;
      const cells = fmt(item);
      cells.forEach((cell, i) => {
        if (i) line(xx, y, xx, y - miniH);
        const right = i === cells.length - 1 && heads.length > 2;
        text(right ? xx + widths[i] - 9 : xx + 9, y - miniH / 2 - 3.5, cut(cell, Math.floor(widths[i] / 5.6)), 10, false, '0.1 0.1 0.1', right ? 'right' : 'left');
        xx += widths[i];
      });
      y -= miniH;
    });
    if (data.length > 4) { text(M + 9, y - 12, `+ ${data.length - 4} aur record app me dekhein / more records in the app`, 9, false, '0.4 0.4 0.4'); y -= 15; }
    y -= 10;
  };
  mini('Katai / Harvests', ['Tareekh / Date', 'Fasal / Crop', 'Matra / Quantity', 'Guna / Grade'], [125, 190, 125, W - 440], harvests,
    (h) => [h.date, h.cropName, `${num(h.quantity)} ${clean(h.unit)}`, h.grade || '-']);
  mini('Bikri / Sales', ['Tareekh / Date', 'Kharidne wala / Buyer', 'Matra / Qty', 'Kul rakam / Gross'], [115, 205, 105, W - 425], sales,
    (s) => [s.date, s.buyer, `${num(s.quantity)} ${clean(s.unit)}`, inr(s.gross)]);
  mini('Kharcha / Expenses', ['Tareekh / Date', 'Prakar / Category', 'Rakam / Amount'], [145, 255, W - 400], expenses,
    (e) => [e.date, e.category, inr(e.amount)]);

  // Footer band — page ke bilkul neeche, taaki page bhara lage
  rect(M, M, W, 30, GREEN);
  text(M + 12, M + 11, 'AgroSetu AI - Ye hisaab app me likhe record par hai.', 9.5, true, '1 1 1');
  text(M + W - 12, M + 11, 'Ek page A4 report', 9.5, false, '0.88 0.96 0.9', 'right');

  const stream = ops.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((body, i) => { offsets.push(Buffer.byteLength(pdf)); pdf += `${i + 1} 0 obj\n${body}\nendobj\n`; });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => { pdf += String(o).padStart(10, '0') + ' 00000 n \n'; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}

module.exports = { financeReportPdf };
