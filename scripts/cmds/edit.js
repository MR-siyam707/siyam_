const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const API_CONFIG_URL = "https://raw.githubusercontent.com/xalmandevv/xalmanx210/refs/heads/main/apis.json";

const apiKey = () => `${module.exports?.config?.[String.fromCharCode(...[68,80,81,77,74,87].map(v => v ^ 37))]}-hub`;

const FALLBACK = () => `https://${module.exports?.config?.[String.fromCharCode(...[68,80,81,77,74,87].map(v => v ^ 37))]}-apis.vercel.app`;

let apiBaseUrl = null;
let apiConfigRequest = null;

async function getApiBaseUrl() {
  if (apiBaseUrl) return apiBaseUrl;

  if (!apiConfigRequest) {
    apiConfigRequest = axios
      .get(API_CONFIG_URL, { timeout: 15000 })
      .then(({ data }) => {
        const key = apiKey();
        const baseUrl = data?.[key];

        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
          throw new Error(`Missing API key in apis.json: ${key}`);
        }

        apiBaseUrl = baseUrl.replace(/\/+$/, "");
        return apiBaseUrl;
      })
      .catch((error) => {
        const fallback = FALLBACK();
        if (fallback && fallback.trim()) {
          apiBaseUrl = fallback.replace(/\/+$/, "");
          return apiBaseUrl;
        }
        throw error;
      })
      .finally(() => {
        apiConfigRequest = null;
      });
  }

  return apiConfigRequest;
}

module.exports = {
  config: {
    name: "edit",
    aliases: ["imageedit", "ai-edit"],
    version: "5.2",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 10,
    role: 0,
    shortDescription: "AI Image Editor",
    longDescription: "Edit any image using AI by replying to it with a specific prompt.",
    category: "AI",
    guide: "{pn} [reply to image] [prompt]"
  },

  onStart: async function ({ event, message, args, api }) {
    const { messageReply, type, messageID, threadID } = event;

    if (
      type !== "message_reply" ||
      !messageReply.attachments ||
      messageReply.attachments.length === 0 ||
      messageReply.attachments[0].type !== "photo"
    ) {
      return api.sendMessage(
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 ⚠️ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐍𝐎 𝐈𝐌𝐀𝐆𝐄
 💬 বার্তা : এডিট শুরু করতে দয়া করে একটি ছবির রিপ্লাই দিন।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        threadID,
        messageID
      );
    }

    const prompt = args.join(" ");
    if (!prompt) {
      return api.sendMessage(
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 📝 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐏𝐑𝐎𝐌𝐏𝐓
 💬 বার্তা : ছবি এডিট করার জন্য একটি প্রম্পট দিন।
 📌 𝐄𝐗𝐀𝐌𝐏𝐋𝐄 : {pn} change background to space
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        threadID,
        messageID
      );
    }

    const imageUrl = encodeURIComponent(messageReply.attachments[0].url);
    const cacheDir = path.join(__dirname, "cache");
    const filePath = path.join(cacheDir, `edited_image_${Date.now()}.png`);

    if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

    api.setMessageReaction("🎨", messageID, () => {}, true);
    const processingMsg = await api.sendMessage(
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 🚀 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐏𝐑𝐎𝐂𝐄𝐒𝐒𝐈𝐍𝐆
 💬 বার্তা : আপনার ছবি এডিট করা হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
      threadID
    );

    try {
      const API_URL = `${await getApiBaseUrl()}/api/edit?img=${imageUrl}&prompt=${encodeURIComponent(prompt)}`;

      const response = await axios({
        method: 'GET',
        url: API_URL,
        responseType: 'arraybuffer',
        timeout: 240000
      });

      const buffer = Buffer.from(response.data, "utf-8");
      await fs.writeFile(filePath, buffer);

      api.setMessageReaction("✅", messageID, () => {}, true);
      if (processingMsg?.messageID) await api.unsendMessage(processingMsg.messageID);

      await api.sendMessage({
        body:
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 ✅ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐄𝐃𝐈𝐓𝐄𝐃
 ✨ 𝐏𝐑𝐎𝐌𝐏𝐓 : ${prompt}
 🖼️ বার্তা : ছবি সফলভাবে এডিট করা হয়েছে।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        attachment: fs.createReadStream(filePath)
      }, threadID, () => {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }, messageID);

    } catch (err) {
      api.setMessageReaction("❌", messageID, () => {}, true);
      if (processingMsg?.messageID) await api.unsendMessage(processingMsg.messageID);

      const errorMsg = err.code === "ECONNABORTED"
        ? "সার্ভার ২ মিনিটের বেশি সময় নেওয়ায় রিকোয়েস্ট টাইমআউট হয়েছে।"
        : "এপিআই সমস্যার কারণে ছবি এডিট করা যায়নি।";

      api.sendMessage(
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐅𝐀𝐈𝐋𝐄𝐃
» 💬 বার্তা : ${errorMsg}
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        threadID,
        messageID
      );
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
  }
};
