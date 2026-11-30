export interface ViolationArticle {
  id: string;
  articleNum: number;
  title: string;
  shortDesc: string;
  category: 'Rừng & Đất rừng' | 'Khai thác & Lâm sản' | 'Bảo vệ & PCCCR' | 'Động vật rừng';
  inputType: 'area_forest' | 'timber_volume' | 'fire_damage' | 'deforestation' | 'wildlife' | 'transport' | 'clause_select';
  forestOptions?: string[];
  productOptions?: string[];
  clauseOptions?: { label: string; minFine: number; maxFine: number; citation: string; supplementary: string; remediation: string }[];
  criminalArticle?: { code: string; title: string; thresholdText: string };
  baseSupplementary: string;
  baseRemediation: string;
}

export const ND146_ARTICLES: ViolationArticle[] = [
  {
    id: 'dieu-10',
    articleNum: 10,
    title: 'Lấn, chiếm rừng',
    shortDesc: 'Hành vi lấn, chiếm diện tích rừng trái quy định pháp luật (Điều 10 NĐ 146/2026/NĐ-CP).',
    category: 'Rừng & Đất rừng',
    inputType: 'area_forest',
    forestOptions: [
      'Rừng chưa thành rừng / Đất lâm nghiệp',
      'Rừng sản xuất (rừng trồng)',
      'Rừng sản xuất (rừng tự nhiên)',
      'Rừng phòng hộ (rừng trồng)',
      'Rừng phòng hộ (rừng tự nhiên)',
      'Rừng đặc dụng (rừng trồng)',
      'Rừng đặc dụng (rừng tự nhiên)'
    ],
    criminalArticle: {
      code: 'Điều 243 BLHS',
      title: 'Tội hủy hoại rừng (nếu kèm chặt phá cây rừng)',
      thresholdText: 'Rừng sản xuất từ 5.000 m²; Rừng phòng hộ từ 3.000 m²; Rừng đặc dụng từ 1.000 m² trở lên.'
    },
    baseSupplementary: 'Tịch thu tang vật, phương tiện vi phạm hành chính đối với hành vi lấn, chiếm rừng.',
    baseRemediation: 'Buộc trả lại diện tích rừng đã lấn, chiếm; buộc khôi phục lại tình trạng ban đầu của rừng.'
  },
  {
    id: 'dieu-11',
    articleNum: 11,
    title: 'Sử dụng môi trường rừng trái quy định',
    shortDesc: 'Tổ chức du lịch sinh thái, nghỉ dưỡng, giải trí hoặc sử dụng môi trường rừng không phép.',
    category: 'Rừng & Đất rừng',
    inputType: 'clause_select',
    clauseOptions: [
      {
        label: 'Khoản 1: Sử dụng môi trường rừng kinh doanh du lịch sinh thái không đúng phương án được duyệt',
        minFine: 5_000_000,
        maxFine: 10_000_000,
        citation: 'Khoản 1, Điều 11, NĐ 146/2026/NĐ-CP',
        supplementary: 'Đình chỉ hoạt động kinh doanh dịch vụ môi trường rừng từ 01 đến 03 tháng.',
        remediation: 'Buộc khôi phục lại tình trạng ban đầu; nộp lại số lợi bất hợp pháp.'
      },
      {
        label: 'Khoản 2: Tự ý xây dựng công trình, hạ tầng phục vụ du lịch trong rừng phòng hộ, đặc dụng',
        minFine: 15_000_000,
        maxFine: 30_000_000,
        citation: 'Khoản 2, Điều 11, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tịch thu phương tiện, công cụ vi phạm.',
        remediation: 'Buộc tháo dỡ công trình xây dựng trái phép và khôi phục lại tình trạng ban đầu.'
      }
    ],
    baseSupplementary: 'Tịch thu tang vật, phương tiện vi phạm.',
    baseRemediation: 'Buộc khôi phục tình trạng ban đầu và nộp lại số lợi bất hợp pháp.'
  },
  {
    id: 'dieu-12',
    articleNum: 12,
    title: 'Vi phạm chi trả DVMTR',
    shortDesc: 'Vi phạm quy định về kê khai, nộp, quản lý và sử dụng tiền dịch vụ môi trường rừng.',
    category: 'Rừng & Đất rừng',
    inputType: 'clause_select',
    clauseOptions: [
      {
        label: 'Khoản 1: Chậm kê khai hoặc kê khai không đầy đủ diện tích, sản lượng tính tiền DVMTR',
        minFine: 3_000_000,
        maxFine: 7_000_000,
        citation: 'Khoản 1, Điều 12, NĐ 146/2026/NĐ-CP',
        supplementary: 'Không áp dụng.',
        remediation: 'Buộc kê khai bổ sung và nộp đủ số tiền DVMTR còn thiếu.'
      },
      {
        label: 'Khoản 2: Chậm chi trả tiền DVMTR từ 03 tháng trở lên hoặc sử dụng sai mục đích',
        minFine: 15_000_000,
        maxFine: 30_000_000,
        citation: 'Khoản 2, Điều 12, NĐ 146/2026/NĐ-CP',
        supplementary: 'Không áp dụng.',
        remediation: 'Buộc nộp đủ số tiền DVMTR và tiền lãi chậm nộp theo quy định.'
      }
    ],
    baseSupplementary: 'Không áp dụng.',
    baseRemediation: 'Buộc nộp đủ số tiền dịch vụ môi trường rừng theo quy định.'
  },
  {
    id: 'dieu-13',
    articleNum: 13,
    title: 'Vi phạm quản lý rừng bền vững',
    shortDesc: 'Không lập hoặc thực hiện không đúng Phương án quản lý rừng bền vững, chứng chỉ rừng.',
    category: 'Rừng & Đất rừng',
    inputType: 'clause_select',
    clauseOptions: [
      {
        label: 'Khoản 1: Không lập Phương án quản lý rừng bền vững đối với chủ rừng là tổ chức',
        minFine: 10_000_000,
        maxFine: 20_000_000,
        citation: 'Khoản 1, Điều 13, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tạm dừng khai thác lâm sản cho đến khi có phương án được phê duyệt.',
        remediation: 'Buộc lập và trình phê duyệt Phương án quản lý rừng bền vững.'
      },
      {
        label: 'Khoản 2: Thực hiện sai chỉ tiêu khai thác, nuôi dưỡng rừng trong phương án đã duyệt',
        minFine: 20_000_000,
        maxFine: 40_000_000,
        citation: 'Khoản 2, Điều 13, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tịch thu lâm sản khai thác vượt quy định.',
        remediation: 'Buộc trồng lại rừng hoặc thực hiện biện pháp lâm sinh khắc phục.'
      }
    ],
    baseSupplementary: 'Tạm dừng khai thác lâm sản.',
    baseRemediation: 'Buộc hoàn thiện phương án quản lý rừng bền vững.'
  },
  {
    id: 'dieu-14',
    articleNum: 14,
    title: 'Vi phạm hồ sơ, thủ tục khai thác LS hợp pháp',
    shortDesc: 'Khai thác lâm sản hợp pháp nhưng thiếu hồ sơ, sai vị trí lô khoảnh hoặc không đóng búa kiểm lâm.',
    category: 'Khai thác & Lâm sản',
    inputType: 'clause_select',
    clauseOptions: [
      {
        label: 'Khoản 1: Không thông báo trước khi khai thác rừng trồng hoặc thiếu bảng kê lâm sản',
        minFine: 1_000_000,
        maxFine: 3_000_000,
        citation: 'Khoản 1, Điều 14, NĐ 146/2026/NĐ-CP',
        supplementary: 'Không áp dụng.',
        remediation: 'Buộc hoàn thiện hồ sơ khai thác và bảng kê lâm sản theo quy định.'
      },
      {
        label: 'Khoản 2: Khai thác sai vị trí tiểu khu, khoảnh, lô hoặc vượt cường độ khai thác cho phép',
        minFine: 10_000_000,
        maxFine: 25_000_000,
        citation: 'Khoản 2, Điều 14, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tịch thu phần lâm sản khai thác sai vị trí hoặc vượt khối lượng.',
        remediation: 'Buộc trồng bổ sung, phục hồi trạng thái rừng.'
      }
    ],
    baseSupplementary: 'Tịch thu lâm sản khai thác sai quy định.',
    baseRemediation: 'Buộc hoàn thiện hồ sơ lâm sản hợp pháp.'
  },
  {
    id: 'dieu-15',
    articleNum: 15,
    title: 'Khai thác lâm sản rừng trồng trái phép',
    shortDesc: 'Khai thác gỗ và lâm sản ngoài gỗ trong rừng trồng trái quy định (Điều 15 NĐ 146/2026/NĐ-CP).',
    category: 'Khai thác & Lâm sản',
    inputType: 'timber_volume',
    forestOptions: ['Rừng sản xuất (rừng trồng)', 'Rừng phòng hộ (rừng trồng)', 'Rừng đặc dụng (rừng trồng)'],
    productOptions: ['Gỗ thông thường', 'Gỗ Nhóm IIA', 'Gỗ Nhóm IA', 'Lâm sản ngoài gỗ (theo giá trị)'],
    criminalArticle: {
      code: 'Điều 232 BLHS',
      title: 'Tội vi phạm quy định về khai thác, bảo vệ rừng và lâm sản',
      thresholdText: 'Gỗ rừng trồng từ 20 m³ (thông thường) hoặc trị giá từ 50 triệu đồng trở lên (tùy loại rừng).'
    },
    baseSupplementary: 'Tịch thu toàn bộ lâm sản khai thác trái phép và phương tiện vi phạm.',
    baseRemediation: 'Buộc trồng lại rừng hoặc thanh toán chi phí trồng lại rừng đối với diện tích bị thiệt hại.'
  },
  {
    id: 'dieu-16',
    articleNum: 16,
    title: 'Khai thác rừng tự nhiên trái phép',
    shortDesc: 'Khai thác gỗ, thực vật rừng tự nhiên trái phép theo nhóm gỗ và loại rừng (Điều 16 NĐ 146/2026/NĐ-CP).',
    category: 'Khai thác & Lâm sản',
    inputType: 'timber_volume',
    forestOptions: ['Rừng sản xuất (rừng tự nhiên)', 'Rừng phòng hộ (rừng tự nhiên)', 'Rừng đặc dụng (rừng tự nhiên)'],
    productOptions: ['Gỗ thông thường', 'Gỗ Nhóm IIA', 'Gỗ Nhóm IA', 'Thực vật rừng ngoài gỗ'],
    criminalArticle: {
      code: 'Điều 232 BLHS',
      title: 'Tội vi phạm quy định về khai thác, bảo vệ rừng và lâm sản',
      thresholdText: 'Rừng tự nhiên: từ 10 m³ gỗ thông thường (SX), 7 m³ (PH), 3 m³ (ĐD) hoặc gỗ Nhóm IA từ 1 m³.'
    },
    baseSupplementary: 'Tịch thu tang vật, phương tiện vi phạm hành chính.',
    baseRemediation: 'Buộc trồng lại rừng hoặc nộp tiền tương ứng chi phí phục hồi rừng.'
  },
  {
    id: 'dieu-17',
    articleNum: 17,
    title: 'Vi phạm quản lý giống cây trồng LN',
    shortDesc: 'Sản xuất, kinh doanh giống cây trồng lâm nghiệp không rõ nguồn gốc, không đạt tiêu chuẩn.',
    category: 'Khai thác & Lâm sản',
    inputType: 'clause_select',
    clauseOptions: [
      {
        label: 'Khoản 1: Không lưu giữ hồ sơ nguồn gốc lô giống cây trồng lâm nghiệp',
        minFine: 3_000_000,
        maxFine: 5_000_000,
        citation: 'Khoản 1, Điều 17, NĐ 146/2026/NĐ-CP',
        supplementary: 'Không áp dụng.',
        remediation: 'Buộc bổ sung hồ sơ nguồn gốc giống.'
      },
      {
        label: 'Khoản 3: Kinh doanh giống cây trồng lâm nghiệp giả, không đảm bảo chất lượng',
        minFine: 15_000_000,
        maxFine: 30_000_000,
        citation: 'Khoản 3, Điều 17, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tịch thu lô giống vi phạm; đình chỉ hoạt động kinh doanh giống.',
        remediation: 'Buộc tiêu hủy lô giống kém chất lượng và bồi thường thiệt hại.'
      }
    ],
    baseSupplementary: 'Tịch thu lô giống vi phạm.',
    baseRemediation: 'Buộc thu hồi, tiêu hủy giống không đạt chuẩn.'
  },
  {
    id: 'dieu-18',
    articleNum: 18,
    title: 'Vi phạm quy định về trồng rừng',
    shortDesc: 'Không thực hiện nghĩa vụ trồng rừng thay thế hoặc trồng rừng sai mật độ, loài cây quy định.',
    category: 'Rừng & Đất rừng',
    inputType: 'clause_select',
    clauseOptions: [
      {
        label: 'Khoản 1: Trồng rừng không đúng thiết kế kỹ thuật, mật độ, loài cây đã phê duyệt',
        minFine: 5_000_000,
        maxFine: 10_000_000,
        citation: 'Khoản 1, Điều 18, NĐ 146/2026/NĐ-CP',
        supplementary: 'Không áp dụng.',
        remediation: 'Buộc trồng bổ sung đảm bảo mật độ và cơ cấu loài cây.'
      },
      {
        label: 'Khoản 2: Chậm nộp tiền trồng rừng thay thế quá thời hạn quy định',
        minFine: 20_000_000,
        maxFine: 50_000_000,
        citation: 'Khoản 2, Điều 18, NĐ 146/2026/NĐ-CP',
        supplementary: 'Không áp dụng.',
        remediation: 'Buộc nộp đủ tiền trồng rừng thay thế vào Quỹ Bảo vệ và Phát triển rừng.'
      }
    ],
    baseSupplementary: 'Không áp dụng.',
    baseRemediation: 'Buộc hoàn thành nghĩa vụ trồng rừng thay thế.'
  },
  {
    id: 'dieu-19',
    articleNum: 19,
    title: 'Vi phạm bảo vệ rừng',
    shortDesc: 'Chăn thả gia súc trái phép, mang công cụ chặt phá vào rừng, xả chất thải gây hại rừng.',
    category: 'Bảo vệ & PCCCR',
    inputType: 'clause_select',
    clauseOptions: [
      {
        label: 'Khoản 1: Đưa gia súc vào rừng mới trồng, rừng non tái sinh trái quy định',
        minFine: 1_000_000,
        maxFine: 3_000_000,
        citation: 'Khoản 1, Điều 19, NĐ 146/2026/NĐ-CP',
        supplementary: 'Không áp dụng.',
        remediation: 'Buộc đưa gia súc ra khỏi khu vực rừng cấm chăn thả.'
      },
      {
        label: 'Khoản 4: Đổ chất thải, hóa chất độc hại vào đất lâm nghiệp làm chết cây rừng',
        minFine: 25_000_000,
        maxFine: 50_000_000,
        citation: 'Khoản 4, Điều 19, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tịch thu phương tiện vận chuyển chất thải.',
        remediation: 'Buộc thu gom, xử lý chất thải và phục hồi môi trường rừng.'
      }
    ],
    baseSupplementary: 'Tịch thu công cụ, phương tiện vi phạm.',
    baseRemediation: 'Buộc khắc phục hậu quả, phục hồi hệ sinh thái rừng.'
  },
  {
    id: 'dieu-20',
    articleNum: 20,
    title: 'Vi phạm PCCC — gây cháy rừng',
    shortDesc: 'Vi phạm quy định an toàn phòng cháy chữa cháy rừng hoặc dùng lửa gây cháy rừng (Điều 20 NĐ 146/2026/NĐ-CP).',
    category: 'Bảo vệ & PCCCR',
    inputType: 'fire_damage',
    forestOptions: ['Rừng sản xuất', 'Rừng phòng hộ', 'Rừng đặc dụng'],
    criminalArticle: {
      code: 'Điều 243 / 313 BLHS',
      title: 'Tội hủy hoại rừng hoặc Tội vi phạm quy định về PCCC',
      thresholdText: 'Gây cháy rừng diện tích từ 5.000 m² (SX), 3.000 m² (PH), 1.000 m² (ĐD) hoặc thiệt hại từ 100 triệu đồng.'
    },
    baseSupplementary: 'Tịch thu dụng cụ, phương tiện gây cháy rừng.',
    baseRemediation: 'Buộc trồng lại rừng hoặc chi trả toàn bộ chi phí chữa cháy, phục hồi rừng.'
  },
  {
    id: 'dieu-21',
    articleNum: 21,
    title: 'Vi phạm phòng trừ sinh vật hại rừng',
    shortDesc: 'Không báo cáo dịch sâu bệnh hại rừng hoặc vận chuyển cây có sâu bệnh kiểm dịch.',
    category: 'Bảo vệ & PCCCR',
    inputType: 'clause_select',
    clauseOptions: [
      {
        label: 'Khoản 1: Không thực hiện biện pháp phòng, trừ sinh vật hại rừng khi có thông báo',
        minFine: 3_000_000,
        maxFine: 6_000_000,
        citation: 'Khoản 1, Điều 21, NĐ 146/2026/NĐ-CP',
        supplementary: 'Không áp dụng.',
        remediation: 'Buộc thực hiện các biện pháp xử lý sinh vật hại rừng.'
      },
      {
        label: 'Khoản 2: Vận chuyển vật liệu, cây giống nhiễm sinh vật gây hại nguy hiểm',
        minFine: 10_000_000,
        maxFine: 20_000_000,
        citation: 'Khoản 2, Điều 21, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tịch thu, tiêu hủy lô vật liệu nhiễm sâu bệnh.',
        remediation: 'Buộc tiêu hủy và khử trùng khu vực lưu giữ.'
      }
    ],
    baseSupplementary: 'Tịch thu, tiêu hủy lô hàng vi phạm.',
    baseRemediation: 'Buộc thực hiện biện pháp phòng trừ sinh vật hại rừng.'
  },
  {
    id: 'dieu-22',
    articleNum: 22,
    title: 'Phá hủy công trình BV&PT rừng',
    shortDesc: 'Phá hoại biển báo, mốc ranh giới, chòi canh lửa, đường băng cản lửa hoặc công trình lâm sinh.',
    category: 'Bảo vệ & PCCCR',
    inputType: 'clause_select',
    clauseOptions: [
      {
        label: 'Khoản 1: Làm hư hỏng biển báo, bảng tuyên truyền, mốc ranh giới tiểu khu/khoảnh/lô',
        minFine: 2_000_000,
        maxFine: 5_000_000,
        citation: 'Khoản 1, Điều 22, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tịch thu công cụ phá hoại.',
        remediation: 'Buộc khôi phục lại tình trạng ban đầu của mốc/biển báo.'
      },
      {
        label: 'Khoản 2: Phá hủy chòi canh lửa, đường băng cản lửa, trạm bảo vệ rừng',
        minFine: 15_000_000,
        maxFine: 30_000_000,
        citation: 'Khoản 2, Điều 22, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tịch thu phương tiện vi phạm.',
        remediation: 'Buộc xây dựng, khôi phục lại công trình đã phá hủy.'
      }
    ],
    baseSupplementary: 'Tịch thu tang vật, phương tiện.',
    baseRemediation: 'Buộc khôi phục lại công trình bảo vệ và phát triển rừng.'
  },
  {
    id: 'dieu-23',
    articleNum: 23,
    title: 'Phá rừng',
    shortDesc: 'Chặt, đốt, đào, nhổ, hủy hoại cây rừng trái pháp luật (Điều 23 NĐ 146/2026/NĐ-CP).',
    category: 'Rừng & Đất rừng',
    inputType: 'deforestation',
    forestOptions: ['Rừng sản xuất', 'Rừng phòng hộ', 'Rừng đặc dụng'],
    criminalArticle: {
      code: 'Điều 243 BLHS',
      title: 'Tội hủy hoại rừng',
      thresholdText: 'Phá rừng SX từ 5.000 m², PH từ 3.000 m², ĐD từ 1.000 m² hoặc thiệt hại từ 50 triệu đồng.'
    },
    baseSupplementary: 'Tịch thu tang vật, công cụ, phương tiện dùng để phá rừng.',
    baseRemediation: 'Buộc trồng lại rừng hoặc nộp tiền trồng lại rừng trên toàn bộ diện tích bị phá.'
  },
  {
    id: 'dieu-24',
    articleNum: 24,
    title: 'Vi phạm bảo vệ động vật rừng',
    shortDesc: 'Săn bắt, giết, nuôi, nhốt, tàng trữ động vật rừng trái phép (Nhóm IB, IIB, thông thường).',
    category: 'Động vật rừng',
    inputType: 'wildlife',
    productOptions: [
      'Động vật rừng thông thường',
      'Động vật rừng nguy cấp, quý, hiếm Nhóm IIB',
      'Động vật rừng nguy cấp, quý, hiếm Nhóm IB'
    ],
    criminalArticle: {
      code: 'Điều 234 / 244 BLHS',
      title: 'Tội vi phạm quy định về bảo vệ động vật hoang dã / nguy cấp, quý, hiếm',
      thresholdText: 'Nhóm IB: từ 01 cá thể (hoặc ngà voi ≥ 2kg, sừng tê giác ≥ 0.05kg) là có thể khởi tố hình sự (Điều 244 BLHS).'
    },
    baseSupplementary: 'Tịch thu toàn bộ cá thể, sản phẩm động vật rừng và công cụ săn bắt.',
    baseRemediation: 'Buộc chi trả chi phí cứu hộ, chăm sóc hoặc tái thả động vật rừng về tự nhiên.'
  },
  {
    id: 'dieu-25',
    articleNum: 25,
    title: 'Vận chuyển lâm sản trái phép',
    shortDesc: 'Vận chuyển gỗ, thực vật rừng, động vật rừng không có hồ sơ hợp pháp (Điều 25 NĐ 146/2026/NĐ-CP).',
    category: 'Khai thác & Lâm sản',
    inputType: 'transport',
    productOptions: [
      'Gỗ thông thường',
      'Gỗ Nhóm IIA',
      'Gỗ Nhóm IA',
      'Động vật rừng Nhóm IIB / thông thường',
      'Động vật rừng Nhóm IB / Ngà voi / Sừng tê giác'
    ],
    criminalArticle: {
      code: 'Điều 232 / 244 BLHS',
      title: 'Tội vi phạm quy định về bảo vệ rừng & lâm sản / Động vật quý hiếm',
      thresholdText: 'Vận chuyển gỗ trái phép từ ngưỡng Điều 232 BLHS hoặc động vật Nhóm IB (Điều 244 BLHS).'
    },
    baseSupplementary: 'Tịch thu toàn bộ lâm sản và phương tiện vận chuyển vi phạm (nếu đủ điều kiện theo Luật XLVPHC).',
    baseRemediation: 'Buộc nộp lại số lợi bất hợp pháp nếu không thu hồi được tang vật.'
  },
  {
    id: 'dieu-26',
    articleNum: 26,
    title: 'Tàng trữ, mua bán lâm sản',
    shortDesc: 'Mua, bán, cất giữ, chế biến lâm sản không có nguồn gốc hợp pháp (Điều 26 NĐ 146/2026/NĐ-CP).',
    category: 'Khai thác & Lâm sản',
    inputType: 'timber_volume',
    forestOptions: ['Cơ sở chế biến / Kho bãi', 'Hộ gia đình / Cá nhân'],
    productOptions: ['Gỗ thông thường', 'Gỗ Nhóm IIA', 'Gỗ Nhóm IA', 'Lâm sản ngoài gỗ (theo giá trị)'],
    criminalArticle: {
      code: 'Điều 232 BLHS',
      title: 'Tội vi phạm quy định về khai thác, bảo vệ rừng và lâm sản',
      thresholdText: 'Tàng trữ, mua bán gỗ trái phép đạt ngưỡng khối lượng hoặc trị giá theo Điều 232 BLHS.'
    },
    baseSupplementary: 'Tịch thu toàn bộ lâm sản không có hồ sơ hợp pháp.',
    baseRemediation: 'Buộc tiêu hủy tang vật gây hại hoặc nộp lại số lợi bất hợp pháp.'
  },
  {
    id: 'dieu-27',
    articleNum: 27,
    title: 'Vi phạm quản lý hồ sơ lâm sản',
    shortDesc: 'Không lập sổ theo dõi nhập xuất lâm sản, tẩy xóa bảng kê, sử dụng hồ sơ giả.',
    category: 'Khai thác & Lâm sản',
    inputType: 'clause_select',
    clauseOptions: [
      {
        label: 'Khoản 1: Ghi chép không đầy đủ hoặc không lưu giữ sổ theo dõi nhập, xuất lâm sản',
        minFine: 1_000_000,
        maxFine: 3_000_000,
        citation: 'Khoản 1, Điều 27, NĐ 146/2026/NĐ-CP',
        supplementary: 'Không áp dụng.',
        remediation: 'Buộc lập và cập nhật đầy đủ hồ sơ lâm sản.'
      },
      {
        label: 'Khoản 2: Sử dụng bảng kê lâm sản không đúng mẫu hoặc tẩy xóa, sửa chữa nội dung',
        minFine: 5_000_000,
        maxFine: 10_000_000,
        citation: 'Khoản 2, Điều 27, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tịch thu hồ sơ vi phạm.',
        remediation: 'Buộc kê khai lại nguồn gốc lâm sản hợp pháp.'
      },
      {
        label: 'Khoản 3: Hợp thức hóa hồ sơ lâm sản trái phép, dùng hồ sơ quay vòng nhiều lần',
        minFine: 15_000_000,
        maxFine: 30_000_000,
        citation: 'Khoản 3, Điều 27, NĐ 146/2026/NĐ-CP',
        supplementary: 'Tịch thu lô lâm sản sử dụng hồ sơ giả/quay vòng.',
        remediation: 'Buộc nộp lại số lợi bất hợp pháp.'
      }
    ],
    baseSupplementary: 'Tịch thu hồ sơ giả và lâm sản không hợp pháp.',
    baseRemediation: 'Buộc hoàn thiện, chuẩn hóa sổ theo dõi lâm sản.'
  }
];

