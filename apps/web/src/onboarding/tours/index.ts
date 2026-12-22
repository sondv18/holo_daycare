// SPDX-License-Identifier: GPL-3.0-or-later
// Nội dung các tour của HOLO Daycare. Chỉ là dữ liệu: câu tiếng Việt gốc (dịch ở ../i18n.ts) + tên data-tour.
// Thêm tour mới: viết một TourDef, thêm vào TOURS, gắn data-tour="..." vào JSX của màn tương ứng,
// thêm bản dịch tiếng Anh vào ../i18n.en.ts. onboarding.test.ts tự kiểm tra selector có trong mã nguồn.
// Quyền (perms) lấy theo menu ở components/Layout.tsx và MATRIX ở packages/shared/src/roles.ts.
import type { ChecklistItemDef, JourneyDef, TourDef } from '../types.ts';

const welcome: TourDef = {
  id: 'welcome',
  title: 'Chào mừng đến HOLO Daycare',
  screen: 'Tổng quan',
  summary: 'Làm quen menu, ngôn ngữ và danh sách việc cần làm.',
  routes: ['/dashboard'],
  steps: [
    {
      route: '/dashboard',
      title: 'Chào mừng đến HOLO Daycare',
      body: 'Hướng dẫn sẽ đi lần lượt qua các màn chính của trung tâm bán trú. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.',
    },
    {
      target: ['nav-main', 'nav-mobile-menu'],
      title: 'Menu chính',
      body: 'Điểm danh, đưa đón, nhóm, trẻ, suất ăn, phí bán trú... Bạn chỉ thấy các màn mà tài khoản được phép dùng: giáo viên chỉ thấy nhóm mình, phụ xe chỉ thấy tuyến mình, nhà bếp chỉ thấy suất ăn.',
      side: 'right',
    },
    {
      target: 'lang-switch',
      optional: true,
      title: 'Tiếng Việt / English',
      body: 'Đổi ngôn ngữ giao diện ngay tại đây. Lưu riêng trên từng máy.',
      side: 'top',
    },
    {
      target: 'onb-checklist',
      route: '/dashboard',
      optional: true,
      title: 'Việc cần làm để bắt đầu',
      body: 'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu của trung tâm). Bấm một việc để được hướng dẫn từng bước.',
      side: 'bottom',
    },
    {
      target: 'onb-help',
      title: 'Cần trợ giúp?',
      body: 'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.',
      side: 'left',
    },
  ],
};

const centerInfo: TourDef = {
  id: 'center-info',
  title: 'Thông tin trung tâm',
  screen: 'Cài đặt trung tâm',
  summary: 'Tên, địa chỉ, giờ chốt suất ăn, giờ đón muộn, tài khoản nhận chuyển khoản.',
  routes: ['/settings'],
  perms: ['settings.manage'],
  steps: [
    {
      target: 'settings-shop',
      route: '/settings',
      title: 'Thông tin trung tâm',
      body: 'Điền tên, địa chỉ, số điện thoại và múi giờ. Các thông tin này hiện trên giao diện, phiếu thu và phiếu báo phí.',
      side: 'bottom',
    },
    {
      target: 'settings-policy',
      optional: true,
      title: 'Chính sách điểm danh, suất ăn, học bù, phí',
      body: 'Giờ chốt báo ăn, giờ đón muộn nhất và phí đón muộn, hạn học bù, hoàn tiền ăn khi báo nghỉ đúng hạn, các ngày trung tâm nghỉ.',
      side: 'top',
    },
    {
      target: 'settings-bank',
      optional: true,
      title: 'Tài khoản nhận chuyển khoản',
      body: 'Chọn ngân hàng và số tài khoản để phiếu thu và phiếu báo phí có mã VietQR: phụ huynh quét là chuyển đúng số tiền.',
      side: 'top',
    },
    {
      target: 'settings-save',
      title: 'Lưu thay đổi',
      body: 'Bấm "Lưu thay đổi" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi đã có số điện thoại hoặc địa chỉ.',
      side: 'bottom',
    },
  ],
};

