-- ============================================================================
-- DỰ ÁN: MELODY MUSIC / MELODY • ATELIER
-- HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ PHÂN PHỐI NHẠC CỤ & SHOWROOM 3D
-- TẬP TIN LƯỢC ĐỒ MICROSOFT SQL SERVER (T-SQL) & DỮ LIỆU KHỞI TẠO ĐẦY ĐỦ 14 BẢNG
-- Tương thích 100%: SQL Server 2016 / 2019 / 2022, SSMS & Visual Studio SQL Editor
-- ============================================================================

IF DB_ID(N'melody_music') IS NULL
BEGIN
    CREATE DATABASE [melody_music];
END;
GO

USE [melody_music];
GO

-- ============================================================================
-- BƯỚC 1: XÓA BẢNG CŨ THEO THỨ TỰ CON -> CHA (ĐẢM BẢO CHẠY LẠI F5 KHÔNG LỖI FK)
-- ============================================================================
IF OBJECT_ID(N'dbo.contact_inquiries', N'U') IS NOT NULL DROP TABLE dbo.[contact_inquiries];
IF OBJECT_ID(N'dbo.cart_items', N'U')        IS NOT NULL DROP TABLE dbo.[cart_items];
IF OBJECT_ID(N'dbo.favorites', N'U')         IS NOT NULL DROP TABLE dbo.[favorites];
IF OBJECT_ID(N'dbo.reports', N'U')           IS NOT NULL DROP TABLE dbo.[reports];
IF OBJECT_ID(N'dbo.feedbacks', N'U')         IS NOT NULL DROP TABLE dbo.[feedbacks];
IF OBJECT_ID(N'dbo.order_items', N'U')       IS NOT NULL DROP TABLE dbo.[order_items];
IF OBJECT_ID(N'dbo.orders', N'U')            IS NOT NULL DROP TABLE dbo.[orders];
IF OBJECT_ID(N'dbo.addresses', N'U')         IS NOT NULL DROP TABLE dbo.[addresses];
IF OBJECT_ID(N'dbo.vouchers', N'U')          IS NOT NULL DROP TABLE dbo.[vouchers];
IF OBJECT_ID(N'dbo.inventory', N'U')         IS NOT NULL DROP TABLE dbo.[inventory];
IF OBJECT_ID(N'dbo.products', N'U')          IS NOT NULL DROP TABLE dbo.[products];
IF OBJECT_ID(N'dbo.brands', N'U')            IS NOT NULL DROP TABLE dbo.[brands];
IF OBJECT_ID(N'dbo.categories', N'U')        IS NOT NULL DROP TABLE dbo.[categories];
IF OBJECT_ID(N'dbo.users', N'U')             IS NOT NULL DROP TABLE dbo.[users];
GO

-- ============================================================================
-- BƯỚC 2: KHỞI TẠO 14 BẢNG THỰC THỂ & RÀNG BUỘC TOÀN VẸN (PK, FK, UQ, CK, DF)
-- ============================================================================

-- 1. USERS
CREATE TABLE dbo.[users] (
    [id]            INT            IDENTITY(1,1) NOT NULL,
    [name]          NVARCHAR(100)  NOT NULL,
    [email]         NVARCHAR(100)  NOT NULL,
    [password_hash] NVARCHAR(255)  NOT NULL,
    [phone]         NVARCHAR(20)   NULL CONSTRAINT [DF_users_phone] DEFAULT (N''),
    [role]          NVARCHAR(20)   NOT NULL CONSTRAINT [DF_users_role] DEFAULT (N'customer'),
    [status]        NVARCHAR(20)   NOT NULL CONSTRAINT [DF_users_status] DEFAULT (N'active'),
    [created_at]    DATETIME2(0)   NOT NULL CONSTRAINT [DF_users_created_at] DEFAULT (SYSDATETIME()),
    [updated_at]    DATETIME2(0)   NOT NULL CONSTRAINT [DF_users_updated_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_users]        PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UQ_users_email]  UNIQUE ([email]),
    CONSTRAINT [CK_users_role]   CHECK ([role] IN (N'customer', N'staff', N'admin')),
    CONSTRAINT [CK_users_status] CHECK ([status] IN (N'active', N'locked'))
);
GO

-- 2. CATEGORIES
CREATE TABLE dbo.[categories] (
    [id]              INT            IDENTITY(1,1) NOT NULL,
    [name]            NVARCHAR(100)  NOT NULL,
    [slug]            NVARCHAR(100)  NOT NULL,
    [icon]            NVARCHAR(80)   NULL CONSTRAINT [DF_categories_icon] DEFAULT (N'fas fa-music'),
    [description]     NVARCHAR(MAX)  NULL,
    [preview_image]   NVARCHAR(255)  NULL CONSTRAINT [DF_categories_preview_image] DEFAULT (N'/images/instruments/gibson-lp50s.jpg'),
    [preview_caption] NVARCHAR(150)  NULL CONSTRAINT [DF_categories_preview_caption] DEFAULT (N''),
    [created_at]      DATETIME2(0)   NOT NULL CONSTRAINT [DF_categories_created_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_categories]      PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UQ_categories_slug] UNIQUE ([slug])
);
GO

-- 3. BRANDS
CREATE TABLE dbo.[brands] (
    [id]          INT            IDENTITY(1,1) NOT NULL,
    [name]        NVARCHAR(100)  NOT NULL,
    [description] NVARCHAR(MAX)  NULL,
    [logo_url]    NVARCHAR(255)  NULL CONSTRAINT [DF_brands_logo_url] DEFAULT (N'/images/brands/yamaha.svg'),
    [created_at]  DATETIME2(0)   NOT NULL CONSTRAINT [DF_brands_created_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_brands]      PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UQ_brands_name] UNIQUE ([name])
);
GO

-- 4. PRODUCTS
CREATE TABLE dbo.[products] (
    [id]                INT            IDENTITY(1,1) NOT NULL,
    [category_id]       INT            NULL,
    [brand_id]          INT            NULL,
    [name]              NVARCHAR(150)  NOT NULL,
    [sku]               NVARCHAR(50)   NOT NULL,
    [slug]              NVARCHAR(160)  NOT NULL,
    [short_description] NVARCHAR(MAX)  NULL,
    [description]       NVARCHAR(MAX)  NULL,
    [specifications]    NVARCHAR(MAX)  NULL,
    [price]             DECIMAL(12, 2) NOT NULL CONSTRAINT [DF_products_price] DEFAULT (0),
    [original_price]    DECIMAL(12, 2) NULL,
    [discount_percent]  INT            NULL,
    [image_url]         NVARCHAR(255)  NULL,
    [model_type]        NVARCHAR(50)   NULL CONSTRAINT [DF_products_model_type] DEFAULT (N'acoustic'),
    [asset_id]          NVARCHAR(100)  NULL,
    [asset_status]      NVARCHAR(40)   NULL CONSTRAINT [DF_products_asset_status] DEFAULT (N'missing'),
    [asset_note]        NVARCHAR(MAX)  NULL,
    [rating]            DECIMAL(3, 2)  NOT NULL CONSTRAINT [DF_products_rating] DEFAULT (5.00),
    [review_count]      INT            NOT NULL CONSTRAINT [DF_products_review_count] DEFAULT (0),
    [is_featured]       BIT            NOT NULL CONSTRAINT [DF_products_is_featured] DEFAULT (0),
    [status]            NVARCHAR(20)   NOT NULL CONSTRAINT [DF_products_status] DEFAULT (N'active'),
    [created_at]        DATETIME2(0)   NOT NULL CONSTRAINT [DF_products_created_at] DEFAULT (SYSDATETIME()),
    [updated_at]        DATETIME2(0)   NOT NULL CONSTRAINT [DF_products_updated_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_products]            PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UQ_products_sku]        UNIQUE ([sku]),
    CONSTRAINT [UQ_products_slug]       UNIQUE ([slug]),
    CONSTRAINT [CK_products_status]     CHECK ([status] IN (N'active', N'inactive', N'out_of_stock')),
    CONSTRAINT [FK_products_categories] FOREIGN KEY ([category_id]) REFERENCES dbo.[categories]([id]) ON DELETE SET NULL,
    CONSTRAINT [FK_products_brands]     FOREIGN KEY ([brand_id]) REFERENCES dbo.[brands]([id]) ON DELETE SET NULL
);
GO

-- 5. INVENTORY
CREATE TABLE dbo.[inventory] (
    [id]         INT          IDENTITY(1,1) NOT NULL,
    [product_id] INT          NOT NULL,
    [quantity]   INT          NOT NULL CONSTRAINT [DF_inventory_quantity] DEFAULT (0),
    [updated_at] DATETIME2(0) NOT NULL CONSTRAINT [DF_inventory_updated_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_inventory]          PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UQ_inventory_product]  UNIQUE ([product_id]),
    CONSTRAINT [CK_inventory_quantity] CHECK ([quantity] >= 0),
    CONSTRAINT [FK_inventory_products] FOREIGN KEY ([product_id]) REFERENCES dbo.[products]([id]) ON DELETE CASCADE
);
GO

-- 6. VOUCHERS
CREATE TABLE dbo.[vouchers] (
    [id]              INT            IDENTITY(1,1) NOT NULL,
    [code]            NVARCHAR(50)   NOT NULL,
    [discount_type]   NVARCHAR(20)   NOT NULL,
    [discount_value]  DECIMAL(12, 2) NOT NULL,
    [min_order_value] DECIMAL(12, 2) NOT NULL CONSTRAINT [DF_vouchers_min_order] DEFAULT (0),
    [usage_limit]     INT            NOT NULL CONSTRAINT [DF_vouchers_usage_limit] DEFAULT (100),
    [used_count]      INT            NOT NULL CONSTRAINT [DF_vouchers_used_count] DEFAULT (0),
    [expires_at]      DATETIME2(0)   NULL,
    [status]          NVARCHAR(20)   NOT NULL CONSTRAINT [DF_vouchers_status] DEFAULT (N'active'),
    [created_at]      DATETIME2(0)   NOT NULL CONSTRAINT [DF_vouchers_created_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_vouchers]               PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UQ_vouchers_code]          UNIQUE ([code]),
    CONSTRAINT [CK_vouchers_discount_type] CHECK ([discount_type] IN (N'percentage', N'fixed')),
    CONSTRAINT [CK_vouchers_status]        CHECK ([status] IN (N'active', N'inactive'))
);
GO

