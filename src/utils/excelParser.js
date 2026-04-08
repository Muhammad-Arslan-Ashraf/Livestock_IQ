import * as XLSX from "xlsx";

// Known medicine keywords to auto-detect medicine columns
const MED_KEYWORDS = [
  "nawacin",
  "oxymag",
  "vitaboost",
  "calcimag",
  "ferrocin",
  "doxycin",
  "ivermex",
  "penicilin",
  "tolfedine",
  "enroflox",
  "tylosin",
  "ampicillin",
  "gentamicin",
  "oxytetracycline",
  "sulpha",
  "flunixin",
  "dexamethasone",
  "vitamin",
  "mineral",
  "supplement",
  "injection",
  "tablet",
  "syrup",
  "bolus",
  "medicine",
  "drug",
  "pharma",
  "product",
  "item",
  "sale",
];

function isMedicineCol(header) {
  const h = (header || "").toString().toLowerCase();
  return MED_KEYWORDS.some((k) => h.includes(k));
}

function isNumeric(val) {
  return val !== null && val !== undefined && val !== "" && !isNaN(Number(val));
}

function smartDetect(headers) {
  const lower = headers.map((h) => (h || "").toString().toLowerCase());
  const find = (...keys) => {
    for (const k of keys) {
      const i = lower.findIndex((h) => h.includes(k));
      if (i !== -1) return i;
    }
    return -1;
  };
  return {
    districtIdx: find(
      "district",
      "tehsil",
      "area",
      "zone",
      "city",
      "region",
      "location",
    ),
    salesmanIdx: find(
      "salesman",
      "sales man",
      "sales person",
      "agent",
      "rep",
      "name",
      "officer",
      "employee",
    ),
    adminIdx: find(
      "admin",
      "head",
      "manager",
      "supervisor",
      "incharge",
      "in-charge",
    ),
    monthIdx: find("month", "date", "period", "time"),
    animalIdx: find("animal", "livestock", "specie", "type", "category"),
    animalSoldIdx: find(
      "sold",
      "quantity",
      "qty",
      "count",
      "total animal",
      "number",
    ),
    grandTotalIdx: find(
      "grand total",
      "grand",
      "net total",
      "total sale",
      "total amount",
      "revenue",
      "income",
    ),
    medCols: headers
      .map((h, i) => ({ idx: i, name: h }))
      .filter(({ name }) => isMedicineCol(name)),
  };
}

