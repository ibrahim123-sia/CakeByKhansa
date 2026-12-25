import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { errorPayload, getGuestId } from "../lib/api";

const store = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
    } catch {
      /* storage unavailable */
    }
  },
};

// ---------- Store settings (menu config) ----------

export const fetchConfig = createAsyncThunk("config/fetch", async (_, { rejectWithValue }) => {
  try {
    return (await api.get("/store/config")).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

const configSlice = createSlice({
  name: "config",
  initialState: { data: null, status: "idle" },
  reducers: {},
  extraReducers: (b) =>
    b
      .addCase(fetchConfig.pending, (s) => {
        s.status = "loading";
      })
      .addCase(fetchConfig.fulfilled, (s, a) => {
        s.data = a.payload;
        s.status = "ready";
      })
      .addCase(fetchConfig.rejected, (s) => {
        s.status = "error";
      }),
});

// ---------- Auth ----------

const savedUser = (() => {
  try {
    return JSON.parse(store.get("cbk_user") || "null");
  } catch {
    return null;
  }
})();

export const login = createAsyncThunk("auth/login", async (body, { rejectWithValue }) => {
  try {
    return (await api.post("/users/login", { ...body, guestId: getGuestId() })).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

export const register = createAsyncThunk("auth/register", async (body, { rejectWithValue }) => {
  try {
    return (await api.post("/users/register", { ...body, guestId: getGuestId() })).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

export const fetchMe = createAsyncThunk("auth/me", async (_, { rejectWithValue }) => {
  try {
    return (await api.get("/users/me")).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

export const updateProfile = createAsyncThunk("auth/update", async (body, { rejectWithValue }) => {
  try {
    return (await api.put("/users/me", body)).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

export const toggleWishlist = createAsyncThunk("auth/wishlist", async (productId, { rejectWithValue }) => {
  try {
    return (await api.post(`/users/wishlist/${productId}`)).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

const signedIn = (s, { payload }) => {
  s.user = payload.user;
  s.token = payload.token;
  store.set("cbk_token", payload.token);
  store.set("cbk_user", JSON.stringify(payload.user));
};

const authSlice = createSlice({
  name: "auth",
  initialState: { user: savedUser, token: store.get("cbk_token") },
  reducers: {
    logout: (s) => {
      s.user = null;
      s.token = null;
      store.set("cbk_token", null);
      store.set("cbk_user", null);
      store.set("cbk_agent_session", null);
    },
  },
  extraReducers: (b) =>
    b
      .addCase(login.fulfilled, signedIn)
      .addCase(register.fulfilled, signedIn)
      .addCase(fetchMe.fulfilled, (s, a) => {
        s.user = a.payload;
        store.set("cbk_user", JSON.stringify(a.payload));
      })
      .addCase(updateProfile.fulfilled, (s, a) => {
        s.user = a.payload;
        store.set("cbk_user", JSON.stringify(a.payload));
      })
      .addCase(toggleWishlist.fulfilled, (s, a) => {
        if (s.user) s.user.wishlist = a.payload.wishlist;
        store.set("cbk_user", JSON.stringify(s.user));
      }),
});

// ---------- Cart ("your box") ----------

const params = () => ({ guestId: getGuestId() });

export const fetchCart = createAsyncThunk("cart/fetch", async (_, { rejectWithValue }) => {
  try {
    return (await api.get("/cart", { params: params() })).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

export const addToCart = createAsyncThunk("cart/add", async (line, { rejectWithValue }) => {
  try {
    return (await api.post("/cart", { ...line, ...params() })).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

export const updateCartLine = createAsyncThunk("cart/update", async ({ lineId, ...changes }, { rejectWithValue }) => {
  try {
    return (await api.put(`/cart/${lineId}`, { ...changes, ...params() })).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

export const removeCartLine = createAsyncThunk("cart/remove", async (lineId, { rejectWithValue }) => {
  try {
    return (await api.delete(`/cart/${lineId}`, { params: params() })).data;
  } catch (e) {
    return rejectWithValue(errorPayload(e));
  }
});

const emptyCart = { lines: [], problems: [], itemCount: 0, itemsTotal: 0, leadHours: 24, requiresAdvance: false };

const cartSlice = createSlice({
  name: "cart",
  initialState: { data: emptyCart, open: false, status: "idle", busy: false },
  reducers: {
    openCart: (s) => {
      s.open = true;
    },
    closeCart: (s) => {
      s.open = false;
    },
    clearCartLocal: (s) => {
      s.data = emptyCart;
    },
  },
  extraReducers: (b) => {
    const set = (s, a) => {
      s.data = a.payload;
      s.status = "ready";
      s.busy = false;
    };
    b.addCase(fetchCart.fulfilled, set)
      .addCase(addToCart.fulfilled, set)
      .addCase(updateCartLine.fulfilled, set)
      .addCase(removeCartLine.fulfilled, set);
    for (const t of [addToCart, updateCartLine, removeCartLine]) {
      b.addCase(t.pending, (s) => {
        s.busy = true;
      }).addCase(t.rejected, (s) => {
        s.busy = false;
      });
    }
  },
});

export const { logout } = authSlice.actions;
export const { openCart, closeCart, clearCartLocal } = cartSlice.actions;

export const configReducer = configSlice.reducer;
export const authReducer = authSlice.reducer;
export const cartReducer = cartSlice.reducer;