-- 7. ADDRESSES
CREATE TABLE dbo.[addresses] (
    [id]             INT           IDENTITY(1,1) NOT NULL,
    [user_id]        INT           NOT NULL,
    [recipient_name] NVARCHAR(100) NOT NULL,
    [phone]          NVARCHAR(20)  NOT NULL,
    [address]        NVARCHAR(MAX) NOT NULL,
    [is_default]     BIT           NOT NULL CONSTRAINT [DF_addresses_is_default] DEFAULT (0),
    [created_at]     DATETIME2(0)  NOT NULL CONSTRAINT [DF_addresses_created_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_addresses]       PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [FK_addresses_users] FOREIGN KEY ([user_id]) REFERENCES dbo.[users]([id]) ON DELETE CASCADE
);
GO

-- 8. ORDERS
CREATE TABLE dbo.[orders] (
    [id]               INT            IDENTITY(1001,1) NOT NULL,
    [user_id]          INT            NOT NULL,
    [voucher_id]       INT            NULL,
    [total_amount]     DECIMAL(12, 2) NOT NULL,
    [discount_amount]  DECIMAL(12, 2) NOT NULL CONSTRAINT [DF_orders_discount_amount] DEFAULT (0),
    [shipping_fee]     DECIMAL(12, 2) NOT NULL CONSTRAINT [DF_orders_shipping_fee] DEFAULT (0),
    [final_amount]     DECIMAL(12, 2) NOT NULL,
    [status]           NVARCHAR(20)   NOT NULL CONSTRAINT [DF_orders_status] DEFAULT (N'pending'),
    [payment_method]   NVARCHAR(30)   NOT NULL CONSTRAINT [DF_orders_payment_method] DEFAULT (N'cod'),
    [payment_status]   NVARCHAR(20)   NOT NULL CONSTRAINT [DF_orders_payment_status] DEFAULT (N'unpaid'),
    [shipping_address] NVARCHAR(MAX)  NOT NULL,
    [recipient_name]   NVARCHAR(100)  NOT NULL,
    [recipient_phone]  NVARCHAR(20)   NOT NULL,
    [note]             NVARCHAR(MAX)  NULL,
    [created_at]       DATETIME2(0)   NOT NULL CONSTRAINT [DF_orders_created_at] DEFAULT (SYSDATETIME()),
    [updated_at]       DATETIME2(0)   NOT NULL CONSTRAINT [DF_orders_updated_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_orders]                PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [CK_orders_status]         CHECK ([status] IN (N'pending', N'confirmed', N'preparing', N'shipping', N'completed', N'cancelled')),
    CONSTRAINT [CK_orders_payment_method] CHECK ([payment_method] IN (N'cod', N'mock_payment', N'bank_qr')),
    CONSTRAINT [CK_orders_payment_status] CHECK ([payment_status] IN (N'unpaid', N'paid', N'refunded')),
    CONSTRAINT [FK_orders_users]          FOREIGN KEY ([user_id]) REFERENCES dbo.[users]([id]),
    CONSTRAINT [FK_orders_vouchers]       FOREIGN KEY ([voucher_id]) REFERENCES dbo.[vouchers]([id]) ON DELETE SET NULL
);
GO

-- 9. ORDER_ITEMS
CREATE TABLE dbo.[order_items] (
    [id]         INT            IDENTITY(1,1) NOT NULL,
    [order_id]   INT            NOT NULL,
    [product_id] INT            NOT NULL,
    [quantity]   INT            NOT NULL,
    [price]      DECIMAL(12, 2) NOT NULL,
    CONSTRAINT [PK_order_items]          PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [CK_order_items_quantity] CHECK ([quantity] > 0),
    CONSTRAINT [FK_order_items_orders]   FOREIGN KEY ([order_id]) REFERENCES dbo.[orders]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_order_items_products] FOREIGN KEY ([product_id]) REFERENCES dbo.[products]([id])
);
GO

-- 10. FEEDBACKS
CREATE TABLE dbo.[feedbacks] (
    [id]         INT           IDENTITY(1,1) NOT NULL,
    [order_id]   INT           NULL,
    [product_id] INT           NOT NULL,
    [user_id]    INT           NOT NULL,
    [rating]     TINYINT       NOT NULL,
    [comment]    NVARCHAR(MAX) NULL,
    [created_at] DATETIME2(0)  NOT NULL CONSTRAINT [DF_feedbacks_created_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_feedbacks]          PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [CK_feedbacks_rating]   CHECK ([rating] BETWEEN 1 AND 5),
    CONSTRAINT [FK_feedbacks_orders]   FOREIGN KEY ([order_id]) REFERENCES dbo.[orders]([id]) ON DELETE SET NULL,
    CONSTRAINT [FK_feedbacks_products] FOREIGN KEY ([product_id]) REFERENCES dbo.[products]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_feedbacks_users]    FOREIGN KEY ([user_id]) REFERENCES dbo.[users]([id])
);
GO

-- 11. REPORTS
CREATE TABLE dbo.[reports] (
    [id]          INT           IDENTITY(1,1) NOT NULL,
    [order_id]    INT           NOT NULL,
    [user_id]     INT           NOT NULL,
    [issue_type]  NVARCHAR(100) NOT NULL,
    [description] NVARCHAR(MAX) NOT NULL,
    [status]      NVARCHAR(20)  NOT NULL CONSTRAINT [DF_reports_status] DEFAULT (N'pending'),
    [created_at]  DATETIME2(0)  NOT NULL CONSTRAINT [DF_reports_created_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_reports]        PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [CK_reports_status] CHECK ([status] IN (N'pending', N'resolved')),
    CONSTRAINT [FK_reports_orders] FOREIGN KEY ([order_id]) REFERENCES dbo.[orders]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_reports_users]  FOREIGN KEY ([user_id]) REFERENCES dbo.[users]([id])
);
GO

-- 12. FAVORITES
CREATE TABLE dbo.[favorites] (
    [id]         INT          IDENTITY(1,1) NOT NULL,
    [user_id]    INT          NOT NULL,
    [product_id] INT          NOT NULL,
    [created_at] DATETIME2(0) NOT NULL CONSTRAINT [DF_favorites_created_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_favorites]              PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UQ_favorites_user_product] UNIQUE ([user_id], [product_id]),
    CONSTRAINT [FK_favorites_users]        FOREIGN KEY ([user_id]) REFERENCES dbo.[users]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_favorites_products]     FOREIGN KEY ([product_id]) REFERENCES dbo.[products]([id]) ON DELETE CASCADE
);
GO

-- 13. CART_ITEMS
CREATE TABLE dbo.[cart_items] (
    [id]         INT           IDENTITY(1,1) NOT NULL,
    [user_id]    INT           NULL,
    [session_id] NVARCHAR(128) NULL,
    [product_id] INT           NOT NULL,
    [quantity]   INT           NOT NULL CONSTRAINT [DF_cart_items_quantity] DEFAULT (1),
    [created_at] DATETIME2(0)  NOT NULL CONSTRAINT [DF_cart_items_created_at] DEFAULT (SYSDATETIME()),
    [updated_at] DATETIME2(0)  NOT NULL CONSTRAINT [DF_cart_items_updated_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_cart_items]          PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [CK_cart_items_quantity] CHECK ([quantity] > 0),
    CONSTRAINT [FK_cart_items_users]    FOREIGN KEY ([user_id]) REFERENCES dbo.[users]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_cart_items_products] FOREIGN KEY ([product_id]) REFERENCES dbo.[products]([id]) ON DELETE CASCADE
);
GO

-- 14. CONTACT_INQUIRIES
CREATE TABLE dbo.[contact_inquiries] (
    [id]         INT           IDENTITY(1,1) NOT NULL,
    [name]       NVARCHAR(100) NULL CONSTRAINT [DF_inquiries_name] DEFAULT (N''),
    [email]      NVARCHAR(100) NOT NULL,
    [phone]      NVARCHAR(20)  NULL CONSTRAINT [DF_inquiries_phone] DEFAULT (N''),
    [subject]    NVARCHAR(150) NULL CONSTRAINT [DF_inquiries_subject] DEFAULT (N'Tư vấn chọn nhạc cụ'),
    [message]    NVARCHAR(MAX) NULL,
    [status]     NVARCHAR(20)  NOT NULL CONSTRAINT [DF_inquiries_status] DEFAULT (N'new'),
    [created_at] DATETIME2(0)  NOT NULL CONSTRAINT [DF_inquiries_created_at] DEFAULT (SYSDATETIME()),
    CONSTRAINT [PK_contact_inquiries] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [CK_inquiries_status]  CHECK ([status] IN (N'new', N'replied', N'closed'))
);
GO

-- ============================================================================
-- BƯỚC 3: NẠP DỮ LIỆU KHỞI TẠO ĐẦY ĐỦ CHO CẢ 14 BẢNG (UNICODE N'...')
-- Tài khoản mẫu trên ứng dụng Node.js (scrypt):
--   Admin:    admin@gmail.com / admin123  |  admin@melodymusic.vn / admin123
--   Customer: nguyenvan.an@email.com / 123456
-- ============================================================================

