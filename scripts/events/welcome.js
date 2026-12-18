const { getTime } = global.utils;
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

if (!global.temp.welcomeEvent)
    global.temp.welcomeEvent = {};

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const CREDIT_NAME = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";

const THEMES = {
    welcome: { a: "#00f0ff", b: "#ff2bd6", c: "#7b61ff" },
    bot: { a: "#a855ff", b: "#00ffa3", c: "#ff3d81" }
};

function rgba(hex, alpha) {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}

function ordinal(n) {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function setFont(ctx, size, weight = "bold") {
    ctx.font = `${weight} ${size}px ${FONT}`;
}

function fitText(ctx, text, maxWidth, size, weight = "bold", minSize = 16) {
    let s = size;
    setFont(ctx, s, weight);
    while (ctx.measureText(text).width > maxWidth && s > minSize) {
        s -= 1;
        setFont(ctx, s, weight);
    }
    if (ctx.measureText(text).width > maxWidth) {
        let t = text;
        while (t.length > 1 && ctx.measureText(t + "...").width > maxWidth) t = t.slice(0, -1);
        return t + "...";
    }
    return text;
}

function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function hexPath(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        const px = x + r * Math.cos(ang);
        const py = y + r * Math.sin(ang);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
}

function shapePath(ctx, shape, x, y, r) {
    if (shape === "hex") return hexPath(ctx, x, y, r);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
}

function glowStroke(ctx, color, width, blur) {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.stroke();
    ctx.restore();
}

function neonText(ctx, text, x, y, color, blur = 25, core = "#ffffff") {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.fillText(text, x, y);
    ctx.shadowBlur = 0;
    ctx.fillStyle = core;
    ctx.fillText(text, x, y);
    ctx.restore();
}

async function fetchImage(url) {
    if (!url) return null;
    try {
        const res = await axios.get(url, {
            responseType: "arraybuffer",
            headers: { "User-Agent": "Mozilla/5.0" },
            timeout: 15000
        });
        return await loadImage(Buffer.from(res.data));
    } catch (e) {
        return null;
    }
}

function drawCoverImage(ctx, img, w, h) {
    if (!img) return;
    const scale = Math.max(w / img.width, h / img.height);
    const iw = img.width * scale;
    const ih = img.height * scale;
    ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
}

function drawControlCenterBackground(ctx, w, h, t, bgImg, variant = 0) {
    ctx.save();
    if (bgImg) {
        // Classic iPhone Control Center style: soft zoomed photo + frosted translucent veil
        const scale = Math.max(w / bgImg.width, h / bgImg.height) * 1.12;
        const iw = bgImg.width * scale;
        const ih = bgImg.height * scale;
        ctx.filter = "blur(18px) saturate(1.35) brightness(0.72)";
        ctx.drawImage(bgImg, (w - iw) / 2, (h - ih) / 2, iw, ih);
        ctx.filter = "none";

        // Subtle sharp center-edge depth so the profile pic remains recognizable
        ctx.globalAlpha = 0.22;
        drawCoverImage(ctx, bgImg, w, h);
        ctx.globalAlpha = 1;
    } else {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, "#0b1020");
        g.addColorStop(0.5, "#161933");
        g.addColorStop(1, "#090c18");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    }

    const tint = ctx.createLinearGradient(0, 0, w, h);
    if (variant === 0) {
        tint.addColorStop(0, "rgba(18, 22, 36, 0.42)");
        tint.addColorStop(1, "rgba(10, 12, 22, 0.56)");
    } else if (variant === 1) {
        tint.addColorStop(0, rgba(t.a, 0.16));
        tint.addColorStop(0.5, "rgba(14, 16, 28, 0.44)");
        tint.addColorStop(1, rgba(t.b, 0.18));
    } else {
        tint.addColorStop(0, "rgba(12, 14, 24, 0.36)");
        tint.addColorStop(1, "rgba(22, 18, 34, 0.54)");
    }
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);

    // Classic iOS Control Center ambient orbs
    const orb = (x, y, r, color, alpha) => {
        const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, rgba(color, alpha));
        rg.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);
    };
    orb(w * 0.15, h * 0.15, 520, t.a, 0.20);
    orb(w * 0.85, h * 0.85, 580, t.b, 0.20);
    ctx.restore();
}

