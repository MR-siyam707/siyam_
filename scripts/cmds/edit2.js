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

const VALID_RATIOS = ["1:1", "16:9", "9:16", "4:3", "3:4"];

module.exports = {
  config: {
    name: "edit2",
    aliases: ["fluxai"],
    version: "2.1.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 15,
    role: 0,
    shortDescription: { en: "Generate or edit images with Flux 2 Max" },
    longDescription: { en: "Text-to-image or image-edit generation using Flux 2 Max AI" },
    category: "AI",
    guide: {
      en:
        "   {pn} <prompt> -> generate image (default 1:1)\n" +
        "   {pn} <prompt> --ar <ratio> -> generate with custom ratio\n" +
        "   Reply to an image + {pn} <prompt> -> edit that image\n" +
        "   Ratios: 1:1, 16:9, 9:16, 4:3, 3:4"
    }
  },

  onStart: async function ({ api, event, args, message, prefix, commandName }) {
    const { threadID, messageID } = event;
    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);

    if (!args.length) {
      return message.reply(
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 ⚠️ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐔𝐒𝐀𝐆𝐄
 📝 𝐂𝐎𝐌𝐌𝐀𝐍𝐃 : ${prefix}${commandName} <prompt>
 📐 𝐑𝐀𝐓𝐈𝐎𝐒 : ${VALID_RATIOS.join(", ")}
 💬 বার্তা : ছবি বানানোর প্রম্পট দিন অথবা ছবির রিপ্লাইয়ে প্রম্পট লিখে এডিট করুন।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    const argIndex = args.findIndex(a => a.toLowerCase() === "--ar");
    let ratio = "1:1";
    let promptArgs = args;

    if (argIndex !== -1) {
      const ratioArg = args[argIndex + 1];
      if (ratioArg && VALID_RATIOS.includes(ratioArg)) ratio = ratioArg;
      promptArgs = [...args.slice(0, argIndex), ...args.slice(argIndex + 2)];
    }

    const prompt = promptArgs.join(" ").trim();
    if (!prompt) {
      return message.reply(
`» 👑 𝗢𝗪𝗡𝗘𝗥 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 ⚠️ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐄𝐌𝐏𝐓𝐘 𝐏𝐑𝐎𝐌𝐏𝐓
 💬 বার্তা : দয়া করে একটি সঠিক প্রম্পট দিন।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    const imageUrl = event.messageReply?.attachments?.find(a => a.type === "photo")?.url || null;

    api.setMessageReaction("⏳", messageID, () => {}, true);

    let filePath;

    try {
      const baseUrl = await getApiBaseUrl();
      const endpoint = `${baseUrl}/api/flux2max`;

      const params = { prompt, ratio };
      if (imageUrl) params.image = imageUrl;

      const res = await axios.get(endpoint, {
        params,
        timeout: 120000,
        responseType: "arraybuffer",
        validateStatus: () => true
      });

      const contentType = res.headers["content-type"] || "";

      if (!contentType.startsWith("image/")) {
        let errMsg = "Unknown error.";
        try {
          const errData = JSON.parse(Buffer.from(res.data).toString("utf-8"));
          errMsg = errData?.message || errMsg;
        } catch {}
        api.setMessageReaction("❌", messageID, () => {}, true);
        return message.reply(
`» 👑 𝗢𝗪𝗡𝗘𝗥 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 ❌ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐅𝐀𝐈𝐋𝐄𝐃
 💬 বার্তা : ${errMsg}
 🗂️ 𝐓𝐘𝐏𝐄 : 𝐅𝐋𝐔𝐗 𝟐 𝐌𝐀𝐗
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );
      }

      const ext = contentType.includes("png") ? "png" : "jpg";
      filePath = path.join(cacheDir, `flux_${Date.now()}.${ext}`);
      await fs.writeFile(filePath, res.data);

      api.setMessageReaction("✅", messageID, () => {}, true);

      return message.reply({
        body:
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 ✅ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄𝐃
 📐 𝐑𝐀𝐓𝐈𝐎 : ${ratio}
 🎭 𝐌𝐎𝐃𝐄 : ${imageUrl ? "𝐄𝐝𝐢𝐭" : "𝐓𝐞𝐱𝐭-𝐭𝐨-𝐈𝐦𝐚𝐠𝐞"}
 🎨 𝐌𝐬𝐠 : ফ্লাক্স ২ ম্যাক্স আউটপুট প্রস্তুত।
 🗂️ 𝐓𝐘𝐏𝐄 : 𝐅𝐋𝐔𝐗 𝟐 𝐌𝐀𝐗
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        attachment: fs.createReadStream(filePath)
      });
    } catch (err) {
      console.error("[flux] Error:", err.message);
      api.setMessageReaction("❌", messageID, () => {}, true);
      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 ❌ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐄𝐑𝐑𝐎𝐑
 💬 বার্তা : কাজটি সম্পন্ন করা যায়নি।
 ⚠️ 𝐃𝐄𝐓𝐀𝐈𝐋 : ${err.message}
 🗂️ 𝐓𝐘𝐏𝐄 : 𝐅𝐋𝐔𝐗 𝟐 𝐌𝐀𝐗
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    } finally {
      if (filePath) fs.remove(filePath).catch(() => {});
    }
  }
};
