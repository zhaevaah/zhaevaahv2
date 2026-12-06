/**
 * Generates an official A4 Tax Invoice PDF (PDF 1.4 binary Buffer) with zero external native/font dependencies.
 */

const sanitizePdfText = (input: unknown): string => {
  return String(input ?? "")
    .replace(/₹/g, "Rs. ")
    .replace(/[•·]/g, "-")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const escapePdfLiteral = (text: string): string =>
  sanitizePdfText(text)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

const formatMoneyINR = (val: number): string => {
  const num = Math.round(Number(val || 0) * 100) / 100;
  return `Rs. ${num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const wrapText = (text: string, maxChars: number): string[] => {
  const clean = sanitizePdfText(text);
  if (!clean) return [""];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
};

function numberToWordsINR(amount: number): string {
  const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = [
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seven" + "ty", "Eighty", "Ninety"];

  let n = Math.round(Math.max(0, amount));
  if (n === 0) return "Zero Rupees Only";

  const twoDigits = (x: number) =>
    x < 10 ? units[x] : x < 20 ? teens[x - 10] : `${tens[Math.floor(x / 10)]} ${units[x % 10]}`.trim();

  const threeDigits = (x: number) => {
    const h = Math.floor(x / 100);
    const r = x % 100;
    return `${h > 0 ? `${units[h]} Hundred ` : ""}${r > 0 ? twoDigits(r) : ""}`.trim();
  };

  const crores = Math.floor(n / 10000000);
  n %= 10000000;
  const lakhs = Math.floor(n / 100000);
  n %= 100000;
  const thousands = Math.floor(n / 1000);
  n %= 1000;

  let out = "";
  if (crores > 0) out += `${twoDigits(crores)} Crore `;
  if (lakhs > 0) out += `${twoDigits(lakhs)} Lakh `;
  if (thousands > 0) out += `${twoDigits(thousands)} Thousand `;
  if (n > 0) out += `${threeDigits(n)} `;
  return `${out.trim()} Rupees Only`;
}

class PdfCanvas {
  private ops: string[] = [];

  rectFill(x: number, yBottom: number, w: number, h: number, r: number, g: number, b: number) {
    this.ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`);
    this.ops.push(`${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  }

  rectStroke(
    x: number,
    yBottom: number,
    w: number,
    h: number,
    r: number,
    g: number,
    b: number,
    lineWidth = 0.75
  ) {
    this.ops.push(`${lineWidth.toFixed(2)} w ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG`);
    this.ops.push(`${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
  }

  line(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    r: number,
    g: number,
    b: number,
    lineWidth = 0.75
  ) {
    this.ops.push(`${lineWidth.toFixed(2)} w ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG`);
    this.ops.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  }

  text(
    str: string,
    x: number,
    y: number,
    options: {
      size?: number;
      bold?: boolean;
      color?: [number, number, number];
      align?: "left" | "right";
    } = {}
  ) {
    const size = options.size ?? 9.5;
    const fontRef = options.bold ? "/F2" : "/F1";
    const [r, g, b] = options.color ?? [0.11, 0.07, 0.03];
    const clean = sanitizePdfText(str);
    let drawX = x;

    if (options.align === "right") {
      // Average Helvetica glyph width ~0.52 * fontSize
      const estWidth = clean.length * size * 0.51;
      drawX = x - estWidth;
    }

    this.ops.push("BT");
    this.ops.push(`${fontRef} ${size.toFixed(1)} Tf`);
    this.ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`);
    this.ops.push(`1 0 0 1 ${drawX.toFixed(2)} ${y.toFixed(2)} Tm`);
    this.ops.push(`(${escapePdfLiteral(clean)}) Tj`);
    this.ops.push("ET");
  }

  toStreamString(): string {
    return this.ops.join("\n");
  }
}

export function generateOrderInvoicePdfBuffer(order: any): Buffer {
  const PAGE_W = 595;
  const PAGE_H = 842;
  const M_LEFT = 36;
  const M_RIGHT = 559;
  const CONTENT_W = M_RIGHT - M_LEFT;

  const pageStreams: string[] = [];
  let c = new PdfCanvas();

  const orderNum = String(order?.orderNumber || order?.id || "ZH-ORDER");
  const invoiceNo = `INV-${orderNum}`;
  const orderDate = order?.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : new Date().toLocaleDateString("en-IN");

  const addr = (order?.shippingAddress || {}) as Record<string, any>;
  const customerName = order?.customerName || addr?.name || addr?.fullName || "Valued Patron";
  const customerPhone = order?.customerPhone || addr?.phone || "N/A";
  const customerEmail = order?.customerEmail || "support@zhaevaah.com";
  const fullAddress = [
    addr.street || addr.address || addr.line1,
    addr.landmark || addr.locality || addr.line2,
    addr.city,
    addr.state,
    addr.pincode || addr.zip || addr.postalCode,
    addr.country || "India",
  ]
    .filter(Boolean)
    .join(", ");

  const rawItems: any[] = Array.isArray(order?.items) ? order.items : [];
  const totalAmount = Math.max(0, Number(order?.totalAmount || 0));
  const discount = Math.max(0, Number(order?.discount || 0));
  const shippingFee = Math.max(0, Number(order?.shippingFee || 0));

  // Derive 3% GST split on Indian fine jewellery (1.5% CGST + 1.5% SGST)
  const taxableValue = Math.round((totalAmount / 1.03) * 100) / 100;
  const totalGst = Math.round((totalAmount - taxableValue) * 100) / 100;
  const halfGst = Math.round((totalGst / 2) * 100) / 100;

  const drawHeader = () => {
    // Top espresso header band
    c.rectFill(0, PAGE_H - 94, PAGE_W, 94, 0.11, 0.07, 0.03);
    // Gold accent rule
    c.rectFill(0, PAGE_H - 97, PAGE_W, 3, 0.722, 0.576, 0.247);

    c.text("ZHAEVAAH", M_LEFT, PAGE_H - 38, {
      size: 20,
      bold: true,
      color: [1, 1, 1],
    });
    c.text("FINE JEWELLERY & BIS HALLMARKED GOLD ATELIER", M_LEFT, PAGE_H - 53, {
      size: 7.5,
      bold: true,
      color: [0.85, 0.72, 0.42],
    });
    c.text("ZHAEVAAH LUXURY ATELIER PVT. LTD. | BKC, Mumbai 400051", M_LEFT, PAGE_H - 68, {
      size: 7.5,
      color: [0.82, 0.79, 0.74],
    });
    c.text("GSTIN: 27AAACZ1234F1Z8 | BIS Reg: BIS-HM-750-98421", M_LEFT, PAGE_H - 80, {
      size: 7.5,
      color: [0.82, 0.79, 0.74],
    });

    c.text("TAX INVOICE", M_RIGHT, PAGE_H - 36, {
      size: 14,
      bold: true,
      color: [0.85, 0.72, 0.42],
      align: "right",
    });
    c.text(invoiceNo, M_RIGHT, PAGE_H - 52, {
      size: 10,
      bold: true,
      color: [1, 1, 1],
      align: "right",
    });
    c.text(`Date: ${orderDate}`, M_RIGHT, PAGE_H - 66, {
      size: 8,
      color: [0.85, 0.82, 0.78],
      align: "right",
    });
    c.text(`Order #${orderNum}`, M_RIGHT, PAGE_H - 79, {
      size: 8,
      color: [0.85, 0.82, 0.78],
      align: "right",
    });
  };

  drawHeader();

  // Customer & Shipping Meta Boxes
  let y = PAGE_H - 118;
  const boxH = 82;
  c.rectFill(M_LEFT, y - boxH, 255, boxH, 0.98, 0.976, 0.968);
  c.rectStroke(M_LEFT, y - boxH, 255, boxH, 0.91, 0.88, 0.83, 0.75);

  c.rectFill(M_LEFT + 267, y - boxH, CONTENT_W - 267, boxH, 0.98, 0.976, 0.968);
  c.rectStroke(M_LEFT + 267, y - boxH, CONTENT_W - 267, boxH, 0.91, 0.88, 0.83, 0.75);

  c.text("BILLED & SHIPPED TO", M_LEFT + 10, y - 16, {
    size: 7.5,
    bold: true,
    color: [0.722, 0.576, 0.247],
  });
  c.text(customerName, M_LEFT + 10, y - 30, { size: 9.5, bold: true });
  c.text(`Phone: ${customerPhone} | ${customerEmail}`, M_LEFT + 10, y - 42, {
    size: 7.5,
    color: [0.43, 0.4, 0.37],
  });
  const addrLines = wrapText(fullAddress || "Registered Delivery Address", 46).slice(0, 2);
  addrLines.forEach((lineStr, idx) => {
    c.text(lineStr, M_LEFT + 10, y - 55 - idx * 11, {
      size: 8,
      color: [0.25, 0.22, 0.2],
    });
  });

  const rightBoxX = M_LEFT + 277;
  c.text("PAYMENT & DISPATCH DETAILS", rightBoxX, y - 16, {
    size: 7.5,
    bold: true,
    color: [0.722, 0.576, 0.247],
  });
  c.text(
    `Payment: ${order?.paymentMethod || "ONLINE"} (${order?.paymentStatus || "PAID"})`,
    rightBoxX,
    y - 30,
    { size: 8.5, bold: true }
  );
  c.text(`Order Status: ${order?.shiprocketStatus || order?.orderStatus || "CONFIRMED"}`, rightBoxX, y - 43, {
    size: 8,
    color: [0.25, 0.22, 0.2],
  });
  c.text(
    `Courier: ${order?.shiprocketCourier || order?.carrier || "Shiprocket"}`,
    rightBoxX,
    y - 56,
    { size: 8, color: [0.25, 0.22, 0.2] }
  );
  c.text(
    `AWB / Tracking: ${order?.shiprocketAwb || order?.trackingNumber || "Pending Dispatch"}`,
    rightBoxX,
    y - 69,
    { size: 8, color: [0.43, 0.4, 0.37] }
  );

  // Table Header
  y -= boxH + 18;
  const drawTableHeader = (topY: number) => {
    c.rectFill(M_LEFT, topY - 22, CONTENT_W, 22, 0.11, 0.07, 0.03);
    c.text("#", M_LEFT + 8, topY - 14, { size: 8, bold: true, color: [1, 1, 1] });
    c.text("DESCRIPTION & JEWELLERY SPECS", M_LEFT + 28, topY - 14, {
      size: 8,
      bold: true,
      color: [1, 1, 1],
    });
    c.text("HSN", M_LEFT + 318, topY - 14, { size: 8, bold: true, color: [1, 1, 1] });
    c.text("QTY", M_LEFT + 365, topY - 14, { size: 8, bold: true, color: [1, 1, 1] });
    c.text("RATE", M_LEFT + 448, topY - 14, {
      size: 8,
      bold: true,
      color: [1, 1, 1],
      align: "right",
    });
    c.text("AMOUNT", M_RIGHT - 10, topY - 14, {
      size: 8,
      bold: true,
      color: [1, 1, 1],
      align: "right",
    });
  };

  drawTableHeader(y);
  y -= 22;

  const itemsToRender = rawItems.length
    ? rawItems
    : [{ title: `Zhaevaah Fine Jewellery Order #${orderNum}`, quantity: 1, price: totalAmount }];

  itemsToRender.forEach((item, idx) => {
    const title = item?.title || item?.name || `Jewellery Piece #${idx + 1}`;
    const specs = [
      item?.specs,
      item?.selectedPurity,
      item?.selectedSize ? `Size ${item.selectedSize}` : "",
      item?.selectedColor,
    ]
      .filter(Boolean)
      .join(" - ");
    const qty = Math.max(1, Number(item?.quantity || item?.qty || 1));
    const unitPrice = Number(item?.price || Math.round(totalAmount / qty));
    const lineAmount = unitPrice * qty;

    const titleLines = wrapText(title, 46).slice(0, 2);
    const rowH = specs ? 26 + titleLines.length * 10 : 18 + titleLines.length * 10;

    if (y - rowH < 185) {
      pageStreams.push(c.toStreamString());
      c = new PdfCanvas();
      drawHeader();
      y = PAGE_H - 120;
      drawTableHeader(y);
      y -= 22;
    }

    if (idx % 2 === 1) {
      c.rectFill(M_LEFT, y - rowH, CONTENT_W, rowH, 0.985, 0.982, 0.976);
    }
    c.line(M_LEFT, y - rowH, M_RIGHT, y - rowH, 0.91, 0.88, 0.83, 0.6);

    c.text(String(idx + 1), M_LEFT + 8, y - 14, { size: 8.5, color: [0.43, 0.4, 0.37] });
    titleLines.forEach((tl, tIdx) => {
      c.text(tl, M_LEFT + 28, y - 14 - tIdx * 11, { size: 8.5, bold: true });
    });
    if (specs) {
      c.text(wrapText(specs, 52)[0], M_LEFT + 28, y - 14 - titleLines.length * 11, {
        size: 7.5,
        color: [0.45, 0.41, 0.37],
      });
    }

    c.text("7113", M_LEFT + 318, y - 14, { size: 8, color: [0.35, 0.32, 0.3] });
    c.text(String(qty), M_LEFT + 370, y - 14, { size: 8.5 });
    c.text(formatMoneyINR(unitPrice), M_LEFT + 448, y - 14, {
      size: 8.5,
      align: "right",
    });
    c.text(formatMoneyINR(lineAmount), M_RIGHT - 10, y - 14, {
      size: 8.5,
      bold: true,
      align: "right",
    });

    y -= rowH;
  });

  if (y < 210) {
    pageStreams.push(c.toStreamString());
    c = new PdfCanvas();
    drawHeader();
    y = PAGE_H - 130;
  }

  // Bottom Summary Section: Left (Words + Hallmarking terms), Right (GST & Grand Total)
  y -= 18;
  const summaryH = 112;
  c.rectFill(M_LEFT, y - summaryH, 285, summaryH, 0.98, 0.976, 0.968);
  c.rectStroke(M_LEFT, y - summaryH, 285, summaryH, 0.91, 0.88, 0.83, 0.75);

  c.text("AMOUNT IN WORDS", M_LEFT + 10, y - 15, {
    size: 7.5,
    bold: true,
    color: [0.722, 0.576, 0.247],
  });
  const wordLines = wrapText(numberToWordsINR(totalAmount), 46).slice(0, 2);
  wordLines.forEach((wl, idx) => {
    c.text(wl, M_LEFT + 10, y - 28 - idx * 11, { size: 8.5, bold: true });
  });

  c.text("HALLMARKING & ASSURANCE", M_LEFT + 10, y - 58, {
    size: 7.5,
    bold: true,
    color: [0.43, 0.4, 0.37],
  });
  c.text("1. 100% BIS Hallmarked purity with certified diamond authenticity.", M_LEFT + 10, y - 71, {
    size: 7.2,
    color: [0.43, 0.4, 0.37],
  });
  c.text("2. Insured transit coverage until verified doorstep handover.", M_LEFT + 10, y - 82, {
    size: 7.2,
    color: [0.43, 0.4, 0.37],
  });
  if (order?.giftPackaging) {
    c.text("3. Complimentary Gift Wrap & Custom Message included.", M_LEFT + 10, y - 93, {
      size: 7.2,
      color: [0.18, 0.49, 0.2],
    });
  }

  // Right Totals Box
  const totX = M_LEFT + 297;
  const totW = CONTENT_W - 297;
  c.rectFill(totX, y - summaryH, totW, summaryH, 0.98, 0.976, 0.968);
  c.rectStroke(totX, y - summaryH, totW, summaryH, 0.91, 0.88, 0.83, 0.75);

  let ty = y - 17;
  const drawTotalRow = (label: string, val: string, bold = false, color?: [number, number, number]) => {
    c.text(label, totX + 10, ty, { size: 8, bold, color: color || [0.43, 0.4, 0.37] });
    c.text(val, M_RIGHT - 10, ty, { size: 8.5, bold, color: color || [0.11, 0.07, 0.03], align: "right" });
    ty -= 14;
  };

  drawTotalRow("Taxable Value (Ex-GST)", formatMoneyINR(taxableValue));
  drawTotalRow("CGST (1.5%)", formatMoneyINR(halfGst));
  drawTotalRow("SGST (1.5%)", formatMoneyINR(halfGst));
  if (discount > 0) {
    drawTotalRow("Discount Applied", `- ${formatMoneyINR(discount)}`, false, [0.18, 0.49, 0.2]);
  }
  drawTotalRow("Shipping (Insured)", shippingFee > 0 ? formatMoneyINR(shippingFee) : "FREE");

  c.line(totX + 8, ty + 6, M_RIGHT - 8, ty + 6, 0.722, 0.576, 0.247, 1);
  ty -= 6;
  c.text("GRAND TOTAL", totX + 10, ty, { size: 9.5, bold: true });
  c.text(formatMoneyINR(totalAmount), M_RIGHT - 10, ty, {
    size: 11,
    bold: true,
    color: [0.722, 0.576, 0.247],
    align: "right",
  });

  // Footer Signatory
  const footerY = Math.min(y - summaryH - 26, 92);
  c.line(M_LEFT, footerY + 14, M_RIGHT, footerY + 14, 0.91, 0.88, 0.83, 0.6);
  c.text("Computer-generated authenticated tax invoice | support@zhaevaah.com", M_LEFT, footerY - 2, {
    size: 7.5,
    color: [0.46, 0.44, 0.41],
  });
  c.text("For ZHAEVAAH LUXURY ATELIER PVT. LTD. - Authorized Signatory", M_RIGHT, footerY - 2, {
    size: 7.5,
    bold: true,
    color: [0.11, 0.07, 0.03],
    align: "right",
  });

  pageStreams.push(c.toStreamString());

  // Assemble valid PDF 1.4 object table
  const objects: string[] = [];
  // Obj 1: Catalog
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // Reserve Obj 2 for Pages
  const pageObjNums: number[] = [];
  let nextObj = 5; // 3 = F1 Helvetica, 4 = F2 Helvetica-Bold

  const contentObjs: Array<{ pageObjNum: number; streamObjNum: number; streamBody: string }> = [];
  for (const stream of pageStreams) {
    const pageObjNum = nextObj++;
    const streamObjNum = nextObj++;
    pageObjNums.push(pageObjNum);
    contentObjs.push({ pageObjNum, streamObjNum, streamBody: stream });
  }

  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${
      pageObjNums.length
    } >>\nendobj\n`
  );
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

  for (const item of contentObjs) {
    objects.push(
      `${item.pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${item.streamObjNum} 0 R >>\nendobj\n`
    );
    const streamLen = Buffer.byteLength(item.streamBody, "latin1");
    objects.push(
      `${item.streamObjNum} 0 obj\n<< /Length ${streamLen} >>\nstream\n${item.streamBody}\nendstream\nendobj\n`
    );
  }

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const objStr of objects) {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += objStr;
  }

  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "latin1");
}
