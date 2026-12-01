import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Camera,
  Upload,
  Search,
  Leaf,
  Sparkles,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  Loader2,
  X,
  Image as ImageIcon,
  SlidersHorizontal,
  Compass,
  Info,
  AlertTriangle,
  PawPrint,
  Key
} from 'lucide-react';
import {
  NavBotanicalIcon,
  NavFaunaIcon,
  ScanReticleIcon,
  ForestryCompassIcon
} from './ForestryIcons';

export interface ForestTreeSpecies {
  id: string;
  vietnameseName: string;
  scientificName: string;
  family: string;
  group: string;
  morphology: string;
  ecology: string;
  uses: string;
  sourceBook: string;
  page: number;
  visualTraits: string[];
  imageUrl?: string;
}

export interface ForestAnimalSpecies {
  id: string;
  vietnameseName: string;
  scientificName?: string;
  group: string;
  sourceBook: string;
  page: number;
  imageUrl?: string;
}

function getGroupThumbnail(group: string, isAnimal: boolean): string {
  const g = group.toLowerCase();
  if (!isAnimal) {
    if (g.includes('dược liệu') || g.includes('thuốc')) {
      return 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=700&q=80';
    }
    if (g.includes('khộp')) {
      return 'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=700&q=80';
    }
    if (g.includes('nhóm ia') || g.includes('nhóm iia') || g.includes('sách đỏ') || g.includes('quý, hiếm')) {
      return 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=700&q=80';
    }
    return 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=700&q=80';
  }
  if (g.includes('chim') || g.includes('ii.')) {
    return 'https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&w=700&q=80';
  }
  if (g.includes('bò sát') || g.includes('lưỡng cư') || g.includes('iii.')) {
    return 'https://images.unsplash.com/photo-1504450874802-0ba2bcd9b5ae?auto=format&fit=crop&w=700&q=80';
  }
  if (g.includes('cá') || g.includes('iv.')) {
    return 'https://images.unsplash.com/photo-1524704654690-b56c05c78a00?auto=format&fit=crop&w=700&q=80';
  }
  if (g.includes('côn trùng') || g.includes('san hô') || g.includes('thân mềm') || g.includes('giáp xác') || g.includes('v.')) {
    return 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=700&q=80';
  }
  return 'https://images.unsplash.com/photo-1474511320723-9a56873867b5?auto=format&fit=crop&w=700&q=80';
}

interface TreeKBPayload {
  generatedAt: string;
  totalSpecies: number;
  species: ForestTreeSpecies[];
}

interface AnimalKBPayload {
  generatedAt: string;
  sourceBook: string;
  totalSpecies: number;
  species: ForestAnimalSpecies[];
}

interface ImageAnalysis {
  greenRatio: number;
  brownGrayRatio: number;
  warmFlowerRatio: number;
  brightRatio: number;
  summary: string;
  inferredPart: string;
}

interface TopMatch {
  rank: number;
  confidence: number;
  species: ForestTreeSpecies;
  reason: string;
  aiNote?: string;
}

interface AnimalTopMatch {
  rank: number;
  confidence: number;
  animal: ForestAnimalSpecies;
  scientificName?: string;
  reason: string;
  aiNote?: string;
}

const TRAIT_FILTERS = [
  'lá kép',
  'lá đơn',
  'mép răng cưa',
  'vỏ xám',
  'vỏ nâu',
  'nứt dọc / bong mảng',
  'có gai',
  'có nhựa / mủ',
  'hoa trắng',
  'hoa vàng',
  'quả có cánh',
  'quả đậu / giáp',
  'gỗ lớn',
  'cây bụi / dược liệu'
];

const ANIMAL_CLASS_HINTS = [
  'I. THÚ',
  'II. CHIM',
  'III.1 BÒ SÁT',
  'III.2 LƯỠNG CƯ',
  'IV.1 CÁ NƯỚC NGỌT',
  'IV.2 CÁ BIỂN',
  'V.3 CÔN TRÙNG'
];

function normalizeVi(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function analyzeImageOnCanvas(dataUrl: string): Promise<ImageAnalysis> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const size = 96;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          greenRatio: 0.4,
          brownGrayRatio: 0.3,
          warmFlowerRatio: 0.1,
          brightRatio: 0.2,
          summary: 'Ảnh mẫu sinh vật',
          inferredPart: 'Mẫu vật tự nhiên'
        });
        return;
      }
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;
      let green = 0;
      let brownGray = 0;
      let warm = 0;
      let bright = 0;
      let edgeHits = 0;
      const total = size * size;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (g > r + 10 && g > b + 8) green++;
        else if (r > 150 && g > 80 && b < 110) warm++;
        else if (r > 210 && g > 210 && b > 200) bright++;
        else if (Math.abs(r - g) < 35 && Math.abs(g - b) < 35) brownGray++;

        if (i + 4 < data.length) {
          const lum1 = 0.299 * r + 0.587 * g + 0.114 * b;
          const lum2 = 0.299 * data[i + 4] + 0.587 * data[i + 5] + 0.114 * data[i + 6];
          if (Math.abs(lum1 - lum2) > 22) edgeHits++;
        }
      }

      const greenRatio = green / total;
      const brownGrayRatio = brownGray / total;
      const warmFlowerRatio = warm / total;
      const brightRatio = bright / total;
      const edgeDensity = edgeHits / total;

      let inferredPart = 'Lá cây / Cành lá';
      if (brownGrayRatio > 0.45 && greenRatio < 0.25) {
        inferredPart = edgeDensity > 0.22 ? 'Vỏ thân nứt / Vảy / Lông có vân' : 'Thân cây / Vỏ gỗ / Da trơn';
      } else if (warmFlowerRatio > 0.18) {
        inferredPart = 'Hoa / Quả chín / Bộ lông sắc ấm';
      } else if (brightRatio > 0.35 && greenRatio < 0.25) {
        inferredPart = 'Hoa trắng / Tiêu bản nền sáng';
      } else if (greenRatio > 0.35 && edgeDensity > 0.2) {
        inferredPart = 'Lá kép / Gân lá rõ / Tán cây rừng';
      }

      const summary = `Sắc xanh ${Math.round(greenRatio * 100)}% • Tông nâu/xám ${Math.round(
        brownGrayRatio * 100
      )}% • Sắc ấm ${Math.round(warmFlowerRatio * 100)}% • Mật độ vân ${Math.round(edgeDensity * 100)}%`;

      resolve({ greenRatio, brownGrayRatio, warmFlowerRatio, brightRatio, summary, inferredPart });
    };
    img.src = dataUrl;
  });
}

