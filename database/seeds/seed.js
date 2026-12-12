/**
 * Melody Atelier — Idempotent Database Seeder
 * Populates all 14 tables with verified showroom catalog, accounts, orders, reviews, and favorites.
 * Usage:
 *   node database/seeds/seed.js          (seed only if database is empty)
 *   node database/seeds/seed.js --reset  (wipe all rows and re-seed fresh)
 */

const db = require('../../src/config/database');
const { hashPassword } = require('../../src/utils/password');

const SEED_CATEGORIES = [
  { id: 1, name: 'Guitar', slug: 'guitar', icon: 'fas fa-guitar', description: 'Bộ sưu tập guitar acoustic, classic, electric và semi-hollow thủ công cao cấp.', preview_image: '/images/instruments/gibson-lp50s.jpg', preview_caption: 'Gibson Les Paul Standard 50s' },
  { id: 2, name: 'Piano & Keyboard', slug: 'piano-keyboard', icon: 'fas fa-music', description: 'Đại dương cầm grand piano, piano điện tử và keyboard chuyên nghiệp.', preview_image: '/images/instruments/grand-piano.png', preview_caption: 'Concert Grand Piano Series' },
  { id: 3, name: 'Trống & Bộ gõ', slug: 'trong', icon: 'fas fa-drum', description: 'Trống jazz acoustic cơ, trống điện tử V-Drums và bộ gõ phòng thu.', preview_image: '/images/instruments/pearl-exx725s.jpg', preview_caption: 'Pearl Export EXX725S' },
  { id: 4, name: 'Nhạc cụ dân tộc', slug: 'nhac-cu-dan-toc', icon: 'fas fa-compact-disc', description: 'Nhạc cụ dây và nhạc cụ truyền thống chế tác tinh xảo chuẩn hòa nhạc.', preview_image: '/images/instruments/acoustic-violin.jpg', preview_caption: 'Acoustic Violin Concert 4/4' },
  { id: 5, name: 'Phụ kiện', slug: 'phu-kien', icon: 'fas fa-sliders', description: 'Dây đàn Phosphor Bronze, capo kẹp nhanh, tuner clip-on, cáp tweed, chân đế AGS và damper pedal.', preview_image: '/images/instruments/acc-fender-cable.jpg', preview_caption: 'Fender Deluxe Tweed & Phụ kiện' },
  { id: 6, name: 'Thiết bị âm thanh', slug: 'thiet-bi-am-thanh', icon: 'fas fa-volume-high', description: 'Loa kiểm âm phòng thu, bàn trộn mixer và thiết bị thu âm tham chiếu.', preview_image: '/images/instruments/studio-monitor.jpg', preview_caption: 'Studio Monitor & Mixing Console' },
];

const SEED_BRANDS = [
  { id: 1, name: 'Yamaha', logo_url: '/images/brands/yamaha.svg', description: 'Thương hiệu nhạc cụ hàng đầu Nhật Bản với hơn 130 năm lịch sử chế tác.' },
  { id: 2, name: 'Fender', logo_url: '/images/brands/fender.svg', description: 'Huyền thoại guitar điện & ampli đến từ California, Hoa Kỳ.' },
  { id: 3, name: 'Gibson', logo_url: '/images/brands/gibson.svg', description: 'Biểu tượng rock & blues thủ công với dòng Les Paul trứ danh.' },
  { id: 4, name: 'Roland', logo_url: '/images/brands/roland.svg', description: 'Tiên phong công nghệ Piano kỹ thuật số và Synthesizer chuyên nghiệp.' },
  { id: 5, name: 'Casio', logo_url: '/images/brands/casio.svg', description: 'Keyboard và Piano điện nhỏ gọn, bền bỉ dành cho học tập và sáng tạo.' },
  { id: 6, name: 'Taylor', logo_url: '/images/brands/taylor.svg', description: 'Nghệ thuật chế tác guitar acoustic chuẩn mực từ gỗ nguyên tấm.' },
  { id: 7, name: 'Martin', logo_url: '/images/brands/martin.svg', description: 'Di sản guitar Dreadnought từ năm 1833 được giới nghệ sĩ tin dùng.' },
  { id: 8, name: 'Pearl', logo_url: '/images/brands/pearl.svg', description: 'Bộ trống sân khấu và bộ gõ đẳng cấp thế giới cho phòng thu & live.' },
  { id: 9, name: "D'Addario", logo_url: '/images/brands/yamaha.svg', description: 'Hãng dây đàn và phụ kiện nhạc cụ hàng đầu Hoa Kỳ.' },
  { id: 10, name: 'Kyser', logo_url: '/images/brands/taylor.svg', description: 'Chế tác thủ công capo guitar tại Texas, USA.' },
  { id: 11, name: 'Korg', logo_url: '/images/brands/roland.svg', description: 'Thương hiệu thiết bị lên dây và synthesizer chuẩn xác từ Nhật Bản.' },
  { id: 12, name: 'Hercules', logo_url: '/images/brands/pearl.svg', description: 'Chân đế nhạc cụ chuyên nghiệp với cơ chế khóa trọng lực Auto Grip.' },
];

