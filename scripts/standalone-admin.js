/* Local admin for the standalone HTML file.
   Everything is saved in this browser (localStorage): stock, invoices, returns, users and enquiries. */
  function recalcP(p) {
    p.stock = Math.max(0, Math.floor(Number(p.stock) || 0));
    p.status = p.stock <= 0 ? "out" : p.stock <= 3 ? "low" : "in";
    p.statusLabel = p.stock <= 0 ? "Out of stock" : p.stock <= 3 ? "Low stock" : "In stock";
  }
  function catIdxOf(slug) { for (var i = 0; i < CATS.length; i++) if (CATS[i].slug === slug) return i; return 0; }
  function refreshStats() {
    var bm = {};
    PRODUCTS.forEach(function (p) {
      p.brands.forEach(function (b) {
        var s = bm[b] || (bm[b] = { name: b, products: 0, inStock: 0, totalUnits: 0 });
        s.products += 1; if (p.status !== "out") s.inStock += 1; if (p.stock > 0) s.totalUnits += p.stock;
      });
    });
    var bl = Object.keys(bm).map(function (k) { return bm[k]; }).sort(function (a, b) { return b.products - a.products || a.name.localeCompare(b.name); });
    BRAND_STATS.length = 0; bl.forEach(function (x) { BRAND_STATS.push(x); });
    Object.keys(CAT_COUNTS).forEach(function (k) { delete CAT_COUNTS[k]; });
    PRODUCTS.forEach(function (p) { CAT_COUNTS[p.cat] = (CAT_COUNTS[p.cat] || 0) + 1; });
  }
  function findProduct(sku) {
    var k = String(sku || "").trim().toLowerCase(); if (!k) return null;
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].sku.toLowerCase() === k) return PRODUCTS[i];
    return null;
  }
  function nextProductId() { var m = 100000; PRODUCTS.forEach(function (p) { if (p.id > m) m = p.id; }); return m + 1; }
  function catSlugFromText(text) {
    var t = String(text || "").trim().toLowerCase(); if (!t) return "";
    for (var i = 0; i < CATS.length; i++) if (CATS[i].slug === t || CATS[i].name.toLowerCase() === t) return CATS[i].slug;
    return "";
  }
  function makeLocalProduct(o) {
    var cat = catBySlug(o.cat || "accessories");
    var brandStr = String(o.brands || o.brand || "Others").trim() || "Others";
    var brandList = brandStr.split(",").map(function (b) { return b.trim(); }).filter(Boolean);
    var p = {
      id: o.id || nextProductId(), sku: o.sku, name: o.name, brand: brandList[0] || "Others", brands: brandList,
      cat: cat.slug, catName: cat.name, catIdx: catIdxOf(cat.slug),
      description: (DESC[cat.slug] || DESC.accessories)(o.name, brandList[0] || "Others"),
      stock: o.stock || 0, cost: Number(o.cost) || 0, selling: Number(o.selling) || 0,
      _base: 0, _origName: o.name, _origCat: cat.slug, _extra: true
    };
    recalcP(p); return p;
  }
  PRODUCTS.forEach(function (p) {
    p._origName = p.name; p._origCat = p.cat;
    p.cost = Number(p.cost) || 0; p.selling = Number(p.selling) || 0; recalcP(p);
    p._base = p.stock;
  });
  (function applySavedInventory() {
    var ov = LS.get("inv_overrides", {});
    PRODUCTS.forEach(function (p) {
      var o = ov[p.sku.toLowerCase()]; if (!o) return;
      if (typeof o.stock === "number") p.stock = o.stock;
      if (o.name) p.name = o.name;
      if (typeof o.cost === "number") p.cost = o.cost;
      if (typeof o.selling === "number") p.selling = o.selling;
      if (o.cat) {
        var cs = catSlugFromText(o.cat);
        if (cs) { var c = catBySlug(cs); p.cat = c.slug; p.catName = c.name; p.catIdx = catIdxOf(c.slug); p.description = (DESC[c.slug] || DESC.accessories)(p.name, p.brand); }
      }
      recalcP(p);
    });
    LS.get("inv_extra", []).forEach(function (e) {
      if (findProduct(e.sku)) return;
      var np = makeLocalProduct(e); if (e.id) np.id = e.id;
      PRODUCTS.push(np);
    });
    refreshStats();
  })();
  function saveInv() {
    var ov = {}, ex = [];
    PRODUCTS.forEach(function (p) {
      if (p._extra) {
        ex.push({ id: p.id, sku: p.sku, name: p.name, brands: p.brands.join(", "), cat: p.cat, stock: p.stock, cost: p.cost || 0, selling: p.selling || 0 });
        return;
      }
      if (p.stock !== p._base || p.cost || p.selling || p.name !== p._origName || p.cat !== p._origCat) {
        ov[p.sku.toLowerCase()] = { stock: p.stock, cost: p.cost || 0, selling: p.selling || 0, name: p.name, cat: p.cat };
      }
    });
    LS.set("inv_overrides", ov); LS.set("inv_extra", ex); refreshStats();
  }
  function getInvoices() { return LS.get("invoices", []); }
  function getReturnsList() { return LS.get("returns", []); }
  function findInvoiceByNo(no) {
    var k = String(no || "").trim().toUpperCase(); if (!k) return null;
    var l = getInvoices(); for (var i = 0; i < l.length; i++) if (String(l[i].no).toUpperCase() === k) return l[i];
    return null;
  }
  function findInvoiceById(id) {
    var l = getInvoices(); for (var i = 0; i < l.length; i++) if (String(l[i].id) === String(id)) return l[i];
    return null;
  }
  var invoiceDraft = LS.get("invoice_draft", null);
  if (!invoiceDraft || !invoiceDraft.items) invoiceDraft = { customer: "", phone: "", items: [] };
  function saveDraft() { LS.set("invoice_draft", invoiceDraft); }
  function money(n) { return "AED " + Number(n || 0).toFixed(2); }
  function todayStr() { return new Date().toLocaleDateString("en-AE", { day: "2-digit", month: "short", year: "numeric" }); }

  /* ---------- PDF builder (plain text invoice) ---------- */
  function pdfEsc(s) { return String(s == null ? "" : s).replace(/[^\x20-\x7E]/g, "").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)"); }
  function buildInvoicePdf(inv) {
    var pages = [], cur = [], y = 800;
    function newPage() { if (cur.length) pages.push(cur); cur = []; y = 800; }
    function put(text, size, bold, gap) {
      size = size || 10; var lh = size + 5;
      if (y - lh < 50) newPage();
      cur.push("BT /" + (bold ? "F2" : "F1") + " " + size + " Tf 50 " + y + " Td (" + pdfEsc(text) + ") Tj ET");
      y -= lh + (gap || 0);
    }
    put("BRIGHT LIGHT ELECTRONICS", 18, true, 2);
    put(SHOP.slogan, 9, false);
    put(SHOP.address, 9, false);
    put("Phone: " + SHOP.phone + "  |  Business Partner: " + SHOP.partner, 9, false, 12);
    put("TAX INVOICE", 14, true, 6);
    put("Invoice No: " + inv.no, 11, true);
    put("Date: " + inv.date, 10, false);
    put("Customer: " + (inv.customer || "Walk-in customer"), 10, false);
    if (inv.phone) put("Phone: " + inv.phone, 10, false);
    put("", 6, false);
    put("Items", 11, true, 2);
    (inv.items || []).forEach(function (it, i) {
      put((i + 1) + ".  " + it.sku + "  " + it.name, 10, false);
      put("      Qty " + it.qty + " x " + money(it.price) + " = " + money(it.qty * it.price), 10, false, 3);
    });
    put("", 6, false);
    put("TOTAL: " + money(inv.total), 13, true, 8);
    put("Thank you for shopping at Bright Light Electronics.", 9, false);
    newPage();
    var objs = [];
    objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
    var refs = pages.map(function (_, i) { return (5 + i * 2) + " 0 R"; }).join(" ");
    objs[2] = "<< /Type /Pages /Kids [" + refs + "] /Count " + pages.length + " >>";
    objs[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
    objs[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>";
    pages.forEach(function (lines, i) {
      var pageObj = 5 + i * 2, contentObj = 6 + i * 2;
      var stream = lines.join("\n");
      objs[pageObj] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + contentObj + " 0 R >>";
      objs[contentObj] = "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream";
    });
    var pdf = "%PDF-1.4\n", offsets = [];
    for (var i = 1; i < objs.length; i++) { offsets[i] = pdf.length; pdf += i + " 0 obj\n" + objs[i] + "\nendobj\n"; }
    var xref = pdf.length;
    pdf += "xref\n0 " + objs.length + "\n0000000000 65535 f \n";
    for (var j = 1; j < objs.length; j++) pdf += String(offsets[j]).padStart(10, "0") + " 00000 n \n";
    pdf += "trailer\n<< /Size " + objs.length + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
    return new Blob([pdf], { type: "application/pdf" });
  }
  function downloadBlob(blob, filename) {
    var a = document.createElement("a"); var url = URL.createObjectURL(blob);
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 600);
  }

  /* ---------- Excel import / export (uses SheetJS, embedded in this file) ---------- */
  var STOCK_HEADERS = ["ID", "Name", "Brands", "Category", "Stock", "Cost", "Selling Price"];
  function exportStockExcel() {
    if (!window.XLSX) { toast("Excel library did not load."); return; }
    var aoa = [STOCK_HEADERS];
    PRODUCTS.forEach(function (p) { aoa.push([p.sku, p.name, p.brands.join(", "), p.catName, p.stock, p.cost || "", p.selling || ""]); });
    var ws = XLSX.utils.aoa_to_sheet(aoa);
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Stock");
    XLSX.writeFile(wb, "bright-light-stock.xlsx");
    toast("Stock Excel downloaded.");
  }
  function downloadStockTemplate() {
    if (!window.XLSX) { toast("Excel library did not load."); return; }
    var aoa = [STOCK_HEADERS, ["NEW-001", "Example product name", "Others", "Accessories", 5, 10, 15]];
    var ws = XLSX.utils.aoa_to_sheet(aoa);
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Stock");
    XLSX.writeFile(wb, "bright-light-stock-template.xlsx");
    toast("Template downloaded.");
  }
  function importStockFile(file, done) {
    if (!window.XLSX) { toast("Excel library did not load."); return; }
    var reader = new FileReader();
    reader.onload = function (ev) {
      try {
        var wb = XLSX.read(new Uint8Array(ev.target.result), { type: "array" });
        var ws = wb.Sheets[wb.SheetNames[0]];
        var rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" });
        var hIdx = -1;
        for (var i = 0; i < Math.min(rows.length, 10); i++) {
          var low = rows[i].map(function (c) { return String(c).trim().toLowerCase(); });
          if (low.some(function (c) { return c === "id" || c === "sku" || c === "code"; }) && low.some(function (c) { return c.indexOf("stock") === 0 || c === "qty" || c === "quantity"; })) { hIdx = i; break; }
        }
        if (hIdx === -1) { toast("Could not find the ID and Stock columns in this file."); if (done) done(); return; }
        var hdr = rows[hIdx].map(function (c) { return String(c).trim().toLowerCase(); });
        function col() {
          for (var a = 0; a < arguments.length; a++) { var k = arguments[a]; for (var j = 0; j < hdr.length; j++) if (hdr[j] === k) return j; }
          for (var a2 = 0; a2 < arguments.length; a2++) { var k2 = arguments[a2]; for (var j2 = 0; j2 < hdr.length; j2++) if (hdr[j2].indexOf(k2) === 0) return j2; }
          return -1;
        }
        var cSku = col("id", "sku", "code"), cName = col("name", "product", "description"), cBrand = col("brand"), cCat = col("category"), cStock = col("stock", "qty", "quantity"), cCost = col("cost"), cSell = col("selling", "price", "sell");
        var added = 0, updated = 0, skipped = 0;
        for (var r = hIdx + 1; r < rows.length; r++) {
          var row = rows[r]; if (!row) continue;
          var sku = String(cSku >= 0 ? row[cSku] : "").trim(); if (!sku) { skipped++; continue; }
          var qtyNum = cStock >= 0 ? Number(String(row[cStock]).replace(/[^0-9.\-]/g, "")) : 0; if (!isFinite(qtyNum)) qtyNum = 0;
          var nm = cName >= 0 ? String(row[cName]).trim() : "";
          var br = cBrand >= 0 ? String(row[cBrand]).trim() : "";
          var ct = cCat >= 0 ? String(row[cCat]).trim() : "";
          var costTxt = cCost >= 0 ? String(row[cCost]).trim() : "";
          var sellTxt = cSell >= 0 ? String(row[cSell]).trim() : "";
          var costNum = Number(costTxt.replace(/[^0-9.\-]/g, "")), sellNum = Number(sellTxt.replace(/[^0-9.\-]/g, ""));
          var existing = findProduct(sku);
          if (existing) {
            existing.stock += qtyNum;
            if (nm) existing.name = nm;
            if (br) { existing.brands = br.split(",").map(function (b) { return b.trim(); }).filter(Boolean); existing.brand = existing.brands[0] || "Others"; }
            if (ct) { var cs = catSlugFromText(ct); if (cs) { var c = catBySlug(cs); existing.cat = c.slug; existing.catName = c.name; existing.catIdx = catIdxOf(c.slug); } }
            if (costTxt !== "" && isFinite(costNum)) existing.cost = costNum;
            if (sellTxt !== "" && isFinite(sellNum)) existing.selling = sellNum;
            recalcP(existing); updated++;
          } else {
            var np = makeLocalProduct({ sku: sku, name: nm || sku, brands: br || "Others", cat: catSlugFromText(ct) || "accessories", stock: qtyNum, cost: isFinite(costNum) ? costNum : 0, selling: isFinite(sellNum) ? sellNum : 0 });
            PRODUCTS.push(np); added++;
          }
        }
        saveInv();
        toast("Excel import done. New lines: " + added + ". Existing lines updated: " + updated + ".");
        if (done) done(added, updated, skipped);
      } catch (err) {
        toast("Could not read this Excel file.");
        if (done) done();
      }
    };
    reader.readAsArrayBuffer(file);
  }

  /* ---------- Admin UI helpers ---------- */
  var ADMIN_TABS = [["#/admin", "Dashboard"], ["#/admin/stock", "Stock"], ["#/admin/products/new", "Add stock"], ["#/admin/invoices/new", "Create invoice"], ["#/admin/invoices", "Invoices"], ["#/admin/returns", "Returns"], ["#/admin/enquiries", "Enquiries"], ["#/admin/users", "Users"]];
  function adminTabs(active) {
    return '<div style="display:flex;gap:.5rem;overflow-x:auto;padding-bottom:.75rem;margin-bottom:1rem">' +
      ADMIN_TABS.map(function (t) { return '<a href="' + t[0] + '" class="btn ' + (t[0] === active ? "btn-primary" : "btn-outline") + ' btn-sm" style="flex:none">' + t[1] + '</a>'; }).join("") + '</div>';
  }
  function adminShell(active, title, sub, body) {
    return '<div class="page-hero"><div class="bg-grid" style="position:absolute;inset:0;opacity:.5"></div><div class="blob"></div><div class="container">' +
      '<span class="eyebrow light">' + ic("LayoutDashboard") + 'Admin panel · Local</span><h1 style="font-size:2rem">' + title + '</h1><p>' + sub + '</p></div></div>' +
      '<section class="container" style="padding-top:1.5rem;padding-bottom:3rem">' + adminTabs(active) + body + '</section>';
  }
  function thLabel(t) { return '<th style="padding:.75rem 1rem">' + t + '</th>'; }
  function tableWrap(head, rows, emptyMsg) {
    if (!rows.length) return '<div class="card mt-4" style="padding:1.5rem;text-align:center;color:var(--n500)">' + emptyMsg + '</div>';
    return '<div class="card mt-4" style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="text-align:left;color:var(--n400);font-size:11px;text-transform:uppercase;letter-spacing:.08em">' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  /* ---------- Admin views ---------- */
  function adminDashboardView() {
    var units = 0, out = 0, low = 0;
    PRODUCTS.forEach(function (p) { units += p.stock; if (p.status === "out") out++; if (p.status === "low") low++; });
    var inv = getInvoices(), ret = getReturnsList(), enq = LS.get("enquiries", []);
    var soldAmt = 0; inv.forEach(function (i) { soldAmt += Number(i.total) || 0; });
    var body = '<div class="stat-grid">' +
      [["Stock lines", fmt(PRODUCTS.length)], ["Units on shelf", fmt(units)], ["Out of stock", fmt(out)], ["Low stock", fmt(low)], ["Invoices", fmt(inv.length)], ["Sales (invoices)", money(soldAmt)], ["Returns", fmt(ret.length)], ["Enquiries", fmt(enq.length)]].map(function (s) {
        return '<div class="stat"><small>' + s[0] + '</small><b>' + s[1] + '</b></div>';
      }).join("") + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:.5rem;margin-top:1rem">' +
        '<a href="#/admin/products/new" class="btn btn-primary btn-sm">' + ic("PlusCircle") + 'Add stock</a>' +
        '<a href="#/admin/stock" class="btn btn-outline btn-sm">' + ic("Package") + 'Stock list</a>' +
        '<a href="#/admin/invoices/new" class="btn btn-outline btn-sm">' + ic("FileText") + 'Create invoice</a>' +
        '<a href="#/admin/returns" class="btn btn-outline btn-sm">' + ic("ArrowLeftRight") + 'Returns</a>' +
      '</div>' +
      '<div class="alert info" style="margin-top:1rem">This HTML file works offline. Stock, invoices, returns and users are saved in this browser. Prices are shown here for admin only.</div>' +
      '<h2 class="font-display" style="margin:2rem 0 0;font-size:1.4rem;font-weight:600">Low and out of stock</h2>' +
      tableWrap(thLabel("Code") + thLabel("Product") + thLabel("Brand") + thLabel("Stock"),
        PRODUCTS.filter(function (p) { return p.status !== "in"; }).sort(function (a, b) { return a.stock - b.stock; }).slice(0, 12).map(function (p) {
          return '<tr style="border-top:1px solid var(--n100)"><td style="padding:.625rem 1rem;font-family:ui-monospace,monospace;font-size:12px;color:var(--n600)">' + esc(p.sku) + '</td><td style="padding:.625rem 1rem;font-weight:600"><a href="#/product/' + p.id + '">' + esc(p.name) + '</a></td><td style="padding:.625rem 1rem;color:var(--n500)">' + esc(p.brand) + '</td><td style="padding:.625rem 1rem">' + badge(p.status, p.statusLabel) + '</td></tr>';
        }).join(""), "All products are in stock.") +
      '<h2 class="font-display" style="margin:2rem 0 0;font-size:1.4rem;font-weight:600">Recent invoices</h2>' +
      tableWrap(thLabel("Invoice") + thLabel("Date") + thLabel("Customer") + thLabel("Total") + thLabel(""),
        inv.slice().reverse().slice(0, 8).map(function (i) {
          return '<tr style="border-top:1px solid var(--n100)"><td style="padding:.625rem 1rem;font-weight:700">' + esc(i.no) + '</td><td style="padding:.625rem 1rem">' + esc(i.date) + '</td><td style="padding:.625rem 1rem">' + esc(i.customer || "Walk-in") + '</td><td style="padding:.625rem 1rem">' + money(i.total) + '</td><td style="padding:.625rem 1rem"><a href="#/admin/invoices/' + i.id + '" style="font-weight:700;color:var(--e600)">Open</a></td></tr>';
        }).join(""), "No invoices yet. Create your first invoice.");
    return adminShell("#/admin", "Shop overview.", "Dashboard, stock, invoices, returns and users work right here in this file.", body);
  }

  function adminStockView(route) {
    var q = String(route.params.get("q") || "").trim();
    var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    var list = PRODUCTS.filter(function (p) {
      if (!toks.length) return true;
      var h = (p.sku + " " + p.name + " " + p.brands.join(" ") + " " + p.catName).toLowerCase();
      return toks.every(function (t) { return h.indexOf(t) !== -1; });
    });
    var shown = list.slice(0, 100);
    var body = '<div class="card" style="padding:1rem">' +
      '<form data-action="admin-stock-search" style="display:flex;flex-wrap:wrap;gap:.5rem">' +
        '<input class="input" name="q" value="' + esc(q) + '" placeholder="Search by ID or product name" style="flex:1;min-width:12rem" />' +
        '<button class="btn btn-dark btn-sm" type="submit">' + ic("Search") + 'Search</button>' +
        (q ? '<a href="#/admin/stock" class="btn btn-outline btn-sm">Clear</a>' : '') +
      '</form>' +
      '<div style="display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.75rem;align-items:center">' +
        '<button type="button" class="btn btn-outline btn-sm" data-action="export-excel">' + ic("FileText") + 'Download stock Excel</button>' +
        '<button type="button" class="btn btn-outline btn-sm" data-action="template-excel">' + ic("FileText") + 'Download template</button>' +
        '<form data-action="import-excel" style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:center">' +
          '<input type="file" name="file" accept=".xlsx,.xls,.csv" required style="font-size:12px" />' +
          '<button class="btn btn-primary btn-sm" type="submit">' + ic("Package") + 'Upload Excel stock</button>' +
        '</form>' +
      '</div>' +
      '<p style="margin:.75rem 0 0;font-size:12px;color:var(--n500);line-height:1.6">A sheet row with the same ID adds to the existing stock. The ID matches without caring about capital letters. Blank price or cost keeps the old value. New IDs are added as new products.</p>' +
    '</div>' +
    '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;margin-top:1rem"><p style="margin:0;color:var(--n500);font-size:13px">' +
      (q ? "Found " + fmt(list.length) + " lines. Showing " + fmt(shown.length) + "." : "Showing " + fmt(shown.length) + " of " + fmt(PRODUCTS.length) + " lines. Search to find a product or use Add stock.") +
    '</p><a href="#/admin/products/new" class="btn btn-primary btn-sm">' + ic("PlusCircle") + 'Add stock</a></div>' +
    tableWrap(thLabel("Code") + thLabel("Product") + thLabel("Brand") + thLabel("Status") + thLabel("Stock · Price · Cost (AED)"),
      shown.map(function (p) {
        return '<tr style="border-top:1px solid var(--n100)">' +
          '<td style="padding:.625rem 1rem;font-family:ui-monospace,monospace;font-size:12px;color:var(--n600);white-space:nowrap">' + esc(p.sku) + '</td>' +
          '<td style="padding:.625rem 1rem;font-weight:600;min-width:12rem"><a href="#/product/' + p.id + '">' + esc(p.name) + '</a>' + (p._extra ? ' <span class="chip" style="background:var(--e50);color:var(--e700)">New</span>' : '') + '</td>' +
          '<td style="padding:.625rem 1rem;color:var(--n500)">' + esc(p.brand) + '</td>' +
          '<td style="padding:.625rem 1rem">' + badge(p.status, p.statusLabel) + '</td>' +
          '<td style="padding:.625rem 1rem"><form data-action="set-stock" data-sku="' + esc(p.sku) + '" style="display:flex;flex-wrap:wrap;gap:.35rem;align-items:center">' +
            '<input class="input" name="stock" type="number" min="0" value="' + p.stock + '" aria-label="Stock" title="Stock" style="width:5rem;height:2.1rem;padding:.3rem .5rem;font-size:12px" />' +
            '<input class="input" name="selling" type="number" step="0.01" min="0" value="' + (p.selling || "") + '" placeholder="Price" aria-label="Selling price" title="Selling price" style="width:5.25rem;height:2.1rem;padding:.3rem .5rem;font-size:12px" />' +
            '<input class="input" name="cost" type="number" step="0.01" min="0" value="' + (p.cost || "") + '" placeholder="Cost" aria-label="Cost" title="Cost" style="width:5.25rem;height:2.1rem;padding:.3rem .5rem;font-size:12px" />' +
            '<button class="btn btn-dark btn-sm" type="submit">Save</button></form></td></tr>';
      }).join(""), "No stock matched your search.");
    return adminShell("#/admin/stock", "Stock.", "Edit stock and price, or upload stock from an Excel file.", body);
  }

  function adminAddProductView() {
    var opts = CATS.map(function (c) { return '<option value="' + c.slug + '">' + esc(c.name) + '</option>'; }).join("");
    var body = '<div class="card" style="padding:1.25rem;max-width:44rem">' +
      '<h2 class="font-display" style="margin:0 0 .25rem;font-size:1.4rem;font-weight:600">Add stock</h2>' +
      '<p style="margin:0 0 1rem;font-size:13px;color:var(--n500);line-height:1.6">If the product ID already exists (any capital letters), the quantity is added to the existing stock. Blank cost, price or category keeps the old value.</p>' +
      '<form data-action="add-product" class="form-grid">' +
        '<div class="form-grid two"><div class="field"><label>Product ID / SKU *</label><input class="input" name="sku" required placeholder="e.g. 0550-001047" /></div>' +
        '<div class="field"><label>Quantity to add *</label><input class="input" name="stock" type="number" min="1" step="1" value="1" required /></div></div>' +
        '<div class="field"><label>Product name</label><input class="input" name="name" placeholder="Needed for a new product" /></div>' +
        '<div class="form-grid two"><div class="field"><label>Brand</label><input class="input" name="brand" placeholder="Samsung, Apple, Others..." /></div>' +
        '<div class="field"><label>Category</label><select class="input" name="category"><option value="">Keep existing / Accessories</option>' + opts + '</select></div></div>' +
        '<div class="form-grid two"><div class="field"><label>Cost price (AED)</label><input class="input" name="cost" type="number" step="0.01" min="0" /></div>' +
        '<div class="field"><label>Selling price (AED)</label><input class="input" name="selling" type="number" step="0.01" min="0" /></div></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:.5rem"><button class="btn btn-primary" type="submit">' + ic("PlusCircle") + 'Save stock</button><a href="#/admin/stock" class="btn btn-outline">Go to stock list</a></div>' +
      '</form></div>';
    return adminShell("#/admin/products/new", "Add stock.", "Add new stock or add units to an existing product ID.", body);
  }

  function adminInvoicesView() {
    var inv = getInvoices().slice().reverse();
    var body = '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:.75rem;align-items:center">' +
      '<p style="margin:0;color:var(--n500);font-size:13px">' + fmt(inv.length) + ' invoice' + (inv.length === 1 ? "" : "s") + ' saved in this browser.</p>' +
      '<a href="#/admin/invoices/new" class="btn btn-primary btn-sm">' + ic("PlusCircle") + 'Create invoice</a></div>' +
      tableWrap(thLabel("Invoice") + thLabel("Date") + thLabel("Customer") + thLabel("Items") + thLabel("Total") + thLabel(""),
        inv.map(function (i) {
          var units = 0; (i.items || []).forEach(function (it) { units += it.qty; });
          return '<tr style="border-top:1px solid var(--n100)"><td style="padding:.625rem 1rem;font-weight:700">' + esc(i.no) + '</td><td style="padding:.625rem 1rem">' + esc(i.date) + '</td><td style="padding:.625rem 1rem">' + esc(i.customer || "Walk-in") + '</td><td style="padding:.625rem 1rem">' + units + '</td><td style="padding:.625rem 1rem;font-weight:700">' + money(i.total) + '</td><td style="padding:.625rem 1rem;white-space:nowrap"><a href="#/admin/invoices/' + i.id + '" class="btn btn-outline btn-sm">View</a></td></tr>';
        }).join(""), "No invoices yet. Create your first invoice.");
    return adminShell("#/admin/invoices", "Invoices.", "Each invoice reduces the stock of the items in it. Open an invoice to download the PDF or return items.", body);
  }

  function adminInvoiceNewView() {
    var d = invoiceDraft; var total = 0; d.items.forEach(function (it) { total += it.qty * it.price; });
    var dl = '<datalist id="admin-product-list">' + PRODUCTS.map(function (p) { return '<option value="' + esc(p.sku) + '">' + esc(p.name) + '</option>'; }).join("") + '</datalist>';
    var rows = d.items.map(function (it, i) {
      return '<tr style="border-top:1px solid var(--n100)"><td style="padding:.625rem 1rem;font-family:ui-monospace,monospace;font-size:12px">' + esc(it.sku) + '</td><td style="padding:.625rem 1rem;font-weight:600">' + esc(it.name) + '</td><td style="padding:.625rem 1rem">' + it.qty + '</td><td style="padding:.625rem 1rem">' + money(it.price) + '</td><td style="padding:.625rem 1rem;font-weight:700">' + money(it.qty * it.price) + '</td><td style="padding:.625rem 1rem"><button type="button" class="btn btn-outline btn-sm" data-action="invoice-remove" data-i="' + i + '">Remove</button></td></tr>';
    }).join("");
    var body = dl + '<div class="card" style="padding:1rem">' +
      '<h2 class="font-display" style="margin:0 0 .75rem;font-size:1.25rem;font-weight:600">Add item</h2>' +
      '<form data-action="invoice-add-item" style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:flex-end">' +
        '<div class="field" style="flex:2;min-width:14rem;margin:0"><label>Product ID</label><input class="input" name="sku" list="admin-product-list" placeholder="Type ID, e.g. 0550-001047" required /></div>' +
        '<div class="field" style="width:5.5rem;margin:0"><label>Qty</label><input class="input" name="qty" type="number" min="1" step="1" value="1" required /></div>' +
        '<div class="field" style="width:7rem;margin:0"><label>Price (AED)</label><input class="input" name="price" type="number" min="0" step="0.01" placeholder="Auto" /></div>' +
        '<button class="btn btn-dark btn-sm" type="submit">' + ic("PlusCircle") + 'Add item</button>' +
      '</form>' +
      '<p style="margin:.6rem 0 0;font-size:12px;color:var(--n500)">Leave price blank to use the saved selling price of the product.</p></div>' +
      '<h2 class="font-display" style="margin:1.5rem 0 0;font-size:1.25rem;font-weight:600">Items on this invoice</h2>' +
      tableWrap(thLabel("Code") + thLabel("Product") + thLabel("Qty") + thLabel("Price") + thLabel("Total") + thLabel(""), rows, "No items yet. Add an item above.") +
      '<div class="card" style="padding:1rem;margin-top:1rem">' +
        '<form data-action="create-invoice" class="form-grid">' +
          '<div class="form-grid two"><div class="field"><label>Customer name</label><input class="input" name="customer" value="' + esc(d.customer || "") + '" placeholder="Walk-in customer" /></div>' +
          '<div class="field"><label>Customer phone</label><input class="input" name="phone" value="' + esc(d.phone || "") + '" placeholder="+971 50 000 0000" /></div></div>' +
          '<p style="margin:0;font-size:15px;font-weight:700">Total: ' + money(total) + '</p>' +
          '<div style="display:flex;flex-wrap:wrap;gap:.5rem">' +
            '<button class="btn btn-primary" type="submit"' + (d.items.length ? '' : ' disabled') + '>' + ic("FileText") + 'Create invoice and reduce stock</button>' +
            '<button type="button" class="btn btn-outline" data-action="invoice-clear">Clear invoice</button>' +
          '</div>' +
        '</form></div>';
    return adminShell("#/admin/invoices/new", "Create invoice.", "Add items, then create the invoice. Stock goes down at once.", body);
  }

  function adminInvoiceDetailView(id) {
    var inv = findInvoiceById(id);
    if (!inv) return adminShell("#/admin/invoices", "Invoice not found.", "This invoice does not exist in this browser.", '<a href="#/admin/invoices" class="btn btn-primary btn-sm">Back to invoices</a>');
    var ret = getReturnsList().filter(function (r) { return String(r.invoiceNo).toUpperCase() === String(inv.no).toUpperCase(); });
    var rows = inv.items.map(function (it, i) {
      return '<tr style="border-top:1px solid var(--n100)"><td style="padding:.625rem 1rem">' + (i + 1) + '</td><td style="padding:.625rem 1rem;font-family:ui-monospace,monospace;font-size:12px">' + esc(it.sku) + '</td><td style="padding:.625rem 1rem;font-weight:600">' + esc(it.name) + '</td><td style="padding:.625rem 1rem">' + it.qty + '</td><td style="padding:.625rem 1rem">' + money(it.price) + '</td><td style="padding:.625rem 1rem;font-weight:700">' + money(it.qty * it.price) + '</td></tr>';
    }).join("");
    var body = '<div class="card" style="padding:1.25rem">' +
      '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:1rem;align-items:flex-start">' +
        '<div><h2 class="font-display" style="margin:0;font-size:1.6rem;font-weight:600">' + esc(inv.no) + '</h2>' +
        '<p style="margin:.35rem 0 0;font-size:13px;color:var(--n500);line-height:1.7">Date: <b>' + esc(inv.date) + '</b><br/>Customer: <b>' + esc(inv.customer || "Walk-in customer") + '</b>' + (inv.phone ? '<br/>Phone: <b>' + esc(inv.phone) + '</b>' : '') + '</p></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:.5rem">' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="invoice-pdf" data-id="' + inv.id + '">' + ic("FileText") + 'Download PDF</button>' +
          '<a href="#/admin/returns?no=' + encodeURIComponent(inv.no) + '" class="btn btn-dark btn-sm">' + ic("ArrowLeftRight") + 'Return items</a>' +
          '<a href="#/admin/invoices" class="btn btn-outline btn-sm">All invoices</a>' +
        '</div></div>' +
      '<div style="margin-top:1rem;overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="text-align:left;color:var(--n400);font-size:11px;text-transform:uppercase;letter-spacing:.08em">' + thLabel("#") + thLabel("Code") + thLabel("Product") + thLabel("Qty") + thLabel("Price") + thLabel("Total") + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p style="margin:1rem 0 0;text-align:right;font-size:16px;font-weight:700">Total: ' + money(inv.total) + '</p></div>' +
      '<h2 class="font-display" style="margin:1.5rem 0 0;font-size:1.25rem;font-weight:600">Returns on this invoice</h2>' +
      tableWrap(thLabel("Date") + thLabel("Item") + thLabel("Qty") + thLabel("Price") + thLabel("Reason"),
        ret.map(function (r) {
          return '<tr style="border-top:1px solid var(--n100)"><td style="padding:.625rem 1rem">' + esc(r.date) + '</td><td style="padding:.625rem 1rem;font-weight:600">' + esc(r.name) + '</td><td style="padding:.625rem 1rem">' + r.qty + '</td><td style="padding:.625rem 1rem">' + money(r.price) + '</td><td style="padding:.625rem 1rem">' + esc(r.reason || "-") + '</td></tr>';
        }).join(""), "No items returned from this invoice.");
    return adminShell("#/admin/invoices", "Invoice " + esc(inv.no) + ".", "Download the PDF or send items back to stock.", body);
  }

  function adminReturnsView(route) {
    var no = String(route.params.get("no") || "").trim();
    var inv = no ? findInvoiceByNo(no) : null;
    var ret = getReturnsList();
    var formHtml = "";
    if (no && !inv) formHtml = '<div class="alert err" style="margin-top:1rem">Invoice ' + esc(no) + ' was not found. Check the number and try again.</div>';
    if (inv) {
      var already = {};
      ret.forEach(function (r) { if (String(r.invoiceNo).toUpperCase() === String(inv.no).toUpperCase()) already[r.sku.toLowerCase()] = (already[r.sku.toLowerCase()] || 0) + r.qty; });
      var opts = ""; var hasRemain = false;
      inv.items.forEach(function (it, i) {
        var remain = it.qty - (already[it.sku.toLowerCase()] || 0);
        if (remain > 0) { hasRemain = true; opts += '<option value="' + i + '" data-remain="' + remain + '" data-price="' + it.price + '">' + esc(it.sku) + ' - ' + esc(it.name) + ' (can return up to ' + remain + ')</option>'; }
      });
      formHtml = '<div class="card" style="padding:1rem;margin-top:1rem">' +
        '<h2 class="font-display" style="margin:0;font-size:1.3rem;font-weight:600">' + esc(inv.no) + ' · ' + esc(inv.date) + '</h2>' +
        '<p style="margin:.35rem 0 .75rem;font-size:13px;color:var(--n500)">Customer: <b>' + esc(inv.customer || "Walk-in customer") + '</b> · Total: <b>' + money(inv.total) + '</b></p>' +
        (hasRemain ? '<form data-action="create-return" data-invoice="' + esc(inv.no) + '" class="form-grid">' +
          '<div class="field"><label>Item to return</label><select class="input" name="item" required>' + opts + '</select></div>' +
          '<div class="form-grid two"><div class="field"><label>Quantity returned</label><input class="input" name="qty" type="number" min="1" step="1" value="1" required /></div>' +
          '<div class="field"><label>Return price (AED)</label><input class="input" name="price" type="number" min="0" step="0.01" required /></div></div>' +
          '<div class="field"><label>Reason</label><input class="input" name="reason" placeholder="Damaged, wrong item, customer changed mind..." /></div>' +
          '<button class="btn btn-primary" type="submit">' + ic("ArrowLeftRight") + 'Return item and add back to stock</button>' +
        '</form>' : '<div class="alert info">All items on this invoice are already returned.</div>') +
        '<div style="margin-top:.75rem"><a href="#/admin/invoices/' + inv.id + '" class="btn btn-outline btn-sm">View invoice</a></div></div>';
    }
    var body = '<div class="card" style="padding:1rem">' +
      '<form data-action="return-lookup" style="display:flex;flex-wrap:wrap;gap:.5rem">' +
        '<input class="input" name="no" value="' + esc(no) + '" placeholder="Invoice number, e.g. INV-1001" style="flex:1;min-width:12rem" required />' +
        '<button class="btn btn-dark btn-sm" type="submit">' + ic("Search") + 'Find invoice</button>' +
      '</form>' +
      '<p style="margin:.75rem 0 0;font-size:12px;color:var(--n500)">Enter the invoice number, choose the item, the quantity and the price. The returned units go back to stock.</p></div>' +
      formHtml +
      '<h2 class="font-display" style="margin:1.75rem 0 0;font-size:1.3rem;font-weight:600">Return history</h2>' +
      tableWrap(thLabel("Date") + thLabel("Invoice") + thLabel("Item") + thLabel("Qty") + thLabel("Price") + thLabel("Reason"),
        ret.slice().reverse().map(function (r) {
          return '<tr style="border-top:1px solid var(--n100)"><td style="padding:.625rem 1rem;white-space:nowrap">' + esc(r.date) + '</td><td style="padding:.625rem 1rem;font-weight:700">' + esc(r.invoiceNo) + '</td><td style="padding:.625rem 1rem;font-weight:600">' + esc(r.sku) + ' · ' + esc(r.name) + '</td><td style="padding:.625rem 1rem">' + r.qty + '</td><td style="padding:.625rem 1rem">' + money(r.price) + '</td><td style="padding:.625rem 1rem">' + esc(r.reason || "-") + '</td></tr>';
        }).join(""), "No returns yet.");
    return adminShell("#/admin/returns", "Returned invoices.", "Return items from an invoice and add them back to stock.", body);
  }

  function adminEnquiriesView() {
    var enq = LS.get("enquiries", []).slice().reverse();
    var body = tableWrap(thLabel("Ref") + thLabel("Date") + thLabel("From") + thLabel("Contact") + thLabel("Item") + thLabel("Message"),
      enq.map(function (e) {
        return '<tr style="border-top:1px solid var(--n100)"><td style="padding:.625rem 1rem;font-weight:700;white-space:nowrap">ENQ-' + String(e.id).padStart(4, "0") + '</td><td style="padding:.625rem 1rem;white-space:nowrap">' + esc(e.createdAt) + '</td><td style="padding:.625rem 1rem">' + esc(e.name || e.username) + '</td><td style="padding:.625rem 1rem">' + esc(e.email || "") + (e.phone ? '<br/>' + esc(e.phone) : '') + '</td><td style="padding:.625rem 1rem">' + esc(e.productName || "General") + '</td><td style="padding:.625rem 1rem;min-width:14rem">' + esc(e.message) + '</td></tr>';
      }).join(""), "No enquiries saved in this browser yet.");
    return adminShell("#/admin/enquiries", "Enquiries.", "Messages sent from the About and product pages in this browser.", body);
  }

  function adminUsersView() {
    var users = seedUsers();
    var roleOpts = '<option value="customer">Customer</option><option value="admin">Admin</option>';
    var body = '<div class="card" style="padding:1.25rem;max-width:44rem">' +
      '<h2 class="font-display" style="margin:0 0 .75rem;font-size:1.3rem;font-weight:600">Add user</h2>' +
      '<form data-action="add-user" class="form-grid">' +
        '<div class="form-grid two"><div class="field"><label>Full name *</label><input class="input" name="name" required /></div><div class="field"><label>Username *</label><input class="input" name="username" required minlength="3" /></div></div>' +
        '<div class="form-grid two"><div class="field"><label>Email</label><input class="input" name="email" type="email" /></div><div class="field"><label>WhatsApp</label><input class="input" name="phone" placeholder="+971 50 000 0000" /></div></div>' +
        '<div class="form-grid two"><div class="field"><label>Password *</label><input class="input" name="password" type="password" required minlength="6" /></div><div class="field"><label>Role</label><select class="input" name="role">' + roleOpts + '</select></div></div>' +
        '<button class="btn btn-primary" type="submit">' + ic("Users") + 'Add user</button>' +
      '</form></div>' +
      '<h2 class="font-display" style="margin:1.75rem 0 0;font-size:1.3rem;font-weight:600">Users</h2>' +
      tableWrap(thLabel("Username") + thLabel("Name") + thLabel("Role") + thLabel("Email") + thLabel("WhatsApp") + thLabel("Since"),
        users.map(function (u) {
          return '<tr style="border-top:1px solid var(--n100)"><td style="padding:.625rem 1rem;font-weight:700">' + esc(u.username) + '</td><td style="padding:.625rem 1rem">' + esc(u.name) + '</td><td style="padding:.625rem 1rem">' + (u.role === "admin" ? "Admin" : "Customer") + '</td><td style="padding:.625rem 1rem">' + esc(u.email || "-") + '</td><td style="padding:.625rem 1rem">' + esc(u.phone || "-") + '</td><td style="padding:.625rem 1rem">' + esc(u.createdAt || "-") + '</td></tr>';
        }).join(""), "No users.");
    return adminShell("#/admin/users", "Users.", "Shop admin and customer accounts saved in this browser.", body);
  }

  function adminPage(route) {
    var u = currentUser();
    var sub = route.admin || [];
    var key = sub.join("/");
    if (!u || u.role !== "admin") {
      var target = "admin" + (key ? "/" + key : "");
      var qs = location.hash.split("?")[1];
      if (qs) target += "?" + qs;
      location.hash = "#/login?next=" + encodeURIComponent(target);
      return "";
    }
    if (key === "" || key === "dashboard") return adminDashboardView();
    if (key === "stock") return adminStockView(route);
    if (key === "products/new") return adminAddProductView();
    if (key === "invoices") return adminInvoicesView();
    if (key === "invoices/new") return adminInvoiceNewView();
    if (sub[0] === "invoices" && sub[1]) return adminInvoiceDetailView(sub[1]);
    if (key === "returns") return adminReturnsView(route);
    if (key === "enquiries") return adminEnquiriesView();
    if (key === "users") return adminUsersView();
    return adminDashboardView();
  }
