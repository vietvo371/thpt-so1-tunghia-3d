import { CampusSpot } from './campusData';
import type { QuizQuestion, WorldSpawn } from './minhDucData';
import type { Tk1Era } from '../engine/qngcity/QngTraKhuc1Old';

/**
 * Heroic opening viewpoint at Công Viên Ba Tơ promenade looking straight North (-Z)
 * through Bán Cầu Ánh Sáng, across Sông Trà Khúc, Cầu Trà Khúc 1,
 * and up toward the volcanic trapezoid of Núi Thiên Ấn & 9-tier Tháp Xá Lợi!
 */
export const QNG_CITY_SPAWN: WorldSpawn = {
  x: 14.0,
  y: 3.24,
  z: 84.0,
  yaw: 0.04,
  pitch: 0.14
};

export const QNG_CITY_SPOTS: CampusSpot[] = [
  // =========================================================================
  // 3 WALKABLE INDOOR / SANCTUARY SPACES (group: 'indoor')
  // =========================================================================
  {
    id: 'qng_chinh_dien_thien_an',
    group: 'indoor',
    title: 'Chính Điện Chùa Thiên Ấn (Đại Hùng Bảo Điện & Chuông Thần)',
    shortLabel: 'Chính Điện Thiên Ấn',
    category: 'Tổ đình >300 năm',
    description:
      'Ngôi tổ đình cổ hơn 300 năm trên đỉnh Núi Thiên Ấn với hàng cột son thếp vàng chạm rồng, cửa võng, hoành phi 大雄寶殿, tượng Phật Thích Ca giơ cành sen hồng trước tranh cây Bồ Đề, tượng Chuẩn Đề 18 tay, mõ gỗ lớn, đại khánh đồng và Nhà Tổ treo quả Chuông Thần đúc năm 1845 (Thiệu Trị ngũ niên).',
    memoryQuote: '"Bước qua thềm gỗ cổ kính Chùa Thiên Ấn nghe lòng lắng lại giữa tiếng Chuông Thần 1845 ngân dài trên đỉnh núi!"',
    x: 192.0,
    y: 52.04,
    z: -244.0,
    yaw: 0.08,
    pitch: 0.10
  },
  {
    id: 'qng_nha_tuong_niem_huynh',
    group: 'indoor',
    title: 'Nhà Tưởng Niệm & Bia Trích Dẫn Cụ Huỳnh Thúc Kháng',
    shortLabel: 'Nhà Tưởng Niệm Cụ Huỳnh',
    category: 'Di tích lịch sử quốc gia',
    description:
      'Không gian tưởng niệm trang nghiêm phía Tây Khu Mộ Cụ Huỳnh Thúc Kháng trên đỉnh Núi Thiên Ấn, trưng bày hình ảnh, tư liệu về vị chí sĩ yêu nước, Quyền Chủ tịch nước Việt Nam Dân chủ Cộng hòa cùng bia đá hoa cương đỏ khắc lời ngợi ca khí phách người dân Quảng Ngãi.',
    memoryQuote: '"Sĩ phu cùng dân Quảng Ngãi khẳng khái và kiên quyết, một mực thẳng tới không thối lui trước một trở lực nào!"',
    x: 94.0,
    y: 52.04,
    z: -206.0,
    yaw: -Math.PI * 0.5,
    pitch: 0.06
  },
  {
    id: 'qng_tthn_trien_lam',
    group: 'indoor',
    title: 'Trung Tâm Hội Nghị & Triển Lãm Tỉnh (Kiến trúc Sa Huỳnh)',
    shortLabel: 'TTHN & Triển Lãm',
    category: 'Biểu tượng kiến trúc 2025',
    description:
      'Công trình hiện đại khánh thành năm 2025 mang hàng cột bê tông trắng cao vút lấy cảm hứng từ vách đá Hang Câu (Lý Sơn), điểm nhấn giếng trời hình khuyên tai ba mấu Sa Huỳnh 3.000 năm tuổi chiếu sáng sảnh atrium giữa lòng TP. Quảng Ngãi.',
    memoryQuote: '"Hơi thở văn hóa Sa Huỳnh 3.000 năm hiện hữu đầy kiêu hãnh giữa công trình hiện đại nhất Quảng Ngãi!"',
    x: 212.0,
    y: 3.24,
    z: 332.0,
    yaw: Math.PI,
    pitch: 0.16
  },

  // =========================================================================
  // 11 OUTDOOR CITY ICONS, BRIDGES & NÚI THIÊN ẤN (group: 'outdoor')
  // =========================================================================
  {
    id: 'qng_ban_cau_anh_sang',
    group: 'outdoor',
    title: 'Công Viên Ba Tơ — Bán Cầu Ánh Sáng & Đài Mũi Thuyền (2026)',
    shortLabel: 'Công Viên Ba Tơ',
    category: 'Trái tim bờ Nam 2026',
    description:
      'Điểm nhấn bờ Nam Sông Trà Khúc ra mắt năm 2026 với vòm kính trắc địa Bán Cầu Ánh Sáng 2 tầng (>220 ô kính tam giác viền LED RGB rực rỡ), Đài Vọng Cảnh Mũi Thuyền vươn ra mặt nước, đài phun nước nghệ thuật và hồ cảnh quan uốn lượn.',
    memoryQuote: '"Đêm bên bờ Nam Sông Trà, Bán Cầu Ánh Sáng lung linh soi bóng xuống dòng nước mênh mang!"',
    x: 14.0,
    y: 3.24,
    z: 84.0,
    yaw: 0.04,
    pitch: 0.14
  },
  {
    id: 'qng_dai_mui_thuyen',
    group: 'outdoor',
    title: 'Đài Vọng Cảnh Mũi Thuyền (Ngắm 4 Cầu & Núi Thiên Ấn)',
    shortLabel: 'Đài Mũi Thuyền',
    category: 'Góc nhìn toàn cảnh sông Trà',
    description:
      'Boong tàu bê tông trắng vươn mũi qua bờ kè Trường Sa (Z=+44m), mở ra góc nhìn trọn vẹn cả 4 cây cầu bắc qua Sông Trà Khúc: Phước Lộc 3 vòm đỏ phía xa, Thạch Bích, Cầu Trà Khúc 1, Trà Khúc 2 và đỉnh Núi Thiên Ấn.',
    memoryQuote: '"Một tầm nhìn ôm trọn cả Tứ cầu Sông Trà và ngọn Núi Thiên Ấn sừng sững giữa lòng thành phố!"',
    x: 14.0,
    y: 7.04,
    z: 48.0,
    yaw: 0.0,
    pitch: 0.08
  },
  {
    id: 'qng_pho_dem_song_tra',
    group: 'outdoor',
    title: 'Phố Đêm Sông Trà (Đường Tôn Đức Thắng — 2026)',
    shortLabel: 'Phố Đêm Sông Trà',
    category: 'Ẩm thực & dạo phố đêm',
    description:
      'Tuyến phố đi bộ và ẩm thực đêm khai trương tháng 2/2026 dài bên bờ Nam Sông Trà Khúc, rực rỡ cổng chào vòm vàng PHỐ ĐÊM SÔNG TRÀ, giàn đèn Edison lung linh, gian hàng OCOP cùng đặc sản Don Quảng Ngãi, Ram Bắp, Mì Quảng, Bún Chả Cá.',
    memoryQuote: '"Buổi tối dạo Phố Đêm Sông Trà, thưởng thức Ram Bắp giòn rụm và ly cà phê bờ kè mát rượi!"',
    x: -118.0,
    y: 3.24,
    z: 64.0,
    yaw: -Math.PI * 0.5,
    pitch: 0.08
  },
  {
    id: 'qng_cau_tra_khuc_1',
    group: 'outdoor',
    // Nội dung và vị trí do applyTk1Era() điền theo phiên bản cầu đang hiện
    title: '',
    shortLabel: 'Cầu Trà Khúc 1',
    category: '',
    description: '',
    memoryQuote: '',
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0
  },
  {
    id: 'qng_cau_tra_khuc_2',
    group: 'outdoor',
    title: 'Cầu Trà Khúc 2 & Ngã Rẽ Lên Núi Thiên Ấn',
    shortLabel: 'Cầu Trà Khúc 2',
    category: 'Cầu huyết mạch QL1A',
    description:
      'Cầu dầm hộp bê tông cong mềm mại trên trục QL1A với hàng cột đèn đôi chữ Y tỏa sáng trắng suốt đêm, nối trực tiếp khu trung tâm TP. Quảng Ngãi với tuyến đường Võ Nguyên Giáp (QL24B) dưới chân Núi Thiên Ấn.',
    memoryQuote: '"Qua Cầu Trà Khúc 2 trong làn gió sông mát lạnh, ngọn Thiên Ấn phẳng đỉnh hiện ra ngay trước mắt!"',
    x: 75.9, // đi trên lề phải, tránh hàng cột đèn giữa cầu
    y: 9.54,
    z: -18.0,
    yaw: -0.22,
    pitch: 0.06
  },
  {
    id: 'qng_quang_truong_pvd',
    group: 'outdoor',
    title: 'Quảng Trường Phạm Văn Đồng & Hồ Điều Hòa Nghĩa Chánh (2026)',
    shortLabel: 'Quảng Trường PVD',
    category: 'Trung tâm hành chính 2026',
    description:
      'Quảng trường lát đá granite sọc trắng – xám thế hệ mới (nâng cấp 2026), lễ đài 11 cột cờ hướng ra Hồ Điều Hòa Nghĩa Chánh, cầu bộ hành dẫn tới Đảo Tròn đường kính 18m và cụm vườn tròn đồng tâm bên đại lộ Phạm Văn Đồng.',
    memoryQuote: '"Quảng Trường Phạm Văn Đồng khang trang sọc đá bạc — trái tim sinh hoạt cộng đồng của TP. Quảng Ngãi!"',
    x: 112.0,
    y: 3.24,
    z: 285.0,
    yaw: -Math.PI * 0.5,
    pitch: 0.08
  },
  {
    id: 'qng_bao_tang_t59',
    group: 'outdoor',
    title: 'Bảo Tàng Tổng Hợp Tỉnh & Xe Tăng T-59 #377',
    shortLabel: 'Bảo Tàng & T-59 #377',
    category: 'Di sản & Thành Cổ',
    description:
      'Khu trưng bày lịch sử – văn hóa tại 99 Lê Trung Đình kề bờ thành xanh Thành Cổ Quảng Ngãi, nổi bật hiện vật ngoài trời Xe tăng T-59 số hiệu 377 đặt trên bệ đá đỏ thẫm cùng tượng thần Hanuman Champa.',
    memoryQuote: '"Đứng bên chiếc Xe tăng T-59 #377 nghe lại trang sử hào hùng của vùng đất núi Ấn sông Trà!"',
    x: 78.0,
    y: 3.24,
    z: 164.0,
    yaw: Math.PI - 0.14,
    pitch: 0.06
  },
  {
    id: 'qng_vincom_plaza',
    group: 'outdoor',
    title: 'Vincom Plaza Quảng Ngãi & Phố Shophouse Lê Thánh Tôn',
    shortLabel: 'Vincom Plaza',
    category: 'Trung tâm thương mại',
    description:
      'Tổ hợp thương mại tân cổ điển màu kem sáng rực rỡ cùng dãy shophouse mái mansard đá đen tại 26 Lê Thánh Tôn, kề bên Khách sạn Central Hotel 9 tầng và khu phố ẩm thực sầm uất Ngã 5 Cũ.',
    memoryQuote: '"Ánh đèn vàng tân cổ điển của Vincom Plaza thắp sáng cả góc trời đại lộ Lê Thánh Tôn về đêm!"',
    x: 118.0,
    y: 3.24,
    z: 308.0,
    yaw: Math.PI,
    pitch: 0.14
  },
  {
    id: 'qng_tam_quan_thien_an',
    group: 'outdoor',
    title: 'Cổng Tam Quan 1627 & Sân Trước Chùa Thiên Ấn',
    shortLabel: 'Cổng Tam Quan 1627',
    category: 'Thiên Ấn Niêm Hà',
    description:
      'Cổng Tam Quan 3 vòm tường vàng bơ, mái ngói đỏ cong khảm sành hình rồng, hàng chữ xanh "1627", tượng Hộ Pháp Vi Đà trên lầu thượng, hoành phi 勅賜天印寺, đôi câu đối Hán-Nôm và cặp Nghê vàng chầu trước sân.',
    memoryQuote: '"Từ Cổng Tam Quan rêu phong năm 1627 mở ra không gian thanh tịnh ngàn năm trên đỉnh núi Ấn!"',
    x: 184.0,
    y: 52.04,
    z: -186.0,
    yaw: 0.05,
    pitch: 0.14
  },
  {
    id: 'qng_thap_xa_loi_gieng_phat',
    group: 'outdoor',
    title: 'Tháp Xá Lợi 9 Tầng, Vườn Tháp Cổ & Giếng Phật Đá Ong',
    shortLabel: 'Tháp Xá Lợi & Giếng Phật',
    category: 'Kỳ tích trên đỉnh Thiên Ấn',
    description:
      'Ngọn bảo tháp bát giác 9 tầng cao 28m (đỉnh Y=+80m) nổi bật giữa nền trời với bánh xe Pháp Luân xanh coban và 4 trụ đá Tứ Trụ, kề Vườn Tháp Cổ (Tháp Tổ Pháp Hóa) và Giếng Phật đá ong lộ thiên sâu 21m cùng đôi voi gốm.',
    memoryQuote: '"Giếng Phật đá ong nghìn năm mát lành ngay bên chân bảo tháp 9 tầng vươn cao giữa mây trời Quảng Ngãi!"',
    x: 242.0,
    y: 52.04,
    z: -222.0,
    yaw: 0.12,
    pitch: 0.22
  },
  {
    id: 'qng_mo_huynh_thuc_khang',
    group: 'outdoor',
    title: 'Khu Mộ Cụ Huỳnh Thúc Kháng & Đài Ngắm Đêm Thành Phố',
    shortLabel: 'Mộ Cụ Huỳnh Thúc Kháng',
    category: 'Địa chỉ đỏ TP. Quảng Ngãi',
    description:
      'Khu vườn tưởng niệm trên triền Tây đỉnh Núi Thiên Ấn với lối đi âm dương phía Bắc, 5 bậc đá hoa cương đỏ bán nguyệt, đài bia đá xanh khắc văn bia chữ vàng "MỘ CỤ HUỲNH THÚC KHÁNG" cùng di ảnh gốm, hướng mắt xuống toàn cảnh TP. Quảng Ngãi.',
    memoryQuote: '"Nơi yên nghỉ nghìn thu của Cụ Huỳnh lặng lẽ nhìn xuống dòng Sông Trà và thành phố Quảng Ngãi đổi thay từng ngày!"',
    x: 107.5,
    y: 52.04,
    z: -176.5,
    yaw: -0.11,
    pitch: 0.09
  }
];