const SEED_PRODUCTS = [
  {
    id: 1, category_id: 1, brand_id: 1, name: 'Yamaha F310 Acoustic Guitar', slug: 'yamaha-f310-acoustic-guitar',
    sku: 'YMH-F310', price: 3590000, original_price: 4200000, discount_percent: 15,
    image_url: '/images/instruments/yamaha-f310.jpg',
    model_type: 'acoustic', asset_id: 'acoustic-dreadnought', asset_status: 'representative',
    asset_note: 'Mô hình 3D đại diện Dreadnought dây thép (Innerscene CC0)',
    status: 'active', stock: 15, rating: 4.8, review_count: 128, is_featured: 0,
    short_description: 'Đàn guitar acoustic dây thép dáng Dreadnought với mặt gỗ Spruce cho âm thanh cân bằng, vang ấm.',
    description: [
      'Yamaha F310 là một trong những mẫu guitar acoustic dáng Traditional Western Dreadnought thành công nhất của Yamaha trên toàn cầu, được thiết kế tối ưu giữa âm lượng cộng hưởng đầy đặn và cảm giác bấm nhẹ nhàng. Mặt đàn chế tác từ gỗ vân sam (Select Spruce) kết hợp cùng lưng và hông gỗ Meranti nhiệt đới giúp thùng đàn đạt độ bền cơ học cao, hạn chế cong vênh trước khí hậu nóng ẩm tại Việt Nam nhưng vẫn giữ được độ mở âm tự nhiên theo thời gian.',
      'Điểm khác biệt kỹ thuật đắt giá trên Yamaha F310 nằm ở chiều dài thang âm (Scale Length) rút gọn 634 mm (25 inch) thay vì 650 mm truyền thống, kết hợp độ sâu thùng đàn vừa vặn 96–116 mm. Thiết kế này làm giảm lực căng dây đáng kể, giúp người mới tập hoặc người chơi đệm hát nhiều giờ liền bấm hợp âm chặn (Barre Chords) êm tay mà không làm suy giảm dải trầm ấm áp đặc trưng của dáng Dreadnought.',
      'Cần đàn gỗ Nato ghép chắc chắn cùng mặt phím và ngựa đàn gỗ Rosewood mịn màng, phủ lớp sơn bóng Polyurethane siêu mỏng trên mặt top giúp tối ưu biên độ rung của bảng cộng hưởng. Bộ khóa đúc mạ Chrome kín (Covered Tuners) giữ cao độ ổn định, biến F310 thành cây đàn tiêu chuẩn cho cả luyện tập cá nhân, sinh hoạt câu lạc bộ lẫn biểu diễn acoustic mộc mạc.'
    ].join('\n\n'),
    specifications: { 'Dáng đàn': 'Traditional Western Dreadnought', 'Chiều dài thang âm': '634 mm (25")', 'Chất liệu mặt': 'Select Spruce (Vân sam)', 'Hông & Lưng': 'Locally Sourced Meranti', 'Cần / Mặt phím': 'Nato / Rosewood (20 phím)', 'Màu hoàn thiện': 'Natural Gloss Polyurethane' },
  },
  {
    id: 2, category_id: 1, brand_id: 2, name: 'Fender Player Stratocaster', slug: 'fender-player-stratocaster',
    sku: 'FND-STRAT-P', price: 18500000, original_price: 20900000, discount_percent: 11,
    image_url: '/images/instruments/fender-strat.jpg',
    model_type: 'electric', asset_id: 'solid-body-electric', asset_status: 'missing_exact',
    asset_note: 'Mô hình Solid-Body tổng quát (CC0); file 3D chính hãng Fender Stratocaster chưa có bản mở phép.',
    status: 'active', stock: 8, rating: 4.9, review_count: 64, is_featured: 1,
    short_description: 'Guitar điện kinh điển với bộ 3 pickup Alnico 5 Single-Coil mang chất âm Stratocaster đặc trưng.',
    description: [
      'Fender Player Stratocaster kế thừa trọn vẹn DNA thiết kế năm 1954 của Leo Fender đồng thời bổ sung hàng loạt nâng cấp hiện đại cho sân khấu và phòng thu chuyên nghiệp. Thân đàn gỗ Alder nguyên khối được vát ôm sát cơ thể (Contoured Body) phủ sơn bóng 3-Color Sunburst cổ điển, mang lại sự cân bằng lý tưởng từ dải trầm gọn chắc, dải trung rõ nét đến dải cao leng keng chuẩn chất âm "bell-like chime" trứ danh.',
      'Trái tim của cây đàn là bộ 3 pickup Player Series Alnico 5 Strat Single-Coil được tinh chỉnh lại từ trường nam châm cho độ động cao và giàu nhạc tính hơn. Cần gạt 5 nấc kết hợp mạch chỉnh Tone riêng biệt cho pickup ngựa (nâng cấp quan trọng so với mạch Strat cổ điển) cho phép nghệ sĩ chuyển đổi mượt mà từ tiếng Neck ấm dày kiểu Blues/Neo-Soul, tiếng "quack" pha nghịch đặc trưng ở nấc 2 & 4 cho Funk/Pop, đến tiếng Bridge sắc bén đầy uy lực cho Rock Lead.',
      'Cần đàn gỗ Maple dáng Modern "C" phủ lớp satin mờ mặt sau giúp cổ tay lướt nhanh không bám mồ hôi, đi kèm mặt phím bán kính 9.5 inch và 22 phím Medium Jumbo cho phép bend dây cao vút không bị tắt tiếng. Hệ thống ngựa nhún 2-Point Synchronized Tremolo với 6 yên thép uốn (Bent-Steel Saddles) giảm ma sát tối đa, mang lại hiệu ứng rung âm mượt mà và độ giữ dây vượt trội.'
    ].join('\n\n'),
    specifications: { 'Thân đàn': 'Solid Alder (Gloss Polyester)', 'Cấu hình Pickup': '3x Player Series Alnico 5 Single-Coil', 'Cần đàn': 'Maple Modern "C" (Satin Finish)', 'Mặt phím': 'Maple 9.5" Radius, 22 Medium Jumbo', 'Ngựa đàn': '2-Point Synchronized Tremolo', 'Màu sắc': '3-Color Sunburst' },
  },
  {
    id: 3, category_id: 2, brand_id: 4, name: 'Roland FP-30X Digital Piano', slug: 'roland-fp-30x-digital-piano',
    sku: 'RLD-FP30X', price: 16900000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/roland-fp30x.jpg',
    model_type: 'digital_piano', asset_id: 'digital-piano-stand', asset_status: 'representative',
    asset_note: 'Mô hình 3D đại diện Piano điện 88 phím kèm chân đế (Innerscene CC0)',
    status: 'active', stock: 5, rating: 4.9, review_count: 89, is_featured: 1,
    short_description: 'Piano sân khấu 88 phím cảm ứng búa PHA-4 cùng động cơ âm thanh SuperNATURAL trứ danh.',
    description: [
      'Roland FP-30X là mẫu piano điện portable bán chạy hàng đầu phân khúc tầm trung nhờ sự kết hợp hoàn hảo giữa thiết kế tối giản hiện đại và công nghệ âm thanh sân khấu chuyên sâu. Đàn sử dụng động cơ âm thanh SuperNATURAL Piano độc quyền của Roland kết hợp mức phức điệu (Polyphony) lên tới 256 nốt, tái hiện liền mạch sự biến đổi hài âm tự nhiên theo lực nhấn phím cũng như giữ trọn độ ngân dày dặn khi đạp sustain pedal trong các tác phẩm cổ điển phức tạp.',
      'Hệ bàn phím 88 phím nặng PHA-4 Standard trang bị cơ chế búa gõ phân vùng trọng lượng (nặng hơn ở quãng trầm, nhẹ dần lên quãng cao), tích hợp khấc thoát búa Escapement (Let-off) và bề mặt phím trắng phủ vật liệu Ivory Feel thấm hút ẩm. Cảm giác kiểm soát lực đánh từ pianissimo tinh tế đến fortissimo bùng nổ giúp người học xây dựng kỹ thuật ngón chuẩn xác để chuyển sang đại dương cầm cơ bất kỳ lúc nào.',
      'Hệ thống loa đôi đường kính 12 cm công suất 2 x 11W được tinh chỉnh cùng chế độ tối ưu âm học khi đặt đàn trên bàn (Desktop Mode), đi kèm 2 cổng tai nghe mặt trước phục vụ luyện tập ban đêm hoặc học 1-kèm-1. Ngoài ra, FP-30X tích hợp sẵn cặp ngõ ra Line Out 6.35mm L/Mono-R cho biểu diễn sân khấu, Bluetooth Audio phát nhạc nền không dây và Bluetooth MIDI / USB Audio-MIDI kết nối trực tiếp phần mềm thu âm DAW.'
    ].join('\n\n'),
    specifications: { 'Bàn phím': '88 phím PHA-4 Standard (Escapement & Ivory Feel)', 'Động cơ âm thanh': 'SuperNATURAL Piano (56 Voices)', 'Phức điệu tối đa': '256 nốt (Polyphony)', 'Hệ thống loa': '2 x 12 cm (Công suất 2 x 11W)', 'Ngõ ra chuyên nghiệp': 'Stereo 1/4" Line Out + Dual Phones', 'Kết nối thông minh': 'Bluetooth Audio/MIDI, USB Audio/MIDI' },
  },
  {
    id: 4, category_id: 2, brand_id: 1, name: 'Yamaha PSR-E373 Keyboard', slug: 'yamaha-psr-e373-keyboard',
    sku: 'YMH-PSRE373', price: 5990000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/yamaha-e373.jpg',
    model_type: 'keyboard', asset_id: 'stage-keyboard-88', asset_status: 'representative',
    asset_note: 'Mô hình 3D đại diện Keyboard di động 88 phím (Innerscene CC0)',
    status: 'active', stock: 22, rating: 4.6, review_count: 156, is_featured: 0,
    short_description: 'Keyboard 61 phím cảm ứng lực với 622 âm sắc và hệ thống điệu đệm tự động sống động.',
    description: [
      'Yamaha PSR-E373 thiết lập chuẩn mực mới cho dòng organ/keyboard 61 phím nhờ được thừa hưởng vi xử lý tạo âm LSI thế hệ mới từ các dòng workstation cao cấp của Yamaha. Đàn tích hợp kho dữ liệu khổng lồ gồm 622 âm sắc nhạc cụ chất lượng cao, nổi bật nhất là 11 tiếng Super Articulation Lite (SA Lite) cho phép tái tạo chân thực tiếng trượt ngón trên dây guitar, tiếng lấy hơi sáo trúc hay độ ma sát của vĩ kéo cello chỉ bằng một nút nhấn.',
      'Bàn phím cảm ứng lực (Touch Response) 4 mức nhạy đi kèm bộ xử lý hiệu ứng kỹ thuật số 38 kiểu DSP, 12 kiểu Reverb và 5 kiểu Master EQ giúp mỗi màn trình diễn có chiều sâu không gian sống động như một ban nhạc thực thụ. Hệ thống 205 điệu đệm tự động (Styles) bao phủ đa dạng thể loại từ Pop, Ballad, R&B, Jazz đến Bolero/Latin cùng tính năng Smart Chord hỗ trợ bấm hợp âm nâng cao dễ dàng cho người mới.',
      'Bên cạnh giáo trình tự học thông minh "Keys to Success" và chế độ chia đôi bàn phím Duo Mode cho giáo viên - học viên, PSR-E373 còn tích hợp sẵn giao diện USB Audio & MIDI hai chiều. Người chơi có thể thu âm trực tiếp tín hiệu âm thanh stereo sạch nét từ đàn vào máy tính hoặc điện thoại để làm nhạc và quay video biểu diễn mà không cần mua thêm soundcard rời.'
    ].join('\n\n'),
    specifications: { 'Bàn phím': '61 phím cảm ứng lực (Touch Response)', 'Vi xử lý & Âm sắc': 'Chip LSI mới — 622 Voices (11 SA Lite)', 'Điệu đệm & Hiệu ứng': '205 Styles, 38 DSP, 150 Arpeggio', 'Phức điệu tối đa': '48 nốt', 'Thu âm kỹ thuật số': 'USB-to-Host Audio & MIDI 2 chiều', 'Hệ thống loa': '2 x 12 cm (2.5W + 2.5W)' },
  },
  {
    id: 5, category_id: 3, brand_id: 8, name: 'Pearl Export EXX725S Drum Kit', slug: 'pearl-export-exx725s',
    sku: 'PRL-EXX725S', price: 22500000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/pearl-exx725s.jpg',
    model_type: 'drums', asset_id: 'acoustic-drum-kit', asset_status: 'representative',
    asset_note: 'Mô hình 3D đại diện Bộ trống Acoustic 5 món (Innerscene CC0)',
    status: 'active', stock: 3, rating: 4.8, review_count: 42, is_featured: 0,
    short_description: 'Bộ trống 5 món huyền thoại với vỏ gỗ Poplar/Asian Mahogany 6 lớp cộng hưởng mạnh mẽ.',
    description: [
      'Pearl Export EXX725S là thế hệ kế nhiệm của dòng trống acoustic bán chạy nhất lịch sử âm nhạc thế giới, được chế tạo theo công nghệ ép vỏ Superior Shell Technology (SST) độc quyền của Pearl. Mỗi vỏ trống dày 7.5 mm gồm 6 lớp gỗ Poplar kết hợp Asian Mahogany ở lớp trong cùng, sử dụng mối ghép vát chéo (Scarf-Joint Seams) và keo chuyên dụng chịu nhiệt áp suất cao giúp thân trống cộng hưởng đồng nhất như một khối gỗ liền lạc, tạo nên dải trầm ấm dày và lực đập (attack) cực kỳ uy lực.',
      'Cấu hình chuẩn sân khấu 5 trống gồm Bass Drum 22"x18", hai Rack Tom 10"x7" và 12"x8", Floor Tom 16"x16" cùng trống Snare gỗ đồng bộ 14"x5.5" lắp sẵn mặt trống Remo UT. Điểm nhấn kỹ thuật nằm ở hệ thống treo tom 3 điểm Opti-Loc Suspension System gắn qua hai ốc chỉnh mặt và lỗ thoát hơi bằng đệm cao su cách ly, loại bỏ hiện tượng nghẹt âm và giữ cho tom đứng vững tuyệt đối khi đánh mạnh.',
      'Trọn bộ sản phẩm đi kèm gói phần cứng hạng nặng Pearl 830 Series gồm chân cymbal boom BC-830, chân thẳng C-830, chân snare S-830, chân hi-hat H-830 với khớp nghiêng vô cấp Uni-Lock và pedal trống cái Demonator P-930 truyền động xích đơn siêu nhạy, sẵn sàng đáp ứng cường độ biểu diễn live chuyên nghiệp và thu âm phòng tập.'
    ].join('\n\n'),
    specifications: { 'Cấu hình 5 trống': 'Bass 22"x18", Tom 10"x7" & 12"x8", Floor 16"x16", Snare 14"x5.5"', 'Công nghệ vỏ trống': 'SST 6-ply (7.5mm) Poplar / Asian Mahogany', 'Hệ thống treo Tom': 'Opti-Loc 3-Point Suspension', 'Bộ phần cứng đi kèm': 'Pearl 830 Series + Pedal Demonator P-930', 'Vành & Mặt trống': '1.6mm Triple-Flanged Hoops / Remo UT Heads' },
  },
  {
    id: 6, category_id: 1, brand_id: 3, name: 'Gibson Les Paul Standard 50s', slug: 'gibson-les-paul-standard-50s',
    sku: 'GBS-LP50S', price: 58900000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/gibson-lp50s.jpg',
    model_type: 'electric', asset_id: 'solid-body-electric', asset_status: 'missing_exact',
    asset_note: 'Mô hình Solid-Body tổng quát (CC0); file 3D chính hãng Gibson Les Paul chưa có bản mở phép.',
    status: 'active', stock: 2, rating: 5.0, review_count: 37, is_featured: 1,
    short_description: 'Tuyệt tác guitar điện sản xuất thủ công tại USA, mặt gỗ Maple AAA Figured cùng cặp Burstbucker.',
    description: [
      'Chế tác thủ công tại xưởng Gibson USA (Nashville, Tennessee), Gibson Les Paul Standard 50s tái hiện nguyên bản những cây Les Paul huyền thoại cuối thập niên 1950 đã định hình lịch sử nhạc Rock và Blues. Thân đàn làm từ gỗ Mahogany nguyên khối hoàn toàn không khoét rỗng giảm trọng lượng (Non-Weight Relieved) kết hợp mặt top gỗ Maple vân hổ (Figured Maple) chạm vòm tinh xảo, phủ lớp sơn mài Nitrocellulose Lacquer màu Heritage Cherry Sunburst giúp gỗ "thở" tự nhiên và ngày càng vang đẹp theo năm tháng.',
      'Cần đàn gỗ Mahogany dáng tròn đầy đặn chuẩn Vintage 50s gắn mộng sâu vào thân đàn, đi kèm mặt phím gỗ Indian Rosewood khảm xà cừ hình thang cổ điển, lược đàn Graph Tech tự bôi trơn, ngựa ABR-1 Tune-O-Matic kinh điển và đuôi giữ dây Stop Bar bằng hợp kim nhôm nhẹ giúp truyền dẫn rung động dây trực tiếp xuống khối gỗ thân đàn với độ ngân (sustain) kéo dài bất tận.',
      'Hệ thống điện tử được hàn tay tỉ mỉ (Hand-Wired) với cặp pickup humbucker Burstbucker 1 (vị trí Neck) và Burstbucker 2 (vị trí Bridge) sử dụng nam châm Alnico II chuẩn công thức PAF cổ điển, kết hợp biến trở Audio Taper và tụ lọc âm Orange Drop danh tiếng. Âm sắc tạo ra vừa ngọt ngào, dày ấm như giọng hát ở kênh Clean/Crunch, vừa gầm vang bốc lửa khi đẩy qua ampli đèn overdrive.'
    ].join('\n\n'),
    specifications: { 'Xuất xứ': 'Handcrafted in Nashville, USA', 'Thân & Mặt đàn': 'Solid Mahogany (Non-Weight Relieved) / Figured Maple Top', 'Cần & Mặt phím': 'Vintage 50s Mahogany / Indian Rosewood (22 phím)', 'Cấu hình Pickup': 'Burstbucker 1 (Neck) & Burstbucker 2 (Bridge) Alnico II', 'Mạch điện tử': 'Hand-Wired Pots với tụ Orange Drop Capacitors', 'Sơn & Phụ kiện': 'Gloss Nitrocellulose Lacquer + Gibson Hard Shell Case' },
  },
  {
    id: 7, category_id: 1, brand_id: 6, name: 'Taylor 214ce Acoustic-Electric', slug: 'taylor-214ce',
    sku: 'TLR-214CE', price: 24500000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/taylor-214ce.jpg',
    model_type: 'acoustic', asset_id: 'acoustic-dreadnought', asset_status: 'representative',
    asset_note: 'Mô hình 3D đại diện Acoustic dây thép (Innerscene CC0)',
    status: 'active', stock: 6, rating: 4.9, review_count: 53, is_featured: 1,
    short_description: 'Dáng Grand Auditorium khuyết cùng hệ thống EQ ES2 biểu diễn sân khấu tinh tế.',
    description: [
      'Taylor 214ce là biểu tượng tiêu biểu nhất cho triết lý chế tác guitar hiện đại của Bob Taylor: độ chuẩn xác cao độ tuyệt đối trên toàn bộ cần đàn, cảm giác bấm siêu êm và chất âm trong trẻo tách bạch từng sợi dây. Dáng đàn Grand Auditorium khuyết mềm (Venetian Cutaway) nằm ở điểm cân bằng vàng giữa độ đầy đặn của Dreadnought và sự nhạy bén tinh tế của dáng Grand Concert, đáp ứng xuất sắc cả quạt chả (strumming), đệm hát lẫn solo fingerstyle phức tạp.',
      'Mặt đàn sử dụng gỗ vân sam Sitka nguyên tấm (Solid Sitka Spruce) cho dải động rộng và khả năng phản hồi lực gảy tức thì, phối hợp cùng lưng và hông gỗ Cẩm lai ép lớp (Layered Indian Rosewood) vừa mang vẻ đẹp vân gỗ sang trọng vừa chống chịu xuất sắc sự thay đổi độ ẩm khi lưu diễn. Cần đàn gỗ Mahogany nhiệt đới bản lược 1-11/16 inch thanh thoát kết hợp mặt phím gỗ Mun châu Phi (West African Crelicam Ebony) đen tuyền bền bỉ.',
      'Khi kết nối ra hệ thống âm thanh sân khấu hoặc bàn thu âm, hệ thống điện tử độc quyền Taylor Expression System 2 (ES2) đặt 3 cảm biến ngay phía sau lưng ngựa đàn thay vì nằm dưới đáy ngựa như thạch anh truyền thống. Thiết kế đột phá này loại bỏ hoàn toàn tiếng gắt khô "piezo quack", tái tạo trung thực hơi ấm mộc mạc của thùng gỗ cùng bộ tiền khuếch đại chủ động 3 núm chỉnh trực quan.'
    ].join('\n\n'),
    specifications: { 'Dáng đàn': 'Grand Auditorium với Venetian Cutaway', 'Chất liệu mặt': 'Solid Sitka Spruce (Gỗ thịt nguyên tấm)', 'Lưng & Hông': 'Layered Indian Rosewood', 'Cần / Mặt phím': 'Tropical Mahogany / Crelicam Ebony', 'Hệ thống thu âm': 'Taylor Expression System 2 (ES2 Active)', 'Bao đàn đi kèm': 'Taylor Structured Deluxe Gig Bag' },
  },
  {
    id: 8, category_id: 2, brand_id: 5, name: 'Casio CT-S300 Studio Keyboard', slug: 'casio-ct-s300',
    sku: 'CSO-CTS300', price: 3890000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/casio-cts300.jpg',
    model_type: 'keyboard', asset_id: 'stage-keyboard-88', asset_status: 'representative',
    asset_note: 'Mô hình 3D đại diện Keyboard sân khấu 88 phím (Innerscene CC0)',
    status: 'active', stock: 30, rating: 4.5, review_count: 201, is_featured: 0,
    short_description: 'Thiết kế siêu mỏng 3.3kg với tay cầm tiện lợi, 61 phím cảm ứng lực và chế độ Dance Music.',
    description: [
      'Thuộc thế hệ Casiotone mới đạt giải thưởng thiết kế quốc tế, Casio CT-S300 sở hữu ngoại hình siêu mỏng gọn 930 x 256 x 73 mm và trọng lượng vỏn vẹn 3.3 kg kèm quai xách đúc liền thân đàn cực kỳ cơ động. Khác biệt hoàn toàn với các mẫu đàn phổ thông cùng tầm giá, CT-S300 trang bị hệ 61 phím dạng hộp đóng kín kiểu piano (Piano-Style Box Keys) có cảm ứng lực nhấn (Touch Response) giúp biểu đạt sắc thái mạnh nhẹ tự nhiên.',
      'Điểm nâng cấp sáng giá nhất trên phiên bản CT-S300 là bánh xe luyến âm Pitch Bend nằm bên trái bàn phím, hỗ trợ người chơi thể hiện các kỹ thuật uốn nốt solo guitar điện, saxophone, synth lead hoặc nhạc cụ dân tộc đầy truyền cảm. Đàn tích hợp 400 âm sắc chất lượng cao, 77 điệu đệm tự động cùng chế độ Dance Music Mode độc đáo cho phép phối ghép tức thì các loop trống, bass, synth và hiệu ứng DJ (Filter, Flanger, Lo-Fi).',
      'Cặp loa bầu dục 13cm x 6cm tích hợp công nghệ cân bằng âm lượng tự động Volume-Sync EQ giúp giữ vững độ đầy của dải trầm ngay cả khi mở âm lượng nhỏ trong phòng ngủ. Với cổng Micro-USB kết nối MIDI chuẩn Class-Compliant sang máy tính/iPad và thời lượng pin lên đến 19 giờ liên tục chỉ với 6 viên pin AA, đây là cây keyboard lý tưởng để sáng tác và mang đi dã ngoại.'
    ].join('\n\n'),
    specifications: { 'Bàn phím': '61 phím hộp kiểu Piano có Touch Response', 'Điều khiển biểu cảm': 'Bánh xe Pitch Bend + Cổng Sustain Pedal', 'Âm sắc & Điệu đệm': '400 Tones, 77 Rhythms, 50 Dance Music Patterns', 'Hệ thống loa': '2 x Oval (13cm x 6cm) kèm Volume-Sync EQ', 'Kích thước & Trọng lượng': '930 x 256 x 73 mm — Siêu nhẹ 3.3 kg', 'Nguồn điện & Kết nối': 'Adapter AD-E95100L / 6 Pin AA (19h), USB-MIDI' },
  },
  {
    id: 9, category_id: 2, brand_id: 1, name: 'Concert Grand Piano Series', slug: 'concert-grand-piano',
    sku: 'YMH-GRAND-C', price: 185000000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/grand-piano.png',
    model_type: 'piano', asset_id: 'concert-grand-piano', asset_status: 'representative',
    asset_note: 'Mô hình 3D đại diện Đại dương cầm Concert mở nắp (Innerscene CC0)',
    status: 'active', stock: 2, rating: 5.0, review_count: 19, is_featured: 0,
    short_description: 'Đại dương cầm hòa nhạc 88 phím với bảng cộng hưởng gỗ Spruce chọn lọc và khung gang đúc chuẩn concert.',
    description: [
      'Concert Grand Piano Series là tuyệt tác đại dương cầm bán hòa nhạc (Semi-Concert Grand) chiều dài 212 cm (7 feet), được chế tác dành riêng cho kháng phòng biểu diễn, nhạc viện, phòng thu chuyên nghiệp và không gian biệt thự sang trọng. Trái tim của cây đàn là bảng cộng hưởng (Soundboard) làm từ gỗ vân sam nguyên tấm tuyển chọn theo mật độ thớ gỗ đồng đều, uốn vòm (Crown) chính xác để khuếch đại dải trầm sâu thăm thẳm cùng dải cao long lanh giàu bồi âm.',
      'Khung gang đúc chân không công nghệ V-Pro kết hợp hệ dầm gỗ phía dưới vững chãi chịu lực căng dây tổng thể gần 20 tấn, phối hợp cùng thiết kế thang âm kép (Duplex Scaling) giải phóng các hài âm bậc cao tự do ngân vang. Bộ máy cơ (Action) được lắp ráp từ hàng nghìn chi tiết gỗ thích và nỉ lông cừu Đức cao cấp, cho tốc độ lặp phím (Repetition) cực nhạy và khả năng kiểm soát âm sắc tinh vi theo từng chuyển động đầu ngón tay.',
      'Bề mặt phím trắng phủ vật liệu Ivorite mô phỏng ngà voi tự nhiên kết hợp phím đen gỗ Mun thật mang lại độ bám tay hoàn hảo dưới ánh đèn sân khấu. Toàn bộ thân đàn được phủ lớp sơn đen bóng gương (Polished Ebony Polyester) đánh bóng thủ công nhiều lớp, trang bị nắp phím hạ chậm an toàn và hệ 3 bàn đạp đồng đúc (Damper, Sostenuto chuẩn hòa nhạc và Soft/Una Corda).'
    ].join('\n\n'),
    specifications: { 'Phân hạng & Chiều dài': 'Semi-Concert Grand Piano — Dài 212 cm, Rộng 154 cm', 'Bảng cộng hưởng': 'Solid Crowned Spruce (Vân sam nguyên tấm tuyển chọn)', 'Khung chịu lực & Dây': 'Khung gang đúc chân không V-Pro + Duplex Scaling', 'Bàn phím & Búa đàn': '88 phím Ivorite / Gỗ Mun thật, búa nỉ lông cừu Đức', 'Hệ thống Pedal': '3 Pedals đồng (Damper, Sostenuto, Una Corda)', 'Hoàn thiện ngoại thất': 'Polished Ebony (Sơn mài đen bóng gương)' },
  },
  {
    id: 10, category_id: 4, brand_id: 1, name: 'Acoustic Violin Concert 4/4', slug: 'acoustic-violin-4-4',
    sku: 'MLD-VLN44', price: 8900000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/acoustic-violin.jpg',
    model_type: 'violin', asset_id: 'acoustic-violin', asset_status: 'representative',
    asset_note: 'Mô hình 3D đại diện Violin Acoustic 4/4 kèm vĩ kéo (Innerscene CC0)',
    status: 'active', stock: 9, rating: 4.8, review_count: 31, is_featured: 0,
    short_description: 'Violin size 4/4 mặt gỗ Spruce và lưng Maple vân hổ kèm vĩ kéo, cho âm sắc trầm ấm giàu cảm xúc.',
    description: [
      'Acoustic Violin Concert 4/4 được chế tác thủ công theo phom dáng cổ điển vùng Cremona (Ý) dành cho người chơi trưởng thành, sinh viên nhạc viện và nghệ sĩ biểu diễn thính phòng. Mặt đàn được đẽo gọt tỉ mỉ từ gỗ vân sam (Seasoned Solid Spruce) phơi khô tự nhiên nhiều năm cho trọng lượng nhẹ và độ đàn hồi âm học cao; trong khi mặt lưng hai mảnh, hông đàn và đầu xoắn ốc (Scroll) sử dụng gỗ Thích vân hổ (Flamed Maple) nổi vân ba chiều sang trọng.',
      'Toàn bộ thân đàn được phủ lớp vecni cồn pha dầu thủ công màu hổ phách ấm áp, đi kèm đường chỉ viền khảm gỗ thật (Inlaid Purfling) chạy dọc mép thùng giúp bảo vệ mặt gỗ khỏi rạn nứt do co giãn nhiệt ẩm và tối ưu độ rung tự do của mặt đàn. Bộ phụ kiện tiếp xúc gồm mặt phím, trục lên dây (Pegs), tựa cằm và đuôi đàn đều làm từ gỗ Mun (Genuine Ebony) cứng chắc tích hợp sẵn 4 tăng-đơ vi chỉnh mượt mà.',
      'Trước khi xuất xưởng tại MELODY • ATELIER, mỗi cây đàn đều được kỹ thuật viên căn chỉnh ngựa đàn gỗ Maple lâu năm và trụ âm (Soundpost) chuẩn xác để đảm bảo độ cao dây êm tay cùng sự cân bằng đồng đều trên cả 4 dây G-D-A-E. Sản phẩm đi kèm vĩ kéo gỗ Brazilwood căng lông đuôi ngựa Mông Cổ tự nhiên, nhựa thông ít bụi và hộp cứng lót nhung chống sốc kèm ẩm kế.'
    ].join('\n\n'),
    specifications: { 'Kích cỡ & Kiểu dáng': '4/4 Full Size — Dáng Stradivarius Cremona cổ điển', 'Mặt đàn / Lưng & Hông': 'Solid Seasoned Spruce / Flamed Maple vân hổ', 'Mặt phím & Trục khóa': '100% Gỗ Mun tự nhiên (Genuine Ebony) + 4 Fine Tuners', 'Hoàn thiện & Viền đàn': 'Vecni thủ công màu Amber + Viền khảm Inlaid Purfling', 'Bộ phụ kiện đi kèm': 'Vĩ kéo Brazilwood lông ngựa thật, Nhựa thông, Hộp cứng' },
  },
  {
    id: 11, category_id: 6, brand_id: 1, name: 'Studio Monitor 2-Way Pair', slug: 'studio-monitor-pair',
    sku: 'STD-MON2W', price: 9400000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/studio-monitor.jpg',
    model_type: 'studio_monitor', asset_id: 'studio-monitor', asset_status: 'representative',
    asset_note: 'Mô hình 3D đại diện Loa kiểm âm phòng thu 2 đường tiếng (Innerscene CC0)',
    status: 'active', stock: 12, rating: 4.9, review_count: 47, is_featured: 0,
    short_description: 'Cặp loa kiểm âm phòng thu 2 đường tiếng đáp tuyến phẳng chính xác cho mixing & mastering.',
    description: [
      'Studio Monitor 2-Way Pair là cặp loa kiểm âm trường gần (Nearfield Active Reference Monitors) được thiết kế theo triết lý tái tạo âm thanh trung thực tuyệt đối, không nịnh tai hay tô màu dải tần. Với đáp tuyến tần số phẳng ấn tượng từ 43 Hz đến 30 kHz, cặp loa giúp kỹ sư âm thanh, music producer và nghệ sĩ thu âm nhận diện rõ ràng từng chi tiết sai lệch về pha, cộng hưởng tần số thừa hay độ sâu không gian Reverb khi mixing và mastering.',
      'Mỗi thùng loa sở hữu cấu trúc khuếch đại kép độc lập (Bi-Amplified) nuôi riêng củ loa trầm màng tổng hợp hành trình dài 6.5 inch và củ loa Tweeter vòm lụa 1 inch đặt trong họng dẫn sóng (Waveguide) định hướng chính xác điểm ngọt (Sweet Spot). Thùng loa đóng từ gỗ MDF mật độ cao hoàn thiện màu Satin Walnut kết hợp kỹ thuật ghép mộng 3 chiều triệt tiêu rung chấn cơ học và cổng thoát hơi giảm nhiễu loạn luồng khí ở dải sub-bass.',
      'Mặt sau trang bị hệ công tắc hiệu chỉnh âm học phòng chuyên sâu gồm Room Control (cắt -2 dB / -4 dB dưới 500 Hz khi đặt loa gần tường) và High Trim (+2 dB / 0 / -2 dB trên 2 kHz), đi kèm ngõ vào cân bằng chống nhiễu XLR và TRS 6.35mm tương thích hoàn hảo với mọi Audio Interface và bàn trộn chuyên nghiệp.'
    ].join('\n\n'),
    specifications: { 'Cấu trúc loa': 'Cặp loa kiểm âm chủ động 2 đường tiếng (Bi-Amped Pair)', 'Củ loa & Công suất': 'Woofer 6.5" (60W) + Dome Tweeter 1" (35W) mỗi bên', 'Đáp tuyến tần số': '43 Hz – 30 kHz (-10 dB) phẳng chuẩn tham chiếu', 'Hiệu chỉnh phòng thu': 'Room Control (0/-2/-4 dB) & High Trim (+2/0/-2 dB)', 'Ngõ vào & Thùng loa': 'XLR / 1/4" TRS Balanced — MDF chống cộng hưởng' },
  },
  {
    id: 12, category_id: 6, brand_id: 4, name: 'Pro Mixing Console 8-Ch', slug: 'pro-mixing-console-8ch',
    sku: 'AUD-MIX08', price: 12500000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/audio-mixer.jpg',
    model_type: 'mixer', asset_id: 'audio-mixer-console', asset_status: 'representative',
    asset_note: 'Mô hình 3D đại diện Bàn trộn âm thanh 8 kênh chuyên nghiệp (Innerscene CC0)',
    status: 'active', stock: 7, rating: 4.8, review_count: 28, is_featured: 0,
    short_description: 'Bàn mixer 8 kênh với fader hành trình mượt, tiền khuếch đại mic nhiễu thấp và EQ 3 băng tần.',
    description: [
      'Pro Mixing Console 8-Ch là bàn trộn âm thanh analog kết hợp giao diện thu âm kỹ thuật số đa năng, đáp ứng trọn vẹn nhu cầu biểu diễn ban nhạc acoustic live, phòng tập rehearsal, hội trường nhỏ và sản xuất podcast/livestream chất lượng cao. Bàn mixer trang bị tầng tiền khuếch đại micro rời rạc Class-A độ nhiễu cực thấp (Ultra-Low Noise Discrete Mic Preamps) với biên độ khuếch đại rộng 60 dB và nguồn Phantom +48V cho micro thu âm điện dung.',
      'Các kênh đầu vào tích hợp nút nén động học thông minh One-Knob Compressor giúp kiểm soát giọng hát và tiếng guitar bass đầm chắc chỉ bằng một thao tác xoay, đi kèm mạch lọc cắt trầm HPF 80 Hz và bộ EQ 3 băng tần giàu nhạc tính trên từng kênh. Hệ thống cần gạt Fader hành trình 60 mm bọc chắn bụi êm mượt phối hợp cùng bộ xử lý hiệu ứng số 24-bit tích hợp sẵn 24 chương trình Reverb, Plate, Chorus và Tap Delay chuyên nghiệp.',
      'Không chỉ mạnh mẽ ở miền analog với cặp ngõ ra tổng XLR cân bằng và đường Aux/FX Send cho loa kiểm tra sân khấu, thiết bị còn tích hợp chip giải mã USB Audio 24-bit / 192 kHz hai chiều, cho phép thu âm trực tiếp bản phối sạch trong vào phần mềm Cubase, Logic Pro hay OBS mà không cần thiết bị chuyển đổi trung gian.'
    ].join('\n\n'),
    specifications: { 'Số kênh đầu vào': '8 Channels (4 Mono Mic/Line Combo + 2 Stereo Line)', 'Tiền khuếch đại & Nén': 'Class-A Discrete Mic Preamps (+48V) + 1-Knob Comp', 'Xử lý EQ & Hiệu ứng': 'EQ 3 băng tần + HPF 80Hz, Bộ DSP 24 chương trình FX', 'Giao diện kỹ thuật số': 'USB Audio Interface 2-In / 2-Out (24-bit / 192 kHz)', 'Ngõ ra & Khung vỏ': 'Stereo XLR & TRS Out, Aux Send — Khung thép sơn tĩnh điện' },
  },
  {
    id: 13, category_id: 3, brand_id: 4, name: 'Roland TD-02KV V-Drums Kit', slug: 'roland-td-02kv-v-drums',
    sku: 'RLD-TD02KV', price: 14900000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/roland-td02kv.jpg',
    model_type: 'edrums', asset_id: null, asset_status: 'missing',
    asset_note: 'Chưa có mô hình 3D mở phép cho Roland TD-02KV / TD-17; không dùng khối thô thay thế.',
    status: 'active', stock: 4, rating: 4.9, review_count: 22, is_featured: 0,
    short_description: 'Bộ trống điện tử gọn nhẹ với mặt snare lưới PDX-8 và hộp tiếng TD-02 chuyên luyện tập yên tĩnh.',
    description: [
      'Roland TD-02KV là phiên bản cao cấp nhất trong dòng V-Drums nhập môn thế hệ mới của Roland, được thiết kế đặc biệt cho người chơi trống cần cảm giác phản hồi dùi chân thực trong không gian căn hộ chung cư hoặc phòng thu tại gia cần sự yên tĩnh tuyệt đối. Nâng cấp đắt giá nhất của bản KV là mặt trống Snare lưới dệt hai lớp Roland PDX-8 đường kính 8 inch hỗ trợ cảm biến kép độc lập cho mặt trống (Head) và vành trống (Rim), cho phép thực hiện kỹ thuật gõ vành Cross-Stick và Rimshot tự nhiên như trống cơ.',
      'Hệ thống gồm 3 mặt Tom nhạy lực, 3 lá Cymbal (Hi-Hat, Crash, Ride) có khả năng lắc tự nhiên và hỗ trợ bóp tắt tiếng (Cymbal Choke), đi kèm cặp bàn đạp Kick và Hi-Hat cơ chế giảm chấn không búa đập độc quyền của Roland giúp triệt tiêu tối đa tiếng ồn truyền qua sàn nhà xuống tầng dưới. Khung giá đỡ 4 chân vững chắc có thể điều chỉnh độ cao linh hoạt cho cả trẻ em lẫn người lớn.',
      'Hộp tiếng trung tâm TD-02 tích hợp 16 bộ tiếng trống biểu cảm từ acoustic jazz, rock, pop đến electronic hiện đại cùng 5 chế độ huấn luyện nhịp phách thông minh (Onboard Coach: Time Check, Quiet Count, Auto Up/Down). Đàn hỗ trợ ngõ Mix In 3.5mm phát nhạc nền, khe cắm mở rộng Bluetooth Boss BT-Dual và cổng USB Audio/MIDI kết nối trực tiếp các phần mềm học trống Melodics hoặc thu MIDI vào DAW.'
    ].join('\n\n'),
    specifications: { 'Cấu hình mặt trống': 'Snare lưới PDX-8 (Dual-Zone), 3x Tom, Hi-Hat, Crash & Ride (Choke)', 'Cơ chế bàn đạp êm': 'Beaterless Low-Noise Kick Pedal & Hi-Hat Control Pedal', 'Hộp tiếng & Huấn luyện': 'Module TD-02 — 16 Preset Kits + 5 Chế độ Coach tích hợp', 'Kết nối & Mở rộng': 'USB Audio/MIDI, Mix In 3.5mm, Khe gắn Bluetooth BT-Dual', 'Khung giá đỡ': '4-Post Wide Stand gọn nhẹ điều chỉnh độ cao linh hoạt' },
  },
  {
    id: 14, category_id: 5, brand_id: 9, name: "D'Addario EJ16 Phosphor Bronze Strings", slug: 'daddario-ej16-phosphor-bronze',
    sku: 'ACC-STR-EJ16', price: 240000, original_price: 280000, discount_percent: 14,
    image_url: '/images/instruments/acc-daddario-ej16.jpg',
    model_type: 'acoustic', asset_id: null, asset_status: 'missing', asset_note: '',
    status: 'active', stock: 85, rating: 4.9, review_count: 312, is_featured: 0,
    short_description: 'Bộ dây guitar acoustic lõi thép lục giác quấn đồng Phosphor Bronze cỡ Light (.012–.053) sản xuất tại Mỹ.',
    description: "D'Addario EJ16 là bộ dây acoustic bán chạy nhất thế giới với chất âm ấm áp, cân bằng và độ ngân bền bỉ cho cả đệm hát lẫn fingerstyle.",
    specifications: { 'Chất liệu': 'Phosphor Bronze', 'Cỡ dây': 'Light (.012 - .053)', 'Lõi dây': 'High-Carbon Hex Steel', 'Xuất xứ': 'Made in USA' },
  },
  {
    id: 15, category_id: 5, brand_id: 10, name: 'Kyser Quick-Change Acoustic Capo', slug: 'kyser-quick-change-capo',
    sku: 'ACC-CAPO-KYS', price: 590000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/acc-kyser-capo.jpg',
    model_type: 'acoustic', asset_id: null, asset_status: 'missing', asset_note: '',
    status: 'active', stock: 42, rating: 4.9, review_count: 148, is_featured: 0,
    short_description: 'Capo kẹp lò xo hợp kim nhôm cao cấp thao tác một tay nhanh gọn, giữ dây ổn định không rè phím.',
    description: 'Kyser Quick-Change Capo chế tác thủ công tại Texas (USA) với lực kẹp chuẩn xác và đệm cao su bảo vệ cần đàn tối ưu.',
    specifications: { 'Chất liệu': 'Hợp kim nhôm máy bay', 'Tương thích': 'Guitar Acoustic & Electric 6 dây', 'Màu sắc': 'Satin Black', 'Xuất xứ': 'Made in USA' },
  },
  {
    id: 16, category_id: 5, brand_id: 11, name: 'Korg Pitchclip 2 Clip-On Tuner', slug: 'korg-pitchclip-2-tuner',
    sku: 'ACC-TUN-KORG', price: 450000, original_price: 520000, discount_percent: 13,
    image_url: '/images/instruments/acc-clip-tuner.jpg',
    model_type: 'acoustic', asset_id: null, asset_status: 'missing', asset_note: '',
    status: 'active', stock: 54, rating: 4.8, review_count: 97, is_featured: 0,
    short_description: 'Máy lên dây kẹp đầu cần siêu gọn với màn hình LED độ sáng cao, bắt rung chuẩn xác ngay cả trong môi trường ồn.',
    description: 'Korg Pitchclip 2 hỗ trợ lên dây Chromatic toàn dải cho Guitar, Bass, Ukulele và Violin với kẹp bọc cao su bám chắc, xoay linh hoạt 120 độ.',
    specifications: { 'Chế độ': 'Chromatic (A0 - C8)', 'Độ chính xác': '±1 cent', 'Màn hình': 'LED độ tương phản cao', 'Thời lượng pin': '24 giờ (CR2032)' },
  },
  {
    id: 17, category_id: 5, brand_id: 2, name: 'Fender Deluxe Tweed Cable 3m', slug: 'fender-deluxe-tweed-cable-3m',
    sku: 'ACC-CBL-FND3', price: 550000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/acc-fender-cable.jpg',
    model_type: 'electric', asset_id: null, asset_status: 'missing', asset_note: '',
    status: 'active', stock: 36, rating: 4.9, review_count: 84, is_featured: 0,
    short_description: 'Dây tín hiệu guitar bọc vải Tweed cổ điển dài 3m, đầu jack 6.35mm mạ vàng 24K chống nhiễu tối đa.',
    description: 'Fender Deluxe Series sử dụng lõi đồng 20 AWG không oxy cùng lớp chống nhiễu bện 95% giúp truyền tải trọn vẹn độ trong trẻo của nhạc cụ.',
    specifications: { 'Chiều dài': '3m (10 ft)', 'Đầu kết nối': '2x 6.35mm TS mạ vàng 24K', 'Vỏ bọc': 'Vải dệt Vintage Tweed 8mm', 'Chống nhiễu': '95% OFC Braided Shield' },
  },
  {
    id: 18, category_id: 5, brand_id: 12, name: 'Hercules GS414B Plus Guitar Stand', slug: 'hercules-gs414b-plus-stand',
    sku: 'ACC-STD-HRC', price: 1150000, original_price: 1290000, discount_percent: 11,
    image_url: '/images/instruments/acc-hercules-stand.jpg',
    model_type: 'acoustic', asset_id: null, asset_status: 'missing', asset_note: '',
    status: 'active', stock: 19, rating: 5.0, review_count: 116, is_featured: 0,
    short_description: 'Chân đế treo đàn cao cấp với ngàm khóa trọng lực Auto Grip (AGS) tự động ôm chặt cần đàn an toàn tuyệt đối.',
    description: 'Hercules GS414B Plus trang bị đệm bọt SFF bảo vệ lớp sơn đàn, khóa nâng hạ độ cao một chạm và phụ kiện N.I.N.A tương thích nhiều kích cỡ cần.',
    specifications: { 'Cơ chế khóa': 'Auto Grip System (AGS)', 'Chiều cao': '950 - 1150 mm', 'Tải trọng tối đa': '15 kg', 'Tương thích': 'Guitar, Bass, Ukulele, Violin' },
  },
  {
    id: 19, category_id: 5, brand_id: 4, name: 'Roland DP-10 Damper Sustain Pedal', slug: 'roland-dp-10-sustain-pedal',
    sku: 'ACC-PDL-RLD', price: 1290000, original_price: null, discount_percent: null,
    image_url: '/images/instruments/acc-roland-dp10.jpg',
    model_type: 'digital_piano', asset_id: null, asset_status: 'missing', asset_note: '',
    status: 'active', stock: 24, rating: 4.9, review_count: 73, is_featured: 0,
    short_description: 'Pedal vang piano chuyên nghiệp hỗ trợ nửa pedal (Half-Damper) kèm tấm đế cao su chống trượt sàn gỗ.',
    description: 'Roland DP-10 mang lại cảm giác đạp chân thực như pedal đại dương cầm, dây cáp dài 2.2m tiện lợi cho sân khấu và tương thích hầu hết piano điện.',
    specifications: { 'Chế độ': 'Continuous (Half-Damper) / Switch', 'Đế chống trượt': 'Tấm cao su gập mở tích hợp', 'Chiều dài cáp': '2.2m (Jack 6.35mm)', 'Tương thích': 'Roland FP Series & Piano điện' },
  },
];

