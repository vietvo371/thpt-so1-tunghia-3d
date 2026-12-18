import { CampusQuiz, CampusSpot } from './campusData';

export type QuizQuestion = CampusQuiz;

export interface WorldSpawn {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

/**
 * Heroic opening viewpoint on Quảng Trường Đại Bi (75m ASL) framing BOTH
 * Tượng Phật Bà Quan Thế Âm 125m (right) AND golden Chính Điện 51m (left)!
 */
export const MINHDUC_SPAWN: WorldSpawn = {
  x: -10.0,
  y: 0.04,
  z: 108.0,
  yaw: -0.34,
  pitch: 0.25
};

export const MINHDUC_SPOTS: CampusSpot[] = [
  // =========================================================================
  // 4 WALKABLE INDOOR / SANCTUARY SPACES (group: 'indoor')
  // =========================================================================
  {
    id: 'md_dai_hung_bao_dien',
    group: 'indoor',
    title: 'Bên Trong Đại Hùng Bảo Điện (3 Tượng Phật 21m)',
    shortLabel: 'Đại Hùng Bảo Điện (21m)',
    category: 'Chính điện trang nghiêm',
    description:
      'Không gian Đại Hùng Bảo Điện rộng 48×40m, cao 26m với 3 tôn tượng Phật cao 21m sơn thếp đa sắc (Phật A Di Đà áo đỏ thắm, Phật Thích Ca Mâu Ni áo cam đất, Phật Dược Sư áo tím mận), 64 bức phù điêu gỗ/bê tông tường Đông – Tây, cột vàng sâm-panh, trần vẽ bầu trời mây xanh và bàn Cúng Dường Tam Bảo.',
    memoryQuote: '"Bước qua cửa gỗ chạm chữ Vạn, choáng ngợp trước 3 tôn tượng Phật 21m tỏa sáng dưới vòm trần mây xanh!"',
    x: -104.5,
    y: 4.2,
    z: -57.5,
    yaw: 0,
    pitch: 0.18
  },
  {
    id: 'md_tien_sanh',
    group: 'indoor',
    title: 'Tiền Sảnh Chùa Minh Đức (7 Tượng Phật & Trần Rồng)',
    shortLabel: 'Tiền Sảnh & Trần Rồng',
    category: 'Điện thờ tầng 1',
    description:
      'Tiền Sảnh Chính Điện thờ 7 tôn tượng Phật ánh kim ngũ sắc (xanh lam ngọc, vàng kim, tím hoàng gia, lục bảo, đồng đỏ) đối diện hàng 18 vị La Hán dưới vòm trần ô cờ chạm rồng – hoa sen – bánh xe Pháp Luân sắc xanh coban, vàng đồng và ngọc lam rực rỡ.',
    memoryQuote: '"Ngước nhìn vòm trần rồng – sen chạm khắc tinh xảo bậc nhất miền Trung ngay tại Tiền Sảnh Chùa Minh Đức!"',
    x: -104.5,
    y: 4.2,
    z: 4.5,
    yaw: 0,
    pitch: 0.12
  },
  {
    id: 'md_dai_sen_125m',
    group: 'indoor',
    title: 'Đài Sen 125m — Sảnh & Đài Ngắm Chân Tượng Quan Âm',
    shortLabel: 'Đài Sen Chân Tượng 125m',
    category: 'Đài ngắm toàn cảnh',
    description:
      'Đài sen tròn màu trắng tinh cao +18m (93m so với mực nước biển) ôm quanh bệ chân Tượng Phật Bà Quan Thế Âm 125m, có lan can trắng đi dạo 360° ngắm trọn Chính Điện mái vàng, Sông Trà Khúc, Cầu Cổ Lũy và Biển Đông bao la.',
    memoryQuote: '"Đứng ngay dưới đài sen trắng ở độ cao gần 100m, nghe gió biển Cửa Đại thổi lồng lộng trên đỉnh Thiên Mã!"',
    x: 57.4,
    y: 18.0,
    z: -27.2,
    yaw: 0.65,
    pitch: -0.05
  },
  {
    id: 'md_thap_chuong',
    group: 'indoor',
    title: 'Tháp Chuông Tây Nam (Đại Hồng Chung)',
    shortLabel: 'Tháp Chuông (Tây Nam)',
    category: 'Kiến trúc tứ giác lầu',
    description:
      'Tháp Chuông 2 tầng mái đao cong dát vàng ở góc Tây Nam khu Tứ hợp viện Chính Điện, treo quả Đại Hồng Chung đúc đồng nguyên khối ngân vang khắp triền núi Thiên Mã và hạ lưu Sông Trà Khúc mỗi buổi sớm chiều.',
    memoryQuote: '"Tiếng Đại Hồng Chung từ đỉnh núi Thiên Mã ngân dài hòa cùng tiếng sóng cửa biển Cổ Lũy!"',
    x: -146.5,
    y: 4.2,
    z: -13.5,
    yaw: Math.PI * 0.5,
    pitch: 0.3
  },

  // =========================================================================
  // 8 OUTDOOR LANDMARKS & PANORAMIC OVERLOOKS (group: 'outdoor')
  // =========================================================================
  {
    id: 'md_quang_truong_dai_bi',
    group: 'outdoor',
    title: 'Quảng Trường Đại Bi & Hàng 18 Vị La Hán',
    shortLabel: 'Quảng Trường Đại Bi',
    category: 'Trung tâm Khu Văn Hóa',
    description:
      'Quảng trường bán nguyệt trải đá granite xám rộng lớn nối liền Chính Điện mái vàng rực rỡ và Tượng Phật Bà Quan Thế Âm 125m, nổi bật hai hàng 18 tôn tượng La Hán đa sắc, 3 vòm lá sen – búp sen hồng khổng lồ và rừng phi lao bao quanh.',
    memoryQuote: '"Đứng giữa Quảng Trường Đại Bi thu trọn vào tầm mắt cả Chính Điện mái vàng lẫn Tượng Quan Âm cao nhất Đông Nam Á!"',
    x: -10.0,
    y: 0.04,
    z: 108.0,
    yaw: -0.34,
    pitch: 0.25
  },
  {
    id: 'md_tuong_quan_am_125m',
    group: 'outdoor',
    title: 'Tượng Phật Bà Quan Thế Âm 125m (Cao Nhất Đông Nam Á)',
    shortLabel: 'Tượng Quan Âm 125m',
    category: 'Kỳ quan Quảng Ngãi 2026',
    description:
      'Tôn tượng Phật Bà Quan Thế Âm cao 125m hoàn thiện trắng muốt uy nghi trên đỉnh Núi Thiên Mã: đầu đội Bảo Quan thờ Phật A Di Đà, điểm bạch hào đỏ, tay phải bắt ấn giáo hóa, tay trái nâng đứng Bình Cam Lồ ánh thiếc, dải lụa bay hướng về Biển Đông.',
    memoryQuote: '"Tượng Phật Bà Quan Thế Âm 125m trắng tinh khôi soi bóng xuống dòng Trà Khúc và biển trời Quảng Ngãi!"',
    x: 58.0,
    y: 0.04,
    z: 90.0,
    yaw: -0.14,
    pitch: 0.36
  },
  {
    id: 'md_san_chinh_dien',
    group: 'outdoor',
    title: 'Sân Trước Chính Điện — 5 Tượng Bồ Tát & 7 Vòm Đá',
    shortLabel: 'Sân Chính Điện & Bậc Đá',
    category: 'Mặt tiền Chính Điện',
    description:
      'Sân thượng nền đá chẻ cao +3.5m với 7 vòm cuốn trung tâm, đôi cầu thang lan can ngọc lam, 5 vườn hoa hình Bánh Xe Pháp Luân và 5 tôn tượng Bồ Tát (Chuẩn Đề 18 tay ở giữa, Văn Thù cưỡi Sư Tử, Phổ Hiền cưỡi Voi, hai Hộ Pháp) trước bảng vàng chữ đỏ CHÙA MINH ĐỨC.',
    memoryQuote: '"Bước lên những bậc đá xanh ngọc trước mặt tiền Chùa Minh Đức nghe lòng thanh tịnh lạ thường!"',
    x: -104.5,
    y: 0.04,
    z: 72.0,
    yaw: 0,
    pitch: 0.16
  },
  {
    id: 'md_san_trong',
    group: 'outdoor',
    title: 'Sân Trong Tứ Hợp Viện & Cờ Phật Giáo Ngũ Sắc',
    shortLabel: 'Sân Trong Tứ Hợp Viện',
    category: 'Nội viện Chính Điện',
    description:
      'Khoảng sân trong rộng 64×32m bao bọc bởi bốn dãy hành lang cột vàng mái đao cong, hai bồn hoa tròn, đỉnh đồng tỏa hương, dây cờ Phật giáo 5 sắc rợp trời hướng thẳng lên Đại Hùng Bảo Điện cao 51m mang biển nóc 明德禪寺.',
    memoryQuote: '"Giữa sân trong Tứ hợp viện, bốn tầng mái vàng Chùa Minh Đức vươn cao rực rỡ dưới nắng Quảng Ngãi!"',
    x: -104.5,
    y: 4.2,
    z: -26.0,
    yaw: 0,
    pitch: 0.18
  },
  {
    id: 'md_long_hoa_vien',
    group: 'outdoor',
    title: 'Long Hoa Viên — Phật Di Lặc & Song Mã THIÊN MÃ SƠN',
    shortLabel: 'Long Hoa Viên · Di Lặc',
    category: 'Đồi Tây Nam Thiên Mã',
    description:
      'Quần thể Long Hoa Viên tọa lạc trên ngọn đồi Tây Nam với bệ đá khắc chữ trắng nổi THIÊN MÃ SƠN, tôn tượng Phật Di Lặc mạ vàng tươi cười hoan hỉ cùng đôi Thiên Mã có cánh tung vó vàng rực biểu trưng cho tên núi.',
    memoryQuote: '"Đôi Thiên Mã tung cánh cạnh tượng Phật Di Lặc mạ vàng đón khách hành hương ngay lối lên núi!"',
    x: -222.0,
    y: -14.0,
    z: 74.0,
    yaw: 0.28,
    pitch: 0.18
  },
  {
    id: 'md_dai_ngam_cau_co_luy',
    group: 'outdoor',
    title: 'Đài Ngắm Cầu Cổ Lũy, Sông Trà Khúc & Cửa Đại',
    shortLabel: 'Đài Ngắm Cầu Cổ Lũy',
    category: 'Tầm nhìn Tam Sơn',
    description:
      'Góc ngắm cảnh ngoạn mục nhất từ mép Nam Quảng Trường Đại Bi nhìn xuống hợp lưu Sông Trà Khúc – Cửa Đại, cầu dây văng Cầu Cổ Lũy 5 trụ tháp trắng dây văng đỏ thắm dài gần 1.9km, Công viên Cầu Cổ Lũy và chân trời Biển Đông.',
    memoryQuote: '"Từ đỉnh Thiên Mã nhìn thẳng ra Cầu Cổ Lũy dây văng đỏ bắc qua cửa biển Sông Trà — đẹp như tranh thủy mặc!"',
    x: 38.0,
    y: 0.04,
    z: 117.5,
    yaw: Math.PI + 0.14,
    pitch: -0.15
  },
  {
    id: 'md_vuon_coi_xay_da',
    group: 'outdoor',
    title: 'Vườn Cối Xay Đá & Khu Tăng Xá Triền Nam',
    shortLabel: 'Vườn Cối Xay Đá',
    category: 'Cảnh quan triền núi',
    description:
      'Khu vườn bậc thang triền Nam núi Thiên Mã sắp đặt hàng trăm chiếc cối xay đá cổ màu xám mộc mạc xen kẽ hoa giấy hồng tím rực rỡ bên cạnh dãy nhà Tăng Xá – Trai Đường mái xanh thoáng mát.',
    memoryQuote: '"Những bậc thang cối xay đá mộc mạc dưới giàn hoa giấy rực rỡ lưu giữ hồn quê Quảng Ngãi!"',
    x: -12.0,
    y: -18.0,
    z: 156.0,
    yaw: Math.PI,
    pitch: -0.02
  },
  {
    id: 'md_toan_canh_thien_ma',
    group: 'outdoor',
    title: 'Toàn Cảnh Núi Thiên Mã (Góc Đồi Đông Nam)',
    shortLabel: 'Toàn Cảnh Thiên Mã',
    category: 'Góc chụp ảnh đẹp nhất',
    description:
      'Góc nhìn chéo kinh điển từ mép Đông Nam Quảng Trường Đại Bi thu trọn Tượng Quan Âm 125m sừng sững bên phải, quần thể Chính Điện 12.000m² mái ngói vàng bên trái và triền thông xanh mướt của Núi Thiên Mã.',
    memoryQuote: '"Khung hình check-in huyền thoại của Khu Văn Hóa Thiên Mã — nơi sơn thủy giao hòa giữa lòng Quảng Ngãi!"',
    x: 118.0,
    y: 0.04,
    z: 74.0,
    yaw: 0.72,
    pitch: 0.12
  }
];

export const MINHDUC_QUIZZES: QuizQuestion[] = [
  {
    id: 'md_q1',
    question: 'Chùa Minh Đức tọa lạc trên ngọn núi nào thuộc bộ "Tam Sơn" nổi tiếng của Quảng Ngãi?',
    options: [
      'Núi Thiên Ấn',
      'Núi Thiên Mã (xã Tịnh Long – Tịnh Khê, TP. Quảng Ngãi)',
      'Núi Thiên Bút',
      'Núi Cà Đam'
    ],
    correctIndex: 1,
    explanation:
      'Chùa Minh Đức nằm trên đỉnh Núi Thiên Mã (cao ~75m) thuộc bộ Tam Sơn (Thiên Ấn – Thiên Bút – Thiên Mã), ngay cửa biển Sông Trà Khúc!'
  },
  {
    id: 'md_q2',
    question: 'Tượng Phật Bà Quan Thế Âm tại Chùa Minh Đức có tổng chiều cao bao nhiêu mét (cao nhất Đông Nam Á)?',
    options: ['72 mét', '98 mét', '125 mét', '150 mét'],
    correctIndex: 2,
    explanation:
      'Tượng Phật Bà Quan Thế Âm tại Khu Văn Hóa Thiên Mã – Chùa Minh Đức cao 125 mét, hướng mặt ra Biển Đông và Cửa Đại Sông Trà Khúc.'
  },
  {
    id: 'md_q3',
    question: 'Bên trong Đại Hùng Bảo Điện Chùa Minh Đức có 3 tôn tượng Phật cao 21m thờ những vị Phật nào (từ trái sang phải)?',
    options: [
      'Phật A Di Đà (áo đỏ) – Phật Thích Ca Mâu Ni (chính giữa) – Phật Dược Sư (áo tím)',
      'Phật Di Lặc – Quan Thế Âm – Địa Tạng Vương',
      'Tam Thế Phật giống hệt nhau bằng đồng đen',
      'Chỉ có duy nhất một tượng Phật Thích Ca bằng gỗ'
    ],
    correctIndex: 0,
    explanation:
      'Đại Hùng Bảo Điện rộng ~12.000m² thờ 3 tôn tượng Phật cao 21m sơn thếp đa sắc: Phật A Di Đà (trái), Phật Bổn Sư Thích Ca Mâu Ni (giữa) và Phật Dược Sư Lưu Ly Quang Vương (phải) cùng 64 bức phù điêu.'
  },
  {
    id: 'md_q4',
    question: 'Cây cầu dây văng biểu tượng có 5 trụ tháp trắng dây văng đỏ nhìn thấy trực tiếp từ sân Chùa Minh Đức là cầu nào?',
    options: ['Cầu Trà Khúc 1', 'Cầu Cổ Lũy (bắc qua Cửa Đại Sông Trà Khúc)', 'Cầu Thạch Bích', 'Cầu Mỹ Lợi'],
    correctIndex: 1,
    explanation:
      'Cầu Cổ Lũy dài gần 1,9 km nối xã Nghĩa Phú và xã Tịnh Khê ngay hạ lưu Cửa Đại Sông Trà Khúc, nổi bật với 5 trụ tháp trắng và hệ dây văng màu đỏ thắm!'
  },
  {
    id: 'md_q5',
    question: 'Trên đỉnh 4 tầng mái vàng cao 51m của Đại Hùng Bảo Điện Chùa Minh Đức có gắn 4 chữ Hán tự nào?',
    options: ['天馬靈寺 (Thiên Mã Linh Tự)', '明德禪寺 (Minh Đức Thiền Tự)', '大悲古寺 (Đại Bi Cổ Tự)', '廣義名藍 (Quảng Ngãi Danh Lam)'],
    correctIndex: 1,
    explanation:
      'Đỉnh mái Đại Hùng Bảo Điện cao 51m gắn biển vàng chữ đỏ nổi bật "明德禪寺" (Minh Đức Thiền Tự), còn mặt tiền phía trước gắn biển "CHÙA MINH ĐỨC".'
  }
];
