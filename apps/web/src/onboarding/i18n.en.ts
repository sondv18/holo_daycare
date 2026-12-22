// SPDX-License-Identifier: GPL-3.0-or-later
// Bản dịch tiếng Anh của module Hướng dẫn. Khóa = câu tiếng Việt gốc (như packages/shared/src/i18n/en).
// Để riêng trong module để chép sang app HOLO khác chỉ cần chép cả thư mục onboarding/.
const en: Record<string, string> = {
  // Giao diện chung
  'Hướng dẫn': 'Guide',
  'Hướng dẫn màn này': 'Guide for this screen',
  'Tiếp': 'Next',
  'Trước': 'Back',
  'Xong': 'Done',
  'Đóng': 'Close',
  'Bước {current}/{total}': 'Step {current}/{total}',
  'Xem': 'Start',
  'Xem lại': 'Replay',
  'Đã xem': 'Viewed',
  'Có cập nhật': 'Updated',
  'Mới': 'New',
  'Tất cả hướng dẫn': 'All guides',
  'Hướng dẫn từng bước': 'Step-by-step guides',
  'Bấm "Xem" để được chỉ từng bước ngay trên màn hình. Chỉ liệt kê các màn tài khoản của bạn được dùng.':
    'Click "Start" for an on-screen walkthrough. Only screens your account can use are listed.',
  'Hiện lại hướng dẫn cho người mới': 'Show beginner guides again',
  'Đã bật lại hướng dẫn cho người mới.': 'Beginner guides are back on.',
  'Bật hướng dẫn và mẹo trên màn hình': 'Show on-screen guides and tips',
  'Tắt thì không tự hiện hướng dẫn, ẩn nút ❓ và danh sách việc cần làm. Lưu riêng trên máy này cho tài khoản của bạn.':
    'When off, guides no longer start on their own and the ❓ button and to-do list are hidden. Saved on this device for your account.',
  'Hướng dẫn đang tắt. Bật lại để dùng nút ❓ và danh sách việc cần làm.': 'Guides are turned off. Turn them on to use the ❓ button and the to-do list.',
  'Hướng dẫn đã bị tắt khi đóng gói phần mềm.': 'Guides were disabled when this build was made.',
  'Hướng dẫn nhanh (văn bản)': 'Quick guide (text)',
  'Bản hướng dẫn dạng chữ hiện có bằng tiếng Việt.': 'The text guide is currently available in Vietnamese only.',
  'Không mở được hướng dẫn trên màn này.': 'Could not open the guide on this screen.',
  'Màn này chưa có hướng dẫn từng bước. Xem tất cả hướng dẫn?': 'This screen has no walkthrough yet. See all guides?',
  // Checklist
  'Việc cần làm để bắt đầu': 'Getting started',
  'Bấm một việc để được hướng dẫn từng bước.': 'Click a task for a step-by-step walkthrough.',
  '{done}/{total} việc': '{done}/{total} tasks',
  'Thu gọn': 'Collapse',
  'Mở rộng': 'Expand',
  'Ẩn': 'Hide',
  'Hiện danh sách việc cần làm': 'Show the to-do list',
  'Đã ẩn danh sách việc cần làm. Mở lại ở trang Hướng dẫn.': 'To-do list hidden. Reopen it from the Guide page.',
  'Tuyệt vời! Bạn đã hoàn thành các bước bắt đầu.': 'Great! You have finished getting started.',
  'Điền thông tin trung tâm': 'Fill in centre details',
  'Khai năm học hoặc kỳ hè': 'Add a school year or summer term',
  'Tạo nhóm bán trú đầu tiên': 'Create your first care group',
  'Xếp trẻ đầu tiên vào nhóm': 'Place your first child in a group',
  'Điểm danh buổi đầu tiên': 'Take attendance for the first session',
  'Thu phí bán trú đầu tiên': 'Collect the first care fee',
  // Tour: Chào mừng
  'Chào mừng đến HOLO Daycare': 'Welcome to HOLO Daycare',
  'Làm quen menu, ngôn ngữ và danh sách việc cần làm.': 'Get to know the menu, languages and the to-do list.',
  'Hướng dẫn sẽ đi lần lượt qua các màn chính của trung tâm bán trú. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.':
    'This guide walks through the main screens of your after-school centre. Click "Next" to continue or "Skip" to stop; reopen and continue any time from Guide.',
  'Menu chính': 'Main menu',
  'Điểm danh, đưa đón, nhóm, trẻ, suất ăn, phí bán trú... Bạn chỉ thấy các màn mà tài khoản được phép dùng: giáo viên chỉ thấy nhóm mình, phụ xe chỉ thấy tuyến mình, nhà bếp chỉ thấy suất ăn.':
    'Attendance, transport, groups, children, meals, care fees... You only see the screens your account may use: teachers see their own groups, bus assistants their own routes, the kitchen only meals.',
  'Tiếng Việt / English': 'Vietnamese / English',
  'Đổi ngôn ngữ giao diện ngay tại đây. Lưu riêng trên từng máy.': 'Switch the interface language here. Saved separately on each device.',
  'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu của trung tâm). Bấm một việc để được hướng dẫn từng bước.':
    'Six tasks that tick themselves off as you complete them (based on your centre\'s data). Click a task for a step-by-step walkthrough.',
  'Cần trợ giúp?': 'Need help?',
  'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.':
    'The ❓ button in the corner opens the guide from the current screen to the end, or just this screen. The Guide page in the menu lets you replay everything or continue where you left off.',
  // Tour: Cài đặt trung tâm
  'Thông tin trung tâm': 'Centre details',
  'Cài đặt trung tâm': 'Centre settings',
  'Tên, địa chỉ, giờ chốt suất ăn, giờ đón muộn, tài khoản nhận chuyển khoản.': 'Name, address, meal cut-off, late pick-up time, bank account for transfers.',
  'Điền tên, địa chỉ, số điện thoại và múi giờ. Các thông tin này hiện trên giao diện, phiếu thu và phiếu báo phí.':
    'Enter the name, address, phone number and time zone. They appear in the app, on receipts and on fee notices.',
  'Chính sách điểm danh, suất ăn, học bù, phí': 'Attendance, meal, make-up and fee policy',
  'Giờ chốt báo ăn, giờ đón muộn nhất và phí đón muộn, hạn học bù, hoàn tiền ăn khi báo nghỉ đúng hạn, các ngày trung tâm nghỉ.':
    'Meal cut-off time, latest pick-up time and late fee, make-up deadline, meal refunds for absences reported in time, centre closing days.',
  'Tài khoản nhận chuyển khoản': 'Bank account for transfers',
  'Chọn ngân hàng và số tài khoản để phiếu thu và phiếu báo phí có mã VietQR: phụ huynh quét là chuyển đúng số tiền.':
    'Choose the bank and account number so receipts and fee notices carry a VietQR code: parents scan it to transfer the exact amount.',
  'Lưu thay đổi': 'Save changes',
  'Bấm "Lưu thay đổi" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi đã có số điện thoại hoặc địa chỉ.':
    'Click "Save changes" after editing. This task ticks itself off once a phone number or address is filled in.',
  // Tour: Danh mục
  'Danh mục': 'Catalog',
  'Năm học / kỳ hè, phụ phí, phòng và cơ sở.': 'School years / summer terms, extra fees, rooms and sites.',
  'Năm học, phụ phí, phòng, cơ sở': 'School years, extra fees, rooms, sites',
  'Khai năm học hoặc kỳ hè trước (nhóm bán trú gắn với kỳ), rồi phụ phí (xe đưa đón, ăn xế...), phòng và cơ sở.':
    'Add the school year or summer term first (care groups belong to a term), then extra fees (bus, afternoon snack...), rooms and sites.',
  'Thêm mới': 'Add new',
  'Bấm "+ Thêm" để tạo mục theo thẻ đang mở.': 'Click "+ Add" to create an item in the open tab.',
  'Danh sách': 'List',
  'Bấm vào một dòng để sửa. Mục ngừng dùng thì tắt thay vì xóa, lịch sử vẫn giữ nguyên.': 'Click a row to edit. Turn off items you no longer use instead of deleting them; history stays intact.',
  // Tour: Nhân sự
  'Nhân sự': 'Staff',
  'Giáo viên, bảo mẫu, cấp dưỡng, phụ xe; tài khoản đăng nhập và vai trò.': 'Teachers, carers, cooks, bus assistants; login accounts and roles.',
  'Thêm nhân sự': 'Add staff',
  'Khai cô trông trẻ, bảo mẫu, cấp dưỡng, phụ xe với số điện thoại và lương cứng. Chỉ tạo tài khoản đăng nhập khi người đó cần dùng phần mềm, và chọn vai trò để giới hạn màn được xem.':
    'Add teachers, carers, cooks and bus assistants with their phone numbers and base pay. Create a login only for people who need the software, and pick a role to limit what they can see.',
  'Danh sách nhân sự': 'Staff list',
  'Bấm vào một người để sửa. Người nghỉ việc thì bỏ chọn Đang làm, lịch sử vẫn giữ. Phân cô vào nhóm ở màn Nhóm bán trú, phụ xe vào tuyến ở màn Đưa đón.':
    'Click a person to edit. When someone leaves, untick Active; history is kept. Assign teachers to groups on Care groups and bus assistants to routes on Transport.',
  // Tour: Nhóm bán trú
  'Nhóm bán trú': 'Care groups',
  'Nhóm theo cấp và buổi (trưa, chiều, cả ngày), cô phụ trách, sĩ số.': 'Groups by school level and session (lunch, afternoon, full day), lead teacher, size.',
  'Thêm nhóm': 'Add a group',
  'Mỗi nhóm thuộc một kỳ, một cấp (tiểu học, THCS) và có buổi trưa, chiều hoặc cả ngày. Chọn cô phụ trách và sĩ số tối đa.':
    'Each group belongs to a term and a level (primary, lower secondary) and runs at lunch, in the afternoon or all day. Choose the lead teacher and maximum size.',
  'Lọc nhóm': 'Filter groups',
  'Lọc theo năm học / kỳ, xem cả nhóm đã đóng khi cần.': 'Filter by school year / term; show closed groups when needed.',
  'Chi tiết nhóm': 'Group details',
  'Bấm vào một nhóm để xem danh sách trẻ, sĩ số từng buổi và cô phụ trách. Giáo viên chỉ thấy nhóm mình.':
    'Click a group to see its children, size per session and lead teacher. Teachers only see their own groups.',
  // Tour: Trẻ
  'Trẻ và người đón': 'Children and pick-up persons',
  'Trẻ': 'Children',
  'Hồ sơ trẻ, trường đang học, gói gửi, người được ủy quyền đón, sổ liên lạc.': 'Child records, current school, care plan, authorised pick-up persons, daily notes.',
  'Thêm trẻ': 'Add a child',
  'Nhập tên, trường và lớp đang học, gói gửi theo tháng hoặc theo buổi, các ngày gửi trong tuần, dị ứng và lưu ý sức khỏe.':
    'Enter the name, school and class, a monthly or per-session plan, the weekdays in care, allergies and health notes.',
  'Tìm trẻ': 'Find a child',
  'Tìm theo tên, mã, trường hoặc tên / số điện thoại phụ huynh; lọc theo trạng thái và nhóm.': 'Search by name, code, school or parent name / phone; filter by status and group.',
  'Hồ sơ trẻ': 'Child record',
  'Bấm vào một trẻ để xếp nhóm, thêm người được ủy quyền đón (có ảnh, giấy tờ), báo nghỉ, xem điểm danh, ghi sổ liên lạc và cân nặng. Mỗi lần mở hồ sơ đều được ghi nhật ký.':
    'Click a child to place them in a group, add authorised pick-up persons (with photo and ID), report absences, view attendance, write daily notes and record weight. Every time a record is opened it is logged.',
  // Tour: Điểm danh
  'Điểm danh theo buổi': 'Attendance by session',
  'Điểm danh': 'Attendance',
  'Nhận trẻ, báo nghỉ, giao trẻ đúng người đón, nhận xét trong ngày.': 'Check children in, record absences, hand them over to the right person, daily remarks.',
  'Chọn nhóm, buổi, ngày': 'Pick group, session, date',
  'Chọn nhóm và buổi (trưa / chiều). Danh sách gồm trẻ có lịch gửi hôm nay, kể cả trẻ học bù.': 'Choose the group and session (lunch / afternoon). The list shows children scheduled today, including make-up sessions.',
  'Đếm theo trạng thái': 'Counts by status',
  'Chưa đến, đã đến, đã về, nghỉ có báo, nghỉ không báo. Bấm một trạng thái để lọc.': 'Not arrived, present, gone home, reported absent, unreported absence. Click a status to filter.',
  'Nhận và giao trẻ': 'Check in and hand over',
  'Bấm "Nhận" khi trẻ đến (từ trường, xe hoặc phụ huynh đưa). Bấm "Giao" khi về: chỉ giao cho người được ủy quyền, giao sai người bị chặn và ghi nhật ký. Trẻ có dị ứng có viền đỏ.':
    'Click "Check in" when a child arrives (from school, the bus or a parent). Click "Hand over" at home time: only authorised persons are accepted; a wrong person is blocked and logged. Children with allergies have a red outline.',
  // Tour: Đưa đón
  'Đưa đón bằng xe': 'Bus transport',
  'Đưa đón': 'Transport',
  'Chuyến hôm nay, lên / xuống xe, giao trẻ đúng người; tuyến và điểm dừng.': 'Today\'s trips, boarding / drop-off, handing children to the right person; routes and stops.',
  'Ba loại chuyến: đón ở trường về trung tâm, đưa về trường, đưa về nhà. Trẻ xuống xe ở trung tâm là đã nhận vào buổi; xuống xe ở nhà phải giao cho người được ủy quyền đón.':
    'Three kinds of trip: school to centre, back to school, and home. Getting off at the centre checks the child in; getting off at home requires an authorised pick-up person.',
  'Chuyến hôm nay, tuyến xe': 'Today\'s trips, routes',
  'Thẻ Tuyến xe để tạo tuyến, điểm dừng, giờ chạy, phân phụ xe và gán trẻ vào tuyến.': 'The Routes tab creates routes, stops and times, assigns bus assistants and adds children to routes.',
  'Chạy chuyến': 'Run a trip',
  'Lập chuyến rồi đánh dấu từng trẻ lên xe, xuống xe hoặc vắng. Phụ xe chỉ thấy tuyến được phân công.': 'Start a trip, then mark each child as boarded, dropped off or absent. Bus assistants only see their assigned routes.',
  // Tour: Suất ăn
  'Suất ăn và dị ứng': 'Meals and allergies',
  'Suất ăn': 'Meals',
  'Số suất trưa / xế theo điểm danh, thực đơn tuần, cảnh báo dị ứng.': 'Lunch / snack counts from attendance, weekly menu, allergy alerts.',
  'Suất ăn trong ngày, thực đơn tuần': 'Daily meals, weekly menu',
  'Nhà bếp xem số suất cần nấu; thẻ Thực đơn tuần để lập món và ghi chất gây dị ứng.': 'The kitchen sees how many meals to cook; the Weekly menu tab lists dishes and their allergens.',
  'Tổng suất ăn': 'Total meals',
  'Số suất tính theo điểm danh và báo nghỉ trước giờ chốt, chia theo nhóm.': 'Counted from attendance and absences reported before the cut-off, split by group.',
  'Cảnh báo dị ứng': 'Allergy alerts',
  'Trẻ có dị ứng trùng với món trong ngày được nêu tên để bếp chuẩn bị món thay thế.': 'Children whose allergies match today\'s dishes are named so the kitchen can prepare an alternative.',
  // Tour: Phí bán trú
  'Phí bán trú và công nợ': 'Care fees and balances',
  'Phí bán trú': 'Care fees',
  'Công nợ, phiếu thu / hoàn, phiếu báo phí có VietQR, lập phí tháng.': 'Balances, receipts / refunds, fee notices with VietQR, monthly billing.',
  'Công nợ, phiếu thu, phiếu báo phí, lập phí tháng': 'Balances, receipts, fee notices, monthly billing',
  'Lập phí tháng tạo khoản phải thu cho gói tháng (thu trước) và gói buổi (tính theo buổi tháng trước). Phiếu báo phí in kèm mã VietQR để gửi phụ huynh.':
    'Monthly billing creates charges for monthly plans (paid in advance) and per-session plans (based on last month\'s sessions). Fee notices print with a VietQR code to send to parents.',
  'Ai còn nợ': 'Who still owes',
  'Tìm trẻ, xem tổng nợ. Thu tiền ở hồ sơ trẻ: tiền mặt hoặc chuyển khoản VietQR, in phiếu thu.': 'Find a child and see the total owed. Collect payments on the child record: cash or VietQR transfer, then print a receipt.',
  'Xuất Excel': 'Export to Excel',
  'Tải danh sách công nợ về máy để nhắc phụ huynh hoặc gửi kế toán.': 'Download the balance list to remind parents or send to your accountant.',
  // Tour: Thu chi, Tiền lương
  'Thu chi và kiểm két': 'Cash book and till count',
  'Thu chi': 'Cash book',
  'Sổ quỹ tiền mặt theo ngày, tiền chợ và các khoản chi khác, kiểm két cuối ngày.': 'Daily cash book, grocery money and other expenses, end-of-day till count.',
  'Sổ quỹ tiền mặt': 'Cash book',
  'Tiền mặt của phiếu thu phí bán trú và phiếu hoàn phí tự vào sổ. Tồn đầu lấy từ lần kiểm két trước, cộng thu, trừ chi ra tồn cuối dự kiến. Dòng dưới cùng là tiền chuyển khoản trong ngày để đối chiếu sao kê.':
    'Cash from day-care fee receipts and refunds is recorded automatically. Opening balance comes from the last till count; add income, subtract expenses to get the expected closing balance. The bottom line shows the day\'s transfers to match against your bank statement.',
  'Chọn ngày': 'Pick a day',
  'Mặc định là hôm nay. Chọn ngày khác để xem lại sổ quỹ và phiếu thu chi của ngày đó.':
    'Today by default. Pick another day to review its cash book and entries.',
  'Phiếu thu, phiếu chi khác': 'Other income and expenses',
  'Ghi các khoản ngoài phí bán trú: bán đồng phục, tiền chợ cho bếp, mặt bằng, điện nước, đồ dùng, ứng lương. Chi nhóm Thực phẩm được báo cáo đem so với tiền ăn đã thu.':
    'Record anything besides day-care fees: uniform sales, groceries for the kitchen, rent, utilities, supplies, salary advances. Spending in the Food group is compared with meal fees collected in the reports.',
  'Kiểm két cuối ngày': 'End-of-day till count',
  'Đếm tiền mặt thật trong két và nhập vào, phần mềm báo khớp, thừa hay thiếu so với sổ. Số đếm được là tồn đầu của ngày hôm sau.':
    'Count the actual cash in the till and enter it; the software shows whether it matches, is over or short against the book. The counted amount becomes the next day\'s opening balance.',
  'Phiếu thu chi trong ngày': 'Today\'s entries',
  'Các phiếu đã ghi trong ngày, có người ghi và cách trả. Ghi nhầm thì xóa và ghi lại.':
    'Entries recorded for the day, with who recorded them and the payment method. Delete and re-enter a mistake.',
  'Tiền lương': 'Payroll',
  'Lương cứng chia theo ngày, thưởng, phạt, tạm ứng, chốt kỳ lương.': 'Base salary prorated by day, bonuses, penalties, advances, closing a pay period.',
  'Chọn kỳ': 'Pick a period',
  'Chọn tháng này, tháng trước hoặc khoảng ngày tùy ý để xem lương.': 'Choose this month, last month or any date range to see payroll.',
  'Lương từng người': 'Pay per person',
  'Còn nhận = lương cứng + thưởng − phạt − tạm ứng. Lương cứng khai ở hồ sơ nhân sự và tự chia theo số ngày của kỳ. Cô, bếp, phụ xe chỉ thấy lương của mình.':
    'Net pay = base salary + bonuses − penalties − advances. Base salary is set in the staff record and prorated by the days in the period. Caregivers, kitchen staff and drivers only see their own pay.',
  'Điều chỉnh, in, xuất Excel': 'Adjust, print, export',
  'Quản lý ghi thưởng, phạt, tạm ứng cho từng người. In bảng hoặc tải Excel để trả lương. Cuối kỳ chủ trung tâm bấm Chốt kỳ: các khoản lương trong kỳ không sửa được nữa, muốn sửa phải mở chốt có lý do.':
    'Managers record bonuses, penalties and advances per person. Print the table or download Excel to pay staff. At period end the owner clicks Close period: pay items in the period are locked; reopening requires a reason.',
  'Khoản điều chỉnh trong kỳ': 'Adjustments this period',
  'Danh sách thưởng, phạt, tạm ứng đã ghi, có ngày và người ghi. Xóa được khi kỳ chưa chốt.':
    'Bonuses, penalties and advances recorded, with date and who recorded them. Can be deleted while the period is open.',
  // Tour: Báo cáo
  'Báo cáo': 'Reports',
  'Thực thu, sĩ số, chuyên cần, suất ăn, công nợ; in và xuất Excel.': 'Collections, enrolment, attendance, meals, balances; print and export to Excel.',
  'Chọn kỳ báo cáo': 'Pick a period',
  'Hôm nay, tuần này, tháng này, tháng trước hoặc khoảng ngày tùy ý.': 'Today, this week, this month, last month or any date range.',
  'Số liệu chính': 'Key figures',
  'Đã thu, trẻ đang học, chuyên cần, công nợ, suất ăn, đón muộn. Bên dưới là thực thu theo ngày và sĩ số theo nhóm.':
    'Collected, children enrolled, attendance, balances, meals, late pick-ups. Below: daily collections and size by group.',
  'In và xuất Excel': 'Print and export',
  'In báo cáo hoặc tải file Excel để lưu trữ, gửi kế toán.': 'Print the report or download an Excel file to keep or send to your accountant.',
  'Có gì mới': "What's new",
  // Hành trình
  'Hướng dẫn đầy đủ': 'Complete walkthrough',
  'Đi lần lượt qua các màn chính, từ cài đặt trung tâm, nhân sự, nhóm, hồ sơ trẻ tới điểm danh, đưa đón, suất ăn, thu phí và xem báo cáo.':
    'Goes through the main screens in order: centre settings, staff, groups and child records, then attendance, transport, meals, fee collection and reports.',
  'Tổng quan': 'Overview',
  'Tiếp: {screen} →': 'Next: {screen} →',
  'Màn {screen}/{screens} · Bước {current}/{total}': 'Screen {screen}/{screens} · Step {current}/{total}',
  'Bỏ qua': 'Skip',
  'Dừng hướng dẫn': 'Stop the guide',
  'Xem toàn bộ từ đầu': 'Start from the beginning',
  'Tiếp tục từ chỗ dừng': 'Continue where you left off',
  'Đang dừng ở: {screen}': 'Stopped at: {screen}',
  'Từ màn này đến hết': 'From this screen to the end',
  'Chỉ màn này': 'This screen only',
  'Hướng dẫn theo từng màn': 'Guides by screen',
  'Xem lại một màn riêng lẻ.': 'Replay a single screen.',
  'Chạy liền mạch qua {n} màn; màn tài khoản của bạn không dùng sẽ tự bỏ qua.': 'Runs through {n} screens in one go; screens your account cannot use are skipped.',
};

export default en;