-- SEED 1: USERS
SET IDENTITY_INSERT dbo.[users] ON;
INSERT INTO dbo.[users] ([id], [name], [email], [password_hash], [phone], [role], [status], [created_at]) VALUES
(1, N'Quản Trị Viên (Admin)', N'admin@gmail.com',        N'scrypt$admin123_seeded_hash', N'0901234567', N'admin',    N'active', '2026-07-01 08:00:00'),
(2, N'Melody Atelier Master', N'admin@melodymusic.vn',   N'scrypt$admin123_seeded_hash', N'0901234568', N'admin',    N'active', '2026-07-01 08:00:00'),
(3, N'Nguyễn Văn An',         N'nguyenvan.an@email.com', N'scrypt$123456_seeded_hash',   N'0901234567', N'customer', N'active', '2026-08-15 09:30:00'),
(4, N'Trần Minh Khoa',        N'khoa.tran@email.com',    N'scrypt$123456_seeded_hash',   N'0912345678', N'customer', N'active', '2026-09-01 10:15:00'),
(5, N'Lê Thị Hương',          N'huong.le@email.com',     N'scrypt$123456_seeded_hash',   N'0923456789', N'customer', N'active', '2026-07-20 14:20:00'),
(6, N'Phạm Quốc Bảo',         N'bao.pham@email.com',     N'scrypt$123456_seeded_hash',   N'0934567890', N'customer', N'active', '2026-10-05 16:45:00');
SET IDENTITY_INSERT dbo.[users] OFF;
GO

-- SEED 2: CATEGORIES
SET IDENTITY_INSERT dbo.[categories] ON;
INSERT INTO dbo.[categories] ([id], [name], [slug], [icon], [description], [preview_image], [preview_caption]) VALUES
(1, N'Guitar',            N'guitar',            N'fas fa-guitar',       N'Bộ sưu tập guitar acoustic, classic, electric và semi-hollow thủ công cao cấp.',                 N'/images/instruments/gibson-lp50s.jpg',    N'Gibson Les Paul Standard 50s'),
(2, N'Piano & Keyboard',  N'piano-keyboard',    N'fas fa-music',        N'Đại dương cầm grand piano, piano điện tử và keyboard chuyên nghiệp.',                            N'/images/instruments/grand-piano.png',     N'Concert Grand Piano Series'),
(3, N'Trống & Bộ gõ',     N'trong',             N'fas fa-drum',         N'Trống jazz acoustic cơ, trống điện tử V-Drums và bộ gõ phòng thu.',                              N'/images/instruments/pearl-exx725s.jpg',   N'Pearl Export EXX725S'),
(4, N'Nhạc cụ dân tộc',   N'nhac-cu-dan-toc',   N'fas fa-compact-disc', N'Nhạc cụ dây và nhạc cụ truyền thống chế tác tinh xảo chuẩn hòa nhạc.',                           N'/images/instruments/acoustic-violin.jpg', N'Acoustic Violin Concert 4/4'),
(5, N'Phụ kiện',          N'phu-kien',          N'fas fa-sliders',      N'Dây đàn Phosphor Bronze, capo kẹp nhanh, tuner clip-on, cáp tweed, chân đế AGS và damper pedal.', N'/images/instruments/acc-fender-cable.jpg', N'Fender Deluxe Tweed & Phụ kiện'),
(6, N'Thiết bị âm thanh', N'thiet-bi-am-thanh', N'fas fa-volume-high',  N'Loa kiểm âm phòng thu, bàn trộn mixer và thiết bị thu âm tham chiếu.',                           N'/images/instruments/studio-monitor.jpg',  N'Studio Monitor & Mixing Console');
SET IDENTITY_INSERT dbo.[categories] OFF;
GO

-- SEED 3: BRANDS
SET IDENTITY_INSERT dbo.[brands] ON;
INSERT INTO dbo.[brands] ([id], [name], [description], [logo_url]) VALUES
(1,  N'Yamaha',    N'Thương hiệu nhạc cụ hàng đầu Nhật Bản với hơn 130 năm lịch sử chế tác.',     N'/images/brands/yamaha.svg'),
(2,  N'Fender',    N'Huyền thoại guitar điện & ampli đến từ California, Hoa Kỳ.',                  N'/images/brands/fender.svg'),
(3,  N'Gibson',    N'Biểu tượng rock & blues thủ công với dòng Les Paul trứ danh.',                N'/images/brands/gibson.svg'),
(4,  N'Roland',    N'Tiên phong công nghệ Piano kỹ thuật số và Synthesizer chuyên nghiệp.',        N'/images/brands/roland.svg'),
(5,  N'Casio',     N'Keyboard và Piano điện nhỏ gọn, bền bỉ dành cho học tập và sáng tạo.',       N'/images/brands/casio.svg'),
(6,  N'Taylor',    N'Nghệ thuật chế tác guitar acoustic chuẩn mực từ gỗ nguyên tấm.',             N'/images/brands/taylor.svg'),
(7,  N'Martin',    N'Di sản guitar Dreadnought từ năm 1833 được giới nghệ sĩ tin dùng.',           N'/images/brands/martin.svg'),
(8,  N'Pearl',     N'Bộ trống sân khấu và bộ gõ đẳng cấp thế giới cho phòng thu & live.',          N'/images/brands/pearl.svg'),
(9,  N'D''Addario', N'Hãng dây đàn và phụ kiện nhạc cụ hàng đầu Hoa Kỳ.',                          N'/images/brands/yamaha.svg'),
(10, N'Kyser',     N'Chế tác thủ công capo guitar tại Texas, USA.',                                N'/images/brands/taylor.svg'),
(11, N'Korg',      N'Thương hiệu thiết bị lên dây và synthesizer chuẩn xác từ Nhật Bản.',          N'/images/brands/roland.svg'),
(12, N'Hercules',  N'Chân đế nhạc cụ chuyên nghiệp với cơ chế khóa trọng lực Auto Grip.',          N'/images/brands/pearl.svg');
SET IDENTITY_INSERT dbo.[brands] OFF;
GO

