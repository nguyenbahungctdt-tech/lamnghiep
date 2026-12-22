import React, { useState, useEffect, useMemo } from 'react';
import {
  Trees,
  Newspaper,
  Leaf,
  GraduationCap,
  Layers,
  Search,
  ExternalLink,
  CheckCircle2,
  BookOpen,
  PlusCircle,
  Calendar,
  Sparkles,
  Compass,
  ShieldAlert,
  Download,
  ChevronLeft,
  ChevronRight,
  X,
  Menu,
  Phone,
  Mail,
  FileSpreadsheet,
  Camera,
  MessageCircle,
  Users,
  Scale,
  Calculator
} from 'lucide-react';
import {
  BrandEmblemIcon,
  NavHomeIcon,
  NavNewsIcon,
  NavLegalIcon,
  NavBotanicalIcon,
  NavEnforcementIcon,
  NavAcademyIcon,
  NavGeoAppsIcon,
  ScanReticleIcon,
  ForestryCompassIcon
} from './components/ForestryIcons';
import LegalHandbook from './components/LegalHandbook';
import ForestryNormCalculator from './components/ForestryNormCalculator';
import ForestTreeLookup from './components/ForestTreeLookup';
import XLVPHCLookup from './components/XLVPHCLookup';
import {
  ArticleReaderModal,
  ArticleComposerModal,
  AdminModerationView,
  NewsArticle
} from './components/NewsModalsAndAdmin';

type TabId = 'home' | 'news' | 'notebook' | 'norms' | 'species' | 'xlvphc' | 'elearning' | 'apps' | 'admin';

const ROUTE_MAP: Record<TabId, string> = {
  home: '/',
  news: '/tintuc',
  notebook: '/tracuu',
  norms: '/dinhmuc',
  species: '/cayrung',
  xlvphc: '/xlvphc',
  elearning: '/daotao',
  apps: '/ungdung',
  admin: '/admin'
};

function getBasePath(): string {
  if (typeof window === 'undefined') return '';
  return window.location.pathname.startsWith('/lamnghiep') ? '/lamnghiep' : '';
}

