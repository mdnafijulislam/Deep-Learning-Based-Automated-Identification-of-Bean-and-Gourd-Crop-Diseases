// The report as a PDF file, made on the phone. The browser draws the pages (so Bangla letters join as they should) and each
// page goes into the PDF as one picture.
const W = 1654, H = 2339, M = 130;       // A4 at 200 dots per inch
const font = (weight, size) => `${weight} ${size}px "Anek Bangla", "Noto Sans Bengali", system-ui, sans-serif`;

/** c: class, t: texts, sure: percent, photo and map: canvases of the result page. Returns the PDF file and its pages as canvases. */
export async function makeReport({ c, t, lang, sure, photo, map, sources, when = new Date(), side = 420 }) {
  await Promise.all([400, 650, 700].map((w) => document.fonts.load(font(w, 30), "অ আ A")));
  const pages = [];
  let g, y;
  const page = () => {
    const k = document.createElement("canvas"); k.width = W; k.height = H; pages.push(k);
    g = k.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.textBaseline = "alphabetic"; y = M;
  };
  const room = (h) => { if (y + h > H - 120) page(); };
  /** Text with line breaks between words. */
  const write = (text, { size = 34, weight = 400, color = "#0e211a", x = M, width = W - M - x, lead = 1.45, bullet = false } = {}) => {
    g.font = font(weight, size);
    const lines = [""];
    for (const word of text.split(/\s+/)) {
      const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
      if (g.measureText(longer).width > width && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = longer;
    }
    lines.forEach((line, i) => {
      room(size * lead); g.font = font(weight, size); g.fillStyle = color;
      if (bullet && i === 0) { g.beginPath(); g.arc(x - 26, y + size * 0.72, 6, 0, 7); g.fill(); }
      g.fillText(line, x, y + size); y += size * lead;
    });
  };
  const part = (title, items) => {
    if (!items) return;
    y += 20; room(150);
    write(title, { size: 42, weight: 650, color: "#0a5c43" }); y += 4;
    for (const x of items) { write(x, { x: M + 44, bullet: true }); y += 6; }
  };

  page();
  g.fillStyle = "#06382b"; g.fillRect(0, 0, W, 170);
  g.fillStyle = "#fff"; g.font = font(700, 58); g.fillText("AgroVision", M, 108);
  g.font = font(400, 34); g.textAlign = "right";
  g.fillText(when.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", { dateStyle: "long", timeStyle: "short" }), W - M, 104); g.textAlign = "left";
  y = 210;
  const box = y, back = c.healthy ? "#e6f0e9" : "#f8ebe7", mark = c.healthy ? "#0a5c43" : "#8f2c1b";
  g.fillStyle = back; g.beginPath(); g[g.roundRect ? "roundRect" : "rect"](M, y, W - 2 * M, 275, 24); g.fill();
  y += 24; write(c.healthy ? t.fine : t.sick, { x: M + 40, size: 36, weight: 650, color: mark, lead: 1.3 });
  write(c.name[lang], { x: M + 40, size: 62, weight: 700, lead: 1.25 });
  write(`${t.crop[c.crop]}, ${t.part[c.part]}`, { x: M + 40, color: "#4b5e55", lead: 1.3 });
  write(`${t.sure(sure)}${lang === "bn" ? "।" : "."} ${c.healthy ? t.sureNoteFine : t.sureNote}`, { x: M + 40, width: W - 2 * M - 80, size: 32, weight: 650, color: mark, lead: 1.3 });
  y = box + 275 + 34;
  g.imageSmoothingQuality = "high";
  g.drawImage(photo, M, y, side, side); g.drawImage(photo, M + side + 50, y, side, side); g.drawImage(map, M + side + 50, y, side, side);
  y += side + 12;
  const under = y;
  write(t.pdfPhoto, { size: 30, color: "#4b5e55", width: side }); y = under;
  write(t.pdfMap, { size: 30, color: "#4b5e55", x: M + side + 50 }); y += 10;

  if (c.healthy) part(t.looks, [c.look[lang]]); else part(t.signs, c.signs[lang]);
  part(t.now, c.now?.[lang]);
  part(c.healthy ? t.todo : t.next, c.next?.[lang]);
  y += 22;
  if (c.note) write(c.note[lang], { size: 30, color: "#4b5e55" });
  if (sources.length) write(`${t.sources} ${sources.join(", ")}`, { size: 30, color: "#4b5e55" });
  y += 10; write(t.confirm, { size: 30, color: "#4b5e55" });

  if (pages.length > 1 && side > 280) return makeReport({ c, t, lang, sure, photo, map, sources, when, side: 280 });    // smaller photos, one page

  const jpgs = [];
  for (const [i, k] of pages.entries()) {
    const f = k.getContext("2d"); f.fillStyle = "#4b5e55"; f.font = font(400, 28);
    f.fillText(`${location.host}${location.pathname}`, M, H - 62, W - 2 * M - 160);
    f.textAlign = "right"; f.fillText(`${i + 1} / ${pages.length}`.replace(/\d/g, (d) => (lang === "bn" ? "০১২৩৪৫৬৭৮৯"[d] : d)), W - M, H - 62);
    jpgs.push(new Uint8Array(await (await new Promise((ok) => k.toBlob(ok, "image/jpeg", 0.9))).arrayBuffer()));
  }
  const day = `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, "0")}-${String(when.getDate()).padStart(2, "0")}`;
  const file = new File([pdf(jpgs)], `AgroVision_${c.name.en.replace(/[^A-Za-z]+/g, "_")}_${day}.pdf`, { type: "application/pdf" });
  return { file, pages };
}

/** A PDF with one full-page JPEG on every page. */
function pdf(jpgs) {
  const enc = new TextEncoder(), parts = [], at = [];
  let size = 0;
  const put = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); size += b.length; };
  const object = (n, head, data) => { at[n] = size; put(`${n} 0 obj\n${head}\n`); if (data) { put("stream\n"); put(data); put("\nendstream\n"); } put("endobj\n"); };
  put("%PDF-1.4\n"); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${jpgs.length} /Kids [${jpgs.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  jpgs.forEach((jpg, i) => {
    const n = 3 + i * 3, draw = enc.encode("q 595.28 0 0 841.89 0 0 cm /P Do Q");
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /P ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
    object(n + 1, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
    object(n + 2, `<< /Length ${draw.length} >>`, draw);
  });
  const xref = size;
  put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}`);
  put(`trailer\n<< /Size ${at.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
