export type LegalDomain = 'Lâm nghiệp' | 'Đất đai & Đất rừng' | 'PCCC, CNCH & Cháy rừng';
export type LegalDocType =
  | 'Luật / Bộ luật'
  | 'Văn bản hợp nhất (VBHN)'
  | 'Nghị định'
  | 'Thông tư'
  | 'Quyết định / NQ / CĐ';

export interface LegalDocItem {
  id: string;
  code: string;
  title: string;
  domain: LegalDomain;
  docType: LegalDocType;
  issueDate: string; // YYYY-MM-DD or ''
  effectiveDate: string; // YYYY-MM-DD or ''
  expireDate?: string; // YYYY-MM-DD if superseded at a milestone
  source: 'Cổng TTĐT Chính phủ' | 'Đa nguồn chính thống';
  officialUrl: string;
  summary: string;
  transitionalNote?: string;
  isNew2026?: boolean;
  kbMatchHint?: string; // keyword to match local notebook-kb.json file
}

export interface CoreLegalMetric {
  id: string;
  label: string;
  value: string;
  citation: string;
  detail: string;
}

export interface LegalLineageChain {
  id: string;
  title: string;
  subtitle: string;
  domain: LegalDomain;
  steps: { code: string; label: string; note: string }[];
}

export interface DossierDomainRule {
  id: string;
  name: string;
  domain: LegalDomain;
  preMilestone: string;
  postMilestone: string;
  milestoneDate: string;
  transitionRule: string;
  relatedCodes: string[];
  authority: string;
  dossiers: string[];
  steps: string[];
  riskNote: string;
}

const cpSearch = (code: string) =>
  `https://vanban.chinhphu.vn/?pageid=27160&search=${encodeURIComponent(code)}`;

const d = (
  id: string,
  code: string,
  title: string,
  domain: LegalDomain,
  docType: LegalDocType,
  issueDate: string,
  effectiveDate: string,
  summary: string,
  opts?: {
    expireDate?: string;
    source?: 'Cổng TTĐT Chính phủ' | 'Đa nguồn chính thống';
    transitionalNote?: string;
    isNew2026?: boolean;
    kbMatchHint?: string;
  }
): LegalDocItem => ({
  id,
  code,
  title,
  domain,
  docType,
  issueDate,
  effectiveDate,
  expireDate: opts?.expireDate,
  source: opts?.source || 'Cổng TTĐT Chính phủ',
  officialUrl: cpSearch(code),
  summary,
  transitionalNote: opts?.transitionalNote,
  isNew2026: opts?.isNew2026,
  kbMatchHint: opts?.kbMatchHint || code.split('/')[0]
});

