import React, { useState, useMemo } from 'react';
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
  Info
} from 'lucide-react';

type CalcTab = 'patrol' | 'planting' | 'harvest' | 'design' | 'inventory' | 'carbon';

const fmt = (n: number) => Math.round(n).toLocaleString('vi-VN');
const fmtDec = (n: number) => (Math.round(n * 100) / 100).toLocaleString('vi-VN');

export default function ForestryNormCalculator({
  onTriggerToast
}: {
  onTriggerToast?: (msg: string) => void;
}) {
  const [tab, setTab] = useState<CalcTab>('patrol');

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

  // 6. Tín chỉ Các-bon rừng & MRV (NĐ 180/2026 & TT 31/2026)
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

  // Tính toán 6: Tín chỉ Các-bon rừng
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
      ? { title: 'Dự toán Tuần tra & Bảo vệ rừng', citation: 'Phụ lục VII TT 67/2026/TT-BNNMT', rows: patrolRes.rows, totalLabel: `${fmt(patrolRes.total)} đ` }
      : tab === 'planting'
      ? { title: 'Dự toán Trồng rừng & Chăm sóc rừng trồng', citation: 'Tham khảo TT 21/2023 & TT 67/2026/TT-BNNMT', rows: plantRes.rows, totalLabel: `${fmt(plantRes.total)} đ` }
      : tab === 'harvest'
      ? { title: 'Dự toán Khai thác & Vận xuất gỗ rừng trồng', citation: 'Tham khảo định mức khai thác lâm sản', rows: harvRes.rows, totalLabel: `${fmt(harvRes.total)} đ` }
      : tab === 'design'
      ? { title: 'Dự toán Thiết kế kỹ thuật – Công trình lâm sinh', citation: 'Tham khảo TT 15/2019, TT 21/2023 & TT 67/2026', rows: desRes.rows, totalLabel: `${fmt(desRes.total)} đ` }
      : tab === 'inventory'
      ? { title: 'Dự toán Điều tra, Kiểm kê & Diễn biến rừng', citation: 'Tham khảo TT 05/2024, TT 11/2024, TT 43/2026', rows: invRes.rows, totalLabel: `${fmt(invRes.total)} đ` }
      : { title: 'Ước tính Tín chỉ Các-bon rừng & MRV', citation: 'Tham khảo NĐ 180/2026/NĐ-CP & TT 31/2026/TT-BNNMT', rows: carbRes.rows, totalLabel: `${fmt(carbRes.net)} đ (Ròng)` };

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
    { id: 'carbon', label: 'Tín chỉ Các-bon', icon: Leaf }
  ];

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
              Tổng hợp 6 mô-đun tính toán thực tiễn: Tuần tra bảo vệ rừng, Trồng rừng &amp; chăm sóc, Khai thác gỗ, Thiết kế kỹ thuật lâm sinh, Kiểm kê &amp; bản đồ GIS, và Tín chỉ Các-bon rừng.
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
      </div>
    </div>
  );
}