export interface ForceAuthority {
  force: string;
  articleRef: string;
  scopeNote: string;
  roles: { title: string; maxFine: string; confiscate: string; suspend: string; clause: string }[];
}

export const AUTHORITY_FORCES: ForceAuthority[] = [
  {
    force: '1. Kiểm lâm (Điều 29)',
    articleRef: 'Điều 29, Chương III, NĐ 146/2026/NĐ-CP',
    scopeNote: 'Có thẩm quyền xử phạt tất cả các hành vi từ Điều 10 đến Điều 27.',
    roles: [
      { title: 'Kiểm lâm viên đang thi hành công vụ', maxFine: '500.000 đ (CN) / 1 tr đ (TC)', confiscate: 'Đến 1 triệu đ', suspend: 'Không', clause: 'Khoản 1 Điều 29' },
      { title: 'Trạm trưởng Trạm Kiểm lâm', maxFine: '10 triệu đ (CN) / 20 tr đ (TC)', confiscate: 'Đến 20 triệu đ', suspend: 'Không', clause: 'Khoản 2 Điều 29' },
      { title: 'Hạt trưởng Hạt Kiểm lâm / Đội trưởng Đội KLCĐ', maxFine: '25 triệu đ (CN) / 50 tr đ (TC)', confiscate: 'Có (theo thẩm quyền)', suspend: 'Có', clause: 'Khoản 3 Điều 29' },
      { title: 'Chi cục trưởng Chi cục Kiểm lâm cấp tỉnh', maxFine: '50 triệu đ (CN) / 100 tr đ (TC)', confiscate: 'Không giới hạn giá trị', suspend: 'Có', clause: 'Khoản 4 Điều 29' },
      { title: 'Cục trưởng Cục Lâm nghiệp và Kiểm lâm', maxFine: '500 triệu đ (CN) / 1 tỷ đ (TC)', confiscate: 'Không giới hạn giá trị', suspend: 'Có', clause: 'Khoản 5 Điều 29' }
    ]
  },
  {
    force: '2. Ủy ban nhân dân các cấp (Điều 30)',
    articleRef: 'Điều 30, Chương III, NĐ 146/2026/NĐ-CP',
    scopeNote: 'Có thẩm quyền xử phạt tất cả các hành vi vi phạm trên địa bàn quản lý.',
    roles: [
      { title: 'Chủ tịch UBND cấp xã', maxFine: '5 triệu đ (CN) / 10 tr đ (TC)', confiscate: 'Đến 10 triệu đ', suspend: 'Không', clause: 'Khoản 1 Điều 30' },
      { title: 'Chủ tịch UBND cấp tỉnh', maxFine: '500 triệu đ (CN) / 1 tỷ đ (TC)', confiscate: 'Không giới hạn giá trị', suspend: 'Có', clause: 'Khoản 2 Điều 30' }
    ]
  },
  {
    force: '3. Thanh tra / Sở Nông nghiệp & Môi trường (Điều 31)',
    articleRef: 'Điều 31, Chương III, NĐ 146/2026/NĐ-CP',
    scopeNote: 'Thẩm quyền chuyên ngành Nông nghiệp và Môi trường.',
    roles: [
      { title: 'Thanh tra viên chuyên ngành', maxFine: '500.000 đ (CN) / 1 tr đ (TC)', confiscate: 'Đến 1 triệu đ', suspend: 'Không', clause: 'Khoản 1 Điều 31' },
      { title: 'Giám đốc Sở NN&MT / Chánh Thanh tra Sở', maxFine: '50 triệu đ (CN) / 100 tr đ (TC)', confiscate: 'Không giới hạn giá trị', suspend: 'Có', clause: 'Khoản 2 Điều 31' },
      { title: 'Chánh Thanh tra Bộ NN&MT', maxFine: '500 triệu đ (CN) / 1 tỷ đ (TC)', confiscate: 'Không giới hạn giá trị', suspend: 'Có', clause: 'Khoản 3 Điều 31' }
    ]
  },
  {
    force: '4. Công an nhân dân (Điều 32)',
    articleRef: 'Điều 32, Chương III, NĐ 146/2026/NĐ-CP',
    scopeNote: 'Có thẩm quyền xử phạt tất cả các hành vi từ Điều 10 đến Điều 27.',
    roles: [
      { title: 'Chiến sĩ CAND đang thi hành công vụ', maxFine: '500.000 đ (CN)', confiscate: 'Đến 1 triệu đ', suspend: 'Không', clause: 'Khoản 1 Điều 32' },
      { title: 'Trưởng Công an cấp xã / Đồn', maxFine: '2,5 triệu đ (CN) / 5 tr đ (TC)', confiscate: 'Đến 5 triệu đ', suspend: 'Không', clause: 'Khoản 2 Điều 32' },
      { title: 'Giám đốc Công an cấp tỉnh', maxFine: '100 triệu đ (CN) / 200 tr đ (TC)', confiscate: 'Không giới hạn giá trị', suspend: 'Có', clause: 'Khoản 3 Điều 32' },
      { title: 'Cục trưởng Cục C05 / C06 Bộ Công an', maxFine: '500 triệu đ (CN) / 1 tỷ đ (TC)', confiscate: 'Không giới hạn giá trị', suspend: 'Có', clause: 'Khoản 4 Điều 32' }
    ]
  },
  {
    force: '5. Bộ đội Biên phòng (Điều 33)',
    articleRef: 'Điều 33, Chương III, NĐ 146/2026/NĐ-CP',
    scopeNote: 'Áp dụng đối với Điều 15, 16, 20, 23–27 tại khu vực biên giới.',
    roles: [
      { title: 'Chiến sĩ BĐBP đang thi hành công vụ', maxFine: '500.000 đ (CN)', confiscate: 'Đến 1 triệu đ', suspend: 'Không', clause: 'Khoản 1 Điều 33' },
      { title: 'Đồn trưởng Đồn Biên phòng', maxFine: '25 triệu đ (CN) / 50 tr đ (TC)', confiscate: 'Có', suspend: 'Không', clause: 'Khoản 2 Điều 33' },
      { title: 'Chỉ huy trưởng BĐBP cấp tỉnh', maxFine: '500 triệu đ (CN) / 1 tỷ đ (TC)', confiscate: 'Không giới hạn giá trị', suspend: 'Có', clause: 'Khoản 3 Điều 33' }
    ]
  },
  {
    force: '6. Quản lý thị trường (Điều 34)',
    articleRef: 'Điều 34, Chương III, NĐ 146/2026/NĐ-CP',
    scopeNote: 'Áp dụng đối với Điều 17 (khoản 3), Điều 19 (khoản 4c), Điều 26, Điều 27.',
    roles: [
      { title: 'Kiểm soát viên thị trường', maxFine: '500.000 đ (CN)', confiscate: 'Đến 1 triệu đ', suspend: 'Không', clause: 'Khoản 1 Điều 34' },
      { title: 'Đội trưởng Đội QLTT', maxFine: '25 triệu đ (CN) / 50 tr đ (TC)', confiscate: 'Có', suspend: 'Có', clause: 'Khoản 2 Điều 34' },
      { title: 'Cục trưởng Cục QLTT cấp tỉnh', maxFine: '50 triệu đ (CN) / 100 tr đ (TC)', confiscate: 'Không giới hạn', suspend: 'Có', clause: 'Khoản 3 Điều 34' },
      { title: 'Tổng Cục trưởng Tổng cục QLTT', maxFine: '500 triệu đ (CN) / 1 tỷ đ (TC)', confiscate: 'Không giới hạn', suspend: 'Có', clause: 'Khoản 4 Điều 34' }
    ]
  },
  {
    force: '7. Hải quan (Điều 35)',
    articleRef: 'Điều 35, Chương III, NĐ 146/2026/NĐ-CP',
    scopeNote: 'Áp dụng đối với Điều 25, Điều 26 tại địa bàn hoạt động hải quan.',
    roles: [
      { title: 'Công chức Hải quan', maxFine: '500.000 đ (CN)', confiscate: 'Đến 1 triệu đ', suspend: 'Không', clause: 'Khoản 1 Điều 35' },
      { title: 'Chi cục trưởng Chi cục Hải quan', maxFine: '25 triệu đ (CN) / 50 tr đ (TC)', confiscate: 'Có', suspend: 'Không', clause: 'Khoản 2 Điều 35' },
      { title: 'Cục trưởng Cục Hải quan / Tổng cục', maxFine: '500 triệu đ (CN) / 1 tỷ đ (TC)', confiscate: 'Không giới hạn', suspend: 'Có', clause: 'Khoản 3 Điều 35' }
    ]
  },
  {
    force: '8. Cảnh sát biển (Điều 36)',
    articleRef: 'Điều 36, Chương III, NĐ 146/2026/NĐ-CP',
    scopeNote: 'Áp dụng đối với Điều 25, 26, 27 trên vùng biển Việt Nam.',
    roles: [
      { title: 'Cảnh sát viên CSB', maxFine: '1,5 triệu đ (CN)', confiscate: 'Đến 3 triệu đ', suspend: 'Không', clause: 'Khoản 1 Điều 36' },
      { title: 'Hải đội trưởng / Hải đoàn trưởng', maxFine: '25 triệu đ (CN) / 50 tr đ (TC)', confiscate: 'Có', suspend: 'Không', clause: 'Khoản 2 Điều 36' },
      { title: 'Tư lệnh Vùng / Tư lệnh CSB', maxFine: '500 triệu đ (CN) / 1 tỷ đ (TC)', confiscate: 'Không giới hạn', suspend: 'Có', clause: 'Khoản 3 Điều 36' }
    ]
  },
  {
    force: '9. Kiểm ngư (Điều 37)',
    articleRef: 'Điều 37, Chương III, NĐ 146/2026/NĐ-CP',
    scopeNote: 'Áp dụng theo Khoản 1, Khoản 3, Khoản 4 Điều 37.',
    roles: [
      { title: 'Kiểm ngư viên', maxFine: '500.000 đ (CN)', confiscate: 'Đến 1 triệu đ', suspend: 'Không', clause: 'Khoản 1 Điều 37' },
      { title: 'Chi cục trưởng Chi cục Kiểm ngư Vùng', maxFine: '50 triệu đ (CN) / 100 tr đ (TC)', confiscate: 'Không giới hạn', suspend: 'Có', clause: 'Khoản 3 Điều 37' },
      { title: 'Cục trưởng Cục Kiểm ngư', maxFine: '500 triệu đ (CN) / 1 tỷ đ (TC)', confiscate: 'Không giới hạn', suspend: 'Có', clause: 'Khoản 4 Điều 37' }
    ]
  }
];