const catalog: TourDef = {
  id: 'catalog',
  title: 'Danh mục',
  screen: 'Danh mục',
  summary: 'Năm học / kỳ hè, phụ phí, phòng và cơ sở.',
  routes: ['/catalog'],
  perms: ['catalog.manage'],
  steps: [
    {
      target: 'catalog-tabs',
      route: '/catalog',
      title: 'Năm học, phụ phí, phòng, cơ sở',
      body: 'Khai năm học hoặc kỳ hè trước (nhóm bán trú gắn với kỳ), rồi phụ phí (xe đưa đón, ăn xế...), phòng và cơ sở.',
      side: 'bottom',
    },
    {
      target: 'catalog-add',
      title: 'Thêm mới',
      body: 'Bấm "+ Thêm" để tạo mục theo thẻ đang mở.',
      side: 'bottom',
    },
    {
      target: 'catalog-list',
      optional: true,
      title: 'Danh sách',
      body: 'Bấm vào một dòng để sửa. Mục ngừng dùng thì tắt thay vì xóa, lịch sử vẫn giữ nguyên.',
      side: 'top',
    },
  ],
};

const staff: TourDef = {
  id: 'staff',
  title: 'Nhân sự',
  screen: 'Nhân sự',
  summary: 'Giáo viên, bảo mẫu, cấp dưỡng, phụ xe; tài khoản đăng nhập và vai trò.',
  routes: ['/staff'],
  perms: ['catalog.manage'],
  steps: [
    {
      target: 'staff-add',
      route: '/staff',
      title: 'Thêm nhân sự',
      body: 'Khai cô trông trẻ, bảo mẫu, cấp dưỡng, phụ xe với số điện thoại và lương cứng. Chỉ tạo tài khoản đăng nhập khi người đó cần dùng phần mềm, và chọn vai trò để giới hạn màn được xem.',
      side: 'bottom',
    },
    {
      target: 'staff-list',
      optional: true,
      title: 'Danh sách nhân sự',
      body: 'Bấm vào một người để sửa. Người nghỉ việc thì bỏ chọn Đang làm, lịch sử vẫn giữ. Phân cô vào nhóm ở màn Nhóm bán trú, phụ xe vào tuyến ở màn Đưa đón.',
      side: 'top',
    },
  ],
};

const classes: TourDef = {
  id: 'classes',
  title: 'Nhóm bán trú',
  screen: 'Nhóm bán trú',
  summary: 'Nhóm theo cấp và buổi (trưa, chiều, cả ngày), cô phụ trách, sĩ số.',
  routes: ['/classes'],
  perms: ['class.view'],
  steps: [
    {
      // Bước đầu màn bắt buộc (cả màn chỉ vẽ khi danh sách nhóm đã tải): nút Thêm nhóm có điều kiện đứng sau, để bấm ❓
      // lúc đang tải không bỏ sớm.
      target: 'classes-filter',
      route: '/classes',
      title: 'Lọc nhóm',
      body: 'Lọc theo năm học / kỳ, xem cả nhóm đã đóng khi cần.',
      side: 'bottom',
    },
    {
      target: 'classes-add',
      optional: true,
      title: 'Thêm nhóm',
      body: 'Mỗi nhóm thuộc một kỳ, một cấp (tiểu học, THCS) và có buổi trưa, chiều hoặc cả ngày. Chọn cô phụ trách và sĩ số tối đa.',
      side: 'bottom',
    },
    {
      target: 'classes-list',
      optional: true,
      title: 'Chi tiết nhóm',
      body: 'Bấm vào một nhóm để xem danh sách trẻ, sĩ số từng buổi và cô phụ trách. Giáo viên chỉ thấy nhóm mình.',
      side: 'top',
    },
  ],
};

const children: TourDef = {
  id: 'children',
  title: 'Trẻ và người đón',
  screen: 'Trẻ',
  summary: 'Hồ sơ trẻ, trường đang học, gói gửi, người được ủy quyền đón, sổ liên lạc.',
  routes: ['/children'],
  perms: ['child.view'],
  steps: [
    {
      // Bước đầu màn: ô lọc chỉ mang data-tour khi danh sách đã tải xong, nên bấm ❓ lúc đang tải vẫn chờ dữ liệu
      // rồi mới tính các bước có điều kiện (Thêm trẻ theo quyền, Hồ sơ trẻ khi có trẻ).
      target: 'children-filter',
      route: '/children',
      title: 'Tìm trẻ',
      body: 'Tìm theo tên, mã, trường hoặc tên / số điện thoại phụ huynh; lọc theo trạng thái và nhóm.',
      side: 'bottom',
    },
    {
      target: 'children-add',
      optional: true,
      title: 'Thêm trẻ',
      body: 'Nhập tên, trường và lớp đang học, gói gửi theo tháng hoặc theo buổi, các ngày gửi trong tuần, dị ứng và lưu ý sức khỏe.',
      side: 'bottom',
    },
    {
      target: 'children-list',
      optional: true,
      title: 'Hồ sơ trẻ',
      body: 'Bấm vào một trẻ để xếp nhóm, thêm người được ủy quyền đón (có ảnh, giấy tờ), báo nghỉ, xem điểm danh, ghi sổ liên lạc và cân nặng. Mỗi lần mở hồ sơ đều được ghi nhật ký.',
      side: 'top',
    },
  ],
};

