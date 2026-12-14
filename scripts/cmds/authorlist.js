const fs = require("fs-extra");
const path = require("path");

function collectAllCommands() {
  const uniqueCmds = new Map(); 

  
  if (global.GoatBot?.commands && typeof global.GoatBot.commands.entries === "function") {
    for (const [key, mod] of global.GoatBot.commands.entries()) {
      if (!mod || !mod.config) continue;
      const realName = String(mod.config.name || key).trim().toLowerCase();
      if (!realName || uniqueCmds.has(realName)) continue;

      const rawAuthor = String(mod.config.author || "Unknown").trim();
      uniqueCmds.set(realName, {
        name: realName,
        author: rawAuthor || "Unknown"
      });
    }
  }

  
  try {
    const files = fs.readdirSync(__dirname).filter((f) => f.endsWith(".js") && !f.startsWith("_temp"));
    for (const file of files) {
      const fullPath = path.join(__dirname, file);
      try {
        const mod = require(fullPath);
        if (!mod?.config?.name) continue;
        const realName = String(mod.config.name).trim().toLowerCase();
        if (!uniqueCmds.has(realName)) {
          const rawAuthor = String(mod.config.author || "Unknown").trim();
          uniqueCmds.set(realName, {
            name: realName,
            author: rawAuthor || "Unknown"
          });
        }
      } catch {}
    }
  } catch {}

  return Array.from(uniqueCmds.values());
}

module.exports = {
  config: {
    name: "authorlist",
    aliases: ["authors", "cmdauthors", "authorstats"],
    version: "1.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 3,
    role: 0,
    shortDescription: {
      en: "Show all command authors and how many commands each author has",
      bn: "বটের সব Author-এর তালিকা ও কার কয়টি কমান্ড আছে তা সংখ্যায় দেখায়"
    },
    longDescription: {
      en: "Lists every command author in the bot sorted by command count, or shows commands for a specific author",
      bn: "বটের সব কমান্ডের Author-দের কমান্ড সংখ্যা অনুযায়ী লিস্ট করে এবং নির্দিষ্ট Author-এর কমান্ডগুলোও দেখাতে পারে"
    },
    category: "info",
    guide: {
      en: `{pn} — show all authors and their command counts
{pn} <authorName> — show all commands made by a specific author`,
      bn: `{pn} — সব Author ও তাদের কমান্ড সংখ্যা দেখুন
{pn} <Author_নাম> — নির্দিষ্ট Author-এর বানানো কমান্ডগুলোর নাম দেখুন`
    }
  },

  onStart: async function ({ args, message }) {
    const allCmds = collectAllCommands();

    if (allCmds.length === 0) {
      return message.reply(
`» ⚠️ 𝐍𝐎 𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒 ⚠️
───────────────
⚠️ 𝐍𝐨 𝐜𝐨𝐦𝐦𝐚𝐧𝐝𝐬 𝐟𝐨𝐮𝐧𝐝 𝐭𝐨 𝐚𝐧𝐚𝐥𝐲𝐳𝐞.
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    const filterQuery = args.join(" ").trim().toLowerCase();

    // নির্দিষ্ট কোনো Author-এর কমান্ড লিস্ট দেখতে চাইলে
    if (filterQuery) {
      const matched = allCmds.filter((c) => c.author.toLowerCase().includes(filterQuery));
      if (matched.length === 0) {
        return message.reply(
`» ❌ 𝐍𝐎𝐓 𝐅𝐎𝐔𝐍𝐃 ❌
───────────────
❌ 𝐍𝐨 𝐜𝐨𝐦𝐦𝐚𝐧𝐝𝐬 𝐟𝐨𝐮𝐧𝐝 𝐟𝐨𝐫 𝐚𝐮𝐭𝐡𝐨𝐫 𝐦𝐚𝐭𝐜𝐡𝐢𝐧𝐠 "${args.join(" ")}".
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );
      }

      const displayAuthor = matched[0].author;
      const cmdNames = matched.map((c) => c.name).sort().join(", ");

      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 👑 𝐀𝐔𝐓𝐇𝐎𝐑 𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒
» ✍️ 𝐀𝐮𝐭𝐡𝐨𝐫   : ${displayAuthor}
» 🔢 𝐓𝐨𝐭𝐚𝐥 𝐂𝐦𝐝: ${matched.length}
» 📜 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬 : ${cmdNames}
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    
    const authorMap = new Map();
    for (const cmd of allCmds) {
      const key = cmd.author.toLowerCase();
      if (!authorMap.has(key)) {
        authorMap.set(key, {
          author: cmd.author,
          count: 0
        });
      }
      authorMap.get(key).count += 1;
    }

    
    const sortedAuthors = Array.from(authorMap.values()).sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.author.localeCompare(b.author);
    });

    const lines = sortedAuthors.map(
      (item, idx) => `${idx + 1}. ${item.author} — ${item.count} ${item.count === 1 ? "𝐜𝐦𝐝" : "𝐜𝐦𝐝𝐬"}`
    );

    return message.reply(
`» 📊 𝐀𝐔𝐓𝐇𝐎𝐑 𝐒𝐓𝐀𝐓𝐒 📊
───────────────
📊 𝐀𝐔𝐓𝐇𝐎𝐑 𝐋𝐈𝐒𝐓 (${sortedAuthors.length} 𝐀𝐮𝐭𝐡𝐨𝐫𝐬 • ${allCmds.length} 𝐓𝐨𝐭𝐚𝐥 𝐂𝐦𝐝𝐬)

${lines.join("\n")}

💡 𝐓𝐢𝐩: 𝐔𝐬𝐞 "𝐚𝐮𝐭𝐡𝐨𝐫𝐥𝐢𝐬𝐭 <𝐚𝐮𝐭𝐡𝐨𝐫>" 𝐭𝐨 𝐬𝐞𝐞 𝐭𝐡𝐞𝐢𝐫 𝐜𝐨𝐦𝐦𝐚𝐧𝐝 𝐧𝐚𝐦𝐞𝐬.
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
    );
  }
};