export const PROCEDURE_STEPS_12 = [
  { step: 1, title: 'Phát hiện vi phạm', desc: 'Phát hiện qua tuần tra rừng, tin báo quần chúng, ảnh vệ tinh hoặc phối hợp liên ngành; kịp thời ngăn chặn hành vi vi phạm.' },
  { step: 2, title: 'Lập biên bản VPHC', desc: 'Lập theo Mẫu số 01 (NĐ 190/2025/NĐ-CP), ghi rõ thời gian, địa điểm, hành vi, tang vật và quyền giải trình (Điều 58 Luật XLVPHC).' },
  { step: 3, title: 'Tạm giữ tang vật, phương tiện', desc: 'Lập biên bản tạm giữ, niêm phong tang vật lâm sản, công cụ, phương tiện (thời hạn tạm giữ tối đa theo Điều 125 Luật XLVPHC).' },
  { step: 4, title: 'Lấy lời khai, xác minh tình tiết', desc: 'Lấy lời khai người vi phạm, người làm chứng, đo đạc diện tích rừng bị thiệt hại (VN-2000), xác định khối lượng gỗ, loài động thực vật.' },
  { step: 5, title: 'Tra cứu nhân thân & tái phạm', desc: 'Kiểm tra tiền sự xử phạt hành chính hoặc tiền án của đối tượng để xác định tình tiết tăng nặng hoặc dấu hiệu tái phạm hình sự.' },
  { step: 6, title: 'Xác định giá trị tang vật', desc: 'Thành lập Hội đồng định giá hoặc căn cứ bảng giá lâm sản địa phương để quy đổi trị giá tang vật, thiệt hại (Điều 60 Luật XLVPHC).' },
  { step: 7, title: 'Báo cáo xin ý kiến / Giải trình', desc: 'Nếu mức phạt tối đa từ 15 triệu đồng trở lên (CN) hoặc 30 triệu đồng (TC), bảo đảm quyền giải trình của người vi phạm (Điều 61 Luật XLVPHC).' },
  { step: 8, title: 'Ra quyết định xử phạt VPHC', desc: 'Người có thẩm quyền ban hành Quyết định xử phạt (trong thời hạn 07 ngày hoặc 30 ngày nếu vụ việc phức tạp) hoặc chuyển hồ sơ hình sự.' },
  { step: 9, title: 'Thu tiền phạt & đôn đốc thi hành', desc: 'Giao quyết định cho người vi phạm trong 02 ngày làm việc; thu phạt qua Kho bạc Nhà nước hoặc trực tiếp theo quy định.' },
  { step: 10, title: 'Mở niêm phong & xử lý tang vật', desc: 'Tổ chức bán đấu giá tang vật tịch thu, cứu hộ/tái thả động vật rừng hoặc tiêu hủy tang vật không còn giá trị sử dụng.' },
  { step: 11, title: 'Thanh toán chi phí xử lý', desc: 'Thanh toán chi phí tạm giữ, bảo quản, định giá, cứu hộ động vật, bán đấu giá theo quy định tài chính.' },
  { step: 12, title: 'Lưu trữ hồ sơ vụ việc', desc: 'Đánh số bút lục, đóng tập và lưu trữ hồ sơ XLVPHC đầy đủ theo quy định lưu trữ nhà nước.' }
];