const attendance: TourDef = {
  id: 'attendance',
  title: 'Điểm danh theo buổi',
  screen: 'Điểm danh',
  summary: 'Nhận trẻ, báo nghỉ, giao trẻ đúng người đón, nhận xét trong ngày.',
  routes: ['/attendance'],
  perms: ['attendance.mark'],
  steps: [
    {
      // Bước đầu màn: ô chọn nhóm chỉ mang data-tour khi đã tải danh sách điểm danh (hoặc chưa có nhóm nào),
      // nên bấm ❓ lúc đang tải vẫn chờ dữ liệu rồi mới tính hai bước có điều kiện phía sau.
      target: 'attendance-class',
      route: '/attendance',
      title: 'Chọn nhóm, buổi, ngày',
      body: 'Chọn nhóm và buổi (trưa / chiều). Danh sách gồm trẻ có lịch gửi hôm nay, kể cả trẻ học bù.',
      side: 'bottom',
    },
    {
      target: 'attendance-states',
      optional: true,
      title: 'Đếm theo trạng thái',
      body: 'Chưa đến, đã đến, đã về, nghỉ có báo, nghỉ không báo. Bấm một trạng thái để lọc.',
      side: 'bottom',
    },
    {
      target: 'attendance-list',
      optional: true,
      title: 'Nhận và giao trẻ',
      body: 'Bấm "Nhận" khi trẻ đến (từ trường, xe hoặc phụ huynh đưa). Bấm "Giao" khi về: chỉ giao cho người được ủy quyền, giao sai người bị chặn và ghi nhật ký. Trẻ có dị ứng có viền đỏ.',
      side: 'top',
    },
  ],
};

const transport: TourDef = {
  id: 'transport',
  title: 'Đưa đón bằng xe',
  screen: 'Đưa đón',
  summary: 'Chuyến hôm nay, lên / xuống xe, giao trẻ đúng người; tuyến và điểm dừng.',
  routes: ['/transport'],
  perms: ['trip.run'],
  steps: [
    {
      // Chỉ vào danh sách chuyến (có sau khi tải xong) để bước sau không bị tính là thiếu khi màn còn đang tải
      target: 'transport-trips',
      route: '/transport',
      title: 'Đưa đón bằng xe',
      body: 'Ba loại chuyến: đón ở trường về trung tâm, đưa về trường, đưa về nhà. Trẻ xuống xe ở trung tâm là đã nhận vào buổi; xuống xe ở nhà phải giao cho người được ủy quyền đón.',
      side: 'bottom',
    },
    {
      target: 'transport-tabs',
      optional: true,
      title: 'Chuyến hôm nay, tuyến xe',
      body: 'Thẻ Tuyến xe để tạo tuyến, điểm dừng, giờ chạy, phân phụ xe và gán trẻ vào tuyến.',
      side: 'bottom',
    },
    {
      target: 'transport-trips',
      title: 'Chạy chuyến',
      body: 'Lập chuyến rồi đánh dấu từng trẻ lên xe, xuống xe hoặc vắng. Phụ xe chỉ thấy tuyến được phân công.',
      side: 'top',
    },
  ],
};

const meals: TourDef = {
  id: 'meals',
  title: 'Suất ăn và dị ứng',
  screen: 'Suất ăn',
  summary: 'Số suất trưa / xế theo điểm danh, thực đơn tuần, cảnh báo dị ứng.',
  routes: ['/meals'],
  perms: ['meal.view'],
  steps: [
    {
      // Bước đầu màn: thẻ chỉ mang data-tour khi số suất hôm nay đã tải (chờ dữ liệu trước khi tính bước có điều kiện).
      target: 'meals-tabs',
      route: '/meals',
      title: 'Suất ăn trong ngày, thực đơn tuần',
      body: 'Nhà bếp xem số suất cần nấu; thẻ Thực đơn tuần để lập món và ghi chất gây dị ứng.',
      side: 'bottom',
    },
    {
      target: 'meals-total',
      optional: true,
      title: 'Tổng suất ăn',
      body: 'Số suất tính theo điểm danh và báo nghỉ trước giờ chốt, chia theo nhóm.',
      side: 'bottom',
    },
    {
      target: 'meals-allergy',
      optional: true,
      title: 'Cảnh báo dị ứng',
      body: 'Trẻ có dị ứng trùng với món trong ngày được nêu tên để bếp chuẩn bị món thay thế.',
      side: 'top',
    },
  ],
};

