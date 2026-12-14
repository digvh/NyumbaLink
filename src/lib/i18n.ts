export type Lang = 'en' | 'sw';

/**
 * Comprehensive English -> Kiswahili UI dictionary used across all NyumbaLink pages.
 * Keys are matched both case-sensitively and case-insensitively (with punctuation/whitespace preserved).
 */
export const EN_TO_SW: Record<string, string> = {
  // Brand & Navigation
  'Find Property': 'Tafuta Nyumba',
  'NyumbaRide': 'NyumbaRide',
  'Land for Sale': 'Viwanja & Ardhi',
  'About Us': 'Kuhusu Sisi',
  'Contact': 'Wasiliana',
  'Contact Us': 'Wasiliana Nasi',
  'Login': 'Ingia',
  'Sign In': 'Ingia',
  'Sign in': 'Ingia',
  'Sign Up': 'Jisajili',
  'Get Started': 'Anza Sasa',
  'Dashboard': 'Dashibodi',
  'List Property': 'Tangaza Nyumba',
  'List Your Property': 'Tangaza Nyumba Yako',
  'List Property Free': 'Tangaza Bure',
  'Sign out': 'Ondoka',
  'Logout': 'Ondoka',
  'Open menu': 'Fungua menyu',
  'Close menu': 'Funga menyu',
  'Saved homes': 'Zilizohifadhiwa',
  'Saved Homes': 'Nyumba Zilizohifadhiwa',
  'Toggle language': 'Badili lugha',
  'Change language': 'Badili lugha',
  'Toggle theme': 'Badili muonekano',

  // Dashboard Sidebar & Roles
  'Super Admin': 'Msimamizi Mkuu',
  'Admin Overview': 'Muhtasari wa Msimamizi',
  'Overview': 'Muhtasari',
  'Verifications': 'Uthibitishaji',
  'Driver Portal': 'Tovuti ya Dereva',
  'Settings': 'Mipangilio',
  'My Listings': 'Matangazo Yangu',
  'Bookings': 'Oda za Malazi',
  'My Bookings': 'Oda Zangu',
  'My Payments': 'Malipo Yangu',
  'Payments': 'Malipo',
  'Rent Reminders': 'Vikumbusho vya Kodi',
  'My Rent & Pay': 'Kodi Yangu & Lipa',
  'Messages': 'Ujumbe',
  'AI Co-Pilot & Marketing': 'Msaidizi wa AI & Masoko',
  'Users': 'Watumiaji',
  'Listings': 'Matangazo',
  'Reports': 'Ripoti',
  'Revenue': 'Mapato',
  'Favorites': 'Pendwa',
  'GUEST': 'MGENI',
  'OWNER': 'MMILIKI',
  'ADMIN': 'MSIMAMIZI',
  'SUPER_ADMIN': 'MSIMAMIZI MKUU',

  // Home Page
  '#1 Property Platform in Tanzania': 'Jukwaa #1 la Nyumba na Ardhi Tanzania',
  'Find Your': 'Pata',
  'Perfect Home': 'Nyumba Bora',
  'in Tanzania': 'nchini Tanzania',
  'Discover hotels, lodges, self-contained rooms, and prime land across Tanzania with real-time availability and direct owner contact.':
    'Gundua hoteli, nyumba za kulala wageni, vyumba vya kujitegemea, na viwanja bora kote Tanzania kwa upatikanaji wa moja kwa moja na mawasiliano ya wamiliki.',
  'Enter location, area, or landmark...': 'Weka eneo, mtaa, au alama maarufu...',
  'Search title, city, or region...': 'Tafuta jina, jiji, au mkoa...',
  'Search': 'Tafuta',
  'All Properties': 'Nyumba Zote',
  'All': 'Zote',
  'Hotels': 'Hoteli',
  'Lodges': 'Loji',
  'Self-Contained': 'Vyumba vya Kujitegemea',
  'Rooms': 'Vyumba',
  'Bars': 'Baa',
  'Restaurants': 'Migahawa',
  'Land': 'Ardhi / Viwanja',
  'Properties': 'Nyumba',
  'Happy Users': 'Watumiaji Wenye Furaha',
  'Cities': 'Miji',
  'Top Picks in': 'Chaguo Bora katika',
  'Your City': 'Jiji Lako',
  'Curated selection of the best hotels, lodges, rooms, and land near you':
    'Chaguo bora la hoteli, loji, vyumba, na viwanja karibu nawe',
  'Browse by': 'Vinjari kwa',
  'Category': 'Aina',
  "Find exactly what you're looking for with our curated categories":
    'Pata unachotafuta kwa urahisi kupitia makundi yetu yaliyopangwa',
  'Featured': 'Zilizopendekezwa',
  'Featured Listings': 'Matangazo Maalum',
  'Handpicked properties for you': 'Nyumba zilizochaguliwa kwa umakini kwa ajili yako',
  'View All': 'Tazama Zote',
  'Why Choose': 'Kwa Nini Uchague',
  "We're revolutionizing property search in Tanzania with cutting-edge technology":
    'Tunaboresha utafutaji wa nyumba na ardhi Tanzania kwa teknolojia ya kisasa',
  'Verified Listings': 'Matangazo Yaliyothibitishwa',
  'Every property is verified to ensure authenticity':
    'Kila nyumba inahakikiwa ili kuhakikisha uhalisia wake',
  'Real-Time Search': 'Utafutaji wa Papo Hapo',
  'Find properties near you with GPS-powered search':
    'Pata nyumba karibu nawe kwa utafutaji wa GPS',
  'Trusted Reviews': 'Maoni ya Kuaminika',
  'Real reviews from verified tenants and guests':
    'Maoni halisi kutoka kwa wapangaji na wageni waliothibitishwa',
  'Direct Owner Contact': 'Mawasiliano ya Moja kwa Moja',
  'No brokers, no markups, just direct deals':
    'Hakuna madalali wala nyongeza ya bei, ni makubaliano ya moja kwa moja',
  'How It': 'Jinsi',
  'Works': 'Inavyofanya Kazi',
  'Get started in three simple steps': 'Anza kwa hatua tatu rahisi',
  'Explore': 'Chunguza',
  'Connect': 'Wasiliana',
  'Enter your location and browse properties near you':
    'Weka eneo lako na uangalie nyumba zilizo karibu nawe',
  'View photos, floor plans, and 360° virtual tours':
    'Tazama picha, ramani za vyumba, na ziara za digrii 360',
  'Contact owners directly via WhatsApp or phone':
    'Wasiliana na wamiliki moja kwa moja kwa WhatsApp au simu',
  'Ready to List Your Property?': 'Uko Tayari Kutangaza Nyumba Yako?',
  'Join thousands of property owners on NyumbaLink and reach millions of potential tenants':
    'Jiunge na maelfu ya wamiliki kwenye NyumbaLink na uwafikie mamilioni ya wapangaji',
  'Browse Properties': 'Vinjari Nyumba',
  'Your area:': 'Eneo lako:',
  'Previous city': 'Jiji lililopita',
  'Next city': 'Jiji lijalo',

  // Footer & Static Pages
  'Quick Links': 'Viungo vya Haraka',
  'Support': 'Msaada',
  'Help Center': 'Kituo cha Msaada',
  'Privacy Policy': 'Sera ya Faragha',
  'Terms of Service': 'Masharti ya Huduma',
  'Get in Touch': 'Wasiliana Nasi',
  'Find verified hotels, lodges, self-contained rooms, and land across Tanzania. Direct contact with owners, zero broker fees.':
    'Pata hoteli, loji, vyumba vya kujitegemea, na viwanja vilivyothibitishwa Tanzania. Mawasiliano ya moja kwa moja na wamiliki, bila ada za dalali.',
  'Last updated: 2026': 'Ilisasishwa mwisho: 2026',
  'Policy': 'Sera',
  'How can we help?': 'Tunawezaje kukusaidia?',
  'Your name': 'Jina lako',
  'Name': 'Jina',
  'Phone': 'Simu',
  'Location': 'Mahali',
  'Touch': 'Mawasiliano',
  'Dar es Salaam, Tanzania': 'Dar es Salaam, Tanzania',

  // Search & Map
  'Filters': 'Vichujio',
  'Location:': 'Mahali:',
  'Use GPS': 'Tumia GPS',
  'Price Range': 'Kiwango cha Bei',
  'Street': 'Mtaa',
  'Satellite': 'Satelaiti',
  'Roads+': 'Barabara+',
  'Failed to load properties': 'Imeshindwa kupakia nyumba',
  'Retry': 'Jaribu Tena',
  'Back': 'Rudi',
  'Close': 'Funga',
  'Close directions': 'Funga maelekezo',
  'Drive': 'Gari',
  'Walk': 'Tembea',
  'Bike': 'Baiskeli',
  'You are here': 'Upo hapa',
  'Your driver': 'Dereva wako',
  'Start': 'Mwanzo',
  'Destination': 'Mwisho',
  'Destination not found': 'Mahali pa kwenda hapakupatikana',
  'Share ETA': 'Shiriki Muda wa Kufika',
  'View previously loaded map areas': 'Tazama maeneo ya ramani yaliyohifadhiwa awali',
  "Browse saved listings you've visited": 'Vinjari matangazo uliyoyatembelea awali',
  'Tap map to set exact location': 'Gusa ramani kuweka eneo kamili',
  'Exact street/ward (e.g. Sekei, Arusha)': 'Mtaa/kata kamili (mf. Sekei, Arusha)',
  'Pin': 'Weka Alama',
  'Tap Map': 'Gusa Ramani',
  'Set Area': 'Weka Eneo',
  'Locating...': 'Inatafuta...',
  'Radius:': 'Umbali:',
  'All TZ': 'TZ Yote',
  'Location access is off. Pick your city, type your street, or tap Pin to see nearby stays.':
    'Ruhusa ya eneo imezimwa. Chagua jiji lako, andika mtaa wako, au gusa Weka Alama kuona malazi ya karibu.',
  'All listings are verified by our team': 'Matangazo yote yanathibitishwa na timu yetu',
  '0% Dalali Fee': '0% Ada ya Dalali',
  'Verified Owners': 'Wamiliki Waliothibitishwa',
  'Active Listings': 'Matangazo Hai',
  'Active Cities': 'Miji Inayotumika',
  'Verified Stay': 'Mgeni Aliyethibitishwa',
  'LUKU Independent': 'LUKU Yake Pekee',
  'LUKU Shared': 'LUKU ya Kushirikiana',
  '24/7 Water': 'Maji Saa 24',
  'Borehole Tank': 'Maji ya Kisima / Tenki',
  'Fenced Compound': 'Uzio / Fensi',
  'Zero Viewing Fee': 'Hakuna Ada ya Kuona Nyumba',
  'Hati Miliki (Title Deed)': 'Hati Miliki',
  'Offer Letter': 'Barua ya Toleo (Offer)',
  'Sale Agreement': 'Mkataba wa Mauziano',
  'Surveyed Plot': 'Kiwanja Kilichopimwa',
  'Road Access': 'Barabara Inafika',
  'Electricity Nearby': 'Umeme Karibu',
  'Water Nearby': 'Maji Karibu',
  'NyumbaLink Buyer & Guest Protection': 'Ulinzi wa Mnunuzi & Mgeni wa NyumbaLink',

  // Listing Details, Reviews, 3D Building Selector & Booking
  'Book this property': 'Weka oda sasa',
  'Book Now': 'Weka Oda Sasa',
  'Check-in': 'Tarehe ya Kuingia',
  'Check-out': 'Tarehe ya Kutoka',
  'Guests': 'Wageni',
  'Total Price': 'Jumla ya Bei',
  'Service': 'Huduma',
  'Floors': 'Ghorofa',
  'Rooms / Floor': 'Vyumba / Ghorofa',
  'Floor #': 'Ghorofa #',
  'Room #': 'Chumba #',
  'Label': 'Lebo',
  'View': 'Mandhari',
  'City': 'Jiji',
  'Ocean/Sea': 'Bahari',
  'Mountain': 'Mlima',
  'Garden': 'Bustani',
  '3D Perspective Tilt': 'Muonekano wa 3D',
  'Ocean Suite': 'Chumba cha Bahari',
  'Optional': 'Hiari',
  'Report listing': 'Ripoti tangazo',
  'Reason:': 'Sababu:',
  'Add any other information that will help our team review this report...':
    'Ongeza taarifa zozote zitakazosaidia timu yetu kukagua ripoti hii...',
  'Delete photo': 'Futa picha',
  'Previous photo': 'Picha iliyopita',
  'Next photo': 'Picha ijayo',
  'Previous month': 'Mwezi uliopita',
  'Next month': 'Mwezi ujao',
  'Delete review': 'Futa maoni',
  'Write your reply...': 'Andika jibu lako...',
  'Cancel': 'Ghairi',
  'Save': 'Hifadhi',
  'Submit': 'Wasilisha',
  'Confirm': 'Thibitisha',
  'Share what you liked, what could be improved, and any tips for future guests...':
    'Shiriki ulichokipenda, kinachoweza kuboreshwa, na ushauri kwa wageni wajao...',
  'Direct Owner': 'Mmiliki Moja kwa Moja',
  'WhatsApp': 'WhatsApp',
  'Call Owner': 'Piga Simu kwa Mmiliki',
  'Verified': 'Imethibitishwa',
  'Bedrooms': 'Vyumba vya Kulala',
  'Bathrooms': 'Bafu',
  'Max guests': 'Wageni wa Juu',

  // NyumbaRide & Driver Portal
  'Pickup:': 'Mahali pa Kuchukulia:',
  'Dropoff:': 'Mahali pa Kushukia:',
  'Swap Pickup and Dropoff': 'Badilisha Mahali pa Kuanzia na Kushukia',
  'Where are you now? (e.g. Sekei, Kwa Mrombo...)': 'Upo wapi sasa? (mf. Sekei, Kwa Mrombo...)',
  'Where to? (e.g. Mount Meru Hotel, Tengeru, JRO...)': 'Unaenda wapi? (mf. Mount Meru Hotel, Tengeru, JRO...)',
  'Flight # (e.g. KQ426)': 'Namba ya Ndege (mf. KQ426)',
  'Receipt email (e.g. visitor@email.com)': 'Barua pepe ya risiti (mf. visitor@email.com)',
  'Vehicle:': 'Chombo:',
  'Fare:': 'Nauli:',
  'Rate your driver:': 'Kadiria dereva wako:',
  'Available Earnings': 'Salio Linaloweza Kutolewa',
  'Cash Commission Debt': 'Deni la Kamisheni ya Taslimu',
  'No open requests matching your vehicle right now.': 'Hakuna maombi ya safari yanayoendana na chombo chako kwa sasa.',
  'No trips accepted yet.': 'Hakuna safari zilizokubaliwa bado.',
  'Driving License #': 'Namba ya Leseni ya Udereva',
  'LATRA Permit # (optional)': 'Namba ya Kibali cha LATRA (hiari)',
  'Make/Model': 'Aina / Muundo wa Gari',
  'Plate (T 123 ABC)': 'Namba ya Gari (T 123 ABC)',
  'Color': 'Rangi',
  '4-digit Rider PIN': 'PIN ya Abiria (tarakimu 4)',
  'No driver applications yet.': 'Hakuna maombi ya madereva bado.',

  // Payments & Currencies
  'Method': 'Njia ya Malipo',
  'AzamPay': 'AzamPay',
  'Pesapal': 'Pesapal',
  'M-Pesa': 'M-Pesa',
  'Vodacom M-Pesa': 'Vodacom M-Pesa',
  'Airtel Money': 'Airtel Money',
  'Mixx by Yas (Tigo)': 'Mixx by Yas (Tigo)',
  'Mixx by Yas (Tigo Pesa)': 'Mixx by Yas (Tigo Pesa)',
  'Halopesa': 'HaloPesa',
  'HaloPesa': 'HaloPesa',
  'AzamPesa': 'AzamPesa',
  'Cash': 'Taslimu',
  'Verified Total Amount': 'Kiasi Kamili Kilichothibitishwa',
  'Protected by 256-bit encryption': 'Imelindwa kwa usimbaji wa biti 256',
  'Payout Method': 'Njia ya Kupokea Malipo',
  'Mobile Money (Tanzania)': 'Pesa kwa Simu (Tanzania)',
  'Bank Account': 'Akaunti ya Benki',
  'CRDB Bank': 'Benki ya CRDB',
  'NMB Bank': 'Benki ya NMB',
  'NBC Bank': 'Benki ya NBC',
  'Exim Bank': 'Benki ya Exim',
  'Other Bank': 'Benki Nyingine',
  'Account / Wallet Name': 'Jina la Akaunti / Mpokeaji',
  'Amount (TZS)': 'Kiasi (TZS)',
  'Reference Note (Optional)': 'Maelezo ya Kumbukumbu (Hiari)',
  'Available to Withdraw': 'Salio la Kutoa',
  'Total Net Earned': 'Jumla ya Mapato Halisi',
  'Pending Collections': 'Malipo Yanayosubiri',
  'Paid Out': 'Yaliyolipwa',
  'Earnings': 'Mapato',
  'No guest booking payments yet.': 'Hakuna malipo ya wageni bado.',
  'No withdrawal requests yet.': 'Hakuna maombi ya kutoa pesa bado.',
  'Verified Paid': 'Imethibitishwa Kulipwa',
  'Pending': 'Inasubiri',
  'Paid Plan': 'Mpango Uliolipwa',
  'Current Plan': 'Mpango wa Sasa',
  'Base Rate': 'Bei ya Msingi',
  'Recipient Security': 'Usalama wa Mpokeaji',

  // Auth & Profile
  'Welcome Back': 'Karibu Tena',
  'Sign in to continue to NyumbaLink': 'Ingia kuendelea kwenye NyumbaLink',
  'Email': 'Barua Pepe',
  'Email or Phone Number': 'Barua Pepe au Namba ya Simu',
  'Full Name': 'Jina Kamili',
  'Full Legal Name': 'Jina Kamili la Kisheria',
  'Phone Number': 'Namba ya Simu',
  'Password': 'Nenosiri',
  'Your password': 'Nenosiri lako',
  'Create a strong password': 'Tengeneza nenosiri imara',
  'Confirm Password': 'Thibitisha Nenosiri',
  'Re-enter your password': 'Andika tena nenosiri lako',
  'Re-enter new password': 'Andika tena nenosiri jipya',
  'Enter current password': 'Weka nenosiri la sasa',
  'Min 8 chars (A-Z, a-z, 0-9)': 'Herufi zisizopungua 8 (A-Z, a-z, 0-9)',
  'Remember me': 'Nikumbuke',
  'Forgot password?': 'Umesahau nenosiri?',
  'Forgot Password': 'Umesahau Nenosiri',
  'Verification Code': 'Msimbo wa Uthibitisho',
  'Enter your full name': 'Weka jina lako kamili',
  'Your full name': 'Jina lako kamili',
  'Your data is encrypted and never shared with third parties':
    'Taarifa zako zinalindwa kwa usiri mkubwa na hazishirikiwi na mtu mwingine',

  // Owner / Property Form & Dashboard
  'No listings yet': 'Hakuna matangazo bado',
  'Add Listing': 'Ongeza Tangazo',
  'List your first property to start earning.': 'Tangaza nyumba yako ya kwanza uanze kupata mapato.',
  'Pause': 'Simamisha',
  'Activate': 'Washa',
  'Active': 'Inapatikana',
  'Hidden / Inactive': 'Imefichwa / Haipo Hewani',
  'Unverified': 'Haijathibitishwa',
  'All Listings': 'Matangazo Yote',
  'Delete listing': 'Futa tangazo',
  'Delete': 'Futa',
  'Remove': 'Ondoa',
  'Total Views': 'Jumla ya Watazamaji',
  'Total': 'Jumla',
  'Property': 'Nyumba / Mali',
  'Price (TZS)': 'Bei (TZS)',
  'Details': 'Maelezo',
  'Photos': 'Picha',
  'Sale': 'Mauzo',
  'Select a region': 'Chagua mkoa',
  '3 clear photos': 'Picha 3 zilizo wazi',
  'or click to browse — max 10 MB each': 'au bofya kuchagua — isizidi MB 10 kwa picha',
  'Set as primary': 'Weka kuwa picha kuu',
  'Property Title': 'Jina la Nyumba / Tangazo',
  'e.g. Modern 2-bedroom apartment in Masaki': 'mf. Fleti ya kisasa yenye vyumba 2 Masaki',
  'Describe your property, what makes it special, nearby attractions...':
    'Elezea nyumba yako, sifa zake za kipekee, na vivutio vya karibu...',
  'City / Ward': 'Jiji / Kata',
  'Address': 'Anwani',
  'Street address (optional)': 'Anwani ya mtaa (hiari)',
  'Auto-filled from map/GPS': 'Imejazwa kiotomatiki kutoka ramani/GPS',
  'Not at the property? Type city, ward, or village (e.g. Njiro, Arusha or Mbezi Beach)':
    'Haupo eneo la nyumba? Andika jiji, kata, au kijiji (mf. Njiro, Arusha au Mbezi Beach)',
  'Latitude (Auto-filled)': 'Latitudo (Imejazwa kiotomatiki)',
  'Longitude (Auto-filled)': 'Longitudo (Imejazwa kiotomatiki)',
  'NIDA (National ID)': 'NIDA (Kitambulisho cha Taifa)',
  'Passport': 'Pasipoti',
  'Driver License': 'Leseni ya Udereva',
  'Voter ID': 'Kadi ya Mpiga Kura',
  'As on your ID': 'Kama ilivyo kwenye kitambulisho chako',
  'ID Number': 'Namba ya Kitambulisho',
  'Enter your ID number': 'Weka namba yako ya kitambulisho',
  'Business Name (optional)': 'Jina la Biashara (hiari)',
  'If listing as a company': 'Kama unatangaza kama kampuni',

  // Bookings & Notifications & Messages
  'No bookings received yet.': 'Hakuna oda zilizopokelewa bado.',
  'No bookings yet.': 'Hakuna oda bado.',
  'No rides yet.': 'Hakuna safari bado.',
  'Recent Property Bookings': 'Oda za Hivi Karibuni za Nyumba',
  'Recent NyumbaRide Trips': 'Safari za Hivi Karibuni za NyumbaRide',
  'Notifications': 'Arifa',
  'No notifications': 'Hakuna arifa',
  'Mark as read': 'Weka kuwa imesomwa',
  'No messages yet.': 'Hakuna ujumbe bado.',
  'Select a conversation to start chatting': 'Chagua mazungumzo kuanza kuwasiliana',
  'Type a message...': 'Andika ujumbe...',
  'From:': 'Kutoka:',
  'To:': 'Kwenda:',
  'Link': 'Kiungo',

  // Rent Reminders System
  'No rent payments recorded yet.': 'Hakuna malipo ya kodi yaliyorekodiwa bado.',
  'Expiration Date': 'Tarehe ya Mwisho wa Kodi',
  'Rent Amount': 'Kiasi cha Kodi',
  'Months': 'Miezi',
  'Years': 'Miaka',
  'Days': 'Siku',
  'Days (Custom)': 'Siku (Maalum)',
  'Duration': 'Muda',
  'Unit': 'Kipimo',
  'Status': 'Hali',
  'Failed': 'Imeshindwa',
  'No tenant leases match this filter.': 'Hakuna mikataba ya wapangaji inayoendana na kichujio hiki.',
  'Reminder Status': 'Hali ya Kikumbusho',
  'No reminders found for this status.': 'Hakuna vikumbusho vilivyopatikana kwa hali hii.',
  'Delivery Mode': 'Njia ya Kutuma',
  'Mode A: Fully Automatic (Send automatically at due time)':
    'Njia A: Kiotomatiki Kabisa (Tuma moja kwa moja muda ukifika)',
  'Mode B: Owner Approval (Queue in dashboard for approval)':
    'Njia B: Idhini ya Mmiliki (Weka kwenye dashibodi kuidhinishwa)',
  'Communication Tone': 'Mtindo wa Mawasiliano',
  'Friendly & Warm': 'Kirafiki & Ukarimu',
  'Professional & Formal': 'Kitaaluma & Heshima',
  'Firm Notice': 'Ilani Thabiti',
  'Language Mode': 'Mpangilio wa Lugha',
  "Match Each Tenant's Preferred Language": 'Fuata Lugha Anayopendelea Kila Mpangaji',
  'Always Swahili': 'Kiswahili Daima',
  'Always English': 'Kiingereza Daima',
  'Auto-match Swahili & English (Recommended)': 'Linganisha Kiswahili & Kiingereza Kiotomatiki (Inapendekezwa)',
  'Property Timezone': 'Saa za Eneo la Nyumba',
  'Preferred Send Hour (Local 0-23)': 'Saa Inayopendelewa ya Kutuma (0-23)',
  'Delivery Channels': 'Njia za Uwasilishaji',
  'Room / Floor Unit': 'Chumba / Ghorofa',
  'Whole property / Custom label': 'Nyumba nzima / Lebo maalum',
  'Apartment / Room Label': 'Jina la Fleti / Chumba',
  'Tenant Full Name': 'Jina Kamili la Mpangaji',
  'Tenant Phone (TZ)': 'Simu ya Mpangaji (TZ)',
  'Email (Optional)': 'Barua Pepe (Hiari)',
  'Preferred Language': 'Lugha Inayopendelewa',
  'Paid Rental Duration Preset': 'Muda wa Kodi Uliolipwa',
  'Currency': 'Sarafu',
  'Initial Payment': 'Malipo ya Kwanza',
  'Reminder Channels for Tenant': 'Njia za Vikumbusho kwa Mpangaji',
  'Record Rent Payment / Renewal': 'Rekodi Malipo / Kuhuisha Kodi',
  'Edit Reminder Message': 'Hariri Ujumbe wa Kikumbusho',
  'Reschedule Reminder': 'Panga Upya Tarehe ya Kikumbusho',
  'Send Manual Reminder': 'Tuma Kikumbusho Sasa',
  'In-App Notification & Chat': 'Arifa & Chat Ndani ya App',
  'SMS': 'Ujumbe Mfupi (SMS)',
  'SMS (Short)': 'SMS (Fupi)',
  'WhatsApp Business API': 'WhatsApp Business API',
  'In-App Chat': 'Chat ya App',
  'Reminder Delivery History': 'Historia ya Utumaji Vikumbusho',
  'No delivery attempts recorded yet.': 'Hakuna majaribio ya kutuma yaliyorekodiwa bado.',

  // Multi-AI Models & Owner AI Co-Pilot
  'Ask Nyumba AI': 'Uliza Nyumba AI',
  'Rooms, Lodges & Live NyumbaRide': 'Vyumba, Loji & NyumbaRide Mubashara',
  'AI: Auto': 'AI: Kiotomatiki',
  'Choose AI model': 'Chagua mfumo wa AI',
  'Voice input': 'Ingiza kwa sauti',
  'Ask in Swahili or English...': 'Uliza kwa Kiswahili au Kiingereza...',
  'Send': 'Tuma',
  'Speak': 'Ongea',
  'Google Gemini': 'Google Gemini',
  'ChatGPT (OpenAI)': 'ChatGPT (OpenAI)',
  'DeepSeek AI': 'DeepSeek AI',
  'Anthropic Claude': 'Anthropic Claude',
  'NyumbaLink Built-in Smart AI': 'AI ya Ndani ya NyumbaLink (Bure)',
  'Auto (Platform Best Available)': 'Kiotomatiki (Bora Inayopatikana)',
  'Auto (Best Available Platform AI)': 'Kiotomatiki (AI Bora ya Jukwaa)',
  'Use Platform AI (No personal key)': 'Tumia AI ya Jukwaa (Bila ufunguo binafsi)',
  'My Gemini Key': 'Ufunguo Wangu wa Gemini',
  'My OpenAI (ChatGPT) Key': 'Ufunguo Wangu wa OpenAI (ChatGPT)',
  'My DeepSeek Key': 'Ufunguo Wangu wa DeepSeek',
  'My Claude (Anthropic) Key': 'Ufunguo Wangu wa Claude (Anthropic)',
  'Channel': 'Njia',
  'Swahili Caption': 'Maelezo ya Kiswahili',
  'English Caption': 'Maelezo ya Kiingereza',
  'Create a listing first': 'Tengeneza tangazo kwanza',
  "You haven't added any listings yet.": 'Bado hujaongeza tangazo lolote.',
  'Delete schedule': 'Futa ratiba',
  'Customer name (optional, e.g. Asha)': 'Jina la mteja (hiari, mf. Asha)',

  // Admin & Super Admin
  'Open': 'Wazi',
  'Reviewing': 'Inakaguliwa',
  'Resolved': 'Imetatuliwa',
  'Dismissed': 'Imetupiliwa Mbali',
  'All Roles': 'Majukumu Yote',
  'Owners': 'Wamiliki',
  'Admins': 'Wasimamizi',
  'Super Admins': 'Wasimamizi Wakuu',
  'Search name, email, or phone...': 'Tafuta jina, barua pepe, au simu...',
  'Super Admin Only': 'Msimamizi Mkuu Pekee',
  'Set Commission Rule (0% – 50%)': 'Weka Sheria ya Kamisheni (0% – 50%)',
  'Target': 'Lengo',
  'Property Booking': 'Oda ya Nyumba',
  'Commission %': 'Kamisheni %',
  'City (optional)': 'Jiji (hiari)',
  'All Vehicles': 'Vyombo Vyote',
  'Active Commission Rules': 'Sheria za Kamisheni Zinazotumika',
  'New Vehicle Name': 'Jina la Chombo Kipya',
  'Slug': 'Kifupi (Slug)',
  'Seats': 'Viti',
  'Sandbox': 'Majaribio (Sandbox)',
  'Live': 'Mubashara (Live)',
  'No payout requests yet.': 'Hakuna maombi ya malipo bado.',
  'Monthly settlement': 'Malipo ya kila mwezi',
  'Strictly Necessary': 'Lazima Kabisa',
  'Analytics': 'Takwimu',
  'Marketing': 'Masoko',
  'Something went wrong': 'Hitilafu imetokea',
  'Loading...': 'Inapakia...',
  'Loading your dashboard...': 'Inapakia dashibodi yako...',

  // Extended Page Headings, Buttons & Modals
  'About': 'Kuhusu',
  'About this property': 'Kuhusu nyumba hii',
  'What this place offers': 'Huduma zinazopatikana hapa',
  'Sign-in failed': 'Kuingia kumeshindikana',
  'Application Under Review': 'Maombi Yanashughulikiwa',
  'Application Not Approved': 'Maombi Hayakukubaliwa',
  'You can submit a new application with updated information.':
    'Unaweza kuwasilisha maombi mapya ukiwa na taarifa zilizosasishwa.',
  'Become an Owner': 'Kuwa Mmiliki',
  'Tell us about yourself and what you want to list':
    'Tueleze kukuhusu na unachotaka kutangaza',
  'ID Type': 'Aina ya Kitambulisho',
  'What do you want to list?': 'Unataka kutangaza nini?',
  'Your information is encrypted and only reviewed by our team':
    'Taarifa zako zinalindwa na zinakaguliwa na timu yetu pekee',
  'Welcome, Owner!': 'Karibu, Mmiliki!',
  'Your application was approved. You can now list properties.':
    'Maombi yako yamekubaliwa. Sasa unaweza kutangaza nyumba zako.',
  'My': 'Yangu',
  'View and manage all your reservations': 'Tazama na dhibiti oda zako zote',
  'No bookings yet': 'Hakuna oda bado',
  'Browse properties and make your first booking': 'Vinjari nyumba na ufanye oda yako ya kwanza',
  'Cancel this booking?': 'Ghairi oda hii?',
  'Get in': 'Wasiliana',
  'Message': 'Ujumbe',
  'Admin Control Room': 'Chumba cha Usimamizi',
  'Platform Overview': 'Muhtasari wa Jukwaa',
  'Manage users, listings, verifications, and revenue. Your control room.':
    'Dhibiti watumiaji, matangazo, uthibitishaji, na mapato katika sehemu moja.',
  'Could not load admin statistics': 'Imeshindwa kupakia takwimu za msimamizi',
  'NEW': 'MPYA',
  'Review flagged listings and take moderation action.':
    'Kagua matangazo yaliyoripotiwa na chukua hatua stahiki.',
  'Platform revenue across property bookings and NyumbaRide trips.':
    'Mapato ya jukwaa kutoka kwenye oda za nyumba na safari za NyumbaRide.',
  'Search users, manage roles, and activate or suspend accounts.':
    'Tafuta watumiaji, dhibiti majukumu, na washa au simamisha akaunti.',
  'Owner Requests': 'Maombi ya Wamiliki',
  'Review applications from users who want to list properties.':
    'Kagua maombi ya watumiaji wanaotaka kutangaza nyumba.',
  'What they want to list': 'Wanachotaka kutangaza',
  'Your rejection note': 'Sababu ya kukataa',
  'Submit Driver Application': 'Wasilisha Maombi ya Udereva',
  'Manage your upcoming trips and payment receipts.':
    'Dhibiti safari zako zijazo na risiti za malipo.',
  'Ready for your next adventure? Find a place to stay.':
    'Uko tayari kwa safari yako ijayo? Tafuta mahali pa kulala.',
  'Guest Dashboard': 'Dashibodi ya Mgeni',
  'Find your next stay, manage bookings, and discover Tanzania.':
    'Tafuta malazi yako yajayo, dhibiti oda, na ugundue Tanzania.',
  'Have a property to list?': 'Je, una nyumba ya kutangaza?',
  'No active long-term leases linked to this account':
    'Hakuna mikataba mirefu ya pango iliyounganishwa na akaunti hii',
  'Choose Renewal Duration': 'Chagua Muda wa Kuhuisha',
  'Smart Customer Replies, Weekly Social Posters & Photo Advisor':
    'Majibu ya Akili kwa Wateja, Mabango ya Kila Wiki & Ushauri wa Picha',
  'Agent Channels & Rules': 'Njia za Msaidizi wa AI & Kanuni',
  'Enabled Channels': 'Njia Zinazowashwa',
  'Language Preference': 'Lugha Inayopendelewa',
  'Answer Customer Email / SMS / WhatsApp Inquiry':
    'Jibu Maswali ya Wateja kupitia Barua Pepe / SMS / WhatsApp',
  'Create Poster & Weekly Social Schedule':
    'Tengeneza Bango & Ratiba ya Kila Wiki Mitandaoni',
  'Live Promotional Poster': 'Bango la Matangazo Mubashara',
  'Built automatically from your uploaded property photo & price':
    'Limetengenezwa kiotomatiki kwa picha na bei uliyopakia',
  'Share on WhatsApp': 'Shiriki kwenye WhatsApp',
  'Share on Facebook': 'Shiriki kwenye Facebook',
  'Share on X': 'Shiriki kwenye X',
  'Missing Photos & Quality Reminders': 'Vikumbusho vya Picha Zinazokosekana na Ubora',
  'Booking Requests': 'Maombi ya Oda',
  'Confirm guest bookings and manage your calendar.':
    'Thibitisha oda za wageni na dhibiti kalenda yako.',
  'When guests request your properties, they will appear here.':
    'Wageni wakiomba nyumba zako, maombi yataonekana hapa.',
  'Owner': 'Mmiliki',
  'Add a listing first to start receiving verified guest reviews.':
    'Ongeza tangazo kwanza ili uanze kupokea maoni ya wageni waliothibitishwa.',
  'Account, Security & Preferences': 'Akaunti, Usalama na Mapendeleo',
  'AI Co-Pilot & Social Marketing': 'Msaidizi wa AI & Masoko Mtandaoni',
  'Recent Rent Payments & Renewals': 'Malipo na Uhuishaji wa Kodi Hivi Karibuni',
  'Rent Reminder Automation Preferences': 'Mipangilio ya Kiotomatiki ya Vikumbusho vya Kodi',
  'Optional Custom Swahili Template': 'Kiolezo Maalum cha Kiswahili (Hiari)',
  'Account & Platform Settings': 'Mipangilio ya Akaunti & Jukwaa',
  'Email Address': 'Anwani ya Barua Pepe',
  'Current Password': 'Nenosiri la Sasa',
  'Confirm New Password': 'Thibitisha Nenosiri Jipya',
  'App Preferences & Display': 'Mapendeleo ya App na Muonekano',
  'Confirm Your Password': 'Thibitisha Nenosiri Lako',
  'Save Commission Rule': 'Hifadhi Sheria ya Kamisheni',
  'Add Vehicle Type': 'Ongeza Aina ya Chombo',
  'Default': 'Chaguomsingi',
  'No saved properties yet': 'Hakuna nyumba zilizohifadhiwa bado',
  'Tap the heart on any listing to save it here.':
    'Bonyeza alama ya moyo kwenye tangazo lolote ili kulihifadhi hapa.',
  'Help': 'Msaada',
  'Answers to the most common questions.': 'Majibu ya maswali yanayoulizwa mara kwa mara.',
  'Land for': 'Ardhi ya',
  'Find the perfect plot to build your home, business, or investment.':
    'Pata kiwanja bora cha kujenga nyumba, biashara, au uwekezaji.',
  'Owners only': 'Wamiliki pekee',
  'Description': 'Maelezo',
  'Pricing': 'Bei',
  'Region': 'Mkoa',
  'Amenities': 'Huduma & Vifaa',
  'Drag & drop photos here': 'Buruta na udondoshe picha hapa',
  'You can add or remove photos later from your dashboard.':
    'Unaweza kuongeza au kuondoa picha baadaye kwenye dashibodi yako.',
  'Listing not found': 'Tangazo halikupatikana',
  'Reviews': 'Maoni',
  'No reviews yet. Be the first to stay and review.':
    'Hakuna maoni bado. Kuwa wa kwanza kukaa na kuandika maoni.',
  'Owner reply': 'Jibu la mmiliki',
  'Or continue with': 'Au endelea na',
  'Sign in with Google': 'Ingia na Google',
  'Sign up with Google': 'Jisajili na Google',
  'No notifications yet': 'Hakuna arifa bado',
  "You'll see updates about your bookings, messages, and reviews here.":
    'Utaona taarifa za oda zako, ujumbe, na maoni hapa.',
  "You're offline": 'Huna mtandao kwa sasa',
  'Privacy': 'Faragha',
  'Join': 'Jiunge na',
  'Create Account': 'Fungua Akaunti',
  'Verify Your Phone': 'Thibitisha Namba Yako ya Simu',
  'We sent a 6-digit code to': 'Tumetuma msimbo wa tarakimu 6 kwenda',
  'Resend code': 'Tuma tena msimbo',
  'Submit & Done': 'Wasilisha & Maliza',
  'Cancel Ride': 'Ghairi Safari',
  'Choose Any Ride': 'Chagua Chombo Chochote',
  'Payment Method': 'Njia ya Malipo',
  'Searching...': 'Inatafuta...',
  'No listings found': 'Hakuna matangazo yaliyopatikana',
  'Try widening your search radius or clearing some filters.':
    'Jaribu kupanua umbali wa utafutaji au kuondoa baadhi ya vichujio.',
  'Terms of': 'Masharti ya',
  'Selected': 'Imechaguliwa',
  'In range': 'Ndani ya bajeti',
  'Booked': 'Imeshachukuliwa',
  'Available': 'Inapatikana',
  'Occupied': 'Ina Mpangaji',
  'Select Floor & Room': 'Chagua Ghorofa & Chumba',
  "You won't be charged yet. The owner will confirm first.":
    'Hutakatwa pesa bado. Mmiliki atathibitisha kwanza.',
  'We use cookies to improve your experience':
    'Tunatumia vidakuzi (cookies) kuboresha matumizi yako',
  'Reject All': 'Kataa Zote',
  'Accept All': 'Kubali Zote',
  'Cookie Preferences': 'Mapendeleo ya Vidakuzi',
  'Save Preferences': 'Hifadhi Mapendeleo',
  'Report received': 'Ripoti imepokelewa',
  "You've already reported this listing": 'Tayari umesharipoti tangazo hili',
  'Our team is reviewing your previous report.':
    'Timu yetu inakagua ripoti yako ya awali.',
  'Why are you reporting this?': 'Kwa nini unaripoti tangazo hili?',
  'Submit report': 'Tuma ripoti',
  'Drag this blue dot to adjust your exact spot.':
    'Buruta nukta hii ya bluu kurekebisha eneo lako kamili.',
  'View on Google Maps': 'Tazama kwenye Google Maps',
  'Request NyumbaRide Here': 'Omba Usafiri wa NyumbaRide Hapa',
  'Mark all read': 'Weka zote kuwa zimesomwa',
  'Clear all': 'Futa zote',
  "You're all caught up!": 'Umesoma taarifa zote!',
  'Choose payment method': 'Chagua njia ya malipo',
  'Opens Pesapal hosted checkout with server-verified IPN confirmation.':
    'Hufungua ukurasa salama wa malipo wa Pesapal wenye uthibitisho wa moja kwa moja.',
  'Mobile Money Number': 'Namba ya Pesa kwa Simu',
  'Initializing Secure Checkout...': 'Inaandaa Malipo Salama...',
  'Open Pesapal Window': 'Fungua Dirisha la Pesapal',
  'Payment Confirmed!': 'Malipo Yamethibitishwa!',
  'Done': 'Imekamilika',
  'Payment Not Completed': 'Malipo Hayajakamilika',
  'Post reply': 'Tuma jibu',
  'Write a review': 'Andika maoni',
  'Your rating': 'Kiwango chako',
  'Your experience': 'Uzoefu wako',
};

