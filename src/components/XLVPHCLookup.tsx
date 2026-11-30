import React, { useState, useMemo } from 'react';
import {
  Scale,
  Search,
  ShieldCheck,
  ListChecks,
  AlertOctagon,
  FileText,
  Bot,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  User,
  Building2,
  Printer,
  Send,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  X
} from 'lucide-react';
import {
  ND146_ARTICLES,
  AUTHORITY_FORCES,
  PROCEDURE_STEPS_12,
  CRIMINAL_ARTICLES,
  FORM01_SECTIONS,
  ViolationArticle
} from '../data/xlvphcData';

type SubTab = 'lookup' | 'authority' | 'procedure' | 'criminal' | 'docs' | 'assistant';

interface CalcResult {
  citation: string;
  minIndividual: number;
  maxIndividual: number;
  multiplierNote: string | null;
  supplementary: string;
  remediation: string;
  criminalTriggered: boolean;
  criminalReason: string;
}

function formatVND(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ đồng`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu đồng`;
  }
  return `${amount.toLocaleString('vi-VN')} đồng`;
}

function calculatePenalty(
  art: ViolationArticle,
  inputs: {
    forestType: string;
    productType: string;
    areaM2: number;
    volumeM3: number;
    valueVnd: number;
    weightKg: number;
    animalCount: number;
    clauseIdx: number;
  }
): CalcResult {
  if (art.inputType === 'clause_select' && art.clauseOptions) {
    const chosen = art.clauseOptions[inputs.clauseIdx] || art.clauseOptions[0];
    return {
      citation: chosen.citation,
      minIndividual: chosen.minFine,
      maxIndividual: chosen.maxFine,
      multiplierNote: null,
      supplementary: chosen.supplementary,
      remediation: chosen.remediation,
      criminalTriggered: false,
      criminalReason: 'Chưa đến ngưỡng chuyển hồ sơ hình sự (xem xét tái phạm nếu đã bị xử phạt VPHC).'
    };
  }

  const isNatural = inputs.forestType.toLowerCase().includes('tự nhiên');
  const isSpecial = inputs.forestType.toLowerCase().includes('đặc dụng');
  const isProtection = inputs.forestType.toLowerCase().includes('phòng hộ');

  // Điều 10 (Lấn, chiếm) & Điều 23 (Phá rừng) & Điều 20 (Cháy rừng)
  if (art.inputType === 'area_forest' || art.inputType === 'deforestation' || art.inputType === 'fire_damage') {
    const area = Math.max(0, inputs.areaM2);
    const val = Math.max(0, inputs.valueVnd);
    let minF = 1_000_000;
    let maxF = 3_000_000;
    let point = 'điểm a, khoản 1';

    if (area > 3000) {
      minF = 100_000_000;
      maxF = 200_000_000;
      point = 'khoản 5';
    } else if (area > 1500) {
      minF = 50_000_000;
      maxF = 100_000_000;
      point = 'khoản 4';
    } else if (area > 1000) {
      minF = 25_000_000;
      maxF = 50_000_000;
      point = 'khoản 3';
    } else if (area > 500) {
      minF = 10_000_000;
      maxF = 25_000_000;
      point = 'điểm b, khoản 2';
    } else if (area > 200) {
      minF = 5_000_000;
      maxF = 10_000_000;
      point = 'điểm a, khoản 2';
    }

    let mult = 1;
    let multNote: string | null = null;
    if (isNatural) {
      mult = 2;
      multNote = `Rừng tự nhiên: mức phạt tiền gấp 2 lần so với rừng trồng (Điều ${art.articleNum} NĐ 146/2026/NĐ-CP).`;
    } else if (isSpecial) {
      mult = 1.5;
      multNote = 'Rừng đặc dụng: áp dụng hệ số tăng nặng theo loại rừng.';
    } else if (isProtection) {
      mult = 1.25;
      multNote = 'Rừng phòng hộ: áp dụng khung tăng nặng theo loại rừng.';
    }

    const finalMin = Math.min(500_000_000, Math.round(minF * mult));
    const finalMax = Math.min(500_000_000, Math.round(maxF * mult));

    const crimThresholdArea = isSpecial ? 1000 : isProtection ? 3000 : 5000;
    const criminalTriggered =
      (art.articleNum === 23 || art.articleNum === 20 || area >= crimThresholdArea) &&
      (area >= crimThresholdArea || val >= 50_000_000);

    return {
      citation: `${point}, Điều ${art.articleNum}, NĐ 146/2026/NĐ-CP`,
      minIndividual: finalMin,
      maxIndividual: finalMax,
      multiplierNote: multNote,
      supplementary: art.baseSupplementary,
      remediation: art.baseRemediation,
      criminalTriggered,
      criminalReason: criminalTriggered
        ? `CẢNH BÁO HÌNH SỰ: Diện tích (${area.toLocaleString('vi-VN')} m²) hoặc thiệt hại (${formatVND(val)}) đạt/vượt ngưỡng Điều 243 BLHS (SX ≥ 5.000 m², PH ≥ 3.000 m², ĐD ≥ 1.000 m²). Cần chuyển hồ sơ cơ quan điều tra!`
        : `Chưa đến ngưỡng chuyển hồ sơ hình sự (ngưỡng ${art.forestOptions?.[0] ? inputs.forestType : 'rừng'}: ≥ ${crimThresholdArea.toLocaleString('vi-VN')} m²).`
    };
  }

  // Điều 24: Động vật rừng
  if (art.inputType === 'wildlife') {
    const isIB = inputs.productType.includes('IB');
    const isIIB = inputs.productType.includes('IIB');
    const val = Math.max(0, inputs.valueVnd);
    const count = Math.max(0, inputs.animalCount);

    let minF = 1_000_000;
    let maxF = 5_000_000;
    let point = 'khoản 1';

    if (isIB) {
      minF = 150_000_000;
      maxF = 300_000_000;
      point = 'khoản 6';
    } else if (isIIB) {
      minF = 25_000_000;
      maxF = 70_000_000;
      point = 'khoản 4';
    } else if (val >= 15_000_000) {
      minF = 15_000_000;
      maxF = 25_000_000;
      point = 'khoản 3';
    }

    const criminalTriggered = (isIB && count >= 1) || (isIIB && val >= 150_000_000);
    return {
      citation: `${point}, Điều 24, NĐ 146/2026/NĐ-CP`,
      minIndividual: minF,
      maxIndividual: maxF,
      multiplierNote: isIB
        ? 'Động vật rừng Nhóm IB: mức xử phạt hành chính kịch khung hoặc chuyển khởi tố hình sự ngay.'
        : null,
      supplementary: art.baseSupplementary,
      remediation: art.baseRemediation,
      criminalTriggered,
      criminalReason: criminalTriggered
        ? 'CẢNH BÁO HÌNH SỰ: Vi phạm động vật Nhóm IB (≥ 1 cá thể, Điều 244 BLHS) hoặc Nhóm IIB trị giá ≥ 150 triệu đồng (Điều 234 BLHS).'
        : 'Chưa đến ngưỡng chuyển hồ sơ hình sự (lưu ý kiểm tra tiền sự tái phạm).'
    };
  }

  // Điều 15, 16, 25, 26: Gỗ & Lâm sản theo m³ / giá trị / kg
  const vol = Math.max(0, inputs.volumeM3);
  const val = Math.max(0, inputs.valueVnd);
  const kg = Math.max(0, inputs.weightKg);
  const isIA = inputs.productType.includes('IA') || inputs.productType.includes('IB');
  const isIIA = inputs.productType.includes('IIA') || inputs.productType.includes('IIB');

  let minF = 1_000_000;
  let maxF = 5_000_000;
  let point = 'khoản 1';

  if (isIA || vol >= 10 || val >= 100_000_000 || kg >= 2) {
    minF = 50_000_000;
    maxF = 100_000_000;
    point = 'khoản 5';
  } else if (isIIA || vol >= 5 || val >= 50_000_000) {
    minF = 25_000_000;
    maxF = 50_000_000;
    point = 'khoản 4';
  } else if (vol >= 2 || val >= 20_000_000) {
    minF = 10_000_000;
    maxF = 25_000_000;
    point = 'khoản 3';
  } else if (vol >= 0.5 || val >= 5_000_000) {
    minF = 5_000_000;
    maxF = 10_000_000;
    point = 'khoản 2';
  }

  const multNote = isNatural
    ? 'Khai thác tại rừng tự nhiên: mức phạt áp dụng khung tăng nặng theo Điều 16 NĐ 146/2026/NĐ-CP.'
    : null;

  const crimVolThreshold = isIA ? 1 : isIIA ? 5 : isNatural ? 10 : 20;
  const criminalTriggered = vol >= crimVolThreshold || val >= 100_000_000 || kg >= 2;

  return {
    citation: `${point}, Điều ${art.articleNum}, NĐ 146/2026/NĐ-CP`,
    minIndividual: minF,
    maxIndividual: maxF,
    multiplierNote: multNote,
    supplementary: art.baseSupplementary,
    remediation: art.baseRemediation,
    criminalTriggered,
    criminalReason: criminalTriggered
      ? `CẢNH BÁO HÌNH SỰ: Khối lượng (${vol} m³) / trọng lượng (${kg} kg) / trị giá (${formatVND(val)}) đạt ngưỡng chuyển cơ quan điều tra theo Điều 232 / 244 BLHS.`
      : `Chưa đến ngưỡng chuyển hồ sơ hình sự (ngưỡng gỗ nhóm chọn: ≥ ${crimVolThreshold} m³).`
  };
}

