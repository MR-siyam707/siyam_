const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const crypto = require("crypto");

const CACHE_DIR = path.join(__dirname, "cache", "tiksiyam");
fs.ensureDirSync(CACHE_DIR);

// ১, ৫, ৬, ১৩, ১৫, ১৯, ৩৫ নম্বর লিংকগুলো ডিলিট করা হয়েছে (মোট ২৯টি লিংক)
const VIDEO_URLS = [
  "https://files.catbox.moe/vx11tu.mp4",
  "https://files.catbox.moe/ala5ta.mp4",
  "https://files.catbox.moe/ivqzxp.mp4",
  "https://files.catbox.moe/pijiz9.mp4",
  "https://files.catbox.moe/1796y9.mp4",
  "https://files.catbox.moe/z4kamg.mp4",
  "https://files.catbox.moe/7hveso.mp4",
  "https://files.catbox.moe/dxnd4z.mp4",
  "https://files.catbox.moe/3uv5wj.mp4",
  "https://files.catbox.moe/axjhnq.mp4",
  "https://files.catbox.moe/c3yqoy.mp4",
  "https://files.catbox.moe/to1a66.mp4",
  "https://files.catbox.moe/0gwphp.mp4",
  "https://files.catbox.moe/b28kme.mp4",
  "https://files.catbox.moe/wpxoiz.mp4",
  "https://files.catbox.moe/dkca2k.mp4",
  "https://files.catbox.moe/f5h2w3.mp4",
  "https://files.catbox.moe/4evbtv.mp4",
  "https://files.catbox.moe/66dyuo.mp4",
  "https://files.catbox.moe/qwostd.mp4",
  "https://tmpfiles.org/dl/wiAFrTlfgumd/catbox_1797299247333.mp4",
  "https://tmpfiles.org/dl/weA0r1lKg6sQ/catbox_1797299240979.mp4",
  "https://tmpfiles.org/dl/wkAZrdlSgnFO/catbox_1797299235072.mp4",
  "https://files.catbox.moe/g5woym.mp4",
  "https://files.catbox.moe/cnjcgy.mp4",
  "https://files.catbox.moe/59f48v.mp4",
  "https://files.catbox.moe/evqlyi.mp4",
  "https://files.catbox.moe/ztikv3.mp4",
  "https://files.catbox.moe/4fttqr.mp4"
];

const CAPTIONS = [
  "সবাই বদলায়, শুধু যার কথা ভেবে রাত জাগি সেই মানুষটা অপরিচিত হয়ে যায় 🥀",
  "হাজার মানুষের ভিড়েও দিনশেষে বড্ড একা লাগে, যখন তোকে মনে পড়ে 💔",
  "অভিমান করার মতো মানুষটাও আজ আর পাশে নেই, চুপচাপ মেনে নেওয়া ছাড়া উপায় কি 🖤",
  "ভালোবাসা ছিল সত্যি, শুধু সময় আর ভাগ্যটা সাথে ছিল না 🥺",
  "যাকে সবচেয়ে বেশি আপন ভেবেছি, দিনশেষে সেই সবচেয়ে বেশি পর করে দিল 💔",
  "চোখের জল লুকিয়ে হাসাটাও একটা শিল্প, যা সবাই পারে না 🥀",
  "তুই ভালো থাকিস, এটুকুই চাওয়া—তোর খুশির জন্য না হয় আমি হেরে গেলাম 🤍",
  "কিছু না বলা কষ্ট বুকের ভেতর চাপা থাকে, কাউকে বোঝানো যায় না 🖤",
  "একসময় যার মেসেজের অপেক্ষায় থাকতাম, আজ তার অনলাইন স্ট্যাটাস দেখেও চুপ থাকি 😔",
  "স্বপ্নগুলো সব আধো ঘুমের মতো ভেঙে গেছে, বাস্তবতা বড্ড কঠিন 💔",
  "তোর জায়গায় কাউকে বসানো যায় না, তাই মনটা আজও শূন্য পড়ে আছে 🥀",
  "সব ঠিক আছে বলে চালিয়ে নিই, ভেতরটা যে কতটা ভেঙে গেছে তা কেউ জানে না 🥺",
  "যে চলে যাওয়ার সে অজুহাত ঠিকই খুঁজে নেয়, থেকে যাওয়ার ইচ্ছে থাকলে কোনো কারণ লাগে না 💔",
  "রাত বাড়লেই পুরনো কথাগুলো কেন যেন বড্ড বেশি মনে পড়ে 🖤",
  "কষ্ট পেলেও কারও কাছে অভিযোগ করি না, কারণ নিজের পছন্দেই সব মেনে নিয়েছি 🥀",
  "ভালোবাসার মানুষটা দূরে গেলে পৃথিবীটা কেমন যেন থমকে দাঁড়ায় 😔",
  "তোর সাথে কাটানো দিনগুলো স্মৃতি হয়ে থাকবে, কিন্তু মানুষটা আর ফিরবে না 💔",
  "নিজেকে সামলে নেওয়া শিখে গেছি, তবুও মাঝে মাঝে বুকটা কেঁপে ওঠে 🖤",
  "যার জন্য এত কিছু করলাম, দিনশেষে সে-ই বলল—তুমি কিছুই করোনি 🥀",
  "চুপ থাকাটাই এখন সবচেয়ে ভালো, কথা বললে শুধু ভুল বোঝাবুঝি বাড়ে 🥺",
  "একটা সময় ছিল তুই ছাড়া কিছুই ভাবতাম না, আজ তোকে ছাড়াই বাঁচতে শিখছি 💔",
  "সবাই বলে ঠিক হয়ে যাবে, কিন্তু ভেতরের শূন্যতা কি আর ভরে 🖤",
  "তোর অবহেলাগুলো আজ আর কষ্ট দেয় না, বরং অনেক কিছু শিখিয়ে দিয়েছে 🥀",
  "যাকে মনের সবটুকু দিয়ে আগলে রেখেছি, সেই আজ অন্য কারও হয়ে গেছে 😔",
  "মন খারাপের কোনো নির্দিষ্ট কারণ লাগে না, হঠাৎ করেই সব কেমন এলোমেলো লাগে 💔",
  "তোর হাসিটা এখনো চোখে ভাসে, শুধু পাশে থাকার মানুষটা নেই 🤍",
  "কথা না বলে থাকতে থাকতে এখন আর কথা বলার ইচ্ছেও করে না 🖤",
  "জীবনের কিছু অধ্যায় না লেখাই ভালো ছিল, পড়লে শুধু চোখ ভিজে আসে 🥀",
  "তোর ভালো থাকাতেই আমার শান্তি, আমি না হয় কষ্টেই বেঁচে থাকি 🥺"
];