function drawGlassPanel(ctx, x, y, w, h, r, t, opacity = 0.22) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = `rgba(255, 255, 255, ${opacity * 0.35})`;
    ctx.fill();

    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, `rgba(255, 255, 255, ${opacity})`);
    g.addColorStop(1, `rgba(18, 22, 36, ${Math.min(0.62, opacity + 0.28)})`);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.26)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.shadowColor = rgba(t.a, 0.35);
    ctx.shadowBlur = 14;
    ctx.strokeStyle = rgba(t.a, 0.35);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
}

function drawFrame(ctx, w, h, t) {
    roundRectPath(ctx, 28, 28, w - 56, h - 56, 36);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();
}

function drawDivider(ctx, x1, x2, y, t) {
    const g = ctx.createLinearGradient(x1, 0, x2, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.25, rgba(t.a, 0.7));
    g.addColorStop(0.75, rgba(t.b, 0.7));
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.save();
    ctx.strokeStyle = g;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
}

function drawAvatar(ctx, img, x, y, r, shape, colorA, colorB) {
    ctx.save();
    shapePath(ctx, shape, x, y, r + 14);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    shapePath(ctx, shape, x, y, r);
    ctx.clip();
    if (img) {
        const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
        const iw = img.width * s;
        const ih = img.height * s;
        ctx.drawImage(img, x - iw / 2, y - ih / 2, iw, ih);
    } else {
        const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, rgba(colorA, 0.6));
        rg.addColorStop(1, "#0a0a18");
        ctx.fillStyle = rg;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();

    shapePath(ctx, shape, x, y, r);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 3;
    ctx.stroke();
}

function drawMiniAvatar(ctx, img, x, y, r, color) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    if (img) {
        const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
        const iw = img.width * s;
        const ih = img.height * s;
        ctx.drawImage(img, x - iw / 2, y - ih / 2, iw, ih);
    } else {
        ctx.fillStyle = rgba(color, 0.4);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
}

function drawInfoBox(ctx, x, y, w, h, label, value, color, avatar, t) {
    drawGlassPanel(ctx, x, y, w, h, 24, t || THEMES.welcome, 0.24);

    ctx.save();
    roundRectPath(ctx, x + 16, y + 20, 6, h - 40, 3);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    setFont(ctx, 17, "normal");
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.fillText(label, x + 38, y + 34);

    let maxW = w - 38 - 24;
    if (avatar) maxW -= 80;
    const text = fitText(ctx, value, maxW, h >= 100 ? 33 : 29, "bold");
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, x + 38, y + h - 20);

    if (avatar) drawMiniAvatar(ctx, avatar.img, x + w - 58, y + h / 2, 30, color);
}

function drawBanner(ctx, cx, cy, text, color, maxW, t) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fitted = fitText(ctx, text, maxW - 90, 30, "bold");
    const tw = ctx.measureText(fitted).width;
    const w = tw + 90;
    const h = 58;
    drawGlassPanel(ctx, cx - w / 2, cy - h / 2, w, h, h / 2, t || THEMES.welcome, 0.26);
    neonText(ctx, fitted, cx, cy + 1, color, 10);
}

