export type SpotGroup = 'outdoor' | 'indoor';

export interface CampusSpot {
  id: string;
  group: SpotGroup;
  title: string;
  shortLabel: string;
  category: string;
  description: string;
  memoryQuote: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch?: number;
}

export interface CampusQuiz {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const CAMPUS_SPOTS: CampusSpot[] = [
  // =========================================================================
  // 7 WALKABLE INDOOR ROOMS (group: 'indoor')
  // =========================================================================
  {
    id: 'lop_12a08',
    group: 'indoor',
    title: 'Bên Trong Lớp Học 12A08 – K43 (Dãy C — Tầng 1)',
    shortLabel: 'Lớp 12A08 – K43 (Dãy C)',
    category: 'Ký ức 12A08 – K43',
    description:
      'Đúng phòng học cuối tầng 1 Dãy C: tường xanh bạc hà, len tường gạch đỏ 14cm, bảng xanh + màn hình Arirang 75", bảng Nội quy học sinh, công tắc quạt 4 nút, bình nước 20L, khăn bàn xanh giáo viên, cờ thi đua, dãy bàn gỗ và khẩu hiệu tường sau.',
    memoryQuote: '"Cuối tầng 1 Dãy C bên rặng cây sân Nam — cựu học sinh 12A08 – K43 mãi nhớ về Tư Nghĩa 1!"',
    x: -61.95,
    y: 0.5,
    z: -110.85,
    yaw: 0,
    pitch: 0.02
  },
  {
    id: 'phong_thi_nghiem',
    group: 'indoor',
    title: 'Phòng Thí Nghiệm Hóa – Sinh (1F Dãy Bộ Môn)',
    shortLabel: 'Phòng TN Hóa – Sinh',
    category: 'Phòng chức năng 1F',
    description:
      'Phòng thực hành Hóa – Sinh tầng 1 Dãy Bộ Môn với đảo bàn thí nghiệm dài ốp gạch trắng viền đá hoa cương, 6 cặp vòi inox cổ ngỗng, giá hóa chất kính, tủ hóa chất thép xám, bảng xanh vẽ dụng cụ thí nghiệm và chân dung Mendeleev – Marie Curie.',
    memoryQuote: '"Những tiết thực hành Hóa – Sinh hồi hộp pha chế dung dịch bên dãy vòi nước inox sáng bóng!"',
    x: -7.55,
    y: 0.52,
    z: -96.4,
    yaw: -0.22,
    pitch: -0.02
  },
  {
    id: 'phong_tin_hoc',
    group: 'indoor',
    title: 'Phòng Tin Học VI TÍNH 1 (2F Dãy Bộ Môn)',
    shortLabel: 'Phòng VI TÍNH 1 (2F)',
    category: 'Phòng chức năng 2F',
    description:
      'Phòng Vi Tính 1 tầng 2 Dãy Bộ Môn với 4 hàng bàn gỗ sồi mật dài, 24 dàn máy tính màn hình LCD AOC sáng rực, bàn giáo viên, rèm xanh navy & xanh lục dọc hai dãy cửa sổ thoáng mát.',
    memoryQuote: '"Nơi gõ những dòng code Pascal – Python đầu tiên giữa tiếng quạt máy tính rì rầm!"',
    x: -6.2,
    y: 4.22,
    z: -97.1,
    yaw: 0,
    pitch: -0.02
  },
  {
    id: 'thu_vien',
    group: 'indoor',
    title: 'Thư Viện Trường & Kho Sách (2F Dãy Bộ Môn)',
    shortLabel: 'Thư Viện & Kho Sách',
    category: 'Phòng chức năng 2F',
    description:
      'Thư viện THPT Số 1 Tư Nghĩa tầng 2 Dãy Bộ Môn gồm Phòng Đọc với 3 dãy bàn gỗ gụ + ghế đẩu đỏ, 2 khẩu hiệu xanh chữ vàng (Gorky & Di-đơ-rô), Bảng tin Thư viện, TV 65", bàn thủ thư mở thông sang Kho Sách 5 tầng đầy ắp đầu sách.',
    memoryQuote: '"Hãy yêu quý sách vì sách là nguồn gốc của mọi tri thức — góc đọc yên bình của bao thế hệ học sinh!"',
    x: 11.8,
    y: 4.22,
    z: -96.2,
    yaw: 0.15,
    pitch: -0.02
  },
  {
    id: 'phong_truyen_thong',
    group: 'indoor',
    title: 'Phòng Truyền Thống 50 Năm (3F Khu Hiệu Bộ)',
    shortLabel: 'Phòng Truyền Thống (3F)',
    category: 'Di sản 1975 – 2025',
    description:
      'Phòng Truyền Thống tầng 3 Khu Hiệu Bộ: vách lam gỗ gụ, viền trần đỏ bóng, tủ kính đỏ trưng bày Sa bàn mô hình trường THPT Số 1 Tư Nghĩa, tượng Bác Hồ, Cờ Đạt Chuẩn Quốc Gia, Huân chương Lao động Hạng Ba, máy đánh chữ cổ và máy tính CRT đầu tiên.',
    memoryQuote: '"Lưu giữ trọn vẹn nửa thế kỷ tự hào 1975 – 2025 của thầy và trò Trường THPT Số 1 Tư Nghĩa!"',
    x: 27.3,
    y: 7.9,
    z: -18.0,
    yaw: -Math.PI / 2,
    pitch: -0.02
  },
  {
    id: 'hoi_truong',
    group: 'indoor',
    title: 'Bên Trong Hội Trường (Khu Tây Nam)',
    shortLabel: 'Hội Trường (Tây Nam)',
    category: 'Hội họp & Đại hội',
    description:
      'Hội trường khu Tây Nam với sân khấu phông nhung xanh rêu kết hợp dải đỏ Búa Liềm – Sao Vàng, biểu ngữ Đảng Cộng Sản Việt Nam, tượng Bác Hồ, bục phát biểu gỗ gụ, tường ốp gạch men trắng cao 1.5m và 6 hàng bàn ghế hội nghị gỗ gụ.',
    memoryQuote: '"Nơi diễn ra bao kỳ Đại hội Đoàn, họp phụ huynh và những buổi gặp mặt cựu học sinh đầy xúc động!"',
    x: -35.0,
    y: 0.72,
    z: -118.0,
    yaw: 0,
    pitch: 0.03
  },
  {
    id: 'nha_da_nang',
    group: 'indoor',
    title: 'Bên Trong Nhà Tập Đa Năng (3 Sân Cầu Lông)',
    shortLabel: 'Nhà Tập Đa Năng',
    category: 'Thể thao trong nhà',
    description:
      'Nhà tập đa năng mới khang trang với mặt sân xanh xám kẻ 3 sân cầu lông trắng + sân bóng chuyền vàng song song, 3 bộ lưới thi đấu, dàn vì kèo thép lộ thiên, đèn high-bay, 4 biểu ngữ thể thao đỏ vàng và băng ghế khán giả.',
    memoryQuote: '"Những pha đập cầu lông nảy lửa sau giờ học dưới mái vòm thép cao vút của Nhà Đa Năng!"',
    x: 63.0,
    y: 0.65,
    z: -58.0,
    yaw: 0,
    pitch: 0.02
  },

  // =========================================================================
  // 7 OUTDOOR CAMPUS SPOTS (group: 'outdoor')
  // =========================================================================
  {
    id: 'cong_truong',
    group: 'outdoor',
    title: 'Cổng Chính 4 Trụ & Bảng LED — 366 Nguyễn Huệ',
    shortLabel: 'Cổng Chính 4 Trụ',
    category: 'Biểu tượng Tư Nghĩa 1',
    description:
      'Cổng trường mặt tiền Quốc lộ 1A (366 Đường Nguyễn Huệ, TT. La Hà) gồm 4 trụ màu hồng đất viền phào xanh xám, cặp cột tròn xẻ rãnh vàng kem, chữ nổi đồng vàng, bảng LED điện tử khung xanh và 6 lá cờ tam giác sắc màu chầu Quốc kỳ.',
    memoryQuote: '"Đứng ngoài đường Nguyễn Huệ nhìn thẳng qua cổng 4 trụ là thấy trọn Lễ Đài 3 tầng phía cuối sân!"',
    x: 0,
    y: 0.04,
    z: 18.4,
    yaw: 0,
    pitch: 0.095
  },
  {
    id: 'bia_da_hieu_bo',
    group: 'outdoor',
    title: 'Bia Đá Kỷ Niệm 50 Năm & Khu Hiệu Bộ',
    shortLabel: 'Bia Đá & Hiệu Bộ',
    category: 'Dấu ấn 50 năm (1975–2025)',
    description:
      'Tiểu đảo hoa giấy tím hồng trước Dãy Hiệu Bộ 3 tầng mái xanh lá nhạt đặt khối đá granite tự nhiên khắc "Nơi tương lai bắt đầu! – Where the future starts!" cùng biểu trưng Kỷ niệm 50 năm thành lập trường (26-07-2025).',
    memoryQuote: '"Góc check-in hot nhất lễ kỷ niệm 50 năm dưới giàn hoa giấy và khối bia đá trước khu Hiệu Bộ!"',
    x: 5.8,
    y: 0.04,
    z: -10.8,
    yaw: -0.68,
    pitch: 0.06
  },
  {
    id: 'san_co_day_a',
    group: 'outdoor',
    title: 'Sân Chào Cờ & 2 Tháp Cầu Thang Dãy A',
    shortLabel: 'Sân Chào Cờ & Dãy A',
    category: 'Không gian chào cờ 2026',
    description:
      'Khoảng sân chào cờ lát gạch block xám 40×40cm rộng thênh thang với Cột Cờ đặt chính giữa trục trường, bao bọc bởi hàng cây cổ thụ quét vôi trắng, bồn rửa tay inox 6 vòi và Dãy A 2 tầng mái ngói đỏ nổi bật hai tháp cầu thang ô kính.',
    memoryQuote: '"Sáng thứ Hai xếp hàng trên sân gạch xám nhìn cờ Tổ quốc tung bay giữa hai dãy lớp học!"',
    x: -6.8,
    y: 0.04,
    z: -36.5,
    yaw: -0.48,
    pitch: 0.07
  },
  {
    id: 'le_dai_2025',
    group: 'outdoor',
    title: 'Lễ Đài & Dãy 3 Tầng Vàng (Năm học 2025–2026)',
    shortLabel: 'Lễ Đài & Dãy 3 Tầng',
    category: 'Tâm điểm lễ hội 2026',
    description:
      'Dãy nhà 3 tầng bộ môn ở cuối trục sân trường hướng thẳng ra cổng chính: tường trắng tinh, hàng cột vàng rực, lan can bê tông xẻ khe đứng, mái tôn xanh rêu đậm cùng Lễ Đài 2 cột ngoài với chữ nổi xanh "TRƯỜNG THPT SỐ 1 TƯ NGHĨA".',
    memoryQuote: '"Đứng trước Lễ Đài chữ xanh, bậc gạch đỏ và 5 tấm bảng phẩm chất là thấy hào khí THPT số 1 Tư Nghĩa!"',
    x: 3.5,
    y: 0.04,
    z: -71.5,
    yaw: 0,
    pitch: 0.095
  },
  {
    id: 'ban_cong_tang_3',
    group: 'outdoor',
    title: 'Ban Công Tầng 3 — Ngắm Toàn Trường Ra Cổng Chính',
    shortLabel: 'Ban Công Tầng 3',
    category: 'Góc view đẹp nhất',
    description:
      'Leo cầu thang lên tận hành lang tầng 3 dãy nhà vàng phía sau, nhìn dọc suốt hơn 90 mét sân chào cờ, Cột Cờ trung tâm, 2 dãy ngói đỏ, khu Hiệu Bộ và Cổng 4 trụ trên Quốc lộ 1A.',
    memoryQuote: '"Giờ ra chơi tựa lan can tầng 3 hóng gió La Hà, nhìn xuyên thẳng ra tận cổng Quốc lộ 1A!"',
    x: 1.65,
    y: 7.9,
    z: -92.85,
    yaw: Math.PI,
    pitch: -0.1
  },
  {
    id: 'cantin_truong',
    group: 'outdoor',
    title: 'Căn-tin Sân Trường (Mái Xanh Dãy B)',
    shortLabel: 'Căn-tin Sân Trường',
    category: 'Ký ức giờ ra chơi',
    description:
      'Khu căn-tin mái tôn xanh dương gắn liền đầu Đông Dãy B: dãy bàn ghế đá hoa cương xám lốm đốm, quầy bán bánh mì – nước mát tủ kính nhôm, bình nước 20L, bồn rửa và những chiếc ghế nhựa đỏ rộn rã tiếng cười mỗi giờ ra chơi.',
    memoryQuote: '"Trống ra chơi vừa điểm là rủ cả nhóm chạy ùa xuống căn-tin mái xanh làm ly trà đá bánh mì!"',
    x: -24.8,
    y: 0.04,
    z: -21.5,
    yaw: 0,
    pitch: -0.02
  },
  {
    id: 'san_bong_ho_boi',
    group: 'outdoor',
    title: 'Sân Bóng Cỏ Nhân Tạo & Hồ Bơi 25m Mới',
    shortLabel: 'Sân Bóng & Hồ Bơi',
    category: 'Khu thể thao 2025',
    description:
      'Khu thể thao hiện đại mới xây phía sau trường gồm sân bóng đá cỏ nhân tạo có dàn đèn pha cao áp, Nhà Đa Năng mái xanh và Hồ Bơi ngoài trời 25m chia làn xanh-vàng cùng nhà thay đồ khang trang.',
    memoryQuote: '"Sau giờ học ra sân cỏ nhân tạo đá bóng hoặc qua hồ bơi mới góc Tây Bắc cực kỳ đã!"',
    x: 42.0,
    y: 0.04,
    z: -129.0,
    yaw: -1.52,
    pitch: -0.02
  }
];

export const CAMPUS_QUIZZES: CampusQuiz[] = [
  {
    id: 'q1',
    question: 'Trường THPT số 1 Tư Nghĩa tọa lạc trên trục đường chính nào của Thị trấn La Hà?',
    options: ['Đường Quang Trung', 'Số 366 Đường Nguyễn Huệ (Quốc lộ 1A)', 'Đường Hùng Vương', 'Đường Phạm Văn Đồng'],
    correctIndex: 1,
    explanation: 'Trường THPT số 1 Tư Nghĩa nằm ngay mặt tiền số 366 Đường Nguyễn Huệ (QL1A), Thị trấn La Hà, huyện Tư Nghĩa.'
  },
  {
    id: 'q2',
    question: 'Trường THPT số 1 Tư Nghĩa được thành lập vào năm nào và kỷ niệm 50 năm vào năm nào?',
    options: ['1970 – 2020', '1975 – 2025', '1980 – 2030', '1965 – 2015'],
    correctIndex: 1,
    explanation: 'Trường thành lập năm 1975 (tiền thân từ Trường Trung học công lập Thu Xà), vừa kỷ niệm 50 năm ngày 26/07/2025 và tiếp bước năm học 2025–2026!'
  },
  {
    id: 'q3',
    question: 'Dòng khẩu hiệu khắc nổi tiếng trên khối Bia Đá Granite ở tiểu đảo trước Khu Hiệu Bộ là gì?',
    options: [
      '"Nơi tương lai bắt đầu! – Where the future starts!"',
      '"Học để làm người"',
      '"Ươm mầm xanh đất Việt"',
      '"Khát vọng vươn xa"'
    ],
    correctIndex: 0,
    explanation: 'Khối bia đá granite tự nhiên khắc song ngữ: "TRƯỜNG THPT SỐ 1 TƯ NGHĨA / Tu Nghia High School No.1 / Nơi tương lai bắt đầu! / Where the future starts!"'
  },
  {
    id: 'q4',
    question: 'Tiền thân cơ sở trước năm 1975 của Trường THPT số 1 Tư Nghĩa là ngôi trường nào?',
    options: ['Trường Trung học Lê Khiết', 'Trường Trung học công lập Thu Xà', 'Trường Cấp III Bình Sơn', 'Trường Trung học Mộ Đức'],
    correctIndex: 1,
    explanation: 'Sau ngày thống nhất năm 1975, trường tiếp quản cơ sở của Trường Trung học công lập Thu Xà và mang tên Trường cấp III Tư Nghĩa.'
  },
  {
    id: 'q5',
    question: '5 phẩm chất cốt lõi được treo nổi bật trên cột trái Lễ Đài Trường THPT số 1 Tư Nghĩa là gì?',
    options: [
      'Yêu nước – Nhân ái – Chăm chỉ – Trung thực – Trách nhiệm',
      'Tiên học lễ – Hậu học văn',
      'Đoàn kết – Sáng tạo – Bản lĩnh',
      'Học tập – Rèn luyện – Cống hiến'
    ],
    correctIndex: 0,
    explanation: '5 tấm bảng xanh chữ trắng nổi bật ngay cột trái Lễ Đài là: YÊU NƯỚC – NHÂN ÁI – CHĂM CHỈ – TRUNG THỰC – TRÁCH NHIỆM!'
  }
];