async function seedDatabase({ reset = false } = {}) {
  await db.initSchema();

  if (reset) {
    const tables = [
      'contact_inquiries',
      'cart_items',
      'favorites',
      'reports',
      'feedbacks',
      'order_items',
      'orders',
      'addresses',
      'vouchers',
      'inventory',
      'products',
      'brands',
      'categories',
      'users',
    ];
    for (const tbl of tables) {
      await db.execute(`DELETE FROM ${tbl}`);
    }
    if (db.client === 'sqlite') {
      await db.execute("DELETE FROM sqlite_sequence");
    }
  }

  const existing = await db.queryOne('SELECT COUNT(*) AS cnt FROM users');
  if (!reset && existing && Number(existing.cnt) > 0) {
    // If users were seeded directly via SQL Server script (melody_schema_and_seed.sql),
    // upgrade placeholder password hashes to real scrypt hashes so web login works immediately.
    if (db.client === 'mssql') {
      const placeholderAdmin = await db.queryOne(
        "SELECT id FROM users WHERE password_hash = 'scrypt$admin123_seeded_hash'"
      );
      if (placeholderAdmin) {
        await db.execute(
          "UPDATE users SET password_hash = ? WHERE password_hash = 'scrypt$admin123_seeded_hash'",
          [hashPassword('admin123')]
        );
      }
      const placeholderCust = await db.queryOne(
        "SELECT id FROM users WHERE password_hash = 'scrypt$123456_seeded_hash'"
      );
      if (placeholderCust) {
        await db.execute(
          "UPDATE users SET password_hash = ? WHERE password_hash = 'scrypt$123456_seeded_hash'",
          [hashPassword('123456')]
        );
      }
    }
    return { seeded: false, message: 'Database already populated' };
  }

  const adminHash = hashPassword('admin123');
  const customerHash = hashPassword('123456');

  const withIdentityInsert = async (tx, tableName, fn) => {
    if (db.client === 'mssql' && tx.raw) {
      await tx.raw(`SET IDENTITY_INSERT dbo.[${tableName}] ON;`);
      try {
        await fn();
      } finally {
        await tx.raw(`SET IDENTITY_INSERT dbo.[${tableName}] OFF;`);
      }
    } else {
      await fn();
    }
  };

  await db.transaction(async (tx) => {
    // 1. Seed Users
    const users = [
      [1, 'Quản Trị Viên (Admin)', 'admin@gmail.com', adminHash, '0901234567', 'admin', 'active', '2026-07-01 08:00:00'],
      [2, 'Melody Atelier Master', 'admin@melodymusic.vn', adminHash, '0901234568', 'admin', 'active', '2026-07-01 08:00:00'],
      [3, 'Nguyễn Văn An', 'nguyenvan.an@email.com', customerHash, '0901234567', 'customer', 'active', '2026-08-15 09:30:00'],
      [4, 'Trần Minh Khoa', 'khoa.tran@email.com', customerHash, '0912345678', 'customer', 'active', '2026-09-01 10:15:00'],
      [5, 'Lê Thị Hương', 'huong.le@email.com', customerHash, '0923456789', 'customer', 'active', '2026-07-20 14:20:00'],
      [6, 'Phạm Quốc Bảo', 'bao.pham@email.com', customerHash, '0934567890', 'customer', 'active', '2026-10-05 16:45:00'],
    ];
    await withIdentityInsert(tx, 'users', async () => {
      for (const u of users) {
        await tx.execute(
          `INSERT INTO users (id, name, email, password_hash, phone, role, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          u
        );
      }
    });

    // 2. Seed Categories
    await withIdentityInsert(tx, 'categories', async () => {
      for (const cat of SEED_CATEGORIES) {
        await tx.execute(
          `INSERT INTO categories (id, name, slug, icon, description, preview_image, preview_caption)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [cat.id, cat.name, cat.slug, cat.icon, cat.description, cat.preview_image, cat.preview_caption]
        );
      }
    });

    // 3. Seed Brands
    await withIdentityInsert(tx, 'brands', async () => {
      for (const b of SEED_BRANDS) {
        await tx.execute(
          `INSERT INTO brands (id, name, description, logo_url)
           VALUES (?, ?, ?, ?)`,
          [b.id, b.name, b.description, b.logo_url]
        );
      }
    });

    // 4. Seed Products
    await withIdentityInsert(tx, 'products', async () => {
      for (const p of SEED_PRODUCTS) {
        await tx.execute(
          `INSERT INTO products (
            id, category_id, brand_id, name, sku, slug,
            short_description, description, specifications,
            price, original_price, discount_percent, image_url,
            model_type, asset_id, asset_status, asset_note,
            rating, review_count, is_featured, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            p.id, p.category_id, p.brand_id, p.name, p.sku, p.slug,
            p.short_description, p.description, JSON.stringify(p.specifications),
            p.price, p.original_price, p.discount_percent, p.image_url,
            p.model_type, p.asset_id, p.asset_status, p.asset_note,
            p.rating, p.review_count, p.is_featured, p.status,
          ]
        );
      }
    });

    // 5. Seed Inventory
    for (const p of SEED_PRODUCTS) {
      await tx.execute(
        `INSERT INTO inventory (product_id, quantity) VALUES (?, ?)`,
        [p.id, p.stock]
      );
    }

    // 6. Seed Vouchers
    const vouchers = [
      [1, 'MELODY10', 'percentage', 10, 5000000, 100, 45, '2026-12-31 23:59:59', 'active'],
      [2, 'WELCOME500K', 'fixed', 500000, 3000000, 50, 23, '2026-12-15 23:59:59', 'active'],
      [3, 'GUITAR20', 'percentage', 20, 10000000, 30, 30, '2026-11-30 23:59:59', 'inactive'],
    ];
    await withIdentityInsert(tx, 'vouchers', async () => {
      for (const v of vouchers) {
        await tx.execute(
          `INSERT INTO vouchers (id, code, discount_type, discount_value, min_order_value, usage_limit, used_count, expires_at, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          v
        );
      }
    });

    // 7. Seed Addresses
    const addresses = [
      [1, 3, 'Nguyễn Văn An', '0901234567', '123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 1],
      [2, 3, 'Nguyễn Văn An', '0907654321', '456 Lê Lợi, Phường 6, Quận 3, TP. Hồ Chí Minh', 0],
      [3, 4, 'Trần Minh Khoa', '0912345678', '88 Hai Bà Trưng, Quận 1, TP. Hồ Chí Minh', 1],
      [4, 5, 'Lê Thị Hương', '0923456789', '25 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh', 1],
      [5, 6, 'Phạm Quốc Bảo', '0934567890', '19 Trần Hưng Đạo, Quận Hoàn Kiếm, Hà Nội', 1],
    ];
    await withIdentityInsert(tx, 'addresses', async () => {
      for (const a of addresses) {
        await tx.execute(
          `INSERT INTO addresses (id, user_id, recipient_name, phone, address, is_default)
           VALUES (?, ?, ?, ?, ?, ?)`,
          a
        );
      }
    });

    // 8. Seed Orders + 9. Seed Order Items
    const orders = [
      [1001, 3, 2, 15570000, 500000, 0, 15070000, 'completed', 'cod', 'paid', '123 Nguyễn Huệ, Q.1, TP.HCM', 'Nguyễn Văn An', '0901234567', 'Giao giờ hành chính', '2026-11-21 10:15:00'],
      [1002, 3, null, 18500000, 0, 0, 18500000, 'shipping', 'bank_qr', 'paid', '123 Nguyễn Huệ, Q.1, TP.HCM', 'Nguyễn Văn An', '0901234567', '', '2026-11-23 14:40:00'],
      [1003, 3, null, 16900000, 0, 50000, 16950000, 'pending', 'cod', 'unpaid', '456 Lê Lợi, Q.3, TP.HCM', 'Nguyễn Văn An', '0901234567', 'Gọi trước khi giao', '2026-11-26 09:20:00'],
      [1004, 4, 1, 58900000, 5890000, 0, 53010000, 'completed', 'bank_qr', 'paid', '88 Hai Bà Trưng, Q.1, TP.HCM', 'Trần Minh Khoa', '0912345678', 'Căn chỉnh action chuẩn trước khi giao', '2026-11-24 16:05:00'],
      [1005, 5, null, 24500000, 0, 0, 24500000, 'completed', 'bank_qr', 'paid', '25 Lý Tự Trọng, Q.1, TP.HCM', 'Lê Thị Hương', '0923456789', '', '2026-11-25 11:30:00'],
      [1006, 6, null, 22500000, 0, 0, 22500000, 'pending', 'cod', 'unpaid', '19 Trần Hưng Đạo, Hoàn Kiếm, Hà Nội', 'Phạm Quốc Bảo', '0934567890', 'Đóng kiện gỗ chống sốc', '2026-11-27 08:45:00'],
    ];
    await withIdentityInsert(tx, 'orders', async () => {
      for (const o of orders) {
        await tx.execute(
          `INSERT INTO orders (
            id, user_id, voucher_id, total_amount, discount_amount, shipping_fee, final_amount,
            status, payment_method, payment_status, shipping_address, recipient_name, recipient_phone, note, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          o
        );
      }
    });

    const orderItems = [
      [1001, 1, 1, 3590000],
      [1001, 4, 2, 5990000],
      [1002, 2, 1, 18500000],
      [1003, 3, 1, 16900000],
      [1004, 6, 1, 58900000],
      [1005, 7, 1, 24500000],
      [1006, 5, 1, 22500000],
    ];
    for (const oi of orderItems) {
      await tx.execute(
        `INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)`,
        oi
      );
    }

    // 10. Seed Feedbacks / Reviews
    const feedbacks = [
      [1004, 6, 4, 5, 'Âm thanh cực kỳ vang và ấm, xem 3D trước khi đặt rất ưng ý!', '2026-11-24 19:00:00'],
      [1005, 7, 5, 5, 'Đàn đẹp hoàn thiện tinh xảo, giao hàng đóng gói chống sốc rất kỹ.', '2026-11-25 18:10:00'],
      [1001, 1, 3, 5, 'Chất lượng chính hãng vượt mong đợi, nhân viên tư vấn tận tâm.', '2026-11-22 12:00:00'],
      [1002, 2, 3, 5, 'Pickup Alnico 5 cực kỳ sáng và trong, cầm rất vừa tay.', '2026-11-24 10:30:00'],
      [1003, 3, 6, 5, 'Phím PHA-4 bấm nặng tay y như piano cơ, rất đáng tiền.', '2026-11-26 15:00:00'],
    ];
    for (const f of feedbacks) {
      await tx.execute(
        `INSERT INTO feedbacks (order_id, product_id, user_id, rating, comment, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        f
      );
    }

    // 10b. Seed Order Reports
    const reports = [
      [1002, 3, 'Hỗ trợ vận chuyển', 'Nhờ showroom cập nhật mã vận đơn giao hàng cho đơn #1002.', 'resolved', '2026-11-24 09:00:00'],
    ];
    for (const r of reports) {
      await tx.execute(
        `INSERT INTO reports (order_id, user_id, issue_type, description, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        r
      );
    }

    // 11. Seed Favorites for Nguyễn Văn An (user_id = 3)
    const favs = [
      [3, 6],
      [3, 2],
      [3, 7],
      [3, 3],
    ];
    for (const fav of favs) {
      await tx.execute(
        `INSERT INTO favorites (user_id, product_id) VALUES (?, ?)`,
        fav
      );
    }

    // 12. Seed Default Cart Items for Nguyễn Văn An (user_id = 3)
    await tx.execute(
      `INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)`,
      [3, 1, 1]
    );
    await tx.execute(
      `INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)`,
      [3, 4, 1]
    );

    // 13. Seed Sample Showroom Inquiries & Appointments
    const inquiries = [
      ['Nguyễn Minh Hoàng', 'hoang.nguyen@email.com', '0909123456', 'Đặt lịch thử đàn: Gibson Les Paul Standard 50s (GBS-LP50S)', '[Lịch thử đàn: 2026-12-02 · 14:00 - 17:30] Tôi muốn thử trực tiếp mẫu Gibson Les Paul Standard 50s cùng ampli đèn tại phòng cách âm Quận 1.', 'new', '2026-11-26 11:20:00'],
      ['Phạm Thảo Vy', 'vy.pham@email.com', '0918456789', 'Tư vấn chọn nhạc cụ', 'Mình mới bắt đầu học Piano cổ điển, nhờ showroom tư vấn giúp giữa Roland FP-30X và Yamaha PSR-E373 kèm pedal DP-10.', 'replied', '2026-11-25 16:40:00'],
    ];
    for (const inq of inquiries) {
      await tx.execute(
        `INSERT INTO contact_inquiries (name, email, phone, subject, message, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        inq
      );
    }
  });

  return { seeded: true, message: 'Seeded Melody Atelier database successfully' };
}

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  seedDatabase({ reset })
    .then((res) => {
      const targetInfo = db.client === 'mssql' ? `${db.server} / ${db.databaseName}` : db.sqlitePath;
      console.log(`✅ ${res.message} (${db.client}: ${targetInfo})`);
      return db.closeDatabase();
    })
    .catch((err) => {
      console.error('❌ Database seed error:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase, SEED_CATEGORIES, SEED_BRANDS, SEED_PRODUCTS };