function drawCreditFooter(ctx, x, y, size = 20) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `300 ${size}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.fillText(`Created By ${CREDIT_NAME}`, x, y);
    ctx.restore();
}

async function createWelcomeCard(d) {
    const W = 1600;
    const H = 900;
    const t = THEMES.welcome;
    const variant = typeof d.variant === "number" ? d.variant % 3 : Math.floor(Math.random() * 3);
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");

    // User profile picture as classic iPhone Control Center glass background
    drawControlCenterBackground(ctx, W, H, t, d.userImg, variant);
    drawFrame(ctx, W, H, t);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (variant === 0) {
        // Design 0: Classic iPhone Control Center Module Grid
        drawGlassPanel(ctx, 110, 74, W - 220, 140, 34, t, 0.20);
        setFont(ctx, 84, "bold");
        neonText(ctx, "WELCOME", W / 2, 144, t.a, 18);

        drawGlassPanel(ctx, 110, 248, 390, 505, 36, t, 0.24);
        drawAvatar(ctx, d.userImg, 305, 435, 138, "circle", t.b, t.a);
        const uName = fitText(ctx, d.userName, 340, 42, "bold");
        neonText(ctx, uName, 305, 628, "#ffffff", 8);
        drawBanner(ctx, 305, 698, `${ordinal(d.memberCount)} MEMBER`, t.a, 340, t);

        drawInfoBox(ctx, 535, 248, 955, 152, "TOTAL MEMBERS", String(d.memberCount), t.a, null, t);
        drawInfoBox(ctx, 535, 424, 955, 152, "ADDED BY", d.adderName, t.b, { img: d.adderImg }, t);
        drawInfoBox(ctx, 535, 600, 955, 153, "JOINED ON", `${d.dateStr}  |  ${d.timeStr}`, t.c, null, t);
    } else if (variant === 1) {
        // Design 1: Split Glass Sheet (Right Hero Avatar, Left CC Toggles)
        drawGlassPanel(ctx, 110, 74, 930, 685, 38, t, 0.20);
        setFont(ctx, 76, "bold");
        neonText(ctx, "WELCOME", 575, 155, t.a, 16);
        drawDivider(ctx, 170, 980, 215, t);

        drawInfoBox(ctx, 165, 255, 820, 138, "TOTAL MEMBERS", String(d.memberCount), t.a, null, t);
        drawInfoBox(ctx, 165, 418, 820, 138, "ADDED BY", d.adderName, t.b, { img: d.adderImg }, t);
        drawInfoBox(ctx, 165, 581, 820, 138, "JOINED ON", `${d.dateStr}  |  ${d.timeStr}`, t.c, null, t);

        drawGlassPanel(ctx, 1075, 74, 415, 685, 38, t, 0.24);
        drawAvatar(ctx, d.userImg, 1282, 315, 145, "circle", t.b, t.a);
        const uName = fitText(ctx, d.userName, 365, 44, "bold");
        neonText(ctx, uName, 1282, 535, "#ffffff", 8);
        drawBanner(ctx, 1282, 645, `${ordinal(d.memberCount)} MEMBER`, t.b, 365, t);
    } else {
        // Design 2: Centered Frosted Dock & Floating Pills
        drawGlassPanel(ctx, 210, 72, W - 420, 445, 42, t, 0.22);
        drawAvatar(ctx, d.userImg, W / 2, 225, 118, "circle", t.a, t.b);
        setFont(ctx, 64, "bold");
        neonText(ctx, "WELCOME", W / 2, 385, t.a, 14);
        const uName = fitText(ctx, d.userName, 920, 42, "bold");
        neonText(ctx, uName, W / 2, 455, "#ffffff", 8);

        drawInfoBox(ctx, 210, 548, 370, 124, "MEMBER RANK", ordinal(d.memberCount), t.a, null, t);
        drawInfoBox(ctx, 608, 548, 384, 124, "ADDED BY", d.adderName, t.b, { img: d.adderImg }, t);
        drawInfoBox(ctx, 1020, 548, 370, 124, "JOINED ON", `${d.dateStr} | ${d.timeStr}`, t.c, null, t);
        drawBanner(ctx, W / 2, 722, `TOTAL MEMBERS: ${d.memberCount}`, t.b, 700, t);
    }

    drawCreditFooter(ctx, W / 2, 826, 20);
    return canvas.toBuffer("image/png");
}

async function createBotCard(d) {
    const W = 1600;
    const H = 900;
    const t = THEMES.bot;
    const variant = typeof d.variant === "number" ? d.variant % 3 : Math.floor(Math.random() * 3);
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");

    drawControlCenterBackground(ctx, W, H, t, d.botImg, variant);
    drawFrame(ctx, W, H, t);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    drawGlassPanel(ctx, 100, 68, W - 200, 148, 34, t, 0.22);
    setFont(ctx, 72, "bold");
    neonText(ctx, "THANKS FOR INVITING ME", W / 2, 125, t.a, 16);
    const sub = fitText(ctx, `I AM ${d.botName.toUpperCase()}`, 900, 34, "bold");
    neonText(ctx, sub, W / 2, 182, t.b, 12);

    drawGlassPanel(ctx, 100, 245, 420, 395, 34, t, 0.22);
    drawAvatar(ctx, d.groupImg, 310, 405, 110, "hex", t.a, t.b);
    neonText(ctx, fitText(ctx, d.groupName, 370, 32), 310, 568, "#ffffff", 8);
    setFont(ctx, 18, "normal");
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillText("GROUP", 310, 608);

    drawGlassPanel(ctx, 550, 230, 500, 425, 36, t, 0.26);
    drawAvatar(ctx, d.botImg, 800, 395, 136, "circle", t.b, t.a);
    neonText(ctx, fitText(ctx, d.botName, 440, 42), 800, 580, "#ffffff", 8);
    setFont(ctx, 18, "normal");
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillText("BOT", 800, 622);

    drawGlassPanel(ctx, 1080, 245, 420, 395, 34, t, 0.22);
    drawAvatar(ctx, d.adderImg, 1290, 405, 110, "hex", t.a, t.b);
    neonText(ctx, fitText(ctx, d.adderName, 370, 32), 1290, 568, "#ffffff", 8);
    setFont(ctx, 18, "normal");
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillText("ADDED BY", 1290, 608);

    const bw = 322;
    const gap = 30;
    const bx = 110;
    const by = 672;
    drawInfoBox(ctx, bx, by, bw, 90, "TOTAL MEMBERS", String(d.memberCount), t.a, null, t);
    drawInfoBox(ctx, bx + (bw + gap), by, bw, 90, "ADMINS", String(d.adminCount), t.b, null, t);
    drawInfoBox(ctx, bx + (bw + gap) * 2, by, bw, 90, "PREFIX", `[ ${d.prefix} ]`, t.c, null, t);
    drawInfoBox(ctx, bx + (bw + gap) * 3, by, bw, 90, "ADDED ON", d.dateStr, t.a, null, t);

    drawBanner(ctx, W / 2, 798, `TYPE  [ ${d.prefix}help ]  TO SEE MY MENU`, t.b, 1000, t);
    drawCreditFooter(ctx, W / 2, 845, 19);

    return canvas.toBuffer("image/png");
}

async function getGroupInfo(api, threadID, threadData) {
    let info = null;
    try {
        info = await api.getThreadInfo(threadID);
    } catch (e) { }

    const fallbackCount = () => {
        const m = threadData && threadData.members;
        if (!m) return 1;
        const arr = Array.isArray(m) ? m : Object.values(m);
        return arr.filter((x) => x && x.inGroup !== false).length || 1;
    };

    return {
        name: (info && (info.threadName || info.name)) || (threadData && threadData.threadName) || "this group",
        memberCount: (info && info.participantIDs && info.participantIDs.length) || fallbackCount(),
        adminCount: (info && info.adminIDs && info.adminIDs.length) || (threadData && threadData.adminIDs && threadData.adminIDs.length) || 0,
        image: (info && info.imageSrc) || (threadData && threadData.imageSrc) || `https://graph.facebook.com/${threadID}/picture?width=720&height=720`
    };
}