export default function XLVPHCLookup({
  onTriggerToast
}: {
  onTriggerToast?: (msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<SubTab>('lookup');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<ViolationArticle | null>(null);

  // Inputs máy tính mức phạt
  const [subjectType, setSubjectType] = useState<'individual' | 'organization'>('individual');
  const [forestType, setForestType] = useState('Rừng sản xuất (rừng trồng)');
  const [productType, setProductType] = useState('Gỗ thông thường');
  const [areaM2, setAreaM2] = useState('350');
  const [volumeM3, setVolumeM3] = useState('1.5');
  const [valueVnd, setValueVnd] = useState('10000000');
  const [weightKg, setWeightKg] = useState('0');
  const [animalCount, setAnimalCount] = useState('1');
  const [clauseIdx, setClauseIdx] = useState(0);
  const [calcResult, setCalcResult] = useState<CalcResult | null>(null);

  // Accordions
  const [openForceIdx, setOpenForceIdx] = useState<number | null>(0);
  const [openCrimIdx, setOpenCrimIdx] = useState<number | null>(0);
  const [openFormIdx, setOpenFormIdx] = useState<number | null>(0);

  // Trợ lý báo cáo vi phạm
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantMessages, setAssistantMessages] = useState<
    { role: 'user' | 'bot'; text: string }[]
  >([]);

  const filteredSidebarArticles = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return [];
    return ND146_ARTICLES.filter(
      (a) =>
        `điều ${a.articleNum}`.includes(q) ||
        a.title.toLowerCase().includes(q) ||
        a.shortDesc.toLowerCase().includes(q)
    );
  }, [sidebarSearch]);

  const openArticleCalculator = (art: ViolationArticle) => {
    setSelectedArticle(art);
    setSubTab('lookup');
    setCalcResult(null);
    setClauseIdx(0);
    if (art.forestOptions && art.forestOptions.length > 0) {
      setForestType(art.forestOptions[0]);
    }
    if (art.productOptions && art.productOptions.length > 0) {
      setProductType(art.productOptions[0]);
    }
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedArticle) return;
    const res = calculatePenalty(selectedArticle, {
      forestType,
      productType,
      areaM2: Number(areaM2) || 0,
      volumeM3: Number(volumeM3) || 0,
      valueVnd: Number(valueVnd) || 0,
      weightKg: Number(weightKg) || 0,
      animalCount: Number(animalCount) || 0,
      clauseIdx
    });
    setCalcResult(res);
  };

  const exportPenaltyPDF = () => {
    if (!selectedArticle || !calcResult) return;
    const isOrg = subjectType === 'organization';
    const mult = isOrg ? 2 : 1;
    const cap = isOrg ? 1_000_000_000 : 500_000_000;
    const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Phiếu Tra Cứu XLVPHC - Điều ${selectedArticle.articleNum}</title>
<style>body{font-family:"Times New Roman",serif;font-size:13pt;padding:24px;line-height:1.5}h1{font-size:15pt;text-align:center}table{width:100%;border-collapse:collapse;margin-top:12px}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left}</style></head>
<body>
  <h1>PHIẾU TRA CỨU MỨC XỬ PHẠT VI PHẠM HÀNH CHÍNH LÂM NGHIỆP</h1>
  <p style="text-align:center;font-style:italic">Căn cứ Nghị định 146/2026/NĐ-CP (Hiệu lực từ 25/6/2026)</p>
  <table>
    <tr><th>Hành vi vi phạm</th><td><strong>Điều ${selectedArticle.articleNum}: ${selectedArticle.title}</strong></td></tr>
    <tr><th>Điều khoản áp dụng</th><td>${calcResult.citation}</td></tr>
    <tr><th>Đối tượng vi phạm</th><td>${isOrg ? 'Tổ chức (mức phạt ×2)' : 'Cá nhân'}</td></tr>
    <tr><th>Khung tiền phạt</th><td><strong>${formatVND(calcResult.minIndividual * mult)} – ${formatVND(calcResult.maxIndividual * mult)}</strong> (Trần HC: ${formatVND(cap)})</td></tr>
    <tr><th>Hình thức phạt bổ sung</th><td>${calcResult.supplementary}</td></tr>
    <tr><th>Biện pháp khắc phục hậu quả</th><td>${calcResult.remediation}</td></tr>
    <tr><th>Đánh giá ngưỡng hình sự</th><td>${calcResult.criminalReason}</td></tr>
  </table>