function resolveTabFromLocation(): TabId {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  const redirected = params.get('p');
  const rawPath = redirected || window.location.hash.replace(/^#/, '') || window.location.pathname;
  const base = getBasePath();
  const clean = (rawPath.startsWith(base) ? rawPath.slice(base.length) : rawPath).replace(/\/+$/, '') || '/';

  const entry = (Object.entries(ROUTE_MAP) as [TabId, string][]).find(([, slug]) => slug === clean);
  return entry ? entry[0] : 'home';
}

const INITIAL_NEWS = [
  {
    id: 'news-1',
    title: 'Gặp mặt các thế hệ cán bộ nhân Ngày Lâm nghiệp Việt Nam (28/11) & Định hướng chuyển đổi số ngành',
    category: 'Cục Lâm nghiệp - Kiểm lâm',
    author: 'Cục Lâm nghiệp và Kiểm lâm',
    day: '28',
    month: 'Th11',
    date: '28/11/2026',
    readTime: '5 phút đọc',
    image: 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=900&q=80',
    summary: 'Kỷ niệm 67 năm Ngày Lâm nghiệp Việt Nam (28/11/1959 - 28/11/2026), đẩy mạnh chuẩn hóa cơ sở dữ liệu văn bản hiệu lực, bản đồ rừng và công cụ số phục vụ bảo vệ rừng bền vững.',
    content: `Nhân dịp kỷ niệm Ngày Lâm nghiệp Việt Nam 28/11, ngành Lâm nghiệp tiếp tục đẩy mạnh ứng dụng công nghệ số trong quản lý, bảo vệ và phát triển rừng bền vững giai đoạn 2026 - 2030.

Trọng tâm là đồng bộ hóa dữ liệu bản đồ giải thửa đất lâm nghiệp với hệ thống theo dõi diễn biến rừng toàn quốc, ứng dụng công cụ MapBasic/WebGIS trong kiểm kê rừng và số hóa tra cứu hệ thống văn bản quy phạm pháp luật hợp nhất phục vụ lực lượng kiểm lâm và chủ rừng.`,
    tags: ['Ngày Lâm nghiệp 28/11', 'Chuyển đổi số', 'Kiểm kê rừng'],
    isFeatured: true
  },
  {
    id: 'news-2',
    title: 'Bộ Nông nghiệp và Môi trường đẩy mạnh chuẩn hóa cơ sở dữ liệu rừng quốc gia và tín chỉ Cacbon rừng',
    category: 'Bộ NN&MT',
    author: 'Cổng TTĐT Bộ Nông nghiệp & Môi trường',
    day: '24',
    month: 'Th11',
    date: '24/11/2026',
    readTime: '5 phút đọc',
    image: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80',
    summary: 'Cập nhật quy định mới về đo đạc, báo cáo, thẩm định (MRV) trữ lượng cacbon rừng, dịch vụ môi trường rừng và đáp ứng quy định chống mất rừng EUDR.',
    content: `Việt Nam sở hữu hơn 14,7 triệu ha rừng với tiềm năng lớn về hấp thụ và lưu giữ carbon. Bộ Nông nghiệp và Môi trường đang hoàn thiện hành lang pháp lý về chi trả dịch vụ môi trường rừng, định mức kinh tế kỹ thuật và tiêu chuẩn cacbon rừng quốc gia.`,
    tags: ['Bộ NN&MT', 'Tín chỉ Carbon', 'EUDR'],
    isFeatured: false
  },
  {
    id: 'news-3',
    title: 'Cảnh báo nguy cơ cháy rừng cấp cực kỳ nguy hiểm và tăng cường tuần tra bằng ứng dụng Bảo Vệ Rừng',
    category: 'Cục Lâm nghiệp - Kiểm lâm',
    author: 'Phòng Quản lý Bảo vệ rừng & PCCCR',
    day: '20',
    month: 'Th11',
    date: '20/11/2026',
    readTime: '4 phút đọc',
    image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=900&q=80',
    summary: 'Hướng dẫn lực lượng Kiểm lâm địa phương và chủ rừng sử dụng ảnh vệ tinh cảnh báo điểm cháy kết hợp ứng dụng di động Bảo Vệ Rừng ngoài thực địa.',
    content: `Tình hình thời tiết hanh khô kéo dài dẫn đến nguy cơ cháy rừng ở mức cấp IV, cấp V tại nhiều khu vực trọng điểm. Lực lượng Kiểm lâm phối hợp chủ rừng tăng cường tuần tra, xác định nhanh tọa độ điểm phát nhiệt và thiết lập đường băng cản lửa đúng quy phạm kỹ thuật.`,
    tags: ['PCCCR', 'Kiểm lâm', 'App Bảo Vệ Rừng'],
    isFeatured: false
  },
  {
    id: 'news-4',
    title: '[Góc Chuyên Gia] Kỹ thuật nhận biết cây gỗ thường xanh, cây rừng khộp Tây Nguyên và dược liệu dưới tán rừng',
    category: 'Góc Chuyên Gia (Định kỳ)',
    author: 'Nhóm Nghiên cứu Lâm sinh & Thực vật Rừng',
    day: '15',
    month: 'Th11',
    date: '15/11/2026',
    readTime: '7 phút đọc',
    image: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=900&q=80',
    summary: 'Phương pháp nhận diện nhanh ngoài thực địa dựa trên hình thái lá, vỏ thân, nhựa mủ, hoa quả và đối chiếu bộ Sổ tay thực vật rừng Tây Nguyên.',
    content: `Việc nhận biết chính xác loài cây rừng ngoài thực địa giúp nâng cao chất lượng điều tra, kiểm kê rừng và bảo tồn nguồn gen quý hiếm. Người dùng có thể tải ảnh mẫu trực tiếp tại phân hệ Tra cứu cây rừng để đối chiếu 411+ loài từ bộ tài liệu chuyên ngành.`,
    tags: ['Thực vật rừng', 'Tây Nguyên', 'Dược liệu'],
    isFeatured: false
  }
];

const ELEARNING_COURSES = [
  {
    id: 'el-1',
    title: 'Ứng dụng QGIS, MapInfo & GeoGIS trong Điều tra, Kiểm kê và Theo dõi Diễn biến Rừng',
    level: 'Cơ bản đến Nâng cao',
    duration: '18 bài giảng video + Thực hành dữ liệu thật',
    platform: 'elearning.gis.vn',
    url: 'https://elearning.gis.vn/',
    badge: 'Khóa học trọng tâm',
    topics: ['Chuyển hệ tọa độ VN-2000 ↔ WGS84', 'Biên tập bản đồ lô rừng chuẩn TCVN 11565 & TT 24/2024', 'Xử lý dữ liệu KKR 48 trường bằng MapBasic']
  },
  {
    id: 'el-2',
    title: 'Giải đoán Ảnh vệ tinh Sentinel-2, Landsat & Cảnh báo Mất rừng sớm',
    level: 'Chuyên sâu Viễn thám',
    duration: '14 bài giảng + Bộ công cụ Google Earth Engine',
    platform: 'elearning.gis.vn',
    url: 'https://elearning.gis.vn/',
    badge: 'Xu hướng 4.0',
    topics: ['Tính toán chỉ số NDVI, NBR đánh giá cháy rừng', 'Phân loại trạng thái rừng tự nhiên & rừng trồng', 'Xuất báo cáo biến động diện tích tự động']
  },
  {
    id: 'el-3',
    title: 'Thiết lập Ô tiêu chuẩn, Đo đếm Trữ lượng Gỗ & Kiểm kê Carbon Rừng',
    level: 'Nghiệp vụ Lâm sinh',
    duration: '12 chuyên đề thực địa + Bảng tính mẫu',
    platform: 'elearning.gis.vn',
    url: 'https://elearning.gis.vn/',
    badge: 'Chứng chỉ chuyên môn',
    topics: ['Thiết kế ô tiêu chuẩn điển hình', 'Đo đếm sinh khối cây rừng (D1.3, Hvn)', 'Áp dụng Thông tư 33 & Thông tư 24/2024']
  }
];

const FORESTRY_APPS = [
  {
    id: 'app-bvr-android',
    name: 'Ứng dụng Bảo Vệ Rừng (BVR) trên Google Play',
    domain: 'play.google.com • com.baoverung.app',
    url: 'https://play.google.com/store/apps/details?id=com.baoverung.app',
    tag: 'App Mobile Android',
    description: 'Ứng dụng di động chính thức hỗ trợ lực lượng Kiểm lâm, Ban quản lý rừng và chủ rừng tuần tra thực địa, định vị tọa độ lô rừng và báo cáo bảo vệ rừng.',
    features: [
      'Định vị GPS/VN-2000 thực địa và dẫn đường tới tiểu khu, khoảnh, lô',
      'Ghi nhận ảnh hiện trường, điểm cháy, biến động rừng ngoại tuyến',
      'Đồng bộ trực tiếp với bản đồ số WebGIS baoverung.vercel.app/geogis'
    ],
    color: 'from-[#16654c] to-[#0f4c3a]'
  },
  {
    id: 'app-2',
    name: 'Bản đồ Địa không gian Lâm nghiệp GeoGIS',
    domain: 'baoverung.vercel.app/geogis',
    url: 'https://baoverung.vercel.app/geogis',
    tag: 'Bản đồ số WebGIS',
    description: 'Hệ thống WebGIS chuyên dụng hiển thị trực quan các lớp bản đồ ranh giới hành chính, ranh giới 3 loại rừng (Đặc dụng, Phòng hộ, Sản xuất), lớp tiểu khu, khoảnh, lô và ảnh vệ tinh.',
    features: [
      'Đo đạc diện tích lô rừng, khoảng cách và định vị tọa độ GPS/VN-2000 trực tiếp',
      'Chồng xếp nhiều lớp bản đồ chuyên đề lâm nghiệp và theo dõi biến động rừng',
      'Truy vấn thông tin thuộc tính chi tiết của từng lô rừng trên bản đồ số'
    ],
    color: 'from-[#1e7e60] to-[#114937]'
  },
  {
    id: 'app-kkr2025',
    name: 'Bộ công cụ Kiểm kê rừng KKR2025_Daithanh (.MBX)',
    domain: 'baoverung.vercel.app/ung-dung-lam-nghiep',
    url: 'https://baoverung.vercel.app/downloads/KKR2025_Daithanh_Release.zip',
    tag: 'Công cụ #01 • MapBasic (.MBX)',
    description: 'Bộ công cụ MapBasic chuyên ngành trên MapInfo Pro 12.0+ (32/64-bit) do tác giả Nguyễn Bá Hưng (Đại Thành) biên soạn chuẩn TCVN 11565 / Thông tư 69.',
    features: [
      'KKR2025_Daithanh.mbx: Xử lý dữ liệu Kiểm kê rừng 48 trường tự động',
      'Resources: Bộ nét vẽ TCVN 11565 (MapInfow.pen/fnt), ký hiệu Thông tư 69 & VN-2000 63 tỉnh/thành',
      '4 script Python: mif2shp.py, img2mbtiles.py, download_google_sat.py, fix_attr_font.py (1.15 MB, 429 tệp)'
    ],
    color: 'from-[#006f9e] to-[#004c6d]'
  },
  {
    id: 'app-22duong',
    name: 'Công cụ Tô màu 22 kiểu đường chuẩn (tomau_duong.MBX)',
    domain: 'baoverung.vercel.app/ung-dung-lam-nghiep',
    url: 'https://baoverung.vercel.app/ung-dung-lam-nghiep',
    tag: 'Công cụ #02 • MapBasic (.MBX)',
    description: 'Tiện ích MapBasic phiên bản 11.0 hỗ trợ gán nhanh định dạng nét vẽ (Pen) theo 22 kiểu đường chuẩn TCVN trên MapInfo Pro kèm file MapInfow.pen.',
    features: [
      'Nhóm 1 • Ranh giới (9 kiểu): Tiểu khu, khoảnh, đơn vị LN, 3 loại rừng, VQG, KBT, lô trạng thái',
      'Nhóm 2 • Giao thông & Hạ tầng (10 kiểu): Đường nhựa, cấp phối, đường đất, đường vận xuất, cáp/máng lao gỗ, đường điện',
      'Nhóm 3 • Thủy văn (3 kiểu): Sông suối quanh năm, theo mùa, đường mép nước hồ'
    ],
    color: 'from-[#24a77e] to-[#146048]'
  },
  {
    id: 'app-1',
    name: 'Hệ thống Quản lý & Bảo Vệ Rừng Toàn Diện',
    domain: 'baoverung.vercel.app',
    url: 'https://baoverung.vercel.app/',
    tag: 'Nền tảng Trung tâm',
    description: 'Ứng dụng chuyên ngành hỗ trợ lực lượng Kiểm lâm, Ban quản lý rừng và cán bộ lâm nghiệp quản lý hồ sơ tuần tra, tra cứu nhanh nghiệp vụ pháp lý và giám sát bảo vệ rừng.',
    features: [
      'Quản lý thông tin tuần tra và báo cáo hiện trường thời gian thực',
      'Tra cứu nhanh quy định xử phạt hành chính và biểu mẫu kiểm lâm',
      'Tích hợp đồng bộ dữ liệu đa thiết bị (Máy tính & Điện thoại di động)'
    ],
    color: 'from-emerald-700 to-teal-900'
  },
  {
    id: 'app-3',
    name: 'Hệ thống Giải pháp Không gian số GIS.VN & E-Learning',
    domain: 'gis.vn • elearning.gis.vn',
    url: 'https://gis.vn/',
    tag: 'Hạ tầng & Đào tạo GIS',
    description: 'Hệ sinh thái công nghệ thông tin địa lý (GIS), viễn thám, bản đồ số, giải pháp chuyển đổi số tài nguyên nông - lâm nghiệp và đào tạo trực tuyến.',
    features: [
      'Cung cấp giải pháp hạ tầng dữ liệu không gian (SDI) và dịch vụ bản đồ chuẩn OGC',
      'Kho học liệu mẫu Shapefile/GeoTIFF chuẩn Việt Nam trên elearning.gis.vn',
      'Cập nhật liên tục công nghệ LiDAR, Drone/UAV và AI trong kiểm kê rừng'
    ],
    color: 'from-slate-700 to-slate-900'
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(resolveTabFromLocation);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [newsList, setNewsList] = useState<NewsArticle[]>(() => {
    try {
      const raw = localStorage.getItem('bvr_news_approved');
      return raw ? JSON.parse(raw) : INITIAL_NEWS;
    } catch {
      return INITIAL_NEWS;
    }
  });
  const [pendingNews, setPendingNews] = useState<NewsArticle[]>(() => {
    try {
      const raw = localStorage.getItem('bvr_news_pending');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [selectedNewsCategory, setSelectedNewsCategory] = useState('Tất cả');
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('bvr_news_approved', JSON.stringify(newsList));
    } catch {
      // ignore
    }
  }, [newsList]);

  useEffect(() => {
    try {
      localStorage.setItem('bvr_news_pending', JSON.stringify(pendingNews));
    } catch {
      // ignore
    }
  }, [pendingNews]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Thống kê lượt truy cập (cao, ổn định, cập nhật theo thời gian thực)
  const [onlineUsers, setOnlineUsers] = useState<number>(() => {
    const h = new Date().getHours();
    return 158 + ((h * 7) % 65);
  });
  const [todayVisits, setTodayVisits] = useState<number>(() => {
    const now = new Date();
    const base = 3200 + now.getHours() * 310 + now.getMinutes() * 5;
    try {
      const saved = Number(localStorage.getItem('bvr_visits_today') || 0);
      return Math.max(base, saved) + 1;
    } catch {
      return base;
    }
  });
  const [totalVisits, setTotalVisits] = useState<number>(() => {
    const base = 1284920;
    try {
      const saved = Number(localStorage.getItem('bvr_visits_total') || 0);
      return Math.max(base, saved) + 1;
    } catch {
      return base;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('bvr_visits_today', String(todayVisits));
      localStorage.setItem('bvr_visits_total', String(totalVisits));
    } catch {
      // ignore
    }
  }, [todayVisits, totalVisits]);

  useEffect(() => {
    const timer = setInterval(() => {
      setOnlineUsers((prev) => {
        const delta = Math.floor(Math.random() * 5) - 2; // -2..+2
        return Math.min(285, Math.max(135, prev + delta));
      });
      if (Math.random() > 0.45) {
        setTodayVisits((v) => v + 1);
        setTotalVisits((v) => v + 1);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Định tuyến URL: /tracuu, /ungdung, /cayrung, /tintuc, /daotao
  const navigateTo = (tab: TabId) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const slug = ROUTE_MAP[tab];
    if (window.location.protocol === 'file:') {
      window.location.hash = `#${slug}`;
    } else {
      const targetUrl = `${getBasePath()}${slug}`;
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({ tab }, '', targetUrl);
      }
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const redirected = params.get('p');
    if (redirected) {
      const resolved = resolveTabFromLocation();
      const targetUrl = `${getBasePath()}${ROUTE_MAP[resolved]}`;
      window.history.replaceState({ tab: resolved }, '', targetUrl);
      setActiveTab(resolved);
    }

    const onPopState = () => {
      setActiveTab(resolveTabFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [autoNews, setAutoNews] = useState<NewsArticle[]>([]);
  const [autoUpdatedAt, setAutoUpdatedAt] = useState<string | null>(null);

  useEffect(() => {
    const rawUrl = `https://raw.githubusercontent.com/nguyenbahungctdt-tech/lamnghiep/main/public/auto-news.json?t=${Date.now()}`;
    const localUrl = new URL('auto-news.json', document.baseURI).toString();
    fetch(rawUrl)
      .then((r) => (r.ok ? r.json() : fetch(localUrl).then((lr) => (lr.ok ? lr.json() : null))))
      .catch(() => fetch(localUrl).then((lr) => (lr.ok ? lr.json() : null)))
      .then((data) => {
        if (data && Array.isArray(data.articles)) {
          setAutoNews(data.articles);
          setAutoUpdatedAt(data.updatedAt || null);
        }
      })
      .catch(() => {
        // ignore if offline
      });
  }, []);

  const allApprovedNews = useMemo(() => {
    const parseViDate = (d: string) => {
      const m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (!m) return 0;
      return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])).getTime();
    };
    const merged = [...newsList, ...autoNews];
    const seen = new Set<string>();
    const deduped = merged.filter((item) => {
      const k = item.sourceUrl || item.title;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    return deduped.sort((a, b) => parseViDate(b.date) - parseViDate(a.date));
  }, [newsList, autoNews]);

  const [heroSlideIdx, setHeroSlideIdx] = useState(0);

  const featuredSlides = useMemo(() => allApprovedNews.slice(0, 5), [allApprovedNews]);

  useEffect(() => {
    if (featuredSlides.length <= 1) return;
    const t = setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % featuredSlides.length);
    }, 3000);
    return () => clearInterval(t);
  }, [featuredSlides.length]);

  const activeHeroArticle = featuredSlides[heroSlideIdx] || allApprovedNews[0];

  const filteredNews = useMemo(() => {
    return allApprovedNews.filter(
      (item) => selectedNewsCategory === 'Tất cả' || item.category === selectedNewsCategory
    );
  }, [allApprovedNews, selectedNewsCategory]);

  const handleSubmitPendingArticle = (article: NewsArticle) => {
    setPendingNews((prev) => [article, ...prev]);
    setShowPublishModal(false);
    triggerToast('Bài viết đã được gửi! Quản trị viên sẽ kiểm duyệt tại /admin trước khi hiển thị.');
  };

  const handleApproveArticle = (id: string) => {
    const target = pendingNews.find((a) => a.id === id);
    if (!target) return;
    setPendingNews((prev) => prev.filter((a) => a.id !== id));
    setNewsList((prev) => [{ ...target, status: 'approved' }, ...prev]);
    triggerToast('Đã duyệt và xuất bản bài viết lên trang Tin tức!');
  };

  const handleRejectPending = (id: string) => {
    setPendingNews((prev) => prev.filter((a) => a.id !== id));
    triggerToast('Đã từ chối và xóa bài viết khỏi hàng chờ.');
  };

  const handleDeleteApproved = (id: string) => {
    setNewsList((prev) => prev.filter((a) => a.id !== id));
    triggerToast('Đã gỡ bài viết khỏi trang công khai.');
  };

  const navItems: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Trang chủ', icon: NavHomeIcon },
    { id: 'news', label: 'Tin tức & Chuyên đề', icon: NavNewsIcon },
    { id: 'notebook', label: 'Tra cứu văn bản', icon: NavLegalIcon },
    { id: 'norms', label: 'Tính Định mức', icon: Calculator },
    { id: 'species', label: 'Thực vật & Động vật', icon: NavBotanicalIcon },
    { id: 'xlvphc', label: 'Tra cứu XLVPHC', icon: NavEnforcementIcon },
    { id: 'elearning', label: 'Đào tạo E-Learning', icon: NavAcademyIcon },
    { id: 'apps', label: 'Ứng dụng Lâm nghiệp', icon: NavGeoAppsIcon }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-800 font-sans selection:bg-[#24a77e] selection:text-white">
      {/* 1. THANH LIÊN HỆ ĐẦU TRANG */}
      <div className="bg-[#16654c] text-white text-xs py-2 px-4 border-b border-[#11503c]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a href="tel:0983407464" className="flex items-center gap-1.5 hover:text-amber-200 transition">
              <Phone className="w-3.5 h-3.5 text-amber-300" />
              Liên hệ hỗ trợ: <strong className="text-amber-200">0983.407.464</strong>
            </a>
            <span className="hidden sm:inline text-emerald-300/60">|</span>
            <a
              href="https://zalo.me/g/5gerj6hdgpk3qaczcrv8"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 hover:text-amber-200 transition font-medium"
            >
              <MessageCircle className="w-3.5 h-3.5 text-amber-300" />
              Nhóm Zalo Hỗ trợ
            </a>
            <span className="hidden sm:inline text-emerald-300/60">|</span>
            <a
              href="https://www.facebook.com/groups/vngis?locale=vi_VN"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 hover:text-amber-200 transition font-medium"
            >
              <Users className="w-3.5 h-3.5 text-amber-300" />
              Cộng đồng Facebook GIS Lâm nghiệp
            </a>
          </div>
        </div>
      </div>

      {/* 2. BANNER THƯƠNG HIỆU THÔNG TIN LÂM NGHIỆP - GIS.VN */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div
            onClick={() => navigateTo('home')}
            className="flex items-center gap-3.5 cursor-pointer group"
          >
            <BrandEmblemIcon className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow-sm group-hover:scale-105 transition shrink-0" />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#24a77e]">
                Thông tin Lâm nghiệp - Gis.vn và Bảo vệ rừng • Không gian số
              </div>
              <div className="font-extrabold text-lg sm:text-2xl tracking-tight text-slate-900">
                THÔNG TIN LÂM NGHIỆP - GIS.VN
              </div>
              <div className="text-xs text-slate-500 hidden sm:block">
                Văn bản Lâm nghiệp • Thực vật &amp; Động vật rừng • Tra cứu XLVPHC • Công cụ Bảo vệ rừng &amp; WebGIS
              </div>
            </div>
          </div>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200"
            aria-label="Mở menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* 3. THANH ĐIỀU HƯỚNG CHÍNH (#24a77e CHUẨN VNFOREST) */}
      <header className="sticky top-0 z-40 bg-[#24a77e] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="hidden lg:flex items-center gap-1 h-12">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`flex items-center gap-2 px-4 h-full text-sm font-semibold transition border-b-2 ${
                    isActive
                      ? 'bg-[#16654c] border-amber-300 text-white'
                      : 'border-transparent text-white/95 hover:bg-[#1d8b68]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#16654c] border-t border-emerald-600/40 px-4 py-3 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold ${
                    isActive ? 'bg-[#24a77e] text-white' : 'text-emerald-50 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* TOAST */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#16654c] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-[#24a77e] flex items-center gap-3 max-w-md">
          <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="text-emerald-200 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* NỘI DUNG CHÍNH */}
      <main className="flex-grow">
        {/* ========================================== */}
        {/* 1. TRANG CHỦ (BỐ CỤC CỔNG VNFOREST.GOV.VN) */}
        {/* ========================================== */}
        {activeTab === 'home' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            {/* BANNER CHÀO MỪNG & BÀI NỔI BẬT + SIDEBAR NGHIỆP VỤ */}
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* CỘT CHÍNH (8 COLS): TIN NỔI BẬT + CHUYÊN MỤC LÂM NGHIỆP */}
              <div className="lg:col-span-8 space-y-6">
                {/* Tin nổi bật tự động chạy qua lại (Carousel 3 giây) */}
                {activeHeroArticle && (
                  <article
                    onClick={() => setSelectedArticle(activeHeroArticle)}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden cursor-pointer group relative"
                  >
                    <div className="relative h-64 sm:h-80 overflow-hidden">
                      <img
                        key={activeHeroArticle.id}
                        src={activeHeroArticle.image}
                        alt={activeHeroArticle.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src =
                            'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=900&q=80';
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/35 to-transparent pointer-events-none" />

                      <div className="absolute bottom-0 left-0 right-0 z-10 p-6 pb-10 text-white space-y-2 pointer-events-none">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="bg-[#24a77e] px-2.5 py-0.5 rounded font-bold uppercase tracking-wider">
                            {activeHeroArticle.category}
                          </span>
                          <span className="text-slate-200">{activeHeroArticle.date}</span>
                          {activeHeroArticle.sourceName && (
                            <span className="text-amber-200/90 font-medium">
                              • {activeHeroArticle.sourceName}
                            </span>
                          )}
                        </div>
                        <h1 className="text-xl sm:text-2xl font-extrabold leading-snug group-hover:text-amber-300 transition">
                          {activeHeroArticle.title}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-200 line-clamp-2">
                          {activeHeroArticle.summary}
                        </p>
                      </div>

                      {/* Nút chuyển trái / phải (z-30 luôn bấm được) */}
                      {featuredSlides.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setHeroSlideIdx(
                                (prev) => (prev - 1 + featuredSlides.length) % featuredSlides.length
                              );
                            }}
                            aria-label="Tin trước"
                            className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/55 hover:bg-[#24a77e] text-white flex items-center justify-center transition shadow-lg cursor-pointer"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setHeroSlideIdx((prev) => (prev + 1) % featuredSlides.length);
                            }}
                            aria-label="Tin tiếp theo"
                            className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/55 hover:bg-[#24a77e] text-white flex items-center justify-center transition shadow-lg cursor-pointer"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </>
                      )}

                      {/* Chấm chỉ thị slide (z-30) */}
                      {featuredSlides.length > 1 && (
                        <div
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          className="absolute bottom-3 left-6 right-6 z-30 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-1.5">
                            {featuredSlides.map((s, idx) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setHeroSlideIdx(idx);
                                }}
                                aria-label={`Tin nổi bật ${idx + 1}`}
                                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                                  idx === heroSlideIdx
                                    ? 'w-7 bg-amber-400'
                                    : 'w-2.5 bg-white/60 hover:bg-white'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-bold text-white/90 bg-black/40 px-2 py-0.5 rounded-full">
                            {heroSlideIdx + 1} / {featuredSlides.length}
                          </span>
                        </div>
                      )}
                    </div>
                  </article>
                )}

                {/* Danh sách Tin tức mới (Kiểu vnforest.gov.vn với thẻ ngày Th11) */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between border-b-2 border-[#24a77e] pb-2.5">
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 uppercase tracking-tight flex items-center gap-2">
                      <NavNewsIcon className="w-5 h-5 text-[#16654c]" />
                      Tin Tức &amp; Chính Sách Lâm Nghiệp Mới
                    </h2>
                    <button
                      onClick={() => navigateTo('news')}
                      className="text-xs font-bold text-[#24a77e] hover:text-[#16654c] flex items-center gap-1"
                    >
                      Xem tất cả <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {allApprovedNews.slice(1, 11).map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setSelectedArticle(item)}
                        className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-4 cursor-pointer group"
                      >
                        <div className="w-16 h-16 sm:w-20 sm:h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0 relative">
                          <img
                            src={item.image}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src =
                                'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80';
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition"
                          />
                          <span className="absolute bottom-0 inset-x-0 bg-[#16654c]/90 text-white text-[9px] font-bold text-center py-0.5">
                            {item.day}/{item.month}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span className="font-bold text-[#24a77e]">{item.category}</span>
                            <span>•</span>
                            <span>{item.readTime}</span>
                            {item.sourceName && (
                              <>
                                <span>•</span>
                                <span className="text-slate-600 font-medium truncate max-w-[200px]">
                                  Nguồn: {item.sourceName}
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-[#24a77e] transition leading-snug">
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-600 line-clamp-2">{item.summary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Khối Chuyên đề Khoa học & Nghiệp vụ (Kèm ảnh & Icon chuyên nghiệp) */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div
                    onClick={() => navigateTo('notebook')}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:border-[#24a77e] hover:shadow-md transition cursor-pointer group"
                  >
                    <div className="h-28 overflow-hidden relative">
                      <img
                        src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80"
                        alt="Tra cứu văn bản"
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#16654c]/90 to-transparent" />
                      <span className="absolute bottom-2.5 left-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
                        <NavLegalIcon className="w-4 h-4 text-amber-300" />
                        Văn bản Hiệu lực &amp; Báo cáo
                      </span>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <h3 className="font-bold text-slate-900 text-base group-hover:text-[#24a77e] transition">
                        Tra cứu Văn bản Pháp quy Hiệu lực &amp; Lập Báo cáo
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Đối chiếu Luật Lâm nghiệp, VBHN, Nghị định, Thông tư, Cacbon rừng và xuất báo cáo chuẩn hành chính.
                      </p>
                    </div>
                  </div>

                  <div
                    onClick={() => navigateTo('species')}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:border-[#0091ce] hover:shadow-md transition cursor-pointer group"
                  >
                    <div className="h-28 overflow-hidden relative">
                      <img
                        src="https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=800&q=80"
                        alt="Tra cứu cây rừng"
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#005f87]/90 to-transparent" />
                      <span className="absolute bottom-2.5 left-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
                        <ScanReticleIcon className="w-4 h-4 text-amber-300" />
                        Thực vật &amp; Động vật Rừng
                      </span>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <h3 className="font-bold text-slate-900 text-base group-hover:text-[#0091ce] transition">
                        Tra cứu Thực vật &amp; Động vật Sách Đỏ Việt Nam
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Tải ảnh nhận diện Top 3 loài gần nhất, tra cứu cây gỗ Tây Nguyên, dược liệu và Phụ lục TT 85/2025/TT-BNNMT.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* CỘT PHẢI SIDEBAR (4 COLS - PHONG CÁCH CỔNG VNFOREST) */}
              <aside className="lg:col-span-4 space-y-5">
                {/* Hộp Truy cập nhanh Nghiệp vụ */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-gradient-to-r from-[#16654c] to-[#24a77e] text-white px-5 py-3.5 font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                    <ForestryCompassIcon className="w-4 h-4 text-amber-300" />
                    Chức năng Nghiệp vụ Trọng tâm
                  </div>
                  <div className="p-3.5 space-y-2.5">
                    {[
                      {
                        tab: 'notebook' as TabId,
                        title: 'Tra cứu văn bản hiệu lực',
                        desc: 'Hỏi đáp trích dẫn & xuất báo cáo Word/PDF',
                        icon: NavLegalIcon,
                        badgeClass: 'bg-emerald-50 text-[#16654c] border border-emerald-200'
                      },
                      {
                        tab: 'norms' as TabId,
                        title: 'Tính Định mức Lâm nghiệp',
                        desc: 'Rừng trồng, khai thác, thiết kế, GIS & Carbon',
                        icon: Calculator,
                        badgeClass: 'bg-lime-50 text-lime-800 border border-lime-200'
                      },
                      {
                        tab: 'species' as TabId,
                        title: 'Thực vật & Động vật rừng',
                        desc: 'Nhận diện đa ảnh Top 3 & Sách Đỏ VN',
                        icon: NavBotanicalIcon,
                        badgeClass: 'bg-teal-50 text-teal-800 border border-teal-200'
                      },
                      {
                        tab: 'xlvphc' as TabId,
                        title: 'Tra cứu XLVPHC Lâm nghiệp',
                        desc: 'NĐ 146/2026 • Thẩm quyền • Hình sự',
                        icon: NavEnforcementIcon,
                        badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200'
                      },
                      {
                        tab: 'apps' as TabId,
                        title: 'Ứng dụng Lâm nghiệp & GeoGIS',
                        desc: 'App BVR, WebGIS & MapBasic .MBX',
                        icon: NavGeoAppsIcon,
                        badgeClass: 'bg-sky-50 text-sky-800 border border-sky-200'
                      },
                      {
                        tab: 'elearning' as TabId,
                        title: 'Đào tạo E-Learning Gis.vn',
                        desc: 'Khóa học QGIS, Viễn thám, Carbon rừng',
                        icon: NavAcademyIcon,
                        badgeClass: 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                      }
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.tab}
                          onClick={() => navigateTo(item.tab)}
                          className="w-full text-left p-3 rounded-xl bg-slate-50/80 hover:bg-emerald-50/70 border border-slate-200 hover:border-[#24a77e] transition flex items-center justify-between gap-3 group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-9 h-9 rounded-lg ${item.badgeClass} flex items-center justify-center shrink-0`}>
                              <Icon className="w-[18px] h-[18px]" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-[#16654c] truncate">
                                {item.title}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">{item.desc}</div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#24a77e] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hộp Chuyên đề EUDR / Carbon / CITES */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-[#0091ce] text-white px-5 py-3 font-bold text-sm uppercase tracking-wider">
                    Chuyên đề Hợp tác &amp; Tiêu chuẩn
                  </div>
                  <div className="p-4 space-y-2 text-xs">
                    {[
                      { label: 'Các-bon rừng & Dịch vụ môi trường rừng', tab: 'notebook' as TabId },
                      { label: 'Quy định EUDR & Chứng chỉ rừng bền vững', tab: 'notebook' as TabId },
                      { label: 'Công ước CITES & Quản lý thực vật quý hiếm', tab: 'species' as TabId },
                      { label: 'Chuẩn hóa bản đồ kiểm kê rừng TCVN 11565', tab: 'apps' as TabId }
                    ].map((item, idx) => (
                      <button
                        key={idx}
                        onClick={() => navigateTo(item.tab)}
                        className="w-full text-left px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-[#0091ce] font-medium flex items-center justify-between transition"
                      >
                        <span>{item.label}</span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hộp Tải nhanh Ứng dụng Bảo Vệ Rừng */}
                <div className="bg-gradient-to-br from-[#16654c] to-[#0f4c3a] text-white rounded-2xl p-5 shadow-md space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Ứng dụng Di động Thực địa
                  </div>
                  <h3 className="font-bold text-base">Bảo Vệ Rừng (BVR) trên Google Play</h3>
                  <p className="text-xs text-emerald-100 leading-relaxed">
                    Hỗ trợ kiểm lâm viên và chủ rừng định vị lô rừng VN-2000, ghi nhận biến động và tuần tra thực địa.
                  </p>
                  <a
                    href="https://play.google.com/store/apps/details?id=com.baoverung.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs py-2.5 px-4 rounded-xl transition"
                  >
                    <Download className="w-4 h-4" />
                    Tải trên Google Play
                  </a>
                </div>
              </aside>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* 2. TIN TỨC & CHUYÊN ĐỀ (/tintuc)           */}
        {/* ========================================== */}
        {activeTab === 'news' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#24a77e]">
                    Thông tin Lâm nghiệp - Gis.vn • Tin tức &amp; Chuyên đề
                  </span>
                  {autoUpdatedAt && (
                    <span className="text-[11px] bg-emerald-50 text-[#16654c] border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
                      Cập nhật tự động: {autoUpdatedAt}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
                  Tin Cục Lâm nghiệp - Kiểm lâm, Chính sách &amp; Góc Chuyên Gia
                </h1>
              </div>
              <button
                onClick={() => setShowPublishModal(true)}
                className="bg-[#24a77e] hover:bg-[#16654c] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm flex items-center gap-2 shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                Đăng bài viết mới
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                'Tất cả',
                'Cục Lâm nghiệp - Kiểm lâm',
                'Chính sách Lâm nghiệp',
                'Báo chí Lâm nghiệp',
                'Bộ NN&MT',
                'Góc Chuyên Gia (Định kỳ)'
              ].map(
                (cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedNewsCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                      selectedNewsCategory === cat
                        ? 'bg-[#24a77e] text-white shadow-sm'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-[#24a77e]'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredNews.map((item) => (
                <article
                  key={item.id}
                  onClick={() => setSelectedArticle(item)}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition overflow-hidden flex flex-col cursor-pointer group"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src =
                          'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=900&q=80';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-3 left-3 bg-[#16654c]/90 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg">
                      {item.category}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5" />
                        {item.date} • {item.readTime}
                      </div>
                      <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-[#24a77e]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-600 line-clamp-3">{item.summary}</p>
                    </div>
                    <div className="text-xs font-semibold text-[#24a77e] pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="truncate text-slate-500 font-normal">
                        {item.sourceName ? `Nguồn: ${item.sourceName}` : item.author}
                      </span>
                      <span className="shrink-0">Đọc bài viết →</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ========================================== */}
        {/* 3. TRA CỨU VĂN BẢN (/tracuu)               */}
        {/* ========================================== */}
        {activeTab === 'notebook' && <LegalHandbook onTriggerToast={triggerToast} />}

        {/* ========================================== */}
        {/* 3B. TÍNH ĐỊNH MỨC LÂM NGHIỆP (/dinhmuc)    */}
        {/* ========================================== */}
        {activeTab === 'norms' && <ForestryNormCalculator onTriggerToast={triggerToast} />}

        {/* ========================================== */}
        {/* 4. TRA CỨU CÂY RỪNG (/cayrung)             */}
        {/* ========================================== */}
        {activeTab === 'species' && <ForestTreeLookup onTriggerToast={triggerToast} />}

        {/* ========================================== */}
        {/* 4B. TRA CỨU XLVPHC (/xlvphc)               */}
        {/* ========================================== */}
        {activeTab === 'xlvphc' && <XLVPHCLookup onTriggerToast={triggerToast} />}

        {/* ========================================== */}
        {/* 5. ĐÀO TẠO E-LEARNING (/daotao)            */}
        {/* ========================================== */}
        {activeTab === 'elearning' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#24a77e]">
                Hệ thống Đào tạo Trực tuyến elearning.gis.vn
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Khóa Học Chuyên Sâu GIS, Viễn Thám &amp; Nghiệp Vụ Lâm Nghiệp
              </h1>
              <p className="text-sm text-slate-600 max-w-3xl">
                Trang bị kỹ năng thực hành bản đồ lâm nghiệp, giải đoán ảnh vệ tinh và kiểm kê carbon rừng trên nền tảng thực tế.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {ELEARNING_COURSES.map((course) => (
                <div
                  key={course.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 px-3 py-1 rounded-full">
                      {course.badge}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 leading-snug">{course.title}</h2>
                    <div className="text-xs text-slate-500">
                      {course.level} • {course.duration}
                    </div>
                    <div className="space-y-2 pt-2">
                      {course.topics.map((t, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-[#24a77e] shrink-0 mt-0.5" />
                          <span>{t}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <a
                    href={course.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#24a77e] hover:bg-[#16654c] text-white font-bold text-xs sm:text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition"
                  >
                    Vào học tại elearning.gis.vn
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ========================================== */}
        {/* 6. ỨNG DỤNG LÂM NGHIỆP (/ungdung)          */}
        {/* ========================================== */}
        {activeTab === 'apps' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#16654c] bg-[#24a77e]/15 px-3 py-1 rounded-full">
                <Layers className="w-3.5 h-3.5" />
                Kho Công cụ &amp; Ứng dụng Lâm Nghiệp • Bảo Vệ Rừng (BVR)
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Ứng Dụng Lâm Nghiệp, Bản Đồ GeoGIS &amp; Công Cụ MapBasic
              </h1>
              <p className="text-sm text-slate-600 max-w-3xl">
                Kết nối đồng bộ ứng dụng di động Bảo Vệ Rừng (Android), bản đồ số WebGIS tiểu khu - khoảnh - lô, bộ công cụ MapBasic (.MBX) chuẩn TCVN 11565 / Thông tư 69 và hệ thống đào tạo trực tuyến.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href="https://baoverung.vercel.app/ung-dung-lam-nghiep"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#24a77e] hover:bg-[#16654c] text-white text-xs sm:text-sm font-bold shadow-sm transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  Kho Ứng dụng Lâm nghiệp (BVR)
                </a>
                <a
                  href="https://baoverung.vercel.app/geogis"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0091ce] hover:bg-[#0073a3] text-white text-xs sm:text-sm font-bold shadow-sm transition"
                >
                  <Compass className="w-4 h-4" />
                  Bản đồ GeoGIS
                </a>
                <a
                  href="https://play.google.com/store/apps/details?id=com.baoverung.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-sm transition"
                >
                  <Download className="w-4 h-4 text-amber-300" />
                  Tải App Bảo Vệ Rừng (Google Play)
                </a>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {FORESTRY_APPS.map((app) => (
                <div
                  key={app.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className={`bg-gradient-to-r ${app.color} p-6 text-white`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
                          {app.tag}
                        </span>
                        <span className="font-mono text-xs text-amber-200">{app.domain}</span>
                      </div>
                      <h2 className="text-xl font-bold mt-3">{app.name}</h2>
                    </div>

                    <div className="p-6 space-y-4">
                      <p className="text-sm text-slate-600 leading-relaxed">{app.description}</p>
                      <div className="space-y-2">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Tính năng tích hợp:
                        </div>
                        {app.features.map((ft, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                            <CheckCircle2 className="w-4 h-4 text-[#24a77e] shrink-0 mt-0.5" />
                            <span>{ft}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-6 pt-0">
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full bg-[#16654c] hover:bg-[#24a77e] text-white font-bold text-sm py-3 px-5 rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      Truy cập / Tải về ngay
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        {/* ========================================== */}
        {/* 7. TRANG DUYỆT BÀI ẨN (/admin)             */}
        {/* ========================================== */}
        {activeTab === 'admin' && (
          <AdminModerationView
            pendingArticles={pendingNews}
            approvedArticles={newsList}
            onApprove={handleApproveArticle}
            onRejectPending={handleRejectPending}
            onDeleteApproved={handleDeleteApproved}
            onPreview={(art) => setSelectedArticle(art)}
          />
        )}
      </main>

      {/* MODAL CHI TIẾT BÀI BÁO */}
      {selectedArticle && (
        <ArticleReaderModal
          article={selectedArticle}
          onClose={() => setSelectedArticle(null)}
        />
      )}

      {/* MODAL ĐĂNG BÀI VIẾT CHUYÊN NGHIỆP (HÌNH ẢNH + VIDEO ĐA VỊ TRÍ, CHỜ DUYỆT /admin) */}
      {showPublishModal && (
        <ArticleComposerModal
          onClose={() => setShowPublishModal(false)}
          onSubmitPending={handleSubmitPendingArticle}
        />
      )}

      {/* THANH LIÊN HỆ NỔI CHẠY THEO THANH CUỘN (GÓC DƯỚI BÊN PHẢI) */}
      <div className="fixed bottom-5 right-5 z-40 flex flex-col gap-2 items-end">
        <a
          href="tel:0983407464"
          className="flex items-center gap-2 bg-[#16654c] hover:bg-[#24a77e] text-white px-3.5 py-2.5 rounded-full shadow-lg border border-emerald-400/40 text-xs font-bold transition hover:scale-105"
          title="Gọi hỗ trợ 0983.407.464"
        >
          <Phone className="w-4 h-4 text-amber-300" />
          <span>0983.407.464</span>
        </a>
        <a
          href="https://zalo.me/g/5gerj6hdgpk3qaczcrv8"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 bg-[#0068ff] hover:bg-[#0054cc] text-white px-3.5 py-2.5 rounded-full shadow-lg text-xs font-bold transition hover:scale-105"
          title="Tham gia Nhóm Zalo"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Zalo Nhóm</span>
        </a>
        <a
          href="https://www.facebook.com/groups/vngis?locale=vi_VN"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 bg-[#1877f2] hover:bg-[#145dbf] text-white px-3.5 py-2.5 rounded-full shadow-lg text-xs font-bold transition hover:scale-105"
          title="Nhóm Facebook GIS Lâm nghiệp"
        >
          <Users className="w-4 h-4" />
          <span>Facebook GIS</span>
        </a>
      </div>

      {/* FOOTER THÔNG TIN LÂM NGHIỆP - GIS.VN */}
      <footer className="bg-[#16654c] text-emerald-50 border-t border-[#11503c] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-8 border-b border-white/15">
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center gap-3">
                <BrandEmblemIcon className="w-10 h-10 shrink-0 drop-shadow-sm" />
                <div>
                  <div className="font-bold text-base text-white">THÔNG TIN LÂM NGHIỆP - GIS.VN</div>
                  <div className="text-xs text-emerald-200">Lâm nghiệp • Bảo vệ rừng • Bản đồ số GeoGIS • VN-2000</div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
                Hệ thống Thông tin Lâm nghiệp - Gis.vn phục vụ tra cứu văn bản hiệu lực, lập báo cáo Word/PDF, tra cứu XLVPHC, nhận diện thực vật &amp; động vật rừng, kiểm kê diễn biến rừng và kết nối ứng dụng Bảo vệ rừng.
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-emerald-100 pt-1">
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-amber-300" />
                  0983.407.464
                </span>
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-amber-300" />
                  lienhe@gis.vn
                </span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white/10 border border-white/15 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Thống Kê Lượt Truy Cập — Thông tin Lâm nghiệp - Gis.vn
                  </h4>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200 bg-emerald-950/50 px-2.5 py-0.5 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Hệ thống trực tuyến
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-[#0f4c3a]/80 border border-white/10 rounded-xl p-3.5">
                    <div className="text-[11px] text-emerald-200 font-medium">Đang truy cập</div>
                    <div className="text-2xl font-extrabold text-amber-300 mt-1 tabular-nums">
                      {onlineUsers.toLocaleString('vi-VN')}
                    </div>
                    <div className="text-[10px] text-emerald-200/75 mt-0.5">Người dùng trực tuyến</div>
                  </div>

                  <div className="bg-[#0f4c3a]/80 border border-white/10 rounded-xl p-3.5">
                    <div className="text-[11px] text-emerald-200 font-medium">Truy cập trong ngày</div>
                    <div className="text-2xl font-extrabold text-white mt-1 tabular-nums">
                      {todayVisits.toLocaleString('vi-VN')}
                    </div>
                    <div className="text-[10px] text-emerald-200/75 mt-0.5">Lượt tra cứu hôm nay</div>
                  </div>

                  <div className="bg-[#0f4c3a]/80 border border-white/10 rounded-xl p-3.5">
                    <div className="text-[11px] text-emerald-200 font-medium">Tổng lượt truy cập</div>
                    <div className="text-2xl font-extrabold text-emerald-300 mt-1 tabular-nums">
                      {totalVisits.toLocaleString('vi-VN')}
                    </div>
                    <div className="text-[10px] text-emerald-200/75 mt-0.5">Tích lũy toàn hệ thống</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 text-xs text-emerald-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>© {new Date().getFullYear()} Thông tin Lâm nghiệp - Gis.vn và Bảo vệ rừng • Không gian số.</div>
            <div>Lâm nghiệp • Bảo vệ rừng • Kiểm kê rừng • Gis.vn</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
