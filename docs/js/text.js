export const TEXT = {
  en: {
    other: "বাংলা", navCheck: "Check", navClasses: "Diseases", navAbout: "About",
    install: "Install", installTitle: "Put the app on this device",
    howto: {
      iphone: ["Tap the Share button <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M12 15V3M8 7l4-4 4 4M8 11H5v10h14V11h-3'/></svg>. It is next to the address. If you do not see it, tap ⋯ first.", "Scroll down and tap “Add to Home Screen”.", "Tap “Add”."],
      android: ["Open the ⋮ menu of the browser.", "Tap “Install app” or “Add to Home screen”.", "Tap “Install”."],
      computer: ["Click the install icon at the right end of the address bar.", "If there is none, open this page in Chrome or Edge."],
      inside: ["This page is open inside another app. Open the ⋮ or ⋯ menu.", "Tap “Open in browser”, or open the page in Chrome (on an iPhone: Safari).", "Then tap “Install” here again."],
    }, installNote: "The app is free. Open it once with internet from the new icon; after that it works without.",
    title: "Check a bean or gourd plant from a photo",
    lead: "Give one clear photo of a leaf, pod or fruit of hyacinth bean or bottle gourd. The photo stays on your phone.",
    cropAsk: "Which plant is it?", cropFix: "Wrong plant? Choose the right one.", cropBean: "Bean", cropGourd: "Gourd",
    take: "Take a photo", choose: "Choose a photo", again: "Check another photo", sure: (p) => `The app is ${p}% sure`, sureNote: "This is the app’s own estimate. It does not prove the disease.", sureNoteFine: "This is the app’s own estimate. It does not prove that the plant is healthy.",
    preview: "See the report", close: "Close", zoom: "Tap the page to make it larger", pdf: "Download report (PDF)", pdfBusy: "Making the report", pdfFail: "The report could not be made. Try again.", pdfPhoto: "The photo", pdfMap: "Where the app looked (bright = strong influence)",
    tips: ["Take one leaf, one pod or one fruit in each photo, from close by, without other leaves or things behind it.", "Keep all of it inside the photo, near the middle. If it looks small on a plain surface, the app brings it closer by itself.", "Use daylight and hold still, so the photo is sharp."],
    tryTitle: "Or try an example photo", wipeMap: "Slide to see where the app looked", scaleLow: "Little influence", scaleHigh: "Strong influence",
    loading: (p) => `Getting the app ready: ${p}%. Needed only the first time.`, ready: "Ready. Works without internet from now on.",
    readyOnline: "Ready.", loadFail: "The app could not finish loading. Check the internet connection and open the page again.",
    busy: "Checking the photo", badFile: "This file could not be opened as a photo. Choose a JPG or PNG photo.", failed: "The check did not finish. Try the photo again.",
    sick: "Signs of disease", fine: "No sign of disease", part: { leaf: "leaf", pod: "pod", fruit: "fruit" }, crop: { bean: "Hyacinth bean", gourd: "Bottle gourd" }, of: { bean: "a bean plant", gourd: "a gourd plant" },
    other_: ["No bean or gourd found", "The app could not recognise a hyacinth bean or bottle gourd plant in this photo. Give a photo of one leaf, pod or fruit of one of these two plants."],
    unknown: ["Not recognised", "The photo does not match any bean or gourd photo that the app knows well enough, so it names no disease. If this is a bean or gourd plant, choose it below and the app will look again."],
    unknownNamed: ["Not recognised", "The photo does not match any of the ten kinds that the app knows well enough, so it names no disease. It may be another disease. Take a clearer photo, or show the plant to an agriculture officer."],
    mismatch: (name, of) => [`This does not look like ${of}`, `You chose ${name.toLowerCase()}, but the photo does not look like one to the app. Choose the other plant, or give another photo.`],
    signs: "Symptoms", now: "Remedy: what to do now", next: "Prevention: what to do next", todo: "What to do", looks: "How it looks", more: "Symptoms, remedy and prevention", sources: "Sources:", confirm: "This is a computer’s guess from one photo, not a laboratory test. Before you spray or pull out plants, ask your local agriculture officer or call the Krishi Call Centre, 16123.",
    classesTitle: "What the app can recognise", classesLead: "Ten kinds of photo, from two crops. Another disease of these crops can get “not recognised” or a wrong name.",
    aboutTitle: "About this app", speedTitle: "Test the speed on this phone", speedLead: "Runs the check 50 times on an example photo and shows how long it took. Takes one to four minutes, depending on the phone.",
    speedRun: "Run the speed test", speedBusy: (i, n) => `Running: ${i} of ${n}`, speedCopy: "Copy the result", copied: "Copied",
    about: `
<p>The app compares your photo with what it learned from 5,333 photos of hyacinth bean and bottle gourd: 2,916 of our own collection and 2,417 of three other teams. It uses a neural network, ConvNeXt-Tiny, that runs inside the browser. A leaf that is small in the photo is first found and brought closer. No photo is sent anywhere.</p>
<h2>How often is it right?</h2>
<table>
<tr><th>100 photos of</th><th>Right</th><th>Wrong</th><th>Not recognised</th></tr>
<tr><td>Our own collection (590 test photos)</td><td>100</td><td>0</td><td>0</td></tr>
<tr><td>Other teams (3,432 leaf photos)</td><td>70</td><td>6</td><td>24</td></tr>
<tr><td>The same, when the plant is named</td><td>78</td><td>8</td><td>14</td></tr>
</table>
<p>The app names a class only when it is at least 81% sure. That limit was chosen on the photos of the other teams, so that nine of ten names shown there are right. Each team’s photos were checked by a model that had never seen photos of that team; for three of the four teams this was a sister model, trained in the same way without that team.</p>
<p>The percentage beside a name says how sure the app is, not how badly the plant is ill. On the photos of other teams, 75 of 100 names shown with 81 to 89% were right, and 97 of 100 names shown with 90% or more. When you name the plant yourself, it is 80 and 93. Of the 205 wrong names, 127 were downy mildew of gourd taken for gray mold.</p>
<p>Before that, the app looks whether the photo shows bean or gourd at all. It refused 2,002 of 2,028 photos of other plants, vegetables, landscapes, drawings, people, animals, screenshots and other things. 14 got a disease or healthy name by mistake, 5 of them among the 238 single leaves of other plants on white paper. It also refused 1 of our 590 test photos and 40 of 600 bean leaves of the one team whose photos the model never learned from. The table above leaves this step out.</p>
<p>Pods, fruits, halo blight and gray mold were never tested on photos from other teams.</p>
<h2>What the colours mean</h2>
<p>The slider under the photo uncovers a map of the places that spoke most for the result (LayerCAM). The map is coarse, 7 by 7 cells, and it can light up the background too, even when the answer is right. Take it as a hint, not as proof.</p>
<h2>Where the photos and advice come from</h2>
<p>Photos: the authors’ dataset, <a href="https://doi.org/10.17632/w63d7xnrj5">doi:10.17632/w63d7xnrj5</a>, which includes bean photos by <a href="https://doi.org/10.17632/3km9d246z2.3">Mojumdar et al.</a> (CC BY 4.0). Photos of other teams on Mendeley Data (CC BY 4.0): <a href="https://doi.org/10.17632/n67gctmjyj.3">n67gctmjyj</a>, <a href="https://doi.org/10.17632/hvz9xh7c9t.3">hvz9xh7c9t</a>, <a href="https://doi.org/10.17632/ykvcrjffzd.1">ykvcrjffzd</a> for learning and testing, <a href="https://doi.org/10.17632/6m8ms6ptd4.1">6m8ms6ptd4</a> for testing only. The check for bean or gourd learned from photos of other plants and things: Flavia, the cassava set of TensorFlow Datasets, iNaturalist 2021, COCO and Open Images.</p>
<p>Symptoms, remedies and prevention: from the Department of Agricultural Extension (Krishoker Janala), the Agriculture Information Service (Krishi Kotha), a review of country bean diseases in Bangladesh and university extension pages. The links are under each disease. The app names a type of medicine only for after an officer has confirmed the disease, and never a dose of a pesticide.</p>
<p>Code of the study: <a href="https://github.com/mdnafijulislam/bean-paper">github.com/mdnafijulislam/bean-paper</a>.</p>`,
  },
  bn: {
    other: "English", navCheck: "পরীক্ষা", navClasses: "রোগের তালিকা", navAbout: "অ্যাপ সম্পর্কে",
    install: "ইনস্টল", installTitle: "অ্যাপটা এই ফোনে বা কম্পিউটারে রাখুন",
    howto: {
      iphone: ["শেয়ার বোতামে <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M12 15V3M8 7l4-4 4 4M8 11H5v10h14V11h-3'/></svg> চাপুন। এটা ঠিকানার পাশে থাকে। না দেখলে আগে ⋯ চাপুন।", "নিচে গিয়ে “Add to Home Screen” চাপুন।", "“Add” চাপুন।"],
      android: ["ব্রাউজারের ⋮ মেনু খুলুন।", "“Install app” বা “Add to Home screen” চাপুন।", "“Install” চাপুন।"],
      computer: ["ঠিকানার ঘরের ডান দিকে ইনস্টল চিহ্নে চাপুন।", "চিহ্নটা না থাকলে এই পাতা Chrome বা Edge-এ খুলুন।"],
      inside: ["পাতাটা এখন অন্য অ্যাপের ভেতরে খোলা আছে। ⋮ বা ⋯ মেনু খুলুন।", "“Open in browser” চাপুন, বা পাতাটা Chrome-এ (আইফোনে Safari-তে) খুলুন।", "তারপর এখানে আবার “ইনস্টল” চাপুন।"],
    }, installNote: "অ্যাপটা ফ্রি। নতুন আইকন থেকে একবার ইন্টারনেটসহ খুলুন, এরপর ইন্টারনেট ছাড়াও চলবে।",
    title: "ছবি দিয়ে শিম ও লাউ গাছের রোগ চিনুন",
    lead: "শিম বা লাউয়ের একটা পাতা বা ফলের পরিষ্কার ছবি দিন। ছবি আপনার ফোনেই থাকে, কোথাও পাঠানো হয় না।",
    cropAsk: "এটা কোন গাছ?", cropFix: "গাছ ভুল ধরেছে? ঠিকটা বেছে দিন।", cropBean: "শিম", cropGourd: "লাউ",
    take: "ছবি তুলুন", choose: "ছবি বেছে নিন", again: "আরেকটা ছবি দেখুন", sure: (p) => `অ্যাপ ${bnNum(p)}% নিশ্চিত`, sureNote: "এটা অ্যাপের নিজের হিসাব, রোগের প্রমাণ না।", sureNoteFine: "এটা অ্যাপের নিজের হিসাব, গাছ সুস্থ থাকার প্রমাণ না।",
    preview: "রিপোর্ট দেখুন", close: "বন্ধ করুন", zoom: "বড় করে দেখতে পাতায় চাপ দিন", pdf: "রিপোর্ট নামান (PDF)", pdfBusy: "রিপোর্ট তৈরি হচ্ছে", pdfFail: "রিপোর্ট তৈরি হয়নি। আবার চেষ্টা করুন।", pdfPhoto: "আপনার ছবি", pdfMap: "অ্যাপ কোথায় দেখেছে (উজ্জ্বল = বেশি গুরুত্ব)",
    tips: ["কাছ থেকে একটা পাতা, একটা শিম বা একটা লাউয়ের ছবি তুলুন। পেছনে অন্য পাতা বা জিনিস যেন না থাকে।", "পুরোটা ছবির ভেতরে, মাঝামাঝি রাখুন। খালি জায়গার ওপর ছোট দেখালে অ্যাপ নিজেই সেটা কাছে এনে দেখে।", "দিনের আলোয় হাত স্থির রেখে তুলুন, যেন ছবি ঝাপসা না হয়।"],
    tryTitle: "অথবা নমুনা ছবি দিয়ে দেখুন", wipeMap: "অ্যাপ কোথায় দেখেছে, টেনে দেখুন", scaleLow: "কম গুরুত্ব", scaleHigh: "বেশি গুরুত্ব",
    loading: (p) => `অ্যাপ তৈরি হচ্ছে: ${bnNum(p)}%। শুধু প্রথমবার লাগবে।`, ready: "তৈরি। এখন থেকে ইন্টারনেট ছাড়াও চলবে।",
    readyOnline: "তৈরি।", loadFail: "অ্যাপ পুরোটা নামেনি। ইন্টারনেট সংযোগ দেখে পাতাটা আবার খুলুন।",
    busy: "ছবি পরীক্ষা হচ্ছে", badFile: "এই ফাইলটা ছবি হিসেবে খোলা যায়নি। একটা JPG বা PNG ছবি বেছে নিন।", failed: "পরীক্ষা শেষ হয়নি। ছবিটা আবার দিন।",
    sick: "রোগের লক্ষণ আছে", fine: "রোগের লক্ষণ নেই", part: { leaf: "পাতা", pod: "শিম (ফল)", fruit: "ফল" }, crop: { bean: "শিম", gourd: "লাউ" }, of: { bean: "শিমের", gourd: "লাউয়ের" },
    other_: ["শিম বা লাউ পাওয়া যায়নি", "এই ছবিতে অ্যাপ শিম বা লাউ গাছ চিনতে পারেনি। শিম বা লাউয়ের একটা পাতা বা ফলের ছবি দিন।"],
    unknown: ["চেনা যায়নি", "অ্যাপ শিম বা লাউয়ের যেসব ছবি চেনে, তার কোনোটার সাথে এই ছবি ভালোভাবে মেলেনি। তাই কোনো রোগের নাম দেখানো হলো না। এটা যদি শিম বা লাউ গাছ হয়, নিচে বেছে দিন, অ্যাপ আবার দেখবে।"],
    unknownNamed: ["চেনা যায়নি", "অ্যাপ যে দশ ধরনের ছবি চেনে, তার কোনোটার সাথে ভালোভাবে মেলেনি। তাই কোনো রোগের নাম দেখানো হলো না। এটা অন্য রোগও হতে পারে। আরও পরিষ্কার ছবি দিন, অথবা কৃষি কর্মকর্তাকে দেখান।"],
    mismatch: (name, of) => [`এটা ${of} ছবি মনে হচ্ছে না`, `আপনি ${name} বেছেছেন, কিন্তু ছবিটা অ্যাপের কাছে ${of} মতো লাগছে না। অন্য গাছটা বেছে দেখুন, অথবা আরেকটা ছবি দিন।`],
    signs: "লক্ষণ", now: "প্রতিকার: এখন যা করবেন", next: "করণীয়: যেন আবার না হয়", todo: "করণীয়", looks: "দেখতে যেমন", more: "লক্ষণ, প্রতিকার ও করণীয়", sources: "তথ্যের উৎস:", confirm: "এটা একটা ছবি দেখে কম্পিউটারের অনুমান, পরীক্ষাগারের ফল নয়। ওষুধ দেওয়া বা গাছ তোলার আগে স্থানীয় কৃষি কর্মকর্তাকে জিজ্ঞেস করুন, অথবা কৃষি কল সেন্টারে ১৬১২৩ নম্বরে ফোন করুন।",
    classesTitle: "অ্যাপ যা চিনতে পারে", classesLead: "দুই ফসলের দশ ধরনের ছবি। এই ফসলের অন্য রোগ হলে “চেনা যায়নি” দেখাতে পারে, আবার ভুল নামও আসতে পারে।",
    aboutTitle: "অ্যাপ সম্পর্কে", speedTitle: "এই ফোনে গতি মাপুন", speedLead: "একটা নমুনা ছবি ৫০ বার পরীক্ষা করে কত সময় লাগে দেখায়। phone অনুযায়ী এক থেকে চার মিনিট লাগতে পারে।",
    speedRun: "গতি মাপা শুরু করুন", speedBusy: (i, n) => `চলছে: ${bnNum(n)}-এর মধ্যে ${bnNum(i)}`, speedCopy: "ফলাফল কপি করুন", copied: "কপি হয়েছে",
    about: `
<p>শিম ও লাউয়ের ৫,৩৩৩টা ছবি দেখে অ্যাপ যা শিখেছে, আপনার ছবি তার সাথে মিলিয়ে দেখে। এর ২,৯১৬টা আমাদের সংগ্রহের, ২,৪১৭টা অন্য তিন দলের তোলা। ভেতরে আছে ConvNeXt-Tiny নামের একটা neural network, যা ব্রাউজারের ভেতরেই চলে। ছবিতে পাতা ছোট হলে অ্যাপ আগে পাতাটা খুঁজে কাছে আনে। কোনো ছবি কোথাও পাঠানো হয় না।</p>
<h2>কতবার ঠিক বলে?</h2>
<table>
<tr><th>প্রতি ১০০টা ছবি</th><th>ঠিক</th><th>ভুল</th><th>চেনা যায়নি</th></tr>
<tr><td>আমাদের সংগ্রহের (৫৯০টা পরীক্ষার ছবি)</td><td>১০০</td><td>০</td><td>০</td></tr>
<tr><td>অন্য দলের (৩,৪৩২টা পাতার ছবি)</td><td>৭০</td><td>৬</td><td>২৪</td></tr>
<tr><td>একই ছবি, গাছের নাম বলে দিলে</td><td>৭৮</td><td>৮</td><td>১৪</td></tr>
</table>
<p>অন্তত ৮১% নিশ্চিত হলে তবেই অ্যাপ নাম বলে। সীমাটা অন্য দলের ছবি দেখেই ঠিক করা, যাতে সেখানে দেখানো প্রতি দশটা নামের নয়টা ঠিক হয়। প্রতিটা দলের ছবি এমন model দিয়ে পরীক্ষা করা হয়েছে, যেটা ওই দলের ছবি আগে কখনো দেখেনি। চার দলের তিনটার জন্য এটা ছিল একই নিয়মে শেখানো আরেকটা model, যার শেখার ছবিতে ওই দলের ছবি ছিল না।</p>
<p>নামের সাথে যে % দেখায়, তা অ্যাপ কতটা নিশ্চিত তার হিসাব। রোগ কতটা বেশি, তার হিসাব না। অন্য দলের ছবিতে ৮১ থেকে ৮৯% দেখানো ১০০টা নামের ৭৫টা ঠিক ছিল, আর ৯০% বা তার বেশি দেখানো ১০০টার ৯৭টা। গাছের নাম আপনি বলে দিলে হিসাবটা ৮০ আর ৯৩। ২০৫টা ভুল নামের ১২৭টাতেই লাউয়ের ডাউনি মিলডিউকে ধূসর ছাতা রোগ বলেছে।</p>
<p>তার আগে অ্যাপ দেখে, ছবিটা আদৌ শিম বা লাউয়ের কি না। অন্য গাছ, সবজি, প্রাকৃতিক দৃশ্য, আঁকা ছবি, মানুষ, প্রাণী, স্ক্রিনশট আর অন্য জিনিসের ২,০২৮টা ছবির ২,০০২টা অ্যাপ ফিরিয়ে দিয়েছে। ভুল করে নাম দিয়েছে ১৪টায়, তার ৫টা সাদা কাগজে রাখা অন্য গাছের একটা পাতার ছবি (এমন ছবি ছিল ২৩৮টা)। আমাদের ৫৯০টা পরীক্ষার ছবির ১টা আর যে দলের ছবি থেকে model কিছুই শেখেনি, তাদের ৬০০টা শিম পাতার ৪০টাও অ্যাপ ফিরিয়ে দিয়েছে। ওপরের ছকে এই ধাপটা ধরা নেই।</p>
<p>শিম (ফল), লাউ (ফল), হ্যালো ব্লাইট আর ধূসর ছাতা রোগ অন্য দলের ছবি দিয়ে পরীক্ষা করা হয়নি।</p>
<h2>রঙের মানে কী</h2>
<p>ছবির নিচের দাগটা টানলে দেখা যায়, কোন জায়গাগুলো দেখে অ্যাপ এই উত্তর দিয়েছে (LayerCAM)। map-টা মোটা দাগের, মাত্র ৭ × ৭ ঘরের। উত্তর ঠিক হলেও পেছনের অংশ উজ্জ্বল দেখাতে পারে। তাই এটাকে ইঙ্গিত ধরুন, প্রমাণ নয়।</p>
<h2>ছবি ও পরামর্শ কোথা থেকে</h2>
<p>ছবি: লেখকদের dataset, <a href="https://doi.org/10.17632/w63d7xnrj5">doi:10.17632/w63d7xnrj5</a>। এতে <a href="https://doi.org/10.17632/3km9d246z2.3">Mojumdar et al.</a>-এর শিমের ছবিও আছে (CC BY 4.0)। অন্য দলের ছবি Mendeley Data থেকে (CC BY 4.0): শেখা ও পরীক্ষার জন্য <a href="https://doi.org/10.17632/n67gctmjyj.3">n67gctmjyj</a>, <a href="https://doi.org/10.17632/hvz9xh7c9t.3">hvz9xh7c9t</a>, <a href="https://doi.org/10.17632/ykvcrjffzd.1">ykvcrjffzd</a>, শুধু পরীক্ষার জন্য <a href="https://doi.org/10.17632/6m8ms6ptd4.1">6m8ms6ptd4</a>। শিম বা লাউ কি না, সেই যাচাই শেখানো হয়েছে অন্য গাছ আর জিনিসের ছবি দিয়ে: Flavia, TensorFlow Datasets-এর cassava, iNaturalist 2021, COCO আর Open Images।</p>
<p>লক্ষণ, প্রতিকার ও করণীয়: কৃষি সম্প্রসারণ অধিদপ্তরের কৃষকের জানালা, কৃষি তথ্য সার্ভিসের কৃষিকথা, বাংলাদেশে শিমের রোগ নিয়ে একটা গবেষণা পর্যালোচনা আর কয়েকটা বিশ্ববিদ্যালয়ের কৃষি পাতা থেকে নেওয়া। প্রতিটা রোগের নিচে link আছে। কৃষি কর্মকর্তা রোগ নিশ্চিত করার পরে কোন ধরনের ওষুধ লাগতে পারে, অ্যাপ শুধু সেটুকু বলে; কীটনাশক বা ছত্রাকনাশকের মাত্রা কখনো বলে না।</p>
<p>গবেষণার code: <a href="https://github.com/mdnafijulislam/bean-paper">github.com/mdnafijulislam/bean-paper</a>।</p>`,
  },
};

export function bnNum(x) { return String(x).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]); }
