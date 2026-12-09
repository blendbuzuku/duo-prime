import { Injectable, Pipe, PipeTransform, inject, signal } from '@angular/core';

export type Lang = 'sq' | 'en';

const sq = {
  'nav.buy': 'Bli', 'nav.rent': 'Me qira', 'nav.saved': 'Të ruajturat', 'nav.contact': 'Kontakt', 'nav.search': 'Kërko',
  'hero.title1': 'Gjej shtëpinë tënde', 'hero.title2': 'në Kosovë.', 'hero.title3': 'Thjesht.',
  'hero.sub': 'Çdo pronë e kontrolluar nga ekipi ynë. Çmime reale, foto reale dhe agjenti një prekje larg në WhatsApp.',
  'search.where': 'Ku?', 'search.wherePh': 'Qyteti, lagjja ose rruga…', 'search.type': 'Lloji', 'search.any': 'Të gjitha',
  'search.maxPrice': 'Çmimi maks.', 'search.noLimit': 'Pa limit', 'search.go': 'Kërko',
  'quick.map': 'Kërko në hartë', 'quick.under100': 'Nën €100k në Prishtinë', 'quick.houses': 'Shtëpi në Prizren',
  'quick.rent': 'Me qira në Prishtinë', 'quick.drops': 'Çmime të ulura',
  'stats.listings': 'prona aktive', 'stats.verified': 'të verifikuara', 'stats.avg': 'mesatarja/m² në', 'stats.new': 'të reja këtë javë', 'stats.fees': 'tarifa për blerësit',
  'why.title': 'Pse DUO PRIME?', 'why.v.t': 'Prona të verifikuara', 'why.v.d': 'Ne e shohim çdo pronë dhe fotot e saj. Pa reklama të rreme.',
  'why.f.t': 'Kontroll i çmimit', 'why.f.d': 'Shih menjëherë nëse çmimi për m² është mbi apo nën mesataren e lagjes.',
  'why.m.t': 'Kërko në hartë', 'why.m.d': 'Lëviz hartën dhe shih vetëm pronat në zonën që të intereson.',
  'why.w.t': 'Kontakt në WhatsApp', 'why.w.d': 'Pa formularë të gjatë. Na shkruani në WhatsApp dhe ju përgjigjemi brenda minutave.',
  'home.featured': 'Pronat e zgjedhura', 'home.featuredSub': 'Të verifikuara dhe të zgjedhura me dorë', 'home.seeAll': 'Shiko të gjitha',
  'home.cities': 'Qytetet', 'home.homes': 'prona', 'home.latest': 'Të rejat', 'home.latestSub': 'Shtuar së fundmi',
  'cta.title': 'Dëshiron ta shesësh ose ta japësh me qira pronën?', 'cta.sub': 'Na trego për pronën tënde. Ne e verifikojmë, e fotografojmë dhe e publikojmë falas për ty.',
  'cta.btn': 'Na kontakto',
  'card.month': '/muaj', 'card.perMonth': 'në muaj', 'card.verified': 'Verifikuar', 'card.new': 'E re', 'card.beds': 'dhoma', 'card.baths': 'banjo',
  'card.belowArea': 'nën mesataren', 'card.aboveArea': 'mbi mesataren', 'card.fair': 'Çmim i drejtë', 'card.save': 'Ruaj', 'card.saved': 'U ruajt',
  'card.seen': 'E parë', 'card.reserved': 'E rezervuar',
  'res.homesFor': 'prona', 'res.forSale': 'në shitje', 'res.forRent': 'me qira', 'res.in': 'në', 'res.all': 'gjithë Kosovën',
  'res.sort': 'Rendit', 'sort.recommended': 'Të rekomanduara', 'sort.newest': 'Më të rejat', 'sort.price_asc': 'Çmimi: ulët → lart',
  'sort.price_desc': 'Çmimi: lart → ulët', 'sort.ppm_asc': 'Çmimi/m² më i ulët', 'sort.area_desc': 'Më të mëdhatë',
  'f.city': 'Qyteti', 'f.allCities': 'Të gjitha qytetet', 'f.minPrice': 'Çmimi min.', 'f.maxPrice': 'Çmimi maks.', 'f.beds': 'Dhoma',
  'f.any': 'Çdo', 'f.verified': 'Vetëm të verifikuara', 'f.drops': 'Çmim i ulur', 'f.clear': 'Pastro', 'f.minArea': 'm² min.', 'f.filters': 'Filtrat',
  'map.show': 'Harta', 'map.list': 'Lista', 'map.searchArea': 'Kërko në këtë zonë', 'map.clearArea': 'Hiq zonën',
  'res.empty': 'Asnjë pronë me këto filtra.', 'res.emptySub': 'Provo të heqësh disa filtra ose zgjero zonën.', 'res.more': 'Shfaq më shumë',
  'p.photos': 'foto', 'p.video': 'Video', 'p.tour': 'Tur 3D', 'p.verifiedOn': 'Verifikuar nga DUO PRIME', 'p.ownership': 'Pronësia e kontrolluar në Kadastër',
  'p.priceDrop': 'Çmimi u ul', 'p.beds': 'Dhoma gjumi', 'p.baths': 'Banjo', 'p.area': 'Sipërfaqja', 'p.floor': 'Kati', 'p.built': 'Ndërtuar',
  'p.elevator': 'Ashensor', 'p.parking': 'Parking', 'p.furnished': 'E mobiluar', 'p.about': 'Rreth pronës', 'p.features': 'Karakteristikat',
  'p.fairTitle': 'A është çmim i drejtë?', 'p.fairGood': 'Çmim i mirë.', 'p.fairOk': 'Çmim i drejtë.', 'p.fairHigh': 'Mbi tregun.',
  'p.fairText1': 'Kjo pronë kushton', 'p.fairText2': 'Pronat e ngjashme në', 'p.fairText3': 'kushtojnë rreth', 'p.fairBelow': 'nën zonën', 'p.fairAbove': 'mbi zonën',
  'p.fairNone': 'Nuk ka ende mjaftueshëm prona të ngjashme në këtë zonë për krahasim.', 'p.below': 'Nën tregun', 'p.areaAvg': 'Mesatarja e zonës', 'p.above': 'Mbi tregun',
  'p.thisHome': 'Kjo pronë', 'p.basedOn': 'Bazuar në', 'p.similar': 'prona të ngjashme aktive',
  'p.calcTitle': 'Sa do të paguaja në muaj?', 'p.down': 'Kësti fillestar', 'p.years': 'Vite', 'p.rate': 'Interesi %', 'p.monthly': 'në muaj',
  'p.calcNote': 'Llogaritje orientuese. Kushtet reale i jep banka.', 'p.location': 'Vendndodhja',
  'p.chatWa': 'Shkruaj në WhatsApp', 'p.call': 'Telefono', 'p.book': 'Cakto termin', 'p.bookHint': 'Zgjidhni ditën dhe orën kur dëshironi ta shihni pronën.', 'p.sendReq': 'Dërgo kërkesën', 'p.ask': 'Bëj një pyetje',
  'p.agent': 'Agjenti DUO PRIME', 'p.replies': 'përgjigjet shpejt', 'p.share': 'Shpërndaj', 'p.copied': 'Linku u kopjua', 'p.back': 'Kthehu',
  'p.notFound': 'Kjo pronë nuk u gjet ose nuk është më aktive.',
  'form.name': 'Emri', 'form.phone': 'Telefoni', 'form.email': 'Email (opsional)', 'form.message': 'Mesazhi', 'form.date': 'Data e preferuar',
  'form.sentTitle': 'Mesazhi juaj u dërgua', 'form.sentNext': 'Shkelqimi do t’ju shkruajë në WhatsApp ose do t’ju telefonojë së shpejti.', 'form.again': 'Shkruaj përsëri', 'form.emailCopy': 'Email (opsional, ju dërgojmë një kopje)', 'form.copySent': 'Një kopje e mesazhit ju shkoi në', 'form.yourMsg': 'Mesazhi juaj', 'form.noMsg': 'Kërkesë për kontakt (pa mesazh)',
  'form.sent': 'Faleminderit! Do t’ju kontaktojmë së shpejti.', 'form.error': 'Diçka shkoi keq. Provo përsëri ose na shkruaj në WhatsApp.',
  'form.required': 'Plotëso emrin dhe telefonin.', 'form.sending': 'Duke dërguar…',
  'fav.title': 'Pronat e ruajtura', 'fav.empty': 'Nuk ke ruajtur ende asnjë pronë.', 'fav.emptySub': 'Shtyp zemrën te një pronë për ta ruajtur këtu. Ruhet vetëm në këtë pajisje.',
  'contact.title': 'Na kontakto', 'contact.sub': 'Do të blesh, shesësh apo japësh me qira? Na shkruaj dhe të përgjigjemi shpejt.',
  'footer.rights': 'Të gjitha të drejtat e rezervuara.', 'footer.tag': 'Prona të verifikuara në Kosovë.',
  'type.Apartment': 'Banesë', 'type.House': 'Shtëpi', 'type.Villa': 'Vilë', 'type.Office': 'Zyrë', 'type.Commercial': 'Lokal', 'type.Land': 'Tokë', 'type.Garage': 'Garazh',
  'lt.Sale': 'Shitje', 'lt.Rent': 'Qira',
  'status.Draft': 'Draft', 'status.Active': 'Aktive', 'status.Reserved': 'E rezervuar', 'status.Sold': 'E shitur', 'status.Rented': 'E dhënë me qira',
  'common.loading': 'Duke ngarkuar…', 'common.retry': 'Provo përsëri',
  'top.call': 'Na telefono', 'top.write': 'Na shkruaj', 'find.btn': 'Gjej pronë', 'menu': 'Menu',
  'hero.kicker': 'Prona të verifikuara në Kosovë', 'hero.l1': 'Banesë, shtëpi apo tokë,', 'hero.l2': 'e gjetur thjesht.',
  'home.featTitle': 'Pronat tona të zgjedhura', 'home.whyTitle': 'Pse të zgjidhni DUO PRIME?', 'home.learnMore': 'Na njihni',
  'why.1.t': 'Çdo pronë e verifikuar', 'why.1.d': 'E vizitojmë çdo pronë dhe i kontrollojmë fotot para se ta publikojmë.',
  'why.2.t': 'Pronësia e kontrolluar', 'why.2.d': 'Kontrollojmë dokumentet në Kadastër, që të blini pa rrezik.',
  'why.3.t': 'Çmim i drejtë, i qartë', 'why.3.d': 'Për çdo pronë shihni çmimin për m² krahasuar me lagjen.',
  'why.4.t': 'Përgjigje brenda minutave', 'why.4.d': 'Na shkruani në WhatsApp dhe ju përgjigjemi brenda minutave, pa formularë të gjatë.',
  'reg.title': 'Qytetet ku jemi', 'reg.sub': 'Prona në qytetet kryesore të Kosovës, me çmimin mesatar për m².', 'reg.homes': 'prona',
  'sell.kicker': 'Për pronarët', 'sell.title': 'Shitni ose jepni me qira me ne', 'sell.p1': 'Ne e vizitojmë pronën, e fotografojmë profesionalisht dhe e publikojmë me të gjitha të dhënat që blerësit kërkojnë.',
  'sell.p2': 'Blerësit e seriozë na kontaktojnë direkt, dhe ju merrni vetëm kërkesat që vlejnë. Pa reklama të rreme, pa humbje kohe.',
  'sell.btn': 'Na tregoni për pronën tuaj', 'card.ref': 'Ref', 'card.bedsCaps': 'dhoma', 'card.from': 'nga', 'card.ari': 'ari', 'nav.about': 'Rreth nesh', 'p.ownerReplies': 'Ju përgjigjet vetë pronari,', 'footer.nui': 'Nr. i biznesit',
  'owner.kicker': 'Njihuni me pronarin', 'owner.role': 'Pronar dhe themelues, DUO PRIME',
  'owner.title': 'Një person i vetëm, nga shikimi deri te çelësat.',
  'owner.quote': 'Çdo pronë që e shihni këtu e kam vizituar vetë dhe ia kam kontrolluar dokumentet. Kur na shkruani, ju përgjigjem unë, jo një qendër thirrjesh.',
  'owner.p1.t': 'E sheh çdo pronë vetë', 'owner.p1.d': 'Asnjë shpallje nuk publikohet pa u vizituar më parë.',
  'owner.p2.t': 'Kontrollon dokumentet', 'owner.p2.d': 'Pronësia verifikohet në Kadastër, që të blini pa rrezik.',
  'owner.p3.t': 'Ju përgjigjet personalisht', 'owner.p3.d': 'Në WhatsApp ose në telefon, pa ndërmjetës.',
  'owner.wa': 'Shkruaji në WhatsApp', 'owner.more': 'Më shumë për ne', 
  'about.title': 'Agjenci e vogël, me standarde të mëdha.',
  'about.lead': 'DUO PRIME SH.P.K. ju ndihmon të blini, të shitni dhe të jepni me qira banesa, shtëpi, toka dhe lokale në Kosovë, pa surpriza. Publikojmë vetëm prona që i kemi parë vetë, me çmime reale dhe foto të vërteta.',
  'about.storyT': 'Pse e nisëm',
  'about.story1': 'Kushdo që ka kërkuar pronë në Kosovë i njeh shpalljet me foto të vjetra, çmimet që ndryshojnë në telefon dhe dokumentet e paqarta.',
  'about.story2': 'DUO PRIME u krijua për ta bërë këtë proces të thjeshtë dhe të sigurt: një kontakt i vetëm, informacion i saktë dhe pronësi e kontrolluar para se të bëni hapin e parë.',
  'about.howT': 'Si punojmë', 'about.howSub': 'Katër hapa të thjeshtë, me të njëjtin person në krah tuajin.',
  'about.s1.t': 'Na tregoni çfarë kërkoni', 'about.s1.d': 'Në WhatsApp, telefon ose në faqe. Ju dërgojmë vetëm pronat që ju përshtaten.',
  'about.s2.t': 'Shikimi i pronës', 'about.s2.d': 'Caktoni një orar dhe e shohim pronën bashkë.',
  'about.s3.t': 'Kontrolli i dokumenteve', 'about.s3.d': 'Verifikojmë pronësinë në Kadastër dhe ju shpjegojmë çdo detaj.',
  'about.s4.t': 'Te noteri', 'about.s4.d': 'Ju shoqërojmë deri te nënshkrimi dhe dorëzimi i çelësave.',
  'about.valuesT': 'Çfarë na dallon',
  'about.ctaT': 'Keni një pronë për të shitur ose për ta dhënë me qira?', 'about.ctaP': 'Na shkruani dhe e vizitojmë brenda javës.',
  'types.title': 'Çfarë po kërkoni?', 'types.sub': 'Banesa, shtëpi, toka, zyre dhe lokale në të gjithë Kosovën.', 'types.count': 'prona',
  'tp.Apartment': 'Banesa', 'tp.House': 'Shtëpi', 'tp.Villa': 'Vila', 'tp.Land': 'Toka & trualle', 'tp.Office': 'Zyre', 'tp.Commercial': 'Lokale afariste', 'tp.Garage': 'Garazhe',
  'p.plot': 'Sipërfaqja e tokës', 'p.ares': 'Ari', 'p.ppa': 'Çmimi për ar', 'p.space': 'Sipërfaqja',
} as const;

