const fs = require('fs-extra');
const path = require('path');
const axios = require("axios");

const botJoinImages = [
    "https://i.imgur.com/y5a5BBP.jpeg",
    "https://i.imgur.com/586Aq55.jpeg"
];

module.exports = {
    config: {
        name: "botwelcome",
        version: "1.0",
        author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
        category: "events"
    },
    onStart: async ({ threadsData, event, message, api }) => {
        if (event.logMessageType !== "log:subscribe") return;
        try {
            const threadID = event.threadID;
            const addedUser = event.logMessageData.addedParticipants[0];
            const addedUserId = addedUser.userFbId;
            const botID = api.getCurrentUserID();

            if (addedUserId !== botID) return;

            const threadInfo = await threadsData.get(threadID) || {};
            const memberCount = (threadInfo.members && Array.isArray(threadInfo.members))
                ? threadInfo.members.length
                : (threadInfo.members ? Object.keys(threadInfo.members).length : 1);

            try {
                await api.changeNickname("𓆩[ , ]𝐍𝐈𝐉𝐇𝐔𝐌 𝐂𝐇𝐀𝐓𝐁𝐎𝐓𓆪", threadID, botID);
            } catch (nicknameError) {
                console.error("[BotWelcome] Failed to change bot nickname:", nicknameError);
            }

            let imageStream;
            let botJoinImgPath;
            try {
                const randomBotImgUrl = botJoinImages[Math.floor(Math.random() * botJoinImages.length)];
                const imgResponse = await axios.get(randomBotImgUrl, {
                    responseType: "arraybuffer",
                    headers: {
                        "User-Agent": "Mozilla/5.0"
                    }
                });
                const tempDir = path.join(__dirname, '..', '..', 'temp');
                await fs.ensureDir(tempDir);
                botJoinImgPath = path.join(tempDir, `bot_join_${Date.now()}.jpeg`);
                fs.writeFileSync(botJoinImgPath, Buffer.from(imgResponse.data));
                imageStream = fs.createReadStream(botJoinImgPath);
            } catch (imgError) {
                console.error("[BotWelcome] Bot image download failed:", imgError.message);
            }

            const msgPayload = {
                body: `✨ 𝗕𝗢𝗧 𝗖𝗢𝗡𝗡𝗘𝗖𝗧𝗘𝗗 ✨\n──────────────────\n👋 হ্যালো BOT EXPOSED 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 \n\n🤖 আমি 𝗡𝗜𝗝𝗛𝗨𝗠 𝗕𝗢𝗧\n❤️ আমাকে গ্রুপে Add করার জন্য ধন্যবাদ\n\n──────────────────\n📌 𝗚𝗥𝗢𝗨𝗣 𝗜𝗡𝗙𝗢\n» 👥 𝗠𝗘𝗠𝗕𝗘𝗥𝗦 : ${memberCount}\n» 🤖 𝗣𝗥𝗘𝗙𝗜𝗫 : { , }\n\n──────────────────\n📖 𝗚𝗘𝗧 𝗦𝗧𝗔𝗥𝗧𝗘𝗗\n» help — সকল কমান্ড দেখুন\n» call আপনার সমস্যা লেখুন\n» 📞 +𝟴𝟴𝟬𝟭𝟴𝟵𝟭𝟯𝟴𝟭𝟱𝟳\n─────────────────\n👑 𝗢𝗪𝗡𝗘𝗥 : 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍\n\n🌸 সবাইকে স্বাগতম`
            };

            if (imageStream) {
                msgPayload.attachment = imageStream;
            }

            await message.reply(msgPayload);

            if (botJoinImgPath && fs.existsSync(botJoinImgPath)) {
                setTimeout(() => fs.unlinkSync(botJoinImgPath), 5000);
            }
        } catch (error) {
            console.error("[BotWelcome error]:", error);
        }
    }
};
