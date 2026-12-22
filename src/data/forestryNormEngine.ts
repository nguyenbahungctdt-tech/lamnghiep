/**
 * Hệ thống công thức & bảng định mức kinh tế - kỹ thuật Lâm nghiệp chuẩn hóa theo văn bản pháp luật Việt Nam:
 * - Thông tư 21/2023/TT-BNNPTNT (HL 01/02/2024) & VBHN 75/2026/VBHN-QĐ-BNNMT; kế thừa TT 67/2026/TT-BNNMT (HL 15/01/2027)
 * - Nghị định 58/2024/NĐ-CP về một số chính sách đầu tư trong lâm nghiệp (HL 15/07/2024)
 * - Thông tư 58/2025/TT-BNNMT: Định mức KT-KT giao rừng, cho thuê rừng (HL 27/11/2025)
 * - VBHN 03/VBHN-BNNMT (TT 11/2024 + TT 84/2025): Định mức KT-KT kiểm kê rừng, theo dõi diễn biến rừng (HL 01/01/2026)
 * - Thông tư 60/2026/TT-BNNMT: Định mức KT-KT bảo tồn thiên nhiên và đa dạng sinh học (Phụ lục I)
 * - Thông tư 31/2026/TT-BNNMT: Phương pháp định giá rừng và mức chi trả dịch vụ hấp thụ, lưu giữ các-bon của rừng (HL 15/07/2026)
 */

export type NormCategoryId = 'silviculture' | 'protection' | 'survey' | 'valuation';

export type CalcModuleId =
  | 'hill_planting'
  | 'mangrove_planting'
  | 'regen_enrichment'
  | 'regen_natural'
  | 'silv_design'
  | 'patrol_bvr'
  | 'inventory_kkr'
  | 'forest_alloc'
  | 'biodiversity'
  | 'forest_valuation'
  | 'carbon_mrv'
  | 'harvest_wood';

export interface CalcLineItem {
  code?: string;
  label: string;
  quantity?: string;
  unit?: string;
  amount: string;
  isSection?: boolean;
  isSubtotal?: boolean;
  isTotal?: boolean;
  note?: string;
}

export interface CalcSummaryMetric {
  label: string;
  value: string;
  sub?: string;
}

export interface CalcResult {
  title: string;
  citation: string;
  effectiveNote: string;
  formulaSummary: string;
  totalLabel: string;
  unitAverageLabel?: string;
  metrics: CalcSummaryMetric[];
  rows: CalcLineItem[];
  caveats: string[];
}