export const LEGAL_DOCUMENTS: LegalDocItem[] = [
  // ================= A. LÂM NGHIỆP (67 VĂN BẢN) =================
  d('ln-1', '68/VBHN-VPQH', 'Văn bản hợp nhất Luật Lâm nghiệp (2026)', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-03-24', '2026-03-24', 'Hợp nhất Luật Lâm nghiệp 2017 với các luật sửa đổi (16/2023/QH15, 31/2024/QH15, 146/2025/QH15).', { isNew2026: true, kbMatchHint: '68' }),
  d('ln-2', '16/2017/QH14', 'Luật Lâm nghiệp 2017 (Văn bản gốc)', 'Lâm nghiệp', 'Luật / Bộ luật', '2017-11-15', '2019-01-01', 'Khung pháp lý cao nhất về quản lý, bảo vệ, phát triển, sử dụng rừng, chế biến và thương mại lâm sản.', { kbMatchHint: 'luat lam nghiep' }),
  d('ln-3', '146/2025/QH15', 'Luật sửa đổi, bổ sung một số điều của 15 luật trong lĩnh vực NN&MT', 'Lâm nghiệp', 'Luật / Bộ luật', '2025-12-11', '2026-01-01', 'Sửa đổi đồng bộ các quy định về phân cấp, phân quyền, chuyển mục đích sử dụng rừng và đất lâm nghiệp.', { isNew2026: true }),
  d('ln-4', '16/2023/QH15', 'Luật Giá 2023 (Khoản 4 Điều 73 sửa đổi Luật Lâm nghiệp)', 'Lâm nghiệp', 'Luật / Bộ luật', '2023-06-19', '2024-07-01', 'Sửa đổi quy định về định giá rừng và khung giá rừng.'),
  d('ln-5', '100/2015/QH13', 'Bộ luật Hình sự 2015 (sửa đổi 2017 — Điều 232, 234, 243, 244)', 'Lâm nghiệp', 'Luật / Bộ luật', '2015-11-27', '2018-01-01', 'Quy định cấu thành tội phạm hủy hoại rừng, vi phạm quy định khai thác bảo vệ rừng và động vật nguy cấp, quý, hiếm.', { source: 'Đa nguồn chính thống' }),
  d('ln-6', '13/VBHN-BNNMT', 'VBHN Nghị định quy định chi tiết thi hành Luật Lâm nghiệp (NĐ 156 hợp nhất)', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-02-06', '2026-02-06', 'Hợp nhất NĐ 156/2018 với NĐ 91/2024, 183/2025, 227/2025 và 42/2026/NĐ-CP.', { isNew2026: true, kbMatchHint: '156' }),
  d('ln-7', '156/2018/NĐ-CP', 'Nghị định 156/2018/NĐ-CP hướng dẫn thi hành Luật Lâm nghiệp', 'Lâm nghiệp', 'Nghị định', '2018-11-16', '2019-01-01', 'Nghị định nền tảng về phân loại rừng, giao rừng, chuyển mục đích sử dụng rừng, DVMTR và PCCCR.', { kbMatchHint: '156' }),
  d('ln-8', '91/2024/NĐ-CP', 'Nghị định 91/2024/NĐ-CP sửa đổi NĐ 156/2018 (DVMTR, DLST, khai thác)', 'Lâm nghiệp', 'Nghị định', '2024-07-18', '2024-07-18', 'Sửa đổi quy định dịch vụ môi trường rừng, du lịch sinh thái, khai thác tận dụng và trồng rừng thay thế.', { isNew2026: true, kbMatchHint: '91' }),
  d('ln-9', '183/2025/NĐ-CP', 'Nghị định 183/2025/NĐ-CP sửa đổi NĐ 156 về cây dược liệu dưới tán rừng', 'Lâm nghiệp', 'Nghị định', '2025-07-01', '2025-08-15', 'Mở hành lang pháp lý nuôi trồng, phát triển cây dược liệu dưới tán rừng phòng hộ, đặc dụng, sản xuất.', { isNew2026: true, kbMatchHint: '183' }),
  d('ln-10', '227/2025/NĐ-CP', 'Nghị định 227/2025/NĐ-CP sửa đổi NĐ 156 về tạm sử dụng rừng', 'Lâm nghiệp', 'Nghị định', '2025-08-16', '2025-08-16', 'Quy định trình tự, hồ sơ tạm sử dụng rừng phục vụ thi công công trình lưới điện, hạ tầng trọng điểm.', { isNew2026: true, kbMatchHint: '227' }),
  d('ln-11', '42/2026/NĐ-CP', 'Nghị định 42/2026/NĐ-CP sửa đổi các Nghị định Lâm nghiệp & Kiểm lâm', 'Lâm nghiệp', 'Nghị định', '2026-01-26', '2026-01-26', 'Cập nhật tên gọi Bộ NN&MT, Cục Lâm nghiệp và Kiểm lâm, Hạt Kiểm lâm và phân quyền thủ tục hành chính.', { isNew2026: true, kbMatchHint: '42' }),
  d('ln-12', '15/VBHN-BNNMT', 'VBHN Nghị định về chính sách đầu tư trong lâm nghiệp (NĐ 58 hợp nhất)', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-02-10', '2026-02-10', 'Tổng hợp chính sách hỗ trợ bảo vệ rừng, khoanh nuôi tái sinh, trồng rừng phòng hộ/đặc dụng/sản xuất.', { isNew2026: true, kbMatchHint: '15' }),
  d('ln-13', '58/2024/NĐ-CP', 'Nghị định 58/2024/NĐ-CP về một số chính sách đầu tư trong lâm nghiệp', 'Lâm nghiệp', 'Nghị định', '2024-05-24', '2024-07-15', 'Quy định định mức hỗ trợ, khoán bảo vệ rừng và đầu tư phát triển rừng.', { kbMatchHint: '58' }),
  d('ln-14', '140/2024/NĐ-CP', 'Nghị định 140/2024/NĐ-CP quy định về thanh lý rừng trồng', 'Lâm nghiệp', 'Nghị định', '2024-10-25', '2024-10-25', 'Điều kiện, thẩm quyền và trình tự thanh lý rừng trồng bị thiệt hại do thiên tai, sâu bệnh hoặc dự án.', { isNew2026: true, kbMatchHint: '140' }),
  d('ln-15', '122/2026/VBHN-NĐ-BNNMT', 'VBHN 122/2026 Chính sách phát triển dược liệu gắn với lâm nghiệp', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-12-07', '2026-12-07', 'Hợp nhất các chính sách ưu đãi đầu tư vùng trồng dược liệu dưới tán rừng.', { isNew2026: true }),
  d('ln-16', '131/2025/NĐ-CP', 'Nghị định 131/2025/NĐ-CP phân định thẩm quyền chính quyền 02 cấp (NN&MT)', 'Lâm nghiệp', 'Nghị định', '2025-06-12', '2025-07-01', 'Phân định rõ thẩm quyền UBND cấp tỉnh và UBND cấp xã khi tổ chức mô hình chính quyền 2 cấp.', { isNew2026: true, kbMatchHint: '131' }),
  d('ln-17', '136/2025/NĐ-CP', 'Nghị định 136/2025/NĐ-CP phân quyền, phân cấp trong lĩnh vực NN&MT', 'Lâm nghiệp', 'Nghị định', '2025-06-12', '2025-07-01', 'Chuyển giao nhiều thẩm quyền từ Bộ sang UBND cấp tỉnh và Chủ tịch UBND cấp tỉnh.', { isNew2026: true, kbMatchHint: '136' }),
  d('ln-18', '14/VBHN-BNNMT', 'VBHN 14/VBHN-BNNMT Hệ thống bảo đảm gỗ hợp pháp Việt Nam (VNTLAS)', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-02-09', '2026-02-09', 'Hợp nhất NĐ 102/2020 và NĐ 120/2024 về phân loại doanh nghiệp chế biến gỗ, xuất nhập khẩu gỗ hợp pháp.', { isNew2026: true, kbMatchHint: '14' }),
  d('ln-19', '102/2020/NĐ-CP', 'Nghị định 102/2020/NĐ-CP Hệ thống bảo đảm gỗ hợp pháp Việt Nam', 'Lâm nghiệp', 'Nghị định', '2020-09-01', '2020-10-30', 'Kiểm soát nguồn gốc gỗ nhập khẩu, xuất khẩu và tiêu chí phân loại doanh nghiệp Nhóm I, II.'),
  d('ln-20', '120/2024/NĐ-CP', 'Nghị định 120/2024/NĐ-CP sửa đổi NĐ 102/2020 (VNTLAS)', 'Lâm nghiệp', 'Nghị định', '2024-09-30', '2024-11-15', 'Điều chỉnh danh mục loài gỗ rủi ro, bảng kê lâm sản điện tử và cấp phép FLEGT.'),
  d('ln-21', '372/2026/NĐ-CP', 'Nghị định 372/2026/NĐ-CP định danh, xác thực & truy xuất nguồn gốc hàng hóa', 'Lâm nghiệp', 'Nghị định', '2026-09-29', '2027-01-01', 'Áp dụng mã định danh truy xuất nguồn gốc đối với lâm sản, gỗ thương mại từ 01/01/2027.', { isNew2026: true }),
  d('ln-22', '04/VBHN-BNNMT', 'VBHN 04/VBHN-BNNMT Quản lý lâm sản', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-01-27', '2026-01-27', 'Hợp nhất quy định về hồ sơ lâm sản hợp pháp, kiểm tra truy xuất nguồn gốc lâm sản.', { expireDate: '2027-01-15', transitionalNote: 'Áp dụng đến hết 14/01/2027 trước khi chuyển sang TT 65/2026/TT-BNNMT.' }),
  d('ln-23', '06/2019/NĐ-CP', 'Nghị định 06/2019/NĐ-CP Quản lý thực vật, động vật rừng nguy cấp, quý, hiếm & CITES', 'Lâm nghiệp', 'Nghị định', '2019-01-22', '2019-03-10', 'Quy định danh mục Nhóm IA, IIA, IB, IIB và thực thi Công ước CITES.', { isNew2026: true }),
  d('ln-24', '84/2021/NĐ-CP', 'Nghị định 84/2021/NĐ-CP sửa đổi NĐ 06/2019 về loài nguy cấp & CITES', 'Lâm nghiệp', 'Nghị định', '2021-09-22', '2021-11-30', 'Cập nhật danh mục loài nguy cấp, quý, hiếm và thủ tục cấp phép CITES.', { isNew2026: true }),
  d('ln-25', '16/VBHN-BNNMT', 'VBHN 16/VBHN-BNNMT Kiểm lâm và Lực lượng chuyên trách bảo vệ rừng', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-02-10', '2026-02-10', 'Hợp nhất NĐ 01/2019, NĐ 159/2024 và NĐ 42/2026 về tổ chức, nhiệm vụ, trang phục Kiểm lâm.', { kbMatchHint: '16' }),
  d('ln-26', '01/2019/NĐ-CP', 'Nghị định 01/2019/NĐ-CP về Kiểm lâm và Lực lượng chuyên trách BVR', 'Lâm nghiệp', 'Nghị định', '2019-01-01', '2019-02-15', 'Quy định hệ thống Kiểm lâm các cấp và lực lượng chuyên trách bảo vệ rừng của chủ rừng.'),
  d('ln-27', '159/2024/NĐ-CP', 'Nghị định 159/2024/NĐ-CP sửa đổi NĐ 01/2019 về Kiểm lâm', 'Lâm nghiệp', 'Nghị định', '2024-12-18', '2025-02-02', 'Bổ sung thẩm quyền cấp, thu hồi Giấy chứng nhận Kiểm lâm và chế độ chính sách.'),
  d('ln-28', '146/2026/NĐ-CP', 'Nghị định 146/2026/NĐ-CP Xử phạt vi phạm hành chính trong lĩnh vực lâm nghiệp', 'Lâm nghiệp', 'Nghị định', '2026-05-06', '2026-06-25', 'Thay thế NĐ 35/2019; mức phạt tối đa cá nhân 500 triệu, tổ chức 1 tỷ đồng; bổ sung thẩm quyền Chủ tịch UBND xã.', { isNew2026: true, kbMatchHint: '146' }),
  d('ln-29', '35/2019/NĐ-CP', 'Nghị định 35/2019/NĐ-CP Xử phạt VPHC trong lĩnh vực lâm nghiệp (Đã thay thế)', 'Lâm nghiệp', 'Nghị định', '2019-04-25', '2019-06-10', 'Văn bản cũ áp dụng cho hành vi vi phạm xảy ra và lập biên bản trước 25/06/2026.', { expireDate: '2026-06-25', isNew2026: true }),
  d('ln-30', '07/2022/NĐ-CP', 'Nghị định 07/2022/NĐ-CP sửa đổi một số NĐ về xử phạt VPHC', 'Lâm nghiệp', 'Nghị định', '2022-01-10', '2022-01-10', 'Điều 1 sửa NĐ 35/2019 phần lâm nghiệp đã hết hiệu lực từ 25/06/2026.', { expireDate: '2026-06-25', isNew2026: true }),
  d('ln-31', '180/2026/NĐ-CP', 'Nghị định 180/2026/NĐ-CP Dịch vụ hấp thụ và lưu giữ các-bon của rừng', 'Lâm nghiệp', 'Nghị định', '2026-05-21', '2026-07-15', 'Khung pháp lý về đo đạc, báo cáo, thẩm định (MRV), chuyển nhượng và chia sẻ lợi ích tín chỉ các-bon rừng.', { isNew2026: true, kbMatchHint: '180' }),
  d('ln-32', '31/2026/TT-BNNMT', 'Thông tư 31/2026/TT-BNNMT Định giá rừng, khung giá rừng & mức chi trả các-bon', 'Lâm nghiệp', 'Thông tư', '2026-07-15', '2026-07-15', 'Hướng dẫn phương pháp định giá rừng và đơn giá dịch vụ hấp thụ các-bon rừng.', { source: 'Đa nguồn chính thống', isNew2026: true }),
  d('ln-33', '63/2026/TT-BNNMT', 'Thông tư 63/2026/TT-BNNMT Quy định chi tiết thi hành một số điều của Luật Lâm nghiệp', 'Lâm nghiệp', 'Thông tư', '2026-11-28', '2027-01-15', 'Thay thế TT 84/2025, TT 16/2025 và TT 08/2017; chuẩn hóa toàn bộ hồ sơ kiểm kê, phương án QLRBV và ranh giới rừng.', { isNew2026: true, transitionalNote: 'Có hiệu lực từ 15/01/2027. Hồ sơ đã nộp trước 15/01/2027 xử lý theo quy định chuyển tiếp Điều 22.' }),
  d('ln-34', '64/2026/TT-BNNMT', 'Thông tư 64/2026/TT-BNNMT Giống cây trồng lâm nghiệp & Biện pháp lâm sinh', 'Lâm nghiệp', 'Thông tư', '2026-11-28', '2027-01-15', 'Hợp nhất toàn diện quản lý giống cây lâm nghiệp và kỹ thuật trồng rừng, nuôi dưỡng, làm giàu rừng.', { isNew2026: true }),
  d('ln-35', '65/2026/TT-BNNMT', 'Thông tư 65/2026/TT-BNNMT Quản lý lâm sản & Xử lý tài sản xác lập SHTD', 'Lâm nghiệp', 'Thông tư', '2026-11-28', '2027-01-15', 'Thay thế TT 26/2025; áp dụng Bảng kê lâm sản điện tử mã QR và quy trình xác minh nguồn gốc gỗ.', { isNew2026: true }),
  d('ln-36', '66/2026/TT-BNNMT', 'Thông tư 66/2026/TT-BNNMT Danh mục loài nguy cấp, quý, hiếm & thực thi CITES', 'Lâm nghiệp', 'Thông tư', '2026-11-28', '2027-01-15', 'Thay thế TT 85/2025 từ 15/01/2027, cập nhật danh mục loài và phụ lục CITES.', { source: 'Đa nguồn chính thống', isNew2026: true }),
  d('ln-37', '67/2026/TT-BNNMT', 'Thông tư 67/2026/TT-BNNMT Định mức kinh tế – kỹ thuật lĩnh vực lâm nghiệp', 'Lâm nghiệp', 'Thông tư', '2026-11-28', '2027-01-15', 'Hợp nhất các định mức điều tra, kiểm kê, giao rừng, phân định ranh giới và tuần tra bảo vệ rừng (Phụ lục VII).', { isNew2026: true }),
  d('ln-38', '74/2026/VBHN-TT-BNNMT', 'VBHN 74/2026/VBHN-TT-BNNMT Hợp nhất TT 84/2025 chi tiết Luật Lâm nghiệp', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-08-04', '2026-08-04', 'Áp dụng đến hết 14/01/2027 trước khi chuyển giao sang TT 63/2026/TT-BNNMT.', { expireDate: '2027-01-15' }),
  d('ln-39', '84/2025/TT-BNNMT', 'Thông tư 84/2025/TT-BNNMT Quy định chi tiết Luật Lâm nghiệp', 'Lâm nghiệp', 'Thông tư', '2025-12-31', '2026-01-01', 'Quy định trồng rừng thay thế, phương án QLRBV, điều tra theo dõi diễn biến rừng (áp dụng đến 14/01/2027).', { expireDate: '2027-01-15', kbMatchHint: '84' }),
  d('ln-40', '16/2025/TT-BNNMT', 'Thông tư 16/2025/TT-BNNMT Phân quyền, phân cấp lĩnh vực lâm nghiệp', 'Lâm nghiệp', 'Thông tư', '2025-06-19', '2025-07-01', 'Hướng dẫn thẩm quyền giải quyết TTHC cấp tỉnh/xã trong lâm nghiệp (đến 14/01/2027).', { expireDate: '2027-01-15', kbMatchHint: '16' }),
  d('ln-41', '26/2025/TT-BNNMT', 'Thông tư 26/2025/TT-BNNMT Quản lý, truy xuất nguồn gốc lâm sản', 'Lâm nghiệp', 'Thông tư', '2025-06-24', '2025-07-01', 'Quy định bảng kê lâm sản, đóng búa kiểm lâm và xác nhận nguồn gốc gỗ (áp dụng đến 14/01/2027).', { expireDate: '2027-01-15', kbMatchHint: '26' }),
  d('ln-42', '85/2025/TT-BNNMT', 'Thông tư 85/2025/TT-BNNMT Quản lý loài nguy cấp, quý, hiếm & CITES', 'Lâm nghiệp', 'Thông tư', '2025-12-31', '2026-01-01', 'Ban hành Danh mục loài thực vật, động vật rừng nguy cấp, quý, hiếm Nhóm IA, IIA, IB, IIB.', { expireDate: '2027-01-15', kbMatchHint: '85' }),
  d('ln-43', '05/VBHN-BNNMT', 'VBHN 05/VBHN-BNNMT Biện pháp lâm sinh', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-01-27', '2026-01-27', 'Quy định kỹ thuật trồng rừng, khoanh nuôi xúc tiến tái sinh, tỉa thưa (áp dụng đến 14/01/2027).', { expireDate: '2027-01-15' }),
  d('ln-44', '06/VBHN-BNNMT', 'VBHN 06/VBHN-BNNMT Định mức điều tra rừng', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-01-27', '2026-01-27', 'Tổng hợp định mức công tác điều tra, đánh giá hiện trạng rừng (đến 14/01/2027).', { expireDate: '2027-01-15', isNew2026: true }),
  d('ln-45', '70/2025/TT-BNNMT', 'Thông tư 70/2025/TT-BNNMT Định mức KT-KT đo đạc và bản đồ', 'Lâm nghiệp', 'Thông tư', '2025-11-28', '2026-01-15', 'Áp dụng cho công tác đo đạc thành lập bản đồ địa hình, bản đồ lâm nghiệp.', { isNew2026: true }),
  d('ln-46', '21/2023/TT-BNNPTNT', 'Thông tư 21/2023/TT-BNNPTNT Định mức kinh tế - kỹ thuật lâm nghiệp', 'Lâm nghiệp', 'Thông tư', '2023-12-15', '2024-02-01', 'Định mức trồng, chăm sóc, bảo vệ rừng áp dụng đến 14/01/2027.', { expireDate: '2027-01-15' }),
  d('ln-47', '05/2024/TT-BNNPTNT', 'Thông tư 05/2024/TT-BNNPTNT Định mức điều tra rừng', 'Lâm nghiệp', 'Thông tư', '2024-04-19', '2024-06-22', 'Định mức công tác điều tra rừng áp dụng đến 14/01/2027.', { expireDate: '2027-01-15' }),
  d('ln-48', '11/2024/TT-BNNPTNT', 'Thông tư 11/2024/TT-BNNPTNT Định mức kiểm kê & theo dõi diễn biến rừng', 'Lâm nghiệp', 'Thông tư', '2024-09-04', '2024-09-04', 'Định mức cập nhật, kiểm kê diễn biến rừng hàng năm áp dụng đến 14/01/2027.', { expireDate: '2027-01-15' }),
  d('ln-49', '23/2024/TT-BNNPTNT', 'Thông tư 23/2024/TT-BNNPTNT Định mức phân định ranh giới rừng', 'Lâm nghiệp', 'Thông tư', '2024-12-11', '2024-12-11', 'Định mức cắm mốc, phân định ranh giới 3 loại rừng áp dụng đến 14/01/2027.', { source: 'Đa nguồn chính thống', expireDate: '2027-01-15', isNew2026: true }),
  d('ln-50', '58/2025/TT-BNNMT', 'Thông tư 58/2025/TT-BNNMT Định mức giao rừng, cho thuê rừng', 'Lâm nghiệp', 'Thông tư', '2025-09-12', '2025-11-27', 'Định mức lập hồ sơ giao rừng, cho thuê rừng áp dụng đến 14/01/2027.', { expireDate: '2027-01-15', isNew2026: true }),
  d('ln-51', '29/2018/TT-BNNPTNT', 'Thông tư 29/2018/TT-BNNPTNT Quy định về các biện pháp lâm sinh', 'Lâm nghiệp', 'Thông tư', '2018-11-16', '2019-01-01', 'Biện pháp kỹ thuật lâm sinh áp dụng đến 14/01/2027.', { expireDate: '2027-01-15' }),
  d('ln-52', '15/2019/TT-BNNPTNT', 'Thông tư 15/2019/TT-BNNPTNT Hướng dẫn lập dự toán công trình lâm sinh', 'Lâm nghiệp', 'Thông tư', '2019-10-30', '2020-01-01', 'Hướng dẫn quản lý đầu tư công trình lâm sinh áp dụng đến 14/01/2027.', { source: 'Đa nguồn chính thống', expireDate: '2027-01-15' }),
  d('ln-53', '17/2022/TT-BNNPTNT', 'Thông tư 17/2022/TT-BNNPTNT sửa đổi TT 29/2018 về biện pháp lâm sinh', 'Lâm nghiệp', 'Thông tư', '2022-10-27', '2022-12-12', 'Cập nhật quy chuẩn lâm sinh áp dụng đến 14/01/2027.', { expireDate: '2027-01-15' }),
  d('ln-54', '24/2024/TT-BNNPTNT', 'Thông tư 24/2024/TT-BNNPTNT Giống cây trồng lâm nghiệp & Biện pháp lâm sinh', 'Lâm nghiệp', 'Thông tư', '2024-12-01', '2025-01-01', 'Quy định kiểm kê rừng, giống và lâm sinh áp dụng đến 14/01/2027.', { source: 'Đa nguồn chính thống', expireDate: '2027-01-15' }),
  d('ln-55', '17/2023/TT-BNNPTNT', 'Thông tư 17/2023/TT-BNNPTNT Bảng mã HS thực vật, động vật rừng', 'Lâm nghiệp', 'Thông tư', '2023-12-15', '2024-01-30', 'Mã HS phục vụ xuất nhập khẩu lâm sản áp dụng đến 14/01/2027.', { expireDate: '2027-01-15' }),
  d('ln-56', '08/2017/TT-BNNPTNT', 'Thông tư 08/2017/TT-BNNPTNT Tập huấn & trang phục LLCTBVR', 'Lâm nghiệp', 'Thông tư', '2017-03-28', '2017-05-16', 'Áp dụng đến 14/01/2027 trước khi gộp vào TT 63/2026/TT-BNNMT.', { expireDate: '2027-01-15', isNew2026: true }),
  d('ln-57', '22/2023/TT-BNNPTNT', 'Thông tư 22/2023/TT-BNNPTNT sửa đổi một số Thông tư trong lĩnh vực lâm nghiệp', 'Lâm nghiệp', 'Thông tư', '2023-12-15', '2024-02-01', 'Áp dụng đến 14/01/2027.', { expireDate: '2027-01-15', isNew2026: true }),
  d('ln-58', '2018/QĐ-TTg', 'Quyết định 2018/QĐ-TTg Điều chỉnh Quy hoạch lâm nghiệp quốc gia 2021–2030', 'Lâm nghiệp', 'Quyết định / NQ / CĐ', '2026-10-21', '2026-10-21', 'Xác lập chỉ tiêu độ che phủ rừng toàn quốc ổn định 42% và định hướng phân vùng 3 loại rừng.', { isNew2026: true }),
  d('ln-59', '43/2026/TT-BNNMT', 'Thông tư 43/2026/TT-BNNMT Kiến trúc dữ liệu & Từ điển dữ liệu lâm nghiệp', 'Lâm nghiệp', 'Thông tư', '2026-09-30', '2026-11-20', 'Chuẩn hóa cấu trúc dữ liệu không gian GeoGIS, hệ quy chiếu VN-2000 và 48 trường thuộc tính kiểm kê rừng.', { isNew2026: true }),
  d('ln-60', '32/2026/TT-BNNMT', 'Thông tư 32/2026/TT-BNNMT Bãi bỏ toàn bộ hoặc một phần VBQPPL Bộ NN&MT', 'Lâm nghiệp', 'Thông tư', '2026-07-17', '2026-09-18', 'Rà soát, bãi bỏ các văn bản hết hiệu lực thi hành thuộc thẩm quyền Bộ NN&MT.', { isNew2026: true }),
  d('ln-61', '113/2026/VBHN-TT-BNNMT', 'VBHN 113/2026 Sắp xếp, đổi mới công ty nông, lâm nghiệp', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-11-16', '2026-11-16', 'Hướng dẫn sắp xếp lại đất đai, phương án sử dụng đất của các công ty lâm nghiệp.', { isNew2026: true }),
  d('ln-62', '22/VBHN-BNNMT', 'VBHN 22/VBHN-BNNMT Thi hành Luật Đo đạc và bản đồ', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-02-23', '2026-02-23', 'Quy định hệ tọa độ quốc gia VN-2000 và chuẩn bản đồ chuyên ngành.', { isNew2026: true }),
  d('ln-110', '120/2026/VBHN-TL-BNNMT', 'VBHN 120/2026 Hướng dẫn thực hiện Quyết định 01/2012/QĐ-TTg', 'Lâm nghiệp', 'Văn bản hợp nhất (VBHN)', '2026-12-04', '2026-12-04', 'Chính sách hỗ trợ nâng cao hiệu quả quản lý bảo vệ rừng vùng đồng bào dân tộc thiểu số.', { isNew2026: true }),
  d('ln-111', '2058/QĐ-TTg', 'Quyết định 2058/QĐ-TTg Chuyển giao Vườn quốc gia Cát Tiên', 'Lâm nghiệp', 'Quyết định / NQ / CĐ', '2026-10-27', '2026-10-27', 'Quy định chuyển giao quản lý Vườn quốc gia Cát Tiên.', { isNew2026: true }),
  d('ln-112', '1540/QĐ-TTg', 'Quyết định 1540/QĐ-TTg Thành lập Hội đồng thẩm định điều chỉnh QH lâm nghiệp', 'Lâm nghiệp', 'Quyết định / NQ / CĐ', '2026-08-12', '2026-08-12', 'Thẩm định điều chỉnh Quy hoạch lâm nghiệp quốc gia thời kỳ 2021–2030.', { isNew2026: true }),
  d('ln-113', '823/QĐ-TTg', 'Quyết định 823/QĐ-TTg Phê duyệt đề cương điều chỉnh Quy hoạch lâm nghiệp quốc gia', 'Lâm nghiệp', 'Quyết định / NQ / CĐ', '2026-05-11', '2026-05-11', 'Định hướng điều chỉnh quy hoạch sử dụng đất lâm nghiệp toàn quốc.', { isNew2026: true }),
  d('ln-114', '94/2026/QĐ-UBND', 'Quyết định 94/2026/QĐ-UBND Chức năng, nhiệm vụ và cơ cấu tổ chức Chi cục Kiểm lâm', 'Lâm nghiệp', 'Quyết định / NQ / CĐ', '2026-12-11', '2026-12-25', 'Quy định mô hình tổ chức Chi cục Kiểm lâm và Hạt Kiểm lâm trực thuộc.', { isNew2026: true }),

  // ================= B. ĐẤT ĐAI & ĐẤT RỪNG (29 VĂN BẢN) =================
  d('dd-63', '44/VBHN-VPQH', 'VBHN Luật Đất đai 2024 (Hợp nhất 2026)', 'Đất đai & Đất rừng', 'Văn bản hợp nhất (VBHN)', '2026-03-16', '2026-03-16', 'Hợp nhất Luật Đất đai 2024 với các nghị quyết, luật sửa đổi áp dụng đến 30/06/2027.', { source: 'Đa nguồn chính thống', expireDate: '2027-07-01' }),
  d('dd-64', '31/2024/QH15', 'Luật Đất đai 2024 (Áp dụng đến 30/06/2027)', 'Đất đai & Đất rừng', 'Luật / Bộ luật', '2024-01-18', '2024-08-01', 'Quy định chế độ quản lý, sử dụng đất lâm nghiệp, đất rừng sản xuất, phòng hộ, đặc dụng.', { expireDate: '2027-07-01' }),
  d('dd-65', '43/2024/QH15', 'Luật sửa đổi điều chỉnh hiệu lực Luật Đất đai từ 01/08/2024', 'Đất đai & Đất rừng', 'Luật / Bộ luật', '2024-06-29', '2024-08-01', 'Đưa Luật Đất đai 2024 có hiệu lực sớm từ 01/08/2024.'),
  d('dd-66', '47/2026/QH16', 'Luật Đất đai 2026 (13 Chương, 112 Điều)', 'Đất đai & Đất rừng', 'Luật / Bộ luật', '2026-11-21', '2027-07-01', 'Luật Đất đai mới thay thế Luật 2024 từ 01/07/2027, đổi mới quy hoạch sử dụng đất và giao đất lâm nghiệp.', { source: 'Đa nguồn chính thống', isNew2026: true }),
  d('dd-67', '254/2025/QH15', 'Nghị quyết 254/2025/QH15 Tháo gỡ vướng mắc thi hành Luật Đất đai', 'Đất đai & Đất rừng', 'Quyết định / NQ / CĐ', '2025-12-11', '2026-01-01', 'Cơ chế đặc thù tháo gỡ vướng mắc giao đất, cho thuê đất và bảng giá đất.', { source: 'Đa nguồn chính thống' }),
  d('dd-68', '29/2026/QH16', 'Nghị quyết 29/2026/QH16 Cơ chế đặc thù xử lý vi phạm đất đai', 'Đất đai & Đất rừng', 'Quyết định / NQ / CĐ', '2026-04-24', '2026-05-01', 'Xử lý chuyển tiếp các trường hợp lấn chiếm, giao đất lâm nghiệp trước khi Luật mới có hiệu lực.', { isNew2026: true }),
  d('dd-69', '66.11/2026/NQ-CP', 'Nghị quyết 66.11/2026/NQ-CP Xử lý vướng mắc đấu giá quyền sử dụng đất', 'Đất đai & Đất rừng', 'Quyết định / NQ / CĐ', '2026-01-06', '2026-01-06', 'Tháo gỡ vướng mắc đấu giá quyền sử dụng đất và giao đất có thu tiền.', { isNew2026: true }),
  d('dd-70', '46/VBHN-BNNMT', 'VBHN 46/VBHN-BNNMT Thi hành Luật Đất đai (NĐ 102 hợp nhất)', 'Đất đai & Đất rừng', 'Văn bản hợp nhất (VBHN)', '2026-04-03', '2026-04-03', 'Hợp nhất quy định chi tiết về quy hoạch, kế hoạch sử dụng đất và chuyển mục đích đất rừng.', { isNew2026: true }),
  d('dd-71', '41/VBHN-BNNMT', 'VBHN 41/VBHN-BNNMT Phân định thẩm quyền 02 cấp về đất đai', 'Đất đai & Đất rừng', 'Văn bản hợp nhất (VBHN)', '2026-04-02', '2026-04-02', 'Phân định rõ thẩm quyền UBND tỉnh/xã trong cấp GCN và thu hồi đất.'),
  d('dd-72', '73/2026/VBHN-NĐ-BNNMT', 'VBHN 73/2026 Xử phạt vi phạm hành chính lĩnh vực đất đai', 'Đất đai & Đất rừng', 'Văn bản hợp nhất (VBHN)', '2026-07-27', '2026-07-27', 'Hợp nhất NĐ 123/2024 và NĐ 281/2026 về xử phạt lấn chiếm, hủy hoại đất lâm nghiệp.', { isNew2026: true }),
  d('dd-73', '281/2026/NĐ-CP', 'Nghị định 281/2026/NĐ-CP sửa đổi NĐ 123/2024 Xử phạt VPHC đất đai', 'Đất đai & Đất rừng', 'Nghị định', '2026-07-13', '2026-08-31', 'Tăng chế tài xử phạt hành vi lấn, chiếm đất rừng và tự ý chuyển mục đích sử dụng đất.', { isNew2026: true }),
  d('dd-74', '123/2024/NĐ-CP', 'Nghị định 123/2024/NĐ-CP Xử phạt VPHC trong lĩnh vực đất đai', 'Đất đai & Đất rừng', 'Nghị định', '2024-10-04', '2024-10-04', 'Quy định khung phạt lấn chiếm, sử dụng đất sai mục đích, chậm đăng ký biến động đất đai.', { isNew2026: true }),
  d('dd-75', '49/2026/NĐ-CP', 'Nghị định 49/2026/NĐ-CP Chi tiết NQ 254/2025/QH15 về đất đai', 'Đất đai & Đất rừng', 'Nghị định', '2026-01-31', '2026-01-31', 'Hướng dẫn triển khai cơ chế tháo gỡ vướng mắc thủ tục đất đai.'),
  d('dd-76', '50/2026/NĐ-CP', 'Nghị định 50/2026/NĐ-CP Tiền sử dụng đất, tiền thuê đất theo NQ 254', 'Đất đai & Đất rừng', 'Nghị định', '2026-01-31', '2026-01-31', 'Tính miễn, giảm tiền thuê đất đối với đất lâm nghiệp, trồng rừng.'),
  d('dd-77', '151/2025/NĐ-CP', 'Nghị định 151/2025/NĐ-CP Phân định thẩm quyền 02 cấp lĩnh vực đất đai', 'Đất đai & Đất rừng', 'Nghị định', '2025-06-12', '2025-07-01', 'Phân cấp thẩm quyền giao đất, cấp sổ đỏ tại cấp tỉnh và cấp xã.'),
  d('dd-78', '226/2025/NĐ-CP', 'Nghị định 226/2025/NĐ-CP Sửa đổi các Nghị định thi hành Luật Đất đai', 'Đất đai & Đất rừng', 'Nghị định', '2025-08-15', '2025-08-15', 'Điều chỉnh thủ tục đăng ký đất đai và thu hồi đất.'),
  d('dd-79', '291/2025/NĐ-CP', 'Nghị định 291/2025/NĐ-CP sửa đổi NĐ 103/2024 về tiền thuê đất', 'Đất đai & Đất rừng', 'Nghị định', '2025-11-06', '2025-11-06', 'Quy định miễn giảm tiền thuê đất lâm nghiệp.'),
  d('dd-80', '102/2024/NĐ-CP', 'Nghị định 102/2024/NĐ-CP Quy định chi tiết thi hành Luật Đất đai', 'Đất đai & Đất rừng', 'Nghị định', '2024-07-30', '2024-08-01', 'Nghị định trung tâm hướng dẫn Luật Đất đai 2024.'),
  d('dd-81', '101/2024/NĐ-CP', 'Nghị định 101/2024/NĐ-CP Điều tra cơ bản đất đai; đăng ký, cấp GCN', 'Đất đai & Đất rừng', 'Nghị định', '2024-07-29', '2024-08-01', 'Quy định cấp Giấy chứng nhận quyền sử dụng đất (Sổ đỏ) gắn với giao đất lâm nghiệp.'),
  d('dd-82', '88/2024/NĐ-CP', 'Nghị định 88/2024/NĐ-CP Bồi thường, hỗ trợ, tái định cư', 'Đất đai & Đất rừng', 'Nghị định', '2024-07-15', '2024-08-01', 'Tính bồi thường đất, cây trồng trên đất lâm nghiệp khi Nhà nước thu hồi đất.'),
  d('dd-83', '71/2024/NĐ-CP', 'Nghị định 71/2024/NĐ-CP Quy định về giá đất', 'Đất đai & Đất rừng', 'Nghị định', '2024-06-27', '2024-08-01', 'Phương pháp định giá đất và xây dựng bảng giá đất.'),
  d('dd-84', '103/2024/NĐ-CP', 'Nghị định 103/2024/NĐ-CP Quy định về tiền sử dụng đất, tiền thuê đất', 'Đất đai & Đất rừng', 'Nghị định', '2024-07-30', '2024-08-01', 'Cách tính nghĩa vụ tài chính đất đai.'),
  d('dd-85', '19/2026/TT-BNNMT', 'Thông tư 19/2026/TT-BNNMT Lồng ghép đo đạc địa chính & CSDL đất đai', 'Đất đai & Đất rừng', 'Thông tư', '2026-03-30', '2026-03-30', 'Đồng bộ bản đồ địa chính với cơ sở dữ liệu quốc gia về đất đai và bản đồ kiểm kê rừng.'),
  d('dd-86', '05/CT-TTg', 'Chỉ thị 05/CT-TTg Đẩy nhanh đo đạc bản đồ & hồ sơ địa chính', 'Đất đai & Đất rừng', 'Quyết định / NQ / CĐ', '2026-02-13', '2026-02-13', 'Hoàn thiện cơ sở dữ liệu địa chính phục vụ cấp GCN đất lâm nghiệp.', { isNew2026: true }),
  d('dd-87', '23/2025/TT-BNNMT', 'Thông tư 23/2025/TT-BNNMT Phân cấp, phân định thẩm quyền đất đai', 'Đất đai & Đất rừng', 'Thông tư', '2025-06-20', '2025-07-01', 'Hướng dẫn nghiệp vụ địa chính theo mô hình chính quyền 2 cấp.'),
  d('dd-88', '26/2024/TT-BTNMT', 'Thông tư 26/2024/TT-BTNMT Quy định kỹ thuật đo đạc lập bản đồ địa chính', 'Đất đai & Đất rừng', 'Thông tư', '2024-11-26', '2025-01-15', 'Chuẩn hóa quy trình đo đạc giải thửa đất lâm nghiệp.'),
  d('dd-89', '10/2024/TT-BTNMT', 'Thông tư 10/2024/TT-BTNMT Hồ sơ địa chính & Giấy chứng nhận QSDĐ', 'Đất đai & Đất rừng', 'Thông tư', '2024-07-31', '2024-08-01', 'Mẫu sổ đỏ mới gắn mã QR và cập nhật biến động đất đai.'),
  d('dd-90', '09/2024/TT-BTNMT', 'Thông tư 09/2024/TT-BTNMT Nội dung, cấu trúc CSDL quốc gia về đất đai', 'Đất đai & Đất rừng', 'Thông tư', '2024-07-31', '2024-08-01', 'Chuẩn cấu trúc dữ liệu không gian địa chính.'),
  d('dd-91', '37/VBHN-BNNMT', 'VBHN 37/VBHN-BNNMT Thống kê, kiểm kê đất đai', 'Đất đai & Đất rừng', 'Văn bản hợp nhất (VBHN)', '2025-08-11', '2025-08-11', 'Hướng dẫn thống kê, kiểm kê diện tích đất lâm nghiệp hàng năm.', { source: 'Đa nguồn chính thống' }),

  // ================= C. PCCC, CNCH & CHÁY RỪNG (18 VĂN BẢN) =================
  d('pc-92', '58/VBHN-VPQH', 'VBHN Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ (2026)', 'PCCC, CNCH & Cháy rừng', 'Văn bản hợp nhất (VBHN)', '2026-03-23', '2026-03-23', 'Hợp nhất Luật PCCC và CNCH 2024 với các luật sửa đổi liên quan an ninh trật tự & xây dựng.'),
  d('pc-93', '55/2024/QH15', 'Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ 2024', 'PCCC, CNCH & Cháy rừng', 'Luật / Bộ luật', '2024-11-29', '2025-07-01', 'Quy định toàn diện về phòng cháy, chữa cháy, cứu nạn cứu hộ và dẫn chiếu PCCCR.', { kbMatchHint: 'luat5_PCCC' }),
  d('pc-94', '118/2025/QH15', 'Luật sửa đổi 10 luật về an ninh, trật tự', 'PCCC, CNCH & Cháy rừng', 'Luật / Bộ luật', '2025-12-10', '2026-07-01', 'Điều chỉnh thẩm quyền kiểm tra, xử lý vi phạm PCCC và CNCH.'),
  d('pc-95', '135/2025/QH15', 'Luật Xây dựng 2025 (Điều 94 liên quan thẩm duyệt PCCC)', 'PCCC, CNCH & Cháy rừng', 'Luật / Bộ luật', '2025-12-10', '2026-07-01', 'Quy định điều kiện an toàn cháy công trình.'),
  d('pc-96', '105/2025/NĐ-CP', 'Nghị định 105/2025/NĐ-CP Chi tiết thi hành Luật PCCC và CNCH', 'PCCC, CNCH & Cháy rừng', 'Nghị định', '2025-05-15', '2025-07-01', 'Phân cấp quản lý cơ sở thuộc diện quản lý PCCC, phương án chữa cháy & CNCH.'),
  d('pc-97', '347/2026/NĐ-CP', 'Nghị định 347/2026/NĐ-CP sửa đổi NĐ 105/2025 & NĐ 106/2025 về PCCC', 'PCCC, CNCH & Cháy rừng', 'Nghị định', '2026-09-08', '2026-09-15', 'Cập nhật điều kiện kinh doanh dịch vụ PCCC và phối hợp chữa cháy rừng.'),
  d('pc-98', '106/2025/NĐ-CP', 'Nghị định 106/2025/NĐ-CP Xử phạt VPHC lĩnh vực PCCC và CNCH', 'PCCC, CNCH & Cháy rừng', 'Nghị định', '2025-05-15', '2025-07-01', 'Khung xử phạt vi phạm quy định an toàn phòng cháy và cứu nạn cứu hộ.'),
  d('pc-99', '69/2026/NĐ-CP', 'Nghị định 69/2026/NĐ-CP sửa đổi NĐ 106/2025 Xử phạt VPHC PCCC', 'PCCC, CNCH & Cháy rừng', 'Nghị định', '2026-03-06', '2026-04-20', 'Điều chỉnh thẩm quyền xử phạt vi phạm PCCC.'),
  d('pc-100', '43/CĐ-TTg', 'Công điện 43/CĐ-TTg Biện pháp cấp bách phòng cháy, chữa cháy rừng', 'PCCC, CNCH & Cháy rừng', 'Quyết định / NQ / CĐ', '2026-06-25', '2026-06-25', 'Chỉ đạo trực canh cảnh báo cháy rừng cấp IV, V, xử lý thực bì an toàn và huy động lực lượng 4 tại chỗ.', { isNew2026: true }),
  d('pc-101', '75/NQ-CP', 'Nghị quyết 75/NQ-CP Chương trình hành động thực hiện Chỉ thị 02-CT/TW về PCCC', 'PCCC, CNCH & Cháy rừng', 'Quyết định / NQ / CĐ', '2026-03-31', '2026-03-31', 'Tăng cường năng lực ứng phó sự cố cháy nổ và cháy rừng.', { isNew2026: true }),
  d('pc-102', '92/2026/VBHN-TT-BXD', 'VBHN 92/2026 Quy chuẩn kỹ thuật quốc gia QCVN 06:2022/BXD An toàn cháy', 'PCCC, CNCH & Cháy rừng', 'Văn bản hợp nhất (VBHN)', '2026-09-28', '2026-09-28', 'Quy chuẩn an toàn cháy cho nhà và công trình.'),
  d('pc-103', '36/2025/TT-BCA', 'Thông tư 36/2025/TT-BCA Chi tiết thi hành Luật PCCC và NĐ 105/2025', 'PCCC, CNCH & Cháy rừng', 'Thông tư', '2025-05-15', '2025-07-01', 'Biểu mẫu hồ sơ quản lý, kiểm tra và phương án PCCC.', { source: 'Đa nguồn chính thống' }),
  d('pc-104', '37/2025/TT-BCA', 'Thông tư 37/2025/TT-BCA Nhiệm vụ công tác PCCC & CNCH của CAND', 'PCCC, CNCH & Cháy rừng', 'Thông tư', '2025-05-15', '2025-07-01', 'Quy trình phối hợp chữa cháy và cứu nạn cứu hộ.', { source: 'Đa nguồn chính thống' }),
  d('pc-105', '38/2025/TT-BCA', 'Thông tư 38/2025/TT-BCA Thực hiện dân chủ trong công tác PCCC & CNCH', 'PCCC, CNCH & Cháy rừng', 'Thông tư', '2025-05-15', '2025-07-01', 'Công khai quy trình kiểm tra và giải quyết thủ tục PCCC.', { source: 'Đa nguồn chính thống' }),
  d('pc-106', '103/2025/TT-BCA', 'Thông tư 103/2025/TT-BCA Trang bị, bố trí phương tiện PCCC (QCVN 10:2025)', 'PCCC, CNCH & Cháy rừng', 'Thông tư', '2025-11-04', '2025-12-30', 'Tiêu chuẩn trang bị bình chữa cháy, máy bơm và phương tiện CNCH.', { source: 'Đa nguồn chính thống' }),
  d('pc-107', '109/2025/TT-BCA', 'Thông tư 109/2025/TT-BCA Quy trình xác minh, giải quyết vụ cháy', 'PCCC, CNCH & Cháy rừng', 'Thông tư', '2025-11-20', '2026-01-15', 'Quy trình điều tra nguyên nhân vụ cháy và phối hợp giám định thiệt hại.', { source: 'Đa nguồn chính thống' }),
  d('pc-108', '63/2025/TT-BXD', 'Thông tư 63/2025/TT-BXD Quản lý vật liệu, cấu kiện ngăn cháy, chống cháy', 'PCCC, CNCH & Cháy rừng', 'Thông tư', '2025-12-30', '2026-02-16', 'Quản lý chất lượng vật liệu chống cháy.', { source: 'Đa nguồn chính thống' }),
  d('pc-109', '1074/QĐ-BXD', 'Quyết định 1074/QĐ-BXD Giải pháp kỹ thuật nâng cao an toàn PCCC công trình', 'PCCC, CNCH & Cháy rừng', 'Quyết định / NQ / CĐ', '2026-06-29', '2026-06-29', 'Giải pháp kỹ thuật cải tạo an toàn cháy công trình hiện hữu.', { isNew2026: true })
];

export const CORE_LEGAL_METRICS: CoreLegalMetric[] = [
  { id: 'm1', label: 'Độ che phủ rừng quốc gia', value: '42%', citation: 'QĐ 2018/QĐ-TTg', detail: 'Duy trì ổn định tỷ lệ che phủ rừng toàn quốc 42% theo Quy hoạch lâm nghiệp 2021–2030.' },
  { id: 'm2', label: 'Trần phạt VPHC Lâm nghiệp', value: '500 triệu / 1 tỷ', citation: 'NĐ 146/2026/NĐ-CP', detail: 'Cá nhân tối đa 500 triệu đồng; Tổ chức tối đa 1 tỷ đồng (có hiệu lực từ 25/06/2026).' },
  { id: 'm3', label: 'Chuyển giao 05 Thông tư mới', value: '15/01/2027', citation: 'TT 63–67/2026/TT-BNNMT', detail: 'Thay thế đồng bộ TT 84/2025, 16/2025, 26/2025, 85/2025 và các TT định mức cũ.' },
  { id: 'm4', label: 'Hồ sơ lâm sản điện tử QR', value: 'Từ 15/01/2027', citation: 'TT 65/2026 & NĐ 372/2026', detail: 'Áp dụng Bảng kê lâm sản điện tử gắn mã QR và định danh truy xuất nguồn gốc.' },
  { id: 'm5', label: 'Định mức tuần tra bảo vệ rừng', value: '7,28–8,03 công/ha', citation: 'Phụ lục VII TT 67/2026', detail: 'Nhân hệ số khoảng cách Ki (1,00–1,05) và hệ số nguồn gốc rừng Kj; vật tư ≤ 5%.' },
  { id: 'm6', label: 'Các-bon rừng & Định giá', value: 'MRV & Chia sẻ lợi ích', citation: 'NĐ 180/2026 & TT 31/2026', detail: 'Khung pháp lý đo đạc, thẩm định, chuyển nhượng và chi trả dịch vụ hấp thụ các-bon.' },
  { id: 'm7', label: 'Chuẩn dữ liệu bản đồ rừng', value: 'VN-2000 • 48 trường', citation: 'TT 43/2026/TT-BNNMT', detail: 'Kiến trúc dữ liệu & Từ điển dữ liệu kiểm kê, theo dõi diễn biến rừng đồng bộ địa chính.' },
  { id: 'm8', label: 'Luật Đất đai 2026', value: '01/07/2027', citation: '47/2026/QH16', detail: '13 Chương, 112 Điều thay thế Luật Đất đai 2024 và VBHN 44/VBHN-VPQH.' }
];

export const LEGAL_LINEAGES: LegalLineageChain[] = [
  {
    id: 'chain-1',
    title: 'Chuỗi 1: Luật Lâm nghiệp & Hợp nhất',
    subtitle: 'Từ Luật gốc 2017 qua các lần sửa đổi đến VBHN 68/VBHN-VPQH',
    domain: 'Lâm nghiệp',
    steps: [
      { code: '16/2017/QH14', label: 'Luật Lâm nghiệp 2017', note: 'Hiệu lực 01/01/2019' },
      { code: '16/2023/QH15', label: 'Luật Giá 2023 (Đ73)', note: 'Sửa định giá rừng' },
      { code: '31/2024/QH15', label: 'Luật Đất đai 2024', note: 'Đồng bộ giao, chuyển đất rừng' },
      { code: '146/2025/QH15', label: 'Luật sửa 15 luật NN&MT', note: 'Phân cấp thẩm quyền' },
      { code: '68/VBHN-VPQH', label: 'VBHN Luật Lâm nghiệp', note: 'Ban hành 24/03/2026' }
    ]
  },
  {
    id: 'chain-2',
    title: 'Chuỗi 2: Nghị định thi hành Luật Lâm nghiệp',
    subtitle: 'NĐ 156/2018 qua 4 lần sửa đổi đến VBHN 13/VBHN-BNNMT',
    domain: 'Lâm nghiệp',
    steps: [
      { code: '156/2018/NĐ-CP', label: 'NĐ 156/2018 (Gốc)', note: 'Hướng dẫn Luật Lâm nghiệp' },
      { code: '91/2024/NĐ-CP', label: 'Sửa lần 1 (2024)', note: 'DVMTR, DLST, tận dụng' },
      { code: '183/2025/NĐ-CP', label: 'Sửa lần 2 (2025)', note: 'Dược liệu dưới tán rừng' },
      { code: '227/2025/NĐ-CP', label: 'Sửa lần 3 (2025)', note: 'Tạm sử dụng rừng' },
      { code: '42/2026/NĐ-CP', label: 'Sửa lần 4 (2026)', note: 'Bộ NN&MT, Hạt Kiểm lâm' },
      { code: '13/VBHN-BNNMT', label: 'VBHN NĐ 156 hợp nhất', note: 'Ban hành 06/02/2026' }
    ]
  },
  {
    id: 'chain-3',
    title: 'Chuỗi 3: Đại chuyển giao 05 Thông tư 2026 (15/01/2027)',
    subtitle: 'Thay thế đồng bộ các Thông tư 2023–2025 sang bộ TT 63–67/2026/TT-BNNMT',
    domain: 'Lâm nghiệp',
    steps: [
      { code: '84/2025/TT-BNNMT', label: 'TT 84 + TT 16 + TT 08', note: 'Chuyển sang TT 63/2026' },
      { code: '26/2025/TT-BNNMT', label: 'TT 26/2025 Lâm sản', note: 'Chuyển sang TT 65/2026 (QR)' },
      { code: '85/2025/TT-BNNMT', label: 'TT 85/2025 Loài quý hiếm', note: 'Chuyển sang TT 66/2026' },
      { code: '63/2026/TT-BNNMT', label: 'Bộ TT 63–67/2026', note: 'Hiệu lực 15/01/2027' }
    ]
  },
  {
    id: 'chain-4',
    title: 'Chuỗi 4: Đất đai & Đất rừng 2024 → 2027',
    subtitle: 'Từ Luật Đất đai 2024 qua Nghị quyết tháo gỡ đến Luật Đất đai 2026',
    domain: 'Đất đai & Đất rừng',
    steps: [
      { code: '31/2024/QH15', label: 'Luật Đất đai 2024', note: 'Hiệu lực 01/08/2024' },
      { code: '254/2025/QH15', label: 'NQ 254 Tháo gỡ vướng mắc', note: 'Hiệu lực 01/01/2026' },
      { code: '44/VBHN-VPQH', label: 'VBHN Luật Đất đai', note: 'Đến 30/06/2027' },
      { code: '47/2026/QH16', label: 'Luật Đất đai 2026', note: 'Hiệu lực 01/07/2027' }
    ]
  },
  {
    id: 'chain-5',
    title: 'Chuỗi 5: PCCC, CNCH & Phòng cháy chữa cháy rừng',
    subtitle: 'Luật PCCC 2024, NĐ 105–106, NĐ 347/2026 & Công điện 43/CĐ-TTg',
    domain: 'PCCC, CNCH & Cháy rừng',
    steps: [
      { code: '55/2024/QH15', label: 'Luật PCCC & CNCH 2024', note: 'Hiệu lực 01/07/2025' },
      { code: '105/2025/NĐ-CP', label: 'NĐ 105 & NĐ 106/2025', note: 'Chi tiết & Xử phạt PCCC' },
      { code: '347/2026/NĐ-CP', label: 'NĐ 347/2026 sửa đổi', note: 'Hiệu lực 15/09/2026' },
      { code: '58/VBHN-VPQH', label: 'VBHN Luật PCCC & CNCH', note: 'Hợp nhất 23/03/2026' },
      { code: '43/CĐ-TTg', label: 'Công điện 43/CĐ-TTg', note: 'Cấp bách PCCCR' }
    ]
  }
];

export const DOSSIER_ADVISOR_DOMAINS: DossierDomainRule[] = [
  {
    id: 'trtt',
    name: 'Chuyển mục đích sử dụng rừng & Trồng rừng thay thế',
    domain: 'Lâm nghiệp',
    milestoneDate: '15/01/2027',
    preMilestone: 'Điều 19–21 Luật Lâm nghiệp (68/VBHN-VPQH), 13/VBHN-BNNMT (NĐ 156 hợp nhất) và Thông tư 84/2025/TT-BNNMT.',
    postMilestone: 'Điều 19–21 Luật Lâm nghiệp (68/VBHN-VPQH), 13/VBHN-BNNMT và Thông tư 63/2026/TT-BNNMT (từ 15/01/2027).',
    transitionRule: 'Hồ sơ đề nghị chấp thuận phương án trồng rừng thay thế đã nộp hợp lệ trước 15/01/2027 tiếp tục giải quyết theo TT 84/2025/TT-BNNMT (Điều 22 TT 63/2026).',
    relatedCodes: ['68/VBHN-VPQH', '13/VBHN-BNNMT', '84/2025/TT-BNNMT', '63/2026/TT-BNNMT'],
    authority: 'UBND cấp tỉnh (hoặc HĐND/Thủ tướng đối với diện tích rừng tự nhiên/đặc dụng/phòng hộ theo phân cấp NĐ 136/2025 & Luật 146/2025); Sở NN&MT thẩm định phương án TRTT trong 15–20 ngày làm việc.',
    dossiers: [
      'Văn bản đề nghị quyết định chủ trương chuyển mục đích sử dụng rừng / Phương án trồng rừng thay thế',
      'Báo cáo thuyết minh hiện trạng rừng & Bản đồ giải thửa VN-2000 (tiểu khu, khoảnh, lô)',
      'Chứng từ nộp tiền vào Quỹ Bảo vệ và Phát triển rừng (nếu không tự trồng rừng thay thế)'
    ],
    steps: [
      'Bước 1: Kiểm tra quy hoạch 3 loại rừng (QĐ 2018/QĐ-TTg) và khảo sát hiện trạng rừng ngoài thực địa (phân biệt rừng tự nhiên vs rừng trồng).',
      'Bước 2: Lập hồ sơ trình cấp có thẩm quyền quyết định chủ trương chuyển mục đích sử dụng rừng sang mục đích khác.',
      'Bước 3: Lập Phương án tự trồng rừng thay thế (hoặc đề nghị nộp tiền trồng rừng thay thế) trình Sở NN&MT / UBND tỉnh chấp thuận.',
      'Bước 4: Hoàn thành nghĩa vụ nộp tiền hoặc nghiệm thu trồng rừng thay thế, sau đó thực hiện thủ tục quyết định chuyển mục đích sử dụng rừng và cập nhật diễn biến rừng.'
    ],
    riskNote: 'Không được tự ý phát dọn, san ủi đất có rừng khi chưa có Quyết định chuyển mục đích sử dụng rừng và hoàn thành nghĩa vụ TRTT; nếu vi phạm sẽ bị xử phạt theo Điều 20 NĐ 146/2026 hoặc truy cứu Điều 243 BLHS.'
  },
  {
    id: 'qlrbv',
    name: 'Lập & Phê duyệt Phương án Quản lý rừng bền vững',
    domain: 'Lâm nghiệp',
    milestoneDate: '15/01/2027',
    preMilestone: 'Áp dụng TT 84/2025/TT-BNNMT và TT 16/2025/TT-BNNMT (thẩm quyền thẩm định, phê duyệt cấp tỉnh/chủ rừng).',
    postMilestone: 'Áp dụng Thông tư 63/2026/TT-BNNMT kèm hệ thống mẫu biểu mới từ 15/01/2027.',
    transitionRule: 'Phương án QLRBV đã phê duyệt trước 15/01/2027 tiếp tục thực hiện đến hết kỳ hoặc rà soát điều chỉnh theo TT 63/2026 khi có biến động lớn.',
    relatedCodes: ['68/VBHN-VPQH', '84/2025/TT-BNNMT', '16/2025/TT-BNNMT', '63/2026/TT-BNNMT'],
    authority: 'Sở NN&MT thẩm định, trình UBND cấp tỉnh phê duyệt (đối với Ban quản lý rừng, công ty lâm nghiệp) hoặc Chủ rừng là tổ chức tự phê duyệt theo phân cấp.',
    dossiers: [
      'Tờ trình đề nghị phê duyệt Phương án QLRBV',
      'Thuyết minh Phương án QLRBV (mục tiêu, chu kỳ kinh doanh, giải pháp lâm sinh, bảo vệ đa dạng sinh học)',
      'Hệ thống bản đồ hiện trạng & quy hoạch sử dụng đất lâm nghiệp chuẩn VN-2000'
    ],
    steps: [
      'Bước 1: Đánh giá tài nguyên rừng, ranh giới tiểu khu/khoảnh/lô và hiện trạng đa dạng sinh học trên lâm phần được giao.',
      'Bước 2: Xây dựng dự thảo Phương án QLRBV (bao gồm kế hoạch khai thác, trồng lại rừng, PCCCR, du lịch sinh thái nếu có).',
      'Bước 3: Trình Sở NN&MT tổ chức thẩm định (lấy ý kiến Hạt Kiểm lâm và chính quyền địa phương).',
      'Bước 4: Phê duyệt, công bố Phương án QLRBV và tổ chức thực hiện kế hoạch hàng năm.'
    ],
    riskNote: 'Chủ rừng là tổ chức bắt buộc phải có Phương án QLRBV được duyệt mới đủ điều kiện khai thác gỗ rừng tự nhiên/rừng trồng hoặc cho thuê môi trường rừng kinh doanh du lịch sinh thái.'
  },
  {
    id: 'kkr',
    name: 'Điều tra, Kiểm kê & Theo dõi diễn biến rừng (DBR)',
    domain: 'Lâm nghiệp',
    milestoneDate: '15/01/2027',
    preMilestone: 'TT 84/2025/TT-BNNMT, TT 11/2024/TT-BNNPTNT, VBHN 06/VBHN-BNNMT và chuẩn dữ liệu TT 43/2026/TT-BNNMT.',
    postMilestone: 'TT 63/2026/TT-BNNMT, TT 67/2026/TT-BNNMT và Từ điển dữ liệu lâm nghiệp TT 43/2026/TT-BNNMT (VN-2000, 48 trường).',
    transitionRule: 'Các dự án kiểm kê rừng đang triển khai theo dự toán phê duyệt trước 15/01/2027 được hoàn thành nghiệm thu theo định mức cũ.',
    relatedCodes: ['43/2026/TT-BNNMT', '84/2025/TT-BNNMT', '63/2026/TT-BNNMT', '67/2026/TT-BNNMT'],
    authority: 'Hạt Kiểm lâm cấp cơ sở / Chủ rừng cập nhật biến động; Chi cục Kiểm lâm tổng hợp trình Sở NN&MT và UBND tỉnh công bố hiện trạng rừng hàng năm.',
    dossiers: [
      'Phiếu điều tra/cập nhật biến động lô rừng & ảnh vệ tinh/thực địa chứng minh',
      'File bản đồ không gian (.shp / .tab) hệ tọa độ VN-2000 đủ 48 trường thuộc tính theo TT 43/2026',
      'Biên bản kiểm tra, nghiệm thu kết quả theo dõi diễn biến rừng'
    ],
    steps: [
      'Bước 1: Thu thập ảnh viễn thám (Sentinel-2/Planet) và thông báo biến động từ chủ rừng, UBND cấp xã.',
      'Bước 2: Kiểm tra thực địa bằng máy GPS / App Bảo vệ rừng để xác minh diện tích tăng (trồng mới, khoanh nuôi) hoặc giảm (cháy rừng, phá rừng, chuyển mục đích).',
      'Bước 3: Biên tập bản đồ lô rừng chuẩn VN-2000 (48 trường) trên GeoGIS / QGIS / MapInfo và đồng bộ lên Hệ thống theo dõi diễn biến rừng quốc gia.',
      'Bước 4: Tổng hợp số liệu diện tích, độ che phủ rừng trình UBND cấp tỉnh công bố hiện trạng rừng trước 31/01 hàng năm.'
    ],
    riskNote: 'Phải kiểm tra chồng lấn ranh giới thửa đất địa chính (TT 19/2026) để tránh sai lệch diện tích giữa sổ đỏ đất lâm nghiệp và bản đồ kiểm kê rừng.'
  },
  {
    id: 'lamsan',
    name: 'Khai thác, Lưu thông Lâm sản & Bảng kê mã QR',
    domain: 'Lâm nghiệp',
    milestoneDate: '15/01/2027',
    preMilestone: '14/VBHN-BNNMT (VNTLAS), 04/VBHN-BNNMT và Thông tư 26/2025/TT-BNNMT.',
    postMilestone: 'Thông tư 65/2026/TT-BNNMT (Bảng kê lâm sản điện tử mã QR) và NĐ 372/2026/NĐ-CP về định danh truy xuất nguồn gốc.',
    transitionRule: 'Bảng kê lâm sản đã xác nhận trước 15/01/2027 tiếp tục có giá trị lưu thông đến khi hoàn tất giao dịch.',
    relatedCodes: ['14/VBHN-BNNMT', '372/2026/NĐ-CP', '26/2025/TT-BNNMT', '65/2026/TT-BNNMT'],
    authority: 'Chủ rừng tự lập Bảng kê lâm sản (với gỗ rừng trồng thông thường); Hạt Kiểm lâm sở tại xác nhận nguồn gốc gỗ rừng tự nhiên, gỗ quý hiếm (IA, IIA) và xử lý tài sản xác lập sở hữu toàn dân.',
    dossiers: [
      'Bảng kê lâm sản (bản giấy hoặc Bảng kê điện tử mã QR theo mẫu TT 65/2026)',
      'Hồ sơ nguồn gốc: Quyết định giao đất/rừng, Phương án khai thác hoặc Hợp đồng mua bán hợp pháp',
      'Hồ sơ đóng búa Kiểm lâm (đối với gỗ tròn rừng tự nhiên thuộc diện phải đóng búa)'
    ],
    steps: [
      'Bước 1: Chủ rừng thông báo kế hoạch khai thác (đối với gỗ rừng trồng) hoặc trình duyệt phương án khai thác (với gỗ tận dụng/tận thu rừng tự nhiên).',
      'Bước 2: Đo đếm khối lượng (m³), trọng lượng (kg) từng lóng/khúc gỗ và lập Bảng kê lâm sản chi tiết.',
      'Bước 3: Đề nghị Hạt Kiểm lâm kiểm tra, xác nhận nguồn gốc (nếu thuộc diện kiểm lâm xác nhận) hoặc xuất mã QR truy xuất nguồn gốc.',
      'Bước 4: Mang theo đầy đủ Bảng kê lâm sản hợp lệ suốt quá trình vận chuyển, chế biến và lưu giữ hồ sơ tối thiểu 5 năm.'
    ],
    riskNote: 'Vận chuyển lâm sản không có Bảng kê lâm sản hợp pháp sẽ bị tịch thu lâm sản và phạt tiền theo Điều 22–23 NĐ 146/2026/NĐ-CP.'
  },
  {
    id: 'cites',
    name: 'Quản lý Loài nguy cấp, quý, hiếm & CITES',
    domain: 'Lâm nghiệp',
    milestoneDate: '15/01/2027',
    preMilestone: 'NĐ 06/2019, NĐ 84/2021 và Thông tư 85/2025/TT-BNNMT (Danh mục IA, IIA, IB, IIB).',
    postMilestone: 'Thông tư 66/2026/TT-BNNMT thay thế TT 85/2025/TT-BNNMT từ 15/01/2027.',
    transitionRule: 'Giấy phép CITES và mã số cơ sở nuôi trồng đã cấp trước 15/01/2027 tiếp tục sử dụng đến hết thời hạn ghi trên giấy phép.',
    relatedCodes: ['06/2019/NĐ-CP', '84/2021/NĐ-CP', '85/2025/TT-BNNMT', '66/2026/TT-BNNMT'],
    authority: 'Cơ quan thẩm quyền quản lý CITES Việt Nam cấp phép xuất/nhập khẩu; Chi cục Kiểm lâm cấp tỉnh cấp mã số cơ sở nuôi, trồng loài nguy cấp Nhóm II/Phụ lục CITES.',
    dossiers: [
      'Đơn đề nghị cấp mã số cơ sở nuôi, trồng / cấp phép CITES',
      'Hồ sơ chứng minh nguồn gốc hợp pháp của mẫu vật/cá thể giống ban đầu',
      'Sổ theo dõi biến động tăng giảm số lượng cá thể nuôi, trồng'
    ],
    steps: [
      'Bước 1: Tra cứu chính xác tên khoa học của loài trong Danh mục TT 85/2025 (hoặc TT 66/2026) để xác định thuộc Nhóm IA/IB hay IIA/IIB.',
      'Bước 2: Nếu là Nhóm IA/IB: nghiêm cấm khai thác, nuôi nhốt, buôn bán vì mục đích thương mại; chỉ phục vụ bảo tồn/nghiên cứu khoa học khi được phép.',
      'Bước 3: Nếu nuôi trồng Nhóm IIA/IIB hợp pháp: đăng ký cấp mã số cơ sở tại Chi cục Kiểm lâm và ghi chép sổ theo dõi thế hệ F1, F2.',
      'Bước 4: Khi phát hiện mẫu vật động vật hoang dã trái phép, lập biên bản tạm giữ, cứu hộ và chuyển giao cơ quan có thẩm quyền.'
    ],
    riskNote: 'Chỉ 01 cá thể động vật Nhóm IB (hoặc bộ phận không thể tách rời sự sống) vi phạm trái phép đã đủ yếu tố cấu thành tội phạm theo Điều 244 Bộ luật Hình sự.'
  },
  {
    id: 'xlvphc',
    name: 'Xử phạt VPHC Lâm nghiệp & Chuyển hồ sơ Hình sự',
    domain: 'Lâm nghiệp',
    milestoneDate: '25/06/2026',
    preMilestone: 'Hành vi xảy ra và kết thúc trước 25/06/2026 áp dụng NĐ 35/2019/NĐ-CP (trừ trường hợp NĐ 146/2026 có lợi hơn).',
    postMilestone: 'Nghị định 146/2026/NĐ-CP (hiệu lực 25/06/2026) và đối chiếu ngưỡng Điều 232, 234, 243, 244 Bộ luật Hình sự.',
    transitionRule: 'Kiểm tra thời điểm xảy ra hành vi và áp dụng nguyên tắc có lợi theo Luật Xử lý vi phạm hành chính.',
    relatedCodes: ['146/2026/NĐ-CP', '35/2019/NĐ-CP', '100/2015/QH13'],
    authority: 'Kiểm lâm (Kiểm lâm viên, Trạm trưởng, Hạt trưởng, Chi cục trưởng, Cục trưởng), Chủ tịch UBND cấp xã/tỉnh, Công an, Bộ đội Biên phòng, Cảnh sát biển, Hải quan, Quản lý thị trường.',
    dossiers: [
      'Biên bản vi phạm hành chính (Mẫu 01 NĐ 190/2025) lập tại hiện trường',
      'Biên bản khám nghiệm hiện trường, đo đếm diện tích rừng thiệt hại (m²) / khối lượng gỗ (m³)',
      'Quyết định trưng cầu giám định loài, định giá tài sản thiệt hại (nếu có dấu hiệu hình sự)'
    ],
    steps: [
      'Bước 1: Ngăn chặn ngay hành vi vi phạm, bảo vệ hiện trường và lập Biên bản vi phạm hành chính đúng thời hạn.',
      'Bước 2: Đo đếm chính xác diện tích rừng thiệt hại (theo loại rừng SX/PH/ĐD), khối lượng gỗ (m³), hoặc số lượng cá thể động vật.',
      'Bước 3: Đối chiếu ngay ngưỡng Hình sự (Điều 232, 243, 244 BLHS) — nếu đạt/vượt ngưỡng phải chuyển hồ sơ sang Cơ quan điều tra.',
      'Bước 4: Nếu xử phạt hành chính, xác định đúng thẩm quyền (lưu ý Chủ tịch UBND cấp xã được nâng thẩm quyền theo NĐ 146/2026) và ra Quyết định xử phạt + buộc khắc phục hậu quả.'
    ],
    riskNote: 'Hành vi phá rừng tự nhiên có mức phạt tiền gấp 2 lần rừng trồng; cần dùng phân hệ "Tra cứu XLVPHC" trên web để tính tự động khung phạt và ngưỡng hình sự.'
  },
  {
    id: 'carbon',
    name: 'Dịch vụ Môi trường rừng (DVMTR) & Tín chỉ Các-bon',
    domain: 'Lâm nghiệp',
    milestoneDate: '15/07/2026',
    preMilestone: 'NĐ 156/2018 & NĐ 91/2024/NĐ-CP (13/VBHN-BNNMT) về chi trả DVMTR.',
    postMilestone: 'Đồng thời áp dụng NĐ 180/2026/NĐ-CP và TT 31/2026/TT-BNNMT cho dịch vụ hấp thụ, lưu giữ các-bon của rừng.',
    transitionRule: 'Các thỏa thuận chi trả DVMTR đang thực hiện tiếp tục ổn định; dự án tín chỉ các-bon mới tuân thủ MRV theo NĐ 180/2026.',
    relatedCodes: ['13/VBHN-BNNMT', '180/2026/NĐ-CP', '31/2026/TT-BNNMT'],
    authority: 'Quỹ Bảo vệ và Phát triển rừng Trung ương / cấp tỉnh điều phối thu – chi DVMTR; Bộ NN&MT quản lý hạn ngạch và xác nhận chuyển nhượng tín chỉ các-bon rừng.',
    dossiers: [
      'Hồ sơ xác định diện tích rừng cung ứng DVMTR (bản đồ lưu vực, hợp đồng giao khoán bảo vệ rừng)',
      'Hồ sơ thiết lập ô tiêu chuẩn, báo cáo đo đạc – báo cáo – thẩm định (MRV) trữ lượng các-bon (nếu làm dự án các-bon)',
      'Phương án chi trả, chia sẻ lợi ích cho chủ rừng và cộng đồng nhận khoán'
    ],
    steps: [
      'Bước 1: Rà soát diện tích rừng đủ điều kiện cung ứng DVMTR trong lưu vực thủy điện, nước sạch, du lịch sinh thái.',
      'Bước 2: Ký hợp đồng ủy thác chi trả qua Quỹ Bảo vệ và Phát triển rừng hoặc hợp đồng chi trả trực tiếp.',
      'Bước 3: Đối với dự án các-bon rừng: thực hiện kiểm kê sinh khối, thiết lập đường cơ sở và thẩm định MRV theo NĐ 180/2026.',
      'Bước 4: Nghiệm thu kết quả bảo vệ rừng hàng năm trước khi giải ngân kinh phí cho chủ rừng và hộ nhận khoán.'
    ],
    riskNote: 'Chỉ diện tích rừng có chủ rõ ràng và được kiểm tra nghiệm thu thực tế không bị mất rừng mới được thanh toán tiền DVMTR / tín chỉ các-bon.'
  },
  {
    id: 'pcccr',
    name: 'Phòng cháy, chữa cháy rừng (PCCCR) & CNCH',
    domain: 'PCCC, CNCH & Cháy rừng',
    milestoneDate: '15/09/2026',
    preMilestone: 'Luật PCCC 55/2024/QH15, NĐ 105/2025/NĐ-CP và NĐ 156/2018.',
    postMilestone: '58/VBHN-VPQH, NĐ 347/2026/NĐ-CP và Công điện 43/CĐ-TTg về biện pháp cấp bách PCCCR.',
    transitionRule: 'Phương án PCCCR của chủ rừng thực hiện lồng ghép đồng bộ với phương án chữa cháy cấp xã theo mô hình 4 tại chỗ.',
    relatedCodes: ['58/VBHN-VPQH', '105/2025/NĐ-CP', '347/2026/NĐ-CP', '43/CĐ-TTg'],
    authority: 'Chủ rừng chịu trách nhiệm chính trên lâm phần; Chủ tịch UBND các cấp chỉ huy chữa cháy theo phương châm 4 tại chỗ; Kiểm lâm & Cảnh sát PCCC phối hợp ứng cứu.',
    dossiers: [
      'Phương án Phòng cháy, chữa cháy rừng (PCCCR) hàng năm của chủ rừng / UBND cấp xã',
      'Sổ theo dõi dự báo cấp cháy rừng (cấp I–V) và lịch trực canh mùa khô',
      'Biên bản kiểm tra công trình đường băng cản lửa, chòi canh lửa và phương tiện chữa cháy'
    ],
    steps: [
      'Bước 1: Lập Phương án PCCCR trước mùa khô, xác định vùng trọng điểm cháy (rừng thông, khộp, tràm, tre nứa).',
      'Bước 2: Phát dọn thực bì có kiểm soát, làm mới và tu sửa đường băng cản lửa, hồ chứa nước, bảng nội quy.',
      'Bước 3: Theo dõi bản tin cảnh báo cháy rừng hàng ngày; khi dự báo cấp IV–V phải tổ chức trực 24/24 và kiểm soát người ra vào rừng.',
      'Bước 4: Khi có điểm phát nhiệt/cháy rừng: huy động ngay lực lượng 4 tại chỗ dập lửa, đồng thời báo cáo Hạt Kiểm lâm và điều tra nguyên nhân sau cháy.'
    ],
    riskNote: 'Đốt nương rẫy, xử lý thực bì không thông báo hoặc đốt vào ngày dự báo cháy rừng cấp IV, V dẫn đến cháy lan vào rừng sẽ bị xử phạt nặng hoặc truy cứu trách nhiệm hình sự.'
  }
];
