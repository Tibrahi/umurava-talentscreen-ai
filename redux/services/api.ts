"use client";

import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { Applicant, ApplicantInput, Job, JobInput, ScreeningResult } from "@/lib/types";

type RunScreeningArgs =
  | { action: "start"; jobId: string; topN: 10 | 20; applicantIds?: string[] }
  | { action: "evaluate"; screeningId: string; applicantId: string }
  | { action: "finish" | "cancel"; screeningId: string };
type RunScreeningResponse = ScreeningResult & { action?: "started"; screeningId?: string; applicantIds?: string[]; total?: number; completed?: number; cancelled?: boolean; criteria?: ScreeningResult["rankedCandidates"][number]["criteria"]; jobTitle?: string };

async function screeningResponseHandler(response: Response) {
  const body = await response.text();
  if (!body) return {};
  try {
    return JSON.parse(body) as unknown;
  } catch {
    // Hosting gateways and Next error pages return HTML on request timeouts.
    // Keep that implementation page out of the UI and show a useful recovery hint.
    const looksLikeHtml = /<!doctype html|<html[\s>]/i.test(body.slice(0, 500));
    return {
      message: looksLikeHtml
        ? "The screening server ended the request before returning results. Retry with fewer applicants or check the server logs and hosting timeout settings. No partial ranking was saved."
        : "The screening server returned an unreadable response. No partial ranking was saved; retry the run.",
    };
  }
}

// This central API service powers all data fetching and mutations for predictable app state.
// RTK Query gives caching, invalidation, and optimistic update hooks in one consistent layer.
export const appApi = createApi({
  reducerPath: "appApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/api" }),
  tagTypes: ["Job", "Applicant", "Screening", "Dashboard"],
  endpoints: (builder) => ({
    getJobs: builder.query<Job[], void>({
      query: () => "/jobs",
      providesTags: ["Job"],
    }),
    createJob: builder.mutation<Job, JobInput>({
      query: (body) => ({ url: "/jobs", method: "POST", body }),
      invalidatesTags: ["Job", "Dashboard"],
    }),
    updateJob: builder.mutation<Job, { id: string; data: JobInput }>({
      query: ({ id, data }) => ({ url: `/jobs/${id}`, method: "PUT", body: data }),
      invalidatesTags: ["Job", "Dashboard"],
    }),
    deleteJob: builder.mutation<{ success: boolean }, string>({
      query: (id) => ({ url: `/jobs/${id}`, method: "DELETE" }),
      invalidatesTags: ["Job", "Dashboard", "Screening"],
    }),
    getApplicants: builder.query<Applicant[], void>({
      query: () => "/applicants",
      providesTags: ["Applicant"],
    }),
    createApplicant: builder.mutation<Applicant, ApplicantInput | Record<string, unknown>>({
      query: (body) => ({ url: "/applicants", method: "POST", body }),
      invalidatesTags: ["Applicant", "Dashboard"],
    }),
    updateApplicant: builder.mutation<
      Applicant,
      { id: string; data: ApplicantInput | Record<string, unknown> }
    >({
      query: ({ id, data }) => ({ url: `/applicants/${id}`, method: "PUT", body: data }),
      invalidatesTags: ["Applicant", "Dashboard", "Screening"],
    }),
    deleteApplicant: builder.mutation<{ success: boolean }, string>({
      query: (id) => ({ url: `/applicants/${id}`, method: "DELETE" }),
      invalidatesTags: ["Applicant", "Dashboard", "Screening"],
    }),
    bulkApplicants: builder.mutation<{ insertedCount: number }, { applicants: ApplicantInput[] }>({
      query: (body) => ({ url: "/applicants/bulk", method: "POST", body }),
      invalidatesTags: ["Applicant", "Dashboard"],
    }),
    uploadResumes: builder.mutation<{ insertedCount: number }, FormData>({
      query: (formData) => ({ url: "/applicants/upload-resumes", method: "POST", body: formData }),
      invalidatesTags: ["Applicant", "Dashboard"],
    }),
    runScreening: builder.mutation<
      RunScreeningResponse,
      RunScreeningArgs
    >({
      query: (body) => ({ url: "/screenings/run", method: "POST", body, responseHandler: screeningResponseHandler }),
      invalidatesTags: ["Screening", "Dashboard"],
    }),
    getScreenings: builder.query<ScreeningResult[], void>({
      query: () => "/screenings",
      providesTags: ["Screening"],
    }),
    getDashboardSummary: builder.query<
      { jobs: number; applicants: number; screenings: number; latestScreeningAt?: string },
      void
    >({
      query: () => "/dashboard/summary",
      providesTags: ["Dashboard"],
    }),
  }),
});

export const {
  useGetJobsQuery,
  useCreateJobMutation,
  useUpdateJobMutation,
  useDeleteJobMutation,
  useGetApplicantsQuery,
  useCreateApplicantMutation,
  useUpdateApplicantMutation,
  useDeleteApplicantMutation,
  useBulkApplicantsMutation,
  useUploadResumesMutation,
  useRunScreeningMutation,
  useGetScreeningsQuery,
  useGetDashboardSummaryQuery,
} = appApi;