const sessions = new Map();
const MAX_SESSIONS = 500;
const MAX_VIDEO_BYTES = 64 * 1024 * 1024;
const PRELOAD_ON_START = true;
const PRELOAD_CONCURRENCY = 3;

function getCacheFilePath(url) {
  const hash = crypto.createHash("md5").update(url).digest("hex");
  return path.join(CACHE_DIR, `${hash}.mp4`);
}

function isValidCachedFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return false;
    const size = fs.statSync(filePath).size;
    return size > 0 && size <= MAX_VIDEO_BYTES;
  } catch {
    return false;
  }
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function createSession() {
  return { remaining: shuffle(VIDEO_URLS), sent: 0, cycle: 1 };
}

function takeNext(session) {
  if (!session.remaining.length) {
    session.remaining = shuffle(VIDEO_URLS);
    session.cycle += 1;
  }
  const url = session.remaining.pop();
  session.sent += 1;
  return url;
}

function remember(messageId, session) {
  if (!messageId) return;
  sessions.set(String(messageId), session);
  while (sessions.size > MAX_SESSIONS) {
    sessions.delete(sessions.keys().next().value);
  }
}

async function removeMessage(message, loadingMsg) {
  if (!loadingMsg || !loadingMsg.messageID || !message?.unsend) return;
  try {
    await message.unsend(loadingMsg.messageID);
  } catch (error) {
    console.warn("[TIKSIYAM] Loading message unsend failed:", error.message);
  }
}

async function downloadVideoToPath(url, targetPath) {
  fs.ensureDirSync(CACHE_DIR);
  const partPath = `${targetPath}.${process.pid}.${Date.now()}.part`;

  try {
    const response = await axios.get(url, {
      responseType: "stream",
      timeout: 120000,
      maxContentLength: MAX_VIDEO_BYTES,
      maxBodyLength: MAX_VIDEO_BYTES,
      headers: { "User-Agent": "Mozilla/5.0" },
      validateStatus: status => status >= 200 && status < 300
    });

    const contentType = String(response.headers["content-type"] || "").toLowerCase();
    if (contentType.includes("text/html") || contentType.includes("application/json")) {
      throw new Error("সার্ভার থেকে ভিডিও ফাইল পাওয়া যায়নি।");
    }

    const writer = fs.createWriteStream(partPath);
    response.data.pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", err => {
        writer.destroy();
        reject(err);
      });
      response.data.on("error", err => {
        writer.destroy();
        reject(err);
      });
    });

    if (!isValidCachedFile(partPath)) {
      throw new Error("ভিডিওটি খালি অথবা ৬৪ MB সীমার বেশি।");
    }

    await fs.move(partPath, targetPath, { overwrite: true });
    return targetPath;
  } catch (err) {
    try {
      if (fs.existsSync(partPath)) fs.unlinkSync(partPath);
    } catch {}
    throw err;
  }
}

async function getVideoStreamSource(url) {
  const cachedPath = getCacheFilePath(url);
  if (isValidCachedFile(cachedPath)) {
    return { streamPath: cachedPath, shouldDeleteAfterSend: false };
  }

  try {
    await downloadVideoToPath(url, cachedPath);
    return { streamPath: cachedPath, shouldDeleteAfterSend: false };
  } catch {
    const fallbackPath = path.join(CACHE_DIR, `tmp-${crypto.randomUUID().slice(0, 8)}.mp4`);
    await downloadVideoToPath(url, fallbackPath);
    return { streamPath: fallbackPath, shouldDeleteAfterSend: true };
  }
}