-- SEED 4: PRODUCTS (19 SẢN PHẨM CHÍNH HÃNG — MÔ TẢ CHI TIẾT & THÔNG SỐ KỸ THUẬT ĐẦY ĐỦ)
SET IDENTITY_INSERT dbo.[products] ON;
INSERT INTO dbo.[products] (
    [id], [category_id], [brand_id], [name], [sku], [slug],
    [short_description], [description], [specifications],
    [price], [original_price], [discount_percent], [image_url], [model_type],
    [asset_id], [asset_status], [rating], [review_count], [is_featured], [status]
) VALUES
  -- [1] Yamaha F310 Acoustic Guitar (YMH-F310)
  (1, 1, 1, N'Yamaha F310 Acoustic Guitar', N'YMH-F310', N'yamaha-f310-acoustic-guitar',
    N'Đàn guitar acoustic dây thép dáng Dreadnought với mặt gỗ Spruce cho âm thanh cân bằng, vang ấm.',
    N'Yamaha F310 là một trong những mẫu guitar acoustic dáng Traditional Western Dreadnought thành công nhất của Yamaha trên toàn cầu, được thiết kế tối ưu giữa âm lượng cộng hưởng đầy đặn và cảm giác bấm nhẹ nhàng. Mặt đàn chế tác từ gỗ vân sam (Select Spruce) kết hợp cùng lưng và hông gỗ Meranti nhiệt đới giúp thùng đàn đạt độ bền cơ học cao, hạn chế cong vênh trước khí hậu nóng ẩm tại Việt Nam nhưng vẫn giữ được độ mở âm tự nhiên theo thời gian.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Điểm khác biệt kỹ thuật đắt giá trên Yamaha F310 nằm ở chiều dài thang âm (Scale Length) rút gọn 634 mm (25 inch) thay vì 650 mm truyền thống, kết hợp độ sâu thùng đàn vừa vặn 96–116 mm. Thiết kế này làm giảm lực căng dây đáng kể, giúp người mới tập hoặc người chơi đệm hát nhiều giờ liền bấm hợp âm chặn (Barre Chords) êm tay mà không làm suy giảm dải trầm ấm áp đặc trưng của dáng Dreadnought.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Cần đàn gỗ Nato ghép chắc chắn cùng mặt phím và ngựa đàn gỗ Rosewood mịn màng, phủ lớp sơn bóng Polyurethane siêu mỏng trên mặt top giúp tối ưu biên độ rung của bảng cộng hưởng. Bộ khóa đúc mạ Chrome kín (Covered Tuners) giữ cao độ ổn định, biến F310 thành cây đàn tiêu chuẩn cho cả luyện tập cá nhân, sinh hoạt câu lạc bộ lẫn biểu diễn acoustic mộc mạc.',
    N'{"Dáng đàn":"Traditional Western Dreadnought","Chiều dài thang âm":"634 mm (25\")","Chất liệu mặt":"Select Spruce (Vân sam)","Hông & Lưng":"Locally Sourced Meranti","Cần / Mặt phím":"Nato / Rosewood (20 phím)","Màu hoàn thiện":"Natural Gloss Polyurethane"}',
    3590000, 4200000, 15, N'/images/instruments/yamaha-f310.jpg', N'acoustic', N'acoustic-dreadnought', N'representative', 4.80, 128, 0, N'active'),

  -- [2] Fender Player Stratocaster (FND-STRAT-P)
  (2, 1, 2, N'Fender Player Stratocaster', N'FND-STRAT-P', N'fender-player-stratocaster',
    N'Guitar điện kinh điển với bộ 3 pickup Alnico 5 Single-Coil mang chất âm Stratocaster đặc trưng.',
    N'Fender Player Stratocaster kế thừa trọn vẹn DNA thiết kế năm 1954 của Leo Fender đồng thời bổ sung hàng loạt nâng cấp hiện đại cho sân khấu và phòng thu chuyên nghiệp. Thân đàn gỗ Alder nguyên khối được vát ôm sát cơ thể (Contoured Body) phủ sơn bóng 3-Color Sunburst cổ điển, mang lại sự cân bằng lý tưởng từ dải trầm gọn chắc, dải trung rõ nét đến dải cao leng keng chuẩn chất âm "bell-like chime" trứ danh.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Trái tim của cây đàn là bộ 3 pickup Player Series Alnico 5 Strat Single-Coil được tinh chỉnh lại từ trường nam châm cho độ động cao và giàu nhạc tính hơn. Cần gạt 5 nấc kết hợp mạch chỉnh Tone riêng biệt cho pickup ngựa (nâng cấp quan trọng so với mạch Strat cổ điển) cho phép nghệ sĩ chuyển đổi mượt mà từ tiếng Neck ấm dày kiểu Blues/Neo-Soul, tiếng "quack" pha nghịch đặc trưng ở nấc 2 & 4 cho Funk/Pop, đến tiếng Bridge sắc bén đầy uy lực cho Rock Lead.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Cần đàn gỗ Maple dáng Modern "C" phủ lớp satin mờ mặt sau giúp cổ tay lướt nhanh không bám mồ hôi, đi kèm mặt phím bán kính 9.5 inch và 22 phím Medium Jumbo cho phép bend dây cao vút không bị tắt tiếng. Hệ thống ngựa nhún 2-Point Synchronized Tremolo với 6 yên thép uốn (Bent-Steel Saddles) giảm ma sát tối đa, mang lại hiệu ứng rung âm mượt mà và độ giữ dây vượt trội.',
    N'{"Thân đàn":"Solid Alder (Gloss Polyester)","Cấu hình Pickup":"3x Player Series Alnico 5 Single-Coil","Cần đàn":"Maple Modern \"C\" (Satin Finish)","Mặt phím":"Maple 9.5\" Radius, 22 Medium Jumbo","Ngựa đàn":"2-Point Synchronized Tremolo","Màu sắc":"3-Color Sunburst"}',
    18500000, 20900000, 11, N'/images/instruments/fender-strat.jpg', N'electric', N'solid-body-electric', N'missing_exact', 4.90, 64, 1, N'active'),

  -- [3] Roland FP-30X Digital Piano (RLD-FP30X)
  (3, 2, 4, N'Roland FP-30X Digital Piano', N'RLD-FP30X', N'roland-fp-30x-digital-piano',
    N'Piano sân khấu 88 phím cảm ứng búa PHA-4 cùng động cơ âm thanh SuperNATURAL trứ danh.',
    N'Roland FP-30X là mẫu piano điện portable bán chạy hàng đầu phân khúc tầm trung nhờ sự kết hợp hoàn hảo giữa thiết kế tối giản hiện đại và công nghệ âm thanh sân khấu chuyên sâu. Đàn sử dụng động cơ âm thanh SuperNATURAL Piano độc quyền của Roland kết hợp mức phức điệu (Polyphony) lên tới 256 nốt, tái hiện liền mạch sự biến đổi hài âm tự nhiên theo lực nhấn phím cũng như giữ trọn độ ngân dày dặn khi đạp sustain pedal trong các tác phẩm cổ điển phức tạp.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Hệ bàn phím 88 phím nặng PHA-4 Standard trang bị cơ chế búa gõ phân vùng trọng lượng (nặng hơn ở quãng trầm, nhẹ dần lên quãng cao), tích hợp khấc thoát búa Escapement (Let-off) và bề mặt phím trắng phủ vật liệu Ivory Feel thấm hút ẩm. Cảm giác kiểm soát lực đánh từ pianissimo tinh tế đến fortissimo bùng nổ giúp người học xây dựng kỹ thuật ngón chuẩn xác để chuyển sang đại dương cầm cơ bất kỳ lúc nào.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Hệ thống loa đôi đường kính 12 cm công suất 2 x 11W được tinh chỉnh cùng chế độ tối ưu âm học khi đặt đàn trên bàn (Desktop Mode), đi kèm 2 cổng tai nghe mặt trước phục vụ luyện tập ban đêm hoặc học 1-kèm-1. Ngoài ra, FP-30X tích hợp sẵn cặp ngõ ra Line Out 6.35mm L/Mono-R cho biểu diễn sân khấu, Bluetooth Audio phát nhạc nền không dây và Bluetooth MIDI / USB Audio-MIDI kết nối trực tiếp phần mềm thu âm DAW.',
    N'{"Bàn phím":"88 phím PHA-4 Standard (Escapement & Ivory Feel)","Động cơ âm thanh":"SuperNATURAL Piano (56 Voices)","Phức điệu tối đa":"256 nốt (Polyphony)","Hệ thống loa":"2 x 12 cm (Công suất 2 x 11W)","Ngõ ra chuyên nghiệp":"Stereo 1/4\" Line Out + Dual Phones","Kết nối thông minh":"Bluetooth Audio/MIDI, USB Audio/MIDI"}',
    16900000, NULL, NULL, N'/images/instruments/roland-fp30x.jpg', N'digital_piano', N'digital-piano-stand', N'representative', 4.90, 89, 1, N'active'),

  -- [4] Yamaha PSR-E373 Keyboard (YMH-PSRE373)
  (4, 2, 1, N'Yamaha PSR-E373 Keyboard', N'YMH-PSRE373', N'yamaha-psr-e373-keyboard',
    N'Keyboard 61 phím cảm ứng lực với 622 âm sắc và hệ thống điệu đệm tự động sống động.',
    N'Yamaha PSR-E373 thiết lập chuẩn mực mới cho dòng organ/keyboard 61 phím nhờ được thừa hưởng vi xử lý tạo âm LSI thế hệ mới từ các dòng workstation cao cấp của Yamaha. Đàn tích hợp kho dữ liệu khổng lồ gồm 622 âm sắc nhạc cụ chất lượng cao, nổi bật nhất là 11 tiếng Super Articulation Lite (SA Lite) cho phép tái tạo chân thực tiếng trượt ngón trên dây guitar, tiếng lấy hơi sáo trúc hay độ ma sát của vĩ kéo cello chỉ bằng một nút nhấn.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Bàn phím cảm ứng lực (Touch Response) 4 mức nhạy đi kèm bộ xử lý hiệu ứng kỹ thuật số 38 kiểu DSP, 12 kiểu Reverb và 5 kiểu Master EQ giúp mỗi màn trình diễn có chiều sâu không gian sống động như một ban nhạc thực thụ. Hệ thống 205 điệu đệm tự động (Styles) bao phủ đa dạng thể loại từ Pop, Ballad, R&B, Jazz đến Bolero/Latin cùng tính năng Smart Chord hỗ trợ bấm hợp âm nâng cao dễ dàng cho người mới.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Bên cạnh giáo trình tự học thông minh "Keys to Success" và chế độ chia đôi bàn phím Duo Mode cho giáo viên - học viên, PSR-E373 còn tích hợp sẵn giao diện USB Audio & MIDI hai chiều. Người chơi có thể thu âm trực tiếp tín hiệu âm thanh stereo sạch nét từ đàn vào máy tính hoặc điện thoại để làm nhạc và quay video biểu diễn mà không cần mua thêm soundcard rời.',
    N'{"Bàn phím":"61 phím cảm ứng lực (Touch Response)","Vi xử lý & Âm sắc":"Chip LSI mới — 622 Voices (11 SA Lite)","Điệu đệm & Hiệu ứng":"205 Styles, 38 DSP, 150 Arpeggio","Phức điệu tối đa":"48 nốt","Thu âm kỹ thuật số":"USB-to-Host Audio & MIDI 2 chiều","Hệ thống loa":"2 x 12 cm (2.5W + 2.5W)"}',
    5990000, NULL, NULL, N'/images/instruments/yamaha-e373.jpg', N'keyboard', N'stage-keyboard-88', N'representative', 4.60, 156, 0, N'active'),

  -- [5] Pearl Export EXX725S Drum Kit (PRL-EXX725S)
  (5, 3, 8, N'Pearl Export EXX725S Drum Kit', N'PRL-EXX725S', N'pearl-export-exx725s',
    N'Bộ trống 5 món huyền thoại với vỏ gỗ Poplar/Asian Mahogany 6 lớp cộng hưởng mạnh mẽ.',
    N'Pearl Export EXX725S là thế hệ kế nhiệm của dòng trống acoustic bán chạy nhất lịch sử âm nhạc thế giới, được chế tạo theo công nghệ ép vỏ Superior Shell Technology (SST) độc quyền của Pearl. Mỗi vỏ trống dày 7.5 mm gồm 6 lớp gỗ Poplar kết hợp Asian Mahogany ở lớp trong cùng, sử dụng mối ghép vát chéo (Scarf-Joint Seams) và keo chuyên dụng chịu nhiệt áp suất cao giúp thân trống cộng hưởng đồng nhất như một khối gỗ liền lạc, tạo nên dải trầm ấm dày và lực đập (attack) cực kỳ uy lực.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Cấu hình chuẩn sân khấu 5 trống gồm Bass Drum 22"x18", hai Rack Tom 10"x7" và 12"x8", Floor Tom 16"x16" cùng trống Snare gỗ đồng bộ 14"x5.5" lắp sẵn mặt trống Remo UT. Điểm nhấn kỹ thuật nằm ở hệ thống treo tom 3 điểm Opti-Loc Suspension System gắn qua hai ốc chỉnh mặt và lỗ thoát hơi bằng đệm cao su cách ly, loại bỏ hiện tượng nghẹt âm và giữ cho tom đứng vững tuyệt đối khi đánh mạnh.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Trọn bộ sản phẩm đi kèm gói phần cứng hạng nặng Pearl 830 Series gồm chân cymbal boom BC-830, chân thẳng C-830, chân snare S-830, chân hi-hat H-830 với khớp nghiêng vô cấp Uni-Lock và pedal trống cái Demonator P-930 truyền động xích đơn siêu nhạy, sẵn sàng đáp ứng cường độ biểu diễn live chuyên nghiệp và thu âm phòng tập.',
    N'{"Cấu hình 5 trống":"Bass 22\"x18\", Tom 10\"x7\" & 12\"x8\", Floor 16\"x16\", Snare 14\"x5.5\"","Công nghệ vỏ trống":"SST 6-ply (7.5mm) Poplar / Asian Mahogany","Hệ thống treo Tom":"Opti-Loc 3-Point Suspension","Bộ phần cứng đi kèm":"Pearl 830 Series + Pedal Demonator P-930","Vành & Mặt trống":"1.6mm Triple-Flanged Hoops / Remo UT Heads"}',
    22500000, NULL, NULL, N'/images/instruments/pearl-exx725s.jpg', N'drums', N'acoustic-drum-kit', N'representative', 4.80, 42, 0, N'active'),

  -- [6] Gibson Les Paul Standard 50s (GBS-LP50S)
  (6, 1, 3, N'Gibson Les Paul Standard 50s', N'GBS-LP50S', N'gibson-les-paul-standard-50s',
    N'Tuyệt tác guitar điện sản xuất thủ công tại USA, mặt gỗ Maple AAA Figured cùng cặp Burstbucker.',
    N'Chế tác thủ công tại xưởng Gibson USA (Nashville, Tennessee), Gibson Les Paul Standard 50s tái hiện nguyên bản những cây Les Paul huyền thoại cuối thập niên 1950 đã định hình lịch sử nhạc Rock và Blues. Thân đàn làm từ gỗ Mahogany nguyên khối hoàn toàn không khoét rỗng giảm trọng lượng (Non-Weight Relieved) kết hợp mặt top gỗ Maple vân hổ (Figured Maple) chạm vòm tinh xảo, phủ lớp sơn mài Nitrocellulose Lacquer màu Heritage Cherry Sunburst giúp gỗ "thở" tự nhiên và ngày càng vang đẹp theo năm tháng.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Cần đàn gỗ Mahogany dáng tròn đầy đặn chuẩn Vintage 50s gắn mộng sâu vào thân đàn, đi kèm mặt phím gỗ Indian Rosewood khảm xà cừ hình thang cổ điển, lược đàn Graph Tech tự bôi trơn, ngựa ABR-1 Tune-O-Matic kinh điển và đuôi giữ dây Stop Bar bằng hợp kim nhôm nhẹ giúp truyền dẫn rung động dây trực tiếp xuống khối gỗ thân đàn với độ ngân (sustain) kéo dài bất tận.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Hệ thống điện tử được hàn tay tỉ mỉ (Hand-Wired) với cặp pickup humbucker Burstbucker 1 (vị trí Neck) và Burstbucker 2 (vị trí Bridge) sử dụng nam châm Alnico II chuẩn công thức PAF cổ điển, kết hợp biến trở Audio Taper và tụ lọc âm Orange Drop danh tiếng. Âm sắc tạo ra vừa ngọt ngào, dày ấm như giọng hát ở kênh Clean/Crunch, vừa gầm vang bốc lửa khi đẩy qua ampli đèn overdrive.',
    N'{"Xuất xứ":"Handcrafted in Nashville, USA","Thân & Mặt đàn":"Solid Mahogany (Non-Weight Relieved) / Figured Maple Top","Cần & Mặt phím":"Vintage 50s Mahogany / Indian Rosewood (22 phím)","Cấu hình Pickup":"Burstbucker 1 (Neck) & Burstbucker 2 (Bridge) Alnico II","Mạch điện tử":"Hand-Wired Pots với tụ Orange Drop Capacitors","Sơn & Phụ kiện":"Gloss Nitrocellulose Lacquer + Gibson Hard Shell Case"}',
    58900000, NULL, NULL, N'/images/instruments/gibson-lp50s.jpg', N'electric', N'solid-body-electric', N'missing_exact', 5.00, 37, 1, N'active'),

  -- [7] Taylor 214ce Acoustic-Electric (TLR-214CE)
  (7, 1, 6, N'Taylor 214ce Acoustic-Electric', N'TLR-214CE', N'taylor-214ce',
    N'Dáng Grand Auditorium khuyết cùng hệ thống EQ ES2 biểu diễn sân khấu tinh tế.',
    N'Taylor 214ce là biểu tượng tiêu biểu nhất cho triết lý chế tác guitar hiện đại của Bob Taylor: độ chuẩn xác cao độ tuyệt đối trên toàn bộ cần đàn, cảm giác bấm siêu êm và chất âm trong trẻo tách bạch từng sợi dây. Dáng đàn Grand Auditorium khuyết mềm (Venetian Cutaway) nằm ở điểm cân bằng vàng giữa độ đầy đặn của Dreadnought và sự nhạy bén tinh tế của dáng Grand Concert, đáp ứng xuất sắc cả quạt chả (strumming), đệm hát lẫn solo fingerstyle phức tạp.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Mặt đàn sử dụng gỗ vân sam Sitka nguyên tấm (Solid Sitka Spruce) cho dải động rộng và khả năng phản hồi lực gảy tức thì, phối hợp cùng lưng và hông gỗ Cẩm lai ép lớp (Layered Indian Rosewood) vừa mang vẻ đẹp vân gỗ sang trọng vừa chống chịu xuất sắc sự thay đổi độ ẩm khi lưu diễn. Cần đàn gỗ Mahogany nhiệt đới bản lược 1-11/16 inch thanh thoát kết hợp mặt phím gỗ Mun châu Phi (West African Crelicam Ebony) đen tuyền bền bỉ.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Khi kết nối ra hệ thống âm thanh sân khấu hoặc bàn thu âm, hệ thống điện tử độc quyền Taylor Expression System 2 (ES2) đặt 3 cảm biến ngay phía sau lưng ngựa đàn thay vì nằm dưới đáy ngựa như thạch anh truyền thống. Thiết kế đột phá này loại bỏ hoàn toàn tiếng gắt khô "piezo quack", tái tạo trung thực hơi ấm mộc mạc của thùng gỗ cùng bộ tiền khuếch đại chủ động 3 núm chỉnh trực quan.',
    N'{"Dáng đàn":"Grand Auditorium với Venetian Cutaway","Chất liệu mặt":"Solid Sitka Spruce (Gỗ thịt nguyên tấm)","Lưng & Hông":"Layered Indian Rosewood","Cần / Mặt phím":"Tropical Mahogany / Crelicam Ebony","Hệ thống thu âm":"Taylor Expression System 2 (ES2 Active)","Bao đàn đi kèm":"Taylor Structured Deluxe Gig Bag"}',
    24500000, NULL, NULL, N'/images/instruments/taylor-214ce.jpg', N'acoustic', N'acoustic-dreadnought', N'representative', 4.90, 53, 1, N'active'),

  -- [8] Casio CT-S300 Studio Keyboard (CSO-CTS300)
  (8, 2, 5, N'Casio CT-S300 Studio Keyboard', N'CSO-CTS300', N'casio-ct-s300',
    N'Thiết kế siêu mỏng 3.3kg với tay cầm tiện lợi, 61 phím cảm ứng lực và chế độ Dance Music.',
    N'Thuộc thế hệ Casiotone mới đạt giải thưởng thiết kế quốc tế, Casio CT-S300 sở hữu ngoại hình siêu mỏng gọn 930 x 256 x 73 mm và trọng lượng vỏn vẹn 3.3 kg kèm quai xách đúc liền thân đàn cực kỳ cơ động. Khác biệt hoàn toàn với các mẫu đàn phổ thông cùng tầm giá, CT-S300 trang bị hệ 61 phím dạng hộp đóng kín kiểu piano (Piano-Style Box Keys) có cảm ứng lực nhấn (Touch Response) giúp biểu đạt sắc thái mạnh nhẹ tự nhiên.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Điểm nâng cấp sáng giá nhất trên phiên bản CT-S300 là bánh xe luyến âm Pitch Bend nằm bên trái bàn phím, hỗ trợ người chơi thể hiện các kỹ thuật uốn nốt solo guitar điện, saxophone, synth lead hoặc nhạc cụ dân tộc đầy truyền cảm. Đàn tích hợp 400 âm sắc chất lượng cao, 77 điệu đệm tự động cùng chế độ Dance Music Mode độc đáo cho phép phối ghép tức thì các loop trống, bass, synth và hiệu ứng DJ (Filter, Flanger, Lo-Fi).'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Cặp loa bầu dục 13cm x 6cm tích hợp công nghệ cân bằng âm lượng tự động Volume-Sync EQ giúp giữ vững độ đầy của dải trầm ngay cả khi mở âm lượng nhỏ trong phòng ngủ. Với cổng Micro-USB kết nối MIDI chuẩn Class-Compliant sang máy tính/iPad và thời lượng pin lên đến 19 giờ liên tục chỉ với 6 viên pin AA, đây là cây keyboard lý tưởng để sáng tác và mang đi dã ngoại.',
    N'{"Bàn phím":"61 phím hộp kiểu Piano có Touch Response","Điều khiển biểu cảm":"Bánh xe Pitch Bend + Cổng Sustain Pedal","Âm sắc & Điệu đệm":"400 Tones, 77 Rhythms, 50 Dance Music Patterns","Hệ thống loa":"2 x Oval (13cm x 6cm) kèm Volume-Sync EQ","Kích thước & Trọng lượng":"930 x 256 x 73 mm — Siêu nhẹ 3.3 kg","Nguồn điện & Kết nối":"Adapter AD-E95100L / 6 Pin AA (19h), USB-MIDI"}',
    3890000, NULL, NULL, N'/images/instruments/casio-cts300.jpg', N'keyboard', N'stage-keyboard-88', N'representative', 4.50, 201, 0, N'active'),

  -- [9] Concert Grand Piano Series (YMH-GRAND-C)
  (9, 2, 1, N'Concert Grand Piano Series', N'YMH-GRAND-C', N'concert-grand-piano',
    N'Đại dương cầm hòa nhạc 88 phím với bảng cộng hưởng gỗ Spruce chọn lọc và khung gang đúc chuẩn concert.',
    N'Concert Grand Piano Series là tuyệt tác đại dương cầm bán hòa nhạc (Semi-Concert Grand) chiều dài 212 cm (7 feet), được chế tác dành riêng cho kháng phòng biểu diễn, nhạc viện, phòng thu chuyên nghiệp và không gian biệt thự sang trọng. Trái tim của cây đàn là bảng cộng hưởng (Soundboard) làm từ gỗ vân sam nguyên tấm tuyển chọn theo mật độ thớ gỗ đồng đều, uốn vòm (Crown) chính xác để khuếch đại dải trầm sâu thăm thẳm cùng dải cao long lanh giàu bồi âm.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Khung gang đúc chân không công nghệ V-Pro kết hợp hệ dầm gỗ phía dưới vững chãi chịu lực căng dây tổng thể gần 20 tấn, phối hợp cùng thiết kế thang âm kép (Duplex Scaling) giải phóng các hài âm bậc cao tự do ngân vang. Bộ máy cơ (Action) được lắp ráp từ hàng nghìn chi tiết gỗ thích và nỉ lông cừu Đức cao cấp, cho tốc độ lặp phím (Repetition) cực nhạy và khả năng kiểm soát âm sắc tinh vi theo từng chuyển động đầu ngón tay.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Bề mặt phím trắng phủ vật liệu Ivorite mô phỏng ngà voi tự nhiên kết hợp phím đen gỗ Mun thật mang lại độ bám tay hoàn hảo dưới ánh đèn sân khấu. Toàn bộ thân đàn được phủ lớp sơn đen bóng gương (Polished Ebony Polyester) đánh bóng thủ công nhiều lớp, trang bị nắp phím hạ chậm an toàn và hệ 3 bàn đạp đồng đúc (Damper, Sostenuto chuẩn hòa nhạc và Soft/Una Corda).',
    N'{"Phân hạng & Chiều dài":"Semi-Concert Grand Piano — Dài 212 cm, Rộng 154 cm","Bảng cộng hưởng":"Solid Crowned Spruce (Vân sam nguyên tấm tuyển chọn)","Khung chịu lực & Dây":"Khung gang đúc chân không V-Pro + Duplex Scaling","Bàn phím & Búa đàn":"88 phím Ivorite / Gỗ Mun thật, búa nỉ lông cừu Đức","Hệ thống Pedal":"3 Pedals đồng (Damper, Sostenuto, Una Corda)","Hoàn thiện ngoại thất":"Polished Ebony (Sơn mài đen bóng gương)"}',
    185000000, NULL, NULL, N'/images/instruments/grand-piano.png', N'piano', N'concert-grand-piano', N'representative', 5.00, 19, 0, N'active'),

  -- [10] Acoustic Violin Concert 4/4 (MLD-VLN44)
  (10, 4, 1, N'Acoustic Violin Concert 4/4', N'MLD-VLN44', N'acoustic-violin-4-4',
    N'Violin size 4/4 mặt gỗ Spruce và lưng Maple vân hổ kèm vĩ kéo, cho âm sắc trầm ấm giàu cảm xúc.',
    N'Acoustic Violin Concert 4/4 được chế tác thủ công theo phom dáng cổ điển vùng Cremona (Ý) dành cho người chơi trưởng thành, sinh viên nhạc viện và nghệ sĩ biểu diễn thính phòng. Mặt đàn được đẽo gọt tỉ mỉ từ gỗ vân sam (Seasoned Solid Spruce) phơi khô tự nhiên nhiều năm cho trọng lượng nhẹ và độ đàn hồi âm học cao; trong khi mặt lưng hai mảnh, hông đàn và đầu xoắn ốc (Scroll) sử dụng gỗ Thích vân hổ (Flamed Maple) nổi vân ba chiều sang trọng.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Toàn bộ thân đàn được phủ lớp vecni cồn pha dầu thủ công màu hổ phách ấm áp, đi kèm đường chỉ viền khảm gỗ thật (Inlaid Purfling) chạy dọc mép thùng giúp bảo vệ mặt gỗ khỏi rạn nứt do co giãn nhiệt ẩm và tối ưu độ rung tự do của mặt đàn. Bộ phụ kiện tiếp xúc gồm mặt phím, trục lên dây (Pegs), tựa cằm và đuôi đàn đều làm từ gỗ Mun (Genuine Ebony) cứng chắc tích hợp sẵn 4 tăng-đơ vi chỉnh mượt mà.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Trước khi xuất xưởng tại MELODY • ATELIER, mỗi cây đàn đều được kỹ thuật viên căn chỉnh ngựa đàn gỗ Maple lâu năm và trụ âm (Soundpost) chuẩn xác để đảm bảo độ cao dây êm tay cùng sự cân bằng đồng đều trên cả 4 dây G-D-A-E. Sản phẩm đi kèm vĩ kéo gỗ Brazilwood căng lông đuôi ngựa Mông Cổ tự nhiên, nhựa thông ít bụi và hộp cứng lót nhung chống sốc kèm ẩm kế.',
    N'{"Kích cỡ & Kiểu dáng":"4/4 Full Size — Dáng Stradivarius Cremona cổ điển","Mặt đàn / Lưng & Hông":"Solid Seasoned Spruce / Flamed Maple vân hổ","Mặt phím & Trục khóa":"100% Gỗ Mun tự nhiên (Genuine Ebony) + 4 Fine Tuners","Hoàn thiện & Viền đàn":"Vecni thủ công màu Amber + Viền khảm Inlaid Purfling","Bộ phụ kiện đi kèm":"Vĩ kéo Brazilwood lông ngựa thật, Nhựa thông, Hộp cứng"}',
    8900000, NULL, NULL, N'/images/instruments/acoustic-violin.jpg', N'violin', N'acoustic-violin', N'representative', 4.80, 31, 0, N'active'),

  -- [11] Studio Monitor 2-Way Pair (STD-MON2W)
  (11, 6, 1, N'Studio Monitor 2-Way Pair', N'STD-MON2W', N'studio-monitor-pair',
    N'Cặp loa kiểm âm phòng thu 2 đường tiếng đáp tuyến phẳng chính xác cho mixing & mastering.',
    N'Studio Monitor 2-Way Pair là cặp loa kiểm âm trường gần (Nearfield Active Reference Monitors) được thiết kế theo triết lý tái tạo âm thanh trung thực tuyệt đối, không nịnh tai hay tô màu dải tần. Với đáp tuyến tần số phẳng ấn tượng từ 43 Hz đến 30 kHz, cặp loa giúp kỹ sư âm thanh, music producer và nghệ sĩ thu âm nhận diện rõ ràng từng chi tiết sai lệch về pha, cộng hưởng tần số thừa hay độ sâu không gian Reverb khi mixing và mastering.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Mỗi thùng loa sở hữu cấu trúc khuếch đại kép độc lập (Bi-Amplified) nuôi riêng củ loa trầm màng tổng hợp hành trình dài 6.5 inch và củ loa Tweeter vòm lụa 1 inch đặt trong họng dẫn sóng (Waveguide) định hướng chính xác điểm ngọt (Sweet Spot). Thùng loa đóng từ gỗ MDF mật độ cao hoàn thiện màu Satin Walnut kết hợp kỹ thuật ghép mộng 3 chiều triệt tiêu rung chấn cơ học và cổng thoát hơi giảm nhiễu loạn luồng khí ở dải sub-bass.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Mặt sau trang bị hệ công tắc hiệu chỉnh âm học phòng chuyên sâu gồm Room Control (cắt -2 dB / -4 dB dưới 500 Hz khi đặt loa gần tường) và High Trim (+2 dB / 0 / -2 dB trên 2 kHz), đi kèm ngõ vào cân bằng chống nhiễu XLR và TRS 6.35mm tương thích hoàn hảo với mọi Audio Interface và bàn trộn chuyên nghiệp.',
    N'{"Cấu trúc loa":"Cặp loa kiểm âm chủ động 2 đường tiếng (Bi-Amped Pair)","Củ loa & Công suất":"Woofer 6.5\" (60W) + Dome Tweeter 1\" (35W) mỗi bên","Đáp tuyến tần số":"43 Hz – 30 kHz (-10 dB) phẳng chuẩn tham chiếu","Hiệu chỉnh phòng thu":"Room Control (0/-2/-4 dB) & High Trim (+2/0/-2 dB)","Ngõ vào & Thùng loa":"XLR / 1/4\" TRS Balanced — MDF chống cộng hưởng"}',
    9400000, NULL, NULL, N'/images/instruments/studio-monitor.jpg', N'studio_monitor', N'studio-monitor', N'representative', 4.90, 47, 0, N'active'),

  -- [12] Pro Mixing Console 8-Ch (AUD-MIX08)
  (12, 6, 4, N'Pro Mixing Console 8-Ch', N'AUD-MIX08', N'pro-mixing-console-8ch',
    N'Bàn mixer 8 kênh với fader hành trình mượt, tiền khuếch đại mic nhiễu thấp và EQ 3 băng tần.',
    N'Pro Mixing Console 8-Ch là bàn trộn âm thanh analog kết hợp giao diện thu âm kỹ thuật số đa năng, đáp ứng trọn vẹn nhu cầu biểu diễn ban nhạc acoustic live, phòng tập rehearsal, hội trường nhỏ và sản xuất podcast/livestream chất lượng cao. Bàn mixer trang bị tầng tiền khuếch đại micro rời rạc Class-A độ nhiễu cực thấp (Ultra-Low Noise Discrete Mic Preamps) với biên độ khuếch đại rộng 60 dB và nguồn Phantom +48V cho micro thu âm điện dung.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Các kênh đầu vào tích hợp nút nén động học thông minh One-Knob Compressor giúp kiểm soát giọng hát và tiếng guitar bass đầm chắc chỉ bằng một thao tác xoay, đi kèm mạch lọc cắt trầm HPF 80 Hz và bộ EQ 3 băng tần giàu nhạc tính trên từng kênh. Hệ thống cần gạt Fader hành trình 60 mm bọc chắn bụi êm mượt phối hợp cùng bộ xử lý hiệu ứng số 24-bit tích hợp sẵn 24 chương trình Reverb, Plate, Chorus và Tap Delay chuyên nghiệp.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Không chỉ mạnh mẽ ở miền analog với cặp ngõ ra tổng XLR cân bằng và đường Aux/FX Send cho loa kiểm tra sân khấu, thiết bị còn tích hợp chip giải mã USB Audio 24-bit / 192 kHz hai chiều, cho phép thu âm trực tiếp bản phối sạch trong vào phần mềm Cubase, Logic Pro hay OBS mà không cần thiết bị chuyển đổi trung gian.',
    N'{"Số kênh đầu vào":"8 Channels (4 Mono Mic/Line Combo + 2 Stereo Line)","Tiền khuếch đại & Nén":"Class-A Discrete Mic Preamps (+48V) + 1-Knob Comp","Xử lý EQ & Hiệu ứng":"EQ 3 băng tần + HPF 80Hz, Bộ DSP 24 chương trình FX","Giao diện kỹ thuật số":"USB Audio Interface 2-In / 2-Out (24-bit / 192 kHz)","Ngõ ra & Khung vỏ":"Stereo XLR & TRS Out, Aux Send — Khung thép sơn tĩnh điện"}',
    12500000, NULL, NULL, N'/images/instruments/audio-mixer.jpg', N'mixer', N'audio-mixer-console', N'representative', 4.80, 28, 0, N'active'),

  -- [13] Roland TD-02KV V-Drums Kit (RLD-TD02KV)
  (13, 3, 4, N'Roland TD-02KV V-Drums Kit', N'RLD-TD02KV', N'roland-td-02kv-v-drums',
    N'Bộ trống điện tử gọn nhẹ với mặt snare lưới PDX-8 và hộp tiếng TD-02 chuyên luyện tập yên tĩnh.',
    N'Roland TD-02KV là phiên bản cao cấp nhất trong dòng V-Drums nhập môn thế hệ mới của Roland, được thiết kế đặc biệt cho người chơi trống cần cảm giác phản hồi dùi chân thực trong không gian căn hộ chung cư hoặc phòng thu tại gia cần sự yên tĩnh tuyệt đối. Nâng cấp đắt giá nhất của bản KV là mặt trống Snare lưới dệt hai lớp Roland PDX-8 đường kính 8 inch hỗ trợ cảm biến kép độc lập cho mặt trống (Head) và vành trống (Rim), cho phép thực hiện kỹ thuật gõ vành Cross-Stick và Rimshot tự nhiên như trống cơ.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Hệ thống gồm 3 mặt Tom nhạy lực, 3 lá Cymbal (Hi-Hat, Crash, Ride) có khả năng lắc tự nhiên và hỗ trợ bóp tắt tiếng (Cymbal Choke), đi kèm cặp bàn đạp Kick và Hi-Hat cơ chế giảm chấn không búa đập độc quyền của Roland giúp triệt tiêu tối đa tiếng ồn truyền qua sàn nhà xuống tầng dưới. Khung giá đỡ 4 chân vững chắc có thể điều chỉnh độ cao linh hoạt cho cả trẻ em lẫn người lớn.'
      + CHAR(13) + CHAR(10) + CHAR(13) + CHAR(10) + N'Hộp tiếng trung tâm TD-02 tích hợp 16 bộ tiếng trống biểu cảm từ acoustic jazz, rock, pop đến electronic hiện đại cùng 5 chế độ huấn luyện nhịp phách thông minh (Onboard Coach: Time Check, Quiet Count, Auto Up/Down). Đàn hỗ trợ ngõ Mix In 3.5mm phát nhạc nền, khe cắm mở rộng Bluetooth Boss BT-Dual và cổng USB Audio/MIDI kết nối trực tiếp các phần mềm học trống Melodics hoặc thu MIDI vào DAW.',
    N'{"Cấu hình mặt trống":"Snare lưới PDX-8 (Dual-Zone), 3x Tom, Hi-Hat, Crash & Ride (Choke)","Cơ chế bàn đạp êm":"Beaterless Low-Noise Kick Pedal & Hi-Hat Control Pedal","Hộp tiếng & Huấn luyện":"Module TD-02 — 16 Preset Kits + 5 Chế độ Coach tích hợp","Kết nối & Mở rộng":"USB Audio/MIDI, Mix In 3.5mm, Khe gắn Bluetooth BT-Dual","Khung giá đỡ":"4-Post Wide Stand gọn nhẹ điều chỉnh độ cao linh hoạt"}',
    14900000, NULL, NULL, N'/images/instruments/roland-td02kv.jpg', N'edrums', NULL, N'missing', 4.90, 22, 0, N'active'),

  -- [14] D'Addario EJ16 Phosphor Bronze Strings (ACC-STR-EJ16)
  (14, 5, 9, N'D''Addario EJ16 Phosphor Bronze Strings', N'ACC-STR-EJ16', N'daddario-ej16-phosphor-bronze',
    N'Bộ dây guitar acoustic lõi thép lục giác quấn đồng Phosphor Bronze cỡ Light (.012–.053) sản xuất tại Mỹ.',
    N'D''Addario EJ16 là bộ dây acoustic bán chạy nhất thế giới với chất âm ấm áp, cân bằng và độ ngân bền bỉ cho cả đệm hát lẫn fingerstyle.',
    N'{"Chất liệu":"Phosphor Bronze","Cỡ dây":"Light (.012 - .053)","Lõi dây":"High-Carbon Hex Steel","Xuất xứ":"Made in USA"}',
    240000, 280000, 14, N'/images/instruments/acc-daddario-ej16.jpg', N'acoustic', NULL, N'missing', 4.90, 312, 0, N'active'),

  -- [15] Kyser Quick-Change Acoustic Capo (ACC-CAPO-KYS)
  (15, 5, 10, N'Kyser Quick-Change Acoustic Capo', N'ACC-CAPO-KYS', N'kyser-quick-change-capo',
    N'Capo kẹp lò xo hợp kim nhôm cao cấp thao tác một tay nhanh gọn, giữ dây ổn định không rè phím.',
    N'Kyser Quick-Change Capo chế tác thủ công tại Texas (USA) với lực kẹp chuẩn xác và đệm cao su bảo vệ cần đàn tối ưu.',
    N'{"Chất liệu":"Hợp kim nhôm máy bay","Tương thích":"Guitar Acoustic & Electric 6 dây","Màu sắc":"Satin Black","Xuất xứ":"Made in USA"}',
    590000, NULL, NULL, N'/images/instruments/acc-kyser-capo.jpg', N'acoustic', NULL, N'missing', 4.90, 148, 0, N'active'),

  -- [16] Korg Pitchclip 2 Clip-On Tuner (ACC-TUN-KORG)
  (16, 5, 11, N'Korg Pitchclip 2 Clip-On Tuner', N'ACC-TUN-KORG', N'korg-pitchclip-2-tuner',
    N'Máy lên dây kẹp đầu cần siêu gọn với màn hình LED độ sáng cao, bắt rung chuẩn xác ngay cả trong môi trường ồn.',
    N'Korg Pitchclip 2 hỗ trợ lên dây Chromatic toàn dải cho Guitar, Bass, Ukulele và Violin với kẹp bọc cao su bám chắc, xoay linh hoạt 120 độ.',
    N'{"Chế độ":"Chromatic (A0 - C8)","Độ chính xác":"±1 cent","Màn hình":"LED độ tương phản cao","Thời lượng pin":"24 giờ (CR2032)"}',
    450000, 520000, 13, N'/images/instruments/acc-clip-tuner.jpg', N'acoustic', NULL, N'missing', 4.80, 97, 0, N'active'),

  -- [17] Fender Deluxe Tweed Cable 3m (ACC-CBL-FND3)
  (17, 5, 2, N'Fender Deluxe Tweed Cable 3m', N'ACC-CBL-FND3', N'fender-deluxe-tweed-cable-3m',
    N'Dây tín hiệu guitar bọc vải Tweed cổ điển dài 3m, đầu jack 6.35mm mạ vàng 24K chống nhiễu tối đa.',
    N'Fender Deluxe Series sử dụng lõi đồng 20 AWG không oxy cùng lớp chống nhiễu bện 95% giúp truyền tải trọn vẹn độ trong trẻo của nhạc cụ.',
    N'{"Chiều dài":"3m (10 ft)","Đầu kết nối":"2x 6.35mm TS mạ vàng 24K","Vỏ bọc":"Vải dệt Vintage Tweed 8mm","Chống nhiễu":"95% OFC Braided Shield"}',
    550000, NULL, NULL, N'/images/instruments/acc-fender-cable.jpg', N'electric', NULL, N'missing', 4.90, 84, 0, N'active'),

  -- [18] Hercules GS414B Plus Guitar Stand (ACC-STD-HRC)
  (18, 5, 12, N'Hercules GS414B Plus Guitar Stand', N'ACC-STD-HRC', N'hercules-gs414b-plus-stand',
    N'Chân đế treo đàn cao cấp với ngàm khóa trọng lực Auto Grip (AGS) tự động ôm chặt cần đàn an toàn tuyệt đối.',
    N'Hercules GS414B Plus trang bị đệm bọt SFF bảo vệ lớp sơn đàn, khóa nâng hạ độ cao một chạm và phụ kiện N.I.N.A tương thích nhiều kích cỡ cần.',
    N'{"Cơ chế khóa":"Auto Grip System (AGS)","Chiều cao":"950 - 1150 mm","Tải trọng tối đa":"15 kg","Tương thích":"Guitar, Bass, Ukulele, Violin"}',
    1150000, 1290000, 11, N'/images/instruments/acc-hercules-stand.jpg', N'acoustic', NULL, N'missing', 5.00, 116, 0, N'active'),

  -- [19] Roland DP-10 Damper Sustain Pedal (ACC-PDL-RLD)
  (19, 5, 4, N'Roland DP-10 Damper Sustain Pedal', N'ACC-PDL-RLD', N'roland-dp-10-sustain-pedal',
    N'Pedal vang piano chuyên nghiệp hỗ trợ nửa pedal (Half-Damper) kèm tấm đế cao su chống trượt sàn gỗ.',
    N'Roland DP-10 mang lại cảm giác đạp chân thực như pedal đại dương cầm, dây cáp dài 2.2m tiện lợi cho sân khấu và tương thích hầu hết piano điện.',
    N'{"Chế độ":"Continuous (Half-Damper) / Switch","Đế chống trượt":"Tấm cao su gập mở tích hợp","Chiều dài cáp":"2.2m (Jack 6.35mm)","Tương thích":"Roland FP Series & Piano điện"}',
    1290000, NULL, NULL, N'/images/instruments/acc-roland-dp10.jpg', N'digital_piano', NULL, N'missing', 4.90, 73, 0, N'active');