export function parseExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: "array" });

        // Try to find the main data sheet (prefer first sheet with most rows)
        let bestSheet = wb.SheetNames[0];
        let bestRows = 0;
        for (const name of wb.SheetNames) {
          const ws = wb.Sheets[name];
          const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
          if (data.length > bestRows) {
            bestRows = data.length;
            bestSheet = name;
          }
        }

        const ws = wb.Sheets[bestSheet];
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });

        // Find header row (first row with 5+ non-empty cells)
        let headerRow = 0;
        for (let i = 0; i < Math.min(raw.length, 10); i++) {
          const nonEmpty = raw[i].filter((c) => c !== "").length;
          if (nonEmpty >= 5) {
            headerRow = i;
            break;
          }
        }

        const headers = raw[headerRow].map((h) => (h || "").toString().trim());
        const detected = smartDetect(headers);
        const rows = raw
          .slice(headerRow + 1)
          .filter((r) => r.some((c) => c !== ""));

        // Build structured records
        const records = [];
        for (const row of rows) {
          const get = (idx) =>
            idx !== -1 ? (row[idx] || "").toString().trim() : "";
          const getNum = (idx) =>
            idx !== -1 && isNumeric(row[idx]) ? Number(row[idx]) : 0;

          const district = get(detected.districtIdx) || "Unknown";
          const salesman = get(detected.salesmanIdx) || "Unknown";
          const admin = get(detected.adminIdx) || "Unknown";
          const month = get(detected.monthIdx) || "Unknown";
          const animal = get(detected.animalIdx) || "Unknown";
          const sold = getNum(detected.animalSoldIdx);
          const grandTotal = getNum(detected.grandTotalIdx);

          const medicines = {};
          for (const { idx, name } of detected.medCols) {
            const val = isNumeric(row[idx]) ? Number(row[idx]) : 0;
            if (val > 0) medicines[name] = val;
          }
          const medTotal = Object.values(medicines).reduce((a, b) => a + b, 0);

          if (district === "Unknown" && salesman === "Unknown") continue;

          records.push({
            district,
            salesman,
            admin,
            month,
            animal,
            sold,
            medicines,
            medTotal,
            grandTotal: grandTotal || medTotal,
          });
        }

        // ── Aggregate ──────────────────────────────────────────────────────
        // District summary
        const distMap = {};
        for (const r of records) {
          if (!distMap[r.district])
            distMap[r.district] = {
              district: r.district,
              admins: new Set(),
              salesmen: new Set(),
              totalAnimals: 0,
              totalMedSales: 0,
              grandTotal: 0,
              medicines: {},
              months: new Set(),
              animals: {},
            };
          const d = distMap[r.district];
          if (r.admin !== "Unknown") d.admins.add(r.admin);
          if (r.salesman !== "Unknown") d.salesmen.add(r.salesman);
          d.totalAnimals += r.sold;
          d.totalMedSales += r.medTotal;
          d.grandTotal += r.grandTotal;
          d.months.add(r.month);
          d.animals[r.animal] = (d.animals[r.animal] || 0) + r.sold;
          for (const [med, val] of Object.entries(r.medicines)) {
            d.medicines[med] = (d.medicines[med] || 0) + val;
          }
        }
        const districts = Object.values(distMap)
          .map((d) => ({
            ...d,
            admins: [...d.admins],
            salesmen: [...d.salesmen],
            months: [...d.months],
          }))
          .sort((a, b) => b.grandTotal - a.grandTotal);

        // Salesman summary
        const smMap = {};
        for (const r of records) {
          const key = `${r.salesman}__${r.district}`;
          if (!smMap[key])
            smMap[key] = {
              salesman: r.salesman,
              district: r.district,
              admin: r.admin,
              totalAnimals: 0,
              totalSales: 0,
              medicines: {},
            };
          const s = smMap[key];
          s.totalAnimals += r.sold;
          s.totalSales += r.grandTotal;
          for (const [med, val] of Object.entries(r.medicines)) {
            s.medicines[med] = (s.medicines[med] || 0) + val;
          }
        }
        const salesmen = Object.values(smMap).sort(
          (a, b) => b.totalSales - a.totalSales,
        );

        // Medicine summary
        const medMap = {};
        for (const r of records) {
          for (const [med, val] of Object.entries(r.medicines)) {
            if (!medMap[med])
              medMap[med] = {
                medicine: med,
                totalSales: 0,
                districtSales: {},
                count: 0,
              };
            medMap[med].totalSales += val;
            medMap[med].districtSales[r.district] =
              (medMap[med].districtSales[r.district] || 0) + val;
            medMap[med].count++;
          }
        }
        const medicines = Object.values(medMap).sort(
          (a, b) => b.totalSales - a.totalSales,
        );

        // Monthly trend
        const monthMap = {};
        for (const r of records) {
          if (!monthMap[r.month])
            monthMap[r.month] = {
              month: r.month,
              totalSales: 0,
              totalAnimals: 0,
              medSales: 0,
            };
          monthMap[r.month].totalSales += r.grandTotal;
          monthMap[r.month].totalAnimals += r.sold;
          monthMap[r.month].medSales += r.medTotal;
        }
        const monthlyTrend = Object.values(monthMap);

        // Animal breakdown
        const animalMap = {};
        for (const r of records) {
          if (r.animal === "Unknown") continue;
          animalMap[r.animal] = (animalMap[r.animal] || 0) + r.sold;
        }
        const animals = Object.entries(animalMap)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count);

        // Admin summary
        const adminMap = {};
        for (const r of records) {
          if (r.admin === "Unknown") continue;
          if (!adminMap[r.admin])
            adminMap[r.admin] = {
              admin: r.admin,
              districts: new Set(),
              salesmen: new Set(),
              totalSales: 0,
            };
          adminMap[r.admin].districts.add(r.district);
          adminMap[r.admin].salesmen.add(r.salesman);
          adminMap[r.admin].totalSales += r.grandTotal;
        }
        const admins = Object.values(adminMap)
          .map((a) => ({
            ...a,
            districts: [...a.districts],
            salesmen: [...a.salesmen],
          }))
          .sort((a, b) => b.totalSales - a.totalSales);

        const totalSales = records.reduce((a, r) => a + r.grandTotal, 0);
        const totalAnimals = records.reduce((a, r) => a + r.sold, 0);
        const totalMedSales = records.reduce((a, r) => a + r.medTotal, 0);
        const uniqueDistricts = [...new Set(records.map((r) => r.district))];
        const uniqueSalesmen = [...new Set(records.map((r) => r.salesman))];
        const medNames = medicines.map((m) => m.medicine);

        resolve({
          records,
          districts,
          salesmen,
          medicines,
          monthlyTrend,
          animals,
          admins,
          summary: {
            totalSales,
            totalAnimals,
            totalMedSales,
            uniqueDistricts,
            uniqueSalesmen,
            medNames,
          },
          meta: {
            sheetName: bestSheet,
            totalRows: records.length,
            headers,
            detected,
          },
        });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}