export const CRIMINAL_ARTICLES = [
  {
    code: 'Điều 232 BLHS 2015 (sửa đổi 2017)',
    name: 'Tội vi phạm quy định về khai thác, bảo vệ rừng và lâm sản',
    scope: 'Khai thác, vận chuyển, tàng trữ, mua bán gỗ hoặc lâm sản ngoài gỗ trái phép.',
    penalty: 'Phạt tiền từ 50 triệu đến 300 triệu đồng, cải tạo không giam giữ đến 03 năm hoặc phạt tù từ 06 tháng đến 10 năm.',
    threshold: 'Gỗ thông thường rừng sản xuất từ 20 m³ (trồng) / 10 m³ (tự nhiên); rừng phòng hộ từ 15 m³ / 7 m³; rừng đặc dụng từ 10 m³ / 3 m³; gỗ Nhóm IA từ 1 m³; hoặc đã bị xử phạt VPHC mà còn vi phạm.'
  },
  {
    code: 'Điều 234 BLHS 2015 (sửa đổi 2017)',
    name: 'Tội vi phạm quy định về bảo vệ động vật hoang dã',
    scope: 'Săn bắt, giết, nuôi, nhốt, vận chuyển, buôn bán trái phép động vật thuộc Danh mục Nhóm IIB hoặc Phụ lục II CITES.',
    penalty: 'Phạt tiền từ 50 triệu đến 2 tỷ đồng hoặc phạt tù từ 06 tháng đến 12 năm.',
    threshold: 'Tang vật trị giá từ 150 triệu đồng trở lên hoặc thu lợi bất chính từ 50 triệu đồng trở lên, hoặc đã bị xử phạt VPHC mà còn vi phạm.'
  },
  {
    code: 'Điều 243 BLHS 2015 (sửa đổi 2017)',
    name: 'Tội hủy hoại rừng',
    scope: 'Đốt, phá rừng trái phép hoặc có hành vi khác hủy hoại rừng (chặt phá, ken cây, đầu độc cây rừng...).',
    penalty: 'Phạt tiền từ 50 triệu đến 500 triệu đồng, cải tạo không giam giữ đến 03 năm hoặc phạt tù từ 01 năm đến 15 năm.',
    threshold: 'Diện tích rừng bị hủy hoại: Rừng sản xuất từ 5.000 m²; Rừng phòng hộ từ 3.000 m²; Rừng đặc dụng từ 1.000 m²; hoặc gây thiệt hại về lâm sản trị giá từ 50 triệu đồng trở lên.'
  },
  {
    code: 'Điều 244 BLHS 2015 (sửa đổi 2017)',
    name: 'Tội vi phạm quy định về bảo vệ động vật nguy cấp, quý, hiếm',
    scope: 'Săn bắt, giết, nuôi, nhốt, vận chuyển, buôn bán trái phép động vật Nhóm IB hoặc Phụ lục I CITES.',
    penalty: 'Phạt tiền từ 500 triệu đến 2 tỷ đồng hoặc phạt tù từ 01 năm đến 15 năm.',
    threshold: 'Chỉ cần 01 cá thể thuộc Lớp Thú/Chim/Bò sát Nhóm IB; hoặc ngà voi từ 2 kg trở lên; hoặc sừng tê giác từ 0,05 kg trở lên.'
  }
];