SET IDENTITY_INSERT dbo.[products] OFF;
GO

-- SEED 5: INVENTORY
INSERT INTO dbo.[inventory] ([product_id], [quantity]) VALUES
(1, 15), (2, 8),  (3, 5),  (4, 22), (5, 3),  (6, 2),  (7, 6),  (8, 30), (9, 2),  (10, 9),
(11, 12), (12, 7), (13, 4), (14, 85), (15, 42), (16, 54), (17, 36), (18, 19), (19, 24);
GO

-- SEED 6: VOUCHERS
SET IDENTITY_INSERT dbo.[vouchers] ON;
INSERT INTO dbo.[vouchers] ([id], [code], [discount_type], [discount_value], [min_order_value], [usage_limit], [used_count], [expires_at], [status]) VALUES
(1, N'MELODY10',    N'percentage', 10.00,     5000000.00,  100, 45, '2026-12-31 23:59:59', N'active'),
(2, N'WELCOME500K', N'fixed',      500000.00, 3000000.00,  50,  23, '2026-12-15 23:59:59', N'active'),
(3, N'GUITAR20',    N'percentage', 20.00,     10000000.00, 30,  30, '2026-11-30 23:59:59', N'inactive');
SET IDENTITY_INSERT dbo.[vouchers] OFF;
GO

