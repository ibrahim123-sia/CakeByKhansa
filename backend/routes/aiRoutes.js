// Small AI helpers outside the chat: message-on-cake ideas for customers and
// menu copy for Khansa. Both fall back gracefully when no AI key is set.
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { complete, availableProviders } = require("../agent/provider");
const { protect, admin } = require("../middleware/authMiddleware");
const { clean } = require("../utils/text");
const HttpError = require("../utils/httpError");

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const limiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Too many requests. Try again in a few minutes." } });

const FALLBACK = {
  birthday: ["Happy Birthday {name}!", "Cheers to {name}", "HBD {name} 🎂", "Another year fabulous", "Make a wish, {name}"],
  anniversary: ["Happy Anniversary", "Forever & Always", "Still my favourite", "Cheers to us", "Here's to forever"],
  nikkah: ["Qubool Hai", "Nikkah Mubarak", "Mr & Mrs", "Alhamdulillah for us", "Bismillah, forever"],
  "bride-to-be": ["Bride to Be", "Dulhan in the making", "Brideside vibes", "Soon to be Mrs", "Here comes the bride"],
  eid: ["Eid Mubarak", "Eid Mubarak {name}", "Chaand Raat vibes", "Khair Mubarak", "Eid ul Fitr Mubarak"],
  "mothers-day": ["Love you Ammi", "Best Mama Ever", "HBD Mom", "Queen of our home", "Ammi Jaan ❤"],
  apology: ["I'm Sorry {name}", "Forgive me?", "Sorry, sweet one", "My bad, eat cake", "Truce?"],
  congrats: ["Congratulations {name}!", "You did it!", "So proud of you", "Class of 2027", "Onwards & upwards"],
  love: ["Be Mine", "Just because", "You & Me", "Love you endlessly", "3 years with you"],
  baby: ["Welcome Little One", "Oh Baby!", "Boy or Girl?", "Aqiqa Mubarak", "Hello {name}"],
};

// @route POST /api/ai/cake-messages — { occasion, name, relation, tone, language, maxLength }
router.post(
  "/cake-messages",
  limiter,
  wrap(async (req, res) => {
    const occasion = clean(req.body.occasion, 40) || "birthday";
    const name = clean(req.body.name, 30);
    const max = Math.min(Math.max(parseInt(req.body.maxLength, 10) || 30, 10), 60);
    const fill = (list) => list.map((m) => (name ? m.replace("{name}", name) : m.replace(/,? ?\{name\}!?/, "").trim())).filter((m) => m.length <= max);

    if (!availableProviders().length) {
      return res.json({ messages: fill(FALLBACK[occasion] || FALLBACK.birthday), source: "suggested" });
    }
    const prompt = `Occasion: ${occasion}. Name: ${name || "(none)"}. Relationship: ${clean(req.body.relation, 40) || "(not given)"}. Tone: ${clean(req.body.tone, 30) || "sweet"}. Language: ${clean(req.body.language, 30) || "English, Roman Urdu welcome"}.`;
    try {
      const text = await complete({
        system: `You write short messages to pipe on cakes for a Pakistani home bakery. Return exactly 6 options, one per line, no numbering, no quotes. Each must be ${max} characters or fewer, warm and natural for Pakistani families (English, Roman Urdu or Urdu script are all fine). No hashtags.`,
        prompt,
        maxTokens: 300,
        temperature: 0.9,
      });
      const messages = text
        .split("\n")
        .map((l) => l.replace(/^[\s\-*\d.)"]+|["]+$/g, "").trim())
        .filter((l) => l && l.length <= max)
        .slice(0, 6);
      res.json({ messages: messages.length ? messages : fill(FALLBACK[occasion] || FALLBACK.birthday), source: messages.length ? "ai" : "suggested" });
    } catch {
      res.json({ messages: fill(FALLBACK[occasion] || FALLBACK.birthday), source: "suggested" });
    }
  })
);

// @route POST /api/ai/describe — admin: { name, category, notes } -> { tagline, description }
router.post(
  "/describe",
  protect,
  admin,
  wrap(async (req, res) => {
    const name = clean(req.body.name, 120);
    if (!name) throw new HttpError(400, "Give the item a name first");
    if (!availableProviders().length) throw new HttpError(503, "Add a GROQ_API_KEY or GEMINI_API_KEY to use AI writing");
    const text = await complete({
      system:
        'You write menu copy for Cake By Khansa, an elegant home-based cake studio in Karachi. Warm, appetising, specific, never cheesy; British spelling; no emojis; no invented claims about ingredients beyond the notes. Reply as JSON: {"tagline": "<max 90 chars>", "description": "<2 short paragraphs, max 450 chars total>"}',
      prompt: `Item: ${name}\nCategory: ${clean(req.body.category, 40)}\nNotes from Khansa: ${clean(req.body.notes, 600) || "(none)"}`,
      maxTokens: 500,
      temperature: 0.7,
    });
    const json = text.match(/\{[\s\S]*\}/);
    try {
      const parsed = JSON.parse(json ? json[0] : text);
      res.json({ tagline: clean(parsed.tagline, 160), description: clean(parsed.description, 3000) });
    } catch {
      res.json({ tagline: "", description: clean(text, 3000) });
    }
  })
);

module.exports = router;