export const fmtVnd = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`;
export const fmtInt = (n: number) => Math.round(n).toLocaleString('vi-VN');
export const fmtDec = (n: number, digits = 2) =>
  (Math.round(n * Math.pow(10, digits)) / Math.pow(10, digits)).toLocaleString('vi-VN', {
    maximumFractionDigits: digits
  });

/* ============================================================================
 * BẢNG HỆ SỐ ĐIỀU CHỈNH CHÍNH THỨC THEO PHẦN II PHỤ LỤC I - TT 21/2023/TT-BNNPTNT
 * ============================================================================ */
export const TT21_SOIL_FACTORS = [
  { value: 0.9, code: 'Kc1', label: 'Nhóm 1 — Đất cát / cát pha, dày ≥40 cm, đá <20% (0,90)' },
  { value: 1.0, code: 'Kc2', label: 'Nhóm 2 — Đất thịt nhẹ–nặng dày ≥40 cm, đá <20% (1,00 — Chuẩn)' },
  { value: 1.15, code: 'Kc3', label: 'Nhóm 3 — Đất thịt đá 20–30% hoặc đất sét đá <20% (1,15)' },
  { value: 1.7, code: 'Kc4', label: 'Nhóm 4 — Đất sét/thịt đá >30% hoặc tầng đất <40 cm (1,70)' }
] as const;

export const TT21_VEGETATION_FACTORS = [
  { value: 0.65, code: 'Kt1', label: 'Nhóm 1 — Thực bì rừng trồng lại sau khai thác / cỏ thấp (0,65)' },
  { value: 1.0, code: 'Kt2', label: 'Nhóm 2 — Thực bì trung bình, cỏ tranh/sim mua (1,00 — Chuẩn)' },
  { value: 2.03, code: 'Kt3', label: 'Nhóm 3 — Thực bì dày, dây leo/tre nứa/cây bụi cao (2,03)' }
] as const;

export const TT21_DISTANCE_FACTORS = [
  { value: 0.9, code: 'Kl1', label: 'Dưới 1,0 km đi bộ không cơ giới (0,90)' },
  { value: 1.0, code: 'Kl2', label: 'Từ 1,0 – 2,0 km (1,00 — Chuẩn)' },
  { value: 1.08, code: 'Kl3', label: 'Trên 2,0 km (1,08)' }
] as const;

export const TT21_HOLE_FACTORS = [
  { value: 0.54, code: 'Kh1', label: 'Hố 30 × 30 × 30 cm (0,54)' },
  { value: 1.0, code: 'Kh2', label: 'Hố 40 × 40 × 40 cm (1,00 — Chuẩn)' },
  { value: 1.93, code: 'Kh3', label: 'Hố 50 × 50 × 50 cm (1,93)' },
  { value: 3.6, code: 'Kh4', label: 'Hố 60 × 60 × 60 cm (3,60)' }
] as const;

export const TT21_TILLAGE_FACTORS = [
  { value: 1.0, code: 'Kx1', label: 'Đường kính xới < 0,8 m (gỗ) / < 1,0 m (tre luồng) (1,00)' },
  { value: 1.42, code: 'Kx2', label: 'Đường kính xới 0,8 – 1,0 m (gỗ) / 1,0 – 1,5 m (tre) (1,42)' },
  { value: 2.19, code: 'Kx3', label: 'Đường kính xới > 1,0 m (gỗ) / > 1,5 m (tre) (2,19)' }
] as const;

export const TT21_SLOPE_FACTORS = [
  { value: 0.92, code: 'Kd1', label: 'Độ dốc < 20° (0,92)' },
  { value: 1.0, code: 'Kd2', label: 'Độ dốc 20° – 25° (1,00 — Chuẩn)' },
  { value: 1.14, code: 'Kd3', label: 'Độ dốc > 25° (1,14)' }
] as const;

export const TT21_MANGROVE_SOIL_FACTORS = [
  { value: 0.51, code: 'Kđn1', label: 'Nhóm 1 — Đất bùn mềm, đi lún sâu 15–40 cm (0,51)' },
  { value: 1.0, code: 'Kđn2', label: 'Nhóm 2 — Bùn cứng hoặc sét, lún 5–15 cm, cát <70% (1,00 — Chuẩn)' },
  { value: 2.13, code: 'Kđn3', label: 'Nhóm 3 — Sét chặt/rắn, lún <5 cm, cát >70% (2,13)' }
] as const;

export const TT21_MANGROVE_DIST_FACTORS = [
  { value: 0.91, code: 'Kln1', label: 'Cự ly < 0,5 km (0,91)' },
  { value: 1.0, code: 'Kln2', label: 'Cự ly 0,5 – 1,0 km (1,00 — Chuẩn)' },
  { value: 1.1, code: 'Kln3', label: 'Cự ly > 1,0 km (1,10)' }
] as const;

export const TT21_MANGROVE_HOLE_FACTORS = [
  { value: 0.36, code: 'Khn1', label: 'Hố 20 × 20 × 20 cm (0,36)' },
  { value: 0.52, code: 'Khn2', label: 'Hố 30 × 30 × 30 cm (0,52)' },
  { value: 1.0, code: 'Khn3', label: 'Hố 40 × 40 × 40 cm (1,00 — Chuẩn)' },
  { value: 1.18, code: 'Khn4', label: 'Hố 50 × 50 × 50 cm (1,18)' },
  { value: 1.73, code: 'Khn5', label: 'Hố 60 × 60 × 60 cm (1,73)' }
] as const;

/* ============================================================================
 * 1. TRỒNG RỪNG TRÊN ĐẤT ĐỒI NÚI (Điều 6 khoản 1, Bảng 1 Phần I Phụ lục I TT 21/2023)
 * ============================================================================ */
export interface HillPlantingInput {
  areaHa: number;
  density: number; // chuẩn 1.660 cây/ha
  replantPct: number; // chuẩn 10%
  kc: number; // Nhóm đất (áp dụng cuốc hố, xới vun gốc)
  kt: number; // Nhóm thực bì (áp dụng phát thực bì, phát chăm sóc)
  kl: number; // Cự ly di chuyển
  kh: number; // Kích thước hố (áp dụng cuốc hố, lấp hố)
  kx: number; // Đường kính xới chăm sóc (áp dụng xới vun gốc)
  kd: number; // Độ dốc
  careYears: number; // 1–3 năm chăm sóc (chuẩn 3 năm)
  protectYearsAfter: number; // Số năm bảo vệ tiếp theo sau chăm sóc (chuẩn 7 năm: N4–N10)
  seedlingPrice: number; // đ/cây
  npkPrice: number; // đ/kg
  termitePrice: number; // đ/kg
  laborUnitDirect: number; // đ/công lao động trực tiếp
  laborUnitIndirect: number; // đ/công lao động gián tiếp/kỹ thuật
}

export function calcHillPlanting(inp: HillPlantingInput): CalcResult {
  const S = Math.max(0, inp.areaHa);
  const densityRatio = inp.density / 1660;
  const replantRatio = (inp.density * (inp.replantPct / 100)) / 166;
  const kMoveSlope = inp.kl * inp.kd;

  // Vật tư thiết yếu / 1 ha (theo Bảng 1 PL I TT 21/2023)
  const mainSeedlingsPerHa = inp.density;
  const replantSeedlingsPerHa = Math.round(inp.density * (inp.replantPct / 100));
  const totalSeedlings = Math.ceil((mainSeedlingsPerHa + replantSeedlingsPerHa) * S);

  // Phân NPK: 0,2 kg/cây/năm trong số năm chăm sóc (chuẩn 3 năm = 996 kg/ha khi 1.660 cây)
  const npkPerYearPerHa = inp.density * 0.2;
  const totalNpkKg = npkPerYearPerHa * Math.min(3, inp.careYears) * S;
  // Thuốc chống mối năm 1: 0,01 kg/cây (16,6 kg/ha khi 1.660 cây)
  const totalTermiteKg = inp.density * 0.01 * S;

  const seedlingCost = totalSeedlings * inp.seedlingPrice;
  const npkCost = totalNpkKg * inp.npkPrice;
  const termiteCost = totalTermiteKg * inp.termitePrice;
  const essentialMatCost = seedlingCost + npkCost + termiteCost;
  const auxMatCost = essentialMatCost * 0.05; // 5% vật tư thiết yếu (Điều 6 khoản 1.d)
  const totalMatCost = essentialMatCost + auxMatCost;

  // Nhân công trực tiếp / 1 ha theo từng bước công việc (áp dụng ĐÚNG hệ số cho từng khâu)
  // Năm 1 - Trồng rừng (chuẩn 79,18 công)
  const tr111 = 25.94 * inp.kt * kMoveSlope; // Phát dọn thực bì toàn diện
  const tr112 = 25.54 * densityRatio * inp.kc * inp.kh * kMoveSlope; // Cuốc hố
  const tr113 = 8.14 * densityRatio * inp.kh * kMoveSlope; // Lấp hố
  const tr114 = 9.76 * densityRatio * kMoveSlope; // Vận chuyển & bón phân, thuốc
  const tr115 = 8.6 * densityRatio * kMoveSlope; // Vận chuyển cây & trồng
  const tr116 = 1.2 * replantRatio * kMoveSlope; // Vận chuyển & trồng dặm
  const y1PlantPerHa = tr111 + tr112 + tr113 + tr114 + tr115 + tr116;

  // Năm 1 - Chăm sóc & BVR (chuẩn 49,44 công)
  const y1CarePerHa =
    (15.85 + 10.5) * inp.kt * kMoveSlope +
    (7.9 + 7.9) * densityRatio * inp.kc * inp.kx * kMoveSlope +
    7.28;
  const y1DirectPerHa = y1PlantPerHa + y1CarePerHa;

  // Năm 2 - Chăm sóc & BVR (chuẩn 59,21 công)
  const y2DirectPerHa =
    inp.careYears >= 2
      ? (15.85 + 10.5) * inp.kt * kMoveSlope +
        (7.9 + 7.9) * densityRatio * inp.kc * inp.kx * kMoveSlope +
        9.76 * densityRatio * kMoveSlope +
        7.28
      : 0;

  // Năm 3 - Chăm sóc & BVR (chuẩn 58,36 công)
  const y3DirectPerHa =
    inp.careYears >= 3
      ? (13.02 + 12.48) * inp.kt * kMoveSlope +
        (7.9 + 7.9) * densityRatio * inp.kc * inp.kx * kMoveSlope +
        9.76 * densityRatio * kMoveSlope +
        7.28
      : 0;

  // Từ năm 4 trở đi: Bảo vệ rừng hàng năm 7,28 công/ha/năm (chuẩn 7 năm = 50,96 công)
  const postProtectPerHa = 7.28 * Math.max(0, inp.protectYearsAfter);

  const directDaysPerHa = y1DirectPerHa + y2DirectPerHa + y3DirectPerHa + postProtectPerHa;
  const totalDirectDays = directDaysPerHa * S;

  // Nhân công gián tiếp (Bảng 1 Mục II): Thiết kế 7,03 công/ha + Quản lý, giám sát, nghiệm thu = 10% nhân công trực tiếp
  const designDaysPerHa = 7.03;
  const mgmtDaysPerHa = directDaysPerHa * 0.1;
  const indirectDaysPerHa = designDaysPerHa + mgmtDaysPerHa;
  const totalIndirectDays = indirectDaysPerHa * S;

  const directLaborCost = totalDirectDays * inp.laborUnitDirect;
  const indirectLaborCost = totalIndirectDays * inp.laborUnitIndirect;
  const totalCost = totalMatCost + directLaborCost + indirectLaborCost;

  const totalCycleYears = Math.min(3, inp.careYears) + Math.max(0, inp.protectYearsAfter);

  return {
    title: 'Định mức Trồng rừng trên đất đồi núi',
    citation: 'Điều 6 khoản 1 & Bảng 1 Phần I, Bảng hệ số Phần II Phụ lục I — Thông tư 21/2023/TT-BNNPTNT',
    effectiveNote: 'Đang hiệu lực (01/02/2024) · Hợp nhất trong VBHN 75/2026 & kế thừa sang TT 67/2026 (15/01/2027)',
    formulaSummary: `Mđc = Mnc × ΠKi (Kc=${inp.kc}, Kt=${inp.kt}, Kl=${inp.kl}, Kh=${inp.kh}, Kx=${inp.kx}, Kd=${inp.kd}) áp dụng riêng đúng từng khâu kỹ thuật`,
    totalLabel: fmtVnd(totalCost),
    unitAverageLabel: S > 0 ? `${fmtVnd(totalCost / S)} / ha (${totalCycleYears} năm)` : undefined,
    metrics: [
      { label: 'Công trực tiếp / ha', value: `${fmtDec(directDaysPerHa)} công`, sub: `Tổng: ${fmtDec(totalDirectDays)} công` },
      { label: 'Công gián tiếp / ha', value: `${fmtDec(indirectDaysPerHa)} công`, sub: 'Thiết kế 7,03 + QL 10%' },
      { label: 'Tổng vật tư', value: fmtVnd(totalMatCost), sub: 'Gồm 5% dụng cụ/bảo hộ' },
      { label: 'Suất đầu tư / ha', value: S > 0 ? fmtVnd(totalCost / S) : '0 đ', sub: `Chu kỳ ${totalCycleYears} năm` }
    ],
    rows: [
      { label: 'A. PHẦN VẬT TƯ THIẾT YẾU & PHỤ TRỢ', amount: '', isSection: true },
      { code: 'A.1', label: `Cây giống (${fmtInt(inp.density)} chính + ${inp.replantPct}% dặm)`, quantity: fmtInt(totalSeedlings), unit: 'cây', amount: fmtVnd(seedlingCost) },
      { code: 'A.2', label: `Phân bón NPK (0,2 kg/cây/năm × ${Math.min(3, inp.careYears)} năm)`, quantity: fmtDec(totalNpkKg, 1), unit: 'kg', amount: fmtVnd(npkCost) },
      { code: 'A.3', label: 'Thuốc chống mối năm 1 (0,01 kg/cây)', quantity: fmtDec(totalTermiteKg, 1), unit: 'kg', amount: fmtVnd(termiteCost) },
      { code: 'A.4', label: 'Máy móc, thiết bị, dụng cụ, bảo hộ phụ trợ (5% VT thiết yếu)', quantity: '5%', unit: 'VT', amount: fmtVnd(auxMatCost) },
      { label: 'Cộng chi phí vật tư (A)', amount: fmtVnd(totalMatCost), isSubtotal: true },

      { label: 'B.I. NHÂN CÔNG TRỰC TIẾP (THEO BẢNG 1 PHỤ LỤC I)', amount: '', isSection: true },
      { code: 'TR1.1', label: 'Năm 1 — Trồng rừng (phát TB, cuốc/lấp hố, bón lót, trồng, dặm)', quantity: fmtDec(y1PlantPerHa * S), unit: 'công', amount: fmtVnd(y1PlantPerHa * S * inp.laborUnitDirect), note: `${fmtDec(y1PlantPerHa)} công/ha` },
      { code: 'TR1.2', label: 'Năm 1 — Chăm sóc 2 lần (phát, xới vun gốc) & Bảo vệ rừng', quantity: fmtDec(y1CarePerHa * S), unit: 'công', amount: fmtVnd(y1CarePerHa * S * inp.laborUnitDirect), note: `${fmtDec(y1CarePerHa)} công/ha` },
      ...(inp.careYears >= 2
        ? [{ code: 'TR2', label: 'Năm 2 — Chăm sóc 2 lần, bón thúc NPK & Bảo vệ rừng', quantity: fmtDec(y2DirectPerHa * S), unit: 'công', amount: fmtVnd(y2DirectPerHa * S * inp.laborUnitDirect), note: `${fmtDec(y2DirectPerHa)} công/ha` }]
        : []),
      ...(inp.careYears >= 3
        ? [{ code: 'TR3', label: 'Năm 3 — Chăm sóc 2 lần, bón thúc NPK & Bảo vệ rừng', quantity: fmtDec(y3DirectPerHa * S), unit: 'công', amount: fmtVnd(y3DirectPerHa * S * inp.laborUnitDirect), note: `${fmtDec(y3DirectPerHa)} công/ha` }]
        : []),
      ...(inp.protectYearsAfter > 0
        ? [{ code: 'TR4+', label: `Bảo vệ rừng ${inp.protectYearsAfter} năm tiếp theo (7,28 công/ha/năm)`, quantity: fmtDec(postProtectPerHa * S), unit: 'công', amount: fmtVnd(postProtectPerHa * S * inp.laborUnitDirect), note: `${fmtDec(postProtectPerHa)} công/ha` }]
        : []),
      { label: 'Cộng nhân công trực tiếp (B.I)', quantity: fmtDec(totalDirectDays), unit: 'công', amount: fmtVnd(directLaborCost), isSubtotal: true },

      { label: 'B.II. NHÂN CÔNG GIÁN TIẾP', amount: '', isSection: true },
      { code: 'II.1', label: 'Thiết kế kỹ thuật – lập hồ sơ dự toán (7,03 công/ha)', quantity: fmtDec(designDaysPerHa * S), unit: 'công', amount: fmtVnd(designDaysPerHa * S * inp.laborUnitIndirect) },
      { code: 'II.2', label: 'Quản lý, giám sát, chỉ đạo kỹ thuật, nghiệm thu (10% NC trực tiếp)', quantity: fmtDec(mgmtDaysPerHa * S), unit: 'công', amount: fmtVnd(mgmtDaysPerHa * S * inp.laborUnitIndirect) },
      { label: 'Cộng nhân công gián tiếp (B.II)', quantity: fmtDec(totalIndirectDays), unit: 'công', amount: fmtVnd(indirectLaborCost), isSubtotal: true },

      { label: `TỔNG DỰ TOÁN TRỒNG RỪNG ĐỒI NÚI (${fmtDec(S)} ha)`, quantity: fmtDec(totalDirectDays + totalIndirectDays), unit: 'công', amount: fmtVnd(totalCost), isTotal: true }
    ],
    caveats: [
      'Chuẩn Điều 6 khoản 1 TT 21/2023 (mật độ 1.660 cây/ha, tất cả hệ số K=1,0, chu kỳ 10 năm): Trực tiếp = 297,15 công/ha; Gián tiếp = 36,75 công/ha; Tổng = 333,90 công/ha.',
      'Mỗi hệ số điều chỉnh chỉ nhân đúng vào hạng mục chịu tác động (Kc chỉ áp cho cuốc hố & xới vun gốc; Kt chỉ áp cho phát thực bì & phát chăm sóc; Kh chỉ áp cho cuốc/lấp hố; Kx chỉ áp cho xới vun gốc).'
    ]
  };
}

/* ============================================================================
 * 2. TRỒNG RỪNG NGẬP MẶN (Điều 6 khoản 2, Bảng 2 Phần I Phụ lục I TT 21/2023)
 * ============================================================================ */
export interface MangrovePlantingInput {
  areaHa: number;
  density: number; // chuẩn 4.400 cây/ha
  kdn: number; // Hệ số nhóm đất ngập mặn (0,51 / 1,00 / 2,13)
  kln: number; // Hệ số cự ly ngập mặn (0,91 / 1,00 / 1,10)
  khn: number; // Hệ số kích thước hố ngập mặn (0,36 / 0,52 / 1,00 / 1,18 / 1,73)
  careYears: number; // chuẩn 5 năm
  protectYearsAfter: number; // chuẩn 5 năm (N6–N10)
  seedlingPrice: number;
  stakePrice: number; // giá 1 cọc cắm đỡ cây (dài <1,5m, đk 4–5cm)
  laborUnitDirect: number;
  laborUnitIndirect: number;
}

export function calcMangrovePlanting(inp: MangrovePlantingInput): CalcResult {
  const S = Math.max(0, inp.areaHa);
  const densRatio = inp.density / 4400;

  // Vật tư thiết yếu: trồng chính 4.400 + dặm N1 (15%) + N2 (10%) + N3 (10%) = 135% = 5.940 cây/ha
  const replantFactor = 1 + 0.15 + (inp.careYears >= 2 ? 0.1 : 0) + (inp.careYears >= 3 ? 0.1 : 0);
  const totalSeedlings = Math.ceil(inp.density * replantFactor * S);
  const totalStakes = Math.ceil(inp.density * S);

  const seedlingCost = totalSeedlings * inp.seedlingPrice;
  const stakeCost = totalStakes * inp.stakePrice;
  const essentialMat = seedlingCost + stakeCost;
  const auxMat = essentialMat * 0.05;
  const totalMat = essentialMat + auxMat;

  // Nhân công trực tiếp / ha (Bảng 2 Phần I Phụ lục I TT 21/2023 — chuẩn 328,30 công/ha)
  const y1Plant =
    11.0 * densRatio * inp.kln + // RN1.1.1 Vận chuyển & rải cây con
    61.6 * densRatio * inp.kdn * inp.khn * inp.kln + // RN1.1.2 Cuốc hố, lấp hố & trồng
    11.98 * densRatio * inp.kdn * inp.khn * inp.kln + // RN1.1.3 Trồng dặm năm 1 (15%)
    24.2 * densRatio * inp.kln; // RN1.1.4 Cắm cọc buộc giữ cây
  const y1Care = 14.52 * 3 * inp.kln + 7.28; // 3 lần chăm sóc + BVR (chuẩn 50,84)
  const y1Total = y1Plant + y1Care; // chuẩn 159,62

  const y2Total =
    inp.careYears >= 2
      ? 7.99 * densRatio * inp.kdn * inp.khn * inp.kln + 12.12 * 3 * inp.kln + 7.28
      : 0; // chuẩn 51,63
  const y3Total =
    inp.careYears >= 3
      ? 7.99 * densRatio * inp.kdn * inp.khn * inp.kln + 7.26 * 3 * inp.kln + 7.28
      : 0; // chuẩn 37,05
  const y4Total = inp.careYears >= 4 ? 7.26 * 2 * inp.kln + 7.28 : 0; // chuẩn 21,80
  const y5Total = inp.careYears >= 5 ? 7.26 * 2 * inp.kln + 7.28 : 0; // chuẩn 21,80
  const y6Plus = 7.28 * Math.max(0, inp.protectYearsAfter); // chuẩn 5 năm = 36,40

  const directPerHa = y1Total + y2Total + y3Total + y4Total + y5Total + y6Plus;
  const totalDirectDays = directPerHa * S;

  const designPerHa = 7.03;
  const mgmtPerHa = directPerHa * 0.1;
  const indirectPerHa = designPerHa + mgmtPerHa;
  const totalIndirectDays = indirectPerHa * S;

  const directCost = totalDirectDays * inp.laborUnitDirect;
  const indirectCost = totalIndirectDays * inp.laborUnitIndirect;
  const total = totalMat + directCost + indirectCost;

  return {
    title: 'Định mức Trồng rừng trên đất ngập mặn',
    citation: 'Điều 6 khoản 2 & Bảng 2 Phần I, Mục B Bảng hệ số Phần II Phụ lục I — TT 21/2023/TT-BNNPTNT',
    effectiveNote: 'Đang hiệu lực (01/02/2024) · Hệ số riêng cho lập địa đất ngập mặn (Kđn, Kln, Khn)',
    formulaSummary: `Mđc = Mnc × Kđn(${inp.kdn}) × Kln(${inp.kln}) × Khn(${inp.khn}) · Chuẩn 4.400 cây/ha (+35% dặm 3 năm) & 4.400 cọc đỡ`,
    totalLabel: fmtVnd(total),
    unitAverageLabel: S > 0 ? `${fmtVnd(total / S)} / ha` : undefined,
    metrics: [
      { label: 'Công trực tiếp / ha', value: `${fmtDec(directPerHa)} công`, sub: 'Chuẩn TT 21: 328,30 công/ha' },
      { label: 'Công gián tiếp / ha', value: `${fmtDec(indirectPerHa)} công`, sub: 'Thiết kế 7,03 + QL 10%' },
      { label: 'Cây giống & Cọc đỡ', value: fmtVnd(totalMat), sub: `${fmtInt(totalSeedlings)} cây · ${fmtInt(totalStakes)} cọc` },
      { label: 'Suất đầu tư / ha', value: S > 0 ? fmtVnd(total / S) : '0 đ', sub: `Chăm sóc ${inp.careYears}N + BV ${inp.protectYearsAfter}N` }
    ],
    rows: [
      { label: 'A. VẬT TƯ RỪNG NGẬP MẶN', amount: '', isSection: true },
      { code: 'A.1', label: `Cây giống có bầu 13×18 cm (chính + dặm 15%/10%/10%)`, quantity: fmtInt(totalSeedlings), unit: 'cây', amount: fmtVnd(seedlingCost) },
      { code: 'A.2', label: 'Cọc cắm đỡ cây (dài <1,5 m, đk 4–5 cm)', quantity: fmtInt(totalStakes), unit: 'cái', amount: fmtVnd(stakeCost) },
      { code: 'A.3', label: 'Vật tư, bảo hộ phụ trợ (5% VT thiết yếu)', quantity: '5%', unit: 'VT', amount: fmtVnd(auxMat) },
      { label: 'Cộng phần vật tư (A)', amount: fmtVnd(totalMat), isSubtotal: true },

      { label: 'B.I. NHÂN CÔNG TRỰC TIẾP (BẢNG 2 PHỤ LỤC I)', amount: '', isSection: true },
      { code: 'RN1.1', label: 'Năm 1 — Rải cây, cuốc/trồng, dặm 15% & cắm cọc giữ cây', quantity: fmtDec(y1Plant * S), unit: 'công', amount: fmtVnd(y1Plant * S * inp.laborUnitDirect), note: `${fmtDec(y1Plant)} công/ha` },
      { code: 'RN1.2', label: 'Năm 1 — Chăm sóc 3 lần (bắt hà, vớt bèo rác, buộc cọc) & BVR', quantity: fmtDec(y1Care * S), unit: 'công', amount: fmtVnd(y1Care * S * inp.laborUnitDirect), note: `${fmtDec(y1Care)} công/ha` },
      ...(inp.careYears >= 2 ? [{ code: 'RN2', label: 'Năm 2 — Trồng dặm 10%, chăm sóc 3 lần & BVR', quantity: fmtDec(y2Total * S), unit: 'công', amount: fmtVnd(y2Total * S * inp.laborUnitDirect), note: `${fmtDec(y2Total)} công/ha` }] : []),
      ...(inp.careYears >= 3 ? [{ code: 'RN3', label: 'Năm 3 — Trồng dặm 10%, chăm sóc 3 lần & BVR', quantity: fmtDec(y3Total * S), unit: 'công', amount: fmtVnd(y3Total * S * inp.laborUnitDirect), note: `${fmtDec(y3Total)} công/ha` }] : []),
      ...(inp.careYears >= 4 ? [{ code: 'RN4', label: 'Năm 4 — Chăm sóc 2 lần & BVR', quantity: fmtDec(y4Total * S), unit: 'công', amount: fmtVnd(y4Total * S * inp.laborUnitDirect), note: `${fmtDec(y4Total)} công/ha` }] : []),
      ...(inp.careYears >= 5 ? [{ code: 'RN5', label: 'Năm 5 — Chăm sóc 2 lần & BVR', quantity: fmtDec(y5Total * S), unit: 'công', amount: fmtVnd(y5Total * S * inp.laborUnitDirect), note: `${fmtDec(y5Total)} công/ha` }] : []),
      ...(inp.protectYearsAfter > 0 ? [{ code: 'RN6+', label: `Năm 6 trở đi — Bảo vệ rừng (${inp.protectYearsAfter} năm × 7,28 công/ha)`, quantity: fmtDec(y6Plus * S), unit: 'công', amount: fmtVnd(y6Plus * S * inp.laborUnitDirect) }] : []),
      { label: 'Cộng nhân công trực tiếp (B.I)', quantity: fmtDec(totalDirectDays), unit: 'công', amount: fmtVnd(directCost), isSubtotal: true },

      { label: 'B.II. NHÂN CÔNG GIÁN TIẾP', amount: '', isSection: true },
      { code: 'II.1', label: 'Thiết kế kỹ thuật – dự toán (7,03 công/ha)', quantity: fmtDec(designPerHa * S), unit: 'công', amount: fmtVnd(designPerHa * S * inp.laborUnitIndirect) },
      { code: 'II.2', label: 'Quản lý, giám sát, chỉ đạo kỹ thuật, nghiệm thu (10% NC trực tiếp)', quantity: fmtDec(mgmtPerHa * S), unit: 'công', amount: fmtVnd(mgmtPerHa * S * inp.laborUnitIndirect) },
      { label: 'Cộng nhân công gián tiếp (B.II)', quantity: fmtDec(totalIndirectDays), unit: 'công', amount: fmtVnd(indirectCost), isSubtotal: true },

      { label: `TỔNG DỰ TOÁN TRỒNG RỪNG NGẬP MẶN (${fmtDec(S)} ha)`, quantity: fmtDec(totalDirectDays + totalIndirectDays), unit: 'công', amount: fmtVnd(total), isTotal: true }
    ],
    caveats: [
      'Chuẩn Bảng 2 PL I TT 21/2023 (K=1,0, mật độ 4.400 cây/ha, chu kỳ 10 năm): Trực tiếp = 328,30 công/ha; Gián tiếp = 39,86 công/ha; Tổng = 368,16 công/ha.',
      'Rừng ngập mặn không bón phân NPK/thuốc chống mối như rừng đồi núi mà sử dụng cọc cắm đỡ cây và bắt hà/vớt bèo rác định kỳ.'
    ]
  };
}

/* ============================================================================
 * 3. KHOANH NUÔI XÚC TIẾN TÁI SINH CÓ TRỒNG BỔ SUNG (Điều 7, Bảng 3 PL I TT 21/2023)
 * ============================================================================ */
export interface RegenEnrichInput {
  areaHa: number;
  supplementDensity: number; // chuẩn 200 cây/ha
  kc: number;
  kt: number;
  kl: number;
  kh: number;
  kd: number;
  protectYears4to6: number; // chuẩn 3 năm (N4–N6)
  seedlingPrice: number;
  npkPrice: number;
  laborUnitDirect: number;
  laborUnitIndirect: number;
}

export function calcRegenEnrichment(inp: RegenEnrichInput): CalcResult {
  const S = Math.max(0, inp.areaHa);
  const densRatio = inp.supplementDensity / 200;
  const kMS = inp.kl * inp.kd;

  // Vật tư thiết yếu: 200 cây/ha, NPK 0,2 kg/cây/năm × 3 năm = 120 kg/ha, phụ trợ 5%
  const totalSeedlings = Math.ceil(inp.supplementDensity * S);
  const totalNpkKg = inp.supplementDensity * 0.2 * 3 * S;
  const seedlingCost = totalSeedlings * inp.seedlingPrice;
  const npkCost = totalNpkKg * inp.npkPrice;
  const auxMat = (seedlingCost + npkCost) * 0.05;
  const totalMat = seedlingCost + npkCost + auxMat;

  // Bảng 3 Phần I Phụ lục I TT 21/2023 (chuẩn 101,24 công trực tiếp / ha)
  const y1 =
    12.3 * inp.kt * kMS + // KN1.1 Phát dây leo & chặt dọn cây sâu bệnh
    3.08 * densRatio * inp.kc * inp.kh * kMS + // KN1.2 Cuốc hố
    0.98 * densRatio * inp.kh * kMS + // KN1.3 Lấp hố
    1.18 * densRatio * kMS + // KN1.4 Vận chuyển & bón phân
    3.45 * densRatio * kMS + // KN1.5 Vận chuyển & trồng
    7.92 * inp.kt * kMS + // KN1.6 Phát chăm sóc trên băng trồng
    1.35 * densRatio * inp.kc * kMS + // KN1.7 Xới vun gốc
    7.28; // KN1.8 BVR (chuẩn 37,54)

  const y2 = 12.3 * inp.kt * kMS + 1.35 * densRatio * inp.kc * kMS + 7.28; // chuẩn 20,93
  const y3 = 12.3 * inp.kt * kMS + 1.35 * densRatio * inp.kc * kMS + 7.28; // chuẩn 20,93
  const y4to6 = 7.28 * Math.max(0, inp.protectYears4to6); // chuẩn 3 năm = 21,84

  const directPerHa = y1 + y2 + y3 + y4to6;
  const totalDirect = directPerHa * S;

  // Gián tiếp Bảng 3: Thiết kế 6,71 công/ha + Quản lý, giám sát 10% nhân công trực tiếp
  const designPerHa = 6.71;
  const mgmtPerHa = directPerHa * 0.1;
  const indirectPerHa = designPerHa + mgmtPerHa;
  const totalIndirect = indirectPerHa * S;

  const directCost = totalDirect * inp.laborUnitDirect;
  const indirectCost = totalIndirect * inp.laborUnitIndirect;
  const total = totalMat + directCost + indirectCost;

  // Tham chiếu mức cấp/hỗ trợ Nghị định 58/2024/NĐ-CP (Điều 6, 10, 13)
  const nd58SupportSpecialProtect = S * (2000000 * 3 + 1000000 * 3); // 9 tr/ha/6 năm (ĐD/PH)
  const nd58SupportProdNatural = S * 8000000; // 8 tr/ha (RSX là rừng tự nhiên)

  return {
    title: 'Định mức Khoanh nuôi Xúc tiến tái sinh có Trồng bổ sung',
    citation: 'Điều 7 & Bảng 3 Phần I Phụ lục I — TT 21/2023/TT-BNNPTNT (tham chiếu NĐ 58/2024/NĐ-CP)',
    effectiveNote: 'Đang hiệu lực (01/02/2024) · Chu kỳ chuẩn 6 năm, phát băng 50% diện tích',
    formulaSummary: `Mật độ bổ sung ${inp.supplementDensity} cây/ha · NPK 0,2 kg/cây/năm × 3 năm · Hệ số Kc=${inp.kc}, Kt=${inp.kt}, Kl=${inp.kl}, Kh=${inp.kh}, Kd=${inp.kd}`,
    totalLabel: fmtVnd(total),
    unitAverageLabel: S > 0 ? `${fmtVnd(total / S)} / ha (6 năm)` : undefined,
    metrics: [
      { label: 'Công trực tiếp / ha', value: `${fmtDec(directPerHa)} công`, sub: 'Chuẩn TT 21: 101,24 công/ha' },
      { label: 'Công gián tiếp / ha', value: `${fmtDec(indirectPerHa)} công`, sub: 'Thiết kế 6,71 + QL 10%' },
      { label: 'Định mức NĐ 58 (ĐD/PH)', value: fmtVnd(nd58SupportSpecialProtect), sub: '2 tr/N1–3 + 1 tr/N4–6' },
      { label: 'Hỗ trợ NĐ 58 (RSX TN)', value: fmtVnd(nd58SupportProdNatural), sub: '8.000.000 đ/ha' }
    ],
    rows: [
      { label: 'A. VẬT TƯ TRỒNG BỔ SUNG', amount: '', isSection: true },
      { code: 'A.1', label: `Cây giống bản địa/mục đích (${inp.supplementDensity} cây/ha)`, quantity: fmtInt(totalSeedlings), unit: 'cây', amount: fmtVnd(seedlingCost) },
      { code: 'A.2', label: 'Phân bón NPK (3 năm đầu, 0,2 kg/cây/năm)', quantity: fmtDec(totalNpkKg, 1), unit: 'kg', amount: fmtVnd(npkCost) },
      { code: 'A.3', label: 'Vật tư, bảo hộ phụ trợ (5% VT thiết yếu)', quantity: '5%', unit: 'VT', amount: fmtVnd(auxMat) },
      { label: 'Cộng phần vật tư (A)', amount: fmtVnd(totalMat), isSubtotal: true },

      { label: 'B.I. NHÂN CÔNG TRỰC TIẾP (BẢNG 3 PHỤ LỤC I)', amount: '', isSection: true },
      { code: 'KN1', label: 'Năm 1 — Phát dây leo, cuốc/lấp hố, bón phân, trồng, chăm sóc & BVR', quantity: fmtDec(y1 * S), unit: 'công', amount: fmtVnd(y1 * S * inp.laborUnitDirect), note: `${fmtDec(y1)} công/ha` },
      { code: 'KN2', label: 'Năm 2 — Phát dây leo, xới vun gốc kết hợp bón phân & BVR', quantity: fmtDec(y2 * S), unit: 'công', amount: fmtVnd(y2 * S * inp.laborUnitDirect), note: `${fmtDec(y2)} công/ha` },
      { code: 'KN3', label: 'Năm 3 — Phát dây leo, xới vun gốc kết hợp bón phân & BVR', quantity: fmtDec(y3 * S), unit: 'công', amount: fmtVnd(y3 * S * inp.laborUnitDirect), note: `${fmtDec(y3)} công/ha` },
      { code: 'KN4-6', label: `Năm 4–6 — Bảo vệ rừng hàng năm (${inp.protectYears4to6} năm × 7,28 công/ha)`, quantity: fmtDec(y4to6 * S), unit: 'công', amount: fmtVnd(y4to6 * S * inp.laborUnitDirect) },
      { label: 'Cộng nhân công trực tiếp (B.I)', quantity: fmtDec(totalDirect), unit: 'công', amount: fmtVnd(directCost), isSubtotal: true },

      { label: 'B.II. NHÂN CÔNG GIÁN TIẾP', amount: '', isSection: true },
      { code: 'II.1', label: 'Thiết kế, lập hồ sơ dự toán (6,71 công/ha)', quantity: fmtDec(designPerHa * S), unit: 'công', amount: fmtVnd(designPerHa * S * inp.laborUnitIndirect) },
      { code: 'II.2', label: 'Quản lý, giám sát, nghiệm thu (10% NC trực tiếp)', quantity: fmtDec(mgmtPerHa * S), unit: 'công', amount: fmtVnd(mgmtPerHa * S * inp.laborUnitIndirect) },
      { label: 'Cộng nhân công gián tiếp (B.II)', quantity: fmtDec(totalIndirect), unit: 'công', amount: fmtVnd(indirectCost), isSubtotal: true },

      { label: `TỔNG DỰ TOÁN KHOANH NUÔI CÓ TRỒNG BỔ SUNG (${fmtDec(S)} ha)`, quantity: fmtDec(totalDirect + totalIndirect), unit: 'công', amount: fmtVnd(total), isTotal: true }
    ],
    caveats: [
      'Chuẩn Bảng 3 PL I TT 21/2023 (200 cây/ha, K=1,0, 6 năm): Trực tiếp = 101,24 công/ha; Gián tiếp = 16,83+ (Thiết kế 6,71 + QL 10%).',
      'Khi sử dụng ngân sách theo chính sách Nghị định 58/2024/NĐ-CP, đối chiếu định mức ngân sách cấp bình quân (2 triệu đ/ha/năm trong 3 năm đầu và 1 triệu đ/ha/năm trong 3 năm tiếp theo cho RĐD/RPH; 8 triệu đ/ha cho RSX rừng tự nhiên).'
    ]
  };
}

/* ============================================================================
 * 4. KHOANH NUÔI TỰ NHIÊN / NUÔI DƯỠNG RỪNG / LÀM GIÀU RỪNG (Điều 8 TT 21/2023 & NĐ 58/2024)
 * ============================================================================ */
export interface NaturalSilvInput {
  measure: 'khoanh_nuoi_tn' | 'nuoi_duong_tn' | 'lam_giau';
  areaHa: number;
  years: number; // KN tự nhiên: 6 năm; Nuôi dưỡng: 1–3 năm; Làm giàu: 4–6 năm
  kt: number;
  kl: number;
  kd: number;
  enrichTreesPerHa: number; // dùng cho làm giàu rừng (VD: 300–500 cây/ha)
  seedlingPrice: number;
  laborUnitDirect: number;
  laborUnitIndirect: number;
}

export function calcNaturalSilviculture(inp: NaturalSilvInput): CalcResult {
  const S = Math.max(0, inp.areaHa);
  const kMS = inp.kl * inp.kd;

  let measureName = '';
  let designPerHa = 4.9;
  let fieldWorkPerHa = 0;
  let protectPerHa = 0;
  let matCost = 0;
  let nd58RefLabel = '';
  let nd58RefAmount = 0;
  const detailRows: CalcLineItem[] = [];

  if (inp.measure === 'khoanh_nuoi_tn') {
    measureName = 'Khoanh nuôi xúc tiến tái sinh tự nhiên (không trồng bổ sung)';
    designPerHa = 4.9; // TT 21/2023: Thiết kế KNXTTS tự nhiên = 4,90 công/ha
    // Phát dọn dây leo, chặt cây cong queo sâu bệnh, sửa chồi tỉa cành năm 1–2 (mức tham chiếu ô mức KN1.1 = 12,30 công/ha/lần, làm 2 năm đầu)
    const tendPerHa = 12.3 * Math.min(2, inp.years) * inp.kt * kMS;
    protectPerHa = 7.28 * inp.years;
    fieldWorkPerHa = tendPerHa;
    nd58RefLabel = 'Định mức ngân sách cấp NĐ 58/2024 (1.000.000 đ/ha/năm × 6 năm)';
    nd58RefAmount = S * 1000000 * Math.min(6, inp.years);
    detailRows.push(
      { code: 'KN-TN1', label: `Phát dây leo, chặt cây sâu bệnh, tỉa sửa chồi (${Math.min(2, inp.years)} năm đầu)`, quantity: fmtDec(tendPerHa * S), unit: 'công', amount: fmtVnd(tendPerHa * S * inp.laborUnitDirect), note: `${fmtDec(tendPerHa)} công/ha` },
      { code: 'KN-TN2', label: `Bảo vệ, chống chặt phá & PCCCR (${inp.years} năm × 7,28 công/ha)`, quantity: fmtDec(protectPerHa * S), unit: 'công', amount: fmtVnd(protectPerHa * S * inp.laborUnitDirect) }
    );
  } else if (inp.measure === 'nuoi_duong_tn') {
    measureName = 'Nuôi dưỡng rừng tự nhiên / rừng trồng';
    designPerHa = 6.5; // TT 21/2023: TR.42 Thiết kế Nuôi dưỡng rừng = 6,50 công/ha
    const clearVines = 12.3 * inp.kt * kMS; // Phát dây leo, cây bụi xâm lấn
    const thinning = 18.5 * inp.kt * kMS; // Tỉa thưa cây cong queo, sâu bệnh, bị chèn ép & vệ sinh rừng
    protectPerHa = 7.28 * inp.years;
    fieldWorkPerHa = clearVines + thinning;
    nd58RefLabel = 'Đầu tư theo thiết kế – dự toán được duyệt (Điều 7, 11 NĐ 58/2024)';
    nd58RefAmount = 0;
    detailRows.push(
      { code: 'ND1', label: 'Phát dọn dây leo, cây bụi, cỏ dại xâm lấn', quantity: fmtDec(clearVines * S), unit: 'công', amount: fmtVnd(clearVines * S * inp.laborUnitDirect), note: `${fmtDec(clearVines)} công/ha` },
      { code: 'ND2', label: 'Chặt tỉa thưa cây cong queo, sâu bệnh, chèn ép & vệ sinh rừng', quantity: fmtDec(thinning * S), unit: 'công', amount: fmtVnd(thinning * S * inp.laborUnitDirect), note: `${fmtDec(thinning)} công/ha` },
      { code: 'ND3', label: `Bảo vệ rừng sau nuôi dưỡng (${inp.years} năm × 7,28 công/ha)`, quantity: fmtDec(protectPerHa * S), unit: 'công', amount: fmtVnd(protectPerHa * S * inp.laborUnitDirect) }
    );
  } else {
    measureName = 'Làm giàu rừng (theo băng / theo đám)';
    designPerHa = 6.71; // TT 21/2023: Thiết kế Làm giàu rừng = 6,71 công/ha
    const ratio = inp.enrichTreesPerHa / 200;
    const bandPrep = 18.5 * inp.kt * kMS; // Tạo băng/đám chặt & phát dây leo
    const plantOps = (3.08 + 0.98 + 1.18 + 3.45) * ratio * kMS; // Cuốc/lấp hố, bón phân, trồng bổ sung
    const careOps = (7.92 * inp.kt + 1.35 * ratio) * Math.min(3, inp.years) * kMS;
    protectPerHa = 7.28 * inp.years;
    fieldWorkPerHa = bandPrep + plantOps + careOps;
    const trees = Math.ceil(inp.enrichTreesPerHa * S);
    const matBase = trees * inp.seedlingPrice;
    matCost = matBase * 1.05;
    nd58RefLabel = 'Đầu tư theo thiết kế – dự toán được duyệt (Điều 7, 11 NĐ 58/2024)';
    detailRows.push(
      { code: 'VT', label: `Cây giống làm giàu (${inp.enrichTreesPerHa} cây/ha) + 5% vật tư phụ trợ`, quantity: fmtInt(trees), unit: 'cây', amount: fmtVnd(matCost) },
      { code: 'LG1', label: 'Tạo băng/đám trồng cây, luỗng phát dây leo, cây bụi', quantity: fmtDec(bandPrep * S), unit: 'công', amount: fmtVnd(bandPrep * S * inp.laborUnitDirect), note: `${fmtDec(bandPrep)} công/ha` },
      { code: 'LG2', label: `Cuốc hố, lấp hố, bón lót & trồng bổ sung (${inp.enrichTreesPerHa} cây/ha)`, quantity: fmtDec(plantOps * S), unit: 'công', amount: fmtVnd(plantOps * S * inp.laborUnitDirect), note: `${fmtDec(plantOps)} công/ha` },
      { code: 'LG3', label: `Chăm sóc rừng làm giàu (${Math.min(3, inp.years)} năm)`, quantity: fmtDec(careOps * S), unit: 'công', amount: fmtVnd(careOps * S * inp.laborUnitDirect), note: `${fmtDec(careOps)} công/ha` },
      { code: 'LG4', label: `Bảo vệ rừng (${inp.years} năm × 7,28 công/ha)`, quantity: fmtDec(protectPerHa * S), unit: 'công', amount: fmtVnd(protectPerHa * S * inp.laborUnitDirect) }
    );
  }

  const directPerHa = fieldWorkPerHa + protectPerHa;
  const totalDirect = directPerHa * S;
  const mgmtPerHa = directPerHa * 0.1;
  const indirectPerHa = designPerHa + mgmtPerHa;
  const totalIndirect = indirectPerHa * S;

  const directCost = totalDirect * inp.laborUnitDirect;
  const indirectCost = totalIndirect * inp.laborUnitIndirect;
  const total = matCost + directCost + indirectCost;

  return {
    title: `Định mức ${measureName}`,
    citation: 'Điều 8 & Phần II Phụ lục I — TT 21/2023/TT-BNNPTNT · Nghị định 58/2024/NĐ-CP',
    effectiveNote: 'Định mức thiết kế chính xác theo TT 21/2023 + Ô mức điều chỉnh theo Kt, Kl, Kd',
    formulaSummary: `Thiết kế = ${designPerHa} công/ha · Công trực tiếp = ${fmtDec(directPerHa)} công/ha · Quản lý/giám sát = 10% trực tiếp`,
    totalLabel: fmtVnd(total),
    unitAverageLabel: S > 0 ? `${fmtVnd(total / S)} / ha (${inp.years} năm)` : undefined,
    metrics: [
      { label: 'Công thiết kế', value: `${designPerHa} công/ha`, sub: `Tổng: ${fmtDec(designPerHa * S)} công` },
      { label: 'Công trực tiếp / ha', value: `${fmtDec(directPerHa)} công`, sub: `Gồm BVR ${fmtDec(protectPerHa)} công` },
      { label: 'Quản lý & giám sát', value: `${fmtDec(mgmtPerHa)} công/ha`, sub: '10% nhân công trực tiếp' },
      {
        label: nd58RefAmount > 0 ? 'Kinh phí NĐ 58/2024' : 'Suất chi phí / ha',
        value: nd58RefAmount > 0 ? fmtVnd(nd58RefAmount) : S > 0 ? fmtVnd(total / S) : '0 đ',
        sub: nd58RefAmount > 0 ? '1 tr đ/ha/năm' : `Chu kỳ ${inp.years} năm`
      }
    ],
    rows: [
      { label: 'I. CHI PHÍ TRỰC TIẾP (VẬT TƯ & NHÂN CÔNG)', amount: '', isSection: true },
      ...detailRows,
      { label: 'Cộng chi phí trực tiếp (I)', quantity: fmtDec(totalDirect), unit: 'công', amount: fmtVnd(matCost + directCost), isSubtotal: true },
      { label: 'II. NHÂN CÔNG GIÁN TIẾP (THIẾT KẾ & QUẢN LÝ)', amount: '', isSection: true },
      { code: 'TK', label: `Thiết kế kỹ thuật (${designPerHa} công/ha theo TT 21/2023)`, quantity: fmtDec(designPerHa * S), unit: 'công', amount: fmtVnd(designPerHa * S * inp.laborUnitIndirect) },
      { code: 'QL', label: 'Quản lý, giám sát, nghiệm thu (10% NC trực tiếp)', quantity: fmtDec(mgmtPerHa * S), unit: 'công', amount: fmtVnd(mgmtPerHa * S * inp.laborUnitIndirect) },
      { label: 'Cộng nhân công gián tiếp (II)', quantity: fmtDec(totalIndirect), unit: 'công', amount: fmtVnd(indirectCost), isSubtotal: true },
      ...(nd58RefAmount > 0
        ? [{ code: 'NĐ58', label: nd58RefLabel, quantity: `${fmtDec(S)} ha`, unit: `${Math.min(6, inp.years)} năm`, amount: fmtVnd(nd58RefAmount) }]
        : []),
      { label: `TỔNG DỰ TOÁN (${fmtDec(S)} ha)`, quantity: fmtDec(totalDirect + totalIndirect), unit: 'công', amount: fmtVnd(total), isTotal: true }
    ],
    caveats: [
      'Định mức thiết kế theo TT 21/2023: Khoanh nuôi tự nhiên = 4,90 công/ha; Nuôi dưỡng rừng = 6,50 công/ha; Làm giàu rừng = 6,71 công/ha.',
      'Theo Điều 6 & 10 Nghị định 58/2024/NĐ-CP: Mức cấp kinh phí khoanh nuôi xúc tiến tái sinh tự nhiên bình quân 1.000.000 đồng/ha/năm trong 6 năm (rừng đặc dụng, phòng hộ).'
    ]
  };
}

/* ============================================================================
 * 5. THIẾT KẾ KỸ THUẬT – DỰ TOÁN CÔNG TRÌNH LÂM SINH (TT 21/2023 & TT 23/2016)
 * ============================================================================ */
export interface SilvDesignInput {
  workType: 'trong_rung' | 'kn_bo_sung' | 'lam_giau' | 'nuoi_duong' | 'kn_tu_nhien' | 'cham_soc';
  areaHa: number;
  kl: number; // cự ly di chuyển
  kd: number; // độ dốc
  laborUnit: number; // đ/công kỹ thuật
  vatPct: number; // 0 / 8 / 10
}

export const SILV_DESIGN_NORMS: Record<SilvDesignInput['workType'], { label: string; norm: number }> = {
  trong_rung: { label: 'Thiết kế Trồng rừng (đồi núi / ngập mặn)', norm: 7.03 },
  kn_bo_sung: { label: 'Thiết kế Khoanh nuôi XTTS có trồng bổ sung', norm: 6.71 },
  lam_giau: { label: 'Thiết kế Làm giàu rừng', norm: 6.71 },
  nuoi_duong: { label: 'Thiết kế Nuôi dưỡng rừng', norm: 6.5 },
  kn_tu_nhien: { label: 'Thiết kế Khoanh nuôi XTTS tự nhiên', norm: 4.9 },
  cham_soc: { label: 'Thiết kế Chăm sóc rừng trồng', norm: 4.61 }
};

export function calcSilvDesign(inp: SilvDesignInput): CalcResult {
  const S = Math.max(0, inp.areaHa);
  const meta = SILV_DESIGN_NORMS[inp.workType];
  const adjNorm = meta.norm * inp.kl * inp.kd;
  const totalDays = S * adjNorm;
  const fieldDays = totalDays * 0.65; // ngoại nghiệp khảo sát, phân lô, đo đạc
  const officeDays = totalDays * 0.35; // nội nghiệp bản đồ VN-2000 & dự toán

  const directLabor = totalDays * inp.laborUnit;
  const materials = directLabor * 0.05; // vật tư, in ấn bản đồ, văn phòng phẩm (5%)
  const directTotal = directLabor + materials;
  const overhead = directTotal * 0.05; // Chi phí chung 5,0% (TT 23/2016/TT-BNNPTNT)
  const taxableIncome = (directTotal + overhead) * 0.055; // Thu nhập chịu thuế tính trước 5,5%
  const preTax = directTotal + overhead + taxableIncome;
  const vat = preTax * (inp.vatPct / 100);
  const grandTotal = preTax + vat;

  return {
    title: `Dự toán ${meta.label}`,
    citation: 'Phụ lục I Thông tư 21/2023/TT-BNNPTNT (ô mức thiết kế) · Cơ cấu chi phí tham chiếu TT 23/2016/TT-BNNPTNT',
    effectiveNote: 'Định mức thiết kế chính xác theo TT 21/2023 (thay thế định mức cũ QĐ 38/2005)',
    formulaSummary: `Mđc = ${meta.norm} công/ha × Kl(${inp.kl}) × Kd(${inp.kd}) = ${fmtDec(adjNorm)} công/ha · Chi phí chung 5% · TNCTTT 5,5% · VAT ${inp.vatPct}%`,
    totalLabel: fmtVnd(grandTotal),
    unitAverageLabel: S > 0 ? `${fmtVnd(grandTotal / S)} / ha` : undefined,
    metrics: [
      { label: 'Định mức thiết kế', value: `${fmtDec(adjNorm)} công/ha`, sub: `Gốc TT 21: ${meta.norm} công/ha` },
      { label: 'Tổng ngày công', value: `${fmtDec(totalDays)} công`, sub: `Ngoại nghiệp ~65% · Nội nghiệp ~35%` },
      { label: 'Trước thuế (TT+C+TL)', value: fmtVnd(preTax), sub: 'Gồm CPC 5% & TNCTTT 5,5%' },
      { label: 'Đơn giá thiết kế / ha', value: S > 0 ? fmtVnd(grandTotal / S) : '0 đ', sub: `Đã gồm VAT ${inp.vatPct}%` }
    ],
    rows: [
      { label: 'I. CHI PHÍ TRỰC TIẾP (T)', amount: '', isSection: true },
      { code: 'T1', label: 'Nhân công khảo sát ngoại nghiệp, phân chia lô khoảnh (~65%)', quantity: fmtDec(fieldDays), unit: 'công', amount: fmtVnd(fieldDays * inp.laborUnit) },
      { code: 'T2', label: 'Nhân công nội nghiệp, biên tập bản đồ VN-2000 & dự toán (~35%)', quantity: fmtDec(officeDays), unit: 'công', amount: fmtVnd(officeDays * inp.laborUnit) },
      { code: 'T3', label: 'Vật tư, thiết bị đo, in ấn bản đồ & hồ sơ thiết kế (≤ 5% NC)', quantity: '5%', unit: 'NC', amount: fmtVnd(materials) },
      { label: 'Cộng chi phí trực tiếp (T)', amount: fmtVnd(directTotal), isSubtotal: true },

      { label: 'II. CHI PHÍ CHUNG, THU NHẬP & THUẾ', amount: '', isSection: true },
      { code: 'C', label: 'Chi phí chung (5,0% chi phí trực tiếp)', quantity: '5,0%', unit: 'T', amount: fmtVnd(overhead) },
      { code: 'TL', label: 'Thu nhập chịu thuế tính trước (5,5% × (T + C))', quantity: '5,5%', unit: 'T+C', amount: fmtVnd(taxableIncome) },
      { code: 'G', label: 'Giá trị dự toán thiết kế trước thuế', amount: fmtVnd(preTax), isSubtotal: true },
      { code: 'VAT', label: `Thuế giá trị gia tăng (${inp.vatPct}%)`, quantity: `${inp.vatPct}%`, unit: 'G', amount: fmtVnd(vat) },
      { label: `TỔNG DỰ TOÁN THIẾT KẾ KỸ THUẬT (${fmtDec(S)} ha)`, quantity: fmtDec(totalDays), unit: 'công', amount: fmtVnd(grandTotal), isTotal: true }
    ],
    caveats: [
      'Định mức gốc TT 21/2023/TT-BNNPTNT: Trồng rừng 7,03 công/ha; Khoanh nuôi có trồng bổ sung / Làm giàu rừng 6,71 công/ha; Nuôi dưỡng rừng 6,50 công/ha; Khoanh nuôi tự nhiên 4,90 công/ha; Chăm sóc rừng 4,61 công/ha.',
      'Nếu chủ rừng tự thiết kế (không thuê tư vấn/nhà thầu), không tính khoản Thu nhập chịu thuế tính trước (5,5%) và thuế VAT.'
    ]
  };
}

/* ============================================================================
 * 6. TUẦN TRA BẢO VỆ RỪNG (Điều 10 TT 21/2023) & KHOÁN/CẤP KINH PHÍ BVR (NĐ 58/2024)
 * ============================================================================ */
export interface PatrolBvrInput {
  mode: 'tt21_patrol' | 'nd58_budget';
  areaHa: number;
  years: number;
  // Mode A: TT 21/2023
  ki: number; // 1.0 (<20km) | 1.05 (>=20km)
  kj: number; // 1.0 (Rừng trồng) | 1.05 (Rừng tự nhiên)
  laborUnit: number;
  materialPct: number; // tối đa 5%
  // Mode B: NĐ 58/2024
  nd58Zone: 'kv1' | 'kv23' | 'coastal'; // 500k | 600k | 750k (1,5 lần)
  includeFirstYearContractFee: boolean; // 50.000 đ/ha lập hồ sơ lần đầu
  mgmtPct: number; // tối đa 7% kiểm tra, nghiệm thu, quản lý
}

export function calcPatrolBvr(inp: PatrolBvrInput): CalcResult {
  const S = Math.max(0, inp.areaHa);
  const Y = Math.max(1, inp.years);

  if (inp.mode === 'tt21_patrol') {
    const baseNorm = 7.28; // Định mức gốc chuẩn TT 21/2023 (Ki=1,0; Kj=1,0)
    const adjNorm = baseNorm * inp.ki * inp.kj; // 7,28 đến 8,0262 (~8,03) công/ha/năm
    const daysPerYear = S * adjNorm;
    const totalDays = daysPerYear * Y;
    const laborCost = totalDays * inp.laborUnit;
    const matPctClamped = Math.min(5, Math.max(0, inp.materialPct));
    const matCost = laborCost * (matPctClamped / 100);
    const total = laborCost + matCost;

    return {
      title: 'Định mức Tuần tra Bảo vệ rừng (theo ngày công)',
      citation: 'Điều 10 & Phụ lục II — Thông tư 21/2023/TT-BNNPTNT (kế thừa PL VII TT 67/2026)',
      effectiveNote: 'Chuẩn Điều 10 TT 21/2023: Định mức gốc 7,28 công/ha/năm × Ki × Kj (từ 7,28 đến 8,03 công/ha/năm)',
      formulaSummary: `Mđc = 7,28 × Ki(${inp.ki}) × Kj(${inp.kj}) = ${fmtDec(adjNorm)} công/ha/năm · Vật tư ≤ 5% nhân công`,
      totalLabel: fmtVnd(total),
      unitAverageLabel: S > 0 ? `${fmtVnd(total / S / Y)} / ha / năm` : undefined,
      metrics: [
        { label: 'Định mức điều chỉnh', value: `${fmtDec(adjNorm)} công/ha/năm`, sub: 'Gốc 7,28 × Ki × Kj' },
        { label: 'Tổng ngày công', value: `${fmtDec(totalDays)} công`, sub: `${fmtDec(daysPerYear)} công/năm × ${Y} năm` },
        { label: 'Kinh phí nhân công', value: fmtVnd(laborCost), sub: `${fmtVnd(inp.laborUnit)}/công` },
        { label: `Vật tư (${matPctClamped}% ≤ 5%)`, value: fmtVnd(matCost), sub: 'Trần tối đa 5% giá trị NC' }
      ],
      rows: [
        { label: 'I. TÍNH NGÀY CÔNG TUẦN TRA BẢO VỆ RỪNG (ĐIỀU 10 TT 21/2023)', amount: '', isSection: true },
        { code: '1', label: 'Định mức gốc điều kiện bình thường (Ki=1,0; Kj=1,0)', quantity: '7,28', unit: 'công/ha/năm', amount: '—' },
        { code: '2', label: `Định mức sau điều chỉnh Ki(${inp.ki}) × Kj(${inp.kj})`, quantity: fmtDec(adjNorm), unit: 'công/ha/năm', amount: '—' },
        { code: '3', label: `Tổng ngày công tuần tra (${fmtDec(S)} ha × ${Y} năm)`, quantity: fmtDec(totalDays), unit: 'công', amount: fmtVnd(laborCost) },
        { label: 'II. CHI PHÍ VẬT TƯ, DỤNG CỤ TUẦN TRA', amount: '', isSection: true },
        { code: '4', label: `Chi phí vật tư tuần tra (${matPctClamped}% giá trị nhân công, trần ≤ 5%)`, quantity: `${matPctClamped}%`, unit: 'NC', amount: fmtVnd(matCost) },
        { label: `TỔNG DỰ TOÁN TUẦN TRA BVR (${Y} năm)`, quantity: fmtDec(totalDays), unit: 'công', amount: fmtVnd(total), isTotal: true }
      ],
      caveats: [
        'Khắc phục lỗi nhân đôi hệ số: Con số 7,28–8,03 công/ha/năm trong Điều 10 TT 21/2023 CHÍNH LÀ kết quả của 7,28 × Ki × Kj (tối thiểu 7,28×1,0×1,0 = 7,28; tối đa 7,28×1,05×1,05 = 8,03).',
        'Ki = 1,0 khi cự ly di chuyển không cơ giới < 20 km; Ki = 1,05 khi ≥ 20 km. Kj = 1,0 đối với rừng trồng; Kj = 1,05 đối với rừng tự nhiên.'
      ]
    };
  }

  // Mode B: Cấp / Khoán kinh phí BVR theo Nghị định 58/2024/NĐ-CP
  const ratePerHaYear = inp.nd58Zone === 'kv1' ? 500000 : inp.nd58Zone === 'kv23' ? 600000 : 750000;
  const zoneLabel =
    inp.nd58Zone === 'kv1'
      ? 'Xã khu vực I — Bình quân 500.000 đ/ha/năm'
      : inp.nd58Zone === 'kv23'
      ? 'Xã khu vực II, III (1,2 lần) — 600.000 đ/ha/năm'
      : 'Rừng ven biển (1,5 lần) — 750.000 đ/ha/năm';

  const baseBudget = S * ratePerHaYear * Y;
  const contractFee = inp.includeFirstYearContractFee ? S * 50000 : 0;
  const mgmtFee = baseBudget * (Math.min(7, Math.max(0, inp.mgmtPct)) / 100);
  const total = baseBudget + contractFee + mgmtFee;

  return {
    title: 'Kinh phí Cấp / Khoán Bảo vệ rừng (Nghị định 58/2024/NĐ-CP)',
    citation: 'Điều 5, Điều 9, Điều 12 & Điều 19 — Nghị định 58/2024/NĐ-CP (HL 15/07/2024)',
    effectiveNote: 'Mức ngân sách Nhà nước cấp/khoán bảo vệ rừng đặc dụng, phòng hộ và rừng tự nhiên đóng cửa rừng',
    formulaSummary: `${zoneLabel} × ${fmtDec(S)} ha × ${Y} năm + Lập hồ sơ lần đầu (50.000 đ/ha) + Quản lý, kiểm tra (≤ 7%)`,
    totalLabel: fmtVnd(total),
    unitAverageLabel: S > 0 ? `${fmtVnd(total / S / Y)} / ha / năm` : undefined,
    metrics: [
      { label: 'Mức cấp / khoán chuẩn', value: fmtVnd(ratePerHaYear), sub: '/ ha / năm' },
      { label: `Kinh phí BVR (${Y} năm)`, value: fmtVnd(baseBudget), sub: `${fmtDec(S)} ha` },
      { label: 'Lập hồ sơ giao khoán', value: fmtVnd(contractFee), sub: '50.000 đ/ha (lần đầu)' },
      { label: `Quản lý, nghiệm thu (${inp.mgmtPct}%)`, value: fmtVnd(mgmtFee), sub: 'Tối đa 7% kinh phí BVR' }
    ],
    rows: [
      { label: 'I. KINH PHÍ BẢO VỆ RỪNG THEO NGHỊ ĐỊNH 58/2024/NĐ-CP', amount: '', isSection: true },
      { code: '1', label: `Kinh phí bảo vệ / khoán BVR (${zoneLabel})`, quantity: `${fmtDec(S)} × ${Y}`, unit: 'ha·năm', amount: fmtVnd(baseBudget) },
      { code: '2', label: 'Chi phí lập hồ sơ giao khoán bảo vệ rừng lần đầu (50.000 đ/ha)', quantity: inp.includeFirstYearContractFee ? fmtDec(S) : '0', unit: 'ha', amount: fmtVnd(contractFee) },
      { code: '3', label: `Chi phí quản lý, kiểm tra, nghiệm thu (${inp.mgmtPct}%, tối đa 7%)`, quantity: `${inp.mgmtPct}%`, unit: 'KP BVR', amount: fmtVnd(mgmtFee) },
      { label: `TỔNG KINH PHÍ BẢO VỆ RỪNG (${Y} năm)`, quantity: `${fmtDec(S)} ha`, unit: `${Y} năm`, amount: fmtVnd(total), isTotal: true }
    ],
    caveats: [
      'Theo Nghị định 58/2024/NĐ-CP: Mức bình quân 500.000 đ/ha/năm (KV I); 600.000 đ/ha/năm (xã KV II, III); 1,5 lần đối với rừng ven biển (750.000 đ/ha/năm). HĐND cấp tỉnh có thể quy định mức cụ thể cao hơn từ ngân sách địa phương.',
      'Diện tích nhận khoán tối đa theo quy định: hộ gia đình/cá nhân tối đa 30 ha/hộ; cộng đồng dân cư theo năng lực thực tế.'
    ]
  };
}

/* ============================================================================
 * 7. KIỂM KÊ RỪNG & THEO DÕI DIỄN BIẾN RỪNG (Phụ lục I — 03/VBHN-BNNMT, HL 01/01/2026)
 * ============================================================================ */
export interface InventoryKkrInput {
  areaHa: number;
  communes: number;
  villages: number;
  ownerGroup: 'group1' | 'group2'; // Nhóm I: 0,05 công/ha | Nhóm II: 0,01 công/ha
  gpsKm: number; // Kiểm kê diện tích sai số lớn bằng GPS (0,5 công/km)
  travelKm: number; // Di chuyển thực địa (0,2 công/km)
  otcPlanted: number; // ÔTC 500 m2 rừng trồng (3,0 công/ÔTC)
  otcNatural: number; // ÔTC 1.000 m2 rừng tự nhiên (8,55 công/ÔTC)
  mapSheets: number; // Số mảnh bản đồ cấp xã hoàn thiện (10 công/mảnh)
  reportTables: number; // Số biểu kiểm kê (0,2 công/biểu)
  includeProposal: boolean; // Đề cương dự toán (20 công/nhiệm vụ)
  // Đơn giá công theo công thức Phần I Phụ lục I 03/VBHN-BNNMT
  lcs: number; // 2.340.000 đ
  k1: number; // Hệ số lương TB (VD 3,33)
  k2: number; // BHXH, BHYT, BHTN, KPCĐ (0,235)
  k3: number; // Hệ số khó khăn thực địa theo PCKV: 1,0 (0-0,2) | 1,2 (0,3-0,5) | 1,4 (>0,5)
  workDaysPerMonth: number; // 22 ngày
  p8Pct: number; // Máy móc ≤ 5%
  p9Pct: number; // Vật tư ≤ 5%
  t4Pct: number; // Quản lý CĐT ≤ 7%
  vatPct: number;
}

function getKkrMapDaysPerCommune(areaPerCommune: number): number {
  if (areaPerCommune < 500) return 2;
  if (areaPerCommune < 1000) return 3;
  if (areaPerCommune < 3000) return 4;
  if (areaPerCommune < 5000) return 5;
  if (areaPerCommune < 10000) return 6;
  if (areaPerCommune < 30000) return 7;
  return 8;
}

export function calcInventoryKkr(inp: InventoryKkrInput): CalcResult {
  const S = Math.max(0, inp.areaHa);
  const C = Math.max(1, inp.communes);
  const areaPerCommune = S / C;

  // Công thức Tngày chuẩn Phần I Mục 2 Phụ lục I — 03/VBHN-BNNMT:
  // Tngày = (LCS * K1 + LCS * K1 * K2) * K3 * K4 / Số ngày làm việc trong tháng
  const baseMonth = inp.lcs * inp.k1 * (1 + inp.k2);
  const tDayField = (baseMonth * inp.k3 * 1.25) / inp.workDaysPerMonth; // K4 = 1,25 thực địa
  const tDayOffice = (baseMonth * 1.0 * 1.0) / inp.workDaysPerMonth; // K3 = 1,0; K4 = 1,0 nội nghiệp

  // P1: Công tác chuẩn bị (tính theo công nội nghiệp)
  const mapPrepPerCommune = getKkrMapDaysPerCommune(areaPerCommune);
  const p1Days =
    (inp.includeProposal ? 20 : 0) + // Mục 1: Đề cương dự toán
    C * 5 + // Mục 2.2: Kế hoạch cấp xã / chủ rừng nhóm II
    C * mapPrepPerCommune + // Mục 4.1: Bản đồ phục vụ KKR theo bậc diện tích
    S * 0.00005 + // Mục 4.2: Tài liệu phục vụ KKR
    C * 2; // Mục 4.3: Bàn giao bản đồ, tài liệu
  const p1 = p1Days * tDayOffice;

  // P2: Công tác thực địa (tính theo công thực địa K3 × K4=1,25)
  const ownerRate = inp.ownerGroup === 'group1' ? 0.05 : 0.01;
  const p2Days =
    C * 2 + // Mục 6: Hội nghị triển khai cấp xã
    inp.villages * 2 + // Mục 7: Họp thôn bản
    S * 0.004 + // Mục 8: Rà soát trạng thái và ranh giới lô
    S * ownerRate + // Mục 9.1 / 9.2: Thu thập phiếu kiểm kê theo chủ rừng
    inp.gpsKm * 0.5 + // Mục 10.1: Đo GPS lô sai số lớn
    inp.otcPlanted * 3.0 + // Mục 10.2: ÔTC 500m2 rừng trồng
    inp.otcNatural * 8.55 + // Mục 10.3: ÔTC 1.000m2 rừng tự nhiên
    inp.travelKm * 0.2; // Mục 11: Di chuyển thực địa
  const p2 = p2Days * tDayField;

  // P3: Kiểm tra, nghiệm thu thực địa = 7% P2
  const p3 = p2 * 0.07;

  // P4: Công tác nội nghiệp
  const profileRate = inp.ownerGroup === 'group1' ? 0.007 + 0.004 : 0.004; // Mục 17.1 vs 17.2
  const p4Days =
    S * 0.006 + // Mục 12.1: Số hóa bản đồ, hiệu chỉnh thuộc tính
    S * 0.006 + // Mục 12.2: Phân chia đánh lại số lô
    S * 0.001 + // Mục 13: Tính toán trữ lượng các-bon lô kiểm kê
    inp.mapSheets * 10 + // Mục 14.1: Hoàn thiện bản đồ xã / chủ rừng nhóm II
    inp.reportTables * 0.2 + // Mục 14.2: Tính toán xây dựng biểu
    S * profileRate; // Mục 17: Lập hồ sơ quản lý rừng
  const p4 = p4Days * tDayOffice;

  // P5: Kiểm tra, nghiệm thu nội nghiệp = 15% P4
  const p5 = p4 * 0.15;

  // P6..P11 theo đúng công thức Phần I Mục 3b — 03/VBHN-BNNMT
  const p6 = (p1 + p2 + p3 + p4 + p5) * 0.067; // Phục vụ 6,7%
  const p7 = (p1 + p2 + p3 + p4 + p5 + p6) * 0.12; // Quản lý đơn vị thực hiện 12%
  const sum1to7 = p1 + p2 + p3 + p4 + p5 + p6 + p7;
  const p8 = sum1to7 * (Math.min(5, Math.max(0, inp.p8Pct)) / 100); // Máy móc thiết bị ≤ 5%
  const p9 = sum1to7 * (Math.min(5, Math.max(0, inp.p9Pct)) / 100); // Vật tư dụng cụ, điện nước ≤ 5%
  const p11 = (sum1to7 + p8 + p9) * 0.055; // Thu nhập chịu thuế tính trước 5,5%
  const t2 = sum1to7 + p8 + p9 + p11; // Chi phí kiểm kê rừng
  const t4 = t2 * (Math.min(7, Math.max(0, inp.t4Pct)) / 100); // Quản lý CĐT ≤ 7%
  const preVat = t2 + t4;
  const vat = preVat * (inp.vatPct / 100);
  const total = preVat + vat;

  return {
    title: 'Dự toán Kiểm kê rừng & Theo dõi Diễn biến rừng',
    citation: 'Phụ lục I — Văn bản hợp nhất 03/VBHN-BNNMT (TT 11/2024 + TT 84/2025, HL 01/01/2026)',
    effectiveNote: 'Áp dụng chính xác bảng định mức Mục II (P1–P11, T4) và công thức Tngày của 03/VBHN-BNNMT',
    formulaSummary: `Tngày thực địa = ${fmtVnd(tDayField)} (K3=${inp.k3}, K4=1,25) · Tngày nội nghiệp = ${fmtVnd(tDayOffice)} · P3=7%P2, P5=15%P4, P6=6,7%, P7=12%, P8≤5%, P9≤5%, P11=5,5%`,
    totalLabel: fmtVnd(total),
    unitAverageLabel: S > 0 ? `${fmtVnd(total / S)} / ha` : undefined,
    metrics: [
      { label: 'Đơn giá công thực địa', value: fmtVnd(tDayField), sub: `K3=${inp.k3} · K4=1,25` },
      { label: 'Đơn giá công nội nghiệp', value: fmtVnd(tDayOffice), sub: `LCS=${fmtInt(inp.lcs)} · K1=${inp.k1}` },
      { label: 'Tổng ngày công định mức', value: `${fmtDec(p1Days + p2Days + p4Days)} công`, sub: `CB ${fmtDec(p1Days)} · TĐ ${fmtDec(p2Days)} · NN ${fmtDec(p4Days)}` },
      { label: 'Suất chi phí / ha', value: S > 0 ? fmtVnd(total / S) : '0 đ', sub: `Gồm T4 (${inp.t4Pct}%) & VAT (${inp.vatPct}%)` }
    ],
    rows: [
      { label: 'A. CHI PHÍ KIỂM KÊ RỪNG TRỰC TIẾP (P1 – P5)', amount: '', isSection: true },
      { code: 'P1', label: `Công tác chuẩn bị (đề cương, kế hoạch, bản đồ ${mapPrepPerCommune}c/xã, bàn giao)`, quantity: fmtDec(p1Days), unit: 'công NN', amount: fmtVnd(p1) },
      { code: 'P2', label: `Công tác thực địa (rà soát, phiếu ${ownerRate}c/ha, GPS, ${inp.otcPlanted} ÔTC RT, ${inp.otcNatural} ÔTC RTN)`, quantity: fmtDec(p2Days), unit: 'công TĐ', amount: fmtVnd(p2) },
      { code: 'P3', label: 'Kiểm tra, nghiệm thu thực địa (= 7% × P2)', quantity: '7%', unit: 'P2', amount: fmtVnd(p3) },
      { code: 'P4', label: 'Công tác nội nghiệp (số hóa, đánh lô, các-bon, bản đồ, biểu, hồ sơ QL)', quantity: fmtDec(p4Days), unit: 'công NN', amount: fmtVnd(p4) },
      { code: 'P5', label: 'Kiểm tra, nghiệm thu nội nghiệp (= 15% × P4)', quantity: '15%', unit: 'P4', amount: fmtVnd(p5) },
      { label: 'B. CHI PHÍ PHỤC VỤ, QUẢN LÝ, THIẾT BỊ & THUẾ (P6 – T4)', amount: '', isSection: true },
      { code: 'P6', label: 'Chi phí phục vụ (= 6,7% × (P1..P5))', quantity: '6,7%', unit: 'P1–P5', amount: fmtVnd(p6) },
      { code: 'P7', label: 'Chi phí quản lý đơn vị thực hiện (= 12% × (P1..P6))', quantity: '12%', unit: 'P1–P6', amount: fmtVnd(p7) },
      { code: 'P8', label: `Chi phí máy móc, thiết bị kiểm kê (${inp.p8Pct}% ≤ 5% × (P1..P7))`, quantity: `${inp.p8Pct}%`, unit: 'P1–P7', amount: fmtVnd(p8) },
      { code: 'P9', label: `Chi phí vật tư dụng cụ, điện nước, liên lạc (${inp.p9Pct}% ≤ 5%)`, quantity: `${inp.p9Pct}%`, unit: 'P1–P7', amount: fmtVnd(p9) },
      { code: 'P11', label: 'Thu nhập chịu thuế tính trước (= 5,5% × (P1..P10))', quantity: '5,5%', unit: 'P1–P10', amount: fmtVnd(p11) },
      { label: 'Cộng chi phí thực hiện kiểm kê (T2)', amount: fmtVnd(t2), isSubtotal: true },
      { code: 'T4', label: `Chi phí quản lý dự án của chủ đầu tư (${inp.t4Pct}% ≤ 7% × T2)`, quantity: `${inp.t4Pct}%`, unit: 'T2', amount: fmtVnd(t4) },
      { code: 'VAT', label: `Thuế giá trị gia tăng (${inp.vatPct}%)`, quantity: `${inp.vatPct}%`, unit: 'T2+T4', amount: fmtVnd(vat) },
      { label: `TỔNG DỰ TOÁN KIỂM KÊ RỪNG (${fmtDec(S)} ha)`, quantity: fmtDec(p1Days + p2Days + p4Days), unit: 'công', amount: fmtVnd(total), isTotal: true }
    ],
    caveats: [
      'Công thức Tngày và kết cấu P1–P11, T4 tuân thủ 100% Phụ lục I Văn bản hợp nhất 03/VBHN-BNNMT (sửa đổi theo TT 84/2025/TT-BNNMT, hiệu lực 01/01/2026).',
      'Chi phí Điều tra hiện trạng rừng phục vụ kiểm kê (T1) tính riêng theo VBHN 06/VBHN-BNNMT (TT 05/2024) và Chi phí phần mềm kiểm kê (T3) tính theo quy định CNTT.'
    ]
  };
}

/* ============================================================================
 * 8. GIAO RỪNG & CHO THUÊ RỪNG (Thông tư 58/2025/TT-BNNMT — HL 27/11/2025)
 * ============================================================================ */
export type AllocOtcType =
  | 'nat_500'
  | 'nat_1000'
  | 'planted_100'
  | 'planted_500'
  | 'bamboo_100'
  | 'bamboo_500'
  | 'bamboo_1000'
  | 'mixed_500'
  | 'mixed_1000';

export const ALLOC_OTC_NORMS: Record<
  AllocOtcType,
  { label: string; fieldDays: number; officeDays: number; plotAreaM2: number; samplePct: number }
> = {
  nat_500: { label: 'Rừng gỗ tự nhiên / ngập mặn — ÔTC 500 m² (5,0c TĐ / 0,3c NN)', fieldDays: 5.0, officeDays: 0.3, plotAreaM2: 500, samplePct: 0.015 },
  nat_1000: { label: 'Rừng gỗ tự nhiên / ngập mặn — ÔTC 1.000 m² (8,5c TĐ / 0,5c NN)', fieldDays: 8.5, officeDays: 0.5, plotAreaM2: 1000, samplePct: 0.015 },
  planted_100: { label: 'Rừng trồng — ÔTC 100 m² (1,5c TĐ / 0,15c NN)', fieldDays: 1.5, officeDays: 0.15, plotAreaM2: 100, samplePct: 0.02 },
  planted_500: { label: 'Rừng trồng — ÔTC 500 m² (3,0c TĐ / 0,25c NN)', fieldDays: 3.0, officeDays: 0.25, plotAreaM2: 500, samplePct: 0.02 },
  bamboo_100: { label: 'Rừng tre nứa — ÔTC 100 m² / 6 bụi (2,0c TĐ / 0,15c NN)', fieldDays: 2.0, officeDays: 0.15, plotAreaM2: 100, samplePct: 0.015 },
  bamboo_500: { label: 'Rừng tre nứa — ÔTC 500 m² (3,5c TĐ / 0,3c NN)', fieldDays: 3.5, officeDays: 0.3, plotAreaM2: 500, samplePct: 0.015 },
  bamboo_1000: { label: 'Rừng tre nứa — ÔTC 1.000 m² (6,0c TĐ / 0,5c NN)', fieldDays: 6.0, officeDays: 0.5, plotAreaM2: 1000, samplePct: 0.015 },
  mixed_500: { label: 'Rừng hỗn giao — ÔTC 500 m² (4,0c TĐ / 0,3c NN)', fieldDays: 4.0, officeDays: 0.3, plotAreaM2: 500, samplePct: 0.015 },
  mixed_1000: { label: 'Rừng hỗn giao — ÔTC 1.000 m² (7,5c TĐ / 0,5c NN)', fieldDays: 7.5, officeDays: 0.5, plotAreaM2: 1000, samplePct: 0.015 }
};

export const ALLOC_MAP_SCALES = [
  { key: '1000', label: 'Tỷ lệ 1/1.000 (6,6 công/mảnh)', days: 6.6 },
  { key: '2000', label: 'Tỷ lệ 1/2.000 (7,9 công/mảnh)', days: 7.9 },
  { key: '5000', label: 'Tỷ lệ 1/5.000 (9,5 công/mảnh)', days: 9.5 },
  { key: '10000', label: 'Tỷ lệ 1/10.000 (11,4 công/mảnh)', days: 11.4 }
] as const;

export interface ForestAllocInput {
  areaHa: number;
  recipientType: 'org_community' | 'household';
  householdCount: number; // dùng khi recipientType === 'household'
  otcType: AllocOtcType;
  otcCount: number; // người dùng có thể nhập số ÔTC thực tế (hoặc lấy gợi ý)
  boundaryKm: number; // Mục 8: 0,7 công/km
  mapScaleKey: '1000' | '2000' | '5000' | '10000';
  mapSheets: number;
  includeCommuneReports: boolean; // Mục 5, 6, 7, 10.2, 16, 17, 18
  // Công thức Tngày chuẩn TT 58/2025/TT-BNNMT
  lcs: number; // 2.340.000
  k1: number; // Hệ số lương TB (VD 3,33)
  k2Field: number; // Phụ cấp lưu động ngoại nghiệp (chuẩn 0,6 theo TT 58/2025 trang 5)
  k3: number; // Phụ cấp khu vực (0 – 0,7)
  k4: number; // BHXH, BHYT, BHTN, KPCĐ (0,235)
  k5: number; // Hệ số khó khăn địa hình (1,0 / 1,2 / 1,4)
  workDaysPerMonth: number; // 22 ngày
  vatPct: number;
}

function getTieredCommuneDays(areaHa: number, table: [number, number][]): number {
  for (const [limit, val] of table) {
    if (areaHa < limit) return val;
  }
  return table[table.length - 1][1];
}

export function calcForestAlloc(inp: ForestAllocInput): CalcResult {
  const S = Math.max(0, inp.areaHa);
  const otcMeta = ALLOC_OTC_NORMS[inp.otcType];
  const mapMeta = ALLOC_MAP_SCALES.find((m) => m.key === inp.mapScaleKey) || ALLOC_MAP_SCALES[2];

  // Công thức Tngày chuẩn trang 5 TT 58/2025/TT-BNNMT:
  // Tngày = (LCS * (K1 + K2 + K3) + LCS * (K1 + K2 + K3) * K4) * K5 * K6 / Số ngày làm việc/tháng
  const fieldBase = inp.lcs * (inp.k1 + inp.k2Field + inp.k3) * (1 + inp.k4);
  const officeBase = inp.lcs * (inp.k1 + 0 + inp.k3) * (1 + inp.k4);
  const tDayField = (fieldBase * inp.k5 * 1.25) / inp.workDaysPerMonth; // K6 = 1,25 ngoại nghiệp
  const tDayOffice = (officeBase * 1.0 * 1.0) / inp.workDaysPerMonth; // K5=1,0; K6=1,0 nội nghiệp

  // B.I Ngoại nghiệp (Mục 8, 9, 10.1, 11)
  const boundaryDays = inp.boundaryKm * 0.7; // Mục 8
  const otcFieldDays = inp.otcCount * otcMeta.fieldDays; // Mục 9
  const publicReviewDays = inp.includeCommuneReports ? 4.0 : 0; // Mục 10.1: Niêm yết công khai thôn

  let handoverDays = 0;
  let dossierDays = 0;
  if (inp.recipientType === 'org_community') {
    // Mục 11.1 (công/ha)
    const handoverRate =
      S < 30 ? 0.2 : S < 100 ? 0.18 : S < 500 ? 0.15 : S < 1000 ? 0.1 : 0.05;
    handoverDays = S * handoverRate;
    // Mục 14.1 (công/ha)
    const dossierRate = S < 100 ? 0.03 : S < 500 ? 0.025 : S < 1000 ? 0.02 : 0.015;
    dossierDays = S * dossierRate;
  } else {
    const hh = Math.max(1, inp.householdCount);
    const avgHa = S / hh;
    // Mục 11.2 (công/chủ rừng theo diện tích bình quân/chủ)
    const handoverPerOwner =
      avgHa < 1 ? 1.0 : avgHa < 3 ? 1.5 : avgHa < 6 ? 2.0 : avgHa < 10 ? 3.0 : avgHa < 15 ? 4.0 : avgHa < 20 ? 5.0 : 6.0;
    handoverDays = hh * handoverPerOwner;
    // Mục 14.2 (công/chủ rừng)
    const dossierPerOwner =
      avgHa < 1 ? 0.1 : avgHa < 3 ? 0.2 : avgHa < 6 ? 0.3 : avgHa < 10 ? 0.4 : avgHa < 15 ? 0.5 : avgHa < 20 ? 0.6 : avgHa < 25 ? 0.7 : 0.8;
    dossierDays = hh * dossierPerOwner;
  }

  const totalFieldDays = boundaryDays + otcFieldDays + publicReviewDays + handoverDays;

  // B.II Nội nghiệp (Mục 12, 13, 14, 15, 10.2, 16, 17, 18)
  const otcOfficeDays = inp.otcCount * otcMeta.officeDays; // Mục 12
  const mapDigitizeDays = inp.mapSheets * mapMeta.days; // Mục 13
  const registryDays = dossierDays * 0.25; // Mục 15: Lập sổ mục kê = 25% mục 14

  let communeReportDays = 0;
  if (inp.includeCommuneReports) {
    const review102 = getTieredCommuneDays(S, [
      [500, 5],
      [1000, 6],
      [3000, 8],
      [5000, 10],
      [10000, 12],
      [30000, 15],
      [Infinity, 20]
    ]);
    const report16 = getTieredCommuneDays(S, [
      [500, 10],
      [1000, 15],
      [3000, 20],
      [5000, 25],
      [10000, 30],
      [30000, 35],
      [Infinity, 40]
    ]);
    // Mục 10.2 + Mục 16 + Mục 17 (Hội nghị 15c) + Mục 18 (In ấn 8c)
    communeReportDays = review102 + report16 + 15 + 8;
  }

  const totalOfficeDays = otcOfficeDays + mapDigitizeDays + dossierDays + registryDays + communeReportDays;

  // Kết cấu chi phí P1..P11 & T1, T2 chuẩn TT 58/2025/TT-BNNMT
  const p1 = totalFieldDays * tDayField; // Tiền công ngoại nghiệp
  const p2 = p1 * 0.07; // Kiểm tra, nghiệm thu ngoại nghiệp ≤ 7% P1
  const p3 = p1 * 0.02; // Công làm lán trại ≤ 2% P1
  const p4 = totalOfficeDays * tDayOffice; // Tiền công nội nghiệp
  const p5 = p4 * 0.15; // Kiểm tra, nghiệm thu nội nghiệp ≤ 15% P4
  const p6 = (p1 + p2 + p3 + p4 + p5) * 0.067; // Phục vụ 6,7%
  const p7 = (p1 + p2 + p3 + p4 + p5 + p6) * 0.12; // Quản lý đơn vị thực hiện 12%
  const sum1to7 = p1 + p2 + p3 + p4 + p5 + p6 + p7;
  const p8 = sum1to7 * 0.05; // Máy móc thiết bị ≤ 5%
  const p9 = sum1to7 * 0.05; // Vật tư dụng cụ ≤ 5%
  const p11 = (sum1to7 + p8 + p9) * 0.055; // Thu nhập chịu thuế tính trước ≤ 5,5%
  const t1 = sum1to7 + p8 + p9 + p11; // Chi phí thực hiện nhiệm vụ
  const t2 = t1 * 0.07; // Quản lý dự án CĐT ≤ 7% T1
  const preVat = t1 + t2;
  const vat = preVat * (inp.vatPct / 100);
  const grandTotal = preVat + vat;

  const suggestedOtc = Math.max(1, Math.ceil((S * otcMeta.samplePct * 10000) / otcMeta.plotAreaM2));

  return {
    title: 'Dự toán Giao rừng & Cho thuê rừng',
    citation: 'Thông tư 58/2025/TT-BNNMT (HL 27/11/2025) — Mục 8–18 Bảng định mức & công thức Tngày',
    effectiveNote: 'Tính tự động công ngoại nghiệp/nội nghiệp theo 9 loại ÔTC, đối tượng giao & bậc diện tích xã',
    formulaSummary: `Tngày TĐ = ${fmtVnd(tDayField)} (K2=${inp.k2Field}, K5=${inp.k5}, K6=1,25) · Tngày NN = ${fmtVnd(tDayOffice)} · Số ÔTC gợi ý theo tỷ lệ mẫu: ~${fmtInt(suggestedOtc)} ÔTC`,
    totalLabel: fmtVnd(grandTotal),
    unitAverageLabel: S > 0 ? `${fmtVnd(grandTotal / S)} / ha` : undefined,
    metrics: [
      { label: 'Đơn giá công ngoại nghiệp', value: fmtVnd(tDayField), sub: `K2=${inp.k2Field}, K5=${inp.k5}, K6=1,25` },
      { label: 'Đơn giá công nội nghiệp', value: fmtVnd(tDayOffice), sub: `${inp.workDaysPerMonth} ngày/tháng` },
      { label: 'Công ngoại / nội nghiệp', value: `${fmtDec(totalFieldDays)} / ${fmtDec(totalOfficeDays)}`, sub: `Tổng: ${fmtDec(totalFieldDays + totalOfficeDays)} công` },
      { label: 'Số ÔTC gợi ý', value: `~${fmtInt(suggestedOtc)} ÔTC`, sub: `Đang nhập: ${inp.otcCount} ÔTC` }
    ],
    rows: [
      { label: 'I. CÔNG TÁC NGOẠI NGHIỆP (P1 – P3)', amount: '', isSection: true },
      { code: 'M8', label: `Điều tra bổ sung hiện trạng & ranh giới (0,7 công/km)`, quantity: fmtDec(boundaryDays), unit: 'công TĐ', amount: fmtVnd(boundaryDays * tDayField) },
      { code: 'M9', label: `Lập & điều tra ${inp.otcCount} ÔTC (${otcMeta.fieldDays} công/ÔTC)`, quantity: fmtDec(otcFieldDays), unit: 'công TĐ', amount: fmtVnd(otcFieldDays * tDayField) },
      { code: 'M11', label: `Bàn giao rừng thực địa (${inp.recipientType === 'org_community' ? 'Tổ chức/Cộng đồng' : `${inp.householdCount} Hộ gia đình`})`, quantity: fmtDec(handoverDays + publicReviewDays), unit: 'công TĐ', amount: fmtVnd((handoverDays + publicReviewDays) * tDayField) },
      { code: 'P1', label: 'Cộng tiền công ngoại nghiệp (P1)', quantity: fmtDec(totalFieldDays), unit: 'công TĐ', amount: fmtVnd(p1), isSubtotal: true },
      { code: 'P2-P3', label: 'Kiểm tra nghiệm thu ngoại nghiệp (7% P1) + Lán trại (2% P1)', quantity: '9%', unit: 'P1', amount: fmtVnd(p2 + p3) },

      { label: 'II. CÔNG TÁC NỘI NGHIỆP (P4 – P5)', amount: '', isSection: true },
      { code: 'M12', label: `Nhập & xử lý ${inp.otcCount} ÔTC (${otcMeta.officeDays} công/ÔTC)`, quantity: fmtDec(otcOfficeDays), unit: 'công NN', amount: fmtVnd(otcOfficeDays * tDayOffice) },
      { code: 'M13', label: `Số hóa, biên tập, in ${inp.mapSheets} mảnh bản đồ (${mapMeta.days}c/mảnh)`, quantity: fmtDec(mapDigitizeDays), unit: 'công NN', amount: fmtVnd(mapDigitizeDays * tDayOffice) },
      { code: 'M14-15', label: 'Lập hồ sơ trình + Sổ mục kê, số hóa lưu hồ sơ (+25% M14)', quantity: fmtDec(dossierDays + registryDays), unit: 'công NN', amount: fmtVnd((dossierDays + registryDays) * tDayOffice) },
      ...(inp.includeCommuneReports
        ? [{ code: 'M16-18', label: 'Rà soát sau niêm yết, báo cáo kết quả, hội nghị & in bàn giao xã', quantity: fmtDec(communeReportDays), unit: 'công NN', amount: fmtVnd(communeReportDays * tDayOffice) }]
        : []),
      { code: 'P4', label: 'Cộng tiền công nội nghiệp (P4)', quantity: fmtDec(totalOfficeDays), unit: 'công NN', amount: fmtVnd(p4), isSubtotal: true },
      { code: 'P5', label: 'Kiểm tra, nghiệm thu nội nghiệp (15% P4)', quantity: '15%', unit: 'P4', amount: fmtVnd(p5) },

      { label: 'III. PHỤC VỤ, QUẢN LÝ, THIẾT BỊ, CĐT & VAT', amount: '', isSection: true },
      { code: 'P6-P7', label: 'Chi phí phục vụ (6,7%) + Quản lý đơn vị thực hiện (12%)', quantity: '18,7%+', unit: 'P1–P6', amount: fmtVnd(p6 + p7) },
      { code: 'P8-P9', label: 'Máy móc thiết bị (≤ 5%) + Vật tư, dụng cụ, liên lạc (≤ 5%)', quantity: '10%', unit: 'P1–P7', amount: fmtVnd(p8 + p9) },
      { code: 'P11', label: 'Thu nhập chịu thuế tính trước (≤ 5,5%)', quantity: '5,5%', unit: 'P1–P10', amount: fmtVnd(p11) },
      { code: 'T2', label: 'Chi phí quản lý dự án chủ đầu tư (≤ 7% T1)', quantity: '7%', unit: 'T1', amount: fmtVnd(t2) },
      { code: 'VAT', label: `Thuế giá trị gia tăng (${inp.vatPct}%)`, quantity: `${inp.vatPct}%`, unit: 'T1+T2', amount: fmtVnd(vat) },
      { label: `TỔNG DỰ TOÁN GIAO / CHO THUÊ RỪNG (${fmtDec(S)} ha)`, quantity: fmtDec(totalFieldDays + totalOfficeDays), unit: 'công', amount: fmtVnd(grandTotal), isTotal: true }
    ],
    caveats: [
      'Phụ cấp lưu động công tác ngoại nghiệp K2 = 0,6 theo TTLT 06/2005/TTLT-BNV-BTC-BLĐTBXH (trích dẫn trực tiếp trang 5 TT 58/2025/TT-BNNMT).',
      'Số ÔTC mẫu thực tế điều chỉnh theo mật độ trạng thái lô rừng; khi giao cho hộ gia đình, định mức bàn giao & lập hồ sơ tính theo bậc diện tích bình quân/chủ rừng.'
    ]
  };
}

/* ============================================================================
 * 9. QUAN TRẮC LOÀI NGUY CẤP & ĐA DẠNG SINH HỌC (Phụ lục I — 60/2026/TT-BNNMT)
 * ============================================================================ */
export interface BiodiversityInput {
  areaHa: number;
  communes: number;
  otcRoutes: number; // Mục 16.1: 10,5 công/ÔTC, điểm, tuyến + Mục 20.1 (0,1) + Mục 21 (4,0)
  cameraTraps: number; // Mục 16.2: 0,5 + 0,9 + 0,3*checks + 0,3 + Mục 20.2 (0,3)
  trapChecks: number; // số lần kiểm tra định kỳ mỗi máy bẫy ảnh
  uavPoints: number; // Mục 16.3.1 (0,5) + 16.3.2 (0,1)
  uavKm: number; // Mục 16.3.3 (0,3 công/km)
  travelKm: number; // Mục 14 (0,2 công/km)
  impactPoints: number; // Mục 17 (10,0 công/điểm đánh giá tác động ĐDSH)
  includeFullProjectPhase: boolean; // Mục 1–11 (chuẩn bị) + Mục 25–27 (báo cáo 66c, hội nghị 22c, in ấn 8c)
  laborUnitField: number;
  laborUnitOffice: number;
}

export function calcBiodiversity(inp: BiodiversityInput): CalcResult {
  const S = Math.max(0, inp.areaHa);
  const C = Math.max(1, inp.communes);

  // Phần A: Công tác chuẩn bị (Phụ lục I TT 60/2026 trang 4–5)
  let prepDays = 0;
  if (inp.includeFullProjectPhase) {
    const docCollect = S < 500 ? 5 : S < 1000 ? 6 : S < 3000 ? 7 : S < 5000 ? 8 : S < 10000 ? 9 : S < 30000 ? 11 : S < 50000 ? 13 : 15;
    const planDetail = S < 500 ? 2 : S < 1000 ? 3 : S < 3000 ? 4 : S < 5000 ? 5 : S < 10000 ? 6 : S < 30000 ? 7 : S < 50000 ? 8 : 9;
    const sampleDesign = S < 50000 ? 18 : S < 200000 ? 19 : 20;
    const samplePilot = S < 50000 ? 50 : S < 200000 ? 55 : 60;
    // Mục 1 + 2(20) + 3(20) + 4(3,5) + 5(10) + 6(5) + 7 + 8(2/xã) + 9 + 10 + 11(10)
    prepDays = docCollect + 20 + 20 + 3.5 + 10 + 5 + planDetail + C * 2 + sampleDesign + samplePilot + 10;
  }

  // Phần B: Công tác thực địa (Phụ lục I TT 60/2026 trang 5–7)
  const communeReconPer = S / C < 500 ? 5 : S / C < 1000 ? 8 : S / C < 3000 ? 9 : S / C < 5000 ? 10 : S / C < 10000 ? 12 : 15;
  const reconDays = (inp.includeFullProjectPhase ? 12 : 0) + C * communeReconPer; // Mục 12 + 13.1
  const travelAndMapDays = inp.travelKm * 0.2 + S * 0.02 + S * 0.005; // Mục 14 + 15 + 18
  const routeFieldDays = inp.otcRoutes * 10.5; // Mục 16.1: 10,5 công/ÔTC, điểm, tuyến!
  const trapFieldDays = inp.cameraTraps * (0.5 + 0.9 + 0.3 * inp.trapChecks + 0.3); // Mục 16.2.1–16.2.4
  const uavFieldDays = inp.uavPoints * (0.5 + 0.1) + inp.uavKm * 0.3; // Mục 16.3.1–16.3.3
  const impactFieldDays = inp.impactPoints * 10.0; // Mục 17
  const totalFieldDays = reconDays + travelAndMapDays + routeFieldDays + trapFieldDays + uavFieldDays + impactFieldDays;

  // Phần C: Công tác nội nghiệp (Phụ lục I TT 60/2026 trang 7)
  const dataEntryDays =
    inp.otcRoutes * 0.1 + // Mục 20.1
    inp.cameraTraps * 0.3 + // Mục 20.2
    (inp.uavPoints > 0 || inp.uavKm > 0 ? 0.3 : 0); // Mục 20.3
  const routeCalcDays = inp.otcRoutes * 4.0; // Mục 21: 4,0 công/ÔTC, điểm, tuyến
  const reportDays = inp.includeFullProjectPhase
    ? 4.0 * 3 + 2.0 + 2.0 + 66.0 + 22.0 + 8.0 // Mục 22 (3 biểu) + 23 + 24 + 25(66) + 26(22) + 27(8)
    : 4.0 + 2.0; // tối thiểu 1 biểu + danh mục loài
  const totalOfficeDays = prepDays + dataEntryDays + routeCalcDays + reportDays;

  const laborCost = totalFieldDays * inp.laborUnitField + totalOfficeDays * inp.laborUnitOffice;
  const machineCost = laborCost * 0.05; // Trần máy móc, thiết bị ≤ 5% chi phí công lao động
  const supplyCost = laborCost * 0.05; // Trần vật tư, dụng cụ, liên lạc ≤ 5% chi phí công lao động
  const total = laborCost + machineCost + supplyCost;

  return {
    title: 'Dự toán Quan trắc Loài nguy cấp & Đa dạng sinh học',
    citation: 'Phụ lục I Phần 3 — Thông tư 60/2026/TT-BNNMT (Mục 1–27, trần máy móc ≤ 5%, vật tư ≤ 5%)',
    effectiveNote: 'Áp dụng đúng định mức 10,5 công/tuyến-ÔTC, định mức chi tiết bẫy ảnh/âm sinh học, UAV & nội nghiệp',
    formulaSummary: `Thực địa: ${inp.otcRoutes} tuyến×10,5c + ${inp.cameraTraps} bẫy ảnh×(${fmtDec(1.7 + 0.3 * inp.trapChecks)}c) + UAV · Nội nghiệp: ${inp.otcRoutes}×4,1c + báo cáo · Máy móc ≤ 5%, Vật tư ≤ 5%`,
    totalLabel: fmtVnd(total),
    metrics: [
      { label: 'Công thực địa (Phần B)', value: `${fmtDec(totalFieldDays)} công`, sub: `Tuyến/ÔTC: ${fmtDec(routeFieldDays)} công` },
      { label: 'Công nội nghiệp & CB', value: `${fmtDec(totalOfficeDays)} công`, sub: `Tính toán ÔTC: ${fmtDec(routeCalcDays)} công` },
      { label: 'Chi phí công lao động', value: fmtVnd(laborCost), sub: `Tổng ${fmtDec(totalFieldDays + totalOfficeDays)} công` },
      { label: 'Trần máy móc + vật tư', value: fmtVnd(machineCost + supplyCost), sub: '≤ 5% máy móc + ≤ 5% vật tư' }
    ],
    rows: [
      ...(inp.includeFullProjectPhase
        ? [
            { label: 'A. CÔNG TÁC CHUẨN BỊ NHIỆM VỤ (MỤC 1 – 11)', amount: '', isSection: true },
            { code: 'M1-11', label: 'Thu thập tư liệu, đề cương (20c), thiết kế mẫu, thử nghiệm mẫu (50–60c), chuẩn bị VT', quantity: fmtDec(prepDays), unit: 'công NN', amount: fmtVnd(prepDays * inp.laborUnitOffice) }
          ]
        : []),
      { label: 'B. CÔNG TÁC THỰC ĐỊA QUAN TRẮC (MỤC 12 – 18)', amount: '', isSection: true },
      { code: 'M12-15', label: `Sơ thám ${C} xã, di chuyển (${inp.travelKm} km), khoanh vẽ phân bố (${fmtDec(S)} ha)`, quantity: fmtDec(reconDays + travelAndMapDays), unit: 'công TĐ', amount: fmtVnd((reconDays + travelAndMapDays) * inp.laborUnitField) },
      { code: 'M16.1', label: `Quan trắc theo ÔTC, điểm hoặc tuyến đã thiết kế (10,5 công/tuyến)`, quantity: fmtDec(routeFieldDays), unit: 'công TĐ', amount: fmtVnd(routeFieldDays * inp.laborUnitField) },
      { code: 'M16.2', label: `Bẫy ảnh / âm sinh học (${inp.cameraTraps} máy: đặt 1,4c + ${inp.trapChecks} lần KT×0,3c + thu 0,3c)`, quantity: fmtDec(trapFieldDays), unit: 'công TĐ', amount: fmtVnd(trapFieldDays * inp.laborUnitField) },
      ...(uavFieldDays > 0
        ? [{ code: 'M16.3', label: `Quan trắc UAV (${inp.uavPoints} điểm bay × 0,6c + ${inp.uavKm} km tuyến × 0,3c)`, quantity: fmtDec(uavFieldDays), unit: 'công TĐ', amount: fmtVnd(uavFieldDays * inp.laborUnitField) }]
        : []),
      ...(impactFieldDays > 0
        ? [{ code: 'M17', label: `Đánh giá tác động đa dạng sinh học (${inp.impactPoints} điểm × 10,0 công)`, quantity: fmtDec(impactFieldDays), unit: 'công TĐ', amount: fmtVnd(impactFieldDays * inp.laborUnitField) }]
        : []),
      { label: 'C. CÔNG TÁC NỘI NGHIỆP & BÁO CÁO (MỤC 20 – 27)', amount: '', isSection: true },
      { code: 'M20-21', label: 'Nhập liệu máy tính & Tính toán số liệu ÔTC/tuyến (4,0 công/tuyến)', quantity: fmtDec(dataEntryDays + routeCalcDays), unit: 'công NN', amount: fmtVnd((dataEntryDays + routeCalcDays) * inp.laborUnitOffice) },
      { code: 'M22-27', label: inp.includeFullProjectPhase ? 'Biểu quan trắc, danh mục, bản đồ, báo cáo (66c), hội nghị (22c), in ấn (8c)' : 'Xây dựng biểu quan trắc & danh mục loài (chưa gồm báo cáo tổng thể)', quantity: fmtDec(reportDays), unit: 'công NN', amount: fmtVnd(reportDays * inp.laborUnitOffice) },
      { label: 'D. MÁY MÓC, THIẾT BỊ & VẬT TƯ (PHỤ LỤC I)', amount: '', isSection: true },
      { code: 'TB', label: 'Chi phí máy móc, thiết bị quan trắc (≤ 5% công lao động)', quantity: '5%', unit: 'NC', amount: fmtVnd(machineCost) },
      { code: 'VT', label: 'Chi phí vật tư, dụng cụ, điện nước, thông tin liên lạc (≤ 5% NC)', quantity: '5%', unit: 'NC', amount: fmtVnd(supplyCost) },
      { label: 'TỔNG DỰ TOÁN QUAN TRẮC ĐA DẠNG SINH HỌC', quantity: fmtDec(totalFieldDays + totalOfficeDays), unit: 'công', amount: fmtVnd(total), isTotal: true }
    ],
    caveats: [
      'Định mức chuẩn Phụ lục I TT 60/2026/TT-BNNMT: Quan trắc trên 01 ÔTC/điểm/tuyến = 10,5 công thực địa + 4,1 công nội nghiệp (hệ số lương 4,32–5,08).',
      'Bật chế độ "Bao gồm trọn gói Chuẩn bị & Báo cáo tổng thể" khi lập dự toán cả nhiệm vụ cấp vùng/khu bảo tồn; tắt nếu chỉ dự toán 01 đợt khảo sát hiện trường.'
    ]
  };
}

/* ============================================================================
 * 10. ĐỊNH GIÁ RỪNG TỰ NHIÊN & RỪNG TRỒNG (Chương II — 31/2026/TT-BNNMT, HL 15/07/2026)
 * ============================================================================ */
export interface ForestValuationInput {
  forestOrigin: 'natural' | 'planted_ktcb' | 'planted_mature';
  areaHa: number;
  discountRatePct: number; // r (%) — lãi suất tiền gửi 12 tháng TB 3 năm liền kề
  // Rừng tự nhiên (Điều 6–10)
  timberVolPerHa: number; // m3/ha
  timberNetPrice: number; // giá gỗ tròn tại bãi giao sau trừ CP khai thác & thuế (đ/m3)
  firewoodVolPerHa: number; // ster/ha
  firewoodPrice: number; // đ/ster
  ntfpValuePerHa: number; // giá trị LSNG / ha (đ)
  annualRevPerHa: number; // B — doanh thu bình quân năm (đ/ha/năm)
  annualCostPerHa: number; // C — chi phí bình quân năm (đ/ha/năm)
  remainingYears: number; // n — thời gian quản lý/cho thuê còn lại (năm)
  envValuePerHa: number; // Gmt — giá trị môi trường rừng (đ/ha)
  // Rừng trồng KTCB (Điều 15 & 19)
  plantedAge: number; // a — tuổi rừng (năm)
  avgAnnualInvestPerHa: number; // Cn — chi phí đầu tư tạo rừng bình quân/năm (đ/ha/năm)
  damagePct: number; // Drt — mức độ thiệt hại (%) để tính bồi thường
  // Rừng trồng thành rừng (Điều 16–18)
  specialFactorK: number; // 1,0 (rừng SX) | 1,5 (rừng ĐD/PH khác — Điều 17)
}

export function calcForestValuation(inp: ForestValuationInput): CalcResult {
  const S = Math.max(0, inp.areaHa);
  const r = Math.max(0, inp.discountRatePct) / 100;

  if (inp.forestOrigin === 'natural') {
    // Điều 7: Gls = Mg*Gg + Mc*Gc + Mm*Gm
    const gls = inp.timberVolPerHa * inp.timberNetPrice + inp.firewoodVolPerHa * inp.firewoodPrice + inp.ntfpValuePerHa;
    // Điều 8: Gsd = sum_{t=1..n} (B - C) / (1 + r)^t
    const netAnnual = Math.max(0, inp.annualRevPerHa - inp.annualCostPerHa);
    let gsd = 0;
    for (let t = 1; t <= Math.max(1, inp.remainingYears); t++) {
      gsd += netAnnual / Math.pow(1 + r, t);
    }
    const gmt = inp.envValuePerHa;
    // Điều 6: Gtn = Gls + Gsd + Gmt
    const gtnPerHa = gls + gsd + gmt;
    // Điều 10: Giá khởi điểm cho thuê rừng tự nhiên GTtn = sum_{k=1..n} Gsd1 * (1+r)^(n-k)
    const gsd1Year = inp.remainingYears > 0 ? gsd / inp.remainingYears : 0;
    let leaseStartPerHa = 0;
    for (let k = 1; k <= Math.max(1, inp.remainingYears); k++) {
      leaseStartPerHa += gsd1Year * Math.pow(1 + r, inp.remainingYears - k);
    }
    const totalVal = gtnPerHa * S;

    return {
      title: 'Định giá Rừng tự nhiên (Gtn = Gls + Gsd + Gmt)',
      citation: 'Điều 6, 7, 8, 9, 10, 11 — Thông tư 31/2026/TT-BNNMT (HL 15/07/2026)',
      effectiveNote: 'Công thức định giá 01 ha rừng tự nhiên & giá khởi điểm cho thuê rừng tự nhiên',
      formulaSummary: `Gtn = Gls(${fmtVnd(gls)}) + Gsd(${fmtVnd(gsd)}) + Gmt(${fmtVnd(gmt)}) = ${fmtVnd(gtnPerHa)}/ha · Chiết khấu r = ${inp.discountRatePct}%`,
      totalLabel: fmtVnd(totalVal),
      unitAverageLabel: `${fmtVnd(gtnPerHa)} / ha`,
      metrics: [
        { label: 'Giá trị lâm sản (Gls)', value: fmtVnd(gls), sub: '/ ha' },
        { label: 'Quyền sử dụng (Gsd)', value: fmtVnd(gsd), sub: `NPV ${inp.remainingYears} năm (r=${inp.discountRatePct}%)` },
        { label: 'Giá trị môi trường (Gmt)', value: fmtVnd(gmt), sub: '/ ha' },
        { label: 'Giá khởi điểm cho thuê', value: fmtVnd(leaseStartPerHa), sub: '/ ha (Điều 10)' }
      ],
      rows: [
        { label: 'I. CÁC THÀNH PHẦN GIÁ TRỊ 01 HA RỪNG TỰ NHIÊN', amount: '', isSection: true },
        { code: 'Gls.1', label: `Trữ lượng gỗ (${inp.timberVolPerHa} m³/ha × ${fmtVnd(inp.timberNetPrice)} sau trừ CP & thuế)`, quantity: `${inp.timberVolPerHa} m³`, unit: '/ha', amount: fmtVnd(inp.timberVolPerHa * inp.timberNetPrice) },
        { code: 'Gls.2', label: `Củi (${inp.firewoodVolPerHa} ster/ha) & Lâm sản ngoài gỗ`, quantity: `${inp.firewoodVolPerHa} ster`, unit: '/ha', amount: fmtVnd(inp.firewoodVolPerHa * inp.firewoodPrice + inp.ntfpValuePerHa) },
        { code: 'Gsd', label: `Giá trị quyền sử dụng rừng Σ(B−C)/(1+r)^t (${inp.remainingYears} năm, r=${inp.discountRatePct}%)`, quantity: `${inp.remainingYears} năm`, unit: '/ha', amount: fmtVnd(gsd) },
        { code: 'Gmt', label: 'Giá trị môi trường rừng (Điều 9)', quantity: '1', unit: 'ha', amount: fmtVnd(gmt) },
        { code: 'Gtn', label: 'Tổng giá trị 01 ha rừng tự nhiên (Gtn = Gls + Gsd + Gmt)', amount: fmtVnd(gtnPerHa), isSubtotal: true },
        { label: 'II. QUY ĐỔI DIỆN TÍCH & GIÁ CHO THUÊ / BỒI THƯỜNG', amount: '', isSection: true },
        { code: 'GTtn', label: `Giá khởi điểm cho thuê 01 ha rừng tự nhiên (Điều 10, ${inp.remainingYears} năm)`, quantity: '1', unit: 'ha', amount: fmtVnd(leaseStartPerHa) },
        { code: 'BTtn', label: `Ước tính bồi thường khi thu hồi đất (Điều 23 = Gsd × ${fmtDec(S)} ha)`, quantity: fmtDec(S), unit: 'ha', amount: fmtVnd(gsd * S) },
        { label: `TỔNG GIÁ TRỊ KHU RỪNG TỰ NHIÊN (${fmtDec(S)} ha)`, quantity: fmtDec(S), unit: 'ha', amount: fmtVnd(totalVal), isTotal: true }
      ],
      caveats: [
        'Tỷ lệ chiết khấu r (%) lấy bằng bình quân lãi suất tiền gửi kỳ hạn 12 tháng của 01 năm thấp nhất và 01 năm cao nhất trong 03 năm liền kề trước đó (Điều 8 khoản 5).',
        'Khi Nhà nước thu hồi đất có rừng tự nhiên, đơn giá bồi thường 01 ha tính bằng Gsd (Điều 23 khoản 3 TT 31/2026).'
      ]
    };
  }

  if (inp.forestOrigin === 'planted_ktcb') {
    // Điều 15: CPrt = sum_{n=1..a} Cn * (1 + r)^(a - n)
    const a = Math.max(1, inp.plantedAge);
    let cprtPerHa = 0;
    for (let n = 1; n <= a; n++) {
      cprtPerHa += inp.avgAnnualInvestPerHa * Math.pow(1 + r, a - n);
    }
    const gtrPerHa = cprtPerHa * inp.specialFactorK;
    const btrtPerHa = gtrPerHa * (inp.damagePct / 100);
    const totalVal = gtrPerHa * S;

    return {
      title: 'Định giá Rừng trồng giai đoạn Kiến thiết cơ bản (CPrt)',
      citation: 'Điều 15, Điều 17 & Điều 19 khoản 1a — Thông tư 31/2026/TT-BNNMT (HL 15/07/2026)',
      effectiveNote: 'Tính theo tổng chi phí đầu tư tạo rừng quy về thời điểm định giá: CPrt = Σ Cn × (1+r)^(a−n)',
      formulaSummary: `CPrt = Σ(n=1→${a}) ${fmtVnd(inp.avgAnnualInvestPerHa)} × (1+${inp.discountRatePct}%)^(${a}−n) × K(${inp.specialFactorK}) = ${fmtVnd(gtrPerHa)}/ha`,
      totalLabel: fmtVnd(totalVal),
      unitAverageLabel: `${fmtVnd(gtrPerHa)} / ha`,
      metrics: [
        { label: 'Chi phí đầu tư quy đổi (CPrt)', value: fmtVnd(cprtPerHa), sub: `Tuổi rừng a = ${a} năm` },
        { label: 'Giá trị rừng trồng / ha', value: fmtVnd(gtrPerHa), sub: `Hệ số K = ${inp.specialFactorK}` },
        { label: `Bồi thường thiệt hại (${inp.damagePct}%)`, value: fmtVnd(btrtPerHa), sub: 'BTrt = CPrt × Drt% / ha' },
        { label: `Tổng bồi thường (${fmtDec(S)} ha)`, value: fmtVnd(btrtPerHa * S), sub: 'Điều 19 khoản 1a' }
      ],
      rows: [
        { label: 'I. CHI PHÍ ĐẦU TƯ TẠO RỪNG QUY ĐỔI (ĐIỀU 15)', amount: '', isSection: true },
        { code: 'Cn', label: `Chi phí đầu tư trực tiếp + gián tiếp bình quân/năm (${a} năm)`, quantity: `${a} năm`, unit: '/ha', amount: fmtVnd(inp.avgAnnualInvestPerHa * a) },
        { code: 'CPrt', label: `Tổng chi phí đầu tư quy về năm định giá (lãi chiết khấu r = ${inp.discountRatePct}%)`, quantity: '1', unit: 'ha', amount: fmtVnd(cprtPerHa) },
        { code: 'Gtr', label: `Giá trị 01 ha rừng trồng sau nhân hệ số loại rừng K = ${inp.specialFactorK}`, quantity: `K=${inp.specialFactorK}`, unit: '/ha', amount: fmtVnd(gtrPerHa), isSubtotal: true },
        { label: 'II. XÁC ĐỊNH BỒI THƯỜNG THIỆT HẠI (ĐIỀU 19)', amount: '', isSection: true },
        { code: 'BTrt', label: `Bồi thường thiệt hại trên 01 ha (Drt = ${inp.damagePct}%)`, quantity: `${inp.damagePct}%`, unit: '/ha', amount: fmtVnd(btrtPerHa) },
        { label: `TỔNG GIÁ TRỊ RỪNG TRỒNG KTCB (${fmtDec(S)} ha)`, quantity: fmtDec(S), unit: 'ha', amount: fmtVnd(totalVal), isTotal: true }
      ],
      caveats: [
        'Theo Điều 17 TT 31/2026: Rừng trồng đặc dụng, phòng hộ khác áp dụng hệ số K = 1,5.',
        'Khi tính bồi thường thiệt hại do phá rừng/cháy rừng giai đoạn KTCB: BTrt = CPrt × Drt% (Điều 19 khoản 1a).'
      ]
    };
  }

  // Rừng trồng thành rừng — Thu nhập dự kiến TNrt (Điều 16, 18, 20, 23)
  const netAnnual = Math.max(0, inp.annualRevPerHa - inp.annualCostPerHa);
  let tnrtPerHa = 0;
  for (let i = 1; i <= Math.max(1, inp.remainingYears); i++) {
    tnrtPerHa += netAnnual / Math.pow(1 + r, i);
  }
  const adjustedPerHa = tnrtPerHa * inp.specialFactorK;
  const totalVal = adjustedPerHa * S;

  return {
    title: 'Định giá Rừng trồng đã thành rừng (Thu nhập dự kiến TNrt)',
    citation: 'Điều 16, 17, 18, 20 & 23 — Thông tư 31/2026/TT-BNNMT (HL 15/07/2026)',
    effectiveNote: 'Dùng cho định giá, giá khởi điểm cho thuê (GTrt = TNrt) và bồi thường khi thu hồi rừng trồng',
    formulaSummary: `TNrt = Σ(i=1→${inp.remainingYears}) (Bi − Ci)/(1+${inp.discountRatePct}%)^i × K(${inp.specialFactorK}) = ${fmtVnd(adjustedPerHa)}/ha`,
    totalLabel: fmtVnd(totalVal),
    unitAverageLabel: `${fmtVnd(adjustedPerHa)} / ha`,
    metrics: [
      { label: 'Thu nhập ròng / năm', value: fmtVnd(netAnnual), sub: 'Bi − Ci / ha / năm' },
      { label: 'Thu nhập dự kiến (TNrt)', value: fmtVnd(tnrtPerHa), sub: `Chu kỳ còn lại ${inp.remainingYears} năm` },
      { label: 'Giá khởi điểm cho thuê', value: fmtVnd(tnrtPerHa), sub: 'GTrt = TNrt (Điều 18)' },
      { label: 'Giá trị có hệ số K', value: fmtVnd(adjustedPerHa), sub: `K = ${inp.specialFactorK}` }
    ],
    rows: [
      { label: 'I. THU NHẬP DỰ KIẾN 01 HA RỪNG TRỒNG (ĐIỀU 16)', amount: '', isSection: true },
      { code: 'Bi', label: 'Doanh thu bình quân năm (gỗ, LSNG, DVMTR, du lịch...)', quantity: '1', unit: 'ha/năm', amount: fmtVnd(inp.annualRevPerHa) },
      { code: 'Ci', label: 'Tổng chi phí bình quân năm (bảo vệ, chăm sóc, thuế...)', quantity: '1', unit: 'ha/năm', amount: fmtVnd(inp.annualCostPerHa) },
      { code: 'TNrt', label: `Thu nhập dự kiến chiết khấu (${inp.remainingYears} năm, r = ${inp.discountRatePct}%)`, quantity: `${inp.remainingYears} năm`, unit: '/ha', amount: fmtVnd(tnrtPerHa) },
      { code: 'Gtr', label: `Giá trị 01 ha sau nhân hệ số K = ${inp.specialFactorK}`, quantity: `K=${inp.specialFactorK}`, unit: '/ha', amount: fmtVnd(adjustedPerHa), isSubtotal: true },
      { label: `TỔNG GIÁ TRỊ RỪNG TRỒNG (${fmtDec(S)} ha)`, quantity: fmtDec(S), unit: 'ha', amount: fmtVnd(totalVal), isTotal: true }
    ],
    caveats: [
      'Theo Điều 18 TT 31/2026: Giá khởi điểm cho thuê 01 ha rừng trồng được tính bằng TNrt (GTrt = TNrt).',
      'Theo Điều 20 & 23 TT 31/2026: Đơn giá bồi thường khi Nhà nước thu hồi đất có rừng trồng tính bằng thu nhập dự kiến TNrt trong thời gian quản lý còn lại.'
    ]
  };
}

/* ============================================================================
 * 11. MỨC CHI TRẢ DỊCH VỤ HẤP THỤ & LƯU GIỮ CÁC-BON RỪNG (Chương IV — 31/2026/TT-BNNMT)
 * ============================================================================ */
export interface CarbonRefProject {
  priceUsd: number;
  k1: number; // chất lượng (loại rừng & tiêu chuẩn)
  k2: number; // rủi ro rò rỉ, đảo nghịch (tỷ lệ dự phòng)
  k3: number; // quy mô tín chỉ
}

export interface CarbonMrvInput {
  method: 'cost_based' | 'comparison';
  // Chung
  areaHa: number;
  years: number;
  qpCredits: number; // Qp: Tổng lượng tín chỉ các-bon dự kiến tạo ra (tCO2tđ)
  qnNdcCredits: number; // Qn: Lượng đóng góp NDC quốc gia (tCO2tđ)
  // Phương pháp Chi phí (Điều 24)
  cxdCost: number; // Cxd: Chi phí xây dựng, đăng ký, MRV, cấp tín chỉ (đ)
  stateBvrRate: number; // Mức kinh phí BVR Nhà nước cấp (đ/ha/năm, VD 500.000)
  taxAndFees: number; // T: Thuế, phí, lệ phí (đ)
  // Phương pháp So sánh (Điều 25, Phụ lục VI)
  fxRate: number; // Tỷ giá VNĐ / USD (VD 26.000)
  refProjects: [CarbonRefProject, CarbonRefProject, CarbonRefProject];
}

export function calcCarbonMrv(inp: CarbonMrvInput): CalcResult {
  const qc = Math.max(1, inp.qpCredits - inp.qnNdcCredits); // Công thức (2) Điều 24: Qc = Qp - Qn

  if (inp.method === 'cost_based') {
    // Điều 24 khoản 3: Cht = S × M_BVR × Số năm × 15%
    const cht = inp.areaHa * inp.stateBvrRate * inp.years * 0.15;
    const totalCost = inp.cxdCost + cht + inp.taxAndFees;
    const gcpPerCredit = totalCost / qc;

    return {
      title: 'Mức chi trả Tín chỉ Các-bon rừng — Phương pháp Chi phí (Điều 24)',
      citation: 'Điều 24 & Phụ lục V — Thông tư 31/2026/TT-BNNMT (HL 15/07/2026)',
      effectiveNote: 'Công thức chuẩn: Qc = Qp − Qn; Cht ≤ 15% × (S × MBVR × năm); Gcp = (Cxd + Cht + T) / Qc',
      formulaSummary: `Qc = ${fmtInt(inp.qpCredits)} − ${fmtInt(inp.qnNdcCredits)} = ${fmtInt(qc)} tín chỉ · Gcp = (${fmtVnd(inp.cxdCost)} + ${fmtVnd(cht)} + ${fmtVnd(inp.taxAndFees)}) / ${fmtInt(qc)} = ${fmtVnd(gcpPerCredit)}/tín chỉ`,
      totalLabel: `${fmtVnd(gcpPerCredit)} / tín chỉ`,
      unitAverageLabel: `Tổng chi phí sàn dự án: ${fmtVnd(totalCost)}`,
      metrics: [
        { label: 'Lượng cung ứng (Qc)', value: `${fmtInt(qc)} tCO₂tđ`, sub: `Qp(${fmtInt(inp.qpCredits)}) − NDC(${fmtInt(inp.qnNdcCredits)})` },
        { label: 'Mức chi trả tối thiểu (Gcp)', value: fmtVnd(gcpPerCredit), sub: `/ 01 tín chỉ (${fmtDec(gcpPerCredit / Math.max(1, inp.fxRate))} USD)` },
        { label: 'Chi phí hỗ trợ BVR (Cht)', value: fmtVnd(cht), sub: 'Tối đa 15% KP BVR Nhà nước cấp' },
        { label: 'Tổng sàn chi phí dự án', value: fmtVnd(totalCost), sub: 'Cxd + Cht + T' }
      ],
      rows: [
        { label: 'I. XÁC ĐỊNH LƯỢNG TÍN CHỈ ĐƯỢC CUNG ỨNG (ĐIỀU 24 KHOẢN 5)', amount: '', isSection: true },
        { code: 'Qp', label: 'Tổng lượng tín chỉ các-bon rừng dự kiến tạo ra', quantity: fmtInt(inp.qpCredits), unit: 'tCO₂tđ', amount: '—' },
        { code: 'Qn', label: 'Trừ: Lượng đóng góp giảm phát thải quốc gia tự quyết định (NDC)', quantity: fmtInt(inp.qnNdcCredits), unit: 'tCO₂tđ', amount: '—' },
        { code: 'Qc', label: 'Lượng tín chỉ các-bon rừng được phép cung ứng (Qc = Qp − Qn)', quantity: fmtInt(qc), unit: 'tCO₂tđ', amount: '—', isSubtotal: true },

        { label: 'II. CÁC KHOẢN CHI PHÍ HỢP THÀNH MỨC CHI TRẢ (ĐIỀU 24)', amount: '', isSection: true },
        { code: 'Cxd', label: 'Chi phí xây dựng, đăng ký dự án, MRV, thẩm định, cấp & chuyển nhượng tín chỉ', quantity: '1', unit: 'dự án', amount: fmtVnd(inp.cxdCost) },
        { code: 'Cht', label: `Chi phí hỗ trợ BVR & sinh kế (= ${fmtDec(inp.areaHa)} ha × ${fmtVnd(inp.stateBvrRate)} × ${inp.years}N × 15%)`, quantity: '15%', unit: 'KP BVR', amount: fmtVnd(cht) },
        { code: 'T', label: 'Thuế, phí, lệ phí đối với lượng tín chỉ cung ứng (nếu có)', quantity: '1', unit: 'dự án', amount: fmtVnd(inp.taxAndFees) },
        { label: 'Tổng chi phí tạo & cung ứng tín chỉ (Cxd + Cht + T)', amount: fmtVnd(totalCost), isSubtotal: true },
        { label: 'MỨC CHI TRẢ CHO 01 TÍN CHỈ CÁC-BON RỪNG (Gcp)', quantity: fmtInt(qc), unit: 'tín chỉ', amount: `${fmtVnd(gcpPerCredit)} / tín chỉ`, isTotal: true }
      ],
      caveats: [
        'Theo Điều 24 khoản 3 TT 31/2026: Chi phí hỗ trợ bảo vệ, phát triển rừng và sinh kế (Cht) được xác định tối đa bằng 15% kinh phí bảo vệ rừng do Nhà nước cấp trong thời gian thực hiện dự án.',
        'Lượng tín chỉ cung ứng thương mại (Qc) phải trừ phần đóng góp thực hiện cam kết NDC quốc gia (Qn).'
      ]
    };
  }

  // Phương pháp So sánh — Điều 25 & Phụ lục VI TT 31/2026/TT-BNNMT
  const computedRefs = inp.refProjects.map((p, idx) => {
    const ktc = (p.k1 + p.k2 + p.k3) / 3;
    const gtcVnd = p.priceUsd * inp.fxRate;
    const gsUsd = p.priceUsd * ktc;
    const gsVnd = gtcVnd * ktc;
    return { idx: idx + 1, ...p, ktc, gtcVnd, gsUsd, gsVnd };
  });

  const avgGsUsd = computedRefs.reduce((s, r) => s + r.gsUsd, 0) / computedRefs.length;
  const avgGsVnd = computedRefs.reduce((s, r) => s + r.gsVnd, 0) / computedRefs.length;
  const totalCommercialVnd = avgGsVnd * qc;

  return {
    title: 'Mức chi trả Tín chỉ Các-bon rừng — Phương pháp So sánh (Điều 25)',
    citation: 'Điều 25 & Phụ lục VI — Thông tư 31/2026/TT-BNNMT (HL 15/07/2026)',
    effectiveNote: 'So sánh 03 dự án tham chiếu đã giao dịch trong 24 tháng gần nhất: Ktc=(K1+K2+K3)/3; Gs=ΣGsi/3',
    formulaSummary: `Ktc1=${fmtDec(computedRefs[0].ktc, 3)}, Ktc2=${fmtDec(computedRefs[1].ktc, 3)}, Ktc3=${fmtDec(computedRefs[2].ktc, 3)} → Gs = ${fmtDec(avgGsUsd, 3)} USD (${fmtVnd(avgGsVnd)}/tín chỉ)`,
    totalLabel: `${fmtVnd(avgGsVnd)} / tín chỉ`,
    unitAverageLabel: `Tổng giá trị Qc (${fmtInt(qc)} tín chỉ): ${fmtVnd(totalCommercialVnd)}`,
    metrics: [
      { label: 'Mức chi trả (Gs — VNĐ)', value: fmtVnd(avgGsVnd), sub: '/ 01 tín chỉ (tCO₂tđ)' },
      { label: 'Mức chi trả (Gs — USD)', value: `${fmtDec(avgGsUsd, 3)} USD`, sub: `Tỷ giá ${fmtInt(inp.fxRate)} đ/USD` },
      { label: 'Lượng cung ứng (Qc)', value: `${fmtInt(qc)} tCO₂tđ`, sub: 'Sau trừ đóng góp NDC' },
      { label: 'Tổng giá trị dự kiến', value: fmtVnd(totalCommercialVnd), sub: 'Qc × Gs' }
    ],
    rows: [
      { label: 'I. QUY ĐỔI 03 DỰ ÁN THAM CHIẾU (PHỤ LỤC VI TT 31/2026)', amount: '', isSection: true },
      ...computedRefs.map((r) => ({
        code: `DA${r.idx}`,
        label: `Dự án TC ${r.idx}: ${r.priceUsd} USD × Ktc(${fmtDec(r.ktc, 3)}) [K1=${r.k1}, K2=${r.k2}, K3=${r.k3}]`,
        quantity: `${fmtDec(r.gsUsd, 2)} USD`,
        unit: '/tín chỉ',
        amount: fmtVnd(r.gsVnd)
      })),
      { label: 'Mức chi trả bình quân theo phương pháp so sánh (Gs = ΣGsi / 3)', quantity: `${fmtDec(avgGsUsd, 3)} USD`, unit: '/tín chỉ', amount: fmtVnd(avgGsVnd), isSubtotal: true },
      { label: 'II. ƯỚC TÍNH TỔNG GIÁ TRỊ THƯƠNG MẠI LƯỢNG CUNG ỨNG', amount: '', isSection: true },
      { code: 'Qc', label: `Lượng tín chỉ được cung ứng (Qp ${fmtInt(inp.qpCredits)} − NDC ${fmtInt(inp.qnNdcCredits)})`, quantity: fmtInt(qc), unit: 'tCO₂tđ', amount: '—' },
      { label: 'TỔNG GIÁ TRỊ CUNG ỨNG TÍN CHỈ DỰ KIẾN (Qc × Gs)', quantity: fmtInt(qc), unit: 'tín chỉ', amount: fmtVnd(totalCommercialVnd), isTotal: true }
    ],
    caveats: [
      'Phụ lục VI TT 31/2026 phân biệt 2 mục đích sử dụng của bên mua: (1) Cam kết tự nguyện (thường 10–15 USD) và (2) Bù trừ nghĩa vụ giảm phát thải (thường 22–28 USD).',
      'Dự án tham chiếu phải có giao dịch trong thời hạn 24 tháng tính từ thời điểm xác định mức chi trả trở về trước (Điều 25 khoản 2).'
    ]
  };
}

/* ============================================================================
 * 12. KHAI THÁC & VẬN XUẤT GỖ RỪNG TRỒNG (Bóc tách từng khâu — PL VIII TT 67/2026)
 * ============================================================================ */
export interface HarvestWoodInput {
  volumeM3: number;
  areaHa: number;
  diameterClass: 'small' | 'medium' | 'large'; // <12cm | 12-20cm | >20cm
  peelBark: boolean; // có bóc vỏ hay không (keo/bạch đàn)
  skidMethod: 'manual' | 'winch' | 'tractor'; // thủ công | tời cáp | máy kéo/xe tải rừng
  skidDistanceM: number; // cự ly vận xuất (m)
  laborUnit: number;
  machinePerM3: number; // ca máy cưa xăng + vận xuất cơ giới / m3
}

export function calcHarvestWood(inp: HarvestWoodInput): CalcResult {
  const V = Math.max(0, inp.volumeM3);
  const S = Math.max(0, inp.areaHa);

  // Định mức tham khảo bóc tách rõ từng công đoạn theo cấp đường kính D1.3 & phương thức vận xuất
  const designDays = S * 1.65; // Thiết kế khai thác & bài cây (QĐ 20/2006 / PL VIII TT 67/2026)
  const fellRate = inp.diameterClass === 'small' ? 0.34 : inp.diameterClass === 'medium' ? 0.28 : 0.42; // Chặt hạ, cắt cành, cắt khúc (công/m3)
  const peelRate = inp.peelBark ? 0.22 : 0; // Bóc vỏ gỗ nguyên liệu
  const distFactor = inp.skidDistanceM <= 300 ? 1.0 : inp.skidDistanceM <= 800 ? 1.2 : 1.45;
  const skidLaborRate = (inp.skidMethod === 'manual' ? 0.45 : inp.skidMethod === 'winch' ? 0.25 : 0.14) * distFactor;
  const loadRate = 0.12; // Bốc xếp lên phương tiện tại bãi giao
  const cleanupDays = S * 4.5; // Thu dọn hiện trường, vệ sinh rừng sau khai thác (công/ha)

  const fellDays = V * fellRate;
  const peelDays = V * peelRate;
  const skidDays = V * skidLaborRate;
  const loadDays = V * loadRate;
  const totalDays = designDays + fellDays + peelDays + skidDays + loadDays + cleanupDays;

  const laborCost = totalDays * inp.laborUnit;
  const machineFactor = inp.skidMethod === 'manual' ? 0.35 : inp.skidMethod === 'winch' ? 0.85 : 1.0;
  const machineCost = V * inp.machinePerM3 * machineFactor * distFactor;
  const total = laborCost + machineCost;

  return {
    title: 'Dự toán Khai thác & Vận xuất gỗ rừng trồng (bóc tách từng công đoạn)',
    citation: 'Tham khảo Điều 13–14, Phụ lục VIII TT 67/2026/TT-BNNMT (HL 15/01/2027) & QĐ 20/2006/QĐ-BNN',
    effectiveNote: 'Tách riêng 6 khâu thực tế: Thiết kế khai thác → Chặt hạ cắt khúc → Bóc vỏ → Vận xuất bãi I → Bốc xếp → Vệ sinh rừng',
    formulaSummary: `Định mức công/m³: Chặt hạ (${fellRate}) + Bóc vỏ (${peelRate}) + Vận xuất (${fmtDec(skidLaborRate)}) + Bốc xếp (${loadRate}) · Hệ số cự ly ${distFactor}`,
    totalLabel: fmtVnd(total),
    unitAverageLabel: V > 0 ? `${fmtVnd(total / V)} / m³` : undefined,
    metrics: [
      { label: 'Tổng ngày công (6 khâu)', value: `${fmtDec(totalDays)} công`, sub: V > 0 ? `${fmtDec(totalDays / V)} công/m³` : '' },
      { label: 'Chi phí nhân công', value: fmtVnd(laborCost), sub: `${fmtVnd(inp.laborUnit)}/công` },
      { label: 'Ca máy cưa & vận xuất', value: fmtVnd(machineCost), sub: `Hệ số cự ly ${distFactor}` },
      { label: 'Giá thành khai thác / m³', value: V > 0 ? fmtVnd(total / V) : '0 đ', sub: 'Tại bãi giao I' }
    ],
    rows: [
      { label: 'I. NHÂN CÔNG THEO TỪNG CÔNG ĐOẠN KHAI THÁC', amount: '', isSection: true },
      { code: 'KT1', label: `Thiết kế khai thác & bài cây (${fmtDec(S)} ha × 1,65 công/ha)`, quantity: fmtDec(designDays), unit: 'công', amount: fmtVnd(designDays * inp.laborUnit) },
      { code: 'KT2', label: `Chặt hạ, cắt cành, phân khúc gỗ (${fellRate} công/m³)`, quantity: fmtDec(fellDays), unit: 'công', amount: fmtVnd(fellDays * inp.laborUnit) },
      ...(inp.peelBark
        ? [{ code: 'KT3', label: `Bóc vỏ gỗ rừng trồng (${peelRate} công/m³)`, quantity: fmtDec(peelDays), unit: 'công', amount: fmtVnd(peelDays * inp.laborUnit) }]
        : []),
      { code: 'KT4', label: `Vận xuất gỗ từ lô ra bãi giao I (${inp.skidDistanceM} m, ${fmtDec(skidLaborRate)} công/m³)`, quantity: fmtDec(skidDays), unit: 'công', amount: fmtVnd(skidDays * inp.laborUnit) },
      { code: 'KT5', label: `Bốc xếp tại bãi giao (${loadRate} công/m³)`, quantity: fmtDec(loadDays), unit: 'công', amount: fmtVnd(loadDays * inp.laborUnit) },
      { code: 'KT6', label: `Vệ sinh rừng, thu dọn cành nhánh sau khai thác (${fmtDec(S)} ha × 4,5 công/ha)`, quantity: fmtDec(cleanupDays), unit: 'công', amount: fmtVnd(cleanupDays * inp.laborUnit) },
      { label: 'Cộng chi phí nhân công (I)', quantity: fmtDec(totalDays), unit: 'công', amount: fmtVnd(laborCost), isSubtotal: true },
      { label: 'II. CA MÁY CƯA XĂNG & THIẾT BỊ VẬN XUẤT', amount: '', isSection: true },
      { code: 'M1', label: 'Chi phí máy cưa xăng, tời/máy kéo vận xuất đường rừng', quantity: fmtDec(V), unit: 'm³', amount: fmtVnd(machineCost) },
      { label: `TỔNG CHI PHÍ KHAI THÁC (${fmtDec(V)} m³)`, quantity: fmtDec(V), unit: 'm³', amount: fmtVnd(total), isTotal: true }
    ],
    caveats: [
      'Từ ngày 15/01/2027, định mức khai thác gỗ và thực vật rừng ngoài gỗ áp dụng thống nhất theo Phần III, IV, V Phụ lục VIII Thông tư 67/2026/TT-BNNMT (thay thế QĐ 20/2006/QĐ-BNN).',
      'Khi lập dự toán thực tế tại địa phương, điều chỉnh đơn giá ca máy cưa xăng/máy kéo và nhiên liệu theo công bố giá quý của Sở Xây dựng / Sở NN&MT.'
    ]
  };
}