// Case-insensitive lookup index built lazily once
let lowerMap: Map<string, string> | null = null;
function getLowerMap(): Map<string, string> {
  if (!lowerMap) {
    lowerMap = new Map<string, string>();
    for (const [en, sw] of Object.entries(EN_TO_SW)) {
      lowerMap.set(en.toLowerCase(), sw);
    }
  }
  return lowerMap;
}

const REGEX_PATTERNS: Array<{ re: RegExp; sw: (...args: string[]) => string }> = [
  {
    re: /^(\d+)\s+properties\s+found$/i,
    sw: (_m, n) => `Nyumba ${n} zimepatikana`,
  },
  {
    re: /^(\d+)\s+listings?\s+found$/i,
    sw: (_m, n) => `Matangazo ${n} yamepatikana`,
  },
  {
    re: /^([\d,]+)\s+TZS\s+max$/i,
    sw: (_m, n) => `Upeo wa TZS ${n}`,
  },
  {
    re: /^TZS\s+([\d,]+)\s+max$/i,
    sw: (_m, n) => `Upeo wa TZS ${n}`,
  },
  {
    re: /^(\d+)\s+days?\s+left$/i,
    sw: (_m, n) => `Zimebaki siku ${n}`,
  },
  {
    re: /^Expires\s+in\s+(\d+)\s+days?$/i,
    sw: (_m, n) => `Inaisha baada ya siku ${n}`,
  },
  {
    re: /^Overdue\s+(\d+)d$/i,
    sw: (_m, n) => `Imechelewa siku ${n}`,
  },
  {
    re: /^(\d+)\s+reviews?$/i,
    sw: (_m, n) => `Maoni ${n}`,
  },
  {
    re: /^Showing\s+(\d+)\s+of\s+(\d+)$/i,
    sw: (_m, a, b) => `Inaonyesha ${a} kati ya ${b}`,
  },
  {
    re: /^Welcome back,\s*(.+)$/i,
    sw: (_m, name) => `Karibu tena, ${name}`,
  },
  {
    re: /^(\d+)\s+months?$/i,
    sw: (_m, n) => `Miezi ${n}`,
  },
  {
    re: /^(\d+)\s+years?$/i,
    sw: (_m, n) => `Miaka ${n}`,
  },
  {
    re: /^Floor\s+(\d+)$/i,
    sw: (_m, n) => `Ghorofa ya ${n}`,
  },
  {
    re: /^Room\s+(\S+)$/i,
    sw: (_m, n) => `Chumba ${n}`,
  },
  {
    re: /^Approximate location \(±([\d.]+) km\)\. Type your street or tap Pin for exact nearby lodges\.$/i,
    sw: (_m, km) =>
      `Eneo la makadirio (± km ${km}). Andika mtaa wako au gusa Weka Alama kupata loji za karibu kamili.`,
  },
  {
    re: /^No registered properties within (\d+) km — showing closest \(([\d.]+) km away\)\.$/i,
    sw: (_m, r, d) =>
      `Hakuna nyumba zilizosajiliwa ndani ya km ${r} — inaonyesha iliyo karibu zaidi (km ${d}).`,
  },
];

