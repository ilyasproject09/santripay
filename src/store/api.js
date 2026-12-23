import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import {
  listSantri, createSantri, updateSantri, deleteSantri,
} from '../services/santriService.js'
import {
  listTagihan, createTagihan, updateTagihan, generateBulanan, generate12Bulanan, lunasiTagihan,
} from '../services/tagihanService.js'
import {
  listPembayaran, createPembayaran, deletePembayaran,
} from '../services/pembayaranService.js'
import { getSettings, updateSettings } from '../services/settingsService.js'

export const santriPayApi = createApi({
  reducerPath: 'santriPayApi',
  baseQuery: async () => ({ data: null }), // services handle their own transport
  tagTypes: ['Santri', 'Tagihan', 'Pembayaran', 'Settings'],
  endpoints: (builder) => ({
    // Santri
    getSantri: builder.query({
      queryFn: async () => {
        try { return { data: await listSantri() } }
        catch (e) { return { error: { message: e?.message || 'Gagal memuat santri' } } }
      },
      providesTags: (result) =>
        result
          ? [...result.map(({ id }) => ({ type: 'Santri', id })), { type: 'Santri', id: 'LIST' }]
          : [{ type: 'Santri', id: 'LIST' }],
    }),
    createSantri: builder.mutation({
      queryFn: async (payload) => {
        try { return { data: await createSantri(payload) } }
        catch (e) { return { error: { message: e?.message || 'Gagal menambah santri' } } }
      },
      invalidatesTags: [{ type: 'Santri', id: 'LIST' }],
    }),
    updateSantri: builder.mutation({
      queryFn: async ({ id, ...payload }) => {
        try { return { data: await updateSantri(id, payload) } }
        catch (e) { return { error: { message: e?.message || 'Gagal mengubah santri' } } }
      },
      invalidatesTags: (r, e, { id }) => [{ type: 'Santri', id }, { type: 'Santri', id: 'LIST' }],
    }),
    deleteSantri: builder.mutation({
      queryFn: async (id) => {
        try { await deleteSantri(id); return { data: id } }
        catch (e) { return { error: { message: e?.message || 'Gagal menghapus santri' } } }
      },
      invalidatesTags: [{ type: 'Santri', id: 'LIST' }],
    }),

    // Tagihan
    getTagihan: builder.query({
      queryFn: async (bulan) => {
        try { return { data: await listTagihan(bulan) } }
        catch (e) { return { error: { message: e?.message || 'Gagal memuat tagihan' } } }
      },
      providesTags: (result) =>
        result
          ? [...result.map(({ id }) => ({ type: 'Tagihan', id })), { type: 'Tagihan', id: 'LIST' }]
          : [{ type: 'Tagihan', id: 'LIST' }],
    }),
    createTagihan: builder.mutation({
      queryFn: async (payload) => {
        try { return { data: await createTagihan(payload) } }
        catch (e) { return { error: { message: e?.message || 'Gagal menambah tagihan' } } }
      },
      invalidatesTags: [{ type: 'Tagihan', id: 'LIST' }],
    }),
    updateTagihan: builder.mutation({
      queryFn: async ({ id, ...payload }) => {
        try { return { data: await updateTagihan(id, payload) } }
        catch (e) { return { error: { message: e?.message || 'Gagal mengubah tagihan' } } }
      },
      invalidatesTags: (r, e, { id }) => [{ type: 'Tagihan', id }, { type: 'Tagihan', id: 'LIST' }, { type: 'Pembayaran', id: 'LIST' }],
    }),
    lunasiTagihan: builder.mutation({
      queryFn: async (ids) => {
        try { return { data: await lunasiTagihan(ids) } }
        catch (e) { return { error: { message: e?.message || 'Gagal melunasi tagihan' } } }
      },
      invalidatesTags: [{ type: 'Tagihan', id: 'LIST' }, { type: 'Pembayaran', id: 'LIST' }],
    }),
    generateBulanan: builder.mutation({
      queryFn: async () => {
        try { return { data: await generateBulanan() } }
        catch (e) { return { error: { message: e?.message || 'Gagal generate tagihan' } } }
      },
      invalidatesTags: [{ type: 'Tagihan', id: 'LIST' }],
    }),
    generate12Bulanan: builder.mutation({
      queryFn: async () => {
        try { return { data: await generate12Bulanan() } }
        catch (e) { return { error: { message: e?.message || 'Gagal generate 12 bulan' } } }
      },
      invalidatesTags: [{ type: 'Tagihan', id: 'LIST' }],
    }),
    // Pembayaran
    getPembayaran: builder.query({
      queryFn: async (tagihanId) => {
        try { return { data: await listPembayaran(tagihanId) } }
        catch (e) { return { error: { message: e?.message || 'Gagal memuat pembayaran' } } }
      },
      providesTags: (result) =>
        result
          ? [...result.map(({ id }) => ({ type: 'Pembayaran', id })), { type: 'Pembayaran', id: 'LIST' }]
          : [{ type: 'Pembayaran', id: 'LIST' }],
    }),
    createPembayaran: builder.mutation({
      queryFn: async (payload) => {
        try { return { data: await createPembayaran(payload) } }
        catch (e) { return { error: { message: e?.message || 'Gagal menyimpan pembayaran' } } }
      },
      invalidatesTags: [{ type: 'Pembayaran', id: 'LIST' }, { type: 'Tagihan', id: 'LIST' }],
    }),
    deletePembayaran: builder.mutation({
      queryFn: async (id) => {
        try { await deletePembayaran(id); return { data: id } }
        catch (e) { return { error: { message: e?.message || 'Gagal menghapus pembayaran' } } }
      },
      invalidatesTags: [{ type: 'Pembayaran', id: 'LIST' }, { type: 'Tagihan', id: 'LIST' }],
    }),

    // Settings
    getSettings: builder.query({
      queryFn: async () => {
        try { return { data: await getSettings() } }
        catch (e) { return { error: { message: e?.message || 'Gagal memuat pengaturan' } } }
      },
      providesTags: [{ type: 'Settings', id: 'SINGLE' }],
    }),
    updateSettings: builder.mutation({
      queryFn: async (payload) => {
        try { return { data: await updateSettings(payload) } }
        catch (e) { return { error: { message: e?.message || 'Gagal menyimpan pengaturan' } } }
      },
      invalidatesTags: [{ type: 'Settings', id: 'SINGLE' }],
    }),
  }),
})

export const {
  useGetSantriQuery,
  useCreateSantriMutation,
  useUpdateSantriMutation,
  useDeleteSantriMutation,
  useGetTagihanQuery,
  useCreateTagihanMutation,
  useUpdateTagihanMutation,
  useLunasiTagihanMutation,
  useGenerateBulananMutation,
  useGenerate12BulananMutation,
  useGetPembayaranQuery,
  useCreatePembayaranMutation,
  useDeletePembayaranMutation,
  useGetSettingsQuery,
  useUpdateSettingsMutation,
} = santriPayApi