export type I18nKey = keyof typeof sq;

const en: Record<I18nKey, string> = {
  'nav.buy': 'Buy', 'nav.rent': 'Rent', 'nav.saved': 'Saved', 'nav.contact': 'Contact', 'nav.search': 'Search',
  'hero.title1': 'Find your home', 'hero.title2': 'in Kosovo.', 'hero.title3': 'Simply.',
  'hero.sub': 'Every listing checked by our team. Real prices, real photos, and the agent one tap away on WhatsApp.',
  'search.where': 'Where?', 'search.wherePh': 'City, neighbourhood or street…', 'search.type': 'Type', 'search.any': 'Any',
  'search.maxPrice': 'Max price', 'search.noLimit': 'No limit', 'search.go': 'Search',
  'quick.map': 'Search on map', 'quick.under100': 'Under €100k in Prishtina', 'quick.houses': 'Houses in Prizren',
  'quick.rent': 'Rent in Prishtina', 'quick.drops': 'Price drops',
  'stats.listings': 'active listings', 'stats.verified': 'verified', 'stats.avg': 'avg. per m² in', 'stats.new': 'new this week', 'stats.fees': 'fees for buyers',
  'why.title': 'Why DUO PRIME?', 'why.v.t': 'Verified listings', 'why.v.d': 'We visit every property and check its photos. No fake ads.',
  'why.f.t': 'Fair price check', 'why.f.d': 'See right away if the price per m² is above or below the neighbourhood average.',
  'why.m.t': 'Search on the map', 'why.m.d': 'Move the map and see only the homes in the area you care about.',
  'why.w.t': 'WhatsApp contact', 'why.w.d': 'No long forms. Message us on WhatsApp and we reply within minutes.',
  'home.featured': 'Featured homes', 'home.featuredSub': 'Verified and hand-picked', 'home.seeAll': 'See all',
  'home.cities': 'Cities', 'home.homes': 'homes', 'home.latest': 'Just listed', 'home.latestSub': 'Recently added',
  'cta.title': 'Want to sell or rent out your property?', 'cta.sub': 'Tell us about it. We verify it, photograph it and publish it for you.',
  'cta.btn': 'Contact us',
  'card.month': '/mo', 'card.perMonth': 'per month', 'card.verified': 'Verified', 'card.new': 'New', 'card.beds': 'bed', 'card.baths': 'bath',
  'card.belowArea': 'below area', 'card.aboveArea': 'above area', 'card.fair': 'Fair price', 'card.save': 'Save', 'card.saved': 'Saved',
  'card.seen': 'Viewed', 'card.reserved': 'Reserved',
  'res.homesFor': 'homes', 'res.forSale': 'for sale', 'res.forRent': 'for rent', 'res.in': 'in', 'res.all': 'all of Kosovo',
  'res.sort': 'Sort', 'sort.recommended': 'Recommended', 'sort.newest': 'Newest', 'sort.price_asc': 'Price: low → high',
  'sort.price_desc': 'Price: high → low', 'sort.ppm_asc': 'Lowest price/m²', 'sort.area_desc': 'Largest',
  'f.city': 'City', 'f.allCities': 'All cities', 'f.minPrice': 'Min price', 'f.maxPrice': 'Max price', 'f.beds': 'Bedrooms',
  'f.any': 'Any', 'f.verified': 'Verified only', 'f.drops': 'Price dropped', 'f.clear': 'Clear', 'f.minArea': 'Min m²', 'f.filters': 'Filters',
  'map.show': 'Map', 'map.list': 'List', 'map.searchArea': 'Search this area', 'map.clearArea': 'Clear area',
  'res.empty': 'No homes match these filters.', 'res.emptySub': 'Try removing a filter or widening the area.', 'res.more': 'Show more',
  'p.photos': 'photos', 'p.video': 'Video', 'p.tour': '3D tour', 'p.verifiedOn': 'Verified by DUO PRIME', 'p.ownership': 'Ownership checked in the Cadastre',
  'p.priceDrop': 'Price dropped', 'p.beds': 'Bedrooms', 'p.baths': 'Bathrooms', 'p.area': 'Living area', 'p.floor': 'Floor', 'p.built': 'Built',
  'p.elevator': 'Elevator', 'p.parking': 'Parking', 'p.furnished': 'Furnished', 'p.about': 'About this home', 'p.features': 'Features',
  'p.fairTitle': 'Is this a fair price?', 'p.fairGood': 'Good price.', 'p.fairOk': 'Fair price.', 'p.fairHigh': 'Above market.',
  'p.fairText1': 'This home costs', 'p.fairText2': 'Similar homes in', 'p.fairText3': 'cost about', 'p.fairBelow': 'below the area', 'p.fairAbove': 'above the area',
  'p.fairNone': 'There are not enough similar listings in this area yet to compare.', 'p.below': 'Below market', 'p.areaAvg': 'Area average', 'p.above': 'Above market',
  'p.thisHome': 'This home', 'p.basedOn': 'Based on', 'p.similar': 'similar active listings',
  'p.calcTitle': 'What would I pay per month?', 'p.down': 'Down payment', 'p.years': 'Years', 'p.rate': 'Interest %', 'p.monthly': 'per month',
  'p.calcNote': 'Estimate only. Your bank gives the real terms.', 'p.location': 'Location',
  'p.chatWa': 'Chat on WhatsApp', 'p.call': 'Call', 'p.book': 'Book a viewing', 'p.bookHint': 'Pick the day and time you would like to see the property.', 'p.sendReq': 'Send request', 'p.ask': 'Ask a question',
  'p.agent': 'DUO PRIME agent', 'p.replies': 'replies fast', 'p.share': 'Share', 'p.copied': 'Link copied', 'p.back': 'Back',
  'p.notFound': 'This home was not found or is no longer active.',
  'form.name': 'Name', 'form.phone': 'Phone', 'form.email': 'Email (optional)', 'form.message': 'Message', 'form.date': 'Preferred date',
  'form.sentTitle': 'Your message was sent', 'form.sentNext': 'Shkelqim will message you on WhatsApp or call you shortly.', 'form.again': 'Write again', 'form.emailCopy': 'E-mail (optional, we send you a copy)', 'form.copySent': 'A copy of your message was sent to', 'form.yourMsg': 'Your message', 'form.noMsg': 'Contact request (no message)',
  'form.sent': 'Thank you! We will contact you shortly.', 'form.error': 'Something went wrong. Try again or message us on WhatsApp.',
  'form.required': 'Please fill in your name and phone.', 'form.sending': 'Sending…',
  'fav.title': 'Saved homes', 'fav.empty': 'You have not saved any homes yet.', 'fav.emptySub': 'Tap the heart on a home to save it here. Saved on this device only.',
  'contact.title': 'Contact us', 'contact.sub': 'Buying, selling or renting? Send us a message and we will reply fast.',
  'footer.rights': 'All rights reserved.', 'footer.tag': 'Verified properties in Kosovo.',
  'type.Apartment': 'Apartment', 'type.House': 'House', 'type.Villa': 'Villa', 'type.Office': 'Office', 'type.Commercial': 'Commercial', 'type.Land': 'Land', 'type.Garage': 'Garage',
  'lt.Sale': 'Sale', 'lt.Rent': 'Rent',
  'status.Draft': 'Draft', 'status.Active': 'Active', 'status.Reserved': 'Reserved', 'status.Sold': 'Sold', 'status.Rented': 'Rented',
  'common.loading': 'Loading…', 'common.retry': 'Try again',
  'top.call': 'Call us', 'top.write': 'Message us', 'find.btn': 'Find a property', 'menu': 'Menu',
  'hero.kicker': 'Verified properties in Kosovo', 'hero.l1': 'Homes, flats or land,', 'hero.l2': 'found simply.',
  'home.featTitle': 'Our featured properties', 'home.whyTitle': 'Why choose DUO PRIME?', 'home.learnMore': 'About us',
  'why.1.t': 'Every home verified', 'why.1.d': 'We visit every property and check its photos before we publish it.',
  'why.2.t': 'Ownership checked', 'why.2.d': 'We check the papers in the Cadastre, so you can buy without risk.',
  'why.3.t': 'A clear, fair price', 'why.3.d': 'Every home shows its price per m² compared with the neighbourhood.',
  'why.4.t': 'Replies within minutes', 'why.4.d': 'Message us on WhatsApp and we reply within minutes, with no long forms.',
  'reg.title': 'Where we are', 'reg.sub': 'Homes in Kosovo’s main cities, with the average price per m².', 'reg.homes': 'homes',
  'sell.kicker': 'For owners', 'sell.title': 'Sell or rent out with us', 'sell.p1': 'We visit your property, photograph it professionally and publish it with every detail buyers look for.',
  'sell.p2': 'Serious buyers contact us directly, and you only get the requests that matter. No fake ads, no wasted time.',
  'sell.btn': 'Tell us about your property', 'card.ref': 'Ref', 'card.bedsCaps': 'bedrooms', 'card.from': 'from', 'card.ari': 'ares', 'nav.about': 'About us', 'p.ownerReplies': 'Answered personally by the owner,', 'footer.nui': 'Business no.',
  'owner.kicker': 'Meet the owner', 'owner.role': 'Owner and founder, DUO PRIME',
  'owner.title': 'One person, from the first viewing to the keys.',
  'owner.quote': 'I have visited every property you see here myself and checked its papers. When you message us, I answer, not a call centre.',
  'owner.p1.t': 'Sees every property in person', 'owner.p1.d': 'Nothing is published before it has been visited.',
  'owner.p2.t': 'Checks the paperwork', 'owner.p2.d': 'Ownership is verified at the Cadastre, so you buy without risk.',
  'owner.p3.t': 'Answers you personally', 'owner.p3.d': 'On WhatsApp or by phone, with no middlemen.',
  'owner.wa': 'Message on WhatsApp', 'owner.more': 'More about us', 
  'about.title': 'A small agency with high standards.',
  'about.lead': 'DUO PRIME SH.P.K. helps you buy, sell and rent apartments, houses, land and shops in Kosovo, with no surprises. We only publish properties we have seen ourselves, with real prices and real photos.',
  'about.storyT': 'Why we started',
  'about.story1': 'Anyone who has looked for property in Kosovo knows the listings with old photos, prices that change on the phone, and unclear paperwork.',
  'about.story2': 'DUO PRIME was created to make this simple and safe: one contact, accurate information, and ownership checked before you take the first step.',
  'about.howT': 'How we work', 'about.howSub': 'Four simple steps, with the same person by your side.',
  'about.s1.t': 'Tell us what you need', 'about.s1.d': 'On WhatsApp, by phone or on the site. We only send you properties that fit.',
  'about.s2.t': 'Viewing', 'about.s2.d': 'Pick a time and we see the property together.',
  'about.s3.t': 'Paperwork check', 'about.s3.d': 'We verify ownership at the Cadastre and explain every detail.',
  'about.s4.t': 'At the notary', 'about.s4.d': 'We stay with you until the signing and the handover of the keys.',
  'about.valuesT': 'What makes us different',
  'about.ctaT': 'Have a property to sell or rent out?', 'about.ctaP': 'Message us and we will visit it within the week.',
  'types.title': 'What are you looking for?', 'types.sub': 'Apartments, houses, land, offices and shops across Kosovo.', 'types.count': 'listings',
  'tp.Apartment': 'Apartments', 'tp.House': 'Houses', 'tp.Villa': 'Villas', 'tp.Land': 'Land & plots', 'tp.Office': 'Offices', 'tp.Commercial': 'Shops & commercial', 'tp.Garage': 'Garages',
  'p.plot': 'Plot size', 'p.ares': 'Ares', 'p.ppa': 'Price per are', 'p.space': 'Floor area',
};

const dict: Record<Lang, Record<I18nKey, string>> = { sq, en };
const KEY = 'duoprime.lang';

@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>((localStorage.getItem(KEY) as Lang) === 'en' ? 'en' : 'sq');

  set(l: Lang) {
    this.lang.set(l);
    localStorage.setItem(KEY, l);
    document.documentElement.lang = l;
  }

  t(key: I18nKey | string): string {
    return dict[this.lang()][key as I18nKey] ?? key;
  }

  /** Picks the English text when the site is in English and one exists. */
  pick(sqText: string, enText: string | null | undefined) {
    return this.lang() === 'en' && enText ? enText : sqText;
  }
}

@Pipe({ name: 't', pure: false })
export class TPipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(key: I18nKey | string): string { return this.i18n.t(key); }
}
