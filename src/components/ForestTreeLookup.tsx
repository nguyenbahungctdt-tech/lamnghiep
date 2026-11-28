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
  AlertTriangle
} from 'lucide-react';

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
}

interface TreeKBPayload {
  generatedAt: string;
  sourceFolder: string;
  totalSpecies: number;
  species: ForestTreeSpecies[];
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
          summary: 'Ảnh thực vật rừng',
          inferredPart: 'Lá / Tán cây'
        });
        return;
      }
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;
      let green = 0;
      let brownGray = 0;
      let warm = 0;
      let bright = 0;
      const total = size * size;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (g > r + 10 && g > b + 8) green++;
        else if (r > 150 && g > 80 && b < 110) warm++;
        else if (r > 210 && g > 210 && b > 200) bright++;
        else if (Math.abs(r - g) < 35 && Math.abs(g - b) < 35) brownGray++;
      }

      const greenRatio = green / total;
      const brownGrayRatio = brownGray / total;
      const warmFlowerRatio = warm / total;
      const brightRatio = bright / total;

      let inferredPart = 'Lá cây / Cành lá';
      if (brownGrayRatio > 0.45 && greenRatio < 0.25) inferredPart = 'Thân cây / Vỏ gỗ';
      else if (warmFlowerRatio > 0.18) inferredPart = 'Hoa / Quả chín';
      else if (brightRatio > 0.35 && greenRatio < 0.25) inferredPart = 'Hoa trắng / Tiêu bản';

      const summary = `Sắc xanh diệp lục ${Math.round(greenRatio * 100)}% • Tông vỏ/nâu xám ${Math.round(
        brownGrayRatio * 100
      )}% • Sắc hoa/quả ấm ${Math.round(warmFlowerRatio * 100)}%`;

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
  const [kb, setKb] = useState<TreeKBPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Tìm kiếm văn bản
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('Tất cả');
  const [selectedSpecies, setSelectedSpecies] = useState<ForestTreeSpecies | null>(null);

  // Nhận diện ảnh kiểu Google Lens
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [imageAnalysis, setImageAnalysis] = useState<ImageAnalysis | null>(null);
  const [selectedTraits, setSelectedTraits] = useState<string[]>([]);
  const [extraHint, setExtraHint] = useState('');
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [top3Matches, setTop3Matches] = useState<TopMatch[]>([]);
  const [identifyError, setIdentifyError] = useState<string | null>(null);
  const [identificationMode, setIdentificationMode] = useState<'local' | 'gemini'>('local');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('./forest-trees-kb.json')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: TreeKBPayload) => {
        if (cancelled) return;
        setKb(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(`Không thể nạp dữ liệu cây rừng (${err.message}).`);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const groups = useMemo(() => {
    if (!kb) return ['Tất cả'];
    return ['Tất cả', ...Array.from(new Set(kb.species.map((s) => s.group)))];
  }, [kb]);

  const filteredSpecies = useMemo(() => {
    if (!kb) return [];
    const q = normalizeVi(searchQuery);
    return kb.species.filter((sp) => {
      if (groupFilter !== 'Tất cả' && sp.group !== groupFilter) return false;
      if (!q) return true;
      return (
        normalizeVi(sp.vietnameseName).includes(q) ||
        normalizeVi(sp.scientificName).includes(q) ||
        normalizeVi(sp.family).includes(q) ||
        normalizeVi(sp.morphology).includes(q)
      );
    });
  }, [kb, searchQuery, groupFilter]);

  const toggleTrait = (trait: string) => {
    setSelectedTraits((prev) =>
      prev.includes(trait) ? prev.filter((t) => t !== trait) : [...prev, trait]
    );
  };

  const scoreLocallyTop3 = (
    speciesList: ForestTreeSpecies[],
    analysis: ImageAnalysis,
    fileName: string,
    traits: string[],
    hint: string
  ): { matches: TopMatch[]; error: string | null } => {
    // Kiểm tra sơ bộ xem ảnh có sắc thái thực vật / vỏ gỗ / hoa quả hay không
    const plantSignal = analysis.greenRatio + analysis.brownGrayRatio + analysis.warmFlowerRatio;
    const cleanFileHint = normalizeVi(
      fileName.replace(/\.(jpg|jpeg|png|webp)$/i, '').replace(/[_-]+/g, ' ')
    );
    // Loại bỏ tên file mặc định của điện thoại/máy ảnh (IMG_1234, Zalo, Screenshot, DSC...)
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
          'Không xác định được loài: Ảnh tải lên không mang đặc trưng thực vật rõ ràng (lá, vỏ thân, hoa hoặc quả). Vui lòng tải ảnh chụp cận cảnh bộ phận cây rừng hoặc chọn thêm đặc điểm nhận dạng.'
      };
    }

    const scored = speciesList.map((sp) => {
      let score = 0;
      const reasons: string[] = [];
      const normName = normalizeVi(sp.vietnameseName);
      const normSci = normalizeVi(sp.scientificName);
      const normMorph = normalizeVi(sp.morphology);

      // 1. Khớp tên file có nghĩa hoặc gợi ý mô tả người dùng nhập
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

      // 2. Khớp các đặc điểm hình thái người dùng chọn
      let matchedTraitCount = 0;
      for (const tr of traits) {
        if (sp.visualTraits.includes(tr) || normMorph.includes(normalizeVi(tr))) {
          score += 20;
          matchedTraitCount++;
          reasons.push(`Đúng đặc điểm: ${tr}`);
        }
      }

      // 3. Đối chiếu sắc thái ảnh phân tích trên Canvas (chỉ cộng điểm phụ khi đã có tín hiệu)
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

      return { sp, score, reasons, matchedTraitCount };
    });

    scored.sort((a, b) => b.score - a.score);
    const best = scored[0];

    // Ngưỡng chặt: nếu không có gợi ý chữ và không chọn đặc điểm hình thái (hoặc điểm khớp quá thấp < 20)
    // thì báo lỗi Không xác định được loài thay vì đoán bừa
    if (!best || best.score < 20) {
      return {
        matches: [],
        error:
          'Không xác định được loài: Chưa đủ dữ liệu hình thái để kết luận chính xác loài cây này ở chế độ cục bộ. Vui lòng chọn thêm đặc điểm (lá đơn/kép, vỏ xám/nâu, có nhựa, có gai...), nhập gợi ý mô tả hoặc gắn Gemini API Key để nhận diện trực tiếp từ ảnh.'
      };
    }

    const validTop = scored.filter((item) => item.score >= 18).slice(0, 3);
    const matches = validTop.map((item, idx) => ({
      rank: idx + 1,
      confidence: Math.min(95, Math.max(45, Math.round((item.score / Math.max(best.score, 45)) * 90 - idx * 5))),
      species: item.sp,
      reason: Array.from(new Set(item.reasons)).slice(0, 3).join(' • ')
    }));

    return { matches, error: null };
  };

  const runIdentification = async (
    imgDataUrl: string,
    fileName: string,
    analysis: ImageAnalysis,
    traits: string[],
    hint: string
  ) => {
    if (!kb) return;
    setIsIdentifying(true);
    setIdentifyError(null);
    setTop3Matches([]);

    let apiKey = '';
    try {
      apiKey = localStorage.getItem('bvr_gemini_api_key') || '';
    } catch {
      apiKey = '';
    }

    if (apiKey.trim()) {
      try {
        const base64 = imgDataUrl.split(',')[1];
        const mimeMatch = imgDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
        const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

        const prompt = `Bạn là chuyên gia Thực vật học Lâm nghiệp Việt Nam. Hãy quan sát thật kỹ ảnh tải lên (gợi ý người dùng: "${hint}", đặc điểm chọn: "${traits.join(', ')}").
1. Trước tiên xác định ảnh có phải là cây cối / thực vật / bộ phận cây (lá, thân, vỏ, hoa, quả) hay không. Nếu KHÔNG phải thực vật hoặc ảnh quá mờ không thể nhận diện, trả về "isPlant": false.
2. Nếu là thực vật, hãy nhận định tối đa 3 loài cây rừng / thực vật gần chính xác nhất theo thứ tự từ cao xuống thấp. Không bịa đặt nếu độ tin cậy dưới 45%.
Trả về JSON thuần (không markdown) theo mẫu:
{
  "isPlant": true,
  "errorReason": "",
  "candidates": [
    {"vietnameseName": "Tên tiếng Việt", "scientificName": "Tên khoa học", "family": "Họ thực vật", "confidence": 88, "visualReason": "Lý do nhận dạng từ lá/vỏ/hoa/quả trên ảnh"}
  ]
}`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            apiKey.trim()
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    { inlineData: { mimeType, data: base64 } }
                  ]
                }
              ],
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
            if (parsed.isPlant === false || !Array.isArray(parsed.candidates) || parsed.candidates.length === 0) {
              setIdentifyError(
                parsed.errorReason ||
                  'Không xác định được loài: Ảnh tải lên không phải thực vật rừng hoặc chưa đủ rõ đặc điểm nhận dạng.'
              );
              setIdentificationMode('gemini');
              setIsIdentifying(false);
              return;
            }

            const validCands = parsed.candidates.filter(
              (c: { confidence?: number }) => (c.confidence ?? 0) >= 45
            );
            if (validCands.length === 0) {
              setIdentifyError(
                'Không xác định được loài: Độ tin cậy nhận diện quá thấp (< 45%). Vui lòng chụp rõ hơn phần lá, vỏ thân, hoa hoặc quả.'
              );
              setIdentificationMode('gemini');
              setIsIdentifying(false);
              return;
            }

            const matched: TopMatch[] = validCands.slice(0, 3).map(
              (
                cand: {
                  vietnameseName?: string;
                  scientificName?: string;
                  family?: string;
                  confidence?: number;
                  visualReason?: string;
                },
                idx: number
              ) => {
                const nVn = normalizeVi(cand.vietnameseName || '');
                const nSci = normalizeVi(cand.scientificName || '');
                const sciWords = nSci.split(' ').filter(Boolean);
                const found = kb.species.find((s) => {
                  const sSci = normalizeVi(s.scientificName);
                  const sVn = normalizeVi(s.vietnameseName);
                  if (sciWords.length >= 2 && sSci.includes(`${sciWords[0]} ${sciWords[1]}`)) return true;
                  if (nVn && sVn === nVn) return true;
                  return false;
                });

                const speciesObj: ForestTreeSpecies = found || {
                  id: `ai-${idx + 1}`,
                  vietnameseName: cand.vietnameseName || 'Chưa rõ tên Việt Nam',
                  scientificName: cand.scientificName || '',
                  family: cand.family || '',
                  group: 'Nhận định AI Thị giác',
                  morphology: cand.visualReason || 'Nhận định trực tiếp từ hình ảnh tải lên.',
                  ecology: '',
                  uses: '',
                  sourceBook: 'Phân tích AI Thị giác (chưa có trong 411 loài trích xuất)',
                  page: 0,
                  visualTraits: []
                };

                return {
                  rank: idx + 1,
                  confidence: cand.confidence || 85 - idx * 8,
                  species: speciesObj,
                  reason: `AI Thị giác nhận định: ${speciesObj.vietnameseName}${
                    speciesObj.scientificName ? ` (${speciesObj.scientificName})` : ''
                  }`,
                  aiNote: cand.visualReason
                };
              }
            );
            setTop3Matches(matched);
            setIdentificationMode('gemini');
            setIsIdentifying(false);
            return;
          }
        }
      } catch {
        // Fallback to local engine
      }
    }

    const { matches, error } = scoreLocallyTop3(kb.species, analysis, fileName, traits, hint);
    setTop3Matches(matches);
    setIdentifyError(error);
    setIdentificationMode('local');
    setIsIdentifying(false);
  };

  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onTriggerToast?.('Vui lòng chọn tệp hình ảnh (.jpg, .png, .webp).');
      return;
    }
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      setUploadedImage(dataUrl);
      const analysis = await analyzeImageOnCanvas(dataUrl);
      setImageAnalysis(analysis);
      await runIdentification(dataUrl, file.name, analysis, selectedTraits, extraHint);
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <Loader2 className="w-10 h-10 text-emerald-700 animate-spin mx-auto mb-3" />
        <h3 className="font-bold text-slate-900">Đang nạp cơ sở dữ liệu Thực vật rừng...</h3>
      </div>
    );
  }

  if (loadError || !kb) {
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
      {/* HEADER KHOA HỌC */}
      <div className="bg-gradient-to-r from-[#0F291E] via-[#1B4332] to-emerald-800 text-white rounded-3xl p-6 sm:p-8 shadow-lg border border-emerald-700/50">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full">
              <Leaf className="w-3.5 h-3.5" />
              Cơ sở dữ liệu Thực vật Rừng • D:\tai lieu\Thucvat
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Tra Cứu Cây Rừng &amp; Nhận Diện Hình Ảnh (Top 3 Gợi Ý)
            </h1>
            <p className="text-sm text-emerald-100/90 leading-relaxed">
              Tổng hợp <strong>{kb.totalSpecies} loài cây rừng và dược liệu</strong> trích xuất từ bộ Sổ tay nhận biết cây gỗ thường xanh Tây Nguyên, Rừng khộp Tây Nguyên, Tài nguyên Cây rừng &amp; Dược liệu Đại Thành. Tải ảnh mẫu lá, vỏ, hoa, quả để đối chiếu và đề xuất <strong>3 loài gần chính xác nhất</strong>.
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 text-xs space-y-1.5 shrink-0">
            <div className="font-bold text-amber-300 uppercase tracking-wider">Nguồn tài liệu đối chiếu</div>
            <div>• Sổ tay Cây gỗ thường xanh Tây Nguyên</div>
            <div>• Sổ tay Loài cây Rừng khộp Tây Nguyên</div>
            <div>• Tài nguyên Cây rừng (Tập 1 &amp; Tập 2)</div>
            <div>• Tài nguyên Dược liệu Việt Nam</div>
          </div>
        </div>
      </div>

      {/* KHỐI NHẬN DIỆN HÌNH ẢNH KIỂU GOOGLE ẢNH */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-base">
                Nhận diện Cây rừng qua Hình ảnh (Google Lens Lâm nghiệp)
              </h2>
              <p className="text-xs text-slate-500">
                Tải ảnh lá, vỏ thân, hoa hoặc quả để đối chiếu dữ liệu tài liệu và trả về Top 3 loài giống nhất
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            {identificationMode === 'gemini' ? 'Gemini Vision + Kho Thucvat' : 'Phân tích Ảnh & Hình thái Cục bộ'}
          </span>
        </div>

        <div className="p-6 grid lg:grid-cols-12 gap-6">
          {/* Cột Upload + Đặc điểm bổ sung */}
          <div className="lg:col-span-5 space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageUpload(file);
              }}
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleImageUpload(file);
              }}
              className="border-2 border-dashed border-emerald-300 hover:border-emerald-600 bg-emerald-50/40 hover:bg-emerald-50 rounded-2xl p-5 text-center cursor-pointer transition"
            >
              {uploadedImage ? (
                <div className="space-y-3">
                  <img
                    src={uploadedImage}
                    alt="Ảnh cây rừng tải lên"
                    className="max-h-56 mx-auto rounded-xl object-contain shadow-sm"
                  />
                  <div className="text-xs text-slate-600 font-medium">
                    {uploadedFileName} • <span className="text-emerald-700 underline">Chọn ảnh khác</span>
                  </div>
                </div>
              ) : (
                <div className="py-6 space-y-2">
                  <Upload className="w-10 h-10 text-emerald-700 mx-auto" />
                  <div className="font-bold text-sm text-slate-800">
                    Bấm để tải ảnh lên hoặc kéo thả ảnh vào đây
                  </div>
                  <p className="text-xs text-slate-500">
                    Hỗ trợ JPG, PNG, WEBP (ảnh chụp lá, thân vỏ, hoa, quả cây rừng)
                  </p>
                </div>
              )}
            </div>

            {imageAnalysis && (
              <div className="bg-stone-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-700" />
                  Phân tích thị giác ảnh: {imageAnalysis.inferredPart}
                </div>
                <div className="text-slate-600">{imageAnalysis.summary}</div>
              </div>
            )}

            {/* Bổ sung đặc điểm nhận dạng ngoài thực địa */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
                Bổ sung đặc điểm quan sát được (tùy chọn để tăng độ chính xác):
              </div>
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
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      {tr}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={extraHint}
                  onChange={(e) => setExtraHint(e.target.value)}
                  placeholder="Gợi ý thêm (VD: nhựa thơm, vỏ bong mảng, rừng khộp...)"
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                {uploadedImage && imageAnalysis && (
                  <button
                    type="button"
                    disabled={isIdentifying}
                    onClick={() =>
                      runIdentification(
                        uploadedImage,
                        uploadedFileName,
                        imageAnalysis,
                        selectedTraits,
                        extraHint
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Đối chiếu lại
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Cột Kết quả Top 3 loài gần chính xác nhất */}
          <div className="lg:col-span-7 flex flex-col">
            <h3 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-700" />
              Kết quả nhận định: 3 loài gần chính xác nhất
            </h3>

            {isIdentifying ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 bg-stone-50 rounded-2xl border border-slate-200">
                <Loader2 className="w-8 h-8 text-emerald-700 animate-spin mb-2" />
                <p className="text-xs font-medium text-slate-600">
                  Đang đối chiếu hình ảnh với {kb.totalSpecies} loài trong bộ tài liệu Thực vật rừng...
                </p>
              </div>
            ) : identifyError ? (
              <div className="flex-1 flex flex-col items-center justify-center py-10 px-6 bg-rose-50 rounded-2xl border border-rose-200 text-center space-y-2.5">
                <AlertTriangle className="w-9 h-9 text-rose-600" />
                <p className="text-sm font-extrabold text-rose-900">
                  Lỗi: Không xác định được loài
                </p>
                <p className="text-xs text-rose-800 max-w-md leading-relaxed">
                  {identifyError}
                </p>
              </div>
            ) : top3Matches.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 px-6 bg-stone-50 rounded-2xl border border-slate-200 text-center space-y-2">
                <Info className="w-8 h-8 text-slate-400" />
                <p className="text-sm font-semibold text-slate-700">
                  Chưa có ảnh được tải lên
                </p>
                <p className="text-xs text-slate-500 max-w-md">
                  Hãy tải một bức ảnh cây rừng ở bên trái. Hệ thống sẽ phân tích đặc điểm thị giác, đối chiếu với tài liệu trong <code className="text-emerald-800">D:\tai lieu\Thucvat</code> và đề xuất 3 loài khớp nhất kèm link đối chiếu Google Ảnh / GBIF.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {top3Matches.map((m) => (
                  <div
                    key={m.species.id}
                    className={`p-4 rounded-2xl border transition ${
                      m.rank === 1
                        ? 'bg-emerald-50/70 border-emerald-300 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-emerald-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                            m.rank === 1
                              ? 'bg-emerald-700 text-white'
                              : 'bg-slate-200 text-slate-800'
                          }`}
                        >
                          #{m.rank}
                        </span>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                            {m.species.vietnameseName}
                          </h4>
                          <div className="text-xs italic text-emerald-800 font-medium">
                            {m.species.scientificName || 'Đang cập nhật tên khoa học'}
                            {m.species.family ? ` • Họ: ${m.species.family}` : ''}
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        Độ tương đồng: {m.confidence}%
                      </span>
                    </div>

                    <p className="text-xs text-emerald-900 font-medium mt-2 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{m.reason}</span>
                    </p>
                    {m.aiNote && (
                      <p className="text-xs text-slate-600 mt-1 italic">{m.aiNote}</p>
                    )}

                    <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                      {m.species.morphology}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-500 flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                        {m.species.sourceBook} (Trang {m.species.page})
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                            `${m.species.scientificName || m.species.vietnameseName} tree`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 font-semibold"
                        >
                          Đối chiếu Google Ảnh <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          onClick={() => setSelectedSpecies(m.species)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                        >
                          Xem hồ sơ đầy đủ
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KHO TRA CỨU 411 LOÀI CÂY RỪNG THEO TÀI LIỆU */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Danh mục {kb.totalSpecies} Loài Cây Rừng &amp; Dược Liệu từ Tài liệu Chuyên ngành
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tìm theo tên phổ thông, tên khoa học, họ thực vật hoặc đặc điểm hình thái (hiển thị {filteredSpecies.length} kết quả)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên cây, Dipterocarpus, vỏ xám..."
                className="pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl w-64 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSpecies.slice(0, 36).map((sp) => (
            <div
              key={sp.id}
              onClick={() => setSelectedSpecies(sp)}
              className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:shadow-md bg-stone-50/50 hover:bg-white transition cursor-pointer flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {sp.group}
                  </span>
                  <span className="text-[10px] text-slate-400">Tr.{sp.page}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm leading-snug">
                  {sp.vietnameseName}
                </h3>
                <div className="text-xs italic text-emerald-800">
                  {sp.scientificName || '—'}
                </div>
                {sp.family && (
                  <div className="text-[11px] text-slate-500">Họ: {sp.family}</div>
                )}
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed pt-1">
                  {sp.morphology}
                </p>
              </div>
              <div className="text-[11px] font-semibold text-emerald-700 flex items-center justify-between pt-2 border-t border-slate-200/70">
                <span className="truncate max-w-[200px]">{sp.sourceBook}</span>
                <span>Chi tiết →</span>
              </div>
            </div>
          ))}
        </div>

        {filteredSpecies.length > 36 && (
          <div className="text-center text-xs text-slate-500 pt-2">
            Đang hiển thị 36 / {filteredSpecies.length} loài phù hợp. Hãy nhập từ khóa cụ thể hơn để thu hẹp kết quả.
          </div>
        )}
      </div>

      {/* MODAL CHI TIẾT LOÀI CÂY RỪNG */}
      {selectedSpecies && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                  {selectedSpecies.group}
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-2">
                  {selectedSpecies.vietnameseName}
                </h3>
                <div className="text-sm italic text-emerald-800 font-medium">
                  {selectedSpecies.scientificName}
                  {selectedSpecies.family ? ` • Họ: ${selectedSpecies.family}` : ''}
                </div>
              </div>
              <button
                onClick={() => setSelectedSpecies(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedSpecies.visualTraits.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedSpecies.visualTraits.map((tr) => (
                  <span
                    key={tr}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium"
                  >
                    {tr}
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Đặc điểm hình thái &amp; nhận dạng
                </div>
                <p className="whitespace-pre-line bg-stone-50 p-3.5 rounded-2xl border border-slate-200 text-xs sm:text-sm">
                  {selectedSpecies.morphology}
                </p>
              </div>

              {selectedSpecies.ecology && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Sinh học &amp; Sinh thái
                  </div>
                  <p className="text-xs sm:text-sm">{selectedSpecies.ecology}</p>
                </div>
              )}

              {selectedSpecies.uses && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Công dụng / Bộ phận dùng
                  </div>
                  <p className="text-xs sm:text-sm">{selectedSpecies.uses}</p>
                </div>
              )}

              <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                <strong>Nguồn tài liệu:</strong> {selectedSpecies.sourceBook} — Trang {selectedSpecies.page}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                  `${selectedSpecies.scientificName || selectedSpecies.vietnameseName}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
              >
                Tìm ảnh trên Google Images <ExternalLink className="w-3.5 h-3.5" />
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
    </div>
  );
}