/**
 * Translates an English UI string into Kiswahili when `lang === 'sw'`.
 * Preserves surrounding whitespace and leaves dynamic entities (emails, URLs, pure currency values) untouched.
 */
export function translateUiString(raw: string, lang: Lang): string {
  if (lang !== 'sw' || !raw) return raw;

  const leading = raw.match(/^\s*/)?.[0] ?? '';
  const trailing = raw.match(/\s*$/)?.[0] ?? '';
  const core = raw.slice(leading.length, raw.length - trailing.length);
  if (!core || core.length < 2) return raw;

  // Skip dynamic entities: emails, URLs, currency strings without words, pure digits
  if (
    /^[\d\s.,:/+\-()%•|$]+$/.test(core) ||
    /^https?:\/\//i.test(core) ||
    core.includes('@')
  ) {
    return raw;
  }

  const normalized = core.replace(/\s+/g, ' ');

  // 1. Exact match
  if (EN_TO_SW[normalized]) {
    return `${leading}${EN_TO_SW[normalized]}${trailing}`;
  }

  // 2. Case-insensitive match
  const lowerHit = getLowerMap().get(normalized.toLowerCase());
  if (lowerHit) {
    return `${leading}${lowerHit}${trailing}`;
  }

  // 3. Match without trailing colon / question / ellipsis (preserving punctuation)
  const punctMatch = normalized.match(/^(.+?)([:?…]|\.\.\.)$/);
  if (punctMatch) {
    const [, stem, punct] = punctMatch;
    const hit = EN_TO_SW[stem] || getLowerMap().get(stem.toLowerCase());
    if (hit) {
      return `${leading}${hit}${punct}${trailing}`;
    }
  }

  // 4. Regex dynamic UI patterns (counts, expiry days, floors, etc.)
  for (const { re, sw } of REGEX_PATTERNS) {
    const match = normalized.match(re);
    if (match) {
      return `${leading}${sw(...match)}${trailing}`;
    }
  }

  return raw;
}
