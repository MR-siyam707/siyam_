const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const VIDEO_API_URL = "https://eryxenx.agi.bd/api/video";
const SONG_API_URL = "https://eryxenx.agi.bd/api/song";
const CACHE_DIR = path.join(__dirname, "cache");
const LINE = "───────────────";

function formatBotMessage(content) {
  return `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n${LINE}\n${content}\n${LINE}\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
}

async function fetchMediaInfo(apiUrl, videoID, retries = 1) {
  const videoUrl = `https://www.youtube.com/watch?v=${videoID}`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await axios.get(apiUrl, {
        params: { url: videoUrl },
        timeout: 60000,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
      });

      const data = res.data;
      if (data?.success && data?.downloadUrl) {
        return {
          downloadUrl: data.downloadUrl,
          title: data.title || null
        };
      }

      throw new Error(data?.error || "API থেকে downloadUrl পাওয়া যায়নি");
    } catch (err) {
      const status = err?.response?.status;
      if (
        attempt < retries &&
        (status === 502 || status === 503 || status === 504 || err.code === "ECONNABORTED")
      ) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      throw err;
    }
  }
}

async function downloadMediaToFile(url, filePath, expectedType = "media") {
  const response = await axios({
    url,
    method: "GET",
    responseType: "stream",
    timeout: 300000,
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
    validateStatus: (status) => status >= 200 && status < 300,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
  });

  const contentType = (response.headers["content-type"] || "").toLowerCase();
  if (contentType.includes("application/json") || contentType.includes("text/html")) {
    throw new Error(`${expectedType} ফাইলের বদলে ${contentType} এসেছে`);
  }

  await new Promise((resolve, reject) => {
    const writer = fs.createWriteStream(filePath);
    let done = false;

    const fail = (err) => {
      if (done) return;
      done = true;
      writer.destroy();
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      reject(err);
    };

    response.data.on("error", fail);
    writer.on("error", fail);
    writer.on("close", () => {
      if (!done) {
        done = true;
        resolve();
      }
    });

    response.data.pipe(writer);
  });

  const stats = fs.statSync(filePath);
  if (stats.size < 1024) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    throw new Error("ডাউনলোড হওয়া ফাইলটি খালি বা অসম্পূর্ণ");
  }
}

function cleanupFiles(files = []) {
  for (const file of files) {
    if (!file) continue;
    setTimeout(() => {
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch {}
    }, 1000);
  }
}