-- SEED 7: ADDRESSES
SET IDENTITY_INSERT dbo.[addresses] ON;
INSERT INTO dbo.[addresses] ([id], [user_id], [recipient_name], [phone], [address], [is_default]) VALUES
(1, 3, N'Nguyễn Văn An',  N'0901234567', N'123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 1),
(2, 3, N'Nguyễn Văn An',  N'0907654321', N'456 Lê Lợi, Phường 6, Quận 3, TP. Hồ Chí Minh',            0),
(3, 4, N'Trần Minh Khoa', N'0912345678', N'88 Hai Bà Trưng, Quận 1, TP. Hồ Chí Minh',                 1),
(4, 5, N'Lê Thị Hương',   N'0923456789', N'25 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh',                  1),
(5, 6, N'Phạm Quốc Bảo',  N'0934567890', N'19 Trần Hưng Đạo, Quận Hoàn Kiếm, Hà Nội',                 1);
SET IDENTITY_INSERT dbo.[addresses] OFF;
GO

-- SEED 8: ORDERS
SET IDENTITY_INSERT dbo.[orders] ON;
INSERT INTO dbo.[orders] (
    [id], [user_id], [voucher_id], [total_amount], [discount_amount], [shipping_fee], [final_amount],
    [status], [payment_method], [payment_status], [shipping_address], [recipient_name], [recipient_phone], [note], [created_at]
) VALUES
(1001, 3, 2,    15570000, 500000,  0,     15070000, N'completed', N'cod',     N'paid',   N'123 Nguyễn Huệ, Q.1, TP.HCM',       N'Nguyễn Văn An',  N'0901234567', N'Giao giờ hành chính',                 '2026-11-21 10:15:00'),
(1002, 3, NULL, 18500000, 0,       0,     18500000, N'shipping',  N'bank_qr', N'paid',   N'123 Nguyễn Huệ, Q.1, TP.HCM',       N'Nguyễn Văn An',  N'0901234567', N'',                                    '2026-11-23 14:40:00'),
(1003, 3, NULL, 16900000, 0,       50000, 16950000, N'pending',   N'cod',     N'unpaid', N'456 Lê Lợi, Q.3, TP.HCM',           N'Nguyễn Văn An',  N'0901234567', N'Gọi trước khi giao',                  '2026-11-26 09:20:00'),
(1004, 4, 1,    58900000, 5890000, 0,     53010000, N'completed', N'bank_qr', N'paid',   N'88 Hai Bà Trưng, Q.1, TP.HCM',      N'Trần Minh Khoa', N'0912345678', N'Căn chỉnh action chuẩn trước khi giao', '2026-11-24 16:05:00'),
(1005, 5, NULL, 24500000, 0,       0,     24500000, N'completed', N'bank_qr', N'paid',   N'25 Lý Tự Trọng, Q.1, TP.HCM',       N'Lê Thị Hương',   N'0923456789', N'',                                    '2026-11-25 11:30:00'),
(1006, 6, NULL, 22500000, 0,       0,     22500000, N'pending',   N'cod',     N'unpaid', N'19 Trần Hưng Đạo, Hoàn Kiếm, Hà Nội', N'Phạm Quốc Bảo', N'0934567890', N'Đóng kiện gỗ chống sốc',              '2026-11-27 08:45:00');
SET IDENTITY_INSERT dbo.[orders] OFF;
GO

-- SEED 9: ORDER_ITEMS
INSERT INTO dbo.[order_items] ([order_id], [product_id], [quantity], [price]) VALUES
(1001, 1, 1, 3590000),
(1001, 4, 2, 5990000),
(1002, 2, 1, 18500000),
(1003, 3, 1, 16900000),
(1004, 6, 1, 58900000),
(1005, 7, 1, 24500000),
(1006, 5, 1, 22500000);
GO

-- SEED 10: FEEDBACKS
INSERT INTO dbo.[feedbacks] ([order_id], [product_id], [user_id], [rating], [comment], [created_at]) VALUES
(1004, 6, 4, 5, N'Âm thanh cực kỳ vang và ấm, xem 3D trước khi đặt rất ưng ý!',           '2026-11-24 19:00:00'),
(1005, 7, 5, 5, N'Đàn đẹp hoàn thiện tinh xảo, giao hàng đóng gói chống sốc rất kỹ.',     '2026-11-25 18:10:00'),
(1001, 1, 3, 5, N'Chất lượng chính hãng vượt mong đợi, nhân viên tư vấn tận tâm.',         '2026-11-22 12:00:00'),
(1002, 2, 3, 5, N'Pickup Alnico 5 cực kỳ sáng và trong, cầm rất vừa tay.',                 '2026-11-24 10:30:00'),
(1003, 3, 6, 5, N'Phím PHA-4 bấm nặng tay y như piano cơ, rất đáng tiền.',                 '2026-11-26 15:00:00');
GO

-- SEED 11: REPORTS
INSERT INTO dbo.[reports] ([order_id], [user_id], [issue_type], [description], [status], [created_at]) VALUES
(1002, 3, N'Hỗ trợ vận chuyển', N'Nhờ showroom cập nhật mã vận đơn giao hàng cho đơn #1002.', N'resolved', '2026-11-24 09:00:00');
GO

-- SEED 12: FAVORITES
INSERT INTO dbo.[favorites] ([user_id], [product_id]) VALUES
(3, 6),
(3, 2),
(3, 7),
(3, 3);
GO

-- SEED 13: CART_ITEMS
INSERT INTO dbo.[cart_items] ([user_id], [product_id], [quantity]) VALUES
(3, 1, 1),
(3, 4, 1);
GO

-- SEED 14: CONTACT_INQUIRIES
INSERT INTO dbo.[contact_inquiries] ([name], [email], [phone], [subject], [message], [status], [created_at]) VALUES
(N'Nguyễn Minh Hoàng', N'hoang.nguyen@email.com', N'0909123456', N'Đặt lịch thử đàn: Gibson Les Paul Standard 50s (GBS-LP50S)', N'[Lịch thử đàn: 2026-12-02 · 14:00 - 17:30] Tôi muốn thử trực tiếp mẫu Gibson Les Paul Standard 50s cùng ampli đèn tại phòng cách âm Quận 1.', N'new',     '2026-11-26 11:20:00'),
(N'Phạm Thảo Vy',      N'vy.pham@email.com',      N'0918456789', N'Tư vấn chọn nhạc cụ',                                         N'Mình mới bắt đầu học Piano cổ điển, nhờ showroom tư vấn giúp giữa Roland FP-30X và Yamaha PSR-E373 kèm pedal DP-10.',                           N'replied', '2026-11-25 16:40:00');
GO
  