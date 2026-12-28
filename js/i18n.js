// STEP 11 — Languages: Sinhala (si) and English (en). Add or fix words here.
// Key = the English text. If a word is missing here, the English text is shown.

const I18N = {
  en: {
    PRESENT: 'Present', LATE: 'Late', ABSENT: 'Absent', OFF: 'Off day', LEAVE: 'Leave', DUTY: 'Duty',
    ACTIVE: 'Active', INACTIVE: 'Inactive',
    P: 'P', L: 'L', A: 'A', O: 'O', LV: 'LV', h: 'h', m: 'm',
    'soon.ot': 'Staff request overtime; a manager approves or rejects it. Approved hours go to payroll.',
    'soon.leavebal': 'Annual, casual and medical leave entitlements and what is left this year.',
    'soon.payslips': 'Monthly payslips you can view and download as PDF.',
    'soon.leavereq': 'Apply for leave; a manager approves it and your balance updates.',
    'soon.pstaff': 'Add staff to payroll with basic salary, allowances, EPF/ETF and bank details.',
    'soon.paysetup': 'Pay rules: OT rate, late deductions, EPF / ETF, pay period.',
    'soon.sales': 'Record tests / services sold, daily totals and receipts.',
    'soon.expenses': 'Record lab expenses with category, receipt photo and approval.',
    'soon.inventory': 'Reagents and consumables: stock in / out, expiry dates and low-stock alerts.'
  },
  si: {
    // status
    PRESENT: 'පැමිණ ඇත', LATE: 'ප්‍රමාදයි', ABSENT: 'නොපැමිණි', OFF: 'විවේක දිනය', LEAVE: 'නිවාඩු', DUTY: 'රාජකාරි',
    ACTIVE: 'සක්‍රීය', INACTIVE: 'අක්‍රීය',
    P: 'පැ', L: 'ප්‍ර', A: 'නෝ', O: 'වි', LV: 'නි', h: 'පැ', m: 'මි',
    // menu
    'Home': 'මුල් පිටුව', 'Attendance': 'පැමිණීම', 'Profile': 'මගේ තොරතුරු', 'Payroll': 'වැටුප්', 'Admin': 'පරිපාලනය',
    'Sales': 'විකුණුම්', 'Expenses': 'වියදම්', 'Inventory': 'තොග',
    'Check In / Out': 'පැමිණීම / පිටවීම', 'Roster': 'රාජකාරි ලැයිස්තුව', 'Monthly View': 'මාසික දර්ශනය', 'Over Time': 'අතිකාල',
    'Reports': 'වාර්තා', 'My Attendance Summary': 'මගේ පැමිණීමේ සාරාංශය', 'Leave Balance': 'ඉතිරි නිවාඩු', 'Payslips': 'වැටුප් පත්‍රිකා',
    'Leave Request': 'නිවාඩු ඉල්ලීම', 'Account': 'ගිණුම', 'Staff': 'කාර්ය මණ්ඩලය', 'Pay Setup': 'වැටුප් සැකසුම', 'Payroll Staff': 'වැටුප් ලැබෙන කාර්ය මණ්ඩලය',
    'Lab Details': 'රසායනාගාර විස්තර', 'Staff Access': 'කාර්ය මණ්ඩල අවසර', 'Branches & Centers': 'ශාඛා සහ මධ්‍යස්ථාන', 'Lab Admins': 'පරිපාලකයින්',
    // features
    'See my roster': 'මගේ රාජකාරි බැලීම', 'Request duty change / swap': 'රාජකාරි වෙනස් කිරීම / හුවමාරු ඉල්ලීම',
    'Create / edit roster': 'රාජකාරි ලැයිස්තුව සැකසීම', 'Monthly view': 'මාසික දර්ශනය', 'Request overtime': 'අතිකාල ඉල්ලීම',
    'Approve overtime': 'අතිකාල අනුමත කිරීම', 'Attendance reports': 'පැමිණීමේ වාර්තා', 'Correct attendance': 'පැමිණීම නිවැරදි කිරීම',
    'My attendance summary': 'මගේ පැමිණීමේ සාරාංශය', 'Leave balance': 'ඉතිරි නිවාඩු', 'My payslips': 'මගේ වැටුප් පත්‍රිකා',
    'Leave request': 'නිවාඩු ඉල්ලීම', 'Approve leave': 'නිවාඩු අනුමත කිරීම', 'Payroll staff': 'වැටුප් කාර්ය මණ්ඩලය', 'Pay setup': 'වැටුප් සැකසුම',
    'Add / edit staff': 'කාර්ය මණ්ඩලය එක් කිරීම / සංස්කරණය', 'Set staff access': 'කාර්ය මණ්ඩල අවසර දීම',
    'Add / edit branches, centers & location': 'ශාඛා, මධ්‍යස්ථාන සහ ස්ථානය සැකසීම',
    // login / pin
    'Staff login': 'කාර්ය මණ්ඩල පිවිසුම', 'Phone number': 'දුරකථන අංකය', 'PIN': 'PIN අංකය', 'Log in': 'පිවිසෙන්න',
    'Set your own PIN': 'ඔබේම PIN අංකයක් සකසන්න', 'For security, change the PIN you were given.': 'ආරක්ෂාව සඳහා ඔබට ලැබුණු PIN අංකය වෙනස් කරන්න.',
    'Current PIN': 'දැනට ඇති PIN අංකය', 'New PIN (digits)': 'නව PIN අංකය (ඉලක්කම්)', 'Repeat new PIN': 'නව PIN අංකය නැවත',
    'Save PIN': 'PIN අංකය සුරකින්න', 'New PIN': 'නව PIN අංකය', 'New PINs do not match.': 'නව PIN අංක දෙක සමාන නැත.',
    'PIN changed': 'PIN අංකය වෙනස් කළා', 'Change PIN': 'PIN අංකය වෙනස් කරන්න', 'Log out': 'පිටවෙන්න', 'Language': 'භාෂාව',
    // welcome / home
    'Good morning': 'සුබ උදෑසනක්', 'Good afternoon': 'සුබ දහවලක්', 'Good evening': 'සුබ සන්ධ්‍යාවක්',
    'Welcome, {name}!': 'ආයුබෝවන්, {name}!', 'Continue': 'ඉදිරියට',
    'Check In': 'පැමිණීම සටහන් කරන්න', 'Check In again': 'නැවත පැමිණීම සටහන් කරන්න', 'Check Out': 'පිටවීම සටහන් කරන්න',
    'Check in': 'පැමිණි වේලාව', 'Check out': 'පිටවූ වේලාව', 'Worked today': 'අද වැඩ කළ කාලය', "Today's duty": 'අද රාජකාරිය',
    'Sessions': 'වාර', 'Not set': 'සකසා නැත', 'Getting your location…': 'ඔබගේ ස්ථානය ලබා ගනිමින්…', 'Checking…': 'පරීක්ෂා කරමින්…',
    'Checked in ✔': 'පැමිණීම සටහන් විය ✔', 'Checked out ✔': 'පිටවීම සටහන් විය ✔',
    'You are not linked to a branch yet. Ask your admin.': 'ඔබව තවම ශාඛාවකට සම්බන්ධ කර නැත. පරිපාලකගෙන් විමසන්න.',
    'Your location is checked only when you press the button. You must be inside the branch area.': 'ඔබගේ ස්ථානය පරීක්ෂා කරන්නේ බොත්තම එබූ විට පමණි. ඔබ ශාඛා භූමිය තුළ සිටිය යුතුය.',
    // common
    'Loading…': 'පූරණය වෙමින්…', 'Please wait…': 'රැඳී සිටින්න…', 'Save': 'සුරකින්න', 'Saved': 'සුරැකුණා', 'Cancel': 'අවලංගු කරන්න',
    'Edit': 'සංස්කරණය', 'Remove': 'ඉවත් කරන්න', 'Select…': 'තෝරන්න…', 'Yes': 'ඔව්', 'None': 'කිසිවක් නැත', 'All': 'සියල්ල',
    'all': 'සියල්ල', 'none': 'කිසිවක් නැත', 'Date': 'දිනය', 'Month': 'මාසය', 'Name': 'නම', 'Status': 'තත්වය', 'Note': 'සටහන',
    'In': 'පැමිණි', 'Out': 'පිටවූ', 'Worked': 'වැඩ කළ', 'Hours': 'පැය', 'Distance': 'දුර', 'Time': 'වේලාව', 'Type': 'වර්ගය',
    'Start': 'ආරම්භය', 'End': 'අවසානය', 'Reason': 'හේතුව', 'Show': 'පෙන්වන්න', 'Pending': 'බලාපොරොත්තුවෙන්', 'Phone': 'දුරකථනය',
    'No records.': 'වාර්තා නැත.', 'No staff.': 'කාර්ය මණ්ඩලය නැත.', 'No requests.': 'ඉල්ලීම් නැත.', 'Coming in the next update': 'ඊළඟ යාවත්කාලීනයේදී',
    'staff': 'කාර්ය මණ්ඩලය', 'Map': 'සිතියම', 'Location': 'ස්ථානය', 'Radius': 'අරය', 'Shift': 'වැඩ මුරය', 'Features': 'අවසර',
    // roster
    'My Duty': 'මගේ රාජකාරි', 'Planner': 'සැලසුම', 'Duty Times': 'රාජකාරි වේලාවන්', 'Requests': 'ඉල්ලීම්',
    'Duty': 'රාජකාරි', 'Day off': 'විවේක දිනය', 'Custom time': 'වෙනත් වේලාවක්', 'Duty time': 'රාජකාරි වේලාව', 'New duty': 'නව රාජකාරිය',
    'Request change': 'වෙනසක් ඉල්ලන්න', 'My requests': 'මගේ ඉල්ලීම්', 'Cancel request': 'ඉල්ලීම අවලංගු කරන්න',
    'Swap requests to you': 'ඔබට ලැබුණු හුවමාරු ඉල්ලීම්', 'Their duty': 'ඔවුන්ගේ රාජකාරිය', 'Your duty': 'ඔබගේ රාජකාරිය',
    'Accept': 'පිළිගන්න', 'Decline': 'ප්‍රතික්ෂේප කරන්න', 'Approve': 'අනුමත කරන්න', 'Reject': 'ප්‍රතික්ෂේප කරන්න',
    'Swap with {name}': '{name} සමඟ හුවමාරුව', 'What do you want?': 'ඔබට අවශ්‍ය කුමක්ද?',
    'Change my duty time / day off': 'මගේ රාජකාරි වේලාව / විවේක දිනය වෙනස් කිරීම', 'Swap duty with a colleague': 'සගයෙකු සමඟ රාජකාරි හුවමාරු කිරීම',
    'Colleague': 'සගයා', 'Choose a colleague.': 'සගයෙකු තෝරන්න.', 'Sent to your colleague': 'ඔබගේ සගයාට යැව්වා',
    'Request sent for approval': 'අනුමැතිය සඳහා ඉල්ලීම යැව්වා', 'Accepted. Waiting for manager approval.': 'පිළිගත්තා. කළමනාකරුගේ අනුමැතිය බලාපොරොත්තුවෙන්.',
    'Declined': 'ප්‍රතික්ෂේප කළා', 'Request cancelled': 'ඉල්ලීම අවලංගු කළා',
    'Waiting for colleague': 'සගයාගේ පිළිතුර බලාපොරොත්තුවෙන්', 'Waiting for approval': 'අනුමැතිය බලාපොරොත්තුවෙන්', 'Approved': 'අනුමතයි',
    'Rejected': 'ප්‍රතික්ෂේපයි', 'Colleague declined': 'සගයා ප්‍රතික්ෂේප කළා', 'Cancelled': 'අවලංගුයි',
    'Week starting': 'සතිය ආරම්භ දිනය', 'Copy to next week': 'ඊළඟ සතියට පිටපත් කරන්න',
    'Copy this week to next week? Only empty days are filled.': 'මෙම සතිය ඊළඟ සතියට පිටපත් කරන්නද? හිස් දින පමණක් පිරවේ.',
    '{n} duties copied': 'රාජකාරි {n}ක් පිටපත් කළා',
    'Tap a box to set duty. One day can have up to 3 duties (split duty), or Off / Leave.': 'රාජකාරිය සැකසීමට කොටුවක් ඔබන්න. එක් දිනකට රාජකාරි 3ක් දක්වා (කොටස් රාජකාරි), හෝ විවේක / නිවාඩු දිය හැක.',
    'Add duty times first (Duty Times tab).': 'පළමුව රාජකාරි වේලාවන් එක් කරන්න (රාජකාරි වේලාවන් ටැබය).',
    'This day': 'මෙම දිනය', 'Clear (no plan)': 'ඉවත් කරන්න (සැලසුමක් නැත)', 'Add another duty (split duty)': 'තවත් රාජකාරියක් (කොටස් රාජකාරි)',
    'Pick a duty time, or choose Custom time and type the times. Night duty: end time can be next morning.': 'රාජකාරි වේලාවක් තෝරන්න, නැතහොත් "වෙනත් වේලාවක්" තෝරා වේලාවන් ලියන්න. රාත්‍රී රාජකාරි: අවසන් වේලාව පසුදා උදෑසන විය හැක.',
    'Maximum 3 duties per day.': 'එක් දිනකට උපරිම රාජකාරි 3යි.', 'Add duty time': 'රාජකාරි වේලාවක් එක් කරන්න', 'No duty times yet.': 'තවම රාජකාරි වේලාවන් නැත.',
    'Set each duty time once (e.g. Morning 07:00–13:00). Then use it in the Planner.': 'එක් එක් රාජකාරි වේලාව එක් වරක් සකසන්න (උදා: උදෑසන 07:00–13:00). පසුව සැලසුමේදී භාවිත කරන්න.',
    'Colour': 'වර්ණය', 'All branches': 'සියලු ශාඛා', 'e.g. Morning': 'උදා: උදෑසන', 'Duty change requests': 'රාජකාරි වෙනස් කිරීමේ ඉල්ලීම්',
    'Reason for rejecting (optional)': 'ප්‍රතික්ෂේප කිරීමට හේතුව (අවශ්‍ය නම්)', 'Approved. Roster updated.': 'අනුමත කළා. රාජකාරි ලැයිස්තුව යාවත්කාලීන විය.',
    // reports / monthly / summary
    'All my branches': 'මගේ සියලු ශාඛා', 'Branch / Center': 'ශාඛාව / මධ්‍යස්ථානය', 'Edit attendance': 'පැමිණීම සංස්කරණය',
    'Reason (required)': 'හේතුව (අනිවාර්යයි)', 'e.g. forgot to check out': 'උදා: පිටවීම සටහන් කිරීමට අමතක විය',
    'This changes the first check-in of the day.': 'මෙය දිනයේ පළමු පැමිණීම වෙනස් කරයි.',
    'Days worked': 'වැඩ කළ දින', 'On time': 'නියමිත වේලාවට', 'Total hours': 'මුළු පැය', 'Avg. check-in': 'සාමාන්‍ය පැමිණීම', 'Daily records': 'දෛනික වාර්තා',
    // lab details
    'Shown on the login page and at the top of the app.': 'පිවිසුම් පිටුවේ සහ ඇප් එකේ ඉහළින් පෙන්වයි.', 'Choose logo': 'ලාංඡනය තෝරන්න',
    'Remove logo': 'ලාංඡනය ඉවත් කරන්න', 'Laboratory name': 'රසායනාගාරයේ නම', 'Address': 'ලිපිනය', 'Telephone': 'දුරකථන අංකය', 'Email': 'ඊමේල්',
    'Welcome message after login (optional)': 'පිවිසීමෙන් පසු සාදර පණිවිඩය (අවශ්‍ය නම්)', 'e.g. Have a great day at work!': 'උදා: ඔබට සුබ දවසක්!',
    'Could not read this image.': 'මෙම රූපය කියවිය නොහැක.',
    // staff / admins / access
    'Add staff': 'කාර්ය මණ්ඩලයට එක් කරන්න', 'Phone linked': 'දුරකථනය සම්බන්ධයි', 'Not yet': 'තවම නැත', 'Reset PIN': 'PIN අංකය යළි සකසන්න',
    'Reset phone': 'දුරකථනය යළි සකසන්න', 'No staff yet.': 'තවම කාර්ය මණ්ඩලය නැත.', 'Full name': 'සම්පූර්ණ නම',
    'Phone number (used to log in)': 'දුරකථන අංකය (පිවිසීමට)', 'Starting PIN (staff must change it)': 'ආරම්භක PIN අංකය (කාර්ය මණ්ඩලය වෙනස් කළ යුතුය)',
    'Use this when {name} forgot their PIN. Give them the new PIN; they must change it at next login.': '{name}ට PIN අංකය අමතක වූ විට මෙය භාවිත කරන්න. නව PIN අංකය ඔවුන්ට දෙන්න; ඊළඟ පිවිසුමේදී ඔවුන් එය වෙනස් කළ යුතුය.',
    'New temporary PIN': 'නව තාවකාලික PIN අංකය', 'PIN reset. New PIN: {pin}': 'PIN අංකය යළි සැකසුණා. නව PIN: {pin}',
    "Reset {name}'s phone? The old phone stops working. The NEXT phone they log in with becomes their only phone.": '{name}ගේ දුරකථනය යළි සකසන්නද? පැරණි දුරකථනය ක්‍රියා නොකරයි. ඊළඟට පිවිසෙන දුරකථනය ඔවුන්ගේ එකම දුරකථනය වේ.',
    'Phone reset': 'දුරකථනය යළි සැකසුණා', 'Add branch / center': 'ශාඛාවක් / මධ්‍යස්ථානයක් එක් කරන්න', 'Branch': 'ශාඛාව',
    'Collecting center': 'සාම්පල එකතු කිරීමේ මධ්‍යස්ථානය', 'Add your first branch.': 'ඔබගේ පළමු ශාඛාව එක් කරන්න.', 'e.g. Kandy Branch': 'උදා: මහනුවර ශාඛාව',
    'Latitude': 'අක්ෂාංශය', 'Longitude': 'දේශාංශය', 'Use my current location (stand inside the branch / center)': 'මගේ වත්මන් ස්ථානය භාවිත කරන්න (ශාඛාව / මධ්‍යස්ථානය තුළ සිට)',
    'Allowed radius (meters)': 'අවසර ඇති අරය (මීටර්)', 'Shift start': 'වැඩ ආරම්භය', 'Shift end': 'වැඩ අවසානය', 'Late after (grace min)': 'ප්‍රමාද ලෙස සලකන්නේ (මිනිත්තු)',
    'Location set (accuracy ±{m} m).': 'ස්ථානය සැකසුණා (නිරවද්‍යතාව ±{m} m).',
    'Add admin': 'පරිපාලකයෙකු එක් කරන්න', 'Add Lab Admin': 'පරිපාලකයෙකු එක් කරන්න', 'Manages': 'කළමනාකරණය කරන්නේ', 'Personal only': 'පුද්ගලික පමණි',
    'No admins yet.': 'තවම පරිපාලකයින් නැත.', 'Own branch (for their own attendance)': 'තමන්ගේ ශාඛාව (තමන්ගේ පැමිණීම සඳහා)',
    'What can this admin use?': 'මෙම පරිපාලකට භාවිත කළ හැක්කේ මොනවාද?', "Which branches' staff can they access?": 'කුමන ශාඛාවල කාර්ය මණ්ඩලයටද ප්‍රවේශය?',
    '…and/or these individual staff': '…සහ/හෝ මෙම කාර්ය මණ්ඩල සාමාජිකයින්', 'Starting PIN (admin must change it)': 'ආරම්භක PIN අංකය (පරිපාලක වෙනස් කළ යුතුය)',
    'No features you can give.': 'ඔබට දිය හැකි අවසර නැත.', 'Staff access': 'කාර්ය මණ්ඩල අවසර',
    'Choose a staff member, then tick what they can use.': 'කාර්ය මණ්ඩල සාමාජිකයෙකු තෝරා, ඔවුන්ට භාවිත කළ හැකි දේ සලකුණු කරන්න.',
    'You can only give features that you have yourself.': 'ඔබට දිය හැක්කේ ඔබ සතු අවසර පමණි.', 'Staff member': 'කාර්ය මණ්ඩල සාමාජිකයා',
    'Save access for {name}': '{name}ගේ අවසර සුරකින්න', 'Overview': 'දළ විශ්ලේෂණය', 'Access saved': 'අවසර සුරැකුණා',
    'No staff yet. Add staff in Admin › Staff first.': 'තවම කාර්ය මණ්ඩලය නැත. පළමුව පරිපාලනය › කාර්ය මණ්ඩලය තුළ එක් කරන්න.',
    // roles
    'Super Admin': 'ප්‍රධාන පරිපාලක', 'Lab Admin': 'පරිපාලක',
    // coming soon
    'soon.ot': 'කාර්ය මණ්ඩලය අතිකාල ඉල්ලයි; කළමනාකරු අනුමත හෝ ප්‍රතික්ෂේප කරයි. අනුමත පැය වැටුපට එකතු වේ.',
    'soon.leavebal': 'වාර්ෂික, අනියම් සහ වෛද්‍ය නිවාඩු සහ මේ වසරේ ඉතිරි ප්‍රමාණය.',
    'soon.payslips': 'මාසික වැටුප් පත්‍රිකා බැලීම සහ PDF ලෙස බාගත කිරීම.',
    'soon.leavereq': 'නිවාඩු ඉල්ලන්න; කළමනාකරු අනුමත කළ විට ඉතිරි නිවාඩු යාවත්කාලීන වේ.',
    'soon.pstaff': 'මූලික වැටුප, දීමනා, EPF/ETF සහ බැංකු විස්තර සමඟ වැටුප් ලේඛනයට එක් කිරීම.',
    'soon.paysetup': 'වැටුප් නීති: අතිකාල අනුපාතය, ප්‍රමාද අඩුකිරීම්, EPF / ETF, වැටුප් කාලය.',
    'soon.sales': 'විකුණූ පරීක්ෂණ / සේවා, දෛනික එකතුව සහ රිසිට්පත්.',
    'soon.expenses': 'කාණ්ඩය, රිසිට්පත් ඡායාරූපය සහ අනුමැතිය සමඟ වියදම් සටහන් කිරීම.',
    'soon.inventory': 'රසායන ද්‍රව්‍ය සහ පරිභෝජන ද්‍රව්‍ය: තොග ඇතුළු / පිටවීම, කල් ඉකුත් දින සහ අඩු තොග අනතුරු ඇඟවීම්.'
  }
};

