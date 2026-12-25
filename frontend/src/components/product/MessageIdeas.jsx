import { useState } from "react";
import { HiOutlineSparkles } from "react-icons/hi2";
import { AnimatePresence, motion } from "framer-motion";
import api from "../../lib/api";
import { Spinner } from "../ui";

// "Suggest a message" for the cake: AI ideas when Cherry is switched on,
// hand-picked ones otherwise.
export default function MessageIdeas({ occasion, name, maxLength = 30, onPick }) {
  const [ideas, setIdeas] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setBusy(true);
    try {
      const { data } = await api.post("/ai/cake-messages", { occasion, name, maxLength });
      setIdeas(data.messages);
    } catch {
      setIdeas([]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button type="button" onClick={load} disabled={busy} className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:text-rose-700">
        {busy ? <Spinner className="h-3 w-3" /> : <HiOutlineSparkles />} {ideas.length ? "More ideas" : "Suggest a message"}
      </button>
      <AnimatePresence>
        {ideas.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-2 flex flex-wrap gap-1.5">
            {ideas.map((m) => (
              <button type="button" key={m} onClick={() => onPick(m)} className="chip bg-blush-50 text-[11px] hover:border-rose-300">
                {m}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
