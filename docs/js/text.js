export const TEXT = {
  en: {
    other: "বাংলা", navCheck: "Check", navClasses: "Diseases", navAbout: "About",
    title: "Check a bean or gourd plant from a photo",
    lead: "Take a photo of one leaf, pod or fruit of hyacinth bean or bottle gourd. The photo stays on your phone.",
    cropAsk: "Which plant is it?", cropAny: "I don’t know", cropBean: "Bean", cropGourd: "Gourd",
    take: "Take a photo", choose: "Choose a photo", again: "Take another photo",
    tips: ["Lay one leaf, pod or fruit on white paper or cloth. The app learned from photos like that.", "Keep it in the middle, with a little space on every side. The app looks only at the middle square of the photo.", "Use daylight and hold still, so the photo is sharp."],
    tryTitle: "Or try an example photo", wipeMap: "Slide to see where the app looked", scaleLow: "Little influence", scaleHigh: "Strong influence",
    loading: (p) => `Getting the app ready: ${p}%. Needed only the first time.`, ready: "Ready. Works without internet from now on.",
    readyOnline: "Ready.", loadFail: "The app could not finish loading. Check the internet connection and open the page again.",
    busy: "Checking the photo", badFile: "This file could not be opened as a photo. Choose a JPG or PNG photo.", failed: "The check did not finish. Try the photo again.",
    sick: "Signs of disease", fine: "No sign of disease", unsure: "Not sure", closest: "Closest match:", part: { leaf: "leaf", pod: "pod", fruit: "fruit" }, crop: { bean: "Hyacinth bean", gourd: "Bottle gourd" },
    warn: "The app is not sure about this photo. It may show another plant or a disease the app does not know. Do not act on this result. Take a sharper photo in daylight, on white paper, or ask an agriculture officer.",
    chances: "Most likely matches", todo: "What you can do", confirm: "This is a computer’s guess from one photo, not a laboratory test. Before you spray or pull out plants, ask your local agriculture officer or call the Krishi Call Centre, 16123.",
    classesTitle: "What the app can recognise", classesLead: "Ten kinds of photo, from two crops. Any other plant or disease will get a wrong answer or a “not sure”.",
    aboutTitle: "About this app", speedTitle: "Test the speed on this phone", speedLead: "Runs the check 50 times on an example photo and shows how long it took. Takes about half a minute.",
    speedRun: "Run the speed test", speedBusy: (i, n) => `Running: ${i} of ${n}`, speedCopy: "Copy the result", copied: "Copied",
    about: `
<p>The app compares your photo with what it learned from 2,916 photos of hyacinth bean and bottle gourd. It uses a small neural network, MobileNetV3-Large, that runs inside the browser. No photo is sent anywhere.</p>
<h2>How often is it right?</h2>
<table>
<tr><th>Photos</th><th>Right answers</th></tr>
<tr><td>Test photos from the same collection as the training photos</td><td>588 of 590</td></tr>
<tr><td>Bean leaves photographed by two other teams</td><td>1,296 of 1,708</td></tr>
<tr><td>Gourd leaves photographed by two other teams</td><td>610 of 1,724</td></tr>
</table>
<p>On photos from other places the app is often wrong, above all for gourd leaves. That is why it says “not sure” when its best match is below 68%. On the photos of the other teams this warning caught 97 of every 100 wrong answers, but it also appeared on 84 of every 100 right ones. In all, 9 of every 10 of those photos got a “not sure”. It appeared on 193 of 200 everyday photos of other things.</p>
<p>Pods, fruits, halo blight and gray mold were never tested on photos from other teams.</p>
<h2>What the colours mean</h2>
<p>The slider under the photo uncovers a map of the places that spoke most for the result (LayerCAM). The map is coarse, 7 by 7 cells, and with this small network it often lights up the background too, even when the answer is right. Take it as a hint, not as proof.</p>
<h2>Where the photos and advice come from</h2>
<p>Photos: the authors’ dataset, <a href="https://doi.org/10.17632/w63d7xnrj5">doi:10.17632/w63d7xnrj5</a>, which includes bean photos by <a href="https://doi.org/10.17632/3km9d246z2.3">Mojumdar et al.</a> (CC BY 4.0).</p>
<p>Advice: general crop hygiene from extension pages on <a href="https://www.umass.edu/agriculture-food-environment/vegetable/fact-sheets/bean-halo-blight">halo blight</a>, <a href="https://extension.umn.edu/diseases/downy-mildew-cucurbits">downy mildew</a>, <a href="https://www.missouribotanicalgarden.org/gardens-gardening/your-garden/help-for-the-home-gardener/advice-tips-resources/pests-and-problems/environmental/blossom-end-rot/blossom-end-rot-of-cucurbits.aspx">blossom end rot</a> and <a href="https://extension.usu.edu/planthealth/ipm/notes_ag/veg-gray-mold">gray mold</a>. The app never recommends a pesticide.</p>
<p>Code of the study: <a href="https://github.com/mdnafijulislam/bean-paper">github.com/mdnafijulislam/bean-paper</a>.</p>`,
  },
  bn: {
    other: "English", navCheck: "পরীক্ষা", navClasses: "রোগের তালিকা", navAbout: "অ্যাপ সম্পর্কে",
    title: "ছবি তুলে শিম ও লাউ গাছের রোগ দেখুন",
    lead: "শিম বা লাউয়ের একটা পাতা বা ফলের ছবি তুলুন। ছবি আপনার ফোনেই থাকে, কোথাও পাঠানো হয় না।",
    cropAsk: "এটা কোন গাছ?", cropAny: "জানি না", cropBean: "শিম", cropGourd: "লাউ",
    take: "ছবি তুলুন", choose: "ছবি বেছে নিন", again: "আরেকটা ছবি তুলুন",
    tips: ["সাদা কাগজ বা কাপড়ের ওপর একটা পাতা, শিম বা লাউ রাখুন। অ্যাপ এমন ছবি দেখেই শিখেছে।", "মাঝখানে রাখুন, চারপাশে একটু জায়গা রেখে। অ্যাপ ছবির মাঝের চারকোনা অংশটাই শুধু দেখে।", "দিনের আলোয় হাত স্থির রেখে তুলুন, যেন ছবি ঝাপসা না হয়।"],
    tryTitle: "অথবা নমুনা ছবি দিয়ে দেখুন", wipeMap: "অ্যাপ কোথায় দেখেছে, টেনে দেখুন", scaleLow: "কম গুরুত্ব", scaleHigh: "বেশি গুরুত্ব",
    loading: (p) => `অ্যাপ তৈরি হচ্ছে: ${bnNum(p)}%। শুধু প্রথমবার লাগবে।`, ready: "তৈরি। এখন থেকে ইন্টারনেট ছাড়াও চলবে।",
    readyOnline: "তৈরি।", loadFail: "অ্যাপ পুরোটা নামেনি। ইন্টারনেট সংযোগ দেখে পাতাটা আবার খুলুন।",
    busy: "ছবি পরীক্ষা হচ্ছে", badFile: "এই ফাইলটা ছবি হিসেবে খোলা যায়নি। একটা JPG বা PNG ছবি বেছে নিন।", failed: "পরীক্ষা শেষ হয়নি। ছবিটা আবার দিন।",
    sick: "রোগের লক্ষণ আছে", fine: "রোগের লক্ষণ নেই", unsure: "নিশ্চিত নয়", closest: "সবচেয়ে কাছাকাছি:", part: { leaf: "পাতা", pod: "শিম (ফল)", fruit: "ফল" }, crop: { bean: "শিম", gourd: "লাউ" },
    warn: "এই ছবি নিয়ে অ্যাপ নিশ্চিত নয়। এটা অন্য গাছ বা অ্যাপের অজানা রোগ হতে পারে। এই ফল দেখে কোনো ব্যবস্থা নেবেন না। সাদা কাগজের ওপর রেখে দিনের আলোয় পরিষ্কার ছবি তুলুন, অথবা কৃষি কর্মকর্তাকে দেখান।",
    chances: "সবচেয়ে বেশি মিল", todo: "আপনি যা করতে পারেন", confirm: "এটা একটা ছবি দেখে কম্পিউটারের অনুমান, পরীক্ষাগারের ফল নয়। ওষুধ দেওয়া বা গাছ তোলার আগে স্থানীয় কৃষি কর্মকর্তাকে জিজ্ঞেস করুন, অথবা কৃষি কল সেন্টারে ১৬১২৩ নম্বরে ফোন করুন।",
    classesTitle: "অ্যাপ যা চিনতে পারে", classesLead: "দুই ফসলের দশ ধরনের ছবি। অন্য গাছ বা অন্য রোগ হলে ভুল উত্তর আসবে, অথবা “নিশ্চিত নয়” দেখাবে।",
    aboutTitle: "অ্যাপ সম্পর্কে", speedTitle: "এই ফোনে গতি মাপুন", speedLead: "একটা নমুনা ছবি ৫০ বার পরীক্ষা করে কত সময় লাগে দেখায়। আধা মিনিটের মতো লাগবে।",
    speedRun: "গতি মাপা শুরু করুন", speedBusy: (i, n) => `চলছে: ${bnNum(n)}-এর মধ্যে ${bnNum(i)}`, speedCopy: "ফলাফল কপি করুন", copied: "কপি হয়েছে",
    about: `
<p>শিম ও লাউয়ের ২,৯১৬টা ছবি দেখে অ্যাপ যা শিখেছে, আপনার ছবি তার সাথে মিলিয়ে দেখে। ভেতরে আছে MobileNetV3-Large নামের একটা ছোট neural network, যা ব্রাউজারের ভেতরেই চলে। কোনো ছবি কোথাও পাঠানো হয় না।</p>
<h2>কতবার ঠিক বলে?</h2>
<table>
<tr><th>ছবি</th><th>ঠিক উত্তর</th></tr>
<tr><td>শেখার ছবির একই সংগ্রহের পরীক্ষার ছবি</td><td>৫৯০-এর মধ্যে ৫৮৮</td></tr>
<tr><td>অন্য দুই দলের তোলা শিম পাতার ছবি</td><td>১,৭০৮-এর মধ্যে ১,২৯৬</td></tr>
<tr><td>অন্য দুই দলের তোলা লাউ পাতার ছবি</td><td>১,৭২৪-এর মধ্যে ৬১০</td></tr>
</table>
<p>অন্য জায়গার ছবিতে অ্যাপ প্রায়ই ভুল করে, বিশেষ করে লাউ পাতায়। তাই সবচেয়ে কাছের মিল ৬৮%-এর কম হলে অ্যাপ “নিশ্চিত নয়” বলে। অন্য দলগুলোর ছবিতে এই সতর্কতা প্রতি ১০০টা ভুল উত্তরের ৯৭টা ধরেছে, তবে প্রতি ১০০টা ঠিক উত্তরের ৮৪টাতেও এটা দেখিয়েছে। সব মিলিয়ে ওই ছবিগুলোর প্রতি ১০টার ৯টাতেই “নিশ্চিত নয়” এসেছে। অন্য জিনিসের ২০০টা সাধারণ ছবির ১৯৩টায় এই সতর্কতা এসেছে।</p>
<p>শিম (ফল), লাউ (ফল), হ্যালো ব্লাইট আর ধূসর ছাতা রোগ অন্য দলের ছবি দিয়ে পরীক্ষা করা হয়নি।</p>
<h2>রঙের মানে কী</h2>
<p>ছবির নিচের দাগটা টানলে দেখা যায়, কোন জায়গাগুলো দেখে অ্যাপ এই উত্তর দিয়েছে (LayerCAM)। map-টা মোটা দাগের, মাত্র ৭ × ৭ ঘরের। উত্তর ঠিক হলেও পেছনের অংশ প্রায়ই উজ্জ্বল দেখায়। তাই এটাকে ইঙ্গিত ধরুন, প্রমাণ নয়।</p>
<h2>ছবি ও পরামর্শ কোথা থেকে</h2>
<p>ছবি: লেখকদের dataset, <a href="https://doi.org/10.17632/w63d7xnrj5">doi:10.17632/w63d7xnrj5</a>। এতে <a href="https://doi.org/10.17632/3km9d246z2.3">Mojumdar et al.</a>-এর শিমের ছবিও আছে (CC BY 4.0)।</p>
<p>পরামর্শ: <a href="https://www.umass.edu/agriculture-food-environment/vegetable/fact-sheets/bean-halo-blight">হ্যালো ব্লাইট</a>, <a href="https://extension.umn.edu/diseases/downy-mildew-cucurbits">ডাউনি মিলডিউ</a>, <a href="https://www.missouribotanicalgarden.org/gardens-gardening/your-garden/help-for-the-home-gardener/advice-tips-resources/pests-and-problems/environmental/blossom-end-rot/blossom-end-rot-of-cucurbits.aspx">আগা পচা</a> ও <a href="https://extension.usu.edu/planthealth/ipm/notes_ag/veg-gray-mold">ধূসর ছাতা</a> নিয়ে কৃষি সম্প্রসারণ পাতার সাধারণ পরিচর্যার নিয়ম। অ্যাপ কখনো কীটনাশক বা ছত্রাকনাশকের নাম বলে না।</p>
<p>গবেষণার code: <a href="https://github.com/mdnafijulislam/bean-paper">github.com/mdnafijulislam/bean-paper</a>।</p>`,
  },
};

export function bnNum(x) { return String(x).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]); }
