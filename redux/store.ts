"use client";

import { configureStore } from "@reduxjs/toolkit";
import { appApi } from "./services/api";

// The store owns API caching for the data-heavy recruiter routes.
export const store = configureStore({
  reducer: {
    [appApi.reducerPath]: appApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(appApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
