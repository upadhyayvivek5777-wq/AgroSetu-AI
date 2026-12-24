// Ek page A4 Finance Report PDF — bada logo, broad heading, pura page bhara
// hua lining/table ke saath. Bina koi nayi library ke: backend seedha PDF
// file bhejta hai, browser print nahi. Text Roman Hindi/English me hai
// (PDF ke standard font me Devanagari nahi hota, Roman sab jagah saaf khulta hai).
const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;
const M = 34; // chaaro taraf ek jaisa safe print margin (lagbhag 12 mm)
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

  // ---- Layout pehle naap lo: upar-neeche ek jaisa margin, har section ke
  // beech saaf gapping, aur aakhri table ke baad footer se pehle bhi gap.
  // Record zyada hon to chart hata kar tables ko jagah milti hai, taaki
  // ek page A4 me kuch upar-neeche kate ya chipke nahi.
  const visible = (d) => (d.length ? Math.min(d.length, 4) : 1);
  const visibleRows = visible(harvests) + visible(sales) + visible(expenses);
  const extraTables = [harvests, sales, expenses].filter((d) => d.length > 4).length;
  const showBars = visibleRows <= 6;
  const compact = visibleRows >= 10 || extraTables >= 2 ? 1 : visibleRows >= 7 ? 0.5 : 0;
  const L = {
    headerH: 80 - 4 * compact, gapHeader: 9 - compact,
    infoH: 34 - 3 * compact, gapInfo: 9 - compact,
    cardsH: 44 - 3 * compact, gapCards: 12 - 2 * compact,
    headH: 19 - compact, summaryHeadH: 21 - compact, lastExtra: 4,
    noteGap: 8 - compact, noteH: 24 - 2 * compact, gapAfterNote: 10 - 2 * compact,
    chartRowH: 19 - compact, gapAfterChart: 10 - 2 * compact,
    miniHeadH: 18 - compact, extraH: 14, miniGap: 10 - 2 * compact,
    footerGap: 10 - 2 * compact, footerH: 30 - 2 * compact,
  };
  const fixed = L.headerH + L.gapHeader + L.infoH + L.gapInfo + L.cardsH + L.gapCards
    + L.headH + L.summaryHeadH + L.lastExtra + L.noteGap + L.noteH + L.gapAfterNote
    + (showBars ? L.headH + 4 * L.chartRowH + L.gapAfterChart : 0)
    + 3 * (L.headH + L.miniHeadH) + 2 * L.miniGap + L.footerGap + L.footerH
    + extraTables * L.extraH;
  const rowBudget = (PAGE_H - M * 2) - fixed;
  let rowH = Math.max(16, Math.min(21.5, rowBudget / (8 + visibleRows * 0.82)));
  let miniH = Math.max(13, Math.min(18, rowH * 0.82));
  // Rows apni sahi unchai par aa jayein to bachi jagah section gaps me
  // barabar baant do; isse neeche bada khali hissa nahi banta.
  let leftover = rowBudget - 8 * rowH - visibleRows * miniH;
  if (leftover > 0) {
    const slots = ['gapCards', 'gapAfterNote', ...(showBars ? ['gapAfterChart'] : []), 'miniGap', 'footerGap'];
    const share = leftover / (slots.length + 1); // miniGap do jagah lagta hai
    slots.forEach((k) => { L[k] += share; });
    leftover = 0;
  }

  let y = PAGE_H - M;
  const sectionHead = (title) => {
    text(M, y - 14, title, 14.5, true, GREEN);
    y -= L.headH;
  };
  // Heading band: bada logo + broad bada heading, band ke andar bhi gap set hai.
  rect(M, y - L.headerH, W, L.headerH, GREEN);
  rect(M, y - L.headerH, W, 6, '0.55 0.78 0.35');
  logo(M + 48, y - L.headerH / 2, 30);
  text(M + 94, y - 33, 'AgroSetu AI Finance Report', 24, true, '1 1 1');
  text(M + 96, y - 52, 'Katai, bikri aur kharcha - ek page pura hisaab', 11.5, false, '0.88 0.96 0.9');
  text(M + 96, y - L.headerH + 12, 'Smart Farming  |  Mausam  |  Fasal  |  Hisaab', 9.5, true, '0.75 0.9 0.78');
  y -= L.headerH + L.gapHeader;

  // Naam aur date alag-alag saaf khano me: date chipkegi ya kategi nahi.
  const when = new Date(generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' IST';
  rect(M, y - L.infoH, W, L.infoH, '0.965 0.98 0.965'); box(M, y - L.infoH, W, L.infoH, '0.62');
  rect(M, y - L.infoH, 6, L.infoH, GREEN);
  line(M + W * 0.58, y, M + W * 0.58, y - L.infoH, '0.72');
  text(M + 14, y - 13, 'Agriculture:', 8.5, true, '0.35 0.35 0.35');
  text(M + 14, y - L.infoH + 7, cut(farmer, 42), 11.5, true);
  text(M + W - 12, y - 13, 'Tareekh / Date:', 8.5, true, '0.35 0.35 0.35', 'right');
  text(M + W - 12, y - L.infoH + 7, when, 11, true, '0.2 0.2 0.2', 'right');
  y -= L.infoH + L.gapInfo;

  // Teen bade card: kul aamdani / kul kharcha / shudh aamdani
  const cards = [
    ['Kul aamdani / Gross', inr(summary.grossRevenue), '0.93 0.97 0.93'],
    ['Kul kharcha / Costs', inr(Number(summary.totalExpenses || 0) + Number(summary.transportExpenses || 0) + Number(summary.deductions || 0)), '0.98 0.95 0.9'],
    ['Shudh aamdani / Net', inr(summary.estimatedNetReturn), '0.82 0.93 0.84'],
  ];
  const cardW = (W - 20) / 3;
  cards.forEach(([label, value, fill], i) => {
    const x = M + i * (cardW + 10);
    rect(x, y - L.cardsH, cardW, L.cardsH, fill); box(x, y - L.cardsH, cardW, L.cardsH, '0.6');
    rect(x, y - L.cardsH, 6, L.cardsH, GREEN);
    text(x + cardW / 2 + 3, y - 16, label, 10, true, '0.3 0.3 0.3', 'center');
    text(x + cardW / 2 + 3, y - L.cardsH + 8, value, 15.5, true, DARK, 'center');
  });
  y -= L.cardsH + L.gapCards;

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
  sectionHead('Hisaab / Summary');
  rect(M, y - L.summaryHeadH, W, L.summaryHeadH, '0.88 0.94 0.89'); box(M, y - L.summaryHeadH, W, L.summaryHeadH, '0.55');
  text(M + 12, y - L.summaryHeadH / 2 - 4, 'Vivaran / Detail', 11.5, true);
  text(M + W - 12, y - L.summaryHeadH / 2 - 4, 'Matra / Rakam', 11.5, true, '0.1 0.1 0.1', 'right');
  line(M + W * 0.68, y, M + W * 0.68, y - L.summaryHeadH, '0.55');
  y -= L.summaryHeadH;
  rows.forEach(([label, value], i) => {
    const last = i === rows.length - 1;
    const h = last ? rowH + L.lastExtra : rowH;
    if (last) rect(M, y - h, W, h, '0.8 0.92 0.83');
    else if (i % 2) rect(M, y - h, W, h, '0.965 0.98 0.965');
    box(M, y - h, W, h, last ? '0.35' : '0.72');
    line(M + W * 0.68, y, M + W * 0.68, y - h, last ? '0.35' : '0.72');
    text(M + 12, y - h / 2 - 3.8, label, last ? 11.5 : 10.8, last);
    text(M + W - 12, y - h / 2 - 3.8, value, last ? 13.5 : 11.2, last, last ? DARK : '0.1 0.1 0.1', 'right');
    y -= h;
  });
  y -= L.noteGap;
  text(M, y - 10, 'Note: Shudh aamdani = kul aamdani - kharcha - transport - katauti.', 9.8, false, '0.35 0.35 0.35');
  text(M, y - L.noteH + 2, 'Koi kharcha app me likha na ho to ye sirf anuman hai.', 9.8, false, '0.35 0.35 0.35');
  y -= L.noteH + L.gapAfterNote;

  // Bar chart: aamdani vs kharcha ek nazar me
  if (showBars) {
  sectionHead('Aamdani aur kharcha / Money chart');
  const bars = [
    ['Kul aamdani', Number(summary.grossRevenue || 0), GREEN],
    ['Kharcha + transport', Number(summary.totalExpenses || 0) + Number(summary.transportExpenses || 0), '0.85 0.55 0.15'],
    ['Katauti', Number(summary.deductions || 0), '0.75 0.3 0.25'],
    ['Shudh aamdani', Number(summary.estimatedNetReturn || 0), '0.16 0.58 0.28'],
  ];
  const maxBar = Math.max(1, ...bars.map((b) => b[1]));
  bars.forEach(([label, value, fill]) => {
    const mid = y - L.chartRowH / 2;
    text(M, mid - 3.8, label, 10.5, true);
    const bx = M + 150, bw = W - 150 - 92;
    rect(bx, mid - 6, bw, 12, '0.93 0.95 0.93'); box(bx, mid - 6, bw, 12, '0.8');
    if (value > 0) rect(bx, mid - 6, Math.max(3, bw * value / maxBar), 12, fill);
    text(M + W, mid - 3.8, inr(value), 10.5, true, '0.15 0.15 0.15', 'right');
    y -= L.chartRowH;
  });
  y -= L.gapAfterChart;
  }

  // Chhoti tables: katai / bikri / kharcha. Ek page rahe isliye har table
  // me pehle 4 record; zyada hon to neeche "+N aur record app me" likha aata hai.
  const mini = (title, heads, widths, data, fmt, gapAfter) => {
    sectionHead(title);
    rect(M, y - L.miniHeadH, W, L.miniHeadH, '0.88 0.94 0.89'); box(M, y - L.miniHeadH, W, L.miniHeadH, '0.55');
    let x = M;
    heads.forEach((h, i) => { text(x + 9, y - L.miniHeadH / 2 - 3.5, h, 10, true); if (i) line(x, y, x, y - L.miniHeadH, '0.55'); x += widths[i]; });
    y -= L.miniHeadH;
    if (!data.length) {
      box(M, y - miniH, W, miniH);
      text(M + 9, y - miniH / 2 - 3.5, 'Koi record nahi hai / No records yet', 10, false, '0.4 0.4 0.4');
      y -= miniH + gapAfter; return;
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
    if (data.length > 4) { text(M + 9, y - 10, `+ ${data.length - 4} aur record app me dekhein / more records in the app`, 9, false, '0.4 0.4 0.4'); y -= L.extraH; }
    y -= gapAfter;
  };
  mini('Katai / Harvests', ['Tareekh / Date', 'Fasal / Crop', 'Matra / Quantity', 'Guna / Grade'], [125, 190, 125, W - 440], harvests,
    (h) => [h.date, h.cropName, `${num(h.quantity)} ${clean(h.unit)}`, h.grade || '-'], L.miniGap);
  mini('Bikri / Sales', ['Tareekh / Date', 'Kharidne wala / Buyer', 'Matra / Qty', 'Kul rakam / Gross'], [115, 205, 105, W - 425], sales,
    (s) => [s.date, s.buyer, `${num(s.quantity)} ${clean(s.unit)}`, inr(s.gross)], L.miniGap);
  mini('Kharcha / Expenses', ['Tareekh / Date', 'Prakar / Category', 'Rakam / Amount'], [145, 255, W - 400], expenses,
    (e) => [e.date, e.category, inr(e.amount)], L.footerGap);

  // Footer band neeche wale margin par hi khatm hota hai; upar table se gap
  // layout hisaab me pehle se rakha hai, isliye kuch chipkega nahi.
  rect(M, M, W, L.footerH, GREEN);
  text(M + 12, M + L.footerH / 2 - 3.5, 'AgroSetu AI - Ye hisaab app me likhe record par hai.', 9.5, true, '1 1 1');
  const reportId = 'AS-' + new Date(generatedAt).toISOString().slice(0, 10).replace(/-/g, '');
  text(M + W - 12, M + L.footerH / 2 - 3.5, `Report ${reportId}  |  Page 1 of 1`, 9.5, false, '0.88 0.96 0.9', 'right');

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
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info << /Title (AgroSetu AI Finance Report) /Author (AgroSetu AI) /Creator (AgroSetu AI) >> >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}

module.exports = { financeReportPdf };