export const QNG_CITY_QUIZZES: QuizQuestion[] = [
  {
    id: 'qng_q1',
    question: 'Cụm danh thắng "Thiên Ấn Niêm Hà" gắn liền với ngọn núi và dòng sông biểu tượng nào của TP. Quảng Ngãi?',
    options: [
      'Núi Thiên Mã và Sông Vệ',
      'Núi Thiên Ấn và Sông Trà Khúc',
      'Núi Thiên Bút và Sông Trà Bồng',
      'Núi Ba Tơ và Sông Phước Giang'
    ],
    correctIndex: 1,
    explanation:
      '"Thiên Ấn Niêm Hà" (ấn trời đóng bên dòng sông) là đệ nhất thắng cảnh của Quảng Ngãi, mô tả Núi Thiên Ấn phẳng đỉnh soi bóng xuống dòng Sông Trà Khúc!'
  },
  {
    id: 'qng_q2',
    question: 'Công trình mới ra mắt năm 2026 tại Công Viên Ba Tơ bờ Nam Sông Trà Khúc có tên gọi là gì?',
    options: [
      'Tượng đài Khởi nghĩa Ba Tơ (17,9m)',
      'Bán Cầu Ánh Sáng & Đài Vọng Cảnh Mũi Thuyền',
      'Cầu dây văng Cổ Lũy',
      'Tháp Đồng Hồ Quảng Ngãi'
    ],
    correctIndex: 1,
    explanation:
      'Tượng đài Khởi nghĩa Ba Tơ thật sự đặt tại huyện Ba Tơ (~60km Tây Nam). Tại Công Viên Ba Tơ (TP. Quảng Ngãi) năm 2026 nổi bật với vòm kính Bán Cầu Ánh Sáng & Đài Vọng Cảnh Mũi Thuyền!'
  },
  {
    id: 'qng_q3',
    question: 'Thiết kế biểu tượng của cây Cầu Trà Khúc 1 mới (khởi công tháng 10/2026) lấy cảm hứng từ nét văn hóa nào?',
    options: [
      'Mái nhà rông Tây Nguyên',
      'Ba vòng tròn "Bờ xe nước" truyền thống Sông Trà',
      'Cánh buồm ra khơi đảo Lý Sơn',
      'Hoa sen hồng trong hồ'
    ],
    correctIndex: 1,
    explanation:
      'Cầu Trà Khúc 1 mới nổi bật với 3 vòng thép khổng lồ mang dáng dấp Bờ xe nước — biểu tượng thủy lợi và ký ức quê hương bên dòng Trà Khúc.'
  },
  {
    id: 'qng_q4',
    question: 'Trên đỉnh Núi Thiên Ấn, quả Chuông Thần đúc năm 1845 (Thiệu Trị ngũ niên) thực tế được treo ở đâu?',
    options: [
      'Trên tháp chuông gỗ 3 tầng đứng riêng ở ngoài sân',
      'Trong giá gỗ sẫm ngay cạnh cửa ra vào Nhà Tổ Chùa Thiên Ấn',
      'Bên trong mái vòm của Giếng Phật',
      'Trên đỉnh Tháp Xá Lợi 9 tầng'
    ],
    correctIndex: 1,
    explanation:
      'Theo thực tế tại Tổ đình Thiên Ấn, quả Chuông Thần đồng xanh rêu năm 1845 được treo trang trọng trong khung gỗ ngay lối vào Nhà Tổ, còn Giếng Phật đá ong hoàn toàn lộ thiên không có mái che!'
  },
  {
    id: 'qng_q5',
    question: 'Thiết kế giếng trời trung tâm của Trung Tâm Hội Nghị & Triển Lãm tỉnh Quảng Ngãi (2025) mô phỏng cổ vật nổi tiếng nào?',
    options: [
      'Trống đồng Đông Sơn',
      'Khuyên tai ba mấu văn hóa Sa Huỳnh',
      'Ấn vàng triều Nguyễn',
      'Bình gốm Chu Đậu'
    ],
    correctIndex: 1,
    explanation:
      'Giếng trời atrium hình khuyên tai ba mấu Sa Huỳnh tôn vinh nền văn hóa khảo cổ 3.000 năm rực rỡ của vùng đất Quảng Ngãi!'
  }
];