const fees: TourDef = {
  id: 'fees',
  title: 'Phí bán trú và công nợ',
  screen: 'Phí bán trú',
  summary: 'Công nợ, phiếu thu / hoàn, phiếu báo phí có VietQR, lập phí tháng.',
  routes: ['/fees'],
  perms: ['fee.view'],
  steps: [
    {
      target: 'fees-tabs',
      route: '/fees',
      title: 'Công nợ, phiếu thu, phiếu báo phí, lập phí tháng',
      body: 'Lập phí tháng tạo khoản phải thu cho gói tháng (thu trước) và gói buổi (tính theo buổi tháng trước). Phiếu báo phí in kèm mã VietQR để gửi phụ huynh.',
      side: 'bottom',
    },
    {
      target: 'fees-debts',
      title: 'Ai còn nợ',
      body: 'Tìm trẻ, xem tổng nợ. Thu tiền ở hồ sơ trẻ: tiền mặt hoặc chuyển khoản VietQR, in phiếu thu.',
      side: 'bottom',
    },
    {
      target: 'fees-export',
      title: 'Xuất Excel',
      body: 'Tải danh sách công nợ về máy để nhắc phụ huynh hoặc gửi kế toán.',
      side: 'left',
    },
  ],
};

const cash: TourDef = {
  id: 'cash',
  title: 'Thu chi và kiểm két',
  screen: 'Thu chi',
  summary: 'Sổ quỹ tiền mặt theo ngày, tiền chợ và các khoản chi khác, kiểm két cuối ngày.',
  routes: ['/cash'],
  perms: ['cash.manage'],
  steps: [
    {
      target: 'cash-book',
      route: '/cash',
      title: 'Sổ quỹ tiền mặt',
      body: 'Tiền mặt của phiếu thu phí bán trú và phiếu hoàn phí tự vào sổ. Tồn đầu lấy từ lần kiểm két trước, cộng thu, trừ chi ra tồn cuối dự kiến. Dòng dưới cùng là tiền chuyển khoản trong ngày để đối chiếu sao kê.',
      side: 'right',
    },
    {
      target: 'cash-day',
      title: 'Chọn ngày',
      body: 'Mặc định là hôm nay. Chọn ngày khác để xem lại sổ quỹ và phiếu thu chi của ngày đó.',
      side: 'bottom',
    },
    {
      target: 'cash-entry',
      title: 'Phiếu thu, phiếu chi khác',
      body: 'Ghi các khoản ngoài phí bán trú: bán đồng phục, tiền chợ cho bếp, mặt bằng, điện nước, đồ dùng, ứng lương. Chi nhóm Thực phẩm được báo cáo đem so với tiền ăn đã thu.',
      side: 'bottom',
    },
    {
      target: 'cash-count',
      title: 'Kiểm két cuối ngày',
      body: 'Đếm tiền mặt thật trong két và nhập vào, phần mềm báo khớp, thừa hay thiếu so với sổ. Số đếm được là tồn đầu của ngày hôm sau.',
      side: 'bottom',
    },
    {
      target: 'cash-entries',
      title: 'Phiếu thu chi trong ngày',
      body: 'Các phiếu đã ghi trong ngày, có người ghi và cách trả. Ghi nhầm thì xóa và ghi lại.',
      side: 'top',
    },
  ],
};

const payroll: TourDef = {
  id: 'payroll',
  title: 'Tiền lương',
  screen: 'Tiền lương',
  summary: 'Lương cứng chia theo ngày, thưởng, phạt, tạm ứng, chốt kỳ lương.',
  routes: ['/payroll'],
  steps: [
    {
      target: 'payroll-table',
      route: '/payroll',
      title: 'Lương từng người',
      body: 'Còn nhận = lương cứng + thưởng − phạt − tạm ứng. Lương cứng khai ở hồ sơ nhân sự và tự chia theo số ngày của kỳ. Cô, bếp, phụ xe chỉ thấy lương của mình.',
      side: 'top',
    },
    {
      target: 'payroll-period',
      title: 'Chọn kỳ',
      body: 'Chọn tháng này, tháng trước hoặc khoảng ngày tùy ý để xem lương.',
      side: 'bottom',
    },
    {
      target: 'payroll-actions',
      title: 'Điều chỉnh, in, xuất Excel',
      body: 'Quản lý ghi thưởng, phạt, tạm ứng cho từng người. In bảng hoặc tải Excel để trả lương. Cuối kỳ chủ trung tâm bấm Chốt kỳ: các khoản lương trong kỳ không sửa được nữa, muốn sửa phải mở chốt có lý do.',
      side: 'bottom',
    },
    {
      target: 'payroll-items',
      optional: true,
      title: 'Khoản điều chỉnh trong kỳ',
      body: 'Danh sách thưởng, phạt, tạm ứng đã ghi, có ngày và người ghi. Xóa được khi kỳ chưa chốt.',
      side: 'top',
    },
  ],
};

