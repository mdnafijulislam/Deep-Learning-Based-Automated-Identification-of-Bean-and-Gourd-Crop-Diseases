// The ten classes in the order of the model's outputs. `id` is the folder name in the dataset (doi:10.17632/w63d7xnrj5).
//
// `limit`: below this probability the app says it is not sure. It is the 5th percentile of the top probability of the
// validation photos that the model puts into the class (webapp_tools/threshold.py). Every class has its own limit because the
// class weights of the training hold down the probability of common classes: healthy bean leaves reach about 0.78, not 0.95.
//
// Texts: `signs` = symptoms, `now` = remedy, `next` = prevention. Every line comes from the pages listed in `src`. Pesticides
// are named only as a type, without a dose, and only for after an officer has confirmed the disease.

/** Pages behind the texts. */
export const SOURCES = {
  janalaBean: { url: "https://www.krishokerjanala.gov.bd/crop/67/list", en: "Krishoker Janala, bean", bn: "কৃষকের জানালা, শিম" },
  janalaGourd: { url: "https://www.krishokerjanala.gov.bd/crop/72/list", en: "Krishoker Janala, bottle gourd", bn: "কৃষকের জানালা, লাউ" },
  aisBean: { url: "https://ais.gov.bd/pages/krishi-kotha/%E0%A6%B6%E0%A6%BF%E0%A6%AE-%E0%A6%AA%E0%A7%81%E0%A6%B7%E0%A7%8D%E0%A6%9F%E0%A6%BF%E0%A6%97%E0%A7%81%E0%A6%A3%E0%A7%87-%E0%A6%AD%E0%A6%B0%E0%A6%AA%E0%A7%81%E0%A6%B0-%E0%A6%93-%E0%A6%89%E0%A7%8E%E0%A6%AA%E0%A6%BE%E0%A6%A6%E0%A6%A8-%E0%A6%AA%E0%A7%8D%E0%A6%B0%E0%A6%AF%E0%A7%81%E0%A6%95%E0%A7%8D%E0%A6%A4%E0%A6%BF-260f25-6922d95adbfbab28ce04bb1f", en: "Krishi Kotha, bean", bn: "কৃষিকথা, শিম" },
  aisGourd: { url: "https://ais.gov.bd/pages/krishi-kotha/%E0%A6%B2%E0%A6%BE%E0%A6%89%E0%A7%9F%E0%A7%87%E0%A6%B0-%E0%A6%B0%E0%A7%8B%E0%A6%97-%E0%A6%93-%E0%A6%AA%E0%A7%8B%E0%A6%95%E0%A6%BE%E0%A6%AE%E0%A6%BE%E0%A6%95%E0%A7%9C-%E0%A6%A6%E0%A6%AE%E0%A6%A8-%E0%A6%AC%E0%A7%8D%E0%A6%AF%E0%A6%AC%E0%A6%B8%E0%A7%8D%E0%A6%A5%E0%A6%BE%E0%A6%AA%E0%A6%A8%E0%A6%BE-wza9c0-6aa637b2d92b5a2790aa5b50", en: "Krishi Kotha, bottle gourd", bn: "কৃষিকথা, লাউ" },
  review: { url: "https://reference-global.com/article/10.4038/jas.v17i3.9920", en: "Review of country bean diseases in Bangladesh (2022)", bn: "বাংলাদেশে শিমের রোগ নিয়ে গবেষণা পর্যালোচনা (২০২২)" },
  csu: { url: "https://extension.colostate.edu/resource/bacterial-diseases-of-beans", en: "Colorado State University Extension", bn: "Colorado State University Extension" },
  umass: { url: "https://www.umass.edu/agriculture-food-environment/vegetable/fact-sheets/bean-halo-blight", en: "UMass Extension", bn: "UMass Extension" },
  umnDowny: { url: "https://extension.umn.edu/diseases/downy-mildew-cucurbits", en: "University of Minnesota Extension", bn: "University of Minnesota Extension" },
  umnRot: { url: "https://extension.umn.edu/disease-management/choanephora-rot", en: "University of Minnesota Extension", bn: "University of Minnesota Extension" },
  unl: { url: "https://byf.unl.edu/blossom-end-rot/", en: "University of Nebraska–Lincoln", bn: "University of Nebraska–Lincoln" },
  usu: { url: "https://extension.usu.edu/planthealth/ipm/notes_ag/veg-gray-mold", en: "Utah State University Extension", bn: "Utah State University Extension" },
};

