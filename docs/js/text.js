export const TEXT = {
  en: {
    other: "বাংলা", navCheck: "Check", navClasses: "Diseases", navAbout: "About",
    title: "Check a bean or gourd plant from a photo",
    lead: "Take a photo of one leaf, pod or fruit of hyacinth bean or bottle gourd. The photo stays on your phone.",
    cropAsk: "Which plant? Naming it helps.", cropAny: "I don’t know", cropBean: "Bean", cropGourd: "Gourd",
    take: "Take a photo", choose: "Choose a photo", again: "Take another photo",
    tips: ["Lay one leaf, pod or fruit on white paper or cloth. The app learned from photos like that.", "Keep it in the middle, with a little space on every side. The app looks only at the middle square of the photo.", "Use daylight and hold still, so the photo is sharp."],
    tryTitle: "Or try an example photo", wipeMap: "Slide to see where the app looked", scaleLow: "Little influence", scaleHigh: "Strong influence",
    loading: (p) => `Getting the app ready: ${p}%. Needed only the first time.`, ready: "Ready. Works without internet from now on.",
    readyOnline: "Ready.", loadFail: "The app could not finish loading. Check the internet connection and open the page again.",
    busy: "Checking the photo", badFile: "This file could not be opened as a photo. Choose a JPG or PNG photo.", failed: "The check did not finish. Try the photo again.",
    sick: "Signs of disease", fine: "No sign of disease", unsure: "Not sure", closest: "Closest match:", part: { leaf: "leaf", pod: "pod", fruit: "fruit" }, crop: { bean: "Hyacinth bean", gourd: "Bottle gourd" },
    warn: "The app is not sure about this photo. Compare the symptoms below with your plant and follow the advice only if they match. If not, take a sharper photo in daylight on white paper, or ask an agriculture officer.",
    warnFine: "The app is not sure about this photo. If you see spots, yellow patches or rot, the plant may be sick even so. Take a sharper photo in daylight on white paper, or ask an agriculture officer.",
    signs: "Symptoms", now: "Remedy: what to do now", next: "Prevention: what to do next", todo: "What to do", looks: "How it looks", more: "Symptoms, remedy and prevention", sources: "Sources:", confirm: "This is a computer’s guess from one photo, not a laboratory test. Before you spray or pull out plants, ask your local agriculture officer or call the Krishi Call Centre, 16123.",
    classesTitle: "What the app can recognise", classesLead: "Ten kinds of photo, from two crops. Any other plant or disease will get a wrong answer or a “not sure”.",
    aboutTitle: "About this app", speedTitle: "Test the speed on this phone", speedLead: "Runs the check 50 times on an example photo and shows how long it took. Takes one to four minutes, depending on the phone.",
    speedRun: "Run the speed test", speedBusy: (i, n) => `Running: ${i} of ${n}`, speedCopy: "Copy the result", copied: "Copied",
    about: `
<p>The app compares your photo with what it learned from 5,333 photos of hyacinth bean and bottle gourd: 2,916 of our own collection and 2,417 of three other teams. It uses a neural network, ConvNeXt-Tiny, that runs inside the browser. No photo is sent anywhere.</p>
<h2>How often is it right?</h2>
<table>
<tr><th>Photos</th><th>Right answers</th></tr>
<tr><td>Test photos from the same collection as the training photos</td><td>590 of 590</td></tr>
<tr><td>Bean leaves photographed by two other teams</td><td>1,333 of 1,708</td></tr>
<tr><td>Gourd leaves photographed by two other teams</td><td>1,357 of 1,724</td></tr>
</table>
<p>The photos of each other team were checked by a model that had never seen photos of that team. For three of the four teams this was a sister model, trained in the same way without that team. When the plant was named, 90 of every 100 answers on these photos were right, instead of 78.</p>
<p>The app says “not sure” when its best match is weaker than usual for that class. On the photos of the other teams this warning caught 92 of every 100 wrong answers, but it also appeared on 71 of every 100 right ones. In all, 3 of every 4 of those photos got a “not sure”. It appeared on all 200 everyday photos of other things.</p>
<p>Pods, fruits, halo blight and gray mold were never tested on photos from other teams.</p>
<h2>What the colours mean</h2>
<p>The slider under the photo uncovers a map of the places that spoke most for the result (LayerCAM). The map is coarse, 7 by 7 cells, and it can light up the background too, even when the answer is right. Take it as a hint, not as proof.</p>
<h2>Where the photos and advice come from</h2>
<p>Photos: the authors’ dataset, <a href="https://doi.org/10.17632/w63d7xnrj5">doi:10.17632/w63d7xnrj5</a>, which includes bean photos by <a href="https://doi.org/10.17632/3km9d246z2.3">Mojumdar et al.</a> (CC BY 4.0). Photos of other teams on Mendeley Data (CC BY 4.0): <a href="https://doi.org/10.17632/n67gctmjyj.3">n67gctmjyj</a>, <a href="https://doi.org/10.17632/hvz9xh7c9t.3">hvz9xh7c9t</a>, <a href="https://doi.org/10.17632/ykvcrjffzd.1">ykvcrjffzd</a> for learning and testing, <a href="https://doi.org/10.17632/6m8ms6ptd4.1">6m8ms6ptd4</a> for testing only.</p>
<p>Symptoms, remedies and prevention: from the Department of Agricultural Extension (Krishoker Janala), the Agriculture Information Service (Krishi Kotha), a review of country bean diseases in Bangladesh and university extension pages. The links are under each disease. The app names a type of medicine only for after an officer has confirmed the disease, and never a dose of a pesticide.</p>
<p>Code of the study: <a href="https://github.com/mdnafijulislam/bean-paper">github.com/mdnafijulislam/bean-paper</a>.</p>`,
  },
  bn: {
    other: "English", navCheck: "পরীক্ষা", navClasses: "রোগের তালিকা", navAbout: "অ্যাপ সম্পর্কে",
    title: "ছবি তুলে শিম ও লাউ গাছের রোগ দেখুন",
    lead: "শিম বা লাউয়ের একটা পাতা বা ফলের ছবি তুলুন। ছবি আপনার ফোনেই থাকে, কোথাও পাঠানো হয় না।",
    cropAsk: "এটা কোন গাছ? জানলে বলে দিন।", cropAny: "জানি না", cropBean: "শিম", cropGourd: "লাউ",
    take: "ছবি তুলুন", choose: "ছবি বেছে নিন", again: "আরেকটা ছবি তুলুন",
    tips: ["সাদা কাগজ বা কাপড়ের ওপর একটা পাতা, শিম বা লাউ রাখুন। অ্যাপ এমন ছবি দেখেই শিখেছে।", "মাঝখানে রাখুন, চারপাশে একটু জায়গা রেখে। অ্যাপ ছবির মাঝের চারকোনা অংশটাই শুধু দেখে।", "দিনের আলোয় হাত স্থির রেখে তুলুন, যেন ছবি ঝাপসা না হয়।"],
    tryTitle: "অথবা নমুনা ছবি দিয়ে দেখুন", wipeMap: "অ্যাপ কোথায় দেখেছে, টেনে দেখুন", scaleLow: "কম গুরুত্ব", scaleHigh: "বেশি গুরুত্ব",
    loading: (p) => `অ্যাপ তৈরি হচ্ছে: ${bnNum(p)}%। শুধু প্রথমবার লাগবে।`, ready: "তৈরি। এখন থেকে ইন্টারনেট ছাড়াও চলবে।",
    readyOnline: "তৈরি।", loadFail: "অ্যাপ পুরোটা নামেনি। ইন্টারনেট সংযোগ দেখে পাতাটা আবার খুলুন।",
    busy: "ছবি পরীক্ষা হচ্ছে", badFile: "এই ফাইলটা ছবি হিসেবে খোলা যায়নি। একটা JPG বা PNG ছবি বেছে নিন।", failed: "পরীক্ষা শেষ হয়নি। ছবিটা আবার দিন।",
    sick: "রোগের লক্ষণ আছে", fine: "রোগের লক্ষণ নেই", unsure: "নিশ্চিত নয়", closest: "সবচেয়ে কাছাকাছি:", part: { leaf: "পাতা", pod: "শিম (ফল)", fruit: "ফল" }, crop: { bean: "শিম", gourd: "লাউ" },
    warn: "এই ছবি নিয়ে অ্যাপ নিশ্চিত নয়। নিচের লক্ষণ আপনার গাছের সাথে মেলান, মিললে তবেই পরামর্শ মানুন। না মিললে সাদা কাগজের ওপর রেখে দিনের আলোয় পরিষ্কার ছবি তুলুন, অথবা কৃষি কর্মকর্তাকে দেখান।",
    warnFine: "এই ছবি নিয়ে অ্যাপ নিশ্চিত নয়। দাগ, হলুদ ছোপ বা পচন দেখলে ধরে নেবেন রোগ থাকতে পারে। সাদা কাগজের ওপর রেখে দিনের আলোয় পরিষ্কার ছবি তুলুন, অথবা কৃষি কর্মকর্তাকে দেখান।",
    signs: "লক্ষণ", now: "প্রতিকার: এখন যা করবেন", next: "করণীয়: যেন আবার না হয়", todo: "করণীয়", looks: "দেখতে যেমন", more: "লক্ষণ, প্রতিকার ও করণীয়", sources: "তথ্যের উৎস:", confirm: "এটা একটা ছবি দেখে কম্পিউটারের অনুমান, পরীক্ষাগারের ফল নয়। ওষুধ দেওয়া বা গাছ তোলার আগে স্থানীয় কৃষি কর্মকর্তাকে জিজ্ঞেস করুন, অথবা কৃষি কল সেন্টারে ১৬১২৩ নম্বরে ফোন করুন।",
    classesTitle: "অ্যাপ যা চিনতে পারে", classesLead: "দুই ফসলের দশ ধরনের ছবি। অন্য গাছ বা অন্য রোগ হলে ভুল উত্তর আসবে, অথবা “নিশ্চিত নয়” দেখাবে।",
    aboutTitle: "অ্যাপ সম্পর্কে", speedTitle: "এই ফোনে গতি মাপুন", speedLead: "একটা নমুনা ছবি ৫০ বার পরীক্ষা করে কত সময় লাগে দেখায়। phone অনুযায়ী এক থেকে চার মিনিট লাগতে পারে।",
    speedRun: "গতি মাপা শুরু করুন", speedBusy: (i, n) => `চলছে: ${bnNum(n)}-এর মধ্যে ${bnNum(i)}`, speedCopy: "ফলাফল কপি করুন", copied: "কপি হয়েছে",
    about: `
<p>শিম ও লাউয়ের ৫,৩৩৩টা ছবি দেখে অ্যাপ যা শিখেছে, আপনার ছবি তার সাথে মিলিয়ে দেখে। এর ২,৯১৬টা আমাদের সংগ্রহের, ২,৪১৭টা অন্য তিন দলের তোলা। ভেতরে আছে ConvNeXt-Tiny নামের একটা neural network, যা ব্রাউজারের ভেতরেই চলে। কোনো ছবি কোথাও পাঠানো হয় না।</p>
<h2>কতবার ঠিক বলে?</h2>
<table>
<tr><th>ছবি</th><th>ঠিক উত্তর</th></tr>
<tr><td>শেখার ছবির একই সংগ্রহের পরীক্ষার ছবি</td><td>৫৯০-এর মধ্যে ৫৯০</td></tr>
<tr><td>অন্য দুই দলের তোলা শিম পাতার ছবি</td><td>১,৭০৮-এর মধ্যে ১,৩৩৩</td></tr>
<tr><td>অন্য দুই দলের তোলা লাউ পাতার ছবি</td><td>১,৭২৪-এর মধ্যে ১,৩৫৭</td></tr>
</table>
<p>প্রতিটা দলের ছবি এমন model দিয়ে পরীক্ষা করা হয়েছে, যেটা ওই দলের ছবি আগে কখনো দেখেনি। চার দলের তিনটার জন্য এটা ছিল একই নিয়মে শেখানো আরেকটা model, যার শেখার ছবিতে ওই দলের ছবি ছিল না। গাছের নাম বলে দিলে এই ছবিগুলোর প্রতি ১০০টা উত্তরের ৯০টা ঠিক হয়েছে, না বললে ৭৮টা।</p>
<p>সবচেয়ে কাছের মিল ওই রোগের স্বাভাবিক মিলের চেয়ে দুর্বল হলে অ্যাপ “নিশ্চিত নয়” বলে। অন্য দলগুলোর ছবিতে এই সতর্কতা প্রতি ১০০টা ভুল উত্তরের ৯২টা ধরেছে, তবে প্রতি ১০০টা ঠিক উত্তরের ৭১টাতেও এটা দেখিয়েছে। সব মিলিয়ে ওই ছবিগুলোর প্রতি ৪টার ৩টাতেই “নিশ্চিত নয়” এসেছে। অন্য জিনিসের ২০০টা সাধারণ ছবির সবগুলোতেই এই সতর্কতা এসেছে।</p>
<p>শিম (ফল), লাউ (ফল), হ্যালো ব্লাইট আর ধূসর ছাতা রোগ অন্য দলের ছবি দিয়ে পরীক্ষা করা হয়নি।</p>
<h2>রঙের মানে কী</h2>
<p>ছবির নিচের দাগটা টানলে দেখা যায়, কোন জায়গাগুলো দেখে অ্যাপ এই উত্তর দিয়েছে (LayerCAM)। map-টা মোটা দাগের, মাত্র ৭ × ৭ ঘরের। উত্তর ঠিক হলেও পেছনের অংশ উজ্জ্বল দেখাতে পারে। তাই এটাকে ইঙ্গিত ধরুন, প্রমাণ নয়।</p>
<h2>ছবি ও পরামর্শ কোথা থেকে</h2>
<p>ছবি: লেখকদের dataset, <a href="https://doi.org/10.17632/w63d7xnrj5">doi:10.17632/w63d7xnrj5</a>। এতে <a href="https://doi.org/10.17632/3km9d246z2.3">Mojumdar et al.</a>-এর শিমের ছবিও আছে (CC BY 4.0)। অন্য দলের ছবি Mendeley Data থেকে (CC BY 4.0): শেখা ও পরীক্ষার জন্য <a href="https://doi.org/10.17632/n67gctmjyj.3">n67gctmjyj</a>, <a href="https://doi.org/10.17632/hvz9xh7c9t.3">hvz9xh7c9t</a>, <a href="https://doi.org/10.17632/ykvcrjffzd.1">ykvcrjffzd</a>, শুধু পরীক্ষার জন্য <a href="https://doi.org/10.17632/6m8ms6ptd4.1">6m8ms6ptd4</a>।</p>
<p>লক্ষণ, প্রতিকার ও করণীয়: কৃষি সম্প্রসারণ অধিদপ্তরের কৃষকের জানালা, কৃষি তথ্য সার্ভিসের কৃষিকথা, বাংলাদেশে শিমের রোগ নিয়ে একটা গবেষণা পর্যালোচনা আর কয়েকটা বিশ্ববিদ্যালয়ের কৃষি পাতা থেকে নেওয়া। প্রতিটা রোগের নিচে link আছে। কৃষি কর্মকর্তা রোগ নিশ্চিত করার পরে কোন ধরনের ওষুধ লাগতে পারে, অ্যাপ শুধু সেটুকু বলে; কীটনাশক বা ছত্রাকনাশকের মাত্রা কখনো বলে না।</p>
<p>গবেষণার code: <a href="https://github.com/mdnafijulislam/bean-paper">github.com/mdnafijulislam/bean-paper</a>।</p>`,
  },
};

export function bnNum(x) { return String(x).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]); }