// Messages from the server (English) -> Sinhala. Patterns may contain (…) parts that are kept.
const SERVER_SI = [
  [/^Wrong phone number or PIN\.$/, 'දුරකථන අංකය හෝ PIN අංකය වැරදියි.'],
  [/^Enter phone number and PIN\.$/, 'දුරකථන අංකය සහ PIN අංකය ඇතුළත් කරන්න.'],
  [/^Too many wrong PINs\. Try again after (.+)\.$/, 'වැරදි PIN වැඩියි. $1 න් පසු නැවත උත්සාහ කරන්න.'],
  [/^Your account is inactive\. Contact your admin\.$/, 'ඔබගේ ගිණුම අක්‍රීයයි. පරිපාලකට කතා කරන්න.'],
  [/^This account is registered to another phone\. Ask your admin to reset your phone\.$/, 'මෙම ගිණුම වෙනත් දුරකථනයකට ලියාපදිංචි කර ඇත. ඔබගේ දුරකථනය යළි සැකසීමට පරිපාලකගෙන් ඉල්ලන්න.'],
  [/^Phone not identified\. Reload the page and try again\.$/, 'දුරකථනය හඳුනාගත නොහැක. පිටුව නැවත පූරණය කර උත්සාහ කරන්න.'],
  [/^Phone changed since login\. Please log out and log in again\.$/, 'පිවිසීමෙන් පසු දුරකථනය වෙනස් වී ඇත. පිටවී නැවත පිවිසෙන්න.'],
  [/^Your branch is not set up\. Contact your admin\.$/, 'ඔබගේ ශාඛාව සකසා නැත. පරිපාලකට කතා කරන්න.'],
  [/^Location not received\. Turn on GPS and allow location\.$/, 'ස්ථානය ලැබුණේ නැත. GPS සක්‍රීය කර ස්ථාන අවසරය දෙන්න.'],
  [/^GPS signal is weak \((\d+) m\)\..*$/, 'GPS සංඥාව දුර්වලයි ($1 m). ජනේලයක් අසලට හෝ එළියට ගොස් නැවත උත්සාහ කරන්න.'],
  [/^You are (\d+) m from (.+)\. You must be within (\d+) m\.$/, 'ඔබ $2 සිට මීටර් $1ක් දුරින්. ඔබ මීටර් $3ක් ඇතුළත සිටිය යුතුය.'],
  [/^You have already checked in\. Check out first\.$/, 'ඔබ දැනටමත් පැමිණීම සටහන් කර ඇත. පළමුව පිටවීම සටහන් කරන්න.'],
  [/^You have not checked in yet\.$/, 'ඔබ තවම පැමිණීම සටහන් කර නැත.'],
  [/^You do not have permission for this\.$/, 'ඔබට මේ සඳහා අවසර නැත.'],
  [/^Only the Super Admin can do this\.$/, 'මෙය කළ හැක්කේ ප්‍රධාන පරිපාලකට පමණි.'],
  [/^Current PIN is wrong\.$/, 'දැනට ඇති PIN අංකය වැරදියි.'],
  [/^New PIN must be different\.$/, 'නව PIN අංකය වෙනස් විය යුතුය.'],
  [/^PIN must be (\d+)-12 digits\.$/, 'PIN අංකය ඉලක්කම් $1-12ක් විය යුතුය.'],
  [/^Please change your PIN first\.$/, 'පළමුව ඔබගේ PIN අංකය වෙනස් කරන්න.'],
  [/^Server is busy\. Please try again\.$/, 'සේවාදායකය කාර්යබහුලයි. නැවත උත්සාහ කරන්න.'],
  [/^Choose today or a future date\.$/, 'අද හෝ ඉදිරි දිනයක් තෝරන්න.'],
  [/^Enter a reason\.$/, 'හේතුවක් ඇතුළත් කරන්න.'],
  [/^You already have a pending request for this day\.$/, 'මෙම දිනය සඳහා ඔබට දැනටමත් ඉල්ලීමක් ඇත.'],
  [/^Choose a colleague from your branch\.$/, 'ඔබගේ ශාඛාවෙන් සගයෙකු තෝරන්න.'],
  [/^Nobody has a duty on this day to swap\.$/, 'මෙම දිනයේ හුවමාරු කිරීමට රාජකාරියක් නැත.'],
  [/^Each duty needs a start and end time\.$/, 'සෑම රාජකාරියකටම ආරම්භක සහ අවසන් වේලාවක් අවශ්‍යයි.'],
  [/^Duty times overlap\. Check the times\.$/, 'රාජකාරි වේලාවන් එකිනෙක හා ගැටේ. වේලාවන් පරීක්ෂා කරන්න.'],
  [/^Maximum (\d+) duties per day\.$/, 'එක් දිනකට උපරිම රාජකාරි $1යි.'],
  [/^Request not found\.$/, 'ඉල්ලීම හමු නොවීය.'],
  [/^This request is not waiting for approval\.$/, 'මෙම ඉල්ලීම අනුමැතිය බලාපොරොත්තුවෙන් නැත.'],
  [/^You cannot manage this user\.$/, 'ඔබට මෙම පරිශීලකයා කළමනාකරණය කළ නොහැක.'],
  [/^You cannot reset this PIN\.$/, 'ඔබට මෙම PIN අංකය යළි සැකසිය නොහැක.'],
  [/^This phone number is already used by (.+)\.$/, 'මෙම දුරකථන අංකය දැනටමත් $1 භාවිත කරයි.'],
  [/^Enter a valid phone number\.$/, 'නිවැරදි දුරකථන අංකයක් ඇතුළත් කරන්න.'],
  [/^Enter the laboratory name\.$/, 'රසායනාගාරයේ නම ඇතුළත් කරන්න.'],
  [/^Logo is too large\. Use a smaller image\.$/, 'ලාංඡනය විශාල වැඩියි. කුඩා රූපයක් භාවිත කරන්න.'],
  [/^Enter a reason for the change\.$/, 'වෙනස් කිරීමට හේතුවක් ඇතුළත් කරන්න.'],
  [/^Your login expired\. Please log in again\.$/, 'ඔබගේ පිවිසුම කල් ඉකුත් විය. නැවත පිවිසෙන්න.'],
  [/^No internet connection or server not reachable\.$/, 'අන්තර්ජාල සම්බන්ධතාවක් නැත හෝ සේවාදායකයට ළඟා විය නොහැක.'],
  [/^Location permission denied\..*$/, 'ස්ථාන අවසරය ප්‍රතික්ෂේප විය. බ්‍රවුසර සැකසුම් තුළ මෙම වෙබ් අඩවියට ස්ථාන අවසරය දෙන්න.'],
  [/^Location not available\..*$/, 'ස්ථානය ලබාගත නොහැක. දුරකථනයේ GPS / Location සක්‍රීය කරන්න.'],
  [/^Location timed out\..*$/, 'ස්ථානය ලබාගැනීම කල් ඉකුත් විය. ජනේලයක් අසලට හෝ එළියට ගොස් නැවත උත්සාහ කරන්න.']
];

function getLang() { try { return localStorage.getItem('lm_lang') || 'si'; } catch (e) { return 'si'; } }
function setLang(l) { try { localStorage.setItem('lm_lang', l); } catch (e) {} document.documentElement.lang = l; }
function locale() { return getLang() === 'si' ? 'si-LK' : 'en-GB'; }

/** Translate. t('Welcome, {name}!', { name: 'Nimal' }) */
function t(key, vars) {
  const lang = getLang();
  let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  if (vars) Object.keys(vars).forEach(k => (s = s.split('{' + k + '}').join(vars[k])));
  return s;
}

/** Translate a message that came from the server. */
function tServer(text) {
  if (getLang() !== 'si') return text;
  for (const [re, si] of SERVER_SI) if (re.test(text)) return text.replace(re, si);
  return text;
}

/** Translate fixed text in index.html (elements with data-i18n). */
function applyStatic() {
  document.documentElement.lang = getLang();
  document.querySelectorAll('[data-i18n]').forEach(el => (el.textContent = t(el.dataset.i18n)));
}