module.exports = {
  config: {
    name: "ytb",
    aliases: ["youtube", "yt", "ytb2"],
    version: "3.4",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    description: {
      bn: "ইউটিউব গান ও ভিডিও সার্চ এবং ডাউনলোড করার সিস্টেম",
      en: "YouTube music and video search & download system"
    },
    category: "media"
  },

  langs: {
    bn: {
      error: "❌ সমস্যা: %1",
      noResult: "⭕ কোনো গান বা ভিডিও পাওয়া যায়নি!",
      downloading: "⬇️ ডাউনলোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন..."
    }
  },

  onStart: async function ({ api, args, event }) {
    const { threadID, messageID, senderID, body } = event;
    const input = args.join(" ").trim();

    if (!input) {
      return api.sendMessage(
        formatBotMessage(
          "👉 ব্যবহারবিধি:\n\n1️⃣ ভিডিও সার্চ করতে: ytb [গানের নাম]\n2️⃣ সরাসরি অডিও ডাউনলোড করতে: ytb2 [গানের নাম]"
        ),
        threadID,
        messageID
      );
    }

    const usedCommand = (body || "").trim().split(/\s+/)[0].toLowerCase();
    const isYtb2 = usedCommand.includes("ytb2");

    try {
      api.setMessageReaction("🔎", messageID, () => {}, true);
      fs.ensureDirSync(CACHE_DIR);

      const searchRes = await axios.get(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(input)}`,
        {
          headers: { "User-Agent": "Mozilla/5.0" },
          timeout: 20000
        }
      );

      // সরাসরি অডিও ডাউনলোড (ytb2)
      if (isYtb2) {
        const matches = [...searchRes.data.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
        const videoIDs = [...new Set(matches.map((m) => m[1]))];

        if (!videoIDs.length) {
          return api.sendMessage(
            formatBotMessage("⭕ দুঃখিত, এই নামে কোনো ভিডিও পাওয়া যায়নি!"),
            threadID,
            messageID
          );
        }

        const videoID = videoIDs[0];
        const downMsg = await api.sendMessage(
          formatBotMessage("⬇️ অডিও ডাউনলোড হচ্ছে..."),
          threadID,
          messageID
        );
        const filePath = path.join(
          CACHE_DIR,
          `audio_${Date.now()}_${Math.floor(Math.random() * 1e4)}.mp3`
        );

        try {
          const { downloadUrl, title } = await fetchMediaInfo(SONG_API_URL, videoID, 1);
          await downloadMediaToFile(downloadUrl, filePath, "অডিও");

          await api.sendMessage(
            {
              body: formatBotMessage(`🎵 ${title || "অডিও সফলভাবে ডাউনলোড হয়েছে!"}`),
              attachment: fs.createReadStream(filePath)
            },
            threadID,
            () => {
              cleanupFiles([filePath]);
              try {
                if (downMsg?.messageID) api.unsendMessage(downMsg.messageID);
              } catch {}
            },
            messageID
          );
        } catch (err) {
          cleanupFiles([filePath]);
          try {
            if (downMsg?.messageID) api.unsendMessage(downMsg.messageID);
          } catch {}
          return api.sendMessage(
            formatBotMessage(`❌ অডিও ডাউনলোড ব্যর্থ হয়েছে: ${err.message}`),
            threadID,
            messageID
          );
        }

        return;
      }

      // সাধারণ ytb সার্চ লিস্ট (৬টি ভিডিও)
      const idMatches = [...searchRes.data.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
      const uniqueIds = [...new Set(idMatches.map((m) => m[1]))].slice(0, 6);
      const titleMatches = [...searchRes.data.matchAll(/"title":\{"runs":\[\{"text":"([^"]+)"\}]\}/g)];

      const results = uniqueIds.map((id, i) => ({
        id,
        title: titleMatches[i] ? titleMatches[i][1] : `YouTube Video ${i + 1}`,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
      }));

      if (!results.length) {
        return api.sendMessage(
          formatBotMessage("⭕ কোনো ফলাফল পাওয়া যায়নি!"),
          threadID,
          messageID
        );
      }

      const thumbPaths = [];
      const attachments = [];

      await Promise.all(
        results.map(async (r, i) => {
          try {
            const thumbPath = path.join(CACHE_DIR, `thumb_${senderID}_${Date.now()}_${i}.jpg`);
            const res = await axios.get(r.thumbnail, {
              responseType: "arraybuffer",
              timeout: 10000
            });
            fs.writeFileSync(thumbPath, Buffer.from(res.data));
            thumbPaths.push(thumbPath);
            attachments.push(fs.createReadStream(thumbPath));
          } catch {}
        })
      );

      let listText = "";
      results.forEach((r, i) => {
        listText += `${i + 1}. ${r.title}\n\n`;
      });

      return api.sendMessage(
        {
          body: formatBotMessage(`📌 নাম্বার দিয়ে রিপ্লাই করো:\n\n${listText.trim()}`),
          attachment: attachments.length ? attachments : undefined
        },
        threadID,
        (err, info) => {
          cleanupFiles(thumbPaths);
          if (err || !info?.messageID) return;

          global.GoatBot.onReply.set(info.messageID, {
            commandName: this.config.name,
            author: senderID,
            results,
            menuMsgID: info.messageID
          });
        },
        messageID
      );
    } catch (e) {
      return api.sendMessage(
        formatBotMessage(`❌ সমস্যা: ${e.message}`),
        threadID,
        messageID
      );
    }
  },

  onReply: async function ({ event, api, Reply }) {
    const { results, author, menuMsgID } = Reply;

    if (event.senderID !== author) return;

    const choice = parseInt(event.body, 10);
    if (!choice || choice < 1 || choice > results.length) return;

    const selectedVideo = results[choice - 1];
    const videoID = selectedVideo.id;
    const filePath = path.join(
      CACHE_DIR,
      `video_${Date.now()}_${Math.floor(Math.random() * 1e4)}.mp4`
    );
    let downMsg = null;

    try {
      api.setMessageReaction("⏳", event.messageID, () => {}, true);
      fs.ensureDirSync(CACHE_DIR);

      try {
        if (menuMsgID) api.unsendMessage(menuMsgID);
      } catch {}

      downMsg = await api.sendMessage(
        formatBotMessage("⬇️ ভিডিও ডাউনলোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন..."),
        event.threadID,
        event.messageID
      );

      const { downloadUrl, title } = await fetchMediaInfo(VIDEO_API_URL, videoID, 1);
      await downloadMediaToFile(downloadUrl, filePath, "ভিডিও");

      await api.sendMessage(
        {
          body: formatBotMessage(`🎬 ${title || selectedVideo.title}`),
          attachment: fs.createReadStream(filePath)
        },
        event.threadID,
        (err) => {
          cleanupFiles([filePath]);
          try {
            if (downMsg?.messageID) api.unsendMessage(downMsg.messageID);
          } catch {}
          if (err) {
            api.sendMessage(
              formatBotMessage(`❌ মেসেঞ্জারে ভিডিও পাঠানো যায়নি: ${err.message || err}`),
              event.threadID,
              event.messageID
            );
          }
        },
        event.messageID
      );
    } catch (e) {
      cleanupFiles([filePath]);
      try {
        if (downMsg?.messageID) api.unsendMessage(downMsg.messageID);
      } catch {}
      api.sendMessage(
        formatBotMessage(`❌ সমস্যা: ${e.message}`),
        event.threadID,
        event.messageID
      );
    }
  }
};
        
