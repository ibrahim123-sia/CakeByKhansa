import { configureStore } from "@reduxjs/toolkit";
import { authReducer, cartReducer, configReducer } from "./slices";
import agentReducer from "./agentSlice";

export const store = configureStore({
  reducer: { config: configReducer, auth: authReducer, cart: cartReducer, agent: agentReducer },
});
