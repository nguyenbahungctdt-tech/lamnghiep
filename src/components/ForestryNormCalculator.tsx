import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator,
  Download,
  Printer,
  ShieldCheck,
  Sprout,
  Waves,
  TreePine,
  Trees,
  Compass,
  MapPin,
  FileCheck2,
  Binoculars,
  Scale,
  Leaf,
  Axe,
  Info,
  Search,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  Sigma
} from 'lucide-react';
import { cleanVietnamesePdfText } from './GeminiMarkdown';
import {
  type NormCategoryId,
  type CalcModuleId,
  type AllocOtcType,
  type CarbonRefProject,
  TT21_SOIL_FACTORS,
  TT21_VEGETATION_FACTORS,
  TT21_DISTANCE_FACTORS,
  TT21_HOLE_FACTORS,
  TT21_TILLAGE_FACTORS,
  TT21_SLOPE_FACTORS,
  TT21_MANGROVE_SOIL_FACTORS,
  TT21_MANGROVE_DIST_FACTORS,
  TT21_MANGROVE_HOLE_FACTORS,
  SILV_DESIGN_NORMS,
  ALLOC_OTC_NORMS,
  ALLOC_MAP_SCALES,
  calcHillPlanting,
  calcMangrovePlanting,
  calcRegenEnrichment,
  calcNaturalSilviculture,
  calcSilvDesign,
  calcPatrolBvr,
  calcInventoryKkr,
  calcForestAlloc,
  calcBiodiversity,
  calcForestValuation,
  calcCarbonMrv,
  calcHarvestWood
} from '../data/forestryNormEngine';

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

