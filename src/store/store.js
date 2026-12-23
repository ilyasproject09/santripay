import { configureStore } from '@reduxjs/toolkit'
import { santriPayApi } from './api.js'

export const store = configureStore({
  reducer: {
    [santriPayApi.reducerPath]: santriPayApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(santriPayApi.middleware),
})