const TK1_CONTENT: Record<Tk1Era, Partial<CampusSpot>> = {
  now: {
    title: 'Cầu Trà Khúc 1 (1964) — Cây Cầu Hơn 60 Tuổi',
    category: 'Đóng từ 18/10/2026',
    description:
      'Cầu đường bộ đầu tiên bắc qua Sông Trà Khúc, xây năm 1964, dài khoảng 640 m với 19 nhịp. Cầu đóng hoàn toàn từ 14h ngày 18/10/2026 để thi công cầu mới sát bên và sẽ được tháo dỡ sau khi cầu mới hoàn thành. Ngoài đời không còn qua lại được, nhưng trong game bạn vẫn có thể đi bộ dạo lại cầu cũ.',
    memoryQuote: '"Bao thế hệ người Quảng Ngãi đã đi về trên cây cầu này."',
    x: -40.3, y: 6.64, z: -30.0, yaw: 0.1, pitch: 0.04
  },
  future: {
    title: 'Cầu Trà Khúc 1 Mới — Phối Cảnh "Bờ Xe Nước" 3 Vòng Thép',
    category: 'Tương lai · đang thi công',
    description:
      'Phối cảnh cây cầu mới: cầu dây võng tự neo với 3 vòng thép gợi hình bờ xe nước đứng ngang cầu cho xe chui qua, phần cầu dài hơn 577 m, rộng 28 m. Khởi công ngày 8/10/2026, thời gian thi công dự kiến 18 tháng. Đây là hình ảnh tương lai, cầu hiện chưa hoàn thành.',
    memoryQuote: '"Ba vòng bờ xe nước sẽ soi bóng xuống dòng Sông Trà."',
    x: -44.8, y: 9.44, z: 10.0, yaw: 0.03, pitch: 0.16
  }
};

/** Cập nhật điểm tham quan Cầu Trà Khúc 1 theo phiên bản đang hiện và trả về chính điểm đó. */
export function applyTk1Era(era: Tk1Era): CampusSpot {
  const spot = QNG_CITY_SPOTS.find((s) => s.id === 'qng_cau_tra_khuc_1')!;
  return Object.assign(spot, TK1_CONTENT[era]);
}
applyTk1Era('now');