interface ModuleMeta {
  id: CalcModuleId;
  category: NormCategoryId;
  label: string;
  shortLaw: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORIES: { id: NormCategoryId; title: string; subtitle: string }[] = [
  { id: 'silviculture', title: 'I. Lâm sinh & Thiết kế', subtitle: 'TT 21/2023 · VBHN 75/2026' },
  { id: 'protection', title: 'II. Bảo vệ rừng & Chính sách', subtitle: 'TT 21/2023 · NĐ 58/2024' },
  { id: 'survey', title: 'III. Kiểm kê, Giao rừng & Bảo tồn', subtitle: '03/VBHN · TT 58/2025 · TT 60/2026' },
  { id: 'valuation', title: 'IV. Định giá, Các-bon & Khai thác', subtitle: 'TT 31/2026 · TT 67/2026' }
];

const MODULES: ModuleMeta[] = [
  {
    id: 'hill_planting',
    category: 'silviculture',
    label: 'Trồng rừng đất đồi núi',
    shortLaw: 'Bảng 1 TT 21/2023',
    desc: '6 hệ số đồi núi (Kc, Kt, Kl, Kh, Kx, Kd) · N1–N10',
    icon: Sprout
  },
  {
    id: 'mangrove_planting',
    category: 'silviculture',
    label: 'Trồng rừng ngập mặn',
    shortLaw: 'Bảng 2 TT 21/2023',
    desc: '4.400 cây/ha · Cọc đỡ · Kđn, Kln, Khn',
    icon: Waves
  },
  {
    id: 'regen_enrichment',
    category: 'silviculture',
    label: 'Khoanh nuôi có trồng bổ sung',
    shortLaw: 'Bảng 3 TT 21/2023',
    desc: 'Chu kỳ 6 năm · Bổ sung 200 cây/ha · NPK',
    icon: TreePine
  },
  {
    id: 'regen_natural',
    category: 'silviculture',
    label: 'Khoanh nuôi TN / Nuôi dưỡng / Làm giàu',
    shortLaw: 'Đ.8 TT 21 & NĐ 58',
    desc: 'Tách riêng 3 biện pháp lâm sinh rừng tự nhiên',
    icon: Trees
  },
  {
    id: 'silv_design',
    category: 'silviculture',
    label: 'Thiết kế kỹ thuật lâm sinh',
    shortLaw: 'PL I TT 21/2023',
    desc: '7,03 / 6,71 / 6,50 / 4,90 / 4,61 công/ha',
    icon: Compass
  },
  {
    id: 'patrol_bvr',
    category: 'protection',
    label: 'Tuần tra BVR & Khoán BVR',
    shortLaw: 'Đ.10 TT 21 & NĐ 58',
    desc: '7,28 × Ki × Kj (không nhân đôi) · Mức khoán NĐ 58',
    icon: ShieldCheck
  },
  {
    id: 'inventory_kkr',
    category: 'survey',
    label: 'Kiểm kê rừng & Diễn biến rừng',
    shortLaw: '03/VBHN-BNNMT',
    desc: 'Công thức Tngày · Đủ bảng P1–P11 & T4',
    icon: MapPin
  },
  {
    id: 'forest_alloc',
    category: 'survey',
    label: 'Giao rừng & Cho thuê rừng',
    shortLaw: 'TT 58/2025/TT-BNNMT',
    desc: '9 loại ÔTC · Tổ chức vs Hộ GĐ · K2=0,6, K6=1,25',
    icon: FileCheck2
  },
  {
    id: 'biodiversity',
    category: 'survey',
    label: 'Quan trắc Loài nguy cấp & ĐDSH',
    shortLaw: 'TT 60/2026/TT-BNNMT',
    desc: '10,5c/tuyến · Bẫy ảnh · UAV · Trần 5%+5%',
    icon: Binoculars
  },
  {
    id: 'forest_valuation',
    category: 'valuation',
    label: 'Định giá Rừng tự nhiên & Rừng trồng',
    shortLaw: 'Ch.II TT 31/2026',
    desc: 'Gtn=Gls+Gsd+Gmt · CPrt · TNrt · Bồi thường',
    icon: Scale
  },
  {
    id: 'carbon_mrv',
    category: 'valuation',
    label: 'Mức chi trả Các-bon rừng (MRV)',
    shortLaw: 'Đ.24–25 TT 31/2026',
    desc: 'PP Chi phí (Cht ≤15%) & PP So sánh 3 dự án',
    icon: Leaf
  },
  {
    id: 'harvest_wood',
    category: 'valuation',
    label: 'Khai thác & Vận xuất gỗ rừng trồng',
    shortLaw: 'PL VIII TT 67/2026',
    desc: 'Tách 6 khâu: Thiết kế, Chặt hạ, Bóc vỏ, Vận xuất...',
    icon: Axe
  }
];

const inputCls =
  'w-full px-3 py-2 text-xs sm:text-[13px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]/30 focus:border-[#16654c] transition';

export default function ForestryNormCalculator({
  onTriggerToast
}: {
  onTriggerToast?: (msg: string) => void;
}) {
  const [category, setCategory] = useState<NormCategoryId>('silviculture');
  const [moduleId, setModuleId] = useState<CalcModuleId>('hill_planting');

  // Kho 42 văn bản định mức BNN&MT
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
          // fallback
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // 1. Trồng rừng đất đồi núi (Bảng 1 PL I TT 21/2023)
  const [hpArea, setHpArea] = useState(10);
  const [hpDensity, setHpDensity] = useState(1660);
  const [hpReplantPct, setHpReplantPct] = useState(10);
  const [hpKc, setHpKc] = useState(1.0);
  const [hpKt, setHpKt] = useState(1.0);
  const [hpKl, setHpKl] = useState(1.0);
  const [hpKh, setHpKh] = useState(1.0);
  const [hpKx, setHpKx] = useState(1.0);
  const [hpKd, setHpKd] = useState(1.0);
  const [hpCareYears, setHpCareYears] = useState(3);
  const [hpProtectAfter, setHpProtectAfter] = useState(7);
  const [hpSeedlingPrice, setHpSeedlingPrice] = useState(2500);
  const [hpNpkPrice, setHpNpkPrice] = useState(16000);
  const [hpTermitePrice, setHpTermitePrice] = useState(45000);
  const [hpDirectUnit, setHpDirectUnit] = useState(300000);
  const [hpIndirectUnit, setHpIndirectUnit] = useState(380000);

  // 2. Trồng rừng ngập mặn (Bảng 2 PL I TT 21/2023)
  const [mgArea, setMgArea] = useState(5);
  const [mgDensity, setMgDensity] = useState(4400);
  const [mgKdn, setMgKdn] = useState(1.0);
  const [mgKln, setMgKln] = useState(1.0);
  const [mgKhn, setMgKhn] = useState(1.0);
  const [mgCareYears, setMgCareYears] = useState(5);
  const [mgProtectAfter, setMgProtectAfter] = useState(5);
  const [mgSeedlingPrice, setMgSeedlingPrice] = useState(4500);
  const [mgStakePrice, setMgStakePrice] = useState(5000);
  const [mgDirectUnit, setMgDirectUnit] = useState(320000);
  const [mgIndirectUnit, setMgIndirectUnit] = useState(400000);

  // 3. Khoanh nuôi có trồng bổ sung (Bảng 3 PL I TT 21/2023)
  const [reArea, setReArea] = useState(20);
  const [reDensity, setReDensity] = useState(200);
  const [reKc, setReKc] = useState(1.0);
  const [reKt, setReKt] = useState(1.0);
  const [reKl, setReKl] = useState(1.0);
  const [reKh, setReKh] = useState(1.0);
  const [reKd, setReKd] = useState(1.0);
  const [reProtect46, setReProtect46] = useState(3);
  const [reSeedlingPrice, setReSeedlingPrice] = useState(8000);
  const [reNpkPrice, setReNpkPrice] = useState(16000);
  const [reDirectUnit, setReDirectUnit] = useState(300000);
  const [reIndirectUnit, setReIndirectUnit] = useState(380000);

  // 4. Khoanh nuôi tự nhiên / Nuôi dưỡng / Làm giàu rừng
  const [nsMeasure, setNsMeasure] = useState<'khoanh_nuoi_tn' | 'nuoi_duong_tn' | 'lam_giau'>('khoanh_nuoi_tn');
  const [nsArea, setNsArea] = useState(30);
  const [nsYears, setNsYears] = useState(6);
  const [nsKt, setNsKt] = useState(1.0);
  const [nsKl, setNsKl] = useState(1.0);
  const [nsKd, setNsKd] = useState(1.0);
  const [nsEnrichTrees, setNsEnrichTrees] = useState(400);
  const [nsSeedlingPrice, setNsSeedlingPrice] = useState(10000);
  const [nsDirectUnit, setNsDirectUnit] = useState(300000);
  const [nsIndirectUnit, setNsIndirectUnit] = useState(380000);

  // 5. Thiết kế kỹ thuật lâm sinh
  const [sdType, setSdType] = useState<'trong_rung' | 'kn_bo_sung' | 'lam_giau' | 'nuoi_duong' | 'kn_tu_nhien' | 'cham_soc'>('trong_rung');
  const [sdArea, setSdArea] = useState(50);
  const [sdKl, setSdKl] = useState(1.0);
  const [sdKd, setSdKd] = useState(1.0);
  const [sdUnit, setSdUnit] = useState(420000);
  const [sdVat, setSdVat] = useState(8);

  // 6. Tuần tra & Khoán BVR
  const [pbMode, setPbMode] = useState<'tt21_patrol' | 'nd58_budget'>('tt21_patrol');
  const [pbArea, setPbArea] = useState(500);
  const [pbYears, setPbYears] = useState(1);
  const [pbKi, setPbKi] = useState(1.0);
  const [pbKj, setPbKj] = useState(1.05);
  const [pbUnit, setPbUnit] = useState(320000);
  const [pbMatPct, setPbMatPct] = useState(5);
  const [pbZone, setPbZone] = useState<'kv1' | 'kv23' | 'coastal'>('kv23');
  const [pbFirstFee, setPbFirstFee] = useState(true);
  const [pbMgmtPct, setPbMgmtPct] = useState(7);

  // 7. Kiểm kê rừng & DBR (03/VBHN-BNNMT)
  const [kkArea, setKkArea] = useState(3500);
  const [kkCommunes, setKkCommunes] = useState(1);
  const [kkVillages, setKkVillages] = useState(6);
  const [kkOwnerGroup, setKkOwnerGroup] = useState<'group1' | 'group2'>('group1');
  const [kkGpsKm, setKkGpsKm] = useState(12);
  const [kkTravelKm, setKkTravelKm] = useState(45);
  const [kkOtcPlanted, setKkOtcPlanted] = useState(8);
  const [kkOtcNatural, setKkOtcNatural] = useState(6);
  const [kkMapSheets, setKkMapSheets] = useState(1);
  const [kkTables, setKkTables] = useState(15);
  const [kkProposal, setKkProposal] = useState(true);
  const [kkLcs, setKkLcs] = useState(2340000);
  const [kkK1, setKkK1] = useState(3.33);
  const [kkK2, setKkK2] = useState(0.235);
  const [kkK3, setKkK3] = useState(1.2);
  const [kkWorkDays, setKkWorkDays] = useState(22);
  const [kkP8, setKkP8] = useState(5);
  const [kkP9, setKkP9] = useState(5);
  const [kkT4, setKkT4] = useState(7);
  const [kkVat, setKkVat] = useState(8);

  // 8. Giao rừng & Cho thuê rừng (TT 58/2025/TT-BNNMT)
  const [alArea, setAlArea] = useState(300);
  const [alRecipient, setAlRecipient] = useState<'org_community' | 'household'>('org_community');
  const [alHouseholds, setAlHouseholds] = useState(25);
  const [alOtcType, setAlOtcType] = useState<AllocOtcType>('nat_500');
  const [alOtcCount, setAlOtcCount] = useState(15);
  const [alBoundaryKm, setAlBoundaryKm] = useState(18);
  const [alMapScale, setAlMapScale] = useState<'1000' | '2000' | '5000' | '10000'>('5000');
  const [alMapSheets, setAlMapSheets] = useState(2);
  const [alCommuneReports, setAlCommuneReports] = useState(true);
  const [alLcs, setAlLcs] = useState(2340000);
  const [alK1, setAlK1] = useState(3.33);
  const [alK2Field, setAlK2Field] = useState(0.6);
  const [alK3, setAlK3] = useState(0.3);
  const [alK4, setAlK4] = useState(0.235);
  const [alK5, setAlK5] = useState(1.2);
  const [alWorkDays, setAlWorkDays] = useState(22);
  const [alVat, setAlVat] = useState(8);

  // 9. Quan trắc Loài nguy cấp & ĐDSH (TT 60/2026/TT-BNNMT)
  const [bioArea, setBioArea] = useState(5000);
  const [bioCommunes, setBioCommunes] = useState(2);
  const [bioRoutes, setBioRoutes] = useState(10);
  const [bioTraps, setBioTraps] = useState(15);
  const [bioTrapChecks, setBioTrapChecks] = useState(3);
  const [bioUavPoints, setBioUavPoints] = useState(6);
  const [bioUavKm, setBioUavKm] = useState(15);
  const [bioTravelKm, setBioTravelKm] = useState(60);
  const [bioImpactPts, setBioImpactPts] = useState(3);
  const [bioFullPhase, setBioFullPhase] = useState(false);
  const [bioFieldUnit, setBioFieldUnit] = useState(520000);
  const [bioOfficeUnit, setBioOfficeUnit] = useState(420000);

  // 10. Định giá rừng tự nhiên & rừng trồng (TT 31/2026/TT-BNNMT)
  const [valOrigin, setValOrigin] = useState<'natural' | 'planted_ktcb' | 'planted_mature'>('natural');
  const [valArea, setValArea] = useState(10);
  const [valRatePct, setValRatePct] = useState(5.5);
  const [valTimberVol, setValTimberVol] = useState(85);
  const [valTimberPrice, setValTimberPrice] = useState(2400000);
  const [valFirewoodVol, setValFirewoodVol] = useState(20);
  const [valFirewoodPrice, setValFirewoodPrice] = useState(350000);
  const [valNtfp, setValNtfp] = useState(5000000);
  const [valRev, setValRev] = useState(12000000);
  const [valCost, setValCost] = useState(4500000);
  const [valYears, setValYears] = useState(20);
  const [valEnv, setValEnv] = useState(18000000);
  const [valAge, setValAge] = useState(3);
  const [valInvestPerYear, setValInvestPerYear] = useState(14000000);
  const [valDamagePct, setValDamagePct] = useState(100);
  const [valSpecialK, setValSpecialK] = useState(1.0);

  // 11. Mức chi trả Các-bon rừng (TT 31/2026 Điều 24–25)
  const [cbMethod, setCbMethod] = useState<'cost_based' | 'comparison'>('comparison');
  const [cbArea, setCbArea] = useState(50000);
  const [cbYears, setCbYears] = useState(5);
  const [cbQp, setCbQp] = useState(1200000);
  const [cbQn, setCbQn] = useState(450000);
  const [cbCxd, setCbCxd] = useState(35000000000);
  const [cbBvrRate, setCbBvrRate] = useState(500000);
  const [cbTax, setCbTax] = useState(2000000000);
  const [cbFx, setCbFx] = useState(26000);
  const [cbRefs, setCbRefs] = useState<[CarbonRefProject, CarbonRefProject, CarbonRefProject]>([
    { priceUsd: 10, k1: 1.0, k2: 0.8, k3: 1.0 },
    { priceUsd: 10, k1: 1.0, k2: 0.8, k3: 0.8 },
    { priceUsd: 15, k1: 1.0, k2: 1.0, k3: 0.8 }
  ]);

  // 12. Khai thác & vận xuất gỗ rừng trồng
  const [hvVol, setHvVol] = useState(150);
  const [hvArea, setHvArea] = useState(2);
  const [hvDiam, setHvDiam] = useState<'small' | 'medium' | 'large'>('medium');
  const [hvPeel, setHvPeel] = useState(true);
  const [hvMethod, setHvMethod] = useState<'manual' | 'winch' | 'tractor'>('winch');
  const [hvDistM, setHvDistM] = useState(450);
  const [hvLaborUnit, setHvLaborUnit] = useState(350000);
  const [hvMachinePerM3, setHvMachinePerM3] = useState(150000);

  const handleSelectCategory = (catId: NormCategoryId) => {
    setCategory(catId);
    const firstMod = MODULES.find((m) => m.category === catId);
    if (firstMod) setModuleId(firstMod.id);
  };

  const handleSelectModule = (mod: ModuleMeta) => {
    setCategory(mod.category);
    setModuleId(mod.id);
  };

  const updateCarbonRef = (idx: 0 | 1 | 2, field: keyof CarbonRefProject, value: number) => {
    setCbRefs((prev) => {
      const next = [...prev] as [CarbonRefProject, CarbonRefProject, CarbonRefProject];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  };

  const activeResult = useMemo(() => {
    switch (moduleId) {
      case 'hill_planting':
        return calcHillPlanting({
          areaHa: hpArea,
          density: hpDensity,
          replantPct: hpReplantPct,
          kc: hpKc,
          kt: hpKt,
          kl: hpKl,
          kh: hpKh,
          kx: hpKx,
          kd: hpKd,
          careYears: hpCareYears,
          protectYearsAfter: hpProtectAfter,
          seedlingPrice: hpSeedlingPrice,
          npkPrice: hpNpkPrice,
          termitePrice: hpTermitePrice,
          laborUnitDirect: hpDirectUnit,
          laborUnitIndirect: hpIndirectUnit
        });
      case 'mangrove_planting':
        return calcMangrovePlanting({
          areaHa: mgArea,
          density: mgDensity,
          kdn: mgKdn,
          kln: mgKln,
          khn: mgKhn,
          careYears: mgCareYears,
          protectYearsAfter: mgProtectAfter,
          seedlingPrice: mgSeedlingPrice,
          stakePrice: mgStakePrice,
          laborUnitDirect: mgDirectUnit,
          laborUnitIndirect: mgIndirectUnit
        });
      case 'regen_enrichment':
        return calcRegenEnrichment({
          areaHa: reArea,
          supplementDensity: reDensity,
          kc: reKc,
          kt: reKt,
          kl: reKl,
          kh: reKh,
          kd: reKd,
          protectYears4to6: reProtect46,
          seedlingPrice: reSeedlingPrice,
          npkPrice: reNpkPrice,
          laborUnitDirect: reDirectUnit,
          laborUnitIndirect: reIndirectUnit
        });
      case 'regen_natural':
        return calcNaturalSilviculture({
          measure: nsMeasure,
          areaHa: nsArea,
          years: nsYears,
          kt: nsKt,
          kl: nsKl,
          kd: nsKd,
          enrichTreesPerHa: nsEnrichTrees,
          seedlingPrice: nsSeedlingPrice,
          laborUnitDirect: nsDirectUnit,
          laborUnitIndirect: nsIndirectUnit
        });
      case 'silv_design':
        return calcSilvDesign({
          workType: sdType,
          areaHa: sdArea,
          kl: sdKl,
          kd: sdKd,
          laborUnit: sdUnit,
          vatPct: sdVat
        });
      case 'patrol_bvr':
        return calcPatrolBvr({
          mode: pbMode,
          areaHa: pbArea,
          years: pbYears,
          ki: pbKi,
          kj: pbKj,
          laborUnit: pbUnit,
          materialPct: pbMatPct,
          nd58Zone: pbZone,
          includeFirstYearContractFee: pbFirstFee,
          mgmtPct: pbMgmtPct
        });
      case 'inventory_kkr':
        return calcInventoryKkr({
          areaHa: kkArea,
          communes: kkCommunes,
          villages: kkVillages,
          ownerGroup: kkOwnerGroup,
          gpsKm: kkGpsKm,
          travelKm: kkTravelKm,
          otcPlanted: kkOtcPlanted,
          otcNatural: kkOtcNatural,
          mapSheets: kkMapSheets,
          reportTables: kkTables,
          includeProposal: kkProposal,
          lcs: kkLcs,
          k1: kkK1,
          k2: kkK2,
          k3: kkK3,
          workDaysPerMonth: kkWorkDays,
          p8Pct: kkP8,
          p9Pct: kkP9,
          t4Pct: kkT4,
          vatPct: kkVat
        });
      case 'forest_alloc':
        return calcForestAlloc({
          areaHa: alArea,
          recipientType: alRecipient,
          householdCount: alHouseholds,
          otcType: alOtcType,
          otcCount: alOtcCount,
          boundaryKm: alBoundaryKm,
          mapScaleKey: alMapScale,
          mapSheets: alMapSheets,
          includeCommuneReports: alCommuneReports,
          lcs: alLcs,
          k1: alK1,
          k2Field: alK2Field,
          k3: alK3,
          k4: alK4,
          k5: alK5,
          workDaysPerMonth: alWorkDays,
          vatPct: alVat
        });
      case 'biodiversity':
        return calcBiodiversity({
          areaHa: bioArea,
          communes: bioCommunes,
          otcRoutes: bioRoutes,
          cameraTraps: bioTraps,
          trapChecks: bioTrapChecks,
          uavPoints: bioUavPoints,
          uavKm: bioUavKm,
          travelKm: bioTravelKm,
          impactPoints: bioImpactPts,
          includeFullProjectPhase: bioFullPhase,
          laborUnitField: bioFieldUnit,
          laborUnitOffice: bioOfficeUnit
        });
      case 'forest_valuation':
        return calcForestValuation({
          forestOrigin: valOrigin,
          areaHa: valArea,
          discountRatePct: valRatePct,
          timberVolPerHa: valTimberVol,
          timberNetPrice: valTimberPrice,
          firewoodVolPerHa: valFirewoodVol,
          firewoodPrice: valFirewoodPrice,
          ntfpValuePerHa: valNtfp,
          annualRevPerHa: valRev,
          annualCostPerHa: valCost,
          remainingYears: valYears,
          envValuePerHa: valEnv,
          plantedAge: valAge,
          avgAnnualInvestPerHa: valInvestPerYear,
          damagePct: valDamagePct,
          specialFactorK: valSpecialK
        });
      case 'carbon_mrv':
        return calcCarbonMrv({
          method: cbMethod,
          areaHa: cbArea,
          years: cbYears,
          qpCredits: cbQp,
          qnNdcCredits: cbQn,
          cxdCost: cbCxd,
          stateBvrRate: cbBvrRate,
          taxAndFees: cbTax,
          fxRate: cbFx,
          refProjects: cbRefs
        });
      case 'harvest_wood':
        return calcHarvestWood({
          volumeM3: hvVol,
          areaHa: hvArea,
          diameterClass: hvDiam,
          peelBark: hvPeel,
          skidMethod: hvMethod,
          skidDistanceM: hvDistM,
          laborUnit: hvLaborUnit,
          machinePerM3: hvMachinePerM3
        });
    }
  }, [
    moduleId,
    hpArea, hpDensity, hpReplantPct, hpKc, hpKt, hpKl, hpKh, hpKx, hpKd, hpCareYears, hpProtectAfter, hpSeedlingPrice, hpNpkPrice, hpTermitePrice, hpDirectUnit, hpIndirectUnit,
    mgArea, mgDensity, mgKdn, mgKln, mgKhn, mgCareYears, mgProtectAfter, mgSeedlingPrice, mgStakePrice, mgDirectUnit, mgIndirectUnit,
    reArea, reDensity, reKc, reKt, reKl, reKh, reKd, reProtect46, reSeedlingPrice, reNpkPrice, reDirectUnit, reIndirectUnit,
    nsMeasure, nsArea, nsYears, nsKt, nsKl, nsKd, nsEnrichTrees, nsSeedlingPrice, nsDirectUnit, nsIndirectUnit,
    sdType, sdArea, sdKl, sdKd, sdUnit, sdVat,
    pbMode, pbArea, pbYears, pbKi, pbKj, pbUnit, pbMatPct, pbZone, pbFirstFee, pbMgmtPct,
    kkArea, kkCommunes, kkVillages, kkOwnerGroup, kkGpsKm, kkTravelKm, kkOtcPlanted, kkOtcNatural, kkMapSheets, kkTables, kkProposal, kkLcs, kkK1, kkK2, kkK3, kkWorkDays, kkP8, kkP9, kkT4, kkVat,
    alArea, alRecipient, alHouseholds, alOtcType, alOtcCount, alBoundaryKm, alMapScale, alMapSheets, alCommuneReports, alLcs, alK1, alK2Field, alK3, alK4, alK5, alWorkDays, alVat,
    bioArea, bioCommunes, bioRoutes, bioTraps, bioTrapChecks, bioUavPoints, bioUavKm, bioTravelKm, bioImpactPts, bioFullPhase, bioFieldUnit, bioOfficeUnit,
    valOrigin, valArea, valRatePct, valTimberVol, valTimberPrice, valFirewoodVol, valFirewoodPrice, valNtfp, valRev, valCost, valYears, valEnv, valAge, valInvestPerYear, valDamagePct, valSpecialK,
    cbMethod, cbArea, cbYears, cbQp, cbQn, cbCxd, cbBvrRate, cbTax, cbFx, cbRefs,
    hvVol, hvArea, hvDiam, hvPeel, hvMethod, hvDistM, hvLaborUnit, hvMachinePerM3
  ]);

  const exportCsv = () => {
    const header = ['Mã', 'Hạng mục công việc', 'Khối lượng / Định mức', 'Đơn vị', 'Thành tiền / Giá trị', 'Ghi chú'];
    const csvRows = [
      [activeResult.title, '', '', '', '', ''],
      [`Căn cứ: ${activeResult.citation}`, '', '', '', '', ''],
      [`Công thức: ${activeResult.formulaSummary}`, '', '', '', '', ''],
      header,
      ...activeResult.rows.map((r) => [
        r.code || '',
        r.label,
        r.quantity || '',
        r.unit || '',
        r.amount,
        r.note || ''
      ])
    ].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','));

    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Dinh_muc_${moduleId}.csv`;
    a.click();
    onTriggerToast?.(`Đã xuất bảng dự toán "${activeResult.title}" ra Excel (.csv).`);
  };

  const printPdf = () => {
    const trs = activeResult.rows
      .map((r) => {
        if (r.isSection) {
          return `<tr style="background:#edf7f3"><td colspan="4" style="padding:8px;border:1px solid #cbd5e1;font-weight:bold;color:#0d3b2e">${r.label}</td></tr>`;
        }
        const style = r.isTotal
          ? 'background:#0d3b2e;color:#fff;font-weight:bold'
          : r.isSubtotal
          ? 'background:#f8fafc;font-weight:bold'
          : '';
        return `<tr style="${style}"><td style="padding:7px;border:1px solid #cbd5e1;text-align:center">${r.code || ''}</td><td style="padding:7px;border:1px solid #cbd5e1">${r.label}${r.note ? ` <i style="color:#64748b">(${r.note})</i>` : ''}</td><td style="padding:7px;border:1px solid #cbd5e1;text-align:right">${r.quantity ? `${r.quantity} ${r.unit || ''}` : ''}</td><td style="padding:7px;border:1px solid #cbd5e1;text-align:right;font-weight:${r.isTotal || r.isSubtotal ? 'bold' : '600'}">${r.amount}</td></tr>`;
      })
      .join('');

    const caveatsHtml = activeResult.caveats.map((c) => `<li>${c}</li>`).join('');
    const win = window.open('', '_blank', 'width=940,height=720');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${activeResult.title}</title></head><body style="font-family:'Times New Roman',serif;padding:28px;color:#0f172a;line-height:1.5"><h2 style="text-align:center;color:#0d3b2e;margin-bottom:4px">${activeResult.title.toUpperCase()}</h2><p style="text-align:center;font-size:13px;margin:2px 0"><i>Căn cứ pháp lý: ${activeResult.citation}</i></p><p style="text-align:center;font-size:12px;color:#334155;margin:4px 0 14px">${activeResult.formulaSummary}</p><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="background:#f1f5f9"><th style="padding:8px;border:1px solid #cbd5e1;width:70px">Mã</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left">Hạng mục công việc</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:right;width:150px">Định mức / KL</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:right;width:170px">Thành tiền / Giá trị</th></tr></thead><tbody>${trs}</tbody></table><ul style="margin-top:16px;font-size:12px;color:#334155">${caveatsHtml}</ul></body></html>`
    );
    win.document.close();
    setTimeout(() => win.print(), 300);
  };