const HEALTHY_NEXT = {
  en: ["Nothing to treat now. Look at the plants again in a week.", "Check both sides of the leaves, above all after rain.", "Keep the field free of weeds and fallen leaves."],
  bn: ["এখন কোনো চিকিৎসা লাগবে না। এক সপ্তাহ পর গাছ আবার দেখুন।", "পাতার দুই পিঠই দেখুন, বিশেষ করে বৃষ্টির পরে।", "ক্ষেত আগাছা ও ঝরা পাতা থেকে পরিষ্কার রাখুন।"],
};

export const CLASSES = [
  {
    id: "Bacterial_Pathogen", crop: "bean", part: "pod", healthy: false, limit: 0.818,
    name: { en: "Bean bacterial pathogen", bn: "শিমের ব্যাকটেরিয়াজনিত রোগ" },
    look: { en: "Brown spots or wet rot on the pod.", bn: "শিমের গায়ে বাদামি দাগ বা ভেজা পচন।" },
    note: { en: "The name comes from the source dataset. The germ was not confirmed in a laboratory.", bn: "নামটা মূল dataset থেকে নেওয়া। কোন জীবাণু দায়ী, তা পরীক্ষাগারে নিশ্চিত করা হয়নি।" },
    signs: {
      en: ["Round, water-soaked spots on the pod that turn red-brown and sink in.", "In damp weather a sticky ooze may come out of the spots.", "The pod loses colour and shrivels; the seeds inside stay small."],
      bn: ["শিমের গায়ে গোল, পানিভেজা দাগ, পরে লালচে বাদামি হয়ে একটু বসে যায়।", "স্যাঁতসেঁতে আবহাওয়ায় দাগ থেকে আঠালো রস বের হতে পারে।", "শিমের রং নষ্ট হয়, কুঁচকে যায়, ভেতরের বীজ অপুষ্ট থাকে।"],
    },
    now: {
      en: ["Pick the affected pods and leaves and take them out of the field.", "No spray heals a pod that is already spotted.", "Show an affected pod to the agriculture office before you buy any medicine. A fungus (anthracnose) makes similar spots and needs a different one."],
      bn: ["আক্রান্ত শিম ও পাতা তুলে ক্ষেতের বাইরে সরিয়ে ফেলুন।", "দাগ পড়ে যাওয়া শিম কোনো ওষুধে সারে না।", "ওষুধ কেনার আগে একটা আক্রান্ত শিম কৃষি অফিসে দেখান। ছত্রাকের রোগেও (অ্যানথ্রাকনোজ) এমন দাগ হয়, তার ওষুধ আলাদা।"],
    },
    next: {
      en: ["Sow disease-free seed. Do not keep seed from affected plants.", "Do not work among the plants while they are wet.", "Water at the base of the plant, not over it.", "Clear old bean plants after harvest, and grow another crop on this plot for 3 to 4 years if you can."],
      bn: ["রোগমুক্ত বীজ বুনুন, আক্রান্ত গাছ থেকে বীজ রাখবেন না।", "গাছ ভেজা থাকলে ক্ষেতে কাজ করবেন না।", "গাছের ওপর নয়, গোড়ায় পানি দিন।", "ফসল শেষে পুরোনো শিম গাছ সরিয়ে ফেলুন, সম্ভব হলে ৩-৪ বছর এই জমিতে অন্য ফসল করুন।"],
    },
    src: ["janalaBean", "review", "csu"],
  },
  {
    id: "Bean_Halo_Blight", crop: "bean", part: "leaf", healthy: false, limit: 0.887,
    name: { en: "Bean halo blight", bn: "শিমের হ্যালো ব্লাইট" },
    look: { en: "Water-soaked spots that turn into brown, dead patches, often with a yellow ring.", bn: "পানিভেজা দাগ, পরে বাদামি হয়ে শুকিয়ে যায়; চারপাশে প্রায়ই হলুদ বলয় থাকে।" },
    signs: {
      en: ["Small, water-soaked spots, first on the underside of the leaf.", "The spots turn brown and dry, often with a yellow ring around them.", "In a bad attack the whole leaf turns yellow and loses its shape.", "Pods can get red-brown, wet-looking spots."],
      bn: ["প্রথমে পাতার নিচের পিঠে ছোট ছোট পানিভেজা দাগ।", "পরে দাগ বাদামি হয়ে শুকিয়ে যায়, চারপাশে প্রায়ই হলুদ বলয় থাকে।", "বেশি আক্রমণে পুরো পাতা হলুদ হয়ে বেঁকে যায়।", "শিমের গায়েও লালচে বাদামি, ভেজা ভেজা দাগ হতে পারে।"],
    },
    now: {
      en: ["Remove badly spotted leaves and pods and take them out of the field.", "Stay out of the field while leaves are wet. The bacteria spread with water drops.", "No medicine heals leaves that are already spotted. If an officer confirms the disease, a copper spray can protect the leaves that are still healthy."],
      bn: ["বেশি দাগওয়ালা পাতা ও শিম তুলে ক্ষেতের বাইরে সরিয়ে ফেলুন।", "পাতা ভেজা থাকলে ক্ষেতে নামবেন না, পানির ছিটায় এই ব্যাকটেরিয়া ছড়ায়।", "দাগ পড়া পাতা কোনো ওষুধে সারে না। কৃষি কর্মকর্তা রোগ নিশ্চিত করলে কপার (তামা) জাতীয় ওষুধ বাকি সুস্থ পাতা বাঁচাতে পারে।"],
    },
    next: {
      en: ["Sow disease-free seed.", "Water at the base of the plant, not over the leaves.", "After harvest dig in or remove old bean plants, and pull out weeds and stray bean plants.", "Grow another crop on this plot for 2 to 4 years if you can."],
      bn: ["রোগমুক্ত বীজ বুনুন।", "পাতার ওপর নয়, গোড়ায় পানি দিন।", "ফসল শেষে পুরোনো গাছ মাটিতে মিশিয়ে দিন বা সরিয়ে ফেলুন; আগাছা ও আপনা-আপনি গজানো শিম গাছ তুলে ফেলুন।", "সম্ভব হলে ২-৪ বছর এই জমিতে অন্য ফসল করুন।"],
    },
    src: ["umass", "csu", "review"],
  },
  {
    id: "Bean_Healthy", crop: "bean", part: "leaf", healthy: true, limit: 0.611,
    name: { en: "Healthy bean leaf", bn: "সুস্থ শিম পাতা" },
    look: { en: "Even green leaf without spots or yellow patches.", bn: "সমান সবুজ পাতা, দাগ বা হলুদ ছোপ নেই।" },
    next: HEALTHY_NEXT,
  },
  {
    id: "Bean_No_Disease", crop: "bean", part: "pod", healthy: true, limit: 0.783,
    name: { en: "Healthy bean pod", bn: "সুস্থ শিম" },
    look: { en: "Clean pod without spots or rot.", bn: "পরিষ্কার শিম, দাগ বা পচন নেই।" },
    next: HEALTHY_NEXT,
  },
  {
    id: "Bean_Yellow_Mosaic", crop: "bean", part: "leaf", healthy: false, limit: 0.761,
    name: { en: "Bean yellow mosaic", bn: "শিমের হলুদ মোজাইক" },
    look: { en: "Bright yellow and green patches mixed over the leaf.", bn: "পাতাজুড়ে উজ্জ্বল হলুদ ও সবুজ ছোপ মেশানো।" },
    signs: {
      en: ["Scattered yellow spots on young leaves that spread over the whole leaf.", "Yellow and dark green patches side by side, like a mosaic.", "New leaves stay small and curl; the plant stays short."],
      bn: ["কচি পাতায় ছড়ানো হলুদ দাগ, পরে পুরো পাতায় ছড়িয়ে পড়ে।", "হলুদ ও গাঢ় সবুজ ছোপ পাশাপাশি, মোজাইকের মতো।", "নতুন পাতা ছোট ও কোঁকড়ানো হয়, গাছ খাটো থাকে।"],
    },
    now: {
      en: ["It is a virus. No medicine cures a sick plant.", "Pull out affected plants early and destroy them.", "Look under the leaves for whiteflies and aphids, which carry such viruses. Soap water or neem oil helps against them.", "If there are many insects, ask an officer about an insecticide. Pick ripe pods before spraying and none for 15 days after."],
      bn: ["এটা ভাইরাসের রোগ, আক্রান্ত গাছ কোনো ওষুধে সারে না।", "আক্রান্ত গাছ শুরুতেই তুলে নষ্ট করে ফেলুন।", "পাতার নিচে সাদা মাছি ও জাব পোকা খুঁজুন, এরাই এমন ভাইরাস ছড়ায়। সাবান-পানি বা নিম তেল ছিটালে পোকা কমে।", "পোকা বেশি হলে কীটনাশকের জন্য কৃষি কর্মকর্তার পরামর্শ নিন। ছিটানোর আগে খাওয়ার উপযোগী শিম তুলে নিন, পরের ১৫ দিন শিম তুলবেন না।"],
    },
    next: {
      en: ["Take seed only from a field without the disease.", "Keep the field and its edges free of weeds.", "Ask the agriculture office for a variety that resists the disease.", "Look over the plants every week, so that you find the first sick one early."],
      bn: ["রোগ নেই এমন ক্ষেত থেকেই বীজ নিন।", "ক্ষেত ও আইল আগাছামুক্ত রাখুন।", "রোগ সহ্য করতে পারে এমন জাতের কথা কৃষি অফিসে জিজ্ঞেস করুন।", "প্রতি সপ্তাহে গাছ দেখুন, যাতে প্রথম আক্রান্ত গাছটা তাড়াতাড়ি ধরা পড়ে।"],
    },
    src: ["aisBean", "janalaBean", "review"],
  },
  {
    id: "Gourd_Blossom_Rot", crop: "gourd", part: "fruit", healthy: false, limit: 0.86,
    name: { en: "Gourd blossom rot", bn: "লাউয়ের আগা পচা" },
    look: { en: "Dark rot that starts at the flower end of the young fruit.", bn: "কচি লাউয়ের ফুলের দিকের মাথা থেকে শুরু হওয়া কালচে পচন।" },
    note: { en: "Rot at this end can come from a lack of calcium or from a fungus. The photo alone cannot tell which.", bn: "এই মাথার পচন ক্যালসিয়ামের অভাবেও হয়, ছত্রাকেও হয়। শুধু ছবি দেখে কোনটা, তা বলা যায় না।" },
    signs: {
      en: ["A water-soaked or dark spot at the flower end of a young fruit.", "The spot grows and sinks in, and in the end the whole fruit can rot.", "Hard, leathery and wrinkled: usually a lack of calcium or uneven watering.", "Soft and wet with fuzzy black mould: usually a fungus in wet weather."],
      bn: ["কচি লাউয়ের ফুলের দিকের মাথায় পানিভেজা বা কালচে দাগ।", "দাগ বড় হয়ে বসে যায়, শেষে পুরো লাউ পচে যেতে পারে।", "জায়গাটা শক্ত, চামড়ার মতো ও কুঁচকানো হলে: সাধারণত ক্যালসিয়ামের অভাব বা অনিয়মিত সেচ।", "নরম, ভেজা ও কালো ছাতা পড়া হলে: সাধারণত ভেজা আবহাওয়ার ছত্রাক।"],
    },
    now: {
      en: ["Pick the rotten fruit and take it out of the field.", "Water evenly. The soil should be neither dry nor flooded.", "Cover the soil with straw or dry leaves to keep it moist.", "If the soil lacks calcium, the Agriculture Information Service advises 50 to 80 g of gypsum per planting pit.", "If there is black mould, let air through the vines and keep the fruit dry. Fungicide does little against it."],
      bn: ["পচা লাউ তুলে ক্ষেতের বাইরে সরিয়ে ফেলুন।", "নিয়মিত সমান পানি দিন, মাটি যেন শুকিয়েও না যায়, পানিও না জমে।", "মাটির রস ধরে রাখতে খড় বা শুকনো পাতা বিছিয়ে দিন।", "মাটিতে ক্যালসিয়াম কম থাকলে প্রতি মাদায় ৫০-৮০ গ্রাম জিপসাম দিন (কৃষি তথ্য সার্ভিসের পরামর্শ)।", "কালো ছাতা থাকলে লতা পাতলা করে বাতাস চলতে দিন, ফল শুকনো রাখুন। এতে ছত্রাকনাশকে তেমন কাজ হয় না।"],
    },
    next: {
      en: ["Have the soil tested for calcium and acidity before planting.", "Give balanced fertiliser and not too much urea.", "Space the plants and grow the vines on a frame, so that fruit does not lie on wet soil.", "Do not grow gourds on the same plot year after year."],
      bn: ["লাগানোর আগে মাটির ক্যালসিয়াম ও অম্লতা পরীক্ষা করান।", "সুষম সার দিন, ইউরিয়া বেশি দেবেন না।", "গাছ ফাঁকা করে লাগান, মাচায় তুলুন, যাতে লাউ ভেজা মাটিতে না লাগে।", "একই জমিতে বছরের পর বছর লাউ বা কুমড়া জাতের ফসল করবেন না।"],
    },
    src: ["aisGourd", "janalaGourd", "unl", "umnRot"],
  },
  {
    id: "Gourd_Downy_Mildew", crop: "gourd", part: "leaf", healthy: false, limit: 0.783,
    name: { en: "Gourd downy mildew", bn: "লাউয়ের ডাউনি মিলডিউ" },
    look: { en: "Yellow, angular spots on top of the leaf; grey-purple fuzz may grow underneath.", bn: "পাতার ওপরে কোনাকুনি হলুদ দাগ; নিচে ধূসর-বেগুনি আস্তরণ থাকতে পারে।" },
    signs: {
      en: ["It starts on the older leaves and moves to the young ones.", "Yellow, angular spots on top of the leaf, with the veins as borders.", "In damp weather pink, purple or grey fuzz under the spots.", "The spots join; the leaf turns brown, curls and dies."],
      bn: ["প্রথমে বয়স্ক পাতায় হয়, পরে কচি পাতায় ছড়ায়।", "পাতার ওপরে কোনাকুনি হলুদ দাগ, শিরা পর্যন্ত গিয়ে থামে।", "স্যাঁতসেঁতে আবহাওয়ায় দাগের নিচের পিঠে গোলাপি, বেগুনি বা ধূসর আস্তরণ।", "দাগগুলো মিলে পাতা বাদামি হয়, কুঁকড়ে মরে যায়।"],
    },
    now: {
      en: ["Remove the affected leaves, take them out of the field and burn them.", "Keep the leaves dry: water at the base and drain standing water.", "Act at the first spots. It spreads fast in damp weather.", "If an officer confirms it, a mancozeb-type fungicide may be needed. Do not eat or sell gourds for 15 days after spraying."],
      bn: ["আক্রান্ত পাতা তুলে ক্ষেতের বাইরে নিয়ে পুড়িয়ে ফেলুন।", "পাতা শুকনো রাখুন: গোড়ায় পানি দিন, জমে থাকা পানি বের করে দিন।", "প্রথম দাগ দেখলেই ব্যবস্থা নিন, স্যাঁতসেঁতে আবহাওয়ায় এটা দ্রুত ছড়ায়।", "কৃষি কর্মকর্তা রোগ নিশ্চিত করলে ম্যানকোজেব জাতীয় ছত্রাকনাশক লাগতে পারে। ছিটানোর পর ১৫ দিন লাউ খাবেন না, বিক্রিও করবেন না।"],
    },
    next: {
      en: ["Do not keep seed from affected plants.", "Grow the vines on a frame with space between plants, so that air moves through.", "Sow early, give balanced fertiliser and keep weeds down.", "Ask for a variety that resists the disease."],
      bn: ["আক্রান্ত গাছ থেকে বীজ রাখবেন না।", "মাচায় তুলুন, গাছের মাঝে ফাঁকা রাখুন, যাতে বাতাস চলে।", "আগাম বীজ বুনুন, সুষম সার দিন, আগাছা পরিষ্কার রাখুন।", "রোগ সহ্য করতে পারে এমন জাতের কথা জিজ্ঞেস করুন।"],
    },
    src: ["aisGourd", "janalaGourd", "umnDowny"],
  },
  {
    id: "Gourd_Gray_Mold", crop: "gourd", part: "leaf", healthy: false, limit: 0.882,
    name: { en: "Gourd gray mold", bn: "লাউ পাতার ধূসর ছাতা রোগ" },
    look: { en: "Brown, drying edges and patches, sometimes with grey mould.", bn: "পাতার কিনারা ও মাঝে বাদামি, শুকিয়ে আসা ছোপ, কখনো ধূসর ছাতা।" },
    note: { en: "Named by its appearance. The fungus was not confirmed in a laboratory.", bn: "চেহারা দেখে নাম দেওয়া। ছত্রাকটি পরীক্ষাগারে নিশ্চিত করা হয়নি।" },
    signs: {
      en: ["Water-soaked spots on the leaf that turn grey or brown and dry up.", "Often a wedge-shaped dead patch that starts at the leaf edge.", "Grey, fuzzy mould on the dead part in damp weather.", "The mould can move to the stem and rot it."],
      bn: ["পাতায় পানিভেজা দাগ, পরে ধূসর বা বাদামি হয়ে শুকিয়ে যায়।", "প্রায়ই পাতার কিনারা থেকে ভেতরের দিকে তিনকোনা মরা ছোপ।", "স্যাঁতসেঁতে আবহাওয়ায় মরা অংশে ধূসর, তুলার মতো ছাতা।", "কাণ্ডেও ছড়াতে পারে, তখন কাণ্ড পচে যায়।"],
    },
    now: {
      en: ["Remove affected leaves, old flowers and fallen plant parts, and take them out of the field.", "Thin crowded vines so that air moves through them.", "Water at the base, not over the leaves.", "Clean your tools after use.", "If an officer confirms it, a copper-type fungicide may be needed. Do not eat or sell gourds for 15 days after spraying."],
      bn: ["আক্রান্ত পাতা, শুকনো ফুল ও ঝরে পড়া অংশ তুলে ক্ষেতের বাইরে সরিয়ে ফেলুন।", "ঘন লতা পাতলা করে দিন, যাতে বাতাস চলে।", "পাতার ওপর নয়, গোড়ায় পানি দিন।", "কাজ শেষে যন্ত্রপাতি পরিষ্কার করুন।", "কৃষি কর্মকর্তা রোগ নিশ্চিত করলে কপার (তামা) জাতীয় ছত্রাকনাশক লাগতে পারে। ছিটানোর পর ১৫ দিন লাউ খাবেন না, বিক্রিও করবেন না।"],
    },
    next: {
      en: ["Clear all plant remains after harvest. The fungus can live on them for years.", "Leave space between plants.", "Sow early and give balanced fertiliser."],
      bn: ["ফসল শেষে গাছের সব অবশিষ্ট সরিয়ে ফেলুন, এই ছত্রাক তাতে কয়েক বছর বেঁচে থাকতে পারে।", "গাছের মাঝে ফাঁকা রাখুন।", "আগাম বীজ বুনুন ও সুষম সার দিন।"],
    },
    src: ["janalaGourd", "usu"],
  },
  {
    id: "Gourd_Healthy", crop: "gourd", part: "fruit", healthy: true, limit: 0.615,
    name: { en: "Healthy gourd fruit", bn: "সুস্থ লাউ" },
    look: { en: "Smooth, pale green fruit without rot.", bn: "মসৃণ, হালকা সবুজ লাউ, পচন নেই।" },
    next: HEALTHY_NEXT,
  },
  {
    id: "Gourd_Healthy_Leaf", crop: "gourd", part: "leaf", healthy: true, limit: 0.836,
    name: { en: "Healthy gourd leaf", bn: "সুস্থ লাউ পাতা" },
    look: { en: "Even green leaf without spots.", bn: "সমান সবুজ পাতা, দাগ নেই।" },
    next: HEALTHY_NEXT,
  },
];
