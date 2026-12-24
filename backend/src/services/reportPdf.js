// Ek page A4 Finance Report PDF — bina koi nayi library ke.
// Browser print nahi: backend seedha PDF file bhejta hai, isliye har PC par
// ek jaisi saaf report download hoti hai. Text Roman Hindi/English me hai
// (PDF ke standard font me Devanagari nahi hota, Roman sab jagah saaf khulta hai).
const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;
const M = 42; // margin
const W = PAGE_W - M * 2;

const clean = (v) => String(v ?? '-')
  .replace(/₹/g, 'Rs. ').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
  .replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim() || '-';
const esc = (v) => clean(v).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const inr = (n) => 'Rs. ' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const num = (n) => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const cut = (v, n) => { const s = clean(v); return s.length > n ? s.slice(0, Math.max(1, n - 1)) + '.' : s; };

function financeReportPdf({ summary = {}, harvests = [], sales = [], expenses = [], farmer = '', generatedAt = new Date() } = {}) {
  const ops = [];
  let y = PAGE_H - M;
  const rect = (x, yy, w, h, fill) => ops.push(`${fill} rg ${x} ${yy} ${w} ${h} re f`);
  const line = (x1, y1, x2, y2, gray = '0.75') => ops.push(`${gray} G 0.7 w ${x1} ${y1} m ${x2} ${y2} l S`);
  const text = (x, yy, s, size = 10, bold = false, color = '0.1 0.1 0.1', align = 'left') => {
    const str = esc(s);
    // Helvetica approx width: bold thoda chauda. Right/center ke liye kaafi hai.
    const w = clean(s).length * size * (bold ? 0.58 : 0.52);
    const xx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${color} rg ${xx.toFixed(1)} ${yy.toFixed(1)} Td (${str}) Tj ET`);
  };

  // Heading band
  rect(M, y - 58, W, 58, '0.08 0.42 0.22');
  text(M + 16, y - 26, 'AgroSetu AI Finance Report', 19, true, '1 1 1');
  text(M + 16, y - 44, 'Kisan ki katai, bikri aur kharcha - ek page hisaab', 10, false, '0.88 0.96 0.9');
  y -= 58 + 18;
  const when = new Date(generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' IST';
  text(M, y, `Kisan / Farmer: ${cut(farmer, 42)}`, 11, true);
  text(M + W, y, `Tareekh / Date: ${when}`, 10, false, '0.25 0.25 0.25', 'right');
  y -= 10; line(M, y, M + W, y, '0.08 0.42 0.22'.split(' ')[0]); y -= 20;

  // Summary table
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
  text(M, y, 'Hisaab / Summary', 13, true, '0.08 0.42 0.22'); y -= 8;
  rect(M, y - 18, W, 18, '0.9 0.95 0.91');
  text(M + 10, y - 13, 'Vivaran / Detail', 10, true);
  text(M + W - 10, y - 13, 'Matra / Rakam', 10, true, '0.1 0.1 0.1', 'right');
  y -= 18;
  rows.forEach(([label, value], i) => {
    const last = i === rows.length - 1;
    if (last) rect(M, y - 24, W, 24, '0.82 0.93 0.84');
    else if (i % 2) rect(M, y - 20, W, 20, '0.97 0.98 0.97');
    const h = last ? 24 : 20;
    text(M + 10, y - (last ? 16 : 14), label, last ? 11 : 10, last);
    text(M + W - 10, y - (last ? 16 : 14), value, last ? 12 : 10, last, last ? '0.05 0.35 0.18' : '0.1 0.1 0.1', 'right');
    y -= h; line(M, y, M + W, y);
  });
  y -= 16;
  text(M, y, 'Note: Shudh aamdani = kul aamdani - kharcha - transport - katauti.', 9, false, '0.35 0.35 0.35'); y -= 12;
  text(M, y, 'Koi kharcha app me likha na ho to ye sirf anuman hai.', 9, false, '0.35 0.35 0.35'); y -= 24;

  // Chhoti tables: katai / bikri / kharcha. Ek page rahe isliye har table
  // me pehle 4 record; zyada hon to neeche "+N aur record app me" likha aata hai.
  const mini = (title, heads, widths, data, fmt) => {
    text(M, y, title, 12, true, '0.08 0.42 0.22'); y -= 8;
    rect(M, y - 17, W, 17, '0.9 0.95 0.91');
    let x = M;
    heads.forEach((h, i) => { text(x + 8, y - 12, h, 9, true); x += widths[i]; });
    y -= 17;
    if (!data.length) { text(M + 8, y - 13, 'Koi record nahi hai / No records yet', 9, false, '0.4 0.4 0.4'); y -= 18; line(M, y, M + W, y); y -= 18; return; }
    data.slice(0, 4).forEach((item, r) => {
      if (r % 2) rect(M, y - 17, W, 17, '0.97 0.98 0.97');
      let xx = M;
      fmt(item).forEach((cell, i) => {
        const right = i === fmt(item).length - 1 && heads.length > 2;
        text(right ? xx + widths[i] - 8 : xx + 8, y - 12, cut(cell, Math.floor(widths[i] / 5.2)), 9, false, '0.1 0.1 0.1', right ? 'right' : 'left');
        xx += widths[i];
      });
      y -= 17; line(M, y, M + W, y);
    });
    if (data.length > 4) { text(M + 8, y - 12, `+ ${data.length - 4} aur record app me dekhein / more records in the app`, 8.5, false, '0.4 0.4 0.4'); y -= 16; }
    y -= 16;
  };
  mini('Katai / Harvests', ['Tareekh / Date', 'Fasal / Crop', 'Matra / Quantity', 'Guna / Grade'], [120, 180, 120, W - 420], harvests,
    (h) => [h.date, h.cropName, `${num(h.quantity)} ${clean(h.unit)}`, h.grade || '-']);
  mini('Bikri / Sales', ['Tareekh / Date', 'Kharidne wala / Buyer', 'Matra / Qty', 'Kul rakam / Gross'], [110, 190, 100, W - 400], sales,
    (s) => [s.date, s.buyer, `${num(s.quantity)} ${clean(s.unit)}`, inr(s.gross)]);
  mini('Kharcha / Expenses', ['Tareekh / Date', 'Prakar / Category', 'Rakam / Amount'], [140, 240, W - 380], expenses,
    (e) => [e.date, e.category, inr(e.amount)]);

  // Footer
  line(M, M + 22, M + W, M + 22);
  text(M, M + 10, 'AgroSetu AI - Ye hisaab app me likhe record par hai.', 8.5, false, '0.4 0.4 0.4');
  text(M + W, M + 10, 'Ek page A4 report', 8.5, false, '0.4 0.4 0.4', 'right');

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