export const FORM01_SECTIONS = [
  { num: '1', title: 'Quốc hiệu, tiêu ngữ & Cơ quan lập biên bản', desc: 'Ghi đúng tên cơ quan có thẩm quyền (VD: Hạt Kiểm lâm huyện/khu vực...) và số biên bản theo sổ quản lý.' },
  { num: '2', title: 'Thời gian, địa điểm lập biên bản (Điều 58 Luật XLVPHC)', desc: 'Ghi giờ, phút, ngày, tháng, năm và địa điểm lập biên bản (tại hiện trường tiểu khu/khoảnh/lô hoặc trụ sở cơ quan).' },
  { num: '3', title: 'Người lập biên bản', desc: 'Ghi đầy đủ họ tên, chức vụ, đơn vị công tác của người đang thi hành công vụ lập biên bản.' },
  { num: '4', title: 'Người chứng kiến / Người phiên dịch (nếu có)', desc: 'Bắt buộc ghi rõ khi người vi phạm vắng mặt, từ chối ký biên bản hoặc có người làm chứng.' },
  { num: '5', title: 'Thông tin cá nhân / tổ chức vi phạm', desc: 'Cá nhân: Họ tên, ngày sinh, CCCD/CMND, nghề nghiệp, địa chỉ. Tổ chức: Tên, mã số thuế/ĐKKD, người đại diện pháp luật.' },
  { num: '6', title: 'Mô tả hành vi vi phạm hành chính', desc: 'Mô tả chính xác hành vi, diện tích (m²), khối lượng (m³), loại rừng, nhóm gỗ/động vật, thời điểm xảy ra vi phạm.' },
  { num: '7', title: 'Điều khoản áp dụng & Tang vật, phương tiện tạm giữ', desc: 'Trích dẫn sơ bộ điều khoản NĐ 146/2026/NĐ-CP và liệt kê chi tiết tang vật, phương tiện, giấy tờ tạm giữ.' },
  { num: '8', title: 'Ý kiến trình bày của người vi phạm & người chứng kiến', desc: 'Ghi trung thực ý kiến của cá nhân/đại diện tổ chức vi phạm về hành vi và thiệt hại.' },
  { num: '9', title: 'Quyền giải trình & Thời hạn giải quyết (Điều 61 Luật XLVPHC)', desc: 'Thông báo rõ quyền gửi văn bản giải trình (trong 05 ngày làm việc) nếu khung phạt từ 15 triệu đồng (CN) / 30 triệu (TC) trở lên.' },
  { num: '10', title: 'Ký tên biên bản & In ở mặt sau (**)', desc: 'Lập thành ít nhất 02 bản; giao 01 bản cho người vi phạm. Nếu người vi phạm không ký, ghi rõ lý do và có xác nhận của chính quyền/người chứng kiến.' }
];
