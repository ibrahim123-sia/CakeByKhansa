import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { API_URL, authHeaders, errorPayload, getGuestId } from "../lib/api";
import { fetchCart } from "./slices";

const SESSION_KEY = "cbk_agent_session";
let activeController = null;
let nextId = 1;
const uid = () => `m${Date.now()}_${nextId++}`;

const readSession = () => {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
};
const writeSession = (id) => {
  try {
    id ? localStorage.setItem(SESSION_KEY, id) : localStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable */
  }
};

const toMessage = (entry) => ({ id: uid(), role: entry.role, text: entry.text || "", cards: entry.cards || [], action: Boolean(entry.action), status: "done" });

export const fetchAgentStatus = createAsyncThunk("agent/status", async () => (await api.get("/agent/status")).data);

export const loadAgentSession = createAsyncThunk("agent/load", async (_, { getState, rejectWithValue }) => {
  const { agent } = getState();
  if (!agent.sessionId) return null;
  try {
    return (await api.get(`/agent/session/${agent.sessionId}`, { params: { guestId: getGuestId() } })).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

const CARD_EVENTS = ["products", "order", "quote", "dates"];

function handleEvent(event, data, dispatch) {
  const a = agentSlice.actions;
  if (event === "session") dispatch(a.setSessionId(data.sessionId));
  else if (event === "delta") dispatch(a.appendDelta(data.text));
  else if (event === "tool") dispatch(a.setToolLabel(data.label));
  else if (CARD_EVENTS.includes(event)) {
    dispatch(a.addCard({ type: event, ...data }));
    if (event === "order") dispatch(a.setPendingAction(null));
  } else if (event === "confirm") {
    dispatch(a.addCard({ type: event, ...data }));
    dispatch(a.setPendingAction({ type: data.kind === "order" ? "place_order" : "cancel_order", summary: data.summary }));
  } else if (event === "confirm_cleared") dispatch(a.setPendingAction(null));
  else if (event === "cart") dispatch(fetchCart());
  else if (event === "cart_view") {
    dispatch(a.addCard({ type: event, ...data }));
    dispatch(fetchCart());
  } else if (event === "done") dispatch(a.setPendingAction(data.pendingAction));
  else if (event === "error") dispatch(a.markError());
}

// Sends a message and streams the reply (server-sent events over fetch, so it can POST with auth).
export const sendAgentMessage = createAsyncThunk("agent/send", async (text, { dispatch, getState, rejectWithValue }) => {
  const { agent } = getState();
  activeController = new AbortController();
  try {
    const response = await fetch(`${API_URL}/agent/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ message: text, sessionId: agent.sessionId, guestId: getGuestId() }),
      signal: activeController.signal,
    });
    if (!response.ok || !response.body) {
      const data = await response.json().catch(() => ({}));
      return rejectWithValue({ message: data.message || "Cherry is unavailable right now." });
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let boundary;
      while ((boundary = buffer.indexOf("\n\n")) !== -1) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const event = block.match(/^event: (.*)$/m)?.[1];
        const data = block.match(/^data: (.*)$/m)?.[1];
        if (event && data) handleEvent(event, JSON.parse(data), dispatch);
      }
    }
    return true;
  } catch (error) {
    if (error.name === "AbortError") return true;
    return rejectWithValue({ message: "Connection lost. Please try again." });
  } finally {
    activeController = null;
  }
});

export const respondToAction = createAsyncThunk("agent/action", async (decision, { dispatch, getState, rejectWithValue }) => {
  const { agent } = getState();
  try {
    const { data } = await api.post("/agent/action", { decision, sessionId: agent.sessionId, guestId: getGuestId() });
    if (data.events?.some((e) => e.event === "cart")) dispatch(fetchCart());
    return data;
  } catch (e) {
    return rejectWithValue(errorPayload(e, "Could not complete that"));
  }
});

export const resetAgentChat = createAsyncThunk("agent/reset", async (_, { getState }) => {
  const { agent } = getState();
  activeController?.abort();
  if (agent.sessionId) api.delete(`/agent/session/${agent.sessionId}`, { params: { guestId: getGuestId() } }).catch(() => {});
});

export const stopAgentReply = () => activeController?.abort();

const current = (s) => {
  const last = s.messages[s.messages.length - 1];
  return last && last.role === "assistant" && last.status === "streaming" ? last : null;
};

const agentSlice = createSlice({
  name: "agent",
  initialState: { open: false, enabled: null, sessionId: readSession(), messages: [], streaming: false, toolLabel: null, pendingAction: null, actionLoading: false, sessionLoaded: false },
  reducers: {
    openAgent: (s) => {
      s.open = true;
    },
    closeAgent: (s) => {
      s.open = false;
    },
    toggleAgent: (s) => {
      s.open = !s.open;
    },
    setSessionId: (s, a) => {
      s.sessionId = a.payload;
      s.sessionLoaded = true;
      writeSession(a.payload);
    },
    appendDelta: (s, a) => {
      const m = current(s);
      if (m) m.text += a.payload;
      s.toolLabel = null;
    },
    setToolLabel: (s, a) => {
      s.toolLabel = a.payload;
    },
    addCard: (s, a) => {
      const m = current(s);
      if (!m) return;
      if (["cart_view", "dates"].includes(a.payload.type)) m.cards = m.cards.filter((c) => c.type !== a.payload.type);
      m.cards.push(a.payload);
    },
    setPendingAction: (s, a) => {
      s.pendingAction = a.payload || null;
    },
    markError: (s) => {
      const m = current(s);
      if (m) m.error = true;
    },
    clearAgentLocal: (s) => {
      s.messages = [];
      s.sessionId = null;
      s.pendingAction = null;
      s.sessionLoaded = false;
      writeSession(null);
    },
  },
  extraReducers: (b) =>
    b
      .addCase(fetchAgentStatus.fulfilled, (s, a) => {
        s.enabled = a.payload.enabled;
      })
      .addCase(fetchAgentStatus.rejected, (s) => {
        s.enabled = false;
      })
      .addCase(loadAgentSession.fulfilled, (s, a) => {
        s.sessionLoaded = true;
        if (!a.payload) return;
        s.messages = a.payload.transcript.map(toMessage);
        s.pendingAction = a.payload.pendingAction;
      })
      .addCase(loadAgentSession.rejected, (s, a) => {
        s.sessionLoaded = true;
        if (a.payload?.status === 404) {
          s.sessionId = null;
          writeSession(null);
        }
      })
      .addCase(sendAgentMessage.pending, (s, a) => {
        s.sessionLoaded = true;
        s.streaming = true;
        s.toolLabel = null;
        s.messages.push({ id: uid(), role: "user", text: a.meta.arg, cards: [], status: "done" });
        s.messages.push({ id: uid(), role: "assistant", text: "", cards: [], status: "streaming" });
      })
      .addCase(sendAgentMessage.fulfilled, (s) => {
        const m = current(s);
        if (m) m.status = "done";
        s.streaming = false;
        s.toolLabel = null;
      })
      .addCase(sendAgentMessage.rejected, (s, a) => {
        const m = current(s);
        if (m) {
          m.status = "done";
          m.error = true;
          m.text = m.text || a.payload?.message || "Something went wrong.";
        }
        s.streaming = false;
        s.toolLabel = null;
      })
      .addCase(respondToAction.pending, (s) => {
        s.actionLoading = true;
      })
      .addCase(respondToAction.fulfilled, (s, a) => {
        s.actionLoading = false;
        s.pendingAction = a.payload.pendingAction;
        s.messages.push({ id: uid(), role: "user", text: a.meta.arg === "confirm" ? "Confirm" : "Cancel", cards: [], action: true, status: "done" });
        s.messages.push({ id: uid(), role: "assistant", text: a.payload.reply, cards: a.payload.cards || [], status: "done" });
      })
      .addCase(respondToAction.rejected, (s, a) => {
        s.actionLoading = false;
        if (a.payload?.status === 409) s.pendingAction = null;
        s.messages.push({ id: uid(), role: "assistant", text: a.payload?.message || "Could not complete that.", cards: [], status: "done", error: true });
      })
      .addCase(resetAgentChat.fulfilled, (s) => {
        s.messages = [];
        s.sessionId = null;
        s.pendingAction = null;
        s.streaming = false;
        s.toolLabel = null;
        writeSession(null);
      }),
});

export const { openAgent, closeAgent, toggleAgent, clearAgentLocal } = agentSlice.actions;
export default agentSlice.reducer;