</body></html>`;
    const win = window.open('', '_blank', 'width=850,height=700');
    if (!win) {
      onTriggerToast?.('Trình duyệt đang chặn cửa sổ bật lên (Popup).');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const handleAssistantAsk = (customQ?: string) => {
    const q = (customQ ?? assistantInput).trim();
    if (!q) return;
    if (!customQ) setAssistantInput('');

    const low = q.toLowerCase();
    let reply = '';
    if (low.includes('chặt') || low.includes('phá') || low.includes('phòng hộ')) {
      reply =
        '1. Hành vi chặt phá cây rừng trong rừng phòng hộ thuộc **Điều 16** (Khai thác rừng tự nhiên trái phép) hoặc **Điều 23** (Phá rừng) NĐ 146/2026/NĐ-CP.\n2. Hành động ngay: Ngăn chặn hành vi, giữ nguyên hiện trường, đo diện tích (m²) / khối lượng gỗ (m³), lập Biên bản VPHC theo Mẫu số 01 (NĐ 190/2025/NĐ-CP).\n3. Lưu ý hình sự: Rừng phòng hộ bị phá từ 3.000 m² trở lên hoặc khai thác gỗ thông thường từ 7 m³ (rừng tự nhiên) sẽ chuyển cơ quan điều tra theo Điều 243 hoặc Điều 232 BLHS.';
    } else if (low.includes('bẫy') || low.includes('thú') || low.includes('động vật')) {
      reply =
        '1. Hành vi đặt bẫy, săn bắt động vật rừng trái phép thuộc **Điều 24** (Vi phạm bảo vệ động vật rừng) NĐ 146/2026/NĐ-CP.\n2. Xử lý: Thu giữ bẫy, kiểm tra cá thể mắc bẫy (xác định thuộc Nhóm IB, IIB hay thông thường). Nếu thuộc Nhóm IB (chỉ cần 01 cá thể) phải chuyển hồ sơ hình sự ngay theo **Điều 244 BLHS**.';
    } else if (low.includes('biên bản')) {
      reply =
        'Hướng dẫn lập Biên bản VPHC theo **Mẫu số 01 (NĐ 190/2025/NĐ-CP)** & **Điều 58 Luật XLVPHC**:\n• Ghi chính xác giờ, địa điểm (tiểu khu/khoảnh/lô), mô tả hành vi, diện tích/khối lượng tang vật.\n• Nếu khung phạt tối đa từ 15 triệu đồng (Cá nhân) hoặc 30 triệu đồng (Tổ chức) trở lên, phải ghi rõ quyền giải trình trong 05 ngày làm việc (Điều 61 Luật XLVPHC).\n• Xem chi tiết 10 mục hướng dẫn tại tab **Tài liệu tham khảo**.';
    } else {
      const matched = ND146_ARTICLES.filter(
        (a) => a.title.toLowerCase().includes(low) || a.shortDesc.toLowerCase().includes(low)
      ).slice(0, 3);
      reply =
        matched.length > 0
          ? `Các điều khoản liên quan trong NĐ 146/2026/NĐ-CP:\n${matched
              .map((m) => `• **Điều ${m.articleNum}: ${m.title}** — ${m.shortDesc}`)
              .join('\n')}\n\nBạn có thể vào tab **Tra cứu mức phạt** để tính khung phạt chi tiết.`
          : 'Vui lòng mô tả rõ hành vi (VD: lấn chiếm đất rừng, khai thác gỗ trái phép, vận chuyển lâm sản, gây cháy rừng, săn bắt động vật) để hệ thống đối chiếu đúng Điều 10–27 NĐ 146/2026/NĐ-CP.';
    }

    setAssistantMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'bot', text: reply }]);
  };

  const menuTabs: { id: SubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'lookup', label: 'Tra cứu mức phạt', icon: Scale },
    { id: 'authority', label: 'Thẩm quyền xử phạt', icon: ShieldCheck },
    { id: 'procedure', label: 'Quy trình xử lý', icon: ListChecks },
    { id: 'criminal', label: 'Chuyển hình sự', icon: AlertOctagon },
    { id: 'docs', label: 'Tài liệu tham khảo', icon: FileText },
    { id: 'assistant', label: 'Trợ lý báo cáo vi phạm', icon: Bot }
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* HEADER XLVPHC */}
      <div className="bg-gradient-to-r from-[#16654c] via-[#1b7a5c] to-[#24a77e] text-white rounded-3xl p-5 sm:p-6 mb-5 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider bg-white/15 text-amber-200 px-3 py-1 rounded-full mb-2">
            <Scale className="w-3.5 h-3.5" />
            Nghị định 146/2026/NĐ-CP • Hiệu lực 25/6/2026
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Tra Cứu Xử Phạt Vi Phạm Hành Chính Lĩnh Vực Lâm Nghiệp
          </h1>
        </div>
        <a
          href="https://vanban.chinhphu.vn/?pageid=27160&docid=218024"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold border border-white/25 transition shrink-0"
        >
          Văn bản gốc Chính phủ <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* BỐ CỤC SIDEBAR TRÁI + NỘI DUNG PHẢI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* SIDEBAR TRÁI */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4 lg:sticky lg:top-16">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Tìm hành vi vi phạm..."
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
            />
            {sidebarSearch && (
              <button
                onClick={() => setSidebarSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {sidebarSearch.trim() ? (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Kết quả ({filteredSidebarArticles.length})
              </div>
              {filteredSidebarArticles.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">Không tìm thấy điều khoản phù hợp.</p>
              ) : (
                filteredSidebarArticles.map((art) => (
                  <button
                    key={art.id}
                    onClick={() => openArticleCalculator(art)}
                    className="w-full text-left p-2.5 rounded-xl bg-emerald-50/70 hover:bg-emerald-100 border border-emerald-200 text-xs transition"
                  >
                    <div className="font-bold text-[#16654c]">Điều {art.articleNum}</div>
                    <div className="text-slate-700 font-medium">{art.title}</div>
                  </button>
                ))
              )}
            </div>
          ) : (
            <nav className="space-y-1">
              {menuTabs.map((t) => {
                const Icon = t.icon;
                const active = subTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSubTab(t.id);
                      if (t.id === 'lookup') setSelectedArticle(null);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                      active
                        ? 'bg-[#24a77e] text-white shadow-sm'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </aside>

        {/* NỘI DUNG CHÍNH */}
        <div className="lg:col-span-9 space-y-5">
          {/* A. TRA CỨU MỨC PHẠT */}
          {subTab === 'lookup' && !selectedArticle && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-3.5">
                {ND146_ARTICLES.map((art) => (
                  <div
                    key={art.id}
                    onClick={() => openArticleCalculator(art)}
                    className="bg-white rounded-2xl border border-slate-200 hover:border-[#24a77e] hover:shadow-md p-4 transition cursor-pointer flex items-start justify-between gap-3 group"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#24a77e]/15 text-[#16654c] font-bold text-xs">
                          Điều {art.articleNum}
                        </span>
                        <span className="text-[11px] text-slate-500">{art.category}</span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base group-hover:text-[#24a77e] transition">
                        {art.title}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{art.shortDesc}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#24a77e] shrink-0 mt-1" />
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-3 gap-3.5">
                <button
                  onClick={() => setSubTab('authority')}
                  className="bg-white border border-slate-200 hover:border-[#24a77e] rounded-2xl p-4 text-left transition"
                >
                  <div className="font-bold text-sm text-[#16654c]">Thẩm quyền xử phạt</div>
                  <div className="text-xs text-slate-500 mt-0.5">Tra theo 9 lực lượng &amp; chức danh</div>
                </button>
                <button
                  onClick={() => setSubTab('procedure')}
                  className="bg-white border border-slate-200 hover:border-[#24a77e] rounded-2xl p-4 text-left transition"
                >
                  <div className="font-bold text-sm text-[#16654c]">Quy trình xử lý</div>
                  <div className="text-xs text-slate-500 mt-0.5">12 bước từ A–Z (NĐ 190/2025)</div>
                </button>
                <button
                  onClick={() => setSubTab('criminal')}
                  className="bg-white border border-slate-200 hover:border-rose-400 rounded-2xl p-4 text-left transition"
                >
                  <div className="font-bold text-sm text-rose-700">Chuyển hình sự</div>
                  <div className="text-xs text-slate-500 mt-0.5">BLHS 2015 sửa đổi 2017</div>
                </button>
              </div>
            </div>
          )}

          {/* CHI TIẾT MÁY TÍNH MỨC PHẠT TỪNG ĐIỀU */}
          {subTab === 'lookup' && selectedArticle && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#24a77e]/15 text-[#16654c] text-xs font-extrabold">
                    Điều {selectedArticle.articleNum} • NĐ 146/2026/NĐ-CP
                  </span>
                  <button
                    onClick={() => setSelectedArticle(null)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-[#24a77e]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Quay lại danh sách hành vi
                  </button>
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">{selectedArticle.title}</h2>
                <p className="text-xs sm:text-sm text-slate-600">{selectedArticle.shortDesc}</p>
              </div>

              {/* FORM THÔNG SỐ VI PHẠM */}
              <form
                onSubmit={handleCalculate}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Thông số vi phạm
                </div>

                {selectedArticle.inputType === 'clause_select' && selectedArticle.clauseOptions ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Nhóm hành vi (Khoản)
                    </label>
                    <select
                      value={clauseIdx}
                      onChange={(e) => setClauseIdx(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      {selectedArticle.clauseOptions.map((c, idx) => (
                        <option key={idx} value={idx}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {selectedArticle.forestOptions && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Loại rừng</label>
                        <select
                          value={forestType}
                          onChange={(e) => setForestType(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                        >
                          {selectedArticle.forestOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {selectedArticle.productOptions && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Nhóm lâm sản / Động vật
                        </label>
                        <select
                          value={productType}
                          onChange={(e) => setProductType(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                        >
                          {selectedArticle.productOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {(selectedArticle.inputType === 'area_forest' ||
                      selectedArticle.inputType === 'deforestation' ||
                      selectedArticle.inputType === 'fire_damage') && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Diện tích vi phạm (m²)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={areaM2}
                          onChange={(e) => setAreaM2(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                        />
                      </div>
                    )}

                    {(selectedArticle.inputType === 'timber_volume' ||
                      selectedArticle.inputType === 'transport') && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Khối lượng gỗ (m³)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={volumeM3}
                          onChange={(e) => setVolumeM3(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                        />
                      </div>
                    )}

                    {selectedArticle.inputType === 'transport' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Trọng lượng ngà voi / sừng tê giác (kg)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={weightKg}
                          onChange={(e) => setWeightKg(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                        />
                      </div>
                    )}

                    {selectedArticle.inputType === 'wildlife' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Số cá thể (nếu là Nhóm IB)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={animalCount}
                          onChange={(e) => setAnimalCount(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Giá trị tang vật / thiệt hại (đồng)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="100000"
                        value={valueVnd}
                        onChange={(e) => setValueVnd(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>
                )}

                {/* ĐỐI TƯỢNG VI PHẠM */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setSubjectType('individual')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                        subjectType === 'individual' ? 'bg-white text-[#16654c] shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      <User className="w-3.5 h-3.5" />
                      Cá nhân
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubjectType('organization')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                        subjectType === 'organization' ? 'bg-white text-[#16654c] shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      Tổ chức (×2)
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#24a77e] hover:bg-[#16654c] text-white text-sm font-bold shadow-sm transition"
                  >
                    Tra cứu mức xử phạt
                  </button>
                </div>
              </form>

              {/* KẾT QUẢ TÍNH TOÁN */}
              {calcResult && (
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <button
                      onClick={exportPenaltyPDF}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold shadow-sm"
                    >
                      <Printer className="w-4 h-4" />
                      Xuất PDF Phiếu tra cứu
                    </button>
                  </div>

                  {/* XỬ PHẠT HÀNH CHÍNH */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#16654c]">
                        XỬ PHẠT HÀNH CHÍNH
                      </span>
                      <span className="text-xs font-bold bg-emerald-50 text-[#16654c] border border-emerald-200 px-3 py-1 rounded-lg">
                        {calcResult.citation}
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div
                        className={`p-4 rounded-xl border ${
                          subjectType === 'individual'
                            ? 'bg-emerald-50/80 border-emerald-400'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                          <span>Cá nhân</span>
                          {subjectType === 'individual' && (
                            <span className="text-[10px] bg-[#24a77e] text-white px-2 py-0.5 rounded-full">
                              Đang áp dụng
                            </span>
                          )}
                        </div>
                        <div className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1">
                          {formatVND(calcResult.minIndividual)} – {formatVND(calcResult.maxIndividual)}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Trần HC: 500 triệu đồng</div>
                      </div>

                      <div
                        className={`p-4 rounded-xl border ${
                          subjectType === 'organization'
                            ? 'bg-emerald-50/80 border-emerald-400'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                          <span>Tổ chức (×2)</span>
                          {subjectType === 'organization' && (
                            <span className="text-[10px] bg-[#24a77e] text-white px-2 py-0.5 rounded-full">
                              Đang áp dụng
                            </span>
                          )}
                        </div>
                        <div className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1">
                          {formatVND(calcResult.minIndividual * 2)} – {formatVND(calcResult.maxIndividual * 2)}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Trần HC: 1 tỷ đồng</div>
                      </div>
                    </div>

                    {calcResult.multiplierNote && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{calcResult.multiplierNote}</span>
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="font-bold text-slate-800 mb-1">Hình thức xử phạt bổ sung</div>
                        <div className="text-slate-600">{calcResult.supplementary}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="font-bold text-slate-800 mb-1">Biện pháp khắc phục hậu quả (KPHQ)</div>
                        <div className="text-slate-600">{calcResult.remediation}</div>
                      </div>
                    </div>
                  </div>

                  {/* XỬ LÝ HÌNH SỰ */}
                  <div
                    className={`rounded-2xl border p-5 shadow-sm space-y-2 ${
                      calcResult.criminalTriggered
                        ? 'bg-rose-50 border-rose-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
                      {calcResult.criminalTriggered ? (
                        <AlertOctagon className="w-4 h-4 text-rose-600" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-[#24a77e]" />
                      )}
                      <span className={calcResult.criminalTriggered ? 'text-rose-800' : 'text-slate-800'}>
                        XỬ LÝ HÌNH SỰ (BLHS 2015 SỬA ĐỔI 2017)
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 font-medium">{calcResult.criminalReason}</p>
                    <p className="text-[11px] text-slate-500">
                      Lưu ý tái phạm: Trường hợp đã bị xử phạt VPHC về hành vi này hoặc đã bị kết án chưa được xóa án tích mà còn vi phạm thì chuyển hồ sơ truy cứu TNHS theo Điều 62–63 Luật XLVPHC.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* B. THẨM QUYỀN XỬ PHẠT */}
          {subTab === 'authority' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Thẩm Quyền Xử Phạt (Chương III — NĐ 146/2026/NĐ-CP)
                </h2>
                <div className="mt-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed">
                  <strong>Phân định thẩm quyền (Điều 38):</strong> Kiểm lâm, UBND các cấp, Công an nhân dân có thẩm quyền xử phạt tất cả các hành vi từ Điều 10–27. Bộ đội Biên phòng (Điều 15, 16, 20, 23–27); Cảnh sát biển (Điều 25–27); Quản lý thị trường (Điều 17k3, 19k4c, 26, 27); Hải quan (Điều 25, 26).
                </div>
              </div>

              <div className="space-y-2.5">
                {AUTHORITY_FORCES.map((f, idx) => {
                  const isOpen = openForceIdx === idx;
                  return (
                    <div key={f.force} className="border border-slate-200 rounded-2xl overflow-hidden">
                      <button
                        onClick={() => setOpenForceIdx(isOpen ? null : idx)}
                        className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-left"
                      >
                        <div>
                          <div className="font-bold text-sm text-slate-900">{f.force}</div>
                          <div className="text-xs text-slate-500">{f.scopeNote}</div>
                        </div>
                        <ChevronDown className={`w-4 h-4 transition ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && (
                        <div className="overflow-x-auto p-3">
                          <table className="w-full text-xs border-collapse">
                            <thead>
                              <tr className="bg-emerald-50 text-[#16654c]">
                                <th className="p-2 border border-slate-200 text-left">Chức danh</th>
                                <th className="p-2 border border-slate-200 text-left">Phạt tối đa</th>
                                <th className="p-2 border border-slate-200 text-left">Tịch thu</th>
                                <th className="p-2 border border-slate-200 text-left">Đình chỉ</th>
                                <th className="p-2 border border-slate-200 text-left">Điều khoản</th>
                              </tr>
                            </thead>
                            <tbody>
                              {f.roles.map((r, rIdx) => (
                                <tr key={rIdx} className="hover:bg-slate-50">
                                  <td className="p-2 border border-slate-200 font-semibold">{r.title}</td>
                                  <td className="p-2 border border-slate-200">{r.maxFine}</td>
                                  <td className="p-2 border border-slate-200">{r.confiscate}</td>
                                  <td className="p-2 border border-slate-200">{r.suspend}</td>
                                  <td className="p-2 border border-slate-200 text-[#24a77e] font-semibold">{r.clause}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* C. QUY TRÌNH XỬ LÝ 12 BƯỚC */}
          {subTab === 'procedure' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <h2 className="text-xl font-extrabold text-slate-900">
                Quy Trình Xử Lý Vi Phạm Hành Chính Lâm Nghiệp (12 Bước Từ A–Z)
              </h2>
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950">
                <strong>Quyền giải trình (Điều 61 Luật XLVPHC):</strong> Đối với hành vi vi phạm có mức tối đa của khung tiền phạt từ <strong>15.000.000 đồng</strong> trở lên đối với cá nhân (<strong>30.000.000 đồng</strong> đối với tổ chức), người vi phạm có quyền giải trình trực tiếp hoặc bằng văn bản trong thời hạn 05 ngày làm việc.
              </div>
              <div className="grid sm:grid-cols-2 gap-3.5">
                {PROCEDURE_STEPS_12.map((st) => (
                  <div key={st.step} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#24a77e] text-white text-xs font-extrabold flex items-center justify-center">
                        {st.step}
                      </span>
                      <h3 className="font-bold text-sm text-slate-900">{st.title}</h3>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed pl-8">{st.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* D. CHUYỂN HÌNH SỰ */}
          {subTab === 'criminal' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-extrabold text-rose-900">
                    Ngưỡng Chuyển Hồ Sơ Truy Cứu Trách Nhiệm Hình Sự
                  </h2>
                  <p className="text-xs text-rose-800 mt-0.5">
                    Căn cứ Bộ luật Hình sự 2015 (sửa đổi 2017) &amp; Điều 62–63 Luật XLVPHC 2012 (sửa đổi 2020)
                  </p>
                </div>
                <div className="flex gap-2 text-xs font-bold shrink-0">
                  <span className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-900">
                    Trần HC Cá nhân: 500 triệu đ
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-900">
                    Trần HC Tổ chức: 1 tỷ đ
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {CRIMINAL_ARTICLES.map((c, idx) => {
                  const isOpen = openCrimIdx === idx;
                  return (
                    <div key={c.code} className="border border-slate-200 rounded-2xl overflow-hidden">
                      <button
                        onClick={() => setOpenCrimIdx(isOpen ? null : idx)}
                        className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-left"
                      >
                        <div>
                          <div className="font-bold text-sm text-rose-800">{c.code}</div>
                          <div className="text-xs font-semibold text-slate-800">{c.name}</div>
                        </div>
                        <ChevronDown className={`w-4 h-4 transition ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && (
                        <div className="p-4 text-xs space-y-2 text-slate-700 bg-white">
                          <div><strong>Phạm vi áp dụng:</strong> {c.scope}</div>
                          <div><strong>Mức hình phạt:</strong> {c.penalty}</div>
                          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
                            <strong>Điều kiện chuyển hình sự:</strong> {c.threshold}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* E. TÀI LIỆU THAM KHẢO (MẪU BIÊN BẢN 01) */}
          {subTab === 'docs' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Hướng Dẫn Lập Mẫu Biên Bản Số 01 · NĐ 190/2025/NĐ-CP
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Căn cứ Điều 58, Điều 24, Điều 64 Luật XLVPHC (sửa đổi, bổ sung 2020, 2025)
                </p>
              </div>
              <div className="space-y-2">
                {FORM01_SECTIONS.map((sec, idx) => {
                  const isOpen = openFormIdx === idx;
                  return (
                    <div key={sec.num} className="border border-slate-200 rounded-xl overflow-hidden">
                      <button
                        onClick={() => setOpenFormIdx(isOpen ? null : idx)}
                        className="w-full px-4 py-2.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-left text-xs sm:text-sm font-bold text-slate-800"
                      >
                        <span>Mục {sec.num}: {sec.title}</span>
                        <ChevronDown className={`w-4 h-4 transition ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && (
                        <div className="p-3.5 text-xs text-slate-600 bg-white leading-relaxed">{sec.desc}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* F. TRỢ LÝ BÁO CÁO VI PHẠM */}
          {subTab === 'assistant' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#24a77e]/15 text-[#16654c] flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 text-base">Trợ lý Nhận diện &amp; Báo cáo Vi phạm Lâm nghiệp</h2>
                  <p className="text-xs text-slate-500">Hỗ trợ xác định điều khoản vi phạm và hướng xử lý nhanh tại hiện trường</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  'Tôi thấy có người đang chặt cây trong rừng phòng hộ, phải làm gì?',
                  'Phát hiện bẫy thú rừng, xác định vi phạm gì?',
                  'Hướng dẫn lập biên bản vi phạm hành chính'
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => handleAssistantAsk(q)}
                    className="text-left px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-medium text-[#16654c]"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="space-y-3 max-h-80 overflow-y-auto bg-slate-50 p-4 rounded-2xl border border-slate-200">
                {assistantMessages.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">
                    Chọn tình huống gợi ý bên trên hoặc mô tả tình huống bạn gặp phải bên dưới.
                  </p>
                ) : (
                  assistantMessages.map((m, i) => (
                    <div
                      key={i}
                      className={`p-3 rounded-xl text-xs whitespace-pre-line leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-[#24a77e] text-white ml-8'
                          : 'bg-white border border-slate-200 text-slate-800 mr-8'
                      }`}
                    >
                      {m.text}
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAssistantAsk();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={assistantInput}
                  onChange={(e) => setAssistantInput(e.target.value)}
                  placeholder="Mô tả tình huống bạn gặp phải..."
                  className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#24a77e] hover:bg-[#16654c] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  Gửi
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