export default function ForestTreeLookup({
  onTriggerToast
}: {
  onTriggerToast?: (msg: string) => void;
}) {
  // Chuyển đổi giữa Thực vật (864 loài) & Động vật (408 loài)
  const [kingdomMode, setKingdomMode] = useState<'plant' | 'animal'>('plant');

  const [plantKb, setPlantKb] = useState<TreeKBPayload | null>(null);
  const [animalKb, setAnimalKb] = useState<AnimalKBPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Tìm kiếm danh mục Thực vật
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('Tất cả');
  const [plantLimit, setPlantLimit] = useState(36);
  const [selectedSpecies, setSelectedSpecies] = useState<ForestTreeSpecies | null>(null);

  // Tìm kiếm danh mục Động vật
  const [animalSearch, setAnimalSearch] = useState('');
  const [animalGroupFilter, setAnimalGroupFilter] = useState('Tất cả');
  const [animalLimit, setAnimalLimit] = useState(48);
  const [selectedAnimal, setSelectedAnimal] = useState<ForestAnimalSpecies | null>(null);
  const [liveSpeciesPhoto, setLiveSpeciesPhoto] = useState<string | null>(null);
  const [liveProfile, setLiveProfile] = useState<{
    loading: boolean;
    wikiExtract?: string;
    wikiUrl?: string;
    taxonomy?: string;
    observationsCount?: number;
  }>({ loading: false });

  // Tự động tra cứu ảnh thực tế + hồ sơ khoa học (iNaturalist + Wikipedia) khi mở chi tiết loài
  useEffect(() => {
    const active = selectedSpecies || selectedAnimal;
    if (!active) {
      setLiveSpeciesPhoto(null);
      setLiveProfile({ loading: false });
      return;
    }

    const existingUrl = active.imageUrl || '';
    setLiveSpeciesPhoto(existingUrl || null);

    const sciQuery = (active.scientificName || '').replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).join(' ');
    const vnQuery = active.vietnameseName.replace(/\(.*?\)/g, '').split('/')[0].trim();
    const isPlant = Boolean(selectedSpecies);

    let cancelled = false;
    setLiveProfile({ loading: true });

    const inatPromise = sciQuery && sciQuery.includes(' ')
      ? fetch(`https://api.inaturalist.org/v1/taxa?q=${encodeURIComponent(sciQuery)}&per_page=3`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null);

    const wikiViSlug = vnQuery ? `${vnQuery.charAt(0).toUpperCase()}${vnQuery.slice(1).toLowerCase()}` : '';
    const wikiViPromise = wikiViSlug
      ? fetch(`https://vi.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiViSlug.replace(/\s+/g, '_'))}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null);

    const wikiEnPromise = sciQuery
      ? fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(sciQuery.replace(/\s+/g, '_'))}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null);

    Promise.all([inatPromise, wikiViPromise, wikiEnPromise]).then(([inat, wikiVi, wikiEn]) => {
      if (cancelled) return;
      const results: { name?: string; iconic_taxon_name?: string; default_photo?: { medium_url?: string }; ancestors?: { rank?: string; name?: string }[]; observations_count?: number }[] =
        Array.isArray(inat?.results) ? inat.results : [];
      const taxon = results.find((r) => {
        const nameMatch = (r.name || '').toLowerCase() === sciQuery.toLowerCase();
        if (!nameMatch) return false;
        if (isPlant) return r.iconic_taxon_name === 'Plantae';
        return r.iconic_taxon_name !== 'Plantae' && r.iconic_taxon_name !== 'Fungi';
      });
      const wikiViExtract = (wikiVi?.extract || '').toLowerCase();
      const wikiViIsBio =
        wikiVi?.type !== 'disambiguation' &&
        (wikiViExtract.includes('loài') || wikiViExtract.includes('chi ') || wikiViExtract.includes('họ '));

      if (!existingUrl) {
        const photoUrl =
          taxon?.default_photo?.medium_url ||
          (wikiViIsBio ? wikiVi?.thumbnail?.source : null) ||
          (wikiEn?.type !== 'disambiguation' ? wikiEn?.thumbnail?.source : null) ||
          null;
        if (photoUrl && !String(photoUrl).toLowerCase().endsWith('.svg')) {
          setLiveSpeciesPhoto(photoUrl);
        }
      }
      const ancestors: string[] = Array.isArray(taxon?.ancestors)
        ? taxon.ancestors
            .filter((a) => ['kingdom', 'phylum', 'class', 'order', 'family'].includes(a.rank || ''))
            .map((a) => a.name || '')
            .filter(Boolean)
        : [];
      const wikiBest = wikiViIsBio && wikiVi?.extract ? wikiVi : wikiEn?.extract && wikiEn?.type !== 'disambiguation' ? wikiEn : null;
      setLiveProfile({
        loading: false,
        wikiExtract: wikiBest?.extract,
        wikiUrl: wikiBest?.content_urls?.desktop?.page,
        taxonomy: ancestors.length > 0 ? ancestors.join(' › ') : undefined,
        observationsCount: typeof taxon?.observations_count === 'number' ? taxon.observations_count : undefined
      });
    });

    return () => {
      cancelled = true;
    };
  }, [selectedSpecies, selectedAnimal]);

  // Nhận diện nhiều ảnh (tối đa 6 ảnh: lá, vỏ, hoa, quả, toàn cây...)
  interface UploadedSample {
    id: string;
    name: string;
    dataUrl: string;
    analysis: ImageAnalysis;
  }
  const [uploadedSamples, setUploadedSamples] = useState<UploadedSample[]>([]);
  const [selectedTraits, setSelectedTraits] = useState<string[]>([]);
  const [selectedAnimalClass, setSelectedAnimalClass] = useState('');
  const [extraHint, setExtraHint] = useState('');
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [top3Matches, setTop3Matches] = useState<TopMatch[]>([]);
  const [top3Animals, setTop3Animals] = useState<AnimalTopMatch[]>([]);
  const [identifyError, setIdentifyError] = useState<string | null>(null);
  const [identificationMode, setIdentificationMode] = useState<'local' | 'gemini'>('local');
  const [geminiKey, setGeminiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('bvr_gemini_api_key') || '';
    } catch {
      return '';
    }
  });
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [tempKey, setTempKey] = useState(geminiKey);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    const treesUrl = new URL('forest-trees-kb.json', document.baseURI).toString();
    const animalsUrl = new URL('forest-animals-kb.json', document.baseURI).toString();
    Promise.all([
      fetch(treesUrl).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
      fetch(animalsUrl).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
    ])
      .then(([pData, aData]: [TreeKBPayload, AnimalKBPayload]) => {
        if (cancelled) return;
        setPlantKb(pData);
        setAnimalKb(aData);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(`Không thể nạp dữ liệu sinh vật rừng (${err.message}).`);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const plantGroups = useMemo(() => {
    if (!plantKb) return ['Tất cả'];
    return ['Tất cả', ...Array.from(new Set(plantKb.species.map((s) => s.group)))];
  }, [plantKb]);

  const filteredPlants = useMemo(() => {
    if (!plantKb) return [];
    const q = normalizeVi(searchQuery);
    return plantKb.species.filter((sp) => {
      if (groupFilter !== 'Tất cả' && sp.group !== groupFilter) return false;
      if (!q) return true;
      return (
        normalizeVi(sp.vietnameseName).includes(q) ||
        normalizeVi(sp.scientificName).includes(q) ||
        normalizeVi(sp.family).includes(q) ||
        normalizeVi(sp.morphology).includes(q)
      );
    });
  }, [plantKb, searchQuery, groupFilter]);

  const animalGroups = useMemo(() => {
    if (!animalKb) return ['Tất cả'];
    return ['Tất cả', ...Array.from(new Set(animalKb.species.map((a) => a.group)))];
  }, [animalKb]);

  const filteredAnimals = useMemo(() => {
    if (!animalKb) return [];
    const q = normalizeVi(animalSearch);
    return animalKb.species.filter((an) => {
      if (animalGroupFilter !== 'Tất cả' && an.group !== animalGroupFilter) return false;
      if (!q) return true;
      return (
        normalizeVi(an.vietnameseName).includes(q) ||
        normalizeVi(an.group).includes(q)
      );
    });
  }, [animalKb, animalSearch, animalGroupFilter]);

  const toggleTrait = (trait: string) => {
    setSelectedTraits((prev) =>
      prev.includes(trait) ? prev.filter((t) => t !== trait) : [...prev, trait]
    );
  };

  const scorePlantsLocallyTop3 = (
    speciesList: ForestTreeSpecies[],
    analysis: ImageAnalysis,
    fileName: string,
    traits: string[],
    hint: string
  ): { matches: TopMatch[]; error: string | null } => {
    const plantSignal = analysis.greenRatio + analysis.brownGrayRatio + analysis.warmFlowerRatio;
    const cleanFileHint = normalizeVi(
      fileName.replace(/\.(jpg|jpeg|png|webp)$/i, '').replace(/[_-]+/g, ' ')
    );
    const meaningfulFileTokens = cleanFileHint
      .split(' ')
      .filter((w) => w.length >= 2 && !/^(img|dsc|zalo|screenshot|image|photo|pic|cam|\d+)$/.test(w));
    const hintTokens = Array.from(
      new Set([
        ...meaningfulFileTokens,
        ...normalizeVi(hint)
          .split(' ')
          .filter((w) => w.length >= 2)
      ])
    );

    if (plantSignal < 0.12 && hintTokens.length === 0 && traits.length === 0) {
      return {
        matches: [],
        error:
          'Không xác định được loài thực vật: Ảnh tải lên không mang đặc trưng thực vật rõ ràng. Vui lòng chụp rõ lá, vỏ thân, hoa hoặc quả.'
      };
    }

    const scored = speciesList.map((sp) => {
      let score = 0;
      const reasons: string[] = [];
      const normName = normalizeVi(sp.vietnameseName);
      const normSci = normalizeVi(sp.scientificName);
      const normMorph = normalizeVi(sp.morphology);

      for (const t of hintTokens) {
        if (normName.includes(t)) {
          score += 28;
          reasons.push(`Khớp tên loài "${t}"`);
        } else if (normSci.includes(t)) {
          score += 26;
          reasons.push(`Khớp tên khoa học "${t}"`);
        } else if (normMorph.includes(t)) {
          score += 10;
          reasons.push(`Khớp mô tả "${t}"`);
        }
      }

      for (const tr of traits) {
        if (sp.visualTraits.includes(tr) || normMorph.includes(normalizeVi(tr))) {
          score += 20;
          reasons.push(`Đúng đặc điểm: ${tr}`);
        }
      }

      if (analysis.inferredPart.includes('Thân cây') && (sp.visualTraits.includes('vỏ xám') || sp.visualTraits.includes('vỏ nâu') || sp.visualTraits.includes('nứt dọc / bong mảng'))) {
        score += 8;
        reasons.push('Phù hợp đặc điểm vỏ/thân cây trên ảnh');
      }
      if (analysis.greenRatio > 0.35 && (sp.visualTraits.includes('lá đơn') || sp.visualTraits.includes('lá kép'))) {
        score += 6;
      }
      if (analysis.warmFlowerRatio > 0.18 && (sp.visualTraits.includes('hoa vàng') || sp.visualTraits.includes('hoa đỏ / hồng / tím'))) {
        score += 8;
        reasons.push('Phù hợp sắc hoa/quả ấm');
      }

      return { sp, score, reasons };
    });

    scored.sort((a, b) => b.score - a.score);
    const best = scored[0];

    if (!best || best.score < 24) {
      // Fallback đối chiếu theo sắc tố ảnh thực địa (ưu tiên loài có ảnh thật để người dùng so sánh trực quan)
      const visualPool = speciesList
        .map((sp) => {
          let vScore = sp.imageUrl ? 5 : 0;
          const vReasons: string[] = [`Phân tích ảnh: ${analysis.inferredPart}`];
          if (analysis.greenRatio > 0.35 && (sp.visualTraits.includes('lá đơn') || sp.visualTraits.includes('lá kép'))) {
            vScore += 6;
            vReasons.push('Phù hợp tán lá xanh');
          }
          if (analysis.brownGrayRatio > 0.4 && (sp.visualTraits.includes('vỏ xám') || sp.visualTraits.includes('vỏ nâu'))) {
            vScore += 6;
            vReasons.push('Phù hợp vỏ thân/gỗ');
          }
          if (analysis.warmFlowerRatio > 0.15 && (sp.visualTraits.includes('hoa vàng') || sp.visualTraits.includes('hoa đỏ / hồng / tím'))) {
            vScore += 7;
            vReasons.push('Phù hợp sắc hoa/quả ấm');
          }
          return { sp, score: vScore, reasons: vReasons };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

      return {
        matches: visualPool.map((item, idx) => ({
          rank: idx + 1,
          confidence: 52 - idx * 6,
          species: item.sp,
          reason: `${item.reasons.join(' • ')} (Chọn thêm đặc điểm lá/vỏ/hoa hoặc bật Gemini Vision để nhận diện chính xác từng loài)`
        })),
        error: null
      };
    }

    const validTop = scored.filter((item) => item.score >= 24).slice(0, 3);
    const matches = validTop.map((item, idx) => ({
      rank: idx + 1,
      confidence: Math.min(95, Math.max(45, Math.round((item.score / Math.max(best.score, 45)) * 90 - idx * 5))),
      species: item.sp,
      reason: Array.from(new Set(item.reasons)).slice(0, 3).join(' • ')
    }));

    return { matches, error: null };
  };

  const scoreAnimalsLocallyTop3 = (
    animalList: ForestAnimalSpecies[],
    fileName: string,
    animalClass: string,
    hint: string
  ): { matches: AnimalTopMatch[]; error: string | null } => {
    const cleanFileHint = normalizeVi(
      fileName.replace(/\.(jpg|jpeg|png|webp)$/i, '').replace(/[_-]+/g, ' ')
    );
    const meaningfulFileTokens = cleanFileHint
      .split(' ')
      .filter((w) => w.length >= 2 && !/^(img|dsc|zalo|screenshot|image|photo|pic|cam|\d+)$/.test(w));
    const hintTokens = Array.from(
      new Set([
        ...meaningfulFileTokens,
        ...normalizeVi(hint)
          .split(' ')
          .filter((w) => w.length >= 2)
      ])
    );

    const scored = animalList.map((an) => {
      let score = an.imageUrl ? 2 : 0;
      const reasons: string[] = [];
      const normName = normalizeVi(an.vietnameseName);
      const normSci = normalizeVi(an.scientificName || '');

      if (animalClass && an.group === animalClass) {
        score += 18;
        reasons.push(`Thuộc nhóm ${an.group}`);
      }
      for (const t of hintTokens) {
        if (normName.includes(t)) {
          score += 28;
          reasons.push(`Khớp tên loài "${t}"`);
        } else if (normSci.includes(t)) {
          score += 24;
          reasons.push(`Khớp tên khoa học "${t}"`);
        }
      }
      return { an, score, reasons };
    });

    scored.sort((a, b) => b.score - a.score);
    const best = scored[0];
    if (!best || best.score < 16) {
      const fallbackTop = scored.slice(0, 3);
      return {
        matches: fallbackTop.map((item, idx) => ({
          rank: idx + 1,
          confidence: 50 - idx * 6,
          animal: item.an,
          scientificName: item.an.scientificName,
          reason: 'Gợi ý đối chiếu trực quan trong kho 610 loài (Chọn Lớp động vật, nhập gợi ý hoặc bật Gemini Vision để nhận diện chính xác)'
        })),
        error: null
      };
    }

    const matches = scored
      .filter((i) => i.score >= 16)
      .slice(0, 3)
      .map((item, idx) => ({
        rank: idx + 1,
        confidence: Math.min(95, Math.max(45, Math.round((item.score / Math.max(best.score, 40)) * 90 - idx * 5))),
        animal: item.an,
        reason: item.reasons.join(' • ')
      }));

    return { matches, error: null };
  };

  const runIdentification = async (
    samples: { id: string; name: string; dataUrl: string; analysis: ImageAnalysis }[],
    traits: string[],
    animalClass: string,
    hint: string
  ) => {
    if (samples.length === 0) return;
    setIsIdentifying(true);
    setIdentifyError(null);
    setTop3Matches([]);
    setTop3Animals([]);

    const combinedFileName = samples.map((s) => s.name).join(' ');
    const combinedAnalysis: ImageAnalysis = {
      greenRatio: Math.max(...samples.map((s) => s.analysis.greenRatio)),
      brownGrayRatio: Math.max(...samples.map((s) => s.analysis.brownGrayRatio)),
      warmFlowerRatio: Math.max(...samples.map((s) => s.analysis.warmFlowerRatio)),
      brightRatio: Math.max(...samples.map((s) => s.analysis.brightRatio)),
      inferredPart: Array.from(new Set(samples.map((s) => s.analysis.inferredPart))).join(' + '),
      summary: `Tổng hợp ${samples.length} ảnh mẫu`
    };

    let apiKey = '';
    try {
      apiKey = localStorage.getItem('bvr_gemini_api_key') || '';
    } catch {
      apiKey = '';
    }

    if (apiKey.trim()) {
      try {
        const imageParts = samples.map((s) => {
          const base64 = s.dataUrl.split(',')[1];
          const mimeMatch = s.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
          const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
          return { inlineData: { mimeType, data: base64 } };
        });

        const prompt =
          kingdomMode === 'plant'
            ? `Bạn là chuyên gia Thực vật học Lâm nghiệp Việt Nam. Hãy quan sát đồng thời TẤT CẢ ${samples.length} ảnh tải lên (có thể gồm lá, vỏ thân, hoa, quả, tán cây của cùng một loài; gợi ý: "${hint}", đặc điểm chọn: "${traits.join(', ')}").
1. Xác định các ảnh có phải thực vật/cây rừng hay không. Nếu KHÔNG phải thực vật hoặc quá mờ, trả về "isValid": false.
2. Tổng hợp đặc điểm từ tất cả các ảnh để nhận định tối đa 3 loài thực vật gần chính xác nhất (độ tin cậy >= 55%).
Trả về JSON thuần:
{"isValid": true, "errorReason": "", "candidates": [{"vietnameseName": "...", "scientificName": "...", "family": "...", "confidence": 88, "visualReason": "..."}]}`
            : `Bạn là chuyên gia Động vật học Rừng & Bảo tồn Việt Nam. Hãy quan sát đồng thời TẤT CẢ ${samples.length} ảnh tải lên (nhiều góc độ của cùng một loài; gợi ý: "${hint}", lớp chọn: "${animalClass}").
1. Xác định ảnh có phải động vật hoang dã / thú / chim / bò sát / lưỡng cư / cá / côn trùng hay không. Nếu KHÔNG phải động vật hoặc quá mờ, trả về "isValid": false.
2. Tổng hợp đặc điểm từ tất cả các ảnh để nhận định tối đa 3 loài động vật gần chính xác nhất (độ tin cậy >= 55%).
Trả về JSON thuần:
{"isValid": true, "errorReason": "", "candidates": [{"vietnameseName": "...", "scientificName": "...", "group": "...", "confidence": 88, "visualReason": "..."}]}`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            apiKey.trim()
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }, ...imageParts] }],
              generationConfig: { temperature: 0.1 }
            })
          }
        );

        if (res.ok) {
          const data = await res.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (parsed.isValid === false || !Array.isArray(parsed.candidates) || parsed.candidates.length === 0) {
              setIdentifyError(
                parsed.errorReason ||
                  'Không xác định được loài: Ảnh tải lên không khớp đối tượng sinh vật hoặc chưa đủ rõ đặc điểm.'
              );
              setIdentificationMode('gemini');
              setIsIdentifying(false);
              return;
            }

            const validCands = parsed.candidates.filter((c: { confidence?: number }) => (c.confidence ?? 0) >= 55);
            if (validCands.length === 0) {
              setIdentifyError('Không xác định được loài: Độ tin cậy nhận diện quá thấp (< 55%). Vui lòng chụp rõ hơn đặc điểm loài.');
              setIdentificationMode('gemini');
              setIsIdentifying(false);
              return;
            }

            if (kingdomMode === 'plant' && plantKb) {
              const matched: TopMatch[] = validCands.slice(0, 3).map((cand: {
                vietnameseName?: string;
                scientificName?: string;
                family?: string;
                confidence?: number;
                visualReason?: string;
              }, idx: number) => {
                const nVn = normalizeVi(cand.vietnameseName || '');
                const nSci = normalizeVi(cand.scientificName || '');
                const sciWords = nSci.split(' ').filter(Boolean);
                const found = plantKb.species.find((s) => {
                  const sSci = normalizeVi(s.scientificName);
                  const sVn = normalizeVi(s.vietnameseName);
                  if (sciWords.length >= 2 && sSci.includes(`${sciWords[0]} ${sciWords[1]}`)) return true;
                  if (nVn && sVn === nVn) return true;
                  return false;
                });

                const speciesObj: ForestTreeSpecies = found || {
                  id: `ai-p-${idx + 1}`,
                  vietnameseName: cand.vietnameseName || 'Chưa rõ tên Việt Nam',
                  scientificName: cand.scientificName || '',
                  family: cand.family || '',
                  group: 'Nhận định AI Thị giác',
                  morphology: cand.visualReason || 'Nhận định trực tiếp từ hình ảnh.',
                  ecology: '',
                  uses: '',
                  sourceBook: 'Phân tích AI Thị giác',
                  page: 0,
                  visualTraits: []
                };

                return {
                  rank: idx + 1,
                  confidence: cand.confidence || 85 - idx * 8,
                  species: speciesObj,
                  reason: `AI Thị giác nhận định: ${speciesObj.vietnameseName}${speciesObj.scientificName ? ` (${speciesObj.scientificName})` : ''}`,
                  aiNote: cand.visualReason
                };
              });
              setTop3Matches(matched);
            } else if (kingdomMode === 'animal' && animalKb) {
              const matched: AnimalTopMatch[] = validCands.slice(0, 3).map((cand: {
                vietnameseName?: string;
                scientificName?: string;
                group?: string;
                confidence?: number;
                visualReason?: string;
              }, idx: number) => {
                const nVn = normalizeVi(cand.vietnameseName || '');
                const nSci = normalizeVi(cand.scientificName || '');
                const sciWords = nSci.split(' ').filter(Boolean);
                const found = animalKb.species.find((a) => {
                  const aSci = normalizeVi(a.scientificName || '');
                  const aVn = normalizeVi(a.vietnameseName);
                  if (sciWords.length >= 2 && aSci.includes(`${sciWords[0]} ${sciWords[1]}`)) return true;
                  if (nVn && (aVn === nVn || aVn.includes(nVn))) return true;
                  return false;
                });
                const animalObj: ForestAnimalSpecies = found || {
                  id: `ai-a-${idx + 1}`,
                  vietnameseName: cand.vietnameseName || 'Chưa rõ tên Việt Nam',
                  group: cand.group || 'Động vật rừng',
                  sourceBook: found ? 'Sách Đỏ Việt Nam - Phần I. Động Vật (vietlib.vn)' : 'Phân tích AI Thị giác',
                  page: 0
                };
                return {
                  rank: idx + 1,
                  confidence: cand.confidence || 85 - idx * 8,
                  animal: animalObj,
                  scientificName: cand.scientificName,
                  reason: `AI Thị giác nhận định: ${animalObj.vietnameseName}${cand.scientificName ? ` (${cand.scientificName})` : ''}`,
                  aiNote: cand.visualReason
                };
              });
              setTop3Animals(matched);
            }

            setIdentificationMode('gemini');
            setIsIdentifying(false);
            return;
          }
        }
      } catch {
        // Fallback local
      }
    }

    if (kingdomMode === 'plant' && plantKb) {
      const { matches, error } = scorePlantsLocallyTop3(
        plantKb.species,
        combinedAnalysis,
        combinedFileName,
        traits,
        hint
      );
      setTop3Matches(matches);
      setIdentifyError(error);
    } else if (kingdomMode === 'animal' && animalKb) {
      const { matches, error } = scoreAnimalsLocallyTop3(
        animalKb.species,
        combinedFileName,
        animalClass,
        hint
      );
      setTop3Animals(matches);
      setIdentifyError(error);
    }
    setIdentificationMode('local');
    setIsIdentifying(false);
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(String(e.target?.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleImagesUpload = async (fileList: FileList | File[]) => {
    const validFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      onTriggerToast?.('Vui lòng chọn tệp hình ảnh (.jpg, .png, .webp).');
      return;
    }

    const remainingSlots = Math.max(0, 6 - uploadedSamples.length);
    if (remainingSlots === 0) {
      onTriggerToast?.('Đã đạt tối đa 6 ảnh mẫu. Hãy xóa bớt ảnh cũ nếu muốn thêm.');
      return;
    }

    const toAdd = validFiles.slice(0, remainingSlots);
    const newSamples = await Promise.all(
      toAdd.map(async (file) => {
        const dataUrl = await readFileAsDataUrl(file);
        const analysis = await analyzeImageOnCanvas(dataUrl);
        return {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          dataUrl,
          analysis
        };
      })
    );

    const nextSamples = [...uploadedSamples, ...newSamples];
    setUploadedSamples(nextSamples);
    await runIdentification(nextSamples, selectedTraits, selectedAnimalClass, extraHint);
  };

  const removeSample = async (id: string) => {
    const nextSamples = uploadedSamples.filter((s) => s.id !== id);
    setUploadedSamples(nextSamples);
    if (nextSamples.length === 0) {
      setTop3Matches([]);
      setTop3Animals([]);
      setIdentifyError(null);
    } else {
      await runIdentification(nextSamples, selectedTraits, selectedAnimalClass, extraHint);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <Loader2 className="w-10 h-10 text-[#24a77e] animate-spin mx-auto mb-3" />
        <h3 className="font-bold text-slate-900">Đang nạp cơ sở dữ liệu Thực vật &amp; Động vật rừng...</h3>
      </div>
    );
  }

  if (loadError || !plantKb || !animalKb) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-900 text-sm">
          {loadError}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* HEADER CHUYÊN NGHIỆP + CHỌN PHÂN HỆ THỰC VẬT / ĐỘNG VẬT */}
      <div className="bg-gradient-to-r from-[#16654c] via-[#1b7a5c] to-[#24a77e] text-white rounded-3xl p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider bg-white/15 text-amber-200 px-3 py-1 rounded-full">
              {kingdomMode === 'plant' ? <NavBotanicalIcon className="w-4 h-4" /> : <NavFaunaIcon className="w-4 h-4" />}
              Đa dạng Sinh học Lâm nghiệp • Sách Đỏ Việt Nam
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Tra Cứu Thực Vật &amp; Động Vật Rừng
            </h1>
          </div>

          {/* 2 NÚT CHUYỂN PHÂN HỆ RÕ RÀNG */}
          <div className="bg-black/20 p-1.5 rounded-2xl flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                setKingdomMode('plant');
                setIdentifyError(null);
                setTop3Animals([]);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
                kingdomMode === 'plant'
                  ? 'bg-white text-[#16654c] shadow'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <NavBotanicalIcon className="w-4 h-4" />
              Thực vật
            </button>
            <button
              onClick={() => {
                setKingdomMode('animal');
                setIdentifyError(null);
                setTop3Matches([]);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
                kingdomMode === 'animal'
                  ? 'bg-white text-[#16654c] shadow'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <NavFaunaIcon className="w-4 h-4" />
              Động vật
            </button>
          </div>
        </div>
      </div>

      {/* KHỐI NHẬN DIỆN HÌNH ẢNH (THỰC VẬT HOẶC ĐỘNG VẬT) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 text-[#16654c] flex items-center justify-center">
              <ScanReticleIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-base">
                {kingdomMode === 'plant'
                  ? 'Nhận diện Thực vật rừng qua Hình ảnh (Top 3 gần nhất)'
                  : 'Nhận diện Động vật rừng qua Hình ảnh (Top 3 gần nhất)'}
              </h2>
              <p className="text-xs text-slate-500">
                Kiểm định chặt chẽ: nếu ảnh không rõ hoặc không đủ căn cứ sẽ báo lỗi Không xác định được loài
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTempKey(geminiKey);
                setShowKeyModal(true);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                geminiKey
                  ? 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300'
                  : 'bg-[#24a77e] text-white border-[#24a77e] hover:bg-[#16654c]'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              {geminiKey ? 'AI Thị giác (Gemini): Đang bật' : 'Bật AI Thị giác (Gemini Vision)'}
            </button>
            <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 text-[#16654c] border border-emerald-200">
              {identificationMode === 'gemini' ? 'Gemini Vision AI + Sách Đỏ' : 'Tra cứu Cục bộ'}
            </span>
          </div>
        </div>

        <div className="p-6 grid lg:grid-cols-12 gap-6">
          {/* Cột Upload + Đặc điểm bổ sung */}
          <div className="lg:col-span-5 space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  handleImagesUpload(e.target.files);
                  e.target.value = '';
                }
              }}
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  handleImagesUpload(e.dataTransfer.files);
                }
              }}
              className="border-2 border-dashed border-emerald-300 hover:border-[#24a77e] bg-emerald-50/30 hover:bg-emerald-50 rounded-2xl p-4 text-center cursor-pointer transition"
            >
              {uploadedSamples.length > 0 ? (
                <div className="space-y-3" onClick={(e) => e.stopPropagation()}>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {uploadedSamples.map((sample, idx) => (
                      <div
                        key={sample.id}
                        className="relative group rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm"
                      >
                        <img
                          src={sample.dataUrl}
                          alt={sample.name}
                          className="w-full h-24 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeSample(sample.id)}
                          className="absolute top-1 right-1 bg-slate-900/75 hover:bg-rose-600 text-white p-1 rounded-full"
                          title="Xóa ảnh này"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div className="px-1.5 py-1 text-[10px] font-semibold text-slate-700 truncate bg-slate-50">
                          Ảnh {idx + 1}: {sample.analysis.inferredPart}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <span className="text-slate-600 font-medium">
                      Đã tải <strong>{uploadedSamples.length}/6</strong> ảnh mẫu
                    </span>
                    <div className="flex items-center gap-2">
                      {uploadedSamples.length < 6 && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1 rounded-lg bg-[#24a77e] hover:bg-[#16654c] text-white font-semibold"
                        >
                          + Thêm ảnh
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setUploadedSamples([]);
                          setTop3Matches([]);
                          setTop3Animals([]);
                          setIdentifyError(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold"
                      >
                        Xóa hết
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-6 space-y-2">
                  <Upload className="w-10 h-10 text-[#24a77e] mx-auto" />
                  <div className="font-bold text-sm text-slate-800">
                    Tải 1 hoặc nhiều ảnh {kingdomMode === 'plant' ? 'cây rừng (lá, vỏ, hoa, quả)' : 'động vật rừng'}
                  </div>
                  <p className="text-xs text-slate-500">
                    Chọn tối đa 6 ảnh cùng lúc (JPG, PNG, WEBP) để tăng độ chính xác nhận diện
                  </p>
                </div>
              )}
            </div>

            {uploadedSamples.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#24a77e]" />
                  Tổng hợp {uploadedSamples.length} ảnh:{' '}
                  {Array.from(new Set(uploadedSamples.map((s) => s.analysis.inferredPart))).join(' • ')}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#24a77e]" />
                {kingdomMode === 'plant'
                  ? 'Chọn đặc điểm hình thái quan sát được:'
                  : 'Chọn Lớp động vật quan sát được:'}
              </div>

              {kingdomMode === 'plant' ? (
                <div className="flex flex-wrap gap-1.5">
                  {TRAIT_FILTERS.map((tr) => {
                    const active = selectedTraits.includes(tr);
                    return (
                      <button
                        key={tr}
                        type="button"
                        onClick={() => toggleTrait(tr)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                          active
                            ? 'bg-[#24a77e] text-white border-[#24a77e]'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-[#24a77e]'
                        }`}
                      >
                        {tr}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {ANIMAL_CLASS_HINTS.map((cls) => {
                    const active = selectedAnimalClass === cls;
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setSelectedAnimalClass(active ? '' : cls)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                          active
                            ? 'bg-[#24a77e] text-white border-[#24a77e]'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-[#24a77e]'
                        }`}
                      >
                        {cls}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={extraHint}
                  onChange={(e) => setExtraHint(e.target.value)}
                  placeholder={
                    kingdomMode === 'plant'
                      ? 'Gợi ý (VD: nhựa thơm, vỏ bong mảng, rừng khộp...)'
                      : 'Gợi ý tên hoặc đặc điểm (VD: tê tê, sao la, hồng hoàng...)'
                  }
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
                />
                {uploadedSamples.length > 0 && (
                  <button
                    type="button"
                    disabled={isIdentifying}
                    onClick={() =>
                      runIdentification(
                        uploadedSamples,
                        selectedTraits,
                        selectedAnimalClass,
                        extraHint
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-[#24a77e] hover:bg-[#16654c] text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                  >
                    <ScanReticleIcon className="w-3.5 h-3.5" />
                    Đối chiếu lại
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Cột Kết quả Top 3 hoặc Lỗi Không xác định */}
          <div className="lg:col-span-7 flex flex-col">
            <h3 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-2">
              <ForestryCompassIcon className="w-4 h-4 text-[#24a77e]" />
              Kết quả nhận định (tối đa 3 loài gần chính xác nhất)
            </h3>

            {isIdentifying ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 bg-slate-50 rounded-2xl border border-slate-200">
                <Loader2 className="w-8 h-8 text-[#24a77e] animate-spin mb-2" />
                <p className="text-xs font-medium text-slate-600">
                  Đang phân tích và đối chiếu dữ liệu sinh vật rừng...
                </p>
              </div>
            ) : identifyError ? (
              <div className="flex-1 flex flex-col items-center justify-center py-10 px-6 bg-rose-50 rounded-2xl border border-rose-200 text-center space-y-2.5">
                <AlertTriangle className="w-9 h-9 text-rose-600" />
                <p className="text-sm font-extrabold text-rose-900">Lỗi: Không xác định được loài</p>
                <p className="text-xs text-rose-800 max-w-md leading-relaxed">{identifyError}</p>
              </div>
            ) : kingdomMode === 'plant' && top3Matches.length > 0 ? (
              <div className="space-y-3">
                {top3Matches.map((m) => (
                  <div
                    key={m.species.id}
                    className={`p-4 rounded-2xl border transition ${
                      m.rank === 1 ? 'bg-emerald-50/70 border-emerald-300 shadow-sm' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                            m.rank === 1 ? 'bg-[#24a77e] text-white' : 'bg-slate-200 text-slate-800'
                          }`}
                        >
                          #{m.rank}
                        </span>
                        <img
                          src={m.species.imageUrl || getGroupThumbnail(m.species.group, false)}
                          alt={m.species.vietnameseName}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = getGroupThumbnail(m.species.group, false);
                          }}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                        />
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm sm:text-base">{m.species.vietnameseName}</h4>
                          <div className="text-xs italic text-[#16654c] font-medium">
                            {m.species.scientificName || 'Chưa cập nhật tên khoa học'}
                            {m.species.family ? ` • Họ: ${m.species.family}` : ''}
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        Độ tin cậy: {m.confidence}%
                      </span>
                    </div>
                    <p className="text-xs text-emerald-900 font-medium mt-2 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#24a77e] shrink-0 mt-0.5" />
                      <span>{m.reason}</span>
                    </p>
                    {m.aiNote && <p className="text-xs text-slate-600 mt-1 italic">{m.aiNote}</p>}
                    <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">{m.species.morphology}</p>
                    <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-500 flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-[#24a77e]" />
                        {m.species.sourceBook} {m.species.page > 0 ? `(Trang ${m.species.page})` : ''}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                            m.species.scientificName || m.species.vietnameseName
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold"
                        >
                          Google Ảnh <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          onClick={() => setSelectedSpecies(m.species)}
                          className="px-2.5 py-1 rounded-lg bg-[#24a77e] hover:bg-[#16654c] text-white font-semibold"
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : kingdomMode === 'animal' && top3Animals.length > 0 ? (
              <div className="space-y-3">
                {top3Animals.map((m) => (
                  <div
                    key={m.animal.id}
                    className={`p-4 rounded-2xl border transition ${
                      m.rank === 1 ? 'bg-emerald-50/70 border-emerald-300 shadow-sm' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                            m.rank === 1 ? 'bg-[#24a77e] text-white' : 'bg-slate-200 text-slate-800'
                          }`}
                        >
                          #{m.rank}
                        </span>
                        <img
                          src={m.animal.imageUrl || getGroupThumbnail(m.animal.group, true)}
                          alt={m.animal.vietnameseName}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = getGroupThumbnail(m.animal.group, true);
                          }}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                        />
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm sm:text-base">{m.animal.vietnameseName}</h4>
                          <div className="text-xs text-[#16654c] font-medium">
                            {m.animal.group}
                            {m.scientificName ? ` • ${m.scientificName}` : ''}
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        Độ tin cậy: {m.confidence}%
                      </span>
                    </div>
                    <p className="text-xs text-emerald-900 font-medium mt-2 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#24a77e] shrink-0 mt-0.5" />
                      <span>{m.reason}</span>
                    </p>
                    {m.aiNote && <p className="text-xs text-slate-600 mt-1 italic">{m.aiNote}</p>}
                    <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-500 flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-[#24a77e]" />
                        {m.animal.sourceBook} {m.animal.page > 0 ? `(Trang ${m.animal.page})` : ''}
                      </span>
                      <a
                        href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                          `${m.scientificName || m.animal.vietnameseName} vietnam`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#24a77e] text-white font-semibold"
                      >
                        Đối chiếu Google Ảnh <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center py-12 px-6 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-2">
                <Info className="w-8 h-8 text-slate-400" />
                <p className="text-sm font-semibold text-slate-700">Chưa có ảnh được tải lên</p>
                <p className="text-xs text-slate-500 max-w-md">
                  Tải ảnh ở bên trái để đối chiếu với kho dữ liệu{' '}
                  {kingdomMode === 'plant' ? `${plantKb.totalSpecies} loài thực vật` : `${animalKb.totalSpecies} loài động vật Sách Đỏ`}.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* DANH MỤC TRA CỨU ĐẦY ĐỦ */}
      {kingdomMode === 'plant' ? (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Danh mục {plantKb.totalSpecies} Loài Thực Vật Rừng &amp; Sách Đỏ Thực Vật
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hiển thị {filteredPlants.length} kết quả phù hợp
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên cây, tên khoa học, họ..."
                  className="pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl w-64 focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
                />
              </div>
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
              >
                {plantGroups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-bold text-slate-500">Gợi ý nhanh:</span>
            {['Gõ đỏ', 'Pơ mu', 'Cẩm lai', 'Lan hài đỏ', 'Sâm Ngọc Linh'].map((q) => (
              <button
                key={q}
                onClick={() => setSearchQuery(q)}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#16654c] border border-emerald-200 font-semibold"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPlants.slice(0, plantLimit).map((sp) => (
              <div
                key={sp.id}
                onClick={() => setSelectedSpecies(sp)}
                className="rounded-2xl border border-slate-200 hover:border-[#24a77e] hover:shadow-md bg-white transition cursor-pointer overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-32 overflow-hidden bg-slate-100">
                    <img
                      src={sp.imageUrl || getGroupThumbnail(sp.group, false)}
                      alt={sp.vietnameseName}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = getGroupThumbnail(sp.group, false);
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <span className="absolute bottom-2 left-2.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#24a77e] text-white truncate max-w-[210px]">
                      {sp.group}
                    </span>
                    <span className="absolute top-2 right-2 text-[10px] font-bold bg-black/50 text-white px-2 py-0.5 rounded">
                      Tr.{sp.page}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h3 className="font-bold text-slate-900 text-sm leading-snug group-hover:text-[#24a77e]">{sp.vietnameseName}</h3>
                    <div className="text-xs italic text-[#16654c]">{sp.scientificName || '—'}</div>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{sp.morphology}</p>
                  </div>
                </div>
                <div className="px-4 py-2.5 text-[11px] font-semibold text-[#24a77e] flex items-center justify-between border-t border-slate-100 bg-slate-50/60">
                  <span className="truncate max-w-[200px]">{sp.sourceBook}</span>
                  <span>Chi tiết &amp; Ảnh →</span>
                </div>
              </div>
            ))}
          </div>
          {filteredPlants.length > plantLimit && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <span className="text-xs text-slate-500">
                Đang hiển thị {plantLimit} / {filteredPlants.length} loài thực vật
              </span>
              <button
                type="button"
                onClick={() => setPlantLimit((prev) => prev + 36)}
                className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#16654c] border border-emerald-200 text-xs font-bold transition"
              >
                Xem thêm +36 loài
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Danh mục {animalKb.totalSpecies} Loài Động Vật — Sách Đỏ Việt Nam (Phần I)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hiển thị {filteredAnimals.length} loài thuộc 14 lớp/nhóm phân loại
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={animalSearch}
                  onChange={(e) => setAnimalSearch(e.target.value)}
                  placeholder="Tìm tên động vật (Sao la, Tê tê, Hồng hoàng...)"
                  className="pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl w-72 focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
                />
              </div>
              <select
                value={animalGroupFilter}
                onChange={(e) => setAnimalGroupFilter(e.target.value)}
                className="px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
              >
                {animalGroups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-bold text-slate-500">Gợi ý nhanh:</span>
            {['Sao la', 'Tê tê', 'Hồng hoàng', 'Voọc', 'Rùa hộp'].map((q) => (
              <button
                key={q}
                onClick={() => setAnimalSearch(q)}
                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAnimals.slice(0, animalLimit).map((an) => (
              <div
                key={an.id}
                onClick={() => setSelectedAnimal(an)}
                className="rounded-2xl border border-slate-200 hover:border-[#24a77e] hover:shadow-md bg-white transition cursor-pointer overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-32 overflow-hidden bg-slate-100">
                    <img
                      src={an.imageUrl || getGroupThumbnail(an.group, true)}
                      alt={an.vietnameseName}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = getGroupThumbnail(an.group, true);
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <span className="absolute bottom-2 left-2.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 truncate max-w-[210px]">
                      {an.group}
                    </span>
                    <span className="absolute top-2 right-2 text-[10px] font-bold bg-black/50 text-white px-2 py-0.5 rounded">
                      Tr.{an.page}
                    </span>
                  </div>
                  <div className="p-4 space-y-1">
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base group-hover:text-[#24a77e]">{an.vietnameseName}</h3>
                    {an.scientificName && (
                      <div className="text-xs italic text-[#16654c]">{an.scientificName}</div>
                    )}
                  </div>
                </div>
                <div className="px-4 py-2.5 text-[11px] font-semibold text-[#24a77e] flex items-center justify-between border-t border-slate-100 bg-slate-50/60">
                  <span className="truncate max-w-[200px]">{an.sourceBook}</span>
                  <span>Tra cứu &amp; Ảnh →</span>
                </div>
              </div>
            ))}
          </div>
          {filteredAnimals.length > animalLimit && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <span className="text-xs text-slate-500">
                Đang hiển thị {animalLimit} / {filteredAnimals.length} loài động vật
              </span>
              <button
                type="button"
                onClick={() => setAnimalLimit((prev) => prev + 48)}
                className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition"
              >
                Xem thêm +48 loài
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODAL CHI TIẾT THỰC VẬT */}
      {selectedSpecies && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="relative h-48 -mx-6 -mt-6 mb-2 overflow-hidden rounded-t-3xl bg-slate-100">
              <img
                src={liveSpeciesPhoto || getGroupThumbnail(selectedSpecies.group, false)}
                alt={selectedSpecies.vietnameseName}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = getGroupThumbnail(selectedSpecies.group, false);
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <button
                onClick={() => setSelectedSpecies(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/90 text-white">
                  {selectedSpecies.group}
                </span>
                <h3 className="text-xl font-extrabold mt-2">{selectedSpecies.vietnameseName}</h3>
                <div className="text-sm italic text-emerald-200 font-medium">
                  {selectedSpecies.scientificName}
                  {selectedSpecies.family ? ` • Họ: ${selectedSpecies.family}` : ''}
                </div>
              </div>
            </div>

            <div className="space-y-3.5 text-sm text-slate-700 leading-relaxed">
              {/* 1. Phân loại khoa học & Pháp lý */}
              <div className="grid sm:grid-cols-2 gap-2.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 text-xs">
                <div>
                  <span className="font-bold text-[#16654c] uppercase tracking-wider text-[10px]">Phân loại khoa học</span>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {liveProfile.taxonomy || `${selectedSpecies.family ? `Họ ${selectedSpecies.family} • ` : ''}${selectedSpecies.scientificName || 'Thực vật rừng'}`}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-[#16654c] uppercase tracking-wider text-[10px]">Nhóm bảo tồn &amp; Pháp lý</span>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {selectedSpecies.group}
                    {selectedSpecies.group.includes('IA')
                      ? ' (Nghiêm cấm khai thác thương mại)'
                      : selectedSpecies.group.includes('IIA')
                      ? ' (Hạn chế khai thác, quản lý nguồn gốc)'
                      : ''}
                  </div>
                </div>
              </div>

              {/* 2. Đặc điểm hình thái & nhận dạng */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  I. Đặc điểm hình thái &amp; nhận dạng thực địa
                </div>
                <p className="whitespace-pre-line bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs sm:text-sm">
                  {selectedSpecies.morphology ||
                    liveProfile.wikiExtract ||
                    `Loài thực vật thuộc ${selectedSpecies.family ? `họ ${selectedSpecies.family}` : 'hệ thực vật rừng Việt Nam'}. Quan sát cấu trúc lá, vỏ thân, nhựa mủ, hoa và quả để đối chiếu tiêu bản thực địa.`}
                </p>
                {selectedSpecies.morphology && liveProfile.wikiExtract && (
                  <p className="mt-2 text-xs text-slate-600 bg-sky-50/60 border border-sky-200/70 p-3 rounded-xl">
                    <strong>Tổng quan khoa học (Wikipedia):</strong> {liveProfile.wikiExtract}
                  </p>
                )}
              </div>

              {/* 3. Sinh học & Sinh thái */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  II. Sinh học &amp; Sinh thái
                </div>
                <p className="text-xs sm:text-sm bg-slate-50/70 p-3 rounded-xl border border-slate-200/80">
                  {selectedSpecies.ecology ||
                    (selectedSpecies.group.includes('Thường xanh')
                      ? 'Cây gỗ/thực vật ưa ẩm, tái sinh tự nhiên dưới tán rừng kín thường xanh hoặc rừng hỗn giao lá rộng; đóng vai trò cấu trúc tầng tán và giữ ẩm đất rừng.'
                      : selectedSpecies.group.includes('Khộp')
                      ? 'Cây rừng rụng lá mùa khô đặc trưng hệ sinh thái rừng khộp Tây Nguyên; chịu hạn tốt, tái sinh mạnh sau mùa mưa.'
                      : 'Sinh trưởng trong hệ sinh thái rừng tự nhiên Việt Nam; góp phần bảo tồn đa dạng sinh học, giữ đất, giữ nước và cân bằng hệ sinh thái.')}
                </p>
              </div>

              {/* 4. Môi trường cư trú & Phân bố */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  III. Môi trường cư trú &amp; Phân bố
                </div>
                <p className="text-xs sm:text-sm bg-slate-50/70 p-3 rounded-xl border border-slate-200/80">
                  {selectedSpecies.sourceBook.includes('Tây Nguyên')
                    ? 'Phân bố chủ yếu tại các tỉnh Tây Nguyên (Gia Lai, Đắk Lắk, Đắk Nông, Lâm Đồng, Kon Tum) trong kiểu rừng khộp và rừng bán thường xanh.'
                    : 'Cư trú tại các vùng rừng tự nhiên nhiệt đới ẩm, rừng núi đất hoặc núi đá vôi tại Việt Nam.'}
                  {typeof liveProfile.observationsCount === 'number' && liveProfile.observationsCount > 0
                    ? ` Đã ghi nhận ${liveProfile.observationsCount.toLocaleString('vi-VN')} quan sát thực địa trên hệ thống iNaturalist toàn cầu.`
                    : ''}
                </p>
              </div>

              {/* 5. Công dụng & Quản lý bảo tồn */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  IV. Công dụng &amp; Giá trị bảo tồn
                </div>
                <p className="text-xs sm:text-sm bg-slate-50/70 p-3 rounded-xl border border-slate-200/80">
                  {selectedSpecies.uses ||
                    (selectedSpecies.group.includes('IA') || selectedSpecies.group.includes('IIA') || selectedSpecies.group.includes('Sách Đỏ')
                      ? 'Nguồn gen quý hiếm có giá trị bảo tồn cao (gỗ quý, dược liệu hoặc loài đặc hữu). Mọi hoạt động khai thác, vận chuyển, chế biến phải tuân thủ quy định tại TT 85/2025/TT-BNNMT và Luật Lâm nghiệp.'
                      : 'Cung cấp gỗ, lâm sản ngoài gỗ hoặc dược liệu phục vụ đời sống và bảo vệ môi trường sinh thái rừng.')}
                </p>
              </div>

              <div className="text-xs text-slate-500 pt-2 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
                <span>
                  <strong>Nguồn tài liệu:</strong> {selectedSpecies.sourceBook} {selectedSpecies.page > 0 ? `— Trang ${selectedSpecies.page}` : ''}
                </span>
                {liveProfile.loading && <span className="text-[#24a77e] font-medium">Đang đồng bộ dữ liệu Wikipedia/iNaturalist...</span>}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                  `${selectedSpecies.scientificName || selectedSpecies.vietnameseName} "${selectedSpecies.vietnameseName}"`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#24a77e] hover:bg-[#16654c] text-white text-xs font-bold"
              >
                Đối chiếu Google Ảnh <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={`https://lens.google.com/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold"
              >
                Mở Google Lens <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={`https://www.gbif.org/species/search?q=${encodeURIComponent(
                  selectedSpecies.scientificName || selectedSpecies.vietnameseName
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
              >
                Tra cứu phân bố GBIF <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT ĐỘNG VẬT SÁCH ĐỎ */}
      {selectedAnimal && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="relative h-48 -mx-6 -mt-6 mb-2 overflow-hidden rounded-t-3xl bg-slate-100">
              <img
                src={liveSpeciesPhoto || getGroupThumbnail(selectedAnimal.group, true)}
                alt={selectedAnimal.vietnameseName}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = getGroupThumbnail(selectedAnimal.group, true);
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <button
                onClick={() => setSelectedAnimal(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/90 text-white">
                  {selectedAnimal.group}
                </span>
                <h3 className="text-xl font-extrabold mt-2">{selectedAnimal.vietnameseName}</h3>
                {selectedAnimal.scientificName && (
                  <div className="text-sm italic text-amber-200 font-medium">{selectedAnimal.scientificName}</div>
                )}
              </div>
            </div>

            <div className="space-y-3.5 text-sm text-slate-700 leading-relaxed">
              <div className="grid sm:grid-cols-2 gap-2.5 bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 text-xs">
                <div>
                  <span className="font-bold text-amber-900 uppercase tracking-wider text-[10px]">Phân loại khoa học</span>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {liveProfile.taxonomy || `${selectedAnimal.group}${selectedAnimal.scientificName ? ` • ${selectedAnimal.scientificName}` : ''}`}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-amber-900 uppercase tracking-wider text-[10px]">Tình trạng pháp lý &amp; Bảo tồn</span>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {selectedAnimal.group.includes('IB')
                      ? 'Nhóm IB — Nghiêm cấm khai thác, săn bắt, nuôi nhốt thương mại'
                      : selectedAnimal.group.includes('IIB')
                      ? 'Nhóm IIB — Hạn chế khai thác, quản lý nguồn gốc hợp pháp'
                      : `${selectedAnimal.group} — Danh lục Sách Đỏ Việt Nam`}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  I. Đặc điểm hình thái &amp; nhận dạng
                </div>
                <p className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs sm:text-sm">
                  {liveProfile.wikiExtract ||
                    `Loài ${selectedAnimal.vietnameseName}${selectedAnimal.scientificName ? ` (${selectedAnimal.scientificName})` : ''} thuộc nhóm ${selectedAnimal.group}. Đối chiếu đặc điểm bộ lông/vảy/lông vũ, hình dáng sừng/mỏ, kích thước cơ thể và dấu chân ngoài thực địa qua ảnh mẫu và cơ sở dữ liệu quốc tế bên dưới.`}
                </p>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  II. Sinh học &amp; Tập tính sinh thái
                </div>
                <p className="text-xs sm:text-sm bg-slate-50/70 p-3 rounded-xl border border-slate-200/80">
                  {selectedAnimal.group.includes('THÚ') || selectedAnimal.group.includes('IB') || selectedAnimal.group.includes('IIB')
                    ? 'Hoạt động kiếm ăn theo mùa hoặc theo bầy/đơn lẻ tùy loài; đóng vai trò mắt xích quan trọng trong chuỗi thức ăn và phát tán hạt giống hệ sinh thái rừng.'
                    : selectedAnimal.group.includes('CHIM')
                    ? 'Di cư hoặc cư trú định cư theo mùa sinh sản; kiếm ăn ở tầng tán rừng, đất ngập nước hoặc ven suối; chỉ thị nhạy cảm của chất lượng sinh cảnh rừng.'
                    : selectedAnimal.group.includes('BÒ SÁT') || selectedAnimal.group.includes('LƯỠNG CƯ')
                    ? 'Động vật biến nhiệt, hoạt động mạnh vào mùa mưa hoặc ban đêm; nhạy cảm cao với biến đổi vi khí hậu và suy thoái sinh cảnh ẩm dưới tán rừng.'
                    : 'Đóng vai trò cân bằng hệ sinh thái rừng và thủy vực tự nhiên; có giá trị khoa học cao trong nghiên cứu đa dạng sinh học Việt Nam.'}
                </p>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  III. Môi trường cư trú &amp; Phân bố
                </div>
                <p className="text-xs sm:text-sm bg-slate-50/70 p-3 rounded-xl border border-slate-200/80">
                  {selectedAnimal.group.includes('CÁ') || selectedAnimal.group.includes('GIÁP XÁC') || selectedAnimal.group.includes('NHUYỄN THỂ')
                    ? 'Cư trú tại hệ thống sông suối đầu nguồn, vùng ngập nước, rạn san hô hoặc rừng ngập mặn ven biển Việt Nam.'
                    : 'Cư trú tại rừng kín thường xanh, rừng núi đá vôi, vườn quốc gia và khu bảo tồn thiên nhiên tại Việt Nam.'}
                  {typeof liveProfile.observationsCount === 'number' && liveProfile.observationsCount > 0
                    ? ` Ghi nhận ${liveProfile.observationsCount.toLocaleString('vi-VN')} quan sát trên iNaturalist.`
                    : ''}
                </p>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  IV. Giá trị bảo tồn &amp; Công tác quản lý Kiểm lâm
                </div>
                <p className="text-xs sm:text-sm bg-slate-50/70 p-3 rounded-xl border border-slate-200/80">
                  Thuộc danh mục bảo tồn tại <strong>{selectedAnimal.sourceBook}</strong>{selectedAnimal.page > 0 ? <> (Trang <strong>{selectedAnimal.page}</strong>)</> : ''}. Nghiêm cấm săn bắt, bẫy, vận chuyển, tàng trữ, buôn bán trái phép; mọi hành vi vi phạm bị xử lý theo Nghị định 146/2026/NĐ-CP hoặc Điều 244 Bộ luật Hình sự.
                </p>
              </div>
              {liveProfile.loading && (
                <div className="text-xs text-[#24a77e] font-medium">Đang đồng bộ dữ liệu Wikipedia/iNaturalist...</div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                  selectedAnimal.scientificName
                    ? `${selectedAnimal.scientificName} ${selectedAnimal.vietnameseName}`
                    : `${selectedAnimal.vietnameseName} động vật hoang dã việt nam`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#24a77e] hover:bg-[#16654c] text-white text-xs font-bold"
              >
                Đối chiếu Google Ảnh <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={`https://lens.google.com/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold"
              >
                Mở Google Lens <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={`https://vi.wikipedia.org/w/index.php?search=${encodeURIComponent(selectedAnimal.vietnameseName)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
              >
                Wikipedia <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={`https://www.iucnredlist.org/search?query=${encodeURIComponent(selectedAnimal.scientificName || selectedAnimal.vietnameseName)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold"
              >
                IUCN Red List <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
      {/* MODAL CẤU HÌNH GEMINI VISION API KEY */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Key className="w-4 h-4 text-[#24a77e]" />
                Bật AI Thị giác (Gemini Vision)
              </h3>
              <button
                onClick={() => setShowKeyModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Dán Gemini API Key (miễn phí từ Google AI Studio, lưu cục bộ trên trình duyệt của bạn) để AI quan sát trực tiếp hình ảnh lá, vỏ, hoa, quả hoặc động vật và đối chiếu với kho dữ liệu Sách Đỏ Việt Nam với độ chính xác cao.
            </p>
            <input
              type="password"
              value={tempKey}
              onChange={(e) => setTempKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#24a77e]"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setTempKey('')}
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Xóa Key
              </button>
              <button
                onClick={() => {
                  const trimmed = tempKey.trim();
                  setGeminiKey(trimmed);
                  try {
                    if (trimmed) localStorage.setItem('bvr_gemini_api_key', trimmed);
                    else localStorage.removeItem('bvr_gemini_api_key');
                  } catch {
                    // ignore
                  }
                  setShowKeyModal(false);
                  onTriggerToast?.(
                    trimmed
                      ? 'Đã bật Gemini Vision AI! Hãy tải ảnh lên hoặc bấm Đối chiếu lại để nhận diện chính xác.'
                      : 'Đã tắt Gemini Vision AI.'
                  );
                }}
                className="px-4 py-2 text-xs font-semibold bg-[#24a77e] hover:bg-[#16654c] text-white rounded-xl"
              >
                Lưu cấu hình
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