const reports: TourDef = {
  id: 'reports',
  title: 'Báo cáo',
  screen: 'Báo cáo',
  summary: 'Thực thu, sĩ số, chuyên cần, suất ăn, công nợ; in và xuất Excel.',
  routes: ['/dashboard'],
  perms: ['report.view'],
  steps: [
    {
      // Bước đầu màn: bộ lọc chỉ mang data-tour khi báo cáo đã tải (chờ dữ liệu trước khi tính bước có điều kiện).
      target: 'reports-filter',
      route: '/dashboard',
      title: 'Chọn kỳ báo cáo',
      body: 'Hôm nay, tuần này, tháng này, tháng trước hoặc khoảng ngày tùy ý.',
      side: 'bottom',
    },
    {
      target: 'reports-stats',
      optional: true,
      title: 'Số liệu chính',
      body: 'Đã thu, trẻ đang học, chuyên cần, công nợ, suất ăn, đón muộn. Bên dưới là thực thu theo ngày và sĩ số theo nhóm.',
      side: 'bottom',
    },
    {
      target: 'reports-export',
      title: 'In và xuất Excel',
      body: 'In báo cáo hoặc tải file Excel để lưu trữ, gửi kế toán.',
      side: 'left',
    },
  ],
};

export const TOURS: TourDef[] = [welcome, centerInfo, catalog, staff, classes, children, attendance, transport, meals, fees, cash, payroll, reports];

/**
 * Hành trình đầy đủ theo thứ tự nghiệp vụ trung tâm bán trú: cài đặt → danh mục, nhân sự (cô) → nhóm → trẻ, người đón
 * → điểm danh, đưa đón, suất ăn → phí bán trú → thu chi → tiền lương → báo cáo. Màn không có quyền thì tự bỏ qua
 * (giáo viên: Tổng quan → Nhóm → Trẻ → Điểm danh → Suất ăn → Tiền lương; phụ xe: Tổng quan → Đưa đón → Tiền lương;
 * bếp: Tổng quan → Suất ăn → Tiền lương).
 */
export const FULL_JOURNEY: JourneyDef = {
  id: 'journey-full',
  title: 'Hướng dẫn đầy đủ',
  summary: 'Đi lần lượt qua các màn chính, từ cài đặt trung tâm, nhân sự, nhóm, hồ sơ trẻ tới điểm danh, đưa đón, suất ăn, thu phí và xem báo cáo.',
  tourIds: ['welcome', 'center-info', 'catalog', 'staff', 'classes', 'children', 'attendance', 'transport', 'meals', 'fees', 'cash', 'payroll', 'reports'],
  autoStartRoles: ['owner'],
};
export const JOURNEYS: JourneyDef[] = [FULL_JOURNEY];

/** Checklist người mới (chỉ hiện cho chủ trung tâm, xem CHECKLIST_PERM). Mọi việc tính từ dữ liệu thật (facts.ts). */
export const CHECKLIST: ChecklistItemDef[] = [
  { id: 'center-info', title: 'Điền thông tin trung tâm', tourId: 'center-info', fact: 'centerInfo' },
  { id: 'school-year', title: 'Khai năm học hoặc kỳ hè', tourId: 'catalog', fact: 'hasYear' },
  { id: 'first-class', title: 'Tạo nhóm bán trú đầu tiên', tourId: 'classes', fact: 'hasClass' },
  { id: 'first-child', title: 'Xếp trẻ đầu tiên vào nhóm', tourId: 'children', fact: 'hasPlacedChild' },
  { id: 'attendance', title: 'Điểm danh buổi đầu tiên', tourId: 'attendance', fact: 'hasAttendance' },
  { id: 'first-payment', title: 'Thu phí bán trú đầu tiên', tourId: 'fees', fact: 'hasPayment' },
];

/** Quyền cần có để thấy checklist người mới (chủ trung tâm). */
export const CHECKLIST_PERM = 'settings.manage';
