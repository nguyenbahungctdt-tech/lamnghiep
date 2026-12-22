import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator,
  Download,
  Printer,
  ShieldCheck,
  Sprout,
  Axe,
  Compass,
  MapPin,
  Leaf,
  Info,
  FileCheck2,
  Search,
  ExternalLink,
  Binoculars,
  BookOpen
} from 'lucide-react';

type CalcTab =
  | 'patrol'
  | 'planting'
  | 'harvest'
  | 'design'
  | 'inventory'
  | 'allocate'
  | 'biodiversity'
  | 'carbon';

interface NormDocHighlight {
  page: number;
  text: string;
}

interface NormDocItem {
  id: string;
  code: string;
  title: string;
  group: string;
  docType: string;
  effectiveStatus: 'active' | 'upcoming' | 'unknown';
  effectiveDate: string;
  effectiveDateRaw: string;
  fileUrl: string;
  detailUrl: string;
  hasFullText: boolean;
  pageCount: number;
  highlights: NormDocHighlight[];
}

const fmt = (n: number) => Math.round(n).toLocaleString('vi-VN');
const fmtDec = (n: number) => (Math.round(n * 100) / 100).toLocaleString('vi-VN');

export default function ForestryNormCalculator({
  onTriggerToast
}: {
  onTriggerToast?: (msg: string) => void;
}) {
  const [tab, setTab] = useState<CalcTab>('patrol');
  const [normDocs, setNormDocs] = useState<NormDocItem[]>([]);
  const [normSearch, setNormSearch] = useState('');
  const [normGroup, setNormGroup] = useState('Tất cả');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const urls = [
        'https://raw.githubusercontent.com/nguyenbahungctdt-tech/lamnghiep/main/public/forestry-norms-index.json',
        './forestry-norms-index.json'
      ];
      for (const url of urls) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const data = await res.json();
          if (!cancelled && Array.isArray(data.items)) {
            setNormDocs(data.items);
            return;
          }
        } catch {
          // try fallback
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // 1. Tuần tra & Bảo vệ rừng (PL VII TT 67/2026)
  const [patrolArea, setPatrolArea] = useState(500);
  const [patrolNorm, setPatrolNorm] = useState(7.65);
  const [patrolKi, setPatrolKi] = useState(1.0);
  const [patrolKj, setPatrolKj] = useState(1.0);
  const [patrolUnit, setPatrolUnit] = useState(320000);

  // 2. Trồng rừng & Chăm sóc (TT 21/2023 & TT 67/2026)
  const [plantArea, setPlantArea] = useState(10);
  const [plantDensity, setPlantDensity] = useState(1660);
  const [plantReplantPct, setPlantReplantPct] = useState(10);
  const [plantSlopeFactor, setPlantSlopeFactor] = useState(1.0);
  const [seedlingPrice, setSeedlingPrice] = useState(2500);
  const [plantYears, setPlantYears] = useState(3);
  const [plantUnit, setPlantUnit] = useState(300000);

  // 3. Khai thác & Vận xuất gỗ rừng trồng
  const [harvVol, setHarvVol] = useState(120);
  const [harvType, setHarvType] = useState<'keo' | 'thong' | 'golon'>('keo');
  const [harvDist, setHarvDist] = useState<'near' | 'mid' | 'far'>('mid');
  const [harvUnit, setHarvUnit] = useState(320000);
  const [harvMachinePerM3, setHarvMachinePerM3] = useState(160000);

  // 4. Thiết kế kỹ thuật – Dự toán công trình lâm sinh
  const [desArea, setDesArea] = useState(50);
  const [desType, setDesType] = useState<'trongmoi' | 'khoanhnuoi' | 'lamgiau' | 'pcccr'>('trongmoi');
  const [desFactor, setDesFactor] = useState(1.0);
  const [desUnit, setDesUnit] = useState(420000);

  // 5. Điều tra, Kiểm kê & Theo dõi diễn biến rừng (DBR)
  const [invArea, setInvArea] = useState(1000);
  const [invPlots, setInvPlots] = useState(15);
  const [invComplex, setInvComplex] = useState(1.0);
  const [invUnit, setInvUnit] = useState(420000);

  // 6. Giao rừng & Cho thuê rừng (theo công thức chuẩn TT 58/2025/TT-BNNMT)
  const [allocArea, setAllocArea] = useState(200);
  const [allocForestType, setAllocForestType] = useState<'natural' | 'planted'>('natural');
  const [allocLcs, setAllocLcs] = useState(2340000); // Lương cơ sở
  const [allocK1, setAllocK1] = useState(3.0); // Hệ số lương
  const [allocK2, setAllocK2] = useState(0.4); // Phụ cấp lưu động / độc hại
  const [allocK3, setAllocK3] = useState(0.0); // Phụ cấp khu vực
  const [allocK4, setAllocK4] = useState(0.235); // BHXH, BHYT, BHTN, KPCĐ
  const [allocK5, setAllocK5] = useState(1.1); // Hệ số khó khăn địa hình
  const [allocDaysField, setAllocDaysField] = useState(40);
  const [allocDaysOffice, setAllocDaysOffice] = useState(25);

  // 7. Quan trắc loài nguy cấp & Đa dạng sinh học (TT 60/2026/TT-BNNMT)
  const [bioRoutes, setBioRoutes] = useState(10);
  const [bioDaysPerRoute, setBioDaysPerRoute] = useState(3.5);
  const [bioUnit, setBioUnit] = useState(420000);
  const [bioTrapCount, setBioTrapCount] = useState(12);

  // 8. Tín chỉ Các-bon rừng & MRV (TT 31/2026/TT-BNNMT & VBHN 02/VBHN-BNNMT)
  const [carbArea, setCarbArea] = useState(1000);
  const [carbRate, setCarbRate] = useState(6.5); // tấn CO2e/ha/năm
  const [carbYears, setCarbYears] = useState(5);
  const [carbPrice, setCarbPrice] = useState(130000); // VNĐ / tấn CO2e
  const [carbMrvPct, setCarbMrvPct] = useState(12);

  // Tính toán 1: Tuần tra BVR
  const patrolRes = useMemo(() => {
    const days = patrolArea * patrolNorm * patrolKi * patrolKj;
    const labor = days * patrolUnit;
    const mat = labor * 0.05;
    return {
      days,
      labor,
      mat,
      total: labor + mat,
      rows: [
        ['Diện tích rừng tuần tra', `${fmtDec(patrolArea)} ha`],
        ['Định mức cơ bản × Ki × Kj', `${patrolNorm} × ${patrolKi} × ${patrolKj}`],
        ['Tổng ngày công tuần tra', `${fmtDec(days)} công`],
        ['Kinh phí nhân công', `${fmt(labor)} đ`],
        ['Trần vật tư, trang bị (≤ 5%)', `${fmt(mat)} đ`],
        ['Tổng dự toán ước tính', `${fmt(labor + mat)} đ`]
      ]
    };
  }, [patrolArea, patrolNorm, patrolKi, patrolKj, patrolUnit]);

  // Tính toán 2: Trồng rừng & Chăm sóc
  const plantRes = useMemo(() => {
    const seedlings = Math.ceil(plantArea * plantDensity * (1 + plantReplantPct / 100));
    const plantDays = plantArea * 58 * plantSlopeFactor; // tham khảo phát dọn, đào hố, bón lót, trồng, trồng dặm
    const careDays = plantArea * plantYears * 22 * plantSlopeFactor; // công chăm sóc TB/năm
    const totalDays = plantDays + careDays;
    const labor = totalDays * plantUnit;
    const seedlingCost = seedlings * seedlingPrice;
    const fertCost = plantArea * 2800000; // vật tư phân bón ước tính/ha
    return {
      seedlings,
      plantDays,
      careDays,
      totalDays,
      labor,
      seedlingCost,
      fertCost,
      total: labor + seedlingCost + fertCost,
      rows: [
        ['Diện tích trồng rừng', `${fmtDec(plantArea)} ha`],
        ['Tổng số cây giống (gồm trồng dặm)', `${fmt(seedlings)} cây`],
        ['Công trồng năm 1 (gồm xử lý thực bì, đào hố)', `${fmtDec(plantDays)} công`],
        [`Công chăm sóc (${plantYears} năm)`, `${fmtDec(careDays)} công`],
        ['Chi phí nhân công', `${fmt(labor)} đ`],
        ['Chi phí cây giống', `${fmt(seedlingCost)} đ`],
        ['Chi phí phân bón / vật tư ước tính', `${fmt(fertCost)} đ`],
        ['Tổng dự toán ước tính', `${fmt(labor + seedlingCost + fertCost)} đ`]
      ]
    };
  }, [plantArea, plantDensity, plantReplantPct, plantSlopeFactor, seedlingPrice, plantYears, plantUnit]);

  // Tính toán 3: Khai thác gỗ
  const harvRes = useMemo(() => {
    const baseRate = harvType === 'keo' ? 0.55 : harvType === 'thong' ? 0.65 : 0.85;
    const distFactor = harvDist === 'near' ? 1.0 : harvDist === 'mid' ? 1.15 : 1.35;
    const days = harvVol * baseRate * distFactor;
    const labor = days * harvUnit;
    const machine = harvVol * harvMachinePerM3 * distFactor;
    const total = labor + machine;
    return {
      days,
      labor,
      machine,
      total,
      perM3: harvVol > 0 ? total / harvVol : 0,
      rows: [
        ['Sản lượng gỗ khai thác', `${fmtDec(harvVol)} m³`],
        ['Định mức công cơ bản / m³', `${baseRate} công/m³ (hệ số cự ly ${distFactor})`],
        ['Tổng ngày công chặt hạ – cắt khúc – bốc xếp', `${fmtDec(days)} công`],
        ['Chi phí nhân công', `${fmt(labor)} đ`],
        ['Chi phí ca máy / vận xuất đường rừng', `${fmt(machine)} đ`],
        ['Tổng chi phí khai thác', `${fmt(total)} đ`],
        ['Đơn giá bình quân / m³', `${fmt(harvVol > 0 ? total / harvVol : 0)} đ/m³`]
      ]
    };
  }, [harvVol, harvType, harvDist, harvUnit, harvMachinePerM3]);

  // Tính toán 4: Thiết kế kỹ thuật
  const desRes = useMemo(() => {
    const fieldNorm = desType === 'trongmoi' ? 0.52 : desType === 'khoanhnuoi' ? 0.36 : desType === 'lamgiau' ? 0.45 : 0.42;
    const officeNorm = desType === 'trongmoi' ? 0.28 : desType === 'khoanhnuoi' ? 0.2 : desType === 'lamgiau' ? 0.24 : 0.22;
    const fieldDays = desArea * fieldNorm * desFactor;
    const officeDays = desArea * officeNorm * desFactor;
    const totalDays = fieldDays + officeDays;
    const labor = totalDays * desUnit;
    const supplies = labor * 0.08;
    const total = labor + supplies;
    return {
      fieldDays,
      officeDays,
      totalDays,
      labor,
      supplies,
      total,
      rows: [
        ['Diện tích thiết kế kỹ thuật', `${fmtDec(desArea)} ha`],
        ['Công khảo sát ngoại nghiệp', `${fmtDec(fieldDays)} công`],
        ['Công nội nghiệp, bản đồ VN-2000 & dự toán', `${fmtDec(officeDays)} công`],
        ['Chi phí nhân công thiết kế', `${fmt(labor)} đ`],
        ['Chi phí máy móc, in ấn bản đồ (8%)', `${fmt(supplies)} đ`],
        ['Tổng dự toán thiết kế kỹ thuật', `${fmt(total)} đ`]
      ]
    };
  }, [desArea, desType, desFactor, desUnit]);

  // Tính toán 5: Kiểm kê & DBR
  const invRes = useMemo(() => {
    const gisDays = (invArea / 100) * 1.8 * invComplex;
    const plotDays = invPlots * 2.5 * invComplex;
    const totalDays = gisDays + plotDays;
    const labor = totalDays * invUnit;
    const equipment = Math.round(invArea * 1200 + invPlots * 180000);
    const total = labor + equipment;
    return {
      gisDays,
      plotDays,
      totalDays,
      labor,
      equipment,
      total,
      rows: [
        ['Diện tích điều tra / kiểm kê', `${fmtDec(invArea)} ha (${invPlots} OTC)`],
        ['Công giải đoán ảnh vệ tinh & biên tập GIS', `${fmtDec(gisDays)} công`],
        ['Công đo đếm ô tiêu chuẩn (OTC) thực địa', `${fmtDec(plotDays)} công`],
        ['Chi phí nhân công kỹ thuật', `${fmt(labor)} đ`],
        ['Chi phí GPS / vật tư / thiết bị ước tính', `${fmt(equipment)} đ`],
        ['Tổng dự toán kiểm kê & DBR', `${fmt(total)} đ`]
      ]
    };
  }, [invArea, invPlots, invComplex, invUnit]);

  // Tính toán 6: Giao rừng & Cho thuê rừng (công thức TT 58/2025/TT-BNNMT)
  const allocRes = useMemo(() => {
    const baseMonth = allocLcs * (allocK1 + allocK2 + allocK3);
    const withIns = baseMonth + baseMonth * allocK4;
    const dayField = (withIns * allocK5 * 1.25) / 26; // K6 = 1,25 cho công thực địa (+25% thời tiết)
    const dayOffice = (withIns * 1.0 * 1.0) / 26; // K6 = 1,0 cho nội nghiệp
    const p1 = allocDaysField * dayField; // Tiền công ngoại nghiệp
    const p2 = p1 * 0.07; // ≤ 7% P1 (kiểm tra, nghiệm thu ngoại nghiệp)
    const p3 = p1 * 0.02; // ≤ 2% P1 (làm lán trại)
    const p4 = allocDaysOffice * dayOffice; // Tiền công nội nghiệp
    const p11 = (p1 + p2 + p3 + p4) * 0.055; // ≤ 5,5% chi phí chung
    const t1 = p1 + p2 + p3 + p4 + p11; // Chi phí thực hiện nhiệm vụ
    const t2 = t1 * 0.07; // ≤ 7% chi phí quản lý dự án chủ đầu tư
    const total = t1 + t2;
    const otcAreaPct = allocForestType === 'natural' ? '1%–2%' : 'tối thiểu 2%';
    const estOtcHa = allocArea * (allocForestType === 'natural' ? 0.015 : 0.02);
    const otcCount = Math.max(1, Math.ceil((estOtcHa * 10000) / (allocForestType === 'natural' ? 500 : 100)));
    return {
      total,
      rows: [
        ['Đơn giá 01 công thực địa (K6=1,25)', `${fmt(dayField)} đ/công`],
        ['Đơn giá 01 công nội nghiệp (K6=1,0)', `${fmt(dayOffice)} đ/công`],
        ['P1 — Tiền công ngoại nghiệp', `${fmt(p1)} đ`],
        ['P2 — Kiểm tra, nghiệm thu ngoại nghiệp (≤ 7% P1)', `${fmt(p2)} đ`],
        ['P3 — Công làm lán trại (≤ 2% P1)', `${fmt(p3)} đ`],
        ['P4 — Tiền công nội nghiệp', `${fmt(p4)} đ`],
        ['P11 — Chi phí chung (≤ 5,5%)', `${fmt(p11)} đ`],
        ['T2 — Quản lý dự án CĐT (≤ 7% T1)', `${fmt(t2)} đ`],
        [`Diện tích / Số ÔTC gợi ý (${otcAreaPct})`, `~${fmt(otcCount)} ÔTC`],
        ['Tổng dự toán ước tính (chưa VAT)', `${fmt(total)} đ`]
      ]
    };
  }, [allocArea, allocForestType, allocLcs, allocK1, allocK2, allocK3, allocK4, allocK5, allocDaysField, allocDaysOffice]);

  // Tính toán 7: Quan trắc ĐDSH (TT 60/2026/TT-BNNMT)
  const bioRes = useMemo(() => {
    const days = bioRoutes * bioDaysPerRoute + bioTrapCount * 0.5;
    const labor = days * bioUnit;
    const machine = labor * 0.05; // ≤ 5% chi phí công lao động
    const supplies = labor * 0.05; // ≤ 5% chi phí công lao động
    const total = labor + machine + supplies;
    return {
      total,
      rows: [
        ['Tổng ngày công quan trắc (tuyến/điểm + bẫy ảnh)', `${fmtDec(days)} công`],
        ['Chi phí nhân công thực địa & tổng hợp', `${fmt(labor)} đ`],
        ['Trần máy móc, thiết bị (≤ 5% công)', `${fmt(machine)} đ`],
        ['Trần vật tư, dụng cụ, liên lạc (≤ 5% công)', `${fmt(supplies)} đ`],
        ['Tổng dự toán quan trắc ĐDSH', `${fmt(total)} đ`]
      ]
    };
  }, [bioRoutes, bioDaysPerRoute, bioUnit, bioTrapCount]);

  // Tính toán 8: Tín chỉ Các-bon rừng
  const carbRes = useMemo(() => {
    const totalCo2 = carbArea * carbRate * carbYears;
    const gross = totalCo2 * carbPrice;
    const mrvCost = gross * (carbMrvPct / 100);
    const net = gross - mrvCost;
    return {
      totalCo2,
      gross,
      mrvCost,
      net,
      rows: [
        ['Diện tích rừng tham gia', `${fmtDec(carbArea)} ha (${carbYears} năm)`],
        ['Tốc độ hấp thụ ước tính', `${carbRate} tấn CO₂e/ha/năm`],
        ['Tổng lượng hấp thụ ước tính', `${fmtDec(totalCo2)} tấn CO₂e`],
        ['Doanh thu gộp tham chiếu', `${fmt(gross)} đ`],
        [`Chi phí MRV, thẩm định & quản lý (${carbMrvPct}%)`, `${fmt(mrvCost)} đ`],
        ['Giá trị ròng dự kiến cho chủ rừng', `${fmt(net)} đ`]
      ]
    };
  }, [carbArea, carbRate, carbYears, carbPrice, carbMrvPct]);

  const activeData =
    tab === 'patrol'
      ? { title: 'Dự toán Tuần tra & Bảo vệ rừng', citation: 'VBHN 75/2026/VBHN-QĐ-BNNMT (Đang HL) • PL VII TT 67/2026 (Sắp HL 15/01/2027)', rows: patrolRes.rows, totalLabel: `${fmt(patrolRes.total)} đ` }
      : tab === 'planting'
      ? { title: 'Dự toán Trồng rừng & Chăm sóc rừng trồng', citation: 'VBHN 75/2026/VBHN-QĐ-BNNMT (Đang HL) • PL I TT 67/2026 (Sắp HL 15/01/2027)', rows: plantRes.rows, totalLabel: `${fmt(plantRes.total)} đ` }
      : tab === 'harvest'
      ? { title: 'Dự toán Khai thác & Vận xuất gỗ rừng trồng', citation: 'Tham khảo Điều 13–14, PL VIII TT 67/2026/TT-BNNMT', rows: harvRes.rows, totalLabel: `${fmt(harvRes.total)} đ` }
      : tab === 'design'
      ? { title: 'Dự toán Thiết kế kỹ thuật – Công trình lâm sinh', citation: 'VBHN 75/2026/VBHN-QĐ-BNNMT & TT 67/2026/TT-BNNMT', rows: desRes.rows, totalLabel: `${fmt(desRes.total)} đ` }
      : tab === 'inventory'
      ? { title: 'Dự toán Điều tra, Kiểm kê & Diễn biến rừng', citation: 'VBHN 03/VBHN-BNNMT (HL 01/01/2026) & VBHN 06/VBHN-BNNMT', rows: invRes.rows, totalLabel: `${fmt(invRes.total)} đ` }
      : tab === 'allocate'
      ? { title: 'Dự toán Giao rừng & Cho thuê rừng', citation: 'TT 58/2025/TT-BNNMT (HL 27/11/2025) — Công thức Tngày, K6=1,25, P2/P3/P11/T2', rows: allocRes.rows, totalLabel: `${fmt(allocRes.total)} đ` }
      : tab === 'biodiversity'
      ? { title: 'Dự toán Quan trắc Loài nguy cấp & ĐDSH', citation: 'TT 60/2026/TT-BNNMT — Trần máy móc ≤ 5%, vật tư ≤ 5% công', rows: bioRes.rows, totalLabel: `${fmt(bioRes.total)} đ` }
      : { title: 'Ước tính Tín chỉ Các-bon rừng & MRV', citation: 'TT 31/2026/TT-BNNMT (HL 15/07/2026) & VBHN 02/VBHN-BNNMT', rows: carbRes.rows, totalLabel: `${fmt(carbRes.net)} đ (Ròng)` };

  const exportCsv = () => {
    const lines = [
      ['Hạng mục', 'Giá trị'],
      ...activeData.rows
    ].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','));
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Tinh_dinh_muc_${tab}.csv`;
    a.click();
    onTriggerToast?.(`Đã xuất bảng "${activeData.title}" ra Excel (.csv).`);
  };

  const printPdf = () => {
    const trs = activeData.rows
      .map(([k, v]) => `<tr><td style="padding:8px;border:1px solid #cbd5e1">${k}</td><td style="padding:8px;border:1px solid #cbd5e1;text-align:right;font-weight:bold">${v}</td></tr>`)
      .join('');
    const win = window.open('', '_blank', 'width=850,height=650');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${activeData.title}</title></head><body style="font-family:Times New Roman,serif;padding:28px"><h2 style="text-align:center;color:#0d3b2e">${activeData.title.toUpperCase()}</h2><p style="text-align:center"><i>Căn cứ tham khảo: ${activeData.citation}</i></p><table style="width:100%;border-collapse:collapse;margin-top:16px">${trs}</table><p style="margin-top:20px;font-size:12px;color:#475569"><i>Lưu ý: Số liệu mang tính ước tính sơ bộ. Khi lập hồ sơ dự toán chính thức, áp dụng đúng đơn giá nhân công và vật tư do UBND tỉnh ban hành.</i></p></body></html>`
    );
    win.document.close();
    setTimeout(() => win.print(), 300);
  };

  const tabs: { id: CalcTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'patrol', label: 'Tuần tra & BVR', icon: ShieldCheck },
    { id: 'planting', label: 'Rừng trồng & Chăm sóc', icon: Sprout },
    { id: 'harvest', label: 'Khai thác gỗ', icon: Axe },
    { id: 'design', label: 'Thiết kế kỹ thuật', icon: Compass },
    { id: 'inventory', label: 'Kiểm kê & GIS', icon: MapPin },
    { id: 'allocate', label: 'Giao & Thuê rừng', icon: FileCheck2 },
    { id: 'biodiversity', label: 'Quan trắc ĐDSH', icon: Binoculars },
    { id: 'carbon', label: 'Tín chỉ Các-bon', icon: Leaf }
  ];

  const normGroups = useMemo(() => {
    const s = new Set<string>(['Tất cả']);
    normDocs.forEach((d) => s.add(d.group));
    return Array.from(s);
  }, [normDocs]);

  const filteredNormDocs = useMemo(() => {
    const q = normSearch.trim().toLowerCase();
    return normDocs.filter((d) => {
      if (normGroup !== 'Tất cả' && d.group !== normGroup) return false;
      if (!q) return true;
      return (
        d.code.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.group.toLowerCase().includes(q) ||
        d.highlights.some((h) => h.text.toLowerCase().includes(q))
      );
    });
  }, [normDocs, normGroup, normSearch]);

  return (
    <div className="bg-gradient-to-br from-[#e6efe9] via-[#f2f6f3] to-[#ebe6da] min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* HEADER */}
        <div className="bg-gradient-to-r from-[#0a2e23] via-[#114637] to-[#1b6950] text-white rounded-3xl p-6 sm:p-8 shadow-lg border border-emerald-400/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-white/15 text-amber-200 px-3 py-1 rounded-full">
              <Calculator className="w-3.5 h-3.5" />
              Công cụ Kinh tế – Kỹ thuật Lâm nghiệp
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Hệ Thống Tính Định Mức &amp; Dự Toán Lâm Nghiệp
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
              Tổng hợp 8 mô-đun tính toán thực tiễn (gồm công thức chuẩn TT 58/2025, TT 60/2026, VBHN 75/2026, TT 31/2026, TT 67/2026) kèm Kho tra cứu {normDocs.length || 42} văn bản định mức BNN&amp;MT còn hiệu lực trích xuất trực tiếp từ PDF gốc.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={exportCsv}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow"
            >
              <Download className="w-4 h-4" /> Xuất Excel (.csv)
            </button>
            <button
              type="button"
              onClick={printPdf}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" /> In / Lưu PDF
            </button>
          </div>
        </div>

        {/* 6 TABS */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
                  active
                    ? 'bg-[#0d3b2e] text-white shadow-md'
                    : 'bg-white hover:bg-emerald-50 text-slate-700 border border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* WORKSPACE 2 CỘT */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* CỘT TRÁI: THÔNG SỐ ĐẦU VÀO */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">{activeData.title}</h2>
              <p className="text-xs text-[#16654c] font-semibold mt-0.5">{activeData.citation}</p>
            </div>

            {tab === 'patrol' && (
              <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Diện tích rừng (ha)</span>
                  <input type="number" min={0} value={patrolArea} onChange={(e) => setPatrolArea(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Định mức cơ bản (7,28–8,03)</span>
                  <input type="number" step="0.01" min={0} value={patrolNorm} onChange={(e) => setPatrolNorm(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Hệ số khoảng cách (Ki)</span>
                  <select value={patrolKi} onChange={(e) => setPatrolKi(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value={1.0}>1,00 — Gần / Thuận lợi</option>
                    <option value={1.05}>1,05 — Vùng xa / Khó khăn</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Hệ số nguồn gốc rừng (Kj)</span>
                  <select value={patrolKj} onChange={(e) => setPatrolKj(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value={1.0}>1,00 — Rừng trồng</option>
                    <option value={1.05}>1,05 — Rừng tự nhiên</option>
                  </select>
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-bold text-slate-700">Đơn giá ngày công (đ/công)</span>
                  <input type="number" step={10000} min={0} value={patrolUnit} onChange={(e) => setPatrolUnit(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
              </div>
            )}

            {tab === 'planting' && (
              <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Diện tích trồng rừng (ha)</span>
                  <input type="number" min={0} value={plantArea} onChange={(e) => setPlantArea(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Mật độ trồng (cây/ha)</span>
                  <select value={plantDensity} onChange={(e) => setPlantDensity(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value={1100}>1.100 cây/ha (3×3 m)</option>
                    <option value={1660}>1.660 cây/ha (2×3 m)</option>
                    <option value={2000}>2.000 cây/ha (2×2,5 m)</option>
                    <option value={2500}>2.500 cây/ha (2×2 m)</option>
                    <option value={3300}>3.300 cây/ha (1,5×2 m)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Tỷ lệ trồng dặm (%)</span>
                  <input type="number" min={0} max={50} value={plantReplantPct} onChange={(e) => setPlantReplantPct(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Cấp đất / Độ dốc</span>
                  <select value={plantSlopeFactor} onChange={(e) => setPlantSlopeFactor(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value={1.0}>Cấp I — Bằng/dốc nhẹ (1,00)</option>
                    <option value={1.1}>Cấp II — Dốc vừa (1,10)</option>
                    <option value={1.2}>Cấp III — Dốc mạnh/đá (1,20)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Đơn giá cây giống (đ/cây)</span>
                  <input type="number" step={100} min={0} value={seedlingPrice} onChange={(e) => setSeedlingPrice(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Số năm chăm sóc</span>
                  <input type="number" min={1} max={5} value={plantYears} onChange={(e) => setPlantYears(Math.max(1, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-bold text-slate-700">Đơn giá ngày công (đ/công)</span>
                  <input type="number" step={10000} min={0} value={plantUnit} onChange={(e) => setPlantUnit(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
              </div>
            )}

            {tab === 'harvest' && (
              <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Sản lượng gỗ khai thác (m³)</span>
                  <input type="number" min={0} value={harvVol} onChange={(e) => setHarvVol(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Loài / Nhóm gỗ</span>
                  <select value={harvType} onChange={(e) => setHarvType(e.target.value as 'keo' | 'thong' | 'golon')} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value="keo">Keo / Bạch đàn (0,55 công/m³)</option>
                    <option value="thong">Thông / Gỗ nhựa (0,65 công/m³)</option>
                    <option value="golon">Gỗ lớn / Bản địa (0,85 công/m³)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Cự ly vận xuất</span>
                  <select value={harvDist} onChange={(e) => setHarvDist(e.target.value as 'near' | 'mid' | 'far')} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value="near">Gần (&lt; 300 m, hệ số 1,00)</option>
                    <option value="mid">Trung bình (300–1.000 m, hệ số 1,15)</option>
                    <option value="far">Xa / dốc lớn (&gt; 1.000 m, hệ số 1,35)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Chi phí ca máy / vận xuất (đ/m³)</span>
                  <input type="number" step={10000} min={0} value={harvMachinePerM3} onChange={(e) => setHarvMachinePerM3(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-bold text-slate-700">Đơn giá ngày công (đ/công)</span>
                  <input type="number" step={10000} min={0} value={harvUnit} onChange={(e) => setHarvUnit(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
              </div>
            )}

            {tab === 'design' && (
              <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Diện tích thiết kế (ha)</span>
                  <input type="number" min={0} value={desArea} onChange={(e) => setDesArea(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Loại công trình lâm sinh</span>
                  <select value={desType} onChange={(e) => setDesType(e.target.value as 'trongmoi' | 'khoanhnuoi' | 'lamgiau' | 'pcccr')} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value="trongmoi">Thiết kế trồng rừng mới</option>
                    <option value="khoanhnuoi">Khoanh nuôi xúc tiến tái sinh</option>
                    <option value="lamgiau">Làm giàu / Nuôi dưỡng rừng</option>
                    <option value="pcccr">Công trình PCCCR (đường băng cản lửa)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Hệ số địa hình / phức tạp</span>
                  <select value={desFactor} onChange={(e) => setDesFactor(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value={1.0}>Địa hình trung bình (1,00)</option>
                    <option value={1.15}>Địa hình khó / chia cắt (1,15)</option>
                    <option value={1.25}>Núi cao / đi lại rất khó (1,25)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Đơn giá công kỹ thuật (đ/công)</span>
                  <input type="number" step={10000} min={0} value={desUnit} onChange={(e) => setDesUnit(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
              </div>
            )}

            {tab === 'inventory' && (
              <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Diện tích điều tra / kiểm kê (ha)</span>
                  <input type="number" min={0} value={invArea} onChange={(e) => setInvArea(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Số lượng ô tiêu chuẩn (OTC)</span>
                  <input type="number" min={0} value={invPlots} onChange={(e) => setInvPlots(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Độ phức tạp trạng thái rừng</span>
                  <select value={invComplex} onChange={(e) => setInvComplex(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value={1.0}>Rừng trồng / thuần loài (1,00)</option>
                    <option value={1.15}>Rừng tự nhiên lá rộng (1,15)</option>
                    <option value={1.3}>Rừng đặc dụng / đa dạng cao (1,30)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Đơn giá công kỹ sư (đ/công)</span>
                  <input type="number" step={10000} min={0} value={invUnit} onChange={(e) => setInvUnit(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
              </div>
            )}

            {tab === 'allocate' && (
              <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Diện tích giao / cho thuê (ha)</span>
                  <input type="number" min={0} value={allocArea} onChange={(e) => setAllocArea(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Loại rừng lập ÔTC</span>
                  <select value={allocForestType} onChange={(e) => setAllocForestType(e.target.value as 'natural' | 'planted')} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value="natural">Rừng tự nhiên (1%–2% diện tích)</option>
                    <option value="planted">Rừng trồng (tối thiểu 2% diện tích)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Lương cơ sở LCS (đ/tháng)</span>
                  <input type="number" step={10000} min={0} value={allocLcs} onChange={(e) => setAllocLcs(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Hệ số lương (K1)</span>
                  <input type="number" step={0.1} min={0} value={allocK1} onChange={(e) => setAllocK1(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Phụ cấp lưu động / độc hại (K2)</span>
                  <input type="number" step={0.05} min={0} value={allocK2} onChange={(e) => setAllocK2(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Phụ cấp khu vực (K3)</span>
                  <input type="number" step={0.05} min={0} value={allocK3} onChange={(e) => setAllocK3(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Hệ số BH/KPCĐ (K4)</span>
                  <input type="number" step={0.005} min={0} value={allocK4} onChange={(e) => setAllocK4(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Hệ số khó khăn địa hình (K5)</span>
                  <input type="number" step={0.05} min={1} value={allocK5} onChange={(e) => setAllocK5(Math.max(1, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Số ngày công ngoại nghiệp (K6=1,25)</span>
                  <input type="number" min={0} value={allocDaysField} onChange={(e) => setAllocDaysField(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Số ngày công nội nghiệp (K6=1,0)</span>
                  <input type="number" min={0} value={allocDaysOffice} onChange={(e) => setAllocDaysOffice(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
              </div>
            )}

            {tab === 'biodiversity' && (
              <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Số tuyến / điểm / OTC quan trắc</span>
                  <input type="number" min={0} value={bioRoutes} onChange={(e) => setBioRoutes(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Ngày công / tuyến (điểm)</span>
                  <input type="number" step={0.5} min={0} value={bioDaysPerRoute} onChange={(e) => setBioDaysPerRoute(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Số điểm bẫy ảnh / âm sinh học</span>
                  <input type="number" min={0} value={bioTrapCount} onChange={(e) => setBioTrapCount(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Đơn giá ngày công kỹ thuật (đ/công)</span>
                  <input type="number" step={10000} min={0} value={bioUnit} onChange={(e) => setBioUnit(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
              </div>
            )}

            {tab === 'carbon' && (
              <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Diện tích rừng tham gia (ha)</span>
                  <input type="number" min={0} value={carbArea} onChange={(e) => setCarbArea(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Suất hấp thụ (tấn CO₂e/ha/năm)</span>
                  <select value={carbRate} onChange={(e) => setCarbRate(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                    <option value={4.5}>Rừng nghèo / phục hồi (4,5)</option>
                    <option value={6.5}>Rừng tự nhiên TB / Keo (6,5)</option>
                    <option value={9.0}>Rừng tự nhiên giàu / Thông (9,0)</option>
                    <option value={12.0}>Rừng ngập mặn (12,0)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Chu kỳ tính tín chỉ (năm)</span>
                  <input type="number" min={1} max={30} value={carbYears} onChange={(e) => setCarbYears(Math.max(1, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Giá tham chiếu (đ/tấn CO₂e)</span>
                  <input type="number" step={10000} min={0} value={carbPrice} onChange={(e) => setCarbPrice(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-bold text-slate-700">Tỷ lệ chi phí đo đạc MRV &amp; thẩm định (%)</span>
                  <input type="number" min={0} max={40} value={carbMrvPct} onChange={(e) => setCarbMrvPct(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                Kết quả mang tính tham khảo, ước tính nhanh. Khi lập hồ sơ dự toán chính thức trình duyệt, cần áp dụng đúng định mức hiện hành và đơn giá nhân công/vật tư do UBND tỉnh ban hành.
              </span>
            </div>
          </div>

          {/* CỘT PHẢI: KẾT QUẢ DỰ TOÁN */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="bg-gradient-to-r from-[#0d3b2e] to-[#1b6950] text-white rounded-2xl p-5 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                  Tổng giá trị dự kiến
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-amber-300 mt-1">
                  {activeData.totalLabel}
                </div>
              </div>
              <Calculator className="w-10 h-10 text-emerald-300/60 shrink-0" />
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {activeData.rows.map(([label, val], idx) => (
                <div
                  key={label}
                  className={`px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm ${
                    idx === activeData.rows.length - 1 ? 'bg-emerald-50/70 font-extrabold text-[#0d3b2e]' : 'bg-white text-slate-700'
                  }`}
                >
                  <span>{label}</span>
                  <span className="font-bold text-right shrink-0">{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* KHO TỔNG HỢP TẤT CẢ ĐỊNH MỨC TỪ VĂN BẢN BNN&MT */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#16654c]">
                <BookOpen className="w-3.5 h-3.5" />
                Đồng bộ tự động từ kho văn bản Bộ NN&amp;MT (đã loại bỏ văn bản hết hiệu lực)
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
                Danh mục đầy đủ {normDocs.length} văn bản định mức kinh tế – kỹ thuật hiện có
              </h2>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={normSearch}
                onChange={(e) => setNormSearch(e.target.value)}
                placeholder="Tìm số hiệu, nội dung định mức..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#16654c]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {normGroups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setNormGroup(g)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                  normGroup === g
                    ? 'bg-[#16654c] text-white'
                    : 'bg-slate-100 hover:bg-emerald-50 text-slate-700'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-3.5">
            {filteredNormDocs.map((doc) => {
              const badge =
                doc.effectiveStatus === 'active'
                  ? 'bg-emerald-100 text-emerald-900'
                  : doc.effectiveStatus === 'upcoming'
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-slate-100 text-slate-700';
              const badgeLabel =
                doc.effectiveStatus === 'active'
                  ? `Còn HL${doc.effectiveDateRaw ? ` (${doc.effectiveDateRaw})` : ''}`
                  : doc.effectiveStatus === 'upcoming'
                  ? `Sắp HL (${doc.effectiveDateRaw || doc.effectiveDate})`
                  : 'Xem ngày HL trong PDF';
              return (
                <article
                  key={doc.id}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-[#24a77e] transition bg-slate-50/50 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[#0d3b2e] text-white text-[11px] font-bold">
                        {doc.code}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${badge}`}>
                        {badgeLabel}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-semibold">
                        {doc.group}
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                      {doc.title}
                    </h3>
                    {doc.highlights.length > 0 && (
                      <ul className="space-y-1 pt-1 text-[11px] text-slate-700">
                        {doc.highlights.slice(0, 3).map((hl, idx) => (
                          <li key={idx} className="leading-relaxed">
                            <span className="font-bold text-[#16654c]">Tr.{hl.page}:</span> {hl.text}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center gap-3 text-[11px] font-bold">
                    {doc.fileUrl && (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#16654c] hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" /> Tải PDF gốc
                      </a>
                    )}
                    {doc.detailUrl && (
                      <a
                        href={doc.detailUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Nguồn mae.gov.vn
                      </a>
                    )}
                    {doc.hasFullText && (
                      <span className="text-slate-500 font-normal ml-auto">
                        Đã đọc {doc.pageCount} trang
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
            {filteredNormDocs.length === 0 && (
              <div className="md:col-span-2 text-center py-8 text-xs text-slate-500">
                Không tìm thấy văn bản định mức phù hợp từ khóa "{normSearch}".
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