async function sendCard(message, buffer, body, mentions) {
    const dir = path.join(__dirname, "..", "cache");
    await fs.ensureDir(dir);
    const filePath = path.join(dir, `welcome_${Date.now()}.png`);
    await fs.writeFile(filePath, buffer);

    const payload = { attachment: fs.createReadStream(filePath) };
    if (body) payload.body = body;
    if (mentions) payload.mentions = mentions;
    await message.send(payload);

    setTimeout(() => fs.remove(filePath).catch(() => { }), 10000);
}

module.exports = {
    config: {
        name: "welcome",
        version: "6.0",
        author: CREDIT_NAME,
        category: "events"
    },

    langs: {
        en: {
            session1: "morning",
            session2: "noon",
            session3: "afternoon",
            session4: "evening",
            welcomeMessage: "╔═════════════════╗\n       📥 ɪɴᴠɪᴛᴀᴛɪᴏɴ ᴀᴄᴄᴇᴘᴛᴇᴅ\n╚═════════════════╝\n━━━━━━━━━━━━━━━━━━\n✨ ᴘʀᴇꜰɪx: [ %1 ]\n📖 ᴛʏᴘᴇ [ %1ʜᴇʟᴘ ] ᴛᴏ ꜱᴇᴇ ᴍʏ ᴍᴇɴᴜ\n\n『 ᴛʜᴀɴᴋ ʏᴏᴜ ꜰᴏʀ ᴀᴅᴅɪɴɢ ᴍᴇ! 』",
            multiple1: "ɴᴇᴡ ꜱᴏᴜʟ",
            multiple2: "ɴᴇᴡ ꜱᴏᴜʟꜱ",
            defaultWelcomeMessage: "『 ᴡᴇʟᴄᴏᴍᴇ ᴛᴏ ᴛʜᴇ ɴɪɢʜᴛᴍᴀʀᴇ 』\n━━━━━━━━━━━━━━━━━━\n👋 ʜᴇʟʟᴏ, {userNameTag}!\n🏘️ ᴡᴇʟᴄᴏᴍᴇ ᴛᴏ: {boxName}\n🕒 ʜᴀᴠᴇ ᴀ ɢᴏᴏᴅ {session}\n\n[ 📝 ɴᴏᴛᴇ: ᴘʟᴇᴀꜱᴇ ʀᴇᴀᴅ ᴛʜᴇ ɢʀᴏᴜᴘ ʀᴜʟᴇꜱ ᴄᴀʀᴇꜰᴜʟʟʏ ]"
        }
    },

    onStart: async ({ threadsData, message, event, api, getLang, usersData }) => {
        if (event.logMessageType !== "log:subscribe") return;

        const hours = getTime("HH");
        const { threadID } = event;
        const { nickNameBot } = global.GoatBot.config;
        const prefix = global.utils.getPrefix(threadID);
        const dataAddedParticipants = event.logMessageData.addedParticipants;
        const botID = api.getCurrentUserID();

        if (dataAddedParticipants.some((item) => item.userFbId == botID)) {
            if (nickNameBot)
                api.changeNickname(nickNameBot, threadID, botID);

            try {
                const threadData = await threadsData.get(threadID);
                const group = await getGroupInfo(api, threadID, threadData);
                const adderID = event.author;

                const [botAvatar, adderAvatar, adderNameRaw, botNameRaw] = await Promise.all([
                    usersData.getAvatarUrl(botID),
                    usersData.getAvatarUrl(adderID),
                    usersData.getName(adderID),
                    usersData.getName(botID)
                ]);
                const [botImg, groupImg, adderImg] = await Promise.all([
                    fetchImage(botAvatar),
                    fetchImage(group.image),
                    fetchImage(adderAvatar)
                ]);

                const buffer = await createBotCard({
                    botImg,
                    groupImg,
                    adderImg,
                    botName: nickNameBot || botNameRaw || "BOT",
                    groupName: group.name,
                    adderName: adderNameRaw || "Unknown",
                    memberCount: group.memberCount,
                    adminCount: group.adminCount,
                    prefix,
                    dateStr: getTime("DD/MM/YYYY"),
                    variant: Math.floor(Math.random() * 3)
                });

                return await sendCard(message, buffer);
            } catch (error) {
                console.error("[WELCOME] Bot card error:", error);
                return message.send(getLang("welcomeMessage", prefix));
            }
        }

        if (!global.temp.welcomeEvent[threadID])
            global.temp.welcomeEvent[threadID] = {
                joinTimeout: null,
                dataAddedParticipants: []
            };

        global.temp.welcomeEvent[threadID].dataAddedParticipants.push(...dataAddedParticipants);
        clearTimeout(global.temp.welcomeEvent[threadID].joinTimeout);

        global.temp.welcomeEvent[threadID].joinTimeout = setTimeout(async function () {
            const threadData = await threadsData.get(threadID);
            if (threadData.settings.sendWelcomeMessage == false)
                return;

            const addedParticipants = global.temp.welcomeEvent[threadID].dataAddedParticipants;
            const dataBanned = threadData.data.banned_ban || [];
            const userName = [], mentions = [];
            let multiple = addedParticipants.length > 1;

            for (const user of addedParticipants) {
                if (dataBanned.some((item) => item.id == user.userFbId))
                    continue;
                userName.push(user.fullName);
                mentions.push({ tag: user.fullName, id: user.userFbId });
            }

            if (userName.length == 0) {
                delete global.temp.welcomeEvent[threadID];
                return;
            }

            const group = await getGroupInfo(api, threadID, threadData);
            const threadName = group.name;

            let { welcomeMessage = getLang("defaultWelcomeMessage") } = threadData.data;

            welcomeMessage = welcomeMessage
                .replace(/\{userNameTag\}|\{userName\}/g, userName.join(", "))
                .replace(/\{boxName\}|\{threadName\}/g, threadName)
                .replace(/\{multiple\}/g, multiple ? getLang("multiple2") : getLang("multiple1"))
                .replace(/\{session\}/g, hours <= 10 ? getLang("session1") : hours <= 12 ? getLang("session2") : hours <= 18 ? getLang("session3") : getLang("session4"));

            try {
                const firstUser = addedParticipants[0];
                const adderID = event.author;

                const [userAvatar, adderAvatar, adderNameRaw] = await Promise.all([
                    usersData.getAvatarUrl(firstUser.userFbId),
                    usersData.getAvatarUrl(adderID),
                    usersData.getName(adderID)
                ]);
                const [userImg, adderImg, groupImg] = await Promise.all([
                    fetchImage(userAvatar),
                    fetchImage(adderAvatar),
                    fetchImage(group.image)
                ]);

                const displayName = userName.length > 1
                    ? `${userName[0]} +${userName.length - 1}`
                    : userName[0];

                const buffer = await createWelcomeCard({
                    groupImg,
                    userImg,
                    adderImg,
                    userName: displayName,
                    memberCount: group.memberCount,
                    groupName: threadName,
                    adderName: adderNameRaw || "Unknown",
                    dateStr: getTime("DD/MM/YYYY"),
                    timeStr: getTime("hh:mm A"),
                    variant: Math.floor(Math.random() * 3)
                });

                await sendCard(message, buffer, welcomeMessage, mentions);
            } catch (error) {
                console.error("[WELCOME] Card creation error:", error);
                await message.send({
                    body: welcomeMessage,
                    mentions: mentions
                });
            }

            delete global.temp.welcomeEvent[threadID];
        }, 400);
    }
};

module.exports.createWelcomeCard = createWelcomeCard;
module.exports.createBotCard = createBotCard;
