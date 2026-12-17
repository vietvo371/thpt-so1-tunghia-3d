export interface CampusSpot {
  id: string;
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
  {
    id: 'cong_truong',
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
    id: 'bia_da_khu_hieu_bo',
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
    id: 'san_chao_co_day_a',
    title: 'Sân Chào Cờ & 2 Tháp Cầu Thang Dãy A',
    shortLabel: 'Sân Chào Cờ & Dãy A',
    category: 'Không gian chào cờ 2026',
    description:
      'Khoảng sân chào cờ lát gạch block xám 40×40cm rộng thênh thang với Cột Cờ đặt chính giữa trục trường, bao bọc bởi hàng cây cổ thụ quét vôi trắng và Dãy A 2 tầng mái ngói đỏ nổi bật hai tháp cầu thang ô kính cao vút.',
    memoryQuote: '"Sáng thứ Hai xếp hàng trên sân gạch xám nhìn cờ Tổ quốc tung bay giữa hai dãy lớp học!"',
    x: -6.8,
    y: 0.04,
    z: -36.5,
    yaw: -0.48,
    pitch: 0.07
  },
  {
    id: 'le_dai_day_3_tang_2025',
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
    id: 'lop_12a08',
    title: 'Bên Trong Lớp Học 12A08 – K43 (Dãy C — Tầng 1, Phòng Cuối)',
    shortLabel: 'Lớp 12A08 – K43 (Dãy C)',
    category: 'Ký ức 12A08 – K43',
    description:
      'Đúng phòng học cuối tầng 1 Dãy C — góc ký ức thanh xuân của cựu học sinh 12A08 – K43 mỗi lần về thăm lại mái trường Tư Nghĩa 1 năm 2026: tường xanh bạc hà, bảng xanh cạnh màn hình tương tác, ảnh Bác Hồ, dãy bàn gỗ gụ và rèm xanh bên sân Nam.',
    memoryQuote: '"Cuối tầng 1 Dãy C bên rặng cây sân Nam — cựu học sinh 12A08 – K43 mãi nhớ về Tư Nghĩa 1!"',
    x: -61.95,
    y: 0.5,
    z: -110.85,
    yaw: 0,
    pitch: 0.02
  },
  {
    id: 'ban_cong_tang_3',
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
    id: 'san_bong_ho_boi_moi',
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
  },
  {
    id: 'san_nam_bong_chuyen_keng_bom',
    title: 'Sân Nam Bóng Chuyền & Kẻng Bom Lịch Sử',
    shortLabel: 'Sân Nam & Kẻng Bom',
    category: 'Ký ức trường xưa',
    description:
      'Khu sân phía Nam rợp bóng hai hàng cây cổ thụ kẹp giữa Dãy B và Dãy C 2 tầng dài gần 90m với sân bóng chuyền sôi động; gần lối vào trước là chiếc Kẻng vỏ bom lịch sử treo trên tán cây cổ thụ.',
    memoryQuote: '"Chiều tan học rủ nhau đánh bóng chuyền dưới bóng cây râm mát và nhớ tiếng kẻng trường vang ngân!"',
    x: -36.5,
    y: 0.04,
    z: -51.5,
    yaw: 0.14,
    pitch: 0.03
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