  const categoryModules = useMemo(() => MODULES.filter((m) => m.category === category), [category]);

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

  const resetHillDefaults = () => {
    setHpDensity(1660);
    setHpReplantPct(10);
    setHpKc(1.0);
    setHpKt(1.0);
    setHpKl(1.0);
    setHpKh(1.0);
    setHpKx(1.0);
    setHpKd(1.0);
    setHpCareYears(3);
    setHpProtectAfter(7);
    onTriggerToast?.('Đã đặt lại về điều kiện chuẩn Bảng 1 TT 21/2023 (tất cả hệ số K = 1,0).');
  };

  return (
    <div className="bg-[#f4f7f6] min-h-screen py-6 sm:py-8">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-5">
        {/* TOP HEADER */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#0d6e52] bg-[#edf7f3] border border-[#c6e5d9] px-3 py-1 rounded-full">
              <Calculator className="w-3.5 h-3.5" />
              Hệ thống Định mức Kinh tế – Kỹ thuật Lâm nghiệp Chuẩn Pháp lý
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Tính Định Mức &amp; Bóc Tách Dự Toán Chuyên Biệt (12 Phân hệ)
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Chuẩn hóa chính xác theo công thức &amp; bảng ô mức gốc từ{' '}
              <strong className="text-slate-800">TT 21/2023</strong>,{' '}
              <strong className="text-slate-800">NĐ 58/2024</strong>,{' '}
              <strong className="text-slate-800">TT 58/2025</strong>,{' '}
              <strong className="text-slate-800">03/VBHN-BNNMT</strong>,{' '}
              <strong className="text-slate-800">TT 60/2026</strong>,{' '}
              <strong className="text-slate-800">TT 31/2026</strong> và{' '}
              <strong className="text-slate-800">TT 67/2026</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={exportCsv}
              className="px-4 py-2.5 rounded-xl bg-[#0d3b2e] hover:bg-[#145543] text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Download className="w-4 h-4" /> Xuất bảng Excel (.csv)
            </button>
            <button
              type="button"
              onClick={printPdf}
              className="px-4 py-2.5 rounded-xl bg-[#edf7f3] hover:bg-[#dff1ea] text-[#0d3b2e] border border-[#c2e3d6] font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" /> In / Xuất PDF dự toán
            </button>
          </div>
        </div>

        {/* LEVEL 1: 4 NHÓM NGHIỆP VỤ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            const count = MODULES.filter((m) => m.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0d3b2e] text-white border-[#0d3b2e] shadow-md'
                    : 'bg-white hover:bg-[#f2f8f5] text-slate-800 border-slate-200/90 hover:border-[#a8dbc8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs sm:text-[13px]">{cat.title}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      active ? 'bg-white/20 text-amber-200' : 'bg-emerald-50 text-[#0d6e52]'
                    }`}
                  >
                    {count} loại
                  </span>
                </div>
                <div className={`text-[11px] mt-1 ${active ? 'text-emerald-200' : 'text-slate-500'}`}>
                  {cat.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* LEVEL 2: CÁC PHÂN HỆ CỤ THỂ TRONG NHÓM */}
        <div className="flex flex-wrap gap-2">
          {categoryModules.map((mod) => {
            const Icon = mod.icon;
            const active = moduleId === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleSelectModule(mod)}
                className={`flex-1 min-w-[210px] text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                  active
                    ? 'bg-[#edf7f3] border-[#24a77e] shadow-xs ring-1 ring-[#24a77e]/30'
                    : 'bg-white hover:bg-slate-50 border-slate-200/90'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#0d3b2e] text-white' : 'bg-slate-100 text-[#0d6e52]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`font-bold text-xs leading-snug ${active ? 'text-[#0d3b2e]' : 'text-slate-800'}`}>
                      {mod.label}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-semibold text-[#0d6e52] mt-0.5">{mod.shortLaw}</div>
                  <div className="text-[10.5px] text-slate-500 line-clamp-1 mt-0.5">{mod.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* WORKSPACE 2 CỘT: THÔNG SỐ ĐẦU VÀO (TRÁI) & BẢNG BÓC TÁCH DỰ TOÁN (PHẢI) */}
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* CỘT TRÁI: THÔNG SỐ ĐẦU VÀO */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                  {activeResult.title}
                </h2>
                <p className="text-[11.5px] text-[#0d6e52] font-semibold mt-1">{activeResult.citation}</p>
              </div>
              {moduleId === 'hill_planting' && (
                <button
                  type="button"
                  onClick={resetHillDefaults}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 shrink-0"
                  title="Đưa về chuẩn K=1,0 của Bảng 1 TT 21/2023"
                >
                  <RotateCcw className="w-3 h-3" /> Chuẩn TT 21
                </button>
              )}
            </div>

            {/* 1. TRỒNG RỪNG ĐẤT ĐỒI NÚI */}
            {moduleId === 'hill_planting' && (
              <div className="space-y-3.5 text-xs">
                <div className="grid sm:grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Diện tích (ha)</span>
                    <input type="number" min={0} step="0.1" value={hpArea} onChange={(e) => setHpArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Mật độ (cây/ha)</span>
                    <select value={hpDensity} onChange={(e) => setHpDensity(Number(e.target.value))} className={inputCls}>
                      <option value={1100}>1.100 cây/ha (3×3 m)</option>
                      <option value={1660}>1.660 cây/ha (2×3 m — Chuẩn)</option>
                      <option value={2000}>2.000 cây/ha (2×2,5 m)</option>
                      <option value={2500}>2.500 cây/ha (2×2 m)</option>
                      <option value={3300}>3.300 cây/ha (1,5×2 m)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Trồng dặm (%)</span>
                    <input type="number" min={0} max={30} value={hpReplantPct} onChange={(e) => setHpReplantPct(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                </div>

                <div className="p-3 rounded-2xl bg-[#f7faf9] border border-slate-200/80 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0d6e52]">
                    Hệ số điều chỉnh lập địa &amp; kỹ thuật (Phần II PL I TT 21/2023)
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Nhóm đất (Kc — cuốc hố, xới gốc)</span>
                      <select value={hpKc} onChange={(e) => setHpKc(Number(e.target.value))} className={inputCls}>
                        {TT21_SOIL_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Nhóm thực bì phát vỡ (Kt — phát TB, phát chăm sóc)</span>
                      <select value={hpKt} onChange={(e) => setHpKt(Number(e.target.value))} className={inputCls}>
                        {TT21_VEGETATION_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                      </select>
                    </label>
                    <div className="grid sm:grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Cự ly di chuyển (Kl)</span>
                        <select value={hpKl} onChange={(e) => setHpKl(Number(e.target.value))} className={inputCls}>
                          {TT21_DISTANCE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Độ dốc địa hình (Kd)</span>
                        <select value={hpKd} onChange={(e) => setHpKd(Number(e.target.value))} className={inputCls}>
                          {TT21_SLOPE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Kích thước hố (Kh)</span>
                        <select value={hpKh} onChange={(e) => setHpKh(Number(e.target.value))} className={inputCls}>
                          {TT21_HOLE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Đường kính xới gốc (Kx)</span>
                        <select value={hpKx} onChange={(e) => setHpKx(Number(e.target.value))} className={inputCls}>
                          {TT21_TILLAGE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                        </select>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Số năm chăm sóc (1–3 năm)</span>
                    <input type="number" min={1} max={3} value={hpCareYears} onChange={(e) => setHpCareYears(Math.min(3, Math.max(1, Number(e.target.value))))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Năm bảo vệ tiếp theo (chuẩn 7N)</span>
                    <input type="number" min={0} max={10} value={hpProtectAfter} onChange={(e) => setHpProtectAfter(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Giá cây giống (đ/cây)</span>
                    <input type="number" step={100} min={0} value={hpSeedlingPrice} onChange={(e) => setHpSeedlingPrice(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Giá phân NPK (đ/kg)</span>
                    <input type="number" step={500} min={0} value={hpNpkPrice} onChange={(e) => setHpNpkPrice(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Giá thuốc chống mối (đ/kg)</span>
                    <input type="number" step={1000} min={0} value={hpTermitePrice} onChange={(e) => setHpTermitePrice(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Công trực tiếp (đ/công)</span>
                    <input type="number" step={10000} min={0} value={hpDirectUnit} onChange={(e) => setHpDirectUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="sm:col-span-2 space-y-1">
                    <span className="font-semibold text-slate-700">Công gián tiếp / kỹ thuật (đ/công)</span>
                    <input type="number" step={10000} min={0} value={hpIndirectUnit} onChange={(e) => setHpIndirectUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                </div>
              </div>
            )}

            {/* 2. TRỒNG RỪNG NGẬP MẶN */}
            {moduleId === 'mangrove_planting' && (
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Diện tích trồng (ha)</span>
                  <input type="number" min={0} step="0.1" value={mgArea} onChange={(e) => setMgArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Mật độ (chuẩn 4.400 cây/ha)</span>
                  <input type="number" step={100} min={500} value={mgDensity} onChange={(e) => setMgDensity(Math.max(100, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-semibold text-slate-700">Nhóm thể nền đất ngập mặn (Kđn)</span>
                  <select value={mgKdn} onChange={(e) => setMgKdn(Number(e.target.value))} className={inputCls}>
                    {TT21_MANGROVE_SOIL_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Cự ly di chuyển (Kln)</span>
                  <select value={mgKln} onChange={(e) => setMgKln(Number(e.target.value))} className={inputCls}>
                    {TT21_MANGROVE_DIST_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Kích thước hố đào (Khn)</span>
                  <select value={mgKhn} onChange={(e) => setMgKhn(Number(e.target.value))} className={inputCls}>
                    {TT21_MANGROVE_HOLE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Số năm chăm sóc (chuẩn 5N)</span>
                  <input type="number" min={1} max={5} value={mgCareYears} onChange={(e) => setMgCareYears(Math.min(5, Math.max(1, Number(e.target.value))))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Năm bảo vệ sau CS (chuẩn 5N)</span>
                  <input type="number" min={0} max={10} value={mgProtectAfter} onChange={(e) => setMgProtectAfter(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Giá cây giống bầu 13×18 (đ)</span>
                  <input type="number" step={100} min={0} value={mgSeedlingPrice} onChange={(e) => setMgSeedlingPrice(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Giá cọc cắm đỡ cây (đ/cái)</span>
                  <input type="number" step={500} min={0} value={mgStakePrice} onChange={(e) => setMgStakePrice(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Công trực tiếp (đ/công)</span>
                  <input type="number" step={10000} min={0} value={mgDirectUnit} onChange={(e) => setMgDirectUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Công gián tiếp (đ/công)</span>
                  <input type="number" step={10000} min={0} value={mgIndirectUnit} onChange={(e) => setMgIndirectUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
              </div>
            )}

            {/* 3. KHOANH NUÔI CÓ TRỒNG BỔ SUNG */}
            {moduleId === 'regen_enrichment' && (
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Diện tích khoanh nuôi (ha)</span>
                  <input type="number" min={0} step="0.1" value={reArea} onChange={(e) => setReArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Mật độ bổ sung (chuẩn 200 cây)</span>
                  <input type="number" step={50} min={50} value={reDensity} onChange={(e) => setReDensity(Math.max(50, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-semibold text-slate-700">Nhóm đất (Kc)</span>
                  <select value={reKc} onChange={(e) => setReKc(Number(e.target.value))} className={inputCls}>
                    {TT21_SOIL_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-semibold text-slate-700">Nhóm thực bì phát vỡ (Kt)</span>
                  <select value={reKt} onChange={(e) => setReKt(Number(e.target.value))} className={inputCls}>
                    {TT21_VEGETATION_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Cự ly di chuyển (Kl)</span>
                  <select value={reKl} onChange={(e) => setReKl(Number(e.target.value))} className={inputCls}>
                    {TT21_DISTANCE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Độ dốc (Kd)</span>
                  <select value={reKd} onChange={(e) => setReKd(Number(e.target.value))} className={inputCls}>
                    {TT21_SLOPE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Kích thước hố (Kh)</span>
                  <select value={reKh} onChange={(e) => setReKh(Number(e.target.value))} className={inputCls}>
                    {TT21_HOLE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Số năm BVR N4–N6 (chuẩn 3N)</span>
                  <input type="number" min={0} max={6} value={reProtect46} onChange={(e) => setReProtect46(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Giá cây bản địa (đ/cây)</span>
                  <input type="number" step={500} min={0} value={reSeedlingPrice} onChange={(e) => setReSeedlingPrice(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Giá NPK (đ/kg)</span>
                  <input type="number" step={500} min={0} value={reNpkPrice} onChange={(e) => setReNpkPrice(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Công trực tiếp (đ/công)</span>
                  <input type="number" step={10000} min={0} value={reDirectUnit} onChange={(e) => setReDirectUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Công gián tiếp (đ/công)</span>
                  <input type="number" step={10000} min={0} value={reIndirectUnit} onChange={(e) => setReIndirectUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
              </div>
            )}

            {/* 4. KHOANH NUÔI TỰ NHIÊN / NUÔI DƯỠNG / LÀM GIÀU */}
            {moduleId === 'regen_natural' && (
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-semibold text-slate-700">Chọn biện pháp lâm sinh cụ thể (Điều 8 TT 21/2023)</span>
                  <select
                    value={nsMeasure}
                    onChange={(e) => {
                      const v = e.target.value as 'khoanh_nuoi_tn' | 'nuoi_duong_tn' | 'lam_giau';
                      setNsMeasure(v);
                      if (v === 'khoanh_nuoi_tn') setNsYears(6);
                      else if (v === 'nuoi_duong_tn') setNsYears(2);
                      else setNsYears(5);
                    }}
                    className={inputCls}
                  >
                    <option value="khoanh_nuoi_tn">Khoanh nuôi XTTS tự nhiên (TK 4,90 công/ha)</option>
                    <option value="nuoi_duong_tn">Nuôi dưỡng rừng tự nhiên / rừng trồng (TK 6,50 công/ha)</option>
                    <option value="lam_giau">Làm giàu rừng theo băng / theo đám (TK 6,71 công/ha)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Diện tích (ha)</span>
                  <input type="number" min={0} step="0.1" value={nsArea} onChange={(e) => setNsArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Thời gian thực hiện (năm)</span>
                  <input type="number" min={1} max={10} value={nsYears} onChange={(e) => setNsYears(Math.max(1, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-semibold text-slate-700">Nhóm thực bì / dây leo (Kt)</span>
                  <select value={nsKt} onChange={(e) => setNsKt(Number(e.target.value))} className={inputCls}>
                    {TT21_VEGETATION_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Cự ly di chuyển (Kl)</span>
                  <select value={nsKl} onChange={(e) => setNsKl(Number(e.target.value))} className={inputCls}>
                    {TT21_DISTANCE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Độ dốc địa hình (Kd)</span>
                  <select value={nsKd} onChange={(e) => setNsKd(Number(e.target.value))} className={inputCls}>
                    {TT21_SLOPE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                {nsMeasure === 'lam_giau' && (
                  <>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Mật độ trồng làm giàu (cây/ha)</span>
                      <input type="number" step={50} min={100} value={nsEnrichTrees} onChange={(e) => setNsEnrichTrees(Math.max(100, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Đơn giá cây giống (đ/cây)</span>
                      <input type="number" step={500} min={0} value={nsSeedlingPrice} onChange={(e) => setNsSeedlingPrice(Math.max(0, Number(e.target.value)))} className={inputCls} />
                    </label>
                  </>
                )}
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Công trực tiếp (đ/công)</span>
                  <input type="number" step={10000} min={0} value={nsDirectUnit} onChange={(e) => setNsDirectUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Công gián tiếp (đ/công)</span>
                  <input type="number" step={10000} min={0} value={nsIndirectUnit} onChange={(e) => setNsIndirectUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
              </div>
            )}

            {/* 5. THIẾT KẾ KỸ THUẬT LÂM SINH */}
            {moduleId === 'silv_design' && (
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-semibold text-slate-700">Loại hồ sơ thiết kế kỹ thuật (ô mức TT 21/2023)</span>
                  <select
                    value={sdType}
                    onChange={(e) => setSdType(e.target.value as typeof sdType)}
                    className={inputCls}
                  >
                    {Object.entries(SILV_DESIGN_NORMS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label} — {v.norm} công/ha
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Diện tích thiết kế (ha)</span>
                  <input type="number" min={0} step="0.5" value={sdArea} onChange={(e) => setSdArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Đơn giá công kỹ thuật (đ/công)</span>
                  <input type="number" step={10000} min={0} value={sdUnit} onChange={(e) => setSdUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Cự ly di chuyển (Kl)</span>
                  <select value={sdKl} onChange={(e) => setSdKl(Number(e.target.value))} className={inputCls}>
                    {TT21_DISTANCE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Độ dốc địa hình (Kd)</span>
                  <select value={sdKd} onChange={(e) => setSdKd(Number(e.target.value))} className={inputCls}>
                    {TT21_SLOPE_FACTORS.map((f) => <option key={f.code} value={f.value}>{f.label}</option>)}
                  </select>
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-semibold text-slate-700">Thuế VAT (%)</span>
                  <select value={sdVat} onChange={(e) => setSdVat(Number(e.target.value))} className={inputCls}>
                    <option value={0}>0% (Chủ rừng tự thực hiện / không chịu VAT)</option>
                    <option value={8}>8% (Thuế suất giảm theo Nghị quyết QH)</option>
                    <option value={10}>10% (Thuế suất phổ thông)</option>
                  </select>
                </label>
              </div>
            )}

            {/* 6. TUẦN TRA BVR & KHOÁN BVR */}
            {moduleId === 'patrol_bvr' && (
              <div className="space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
                  <button
                    type="button"
                    onClick={() => setPbMode('tt21_patrol')}
                    className={`py-2 px-2.5 rounded-lg font-bold transition cursor-pointer ${
                      pbMode === 'tt21_patrol' ? 'bg-[#0d3b2e] text-white shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Ngày công tuần tra (TT 21/2023)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPbMode('nd58_budget')}
                    className={`py-2 px-2.5 rounded-lg font-bold transition cursor-pointer ${
                      pbMode === 'nd58_budget' ? 'bg-[#0d3b2e] text-white shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Kinh phí cấp/khoán (NĐ 58/2024)
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Diện tích rừng bảo vệ (ha)</span>
                    <input type="number" min={0} value={pbArea} onChange={(e) => setPbArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Số năm thực hiện</span>
                    <input type="number" min={1} max={10} value={pbYears} onChange={(e) => setPbYears(Math.max(1, Number(e.target.value)))} className={inputCls} />
                  </label>

                  {pbMode === 'tt21_patrol' ? (
                    <>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Hệ số cự ly di chuyển (Ki)</span>
                        <select value={pbKi} onChange={(e) => setPbKi(Number(e.target.value))} className={inputCls}>
                          <option value={1.0}>Ki = 1,00 — Cự ly đi bộ &lt; 20 km</option>
                          <option value={1.05}>Ki = 1,05 — Cự ly đi bộ ≥ 20 km</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Hệ số loại rừng (Kj)</span>
                        <select value={pbKj} onChange={(e) => setPbKj(Number(e.target.value))} className={inputCls}>
                          <option value={1.0}>Kj = 1,00 — Rừng trồng</option>
                          <option value={1.05}>Kj = 1,05 — Rừng tự nhiên</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Đơn giá ngày công (đ/công)</span>
                        <input type="number" step={10000} min={0} value={pbUnit} onChange={(e) => setPbUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Tỷ lệ vật tư (trần ≤ 5%)</span>
                        <input type="number" min={0} max={5} step="0.5" value={pbMatPct} onChange={(e) => setPbMatPct(Math.min(5, Math.max(0, Number(e.target.value))))} className={inputCls} />
                      </label>
                    </>
                  ) : (
                    <>
                      <label className="sm:col-span-2 space-y-1">
                        <span className="font-semibold text-slate-700">Địa bàn / Loại rừng hưởng chính sách (NĐ 58/2024)</span>
                        <select value={pbZone} onChange={(e) => setPbZone(e.target.value as typeof pbZone)} className={inputCls}>
                          <option value="kv1">Xã khu vực I — Bình quân 500.000 đ/ha/năm</option>
                          <option value="kv23">Xã khu vực II, III — 600.000 đ/ha/năm (1,2 lần)</option>
                          <option value="coastal">Rừng ven biển — 750.000 đ/ha/năm (1,5 lần)</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Quản lý, kiểm tra, nghiệm thu (≤ 7%)</span>
                        <input type="number" min={0} max={7} step="0.5" value={pbMgmtPct} onChange={(e) => setPbMgmtPct(Math.min(7, Math.max(0, Number(e.target.value))))} className={inputCls} />
                      </label>
                      <label className="flex items-center gap-2 pt-5 cursor-pointer">
                        <input type="checkbox" checked={pbFirstFee} onChange={(e) => setPbFirstFee(e.target.checked)} className="w-4 h-4 accent-[#0d3b2e]" />
                        <span className="font-semibold text-slate-700">Tính lập hồ sơ lần đầu (50.000 đ/ha)</span>
                      </label>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* 7. KIỂM KÊ RỪNG & DBR (03/VBHN-BNNMT) */}
            {moduleId === 'inventory_kkr' && (
              <div className="space-y-3 text-xs">
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Diện tích kiểm kê (ha)</span>
                    <input type="number" min={0} value={kkArea} onChange={(e) => setKkArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Nhóm chủ rừng chính</span>
                    <select value={kkOwnerGroup} onChange={(e) => setKkOwnerGroup(e.target.value as 'group1' | 'group2')} className={inputCls}>
                      <option value="group1">Chủ rừng Nhóm I (0,05 công/ha)</option>
                      <option value="group2">Chủ rừng Nhóm II (0,01 công/ha)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Số xã / đơn vị</span>
                    <input type="number" min={1} value={kkCommunes} onChange={(e) => setKkCommunes(Math.max(1, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Số thôn, bản họp triển khai</span>
                    <input type="number" min={0} value={kkVillages} onChange={(e) => setKkVillages(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">ÔTC rừng trồng 500m² (3,0c)</span>
                    <input type="number" min={0} value={kkOtcPlanted} onChange={(e) => setKkOtcPlanted(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">ÔTC rừng tự nhiên 1000m² (8,55c)</span>
                    <input type="number" min={0} value={kkOtcNatural} onChange={(e) => setKkOtcNatural(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Đo GPS sai số lớn (km × 0,5c)</span>
                    <input type="number" min={0} value={kkGpsKm} onChange={(e) => setKkGpsKm(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Di chuyển thực địa (km × 0,2c)</span>
                    <input type="number" min={0} value={kkTravelKm} onChange={(e) => setKkTravelKm(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Mảnh bản đồ xã (×10c)</span>
                    <input type="number" min={1} value={kkMapSheets} onChange={(e) => setKkMapSheets(Math.max(1, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Số biểu kiểm kê (×0,2c)</span>
                    <input type="number" min={1} value={kkTables} onChange={(e) => setKkTables(Math.max(1, Number(e.target.value)))} className={inputCls} />
                  </label>
                </div>

                <div className="p-3 rounded-2xl bg-[#f7faf9] border border-slate-200/80 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0d6e52]">
                    Tham số tính đơn giá công Tngày (Phần I Phụ lục I 03/VBHN)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Lương CS (đ)</span>
                      <input type="number" step={10000} value={kkLcs} onChange={(e) => setKkLcs(Math.max(0, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Hệ số lương K1</span>
                      <input type="number" step={0.1} value={kkK1} onChange={(e) => setKkK1(Math.max(0, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">BH/KPCĐ (K2)</span>
                      <input type="number" step={0.005} value={kkK2} onChange={(e) => setKkK2(Math.max(0, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="col-span-2 space-y-1">
                      <span className="font-semibold text-slate-700">Hệ số khó khăn thực địa K3 (theo PCKV)</span>
                      <select value={kkK3} onChange={(e) => setKkK3(Number(e.target.value))} className={inputCls}>
                        <option value={1.0}>K3 = 1,0 (PCKV 0 – 0,2)</option>
                        <option value={1.2}>K3 = 1,2 (PCKV 0,3 – 0,5)</option>
                        <option value={1.4}>K3 = 1,4 (PCKV &gt; 0,5)</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Ngày/tháng</span>
                      <input type="number" min={20} max={26} value={kkWorkDays} onChange={(e) => setKkWorkDays(Math.max(20, Number(e.target.value)))} className={inputCls} />
                    </label>
                  </div>
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">P8 (≤5%)</span>
                      <input type="number" min={0} max={5} value={kkP8} onChange={(e) => setKkP8(Math.min(5, Math.max(0, Number(e.target.value))))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">P9 (≤5%)</span>
                      <input type="number" min={0} max={5} value={kkP9} onChange={(e) => setKkP9(Math.min(5, Math.max(0, Number(e.target.value))))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">T4 (≤7%)</span>
                      <input type="number" min={0} max={7} value={kkT4} onChange={(e) => setKkT4(Math.min(7, Math.max(0, Number(e.target.value))))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">VAT (%)</span>
                      <input type="number" min={0} max={10} value={kkVat} onChange={(e) => setKkVat(Math.max(0, Number(e.target.value)))} className={inputCls} />
                    </label>
                  </div>
                  <label className="flex items-center gap-2 pt-1 cursor-pointer">
                    <input type="checkbox" checked={kkProposal} onChange={(e) => setKkProposal(e.target.checked)} className="w-4 h-4 accent-[#0d3b2e]" />
                    <span className="font-medium text-slate-700">Gồm công xây dựng đề cương, dự toán nhiệm vụ (20 công)</span>
                  </label>
                </div>
              </div>
            )}

            {/* 8. GIAO RỪNG & CHO THUÊ RỪNG (TT 58/2025/TT-BNNMT) */}
            {moduleId === 'forest_alloc' && (
              <div className="space-y-3 text-xs">
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Diện tích giao / thuê (ha)</span>
                    <input type="number" min={0} value={alArea} onChange={(e) => setAlArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Đối tượng nhận rừng</span>
                    <select value={alRecipient} onChange={(e) => setAlRecipient(e.target.value as 'org_community' | 'household')} className={inputCls}>
                      <option value="org_community">Tổ chức / Cộng đồng (tính theo ha)</option>
                      <option value="household">Hộ gia đình / Cá nhân (tính theo chủ rừng)</option>
                    </select>
                  </label>
                  {alRecipient === 'household' && (
                    <label className="sm:col-span-2 space-y-1">
                      <span className="font-semibold text-slate-700">Số hộ gia đình / cá nhân nhận rừng</span>
                      <input type="number" min={1} value={alHouseholds} onChange={(e) => setAlHouseholds(Math.max(1, Number(e.target.value)))} className={inputCls} />
                    </label>
                  )}
                  <label className="sm:col-span-2 space-y-1">
                    <span className="font-semibold text-slate-700">Loại rừng &amp; kích thước ÔTC (Mục 9 &amp; 12 TT 58/2025)</span>
                    <select value={alOtcType} onChange={(e) => setAlOtcType(e.target.value as AllocOtcType)} className={inputCls}>
                      {Object.entries(ALLOC_OTC_NORMS).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Số lượng ÔTC điều tra</span>
                    <input type="number" min={0} value={alOtcCount} onChange={(e) => setAlOtcCount(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Ranh giới điều tra bổ sung (km)</span>
                    <input type="number" min={0} value={alBoundaryKm} onChange={(e) => setAlBoundaryKm(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Tỷ lệ bản đồ thành quả (Mục 13)</span>
                    <select value={alMapScale} onChange={(e) => setAlMapScale(e.target.value as typeof alMapScale)} className={inputCls}>
                      {ALLOC_MAP_SCALES.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Số mảnh bản đồ biên tập</span>
                    <input type="number" min={1} value={alMapSheets} onChange={(e) => setAlMapSheets(Math.max(1, Number(e.target.value)))} className={inputCls} />
                  </label>
                </div>

                <div className="p-3 rounded-2xl bg-[#f7faf9] border border-slate-200/80 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0d6e52]">
                    Hệ số đơn giá công Tngày (TT 58/2025/TT-BNNMT)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">LCS (đ)</span>
                      <input type="number" step={10000} value={alLcs} onChange={(e) => setAlLcs(Math.max(0, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">K1 (Lương)</span>
                      <input type="number" step={0.1} value={alK1} onChange={(e) => setAlK1(Math.max(0, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">K2 (Lưu động)</span>
                      <input type="number" step={0.05} value={alK2Field} onChange={(e) => setAlK2Field(Math.max(0, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">K3 (PCKV)</span>
                      <input type="number" step={0.1} value={alK3} onChange={(e) => setAlK3(Math.max(0, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">K4 (BH)</span>
                      <input type="number" step={0.005} value={alK4} onChange={(e) => setAlK4(Math.max(0, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">K5 (Địa hình)</span>
                      <input type="number" step={0.1} min={1} value={alK5} onChange={(e) => setAlK5(Math.max(1, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Ngày/tháng</span>
                      <input type="number" min={20} max={26} value={alWorkDays} onChange={(e) => setAlWorkDays(Math.max(20, Number(e.target.value)))} className={inputCls} />
                    </label>
                    <label className="col-span-2 space-y-1">
                      <span className="font-semibold text-slate-700">Thuế VAT (%)</span>
                      <select value={alVat} onChange={(e) => setAlVat(Number(e.target.value))} className={inputCls}>
                        <option value={0}>0%</option>
                        <option value={8}>8%</option>
                        <option value={10}>10%</option>
                      </select>
                    </label>
                  </div>
                  <label className="flex items-center gap-2 pt-1 cursor-pointer">
                    <input type="checkbox" checked={alCommuneReports} onChange={(e) => setAlCommuneReports(e.target.checked)} className="w-4 h-4 accent-[#0d3b2e]" />
                    <span className="font-medium text-slate-700">Gồm niêm yết, báo cáo kết quả, hội nghị &amp; bàn giao cấp xã (M10–M18)</span>
                  </label>
                </div>
              </div>
            )}

            {/* 9. QUAN TRẮC LOÀI NGUY CẤP & ĐDSH (TT 60/2026) */}
            {moduleId === 'biodiversity' && (
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Diện tích khu vực quan trắc (ha)</span>
                  <input type="number" min={0} value={bioArea} onChange={(e) => setBioArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Số xã sơ thám</span>
                  <input type="number" min={1} value={bioCommunes} onChange={(e) => setBioCommunes(Math.max(1, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Số ÔTC / điểm / tuyến (10,5c)</span>
                  <input type="number" min={0} value={bioRoutes} onChange={(e) => setBioRoutes(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Số máy bẫy ảnh / âm sinh học</span>
                  <input type="number" min={0} value={bioTraps} onChange={(e) => setBioTraps(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Số lần kiểm tra định kỳ/máy</span>
                  <input type="number" min={0} value={bioTrapChecks} onChange={(e) => setBioTrapChecks(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Số điểm đánh giá tác động (10c)</span>
                  <input type="number" min={0} value={bioImpactPts} onChange={(e) => setBioImpactPts(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Số điểm bay UAV (0,6c/điểm)</span>
                  <input type="number" min={0} value={bioUavPoints} onChange={(e) => setBioUavPoints(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Chiều dài tuyến bay UAV (km)</span>
                  <input type="number" min={0} value={bioUavKm} onChange={(e) => setBioUavKm(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Di chuyển giữa các khu (km)</span>
                  <input type="number" min={0} value={bioTravelKm} onChange={(e) => setBioTravelKm(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Đơn giá công thực địa (đ)</span>
                  <input type="number" step={10000} min={0} value={bioFieldUnit} onChange={(e) => setBioFieldUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-semibold text-slate-700">Đơn giá công nội nghiệp / chuẩn bị (đ)</span>
                  <input type="number" step={10000} min={0} value={bioOfficeUnit} onChange={(e) => setBioOfficeUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="sm:col-span-2 flex items-center gap-2 p-2.5 rounded-xl bg-[#f7faf9] border border-slate-200/80 cursor-pointer">
                  <input type="checkbox" checked={bioFullPhase} onChange={(e) => setBioFullPhase(e.target.checked)} className="w-4 h-4 accent-[#0d3b2e]" />
                  <span className="font-medium text-slate-700">Trọn gói nhiệm vụ (gồm Chuẩn bị M1–11 + Báo cáo 66c + Hội nghị 22c)</span>
                </label>
              </div>
            )}

            {/* 10. ĐỊNH GIÁ RỪNG TỰ NHIÊN & RỪNG TRỒNG (TT 31/2026) */}
            {moduleId === 'forest_valuation' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100">
                  {[
                    { id: 'natural', label: 'Rừng tự nhiên' },
                    { id: 'planted_ktcb', label: 'Rừng trồng KTCB' },
                    { id: 'planted_mature', label: 'Rừng trồng thành rừng' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setValOrigin(opt.id as typeof valOrigin)}
                      className={`py-2 px-1.5 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                        valOrigin === opt.id ? 'bg-[#0d3b2e] text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Diện tích khu rừng (ha)</span>
                    <input type="number" min={0} step="0.1" value={valArea} onChange={(e) => setValArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Tỷ lệ chiết khấu r (%/năm)</span>
                    <input type="number" step="0.1" min={0} max={20} value={valRatePct} onChange={(e) => setValRatePct(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>

                  {valOrigin === 'natural' && (
                    <>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Trữ lượng gỗ (m³/ha)</span>
                        <input type="number" min={0} value={valTimberVol} onChange={(e) => setValTimberVol(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Giá gỗ ròng tại bãi giao (đ/m³)</span>
                        <input type="number" step={100000} min={0} value={valTimberPrice} onChange={(e) => setValTimberPrice(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Củi (ster/ha)</span>
                        <input type="number" min={0} value={valFirewoodVol} onChange={(e) => setValFirewoodVol(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Giá củi (đ/ster)</span>
                        <input type="number" step={50000} min={0} value={valFirewoodPrice} onChange={(e) => setValFirewoodPrice(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Giá trị LSNG (đ/ha)</span>
                        <input type="number" step={500000} min={0} value={valNtfp} onChange={(e) => setValNtfp(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Giá trị môi trường Gmt (đ/ha)</span>
                        <input type="number" step={1000000} min={0} value={valEnv} onChange={(e) => setValEnv(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Doanh thu TB B (đ/ha/năm)</span>
                        <input type="number" step={500000} min={0} value={valRev} onChange={(e) => setValRev(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Chi phí TB C (đ/ha/năm)</span>
                        <input type="number" step={500000} min={0} value={valCost} onChange={(e) => setValCost(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="sm:col-span-2 space-y-1">
                        <span className="font-semibold text-slate-700">Thời gian quản lý / cho thuê còn lại n (năm)</span>
                        <input type="number" min={1} max={50} value={valYears} onChange={(e) => setValYears(Math.max(1, Number(e.target.value)))} className={inputCls} />
                      </label>
                    </>
                  )}

                  {valOrigin === 'planted_ktcb' && (
                    <>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Tuổi rừng hiện tại a (năm)</span>
                        <input type="number" min={1} max={10} value={valAge} onChange={(e) => setValAge(Math.max(1, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Đầu tư bình quân Cn (đ/ha/năm)</span>
                        <input type="number" step={1000000} min={0} value={valInvestPerYear} onChange={(e) => setValInvestPerYear(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Hệ số loại rừng K (Điều 17)</span>
                        <select value={valSpecialK} onChange={(e) => setValSpecialK(Number(e.target.value))} className={inputCls}>
                          <option value={1.0}>1,0 — Rừng sản xuất</option>
                          <option value={1.5}>1,5 — Rừng đặc dụng, phòng hộ khác</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Mức độ thiệt hại Drt (%)</span>
                        <input type="number" min={0} max={100} value={valDamagePct} onChange={(e) => setValDamagePct(Math.min(100, Math.max(0, Number(e.target.value))))} className={inputCls} />
                      </label>
                    </>
                  )}

                  {valOrigin === 'planted_mature' && (
                    <>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Doanh thu TB Bi (đ/ha/năm)</span>
                        <input type="number" step={1000000} min={0} value={valRev} onChange={(e) => setValRev(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Chi phí TB Ci (đ/ha/năm)</span>
                        <input type="number" step={500000} min={0} value={valCost} onChange={(e) => setValCost(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Chu kỳ kinh doanh còn lại n (năm)</span>
                        <input type="number" min={1} max={30} value={valYears} onChange={(e) => setValYears(Math.max(1, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Hệ số loại rừng K (Điều 17)</span>
                        <select value={valSpecialK} onChange={(e) => setValSpecialK(Number(e.target.value))} className={inputCls}>
                          <option value={1.0}>1,0 — Rừng sản xuất</option>
                          <option value={1.5}>1,5 — Rừng đặc dụng, phòng hộ khác</option>
                        </select>
                      </label>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* 11. MỨC CHI TRẢ CÁC-BON RỪNG (TT 31/2026 ĐIỀU 24–25) */}
            {moduleId === 'carbon_mrv' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
                  <button
                    type="button"
                    onClick={() => setCbMethod('comparison')}
                    className={`py-2 px-2.5 rounded-lg font-bold transition cursor-pointer ${
                      cbMethod === 'comparison' ? 'bg-[#0d3b2e] text-white shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    PP So sánh (Điều 25, PL VI)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCbMethod('cost_based')}
                    className={`py-2 px-2.5 rounded-lg font-bold transition cursor-pointer ${
                      cbMethod === 'cost_based' ? 'bg-[#0d3b2e] text-white shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    PP Chi phí (Điều 24, PL V)
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Tổng tín chỉ dự kiến Qp (tCO₂tđ)</span>
                    <input type="number" step={10000} min={1} value={cbQp} onChange={(e) => setCbQp(Math.max(1, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Đóng góp NDC quốc gia Qn</span>
                    <input type="number" step={10000} min={0} value={cbQn} onChange={(e) => setCbQn(Math.max(0, Number(e.target.value)))} className={inputCls} />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700">Tỷ giá quy đổi (VNĐ / USD)</span>
                    <input type="number" step={100} min={1000} value={cbFx} onChange={(e) => setCbFx(Math.max(1000, Number(e.target.value)))} className={inputCls} />
                  </label>

                  {cbMethod === 'cost_based' ? (
                    <>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Diện tích dự án (ha)</span>
                        <input type="number" min={1} value={cbArea} onChange={(e) => setCbArea(Math.max(1, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Thời gian dự án (năm)</span>
                        <input type="number" min={1} max={30} value={cbYears} onChange={(e) => setCbYears(Math.max(1, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-slate-700">Mức BVR Nhà nước (đ/ha/năm)</span>
                        <input type="number" step={50000} min={0} value={cbBvrRate} onChange={(e) => setCbBvrRate(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="sm:col-span-2 space-y-1">
                        <span className="font-semibold text-slate-700">Chi phí xây dựng, đăng ký &amp; MRV dự án Cxd (VNĐ)</span>
                        <input type="number" step={1000000000} min={0} value={cbCxd} onChange={(e) => setCbCxd(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                      <label className="sm:col-span-2 space-y-1">
                        <span className="font-semibold text-slate-700">Thuế, phí, lệ phí cung ứng T (VNĐ)</span>
                        <input type="number" step={100000000} min={0} value={cbTax} onChange={(e) => setCbTax(Math.max(0, Number(e.target.value)))} className={inputCls} />
                      </label>
                    </>
                  ) : (
                    <div className="sm:col-span-2 space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d6e52]">
                          03 Dự án tham chiếu (Phụ lục VI TT 31/2026)
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setCbRefs([
                                { priceUsd: 10, k1: 1.0, k2: 0.8, k3: 1.0 },
                                { priceUsd: 10, k1: 1.0, k2: 0.8, k3: 0.8 },
                                { priceUsd: 15, k1: 1.0, k2: 1.0, k3: 0.8 }
                              ])
                            }
                            className="px-2 py-0.5 rounded bg-emerald-50 text-[#0d6e52] font-semibold text-[10.5px] hover:bg-emerald-100"
                          >
                            Mẫu Tự nguyện
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setCbRefs([
                                { priceUsd: 22, k1: 1.0, k2: 0.8, k3: 1.0 },
                                { priceUsd: 25, k1: 1.0, k2: 0.8, k3: 0.8 },
                                { priceUsd: 28, k1: 1.0, k2: 1.0, k3: 0.8 }
                              ])
                            }
                            className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 font-semibold text-[10.5px] hover:bg-amber-100"
                          >
                            Mẫu Bù trừ nghĩa vụ
                          </button>
                        </div>
                      </div>
                      {([0, 1, 2] as const).map((idx) => (
                        <div key={idx} className="grid grid-cols-4 gap-1.5 p-2.5 rounded-xl bg-[#f7faf9] border border-slate-200/80">
                          <label className="space-y-0.5">
                            <span className="text-[10.5px] font-semibold text-slate-600">DA{idx + 1} (USD)</span>
                            <input type="number" step="0.5" min={0} value={cbRefs[idx].priceUsd} onChange={(e) => updateCarbonRef(idx, 'priceUsd', Math.max(0, Number(e.target.value)))} className={inputCls} />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[10.5px] font-semibold text-slate-600">K1 (Chất lượng)</span>
                            <input type="number" step="0.1" min={0.5} max={1.5} value={cbRefs[idx].k1} onChange={(e) => updateCarbonRef(idx, 'k1', Number(e.target.value))} className={inputCls} />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[10.5px] font-semibold text-slate-600">K2 (Rủi ro)</span>
                            <input type="number" step="0.1" min={0.5} max={1.5} value={cbRefs[idx].k2} onChange={(e) => updateCarbonRef(idx, 'k2', Number(e.target.value))} className={inputCls} />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[10.5px] font-semibold text-slate-600">K3 (Quy mô)</span>
                            <input type="number" step="0.1" min={0.5} max={1.5} value={cbRefs[idx].k3} onChange={(e) => updateCarbonRef(idx, 'k3', Number(e.target.value))} className={inputCls} />
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 12. KHAI THÁC & VẬN XUẤT GỖ */}
            {moduleId === 'harvest_wood' && (
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Sản lượng gỗ khai thác (m³)</span>
                  <input type="number" min={0} value={hvVol} onChange={(e) => setHvVol(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Diện tích lô khai thác (ha)</span>
                  <input type="number" min={0} step="0.1" value={hvArea} onChange={(e) => setHvArea(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Cấp đường kính D1.3 bình quân</span>
                  <select value={hvDiam} onChange={(e) => setHvDiam(e.target.value as typeof hvDiam)} className={inputCls}>
                    <option value="small">Gỗ nhỏ (&lt; 12 cm — 0,34 công/m³)</option>
                    <option value="medium">Gỗ trung bình (12–20 cm — 0,28 công/m³)</option>
                    <option value="large">Gỗ lớn (&gt; 20 cm — 0,42 công/m³)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Phương thức vận xuất bãi I</span>
                  <select value={hvMethod} onChange={(e) => setHvMethod(e.target.value as typeof hvMethod)} className={inputCls}>
                    <option value="manual">Thủ công / lao gỗ (0,45 công/m³)</option>
                    <option value="winch">Tời cáp / cơ giới nhẹ (0,25 công/m³)</option>
                    <option value="tractor">Máy kéo / xe chuyên dụng (0,14 công/m³)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Cự ly vận xuất (m)</span>
                  <input type="number" step={50} min={0} value={hvDistM} onChange={(e) => setHvDistM(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Đơn giá ca máy (đ/m³)</span>
                  <input type="number" step={10000} min={0} value={hvMachinePerM3} onChange={(e) => setHvMachinePerM3(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Đơn giá ngày công (đ/công)</span>
                  <input type="number" step={10000} min={0} value={hvLaborUnit} onChange={(e) => setHvLaborUnit(Math.max(0, Number(e.target.value)))} className={inputCls} />
                </label>
                <label className="flex items-center gap-2 pt-5 cursor-pointer">
                  <input type="checkbox" checked={hvPeel} onChange={(e) => setHvPeel(e.target.checked)} className="w-4 h-4 accent-[#0d3b2e]" />
                  <span className="font-semibold text-slate-700">Có bóc vỏ gỗ (+0,22 công/m³)</span>
                </label>
              </div>
            )}

            {/* LƯU Ý ÁP DỤNG PHÁP LÝ */}
            <div className="p-3.5 rounded-2xl bg-[#f5faf8] border border-[#cde7dc] text-[11.5px] text-slate-700 space-y-1.5">
              <div className="font-bold text-[#0d3b2e] flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#0d6e52] shrink-0" />
                Ghi chú kỹ thuật &amp; Hiệu lực áp dụng
              </div>
              <ul className="space-y-1 list-disc list-inside leading-relaxed text-[11.5px]">
                {activeResult.caveats.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* CỘT PHẢI: KẾT QUẢ BÓC TÁCH DỰ TOÁN CHUYÊN NGHIỆP */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
            {/* BANNER TỔNG GIÁ TRỊ */}
            <div className="bg-gradient-to-r from-[#0a2e23] via-[#114637] to-[#1a674f] text-white rounded-2xl p-5 flex items-center justify-between gap-4">
              <div className="space-y-1 flex-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>{activeResult.effectiveNote}</span>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-amber-300 tracking-tight tabular-nums">
                  {activeResult.totalLabel}
                </div>
                {activeResult.unitAverageLabel && (
                  <div className="text-xs text-emerald-100 font-medium">{activeResult.unitAverageLabel}</div>
                )}
              </div>
              <Calculator className="w-10 h-10 text-emerald-300/40 shrink-0 hidden sm:block" />
            </div>

            {/* 4 THẺ CHỈ SỐ TỔNG HỢP */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {activeResult.metrics.map((m) => (
                <div key={m.label} className="p-3 rounded-2xl bg-[#f8fbfa] border border-slate-200/80 space-y-0.5">
                  <div className="text-[10.5px] font-semibold text-slate-500 truncate">{m.label}</div>
                  <div className="text-sm font-extrabold text-[#0d3b2e] tabular-nums truncate">{m.value}</div>
                  {m.sub && <div className="text-[10px] text-slate-500 truncate">{m.sub}</div>}
                </div>
              ))}
            </div>

            {/* CÔNG THỨC ĐANG ÁP DỤNG */}
            <div className="px-3.5 py-2.5 rounded-xl bg-amber-50/75 border border-amber-200/80 text-[11.5px] text-amber-950 flex items-start gap-2">
              <Sigma className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong className="font-bold">Công thức áp dụng:</strong> {activeResult.formulaSummary}
              </div>
            </div>

            {/* BẢNG BÓC TÁCH DỰ TOÁN 4 CỘT */}
            <div className="border border-slate-200/90 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto legal-scroll">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#f3f7f5] border-b border-slate-200 text-[#0d3b2e]">
                      <th className="px-3 py-2.5 font-bold w-16">Mã</th>
                      <th className="px-3 py-2.5 font-bold">Hạng mục công việc / Khoản mục chi phí</th>
                      <th className="px-3 py-2.5 font-bold text-right whitespace-nowrap">Định mức / KL</th>
                      <th className="px-3 py-2.5 font-bold text-right whitespace-nowrap">Thành tiền / Giá trị</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeResult.rows.map((r, idx) => {
                      if (r.isSection) {
                        return (
                          <tr key={idx} className="bg-[#eef6f3]">
                            <td colSpan={4} className="px-3.5 py-2 font-extrabold text-[11px] uppercase tracking-wider text-[#0d3b2e]">
                              {r.label}
                            </td>
                          </tr>
                        );
                      }
                      if (r.isTotal) {
                        return (
                          <tr key={idx} className="bg-[#0d3b2e] text-white">
                            <td className="px-3 py-3 font-bold" />
                            <td className="px-3 py-3 font-extrabold text-xs sm:text-[13px]">{r.label}</td>
                            <td className="px-3 py-3 text-right font-semibold text-emerald-200 whitespace-nowrap tabular-nums">
                              {r.quantity ? `${r.quantity} ${r.unit || ''}` : ''}
                            </td>
                            <td className="px-3 py-3 text-right font-extrabold text-amber-300 text-sm whitespace-nowrap tabular-nums">
                              {r.amount}
                            </td>
                          </tr>
                        );
                      }
                      return (
                        <tr
                          key={idx}
                          className={
                            r.isSubtotal
                              ? 'bg-slate-50/90 font-bold text-slate-900'
                              : 'hover:bg-[#f9fcfb] text-slate-700'
                          }
                        >
                          <td className="px-3 py-2.5 font-mono text-[11px] text-[#0d6e52] font-semibold whitespace-nowrap">
                            {r.code || ''}
                          </td>
                          <td className="px-3 py-2.5 leading-snug">
                            <span>{r.label}</span>
                            {r.note && (
                              <span className="ml-1.5 text-[10.5px] text-slate-500 font-normal">({r.note})</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-600">
                            {r.quantity ? `${r.quantity} ${r.unit || ''}` : ''}
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums font-semibold text-slate-900">
                            {r.amount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* KHO TỔNG HỢP VĂN BẢN ĐỊNH MỨC BỘ NN&MT */}
        <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0d6e52]">
                <BookOpen className="w-3.5 h-3.5" />
                Đồng bộ tự động từ kho văn bản Bộ NN&amp;MT (đã loại bỏ văn bản hết hiệu lực)
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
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
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  normGroup === g
                    ? 'bg-[#0d3b2e] text-white'
                    : 'bg-slate-100 hover:bg-[#edf7f3] text-slate-700'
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
                  ? 'bg-emerald-50 text-[#0d5940] border border-emerald-200/90'
                  : doc.effectiveStatus === 'upcoming'
                  ? 'bg-amber-50 text-amber-900 border border-amber-200/90'
                  : 'bg-slate-100 text-slate-600 border border-slate-200/80';
              const badgeLabel =
                doc.effectiveStatus === 'active'
                  ? `Còn HL${doc.effectiveDateRaw ? ` (${doc.effectiveDateRaw})` : ''}`
                  : doc.effectiveStatus === 'upcoming'
                  ? `Sắp HL (${doc.effectiveDateRaw || doc.effectiveDate})`
                  : 'Xem ngày HL trong PDF';
              return (
                <article
                  key={doc.id}
                  className="p-4 rounded-2xl border border-slate-200/90 hover:border-[#24a77e] transition bg-[#fafcfb] space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[#0d3b2e] text-white text-[11px] font-bold">
                        {doc.code}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${badge}`}>
                        {badgeLabel}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-medium">
                        {doc.group}
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug">
                      {doc.title}
                    </h3>
                    {doc.highlights.length > 0 && (
                      <ul className="space-y-1 pt-1 text-[11px] text-slate-600">
                        {doc.highlights.slice(0, 3).map((hl, idx) => (
                          <li key={idx} className="leading-relaxed">
                            <span className="font-bold text-[#0d6e52]">Tr.{hl.page}:</span>{' '}
                            {cleanVietnamesePdfText(hl.text)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                    {doc.fileUrl && (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#0d6e52] hover:underline"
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
                      <span className="text-slate-400 font-normal ml-auto">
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