async function preloadAllVideosToCache() {
  if (!PRELOAD_ON_START || !Array.isArray(VIDEO_URLS) || VIDEO_URLS.length === 0) return;

  const uniqueUrls = [...new Set(VIDEO_URLS)];
  let index = 0;
  let downloaded = 0;
  let alreadyCached = 0;
  let failed = 0;

  async function worker() {
    while (index < uniqueUrls.length) {
      const currentIdx = index++;
      const url = uniqueUrls[currentIdx];
      const targetPath = getCacheFilePath(url);

      if (isValidCachedFile(targetPath)) {
        alreadyCached++;
        continue;
      }

      try {
        await downloadVideoToPath(url, targetPath);
        downloaded++;
      } catch (err) {
        failed++;
        console.warn(`[TIKSIYAM] Preload failed (${currentIdx + 1}/${uniqueUrls.length}) ${url}: ${err.message}`);
      }
    }
  }

  const workers = Array.from({ length: Math.min(PRELOAD_CONCURRENCY, uniqueUrls.length) }, () => worker());
  await Promise.all(workers);

  console.log(
    `[TIKSIYAM] Cache ready: ${alreadyCached + downloaded}/${uniqueUrls.length} available (new: ${downloaded}, cached: ${alreadyCached}, failed: ${failed})`
  );
}

preloadAllVideosToCache().catch(err => {
  console.warn("[TIKSIYAM] Preload error:", err.message);
});

function formatCaption(text, session) {
  const roundNote = session.remaining.length === 0 ? "\n🔄 নতুন রাউন্ড শুরু হবে" : "";
  return (
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
「 ${text} 」
── • ─── • ──
🎬 ${session.sent}/${VIDEO_URLS.length} • Reply: next${roundNote}
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
  );
}

async function sendNext({ message, session }) {
  let loading;
  let sourceInfo = null;
  try {
    loading = await message.reply(
`» ⏳ 𝐋𝐎𝐀𝐃𝐈𝐍𝐆 𝐕𝐈𝐃𝐄𝐎 ⏳
───────────────
「 ⏳ 𝐓𝐈𝐊𝐒𝐈𝐘𝐀𝐌 𝐋𝐎𝐀𝐃𝐈𝐍𝐆...
তোমার জন্য ভিডিও প্রস্তুত হচ্ছে। 」
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
    );

    const url = takeNext(session);
    sourceInfo = await getVideoStreamSource(url);
    const randomCaption = CAPTIONS[Math.floor(Math.random() * CAPTIONS.length)];
    const caption = formatCaption(randomCaption, session);

    const sent = await message.reply({
      body: caption,
      attachment: fs.createReadStream(sourceInfo.streamPath)
    });

    if (sent?.messageID && global.GoatBot?.onReply) {
      remember(sent.messageID, session);
      global.GoatBot.onReply.set(String(sent.messageID), {
        commandName: "tiksiyam",
        messageID: sent.messageID,
        author: sent.senderID || null
      });
    }
    return sent;
  } catch (error) {
    console.error("[TIKSIYAM] Video send failed:", error.response?.status || "", error.message);
    await message.reply(
`» ❌ 𝐄𝐑𝐑𝐎𝐑 ❌
───────────────
「 ❌ ভিডিওটি এখন পাঠানো যাচ্ছে না।
একটু পরে আবার চেষ্টা করো। 」
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
    ).catch(() => {});
    return null;
  } finally {
    if (sourceInfo?.shouldDeleteAfterSend && sourceInfo?.streamPath) {
      fs.remove(sourceInfo.streamPath).catch(() => {});
    }
    await removeMessage(message, loading);
  }
}

module.exports = {
  config: {
    name: "tiksiyam",
    aliases: ["tiksit", "sitam"],
    version: "1.0.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 3,
    role: 0,
    shortDescription: { en: "Send random sad/emotional videos" },
    longDescription: { en: "Send one random video at a time. Reply next to a video to get another without repeats until all are sent." },
    category: "fun",
    guide: "{pn}"
  },

  onStart: async function ({ message }) {
    const session = createSession();
    return sendNext({ message, session });
  },

  onReply: async function ({ message, event, Reply }) {
    const body = String(event?.body || "").trim().toLowerCase();
    const quotedMessageId = String(event?.messageReply?.messageID || Reply?.messageID || "");

    if (body !== "next") {
      return message.reply(
`» ➡️ 𝐍𝐄𝐗𝐓 𝐆𝐔𝐈𝐃𝐄 ➡️
───────────────
「 ➡️ পরের ভিডিও পেতে আগের TikSiyam ভিডিওতে
Reply করে শুধু next লিখো। 」
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    const session = sessions.get(quotedMessageId);
    if (!session) {
      return message.reply(
`» ❌ 𝐒𝐄𝐒𝐒𝐈𝐎𝐍 𝐄𝐗𝐏𝐈𝐑𝐄𝐃 ❌
───────────────
「 ❌ এই ভিডিওর সেশন পাওয়া যায়নি।
আবার tiksiyam লিখে শুরু করো। 」
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    return sendNext({ message, session });
  }
};
